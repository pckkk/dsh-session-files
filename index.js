import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createHash, randomUUID } from 'node:crypto';
import { archiveSegments, buildLibrary, formatSessionError, sanitizeArchivePart, scanSession } from './lib/scan-core.js';
import { createZip } from './lib/zip.js';

const PREFIX = '/api/dsh-session-files';
const MAX_BODY_BYTES = 256 * 1024;
const MAX_ORGANIZE_FILES = 500;
const MAX_ORGANIZE_BYTES = 2 * 1024 * 1024 * 1024;
const SCAN_CACHE_MS = 60_000;
const ACTIVE_WINDOW_MS = 15_000;
const RESCAN_DEBOUNCE_MS = 700;
const MAX_TEXT_PREVIEW_BYTES = 512 * 1024;
const MAX_IMAGE_PREVIEW_BYTES = 12 * 1024 * 1024;
const MAX_PDF_SUMMARY_SOURCE_BYTES = 30 * 1024 * 1024;
const PDF_SUMMARY_TIMEOUT_MS = 15_000;
const PDF_SUMMARY_CACHE_SIZE = 24;
const MAX_EXPORT_FILES = 500;
const MAX_EXPORT_BYTES = 512 * 1024 * 1024;
const PERSISTENT_STATE_VERSION = 2;
const MAX_SAVED_OPERATIONS = 30;
const MAX_REMEMBERED_ROOTS = 20;
const MAX_FAVORITE_FOLDERS = 100;
const MAX_FAVORITE_FOLDER_NAME = 40;
const OPEN_TIMEOUT_MS = 8000;

const TEXT_PREVIEW_EXTENSIONS = new Set([
  'md', 'markdown', 'mdx', 'txt', 'text', 'log', 'csv', 'tsv', 'json', 'jsonc', 'json5',
  'yaml', 'yml', 'toml', 'xml', 'html', 'htm', 'css', 'scss', 'sass', 'less', 'js', 'mjs',
  'cjs', 'jsx', 'ts', 'tsx', 'py', 'pyi', 'rb', 'go', 'rs', 'java', 'kt', 'kts', 'swift',
  'c', 'cc', 'cpp', 'cxx', 'h', 'hh', 'hpp', 'cs', 'sh', 'bash', 'zsh', 'fish', 'ps1',
  'bat', 'cmd', 'sql', 'graphql', 'gql', 'vue', 'svelte', 'php', 'pl', 'lua', 'r', 'scala',
  'dart', 'ex', 'exs', 'erl', 'hs', 'ml', 'ini', 'cfg', 'conf', 'properties', 'gradle', 'env',
  'gitignore', 'gitattributes', 'editorconfig',
]);
const IMAGE_PREVIEW_MIME = new Map([
  ['png', 'image/png'], ['jpg', 'image/jpeg'], ['jpeg', 'image/jpeg'], ['gif', 'image/gif'],
  ['webp', 'image/webp'], ['svg', 'image/svg+xml'], ['bmp', 'image/bmp'], ['ico', 'image/x-icon'],
  ['avif', 'image/avif'],
]);

class LibraryError extends Error {
  constructor(code, message) {
    super(message);
    this.name = 'LibraryError';
    this.code = code;
  }
}

function expandHome(value) {
  const text = String(value ?? '').trim();
  if (!text) return '';
  if (text === '~') return os.homedir();
  if (text.startsWith('~/')) return path.join(os.homedir(), text.slice(2));
  return text;
}

function writeJson(res, status, body) {
  const payload = JSON.stringify(body);
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
    'referrer-policy': 'no-referrer',
  });
  res.end(payload);
}

async function readJsonBody(req) {
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    size += buffer.length;
    if (size > MAX_BODY_BYTES) return undefined;
    chunks.push(buffer);
  }
  if (chunks.length === 0) return {};
  try {
    const value = JSON.parse(Buffer.concat(chunks).toString('utf8'));
    return value && typeof value === 'object' && !Array.isArray(value) ? value : undefined;
  } catch {
    return undefined;
  }
}

function sameOrigin(request) {
  const host = request.headers.host;
  if (typeof host !== 'string' || host === '') return false;
  if (request.headers['sec-fetch-site'] === 'cross-site') return false;
  const origin = request.headers.origin;
  if (origin !== undefined) {
    try {
      if (new URL(origin).host !== host) return false;
    } catch {
      return false;
    }
  }
  return true;
}

/**
 * Ask the Host connection service for the same admission decision used for
 * other /api requests. Availability is fail-closed: no connection, no bridge.
 */
function bridgeAuthRejection(request, connection) {
  if (connection === undefined || connection === null) return 503;
  const admit = connection.admit;
  if (typeof admit === 'function') {
    try {
      const admission = admit.call(connection, request);
      if (admission && typeof admission === 'object' && 'rejection' in admission) return admission.rejection;
      if (admission && typeof admission === 'object' && 'peer' in admission) return undefined;
      return 503;
    } catch {
      return 503;
    }
  }
  const reject = connection.requestRejection;
  if (typeof reject !== 'function') return 503;
  try {
    return reject.call(connection, request) ?? undefined;
  } catch {
    return 503;
  }
}

function timestampForFile(date = new Date()) {
  const pad = (value) => String(value).padStart(2, '0');
  return `${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}-${pad(date.getHours())}${pad(date.getMinutes())}${pad(date.getSeconds())}`;
}

function shortHash(value) {
  return createHash('sha1').update(String(value)).digest('hex').slice(0, 6);
}

function normalizeFavoriteFolderName(value) {
  const name = String(value ?? '').replace(/\s+/g, ' ').trim();
  if (!name || name.length > MAX_FAVORITE_FOLDER_NAME) return '';
  if (/[\u0000-\u001f\u007f]/.test(name)) return '';
  return name;
}

async function pathExists(filePath) {
  try {
    await fs.promises.stat(filePath);
    return true;
  } catch {
    return false;
  }
}

async function copyToUniqueTarget(source, desired, usedTargets) {
  const ext = path.extname(desired);
  const base = ext ? desired.slice(0, -ext.length) : desired;
  for (let index = 1; index <= 999; index += 1) {
    const candidate = index === 1 ? desired : `${base} (${index})${ext}`;
    if (usedTargets.has(candidate)) continue;
    try {
      await fs.promises.copyFile(source, candidate, fs.constants.COPYFILE_EXCL);
      usedTargets.add(candidate);
      return candidate;
    } catch (error) {
      if (error?.code === 'EEXIST') continue;
      throw error;
    }
  }
  throw new LibraryError('name-conflict', `无法为 ${path.basename(desired)} 生成不重复的归档文件名`);
}

export function createLibrary(sessionQuery, getDesktopFiles, getOfficeKit = () => undefined, options = {}) {
  let data = null;
  let knownFiles = new Set();
  const organizedRoots = [];
  const pdfSummaryCache = new Map();
  const pdfSummaryInflight = new Map();
  const stateFile = options.stateFile === undefined
    ? path.join(process.env.DSH_HOME || path.join(os.homedir(), '.dsh'), 'session-files', 'state.json')
    : options.stateFile;
  let scanPromise = null;
  let scheduledTimer = null;
  let activeUntil = 0;
  let invalidation = 0;
  const state = {
    running: false,
    done: 0,
    total: 0,
    startedAt: 0,
    durationMs: 0,
    error: null,
    dirty: false,
  };
  const emptyStore = () => ({
    version: PERSISTENT_STATE_VERSION,
    stateRevision: 0,
    files: {},
    operations: [],
    favoriteFolders: [],
    favorites: {},
  });
  const store = (() => {
    if (!stateFile) return emptyStore();
    try {
      const parsed = JSON.parse(fs.readFileSync(stateFile, 'utf8'));
      if (!parsed || typeof parsed !== 'object') return emptyStore();
      const files = parsed.files && typeof parsed.files === 'object' && !Array.isArray(parsed.files)
        ? parsed.files
        : {};
      const operations = Array.isArray(parsed.operations)
        ? parsed.operations.filter((operation) => operation && typeof operation === 'object' && Array.isArray(operation.entries))
        : [];
      const favoriteFolders = [];
      const folderIds = new Set();
      const folderNames = new Set();
      for (const candidate of Array.isArray(parsed.favoriteFolders) ? parsed.favoriteFolders : []) {
        if (!candidate || typeof candidate !== 'object') continue;
        const id = typeof candidate.id === 'string' ? candidate.id.trim() : '';
        const name = normalizeFavoriteFolderName(candidate.name);
        const normalizedName = name.toLowerCase();
        if (!id || folderIds.has(id) || !name || folderNames.has(normalizedName)) continue;
        favoriteFolders.push({
          id,
          name,
          createdAt: Number(candidate.createdAt) || 0,
          ...(candidate.updatedAt ? { updatedAt: Number(candidate.updatedAt) || 0 } : {}),
        });
        folderIds.add(id);
        folderNames.add(normalizedName);
        if (favoriteFolders.length >= MAX_FAVORITE_FOLDERS) break;
      }
      const favorites = {};
      if (parsed.favorites && typeof parsed.favorites === 'object' && !Array.isArray(parsed.favorites)) {
        for (const [source, candidate] of Object.entries(parsed.favorites)) {
          if (!candidate || typeof candidate !== 'object') continue;
          const folderId = typeof candidate.folderId === 'string' && folderIds.has(candidate.folderId)
            ? candidate.folderId
            : null;
          favorites[source] = {
            folderId,
            addedAt: Number(candidate.addedAt) || 0,
          };
        }
      }
      return {
        version: PERSISTENT_STATE_VERSION,
        stateRevision: Number(parsed.stateRevision) || 0,
        files,
        operations,
        favoriteFolders,
        favorites,
      };
    } catch {
      return emptyStore();
    }
  })();

  function persistStore() {
    store.stateRevision = Math.max(Date.now(), (Number(store.stateRevision) || 0) + 1);
    if (!stateFile) return false;
    try {
      fs.mkdirSync(path.dirname(stateFile), { recursive: true });
      const temp = `${stateFile}.${process.pid}.${Date.now()}.tmp`;
      fs.writeFileSync(temp, JSON.stringify(store), 'utf8');
      fs.renameSync(temp, stateFile);
      return true;
    } catch {
      return false;
    }
  }

  function statusOfEntry(entry) {
    if (entry?.ignored) return 'ignored';
    if (entry?.organized) return 'organized';
    return 'unorganized';
  }

  function statusUpdate(filePath) {
    const entry = store.files[filePath];
    const favorite = store.favorites[filePath];
    return {
      path: filePath,
      status: statusOfEntry(entry),
      ignored: Boolean(entry?.ignored),
      organized: Boolean(entry?.organized),
      organizedAt: entry?.organizedAt ?? null,
      archivedPath: entry?.archivedPath ?? null,
      favorite: Boolean(favorite),
      favoriteFolderId: favorite?.folderId ?? null,
      favoriteAddedAt: favorite?.addedAt ?? null,
    };
  }

  function applyStatusesToData() {
    if (!data) return;
    for (const file of data.files) {
      const entry = store.files[file.path];
      file.status = statusOfEntry(entry);
      file.ignored = Boolean(entry?.ignored);
      file.organized = Boolean(entry?.organized);
      file.organizedAt = entry?.organizedAt ?? null;
      file.archivedPath = entry?.archivedPath ?? null;
      const favorite = store.favorites[file.path];
      file.favorite = Boolean(favorite);
      file.favoriteFolderId = favorite?.folderId ?? null;
      file.favoriteAddedAt = favorite?.addedAt ?? null;
    }
  }

  function operationSummary(operation) {
    if (!operation) return null;
    return {
      id: operation.id,
      createdAt: operation.createdAt,
      mode: operation.mode,
      destination: operation.destination,
      count: operation.entries.length,
      movedCount: operation.entries.filter((entry) => entry.moved).length,
      skippedCount: Array.isArray(operation.skipped) ? operation.skipped.length : 0,
      auto: operation.auto === true,
    };
  }

  function lastUndoableOperation() {
    for (let index = store.operations.length - 1; index >= 0; index -= 1) {
      if (!store.operations[index].undoneAt) return store.operations[index];
    }
    return null;
  }

  function snapshot() {
    return {
      ok: true,
      running: state.running,
      done: state.done,
      total: state.total,
      startedAt: state.startedAt,
      durationMs: state.durationMs,
      error: state.error,
      dirty: state.dirty,
      stateRevision: store.stateRevision,
      lastOperation: operationSummary(lastUndoableOperation()),
      favoriteFolders: store.favoriteFolders,
      data,
    };
  }

  /** Remember that this page is open; only active pages get automatic rescans. */
  function touch() {
    activeUntil = Date.now() + ACTIVE_WINDOW_MS;
  }

  function scheduleIfActive(delay = RESCAN_DEBOUNCE_MS) {
    if (scheduledTimer) {
      clearTimeout(scheduledTimer);
      scheduledTimer = null;
    }
    if (Date.now() > activeUntil) return;
    scheduledTimer = setTimeout(() => {
      scheduledTimer = null;
      if (Date.now() > activeUntil || state.running) return;
      startScan({ refresh: true });
    }, delay);
  }

  /** A live Session produced/changed a file record or its title. */
  function invalidate() {
    invalidation += 1;
    state.dirty = true;
    scheduleIfActive();
  }

  async function statFile(filePath) {
    const stat = await fs.promises.stat(filePath);
    return { isFile: stat.isFile(), size: stat.size, mtimeMs: stat.mtimeMs };
  }

  async function runScan() {
    const invalidationAtStart = invalidation;
    let completed = false;
    state.running = true;
    state.done = 0;
    state.total = 0;
    state.startedAt = Date.now();
    state.durationMs = 0;
    state.error = null;
    try {
      const records = await sessionQuery.listSessions();
      state.total = records.length;
      const sessions = new Array(records.length);
      let cursor = 0;
      const worker = async () => {
        while (cursor < records.length) {
          const index = cursor;
          cursor += 1;
          const record = records[index];
          const sessionId = String(record?.header?.id ?? '');
          try {
            const log = await sessionQuery.readSession(record.header.id);
            sessions[index] = scanSession(log, record.header);
          } catch (error) {
            sessions[index] = {
              sessionId,
              title: `会话 ${sessionId.slice(-8)}`,
              cwd: typeof record?.header?.cwd === 'string' ? record.header.cwd : null,
              parentSession: typeof record?.header?.parentSession === 'string' ? record.header.parentSession : null,
              origin: typeof record?.header?.origin === 'string' ? record.header.origin : null,
              createdAt: Number(record?.header?.createdAt) || 0,
              lastActivityAt: Number(record?.header?.createdAt) || 0,
              files: [],
              error: formatSessionError(error),
            };
          }
          state.done += 1;
        }
      };
      const workerCount = Math.min(4, Math.max(1, records.length));
      await Promise.all(Array.from({ length: workerCount }, () => worker()));
      const library = await buildLibrary(sessions, statFile, Date.now());
      data = library;
      knownFiles = new Set(library.files.map((file) => file.path));
      applyStatusesToData();
      state.durationMs = Date.now() - state.startedAt;
      completed = true;
    } catch (error) {
      state.error = formatSessionError(error);
      state.durationMs = Date.now() - state.startedAt;
    } finally {
      state.running = false;
      state.dirty = completed ? invalidation !== invalidationAtStart : false;
      if (state.dirty) scheduleIfActive(RESCAN_DEBOUNCE_MS);
    }
  }

  function startScan(options = {}) {
    if (state.running) return snapshot();
    if (!options.refresh && data && !state.dirty && Date.now() - data.scannedAt < SCAN_CACHE_MS) return snapshot();
    if (scheduledTimer) {
      clearTimeout(scheduledTimer);
      scheduledTimer = null;
    }
    if (!scanPromise) {
      scanPromise = runScan().finally(() => { scanPromise = null; });
    }
    return snapshot();
  }

  function requireData() {
    if (!data) throw new LibraryError('not-scanned', '尚未完成会话扫描，请先刷新');
    return data;
  }

  /** Resolve VS Code files.exclude-style glob patterns to current file paths. */
  function hidden(body) {
    const library = requireData();
    const patterns = [];
    const seen = new Set();
    const rawPatterns = Array.isArray(body.patterns) ? body.patterns : [];
    for (const item of rawPatterns) {
      if (typeof item !== 'string') continue;
      // Keep a leading slash: such a pattern is an absolute-path glob. Relative
      // patterns (including **/... and dist/...) remain relative.
      const pattern = item.trim().replace(/\\/g, '/').replace(/^\.\//, '');
      if (!pattern || pattern.length > 300 || seen.has(pattern)) continue;
      seen.add(pattern);
      patterns.push(pattern);
      if (patterns.length >= 200) break;
    }
    const paths = [];
    if (patterns.length > 0) {
      for (const file of library.files) {
        const relative = String(file.relativePath ?? file.name).replace(/\\/g, '/');
        const absolute = String(file.path).replace(/\\/g, '/');
        let matched = false;
        for (const pattern of patterns) {
          try {
            if (path.matchesGlob(relative, pattern) || path.matchesGlob(absolute, pattern)) {
              matched = true;
              break;
            }
          } catch {
            // An unusable pattern hides nothing; the other patterns still apply.
          }
        }
        if (matched) paths.push(file.path);
      }
    }
    return { paths, patterns, count: paths.length };
  }

  function rememberPdfSummary(target, version, value) {
    if (pdfSummaryCache.has(target)) pdfSummaryCache.delete(target);
    pdfSummaryCache.set(target, { version, value });
    while (pdfSummaryCache.size > PDF_SUMMARY_CACHE_SIZE) {
      const oldest = pdfSummaryCache.keys().next().value;
      if (oldest === undefined) break;
      pdfSummaryCache.delete(oldest);
    }
  }

  /** A bounded fallback when OfficeKit/Poppler cannot render a first page. */
  async function estimatePdfPageCount(target, stat) {
    if (stat.size > MAX_PDF_SUMMARY_SOURCE_BYTES) return null;
    try {
      const buffer = await fs.promises.readFile(target);
      const matches = buffer.toString('latin1').match(/\/Type\s*\/Page\b/g);
      return matches && matches.length > 0 ? matches.length : null;
    } catch {
      return null;
    }
  }

  /**
   * Render only the first PDF page as a PNG and read its page count through
   * DSH's configured OfficeKit renderer. No PDF bytes leave the Host.
   */
  async function readPdfSummary(target, stat, base) {
    const version = `${stat.mtimeMs}:${stat.size}`;
    const cached = pdfSummaryCache.get(target);
    if (cached?.version === version) {
      return { ...base, ...cached.value };
    }

    const unavailable = async () => {
      const pageCount = await estimatePdfPageCount(target, stat);
      return {
        kind: 'pdf-summary',
        pageCount,
        pageCountEstimated: pageCount !== null,
        thumbnailDataUrl: null,
        thumbnailWidth: null,
        thumbnailHeight: null,
        renderer: null,
        thumbnailError: true,
      };
    };

    if (stat.size > MAX_PDF_SUMMARY_SOURCE_BYTES) {
      const value = await unavailable();
      rememberPdfSummary(target, version, value);
      return { ...base, ...value };
    }

    const key = `${target}\u0000${version}`;
    let pending = pdfSummaryInflight.get(key);
    if (!pending) {
      pending = (async () => {
        const kit = typeof getOfficeKit === 'function' ? getOfficeKit() : undefined;
        if (!kit || typeof kit.renderImages !== 'function') throw new Error('OfficeKit renderer unavailable');
        const source = {
          key: `dsh-session-files:${target}`,
          version,
          bytes: stat.size,
          read: async (signal, maxBytes) => {
            if (typeof signal?.throwIfAborted === 'function') signal.throwIfAborted();
            const limit = typeof maxBytes === 'number' && maxBytes > 0 ? maxBytes : MAX_PDF_SUMMARY_SOURCE_BYTES;
            if (stat.size > limit) throw new Error('PDF exceeds the summary preview size limit');
            const handle = await fs.promises.open(target, 'r');
            try {
              const buffer = Buffer.alloc(stat.size);
              const result = await handle.read(buffer, 0, stat.size, 0);
              if (typeof signal?.throwIfAborted === 'function') signal.throwIfAborted();
              return { bytes: new Uint8Array(buffer.subarray(0, result.bytesRead)), version };
            } finally {
              await handle.close();
            }
          },
        };
        const result = await kit.renderImages({
          extension: 'pdf',
          source,
          pages: [1],
          dpi: 110,
          maxImages: 1,
          maxPixels: 4_000_000,
          maxDimension: 2200,
          maxBytes: 8 * 1024 * 1024,
        }, AbortSignal.timeout(PDF_SUMMARY_TIMEOUT_MS));
        const image = Array.isArray(result.images) ? result.images[0] : undefined;
        const hasImage = Boolean(image?.png && image.png.byteLength > 0);
        return {
          kind: 'pdf-summary',
          pageCount: Number(result.pageCount) || null,
          pageCountEstimated: false,
          thumbnailDataUrl: hasImage ? `data:image/png;base64,${Buffer.from(image.png).toString('base64')}` : null,
          thumbnailWidth: hasImage ? Number(image.width) || null : null,
          thumbnailHeight: hasImage ? Number(image.height) || null : null,
          renderer: result.renderer ?? null,
          thumbnailError: !hasImage,
        };
      })().finally(() => {
        if (pdfSummaryInflight.get(key) === pending) pdfSummaryInflight.delete(key);
      });
      pdfSummaryInflight.set(key, pending);
    }

    let value;
    let cacheValue = true;
    try {
      value = await pending;
    } catch {
      value = await unavailable();
      cacheValue = false;
    }
    if (cacheValue) rememberPdfSummary(target, version, value);
    return { ...base, ...value };
  }

  /** Read a bounded, local preview of one file already in the scanned library. */
  async function read(body) {
    const raw = typeof body.path === 'string' ? body.path : '';
    if (!raw) throw new LibraryError('bad-path', '缺少要预览的文件路径');
    const target = path.resolve(expandHome(raw));
    if (!knownFiles.has(target)) throw new LibraryError('bad-path', '该路径不在本次会话文件清单中');

    let stat;
    try {
      stat = await fs.promises.stat(target);
    } catch {
      return { kind: 'missing', path: target, name: path.basename(target) };
    }
    if (!stat.isFile()) return { kind: 'missing', path: target, name: path.basename(target) };

    const ext = path.extname(target).slice(1).toLowerCase();
    const base = {
      path: target,
      name: path.basename(target),
      ext,
      size: stat.size,
      mtimeMs: stat.mtimeMs,
    };
    const mime = IMAGE_PREVIEW_MIME.get(ext);
    if (mime) {
      if (stat.size > MAX_IMAGE_PREVIEW_BYTES) {
        return { ...base, kind: 'too-large', reason: 'image-too-large' };
      }
      try {
        const buffer = await fs.promises.readFile(target);
        return { ...base, kind: 'image', mimeType: mime, dataUrl: `data:${mime};base64,${buffer.toString('base64')}` };
      } catch (error) {
        throw new LibraryError('read-failed', `无法读取文件内容：${formatSessionError(error)}`);
      }
    }
    if (ext === 'pdf') return readPdfSummary(target, stat, base);
    if (!TEXT_PREVIEW_EXTENSIONS.has(ext) && ext !== '') {
      return { ...base, kind: 'unsupported', reason: 'unsupported-format' };
    }

    let buffer;
    try {
      const length = Math.min(stat.size, MAX_TEXT_PREVIEW_BYTES);
      const handle = await fs.promises.open(target, 'r');
      try {
        buffer = Buffer.alloc(length);
        const result = await handle.read(buffer, 0, length, 0);
        buffer = buffer.subarray(0, result.bytesRead);
      } finally {
        await handle.close();
      }
    } catch (error) {
      throw new LibraryError('read-failed', `无法读取文件内容：${formatSessionError(error)}`);
    }
    if (buffer.includes(0)) return { ...base, kind: 'unsupported', reason: 'binary' };
    const text = buffer.toString('utf8').replace(/^\uFEFF/, '');
    return { ...base, kind: 'text', text, truncated: stat.size > buffer.length };
  }

  async function organize(body) {
    const library = requireData();
    const language = body.locale === 'en' ? 'en' : 'zh';
    const moveMode = body.move === true;
    const requested = Array.isArray(body.paths) ? body.paths.filter((item) => typeof item === 'string') : [];
    if (requested.length === 0) throw new LibraryError('empty-selection', '请先选择要整理的文件');
    const wanted = new Set(requested.map((item) => path.resolve(expandHome(item))));
    const selected = library.files.filter((file) => wanted.has(file.path));
    if (selected.length === 0) throw new LibraryError('empty-selection', '所选文件已不在最新清单中，请刷新后重试');
    if (selected.length > MAX_ORGANIZE_FILES) {
      throw new LibraryError('too-many-files', `一次最多整理 ${MAX_ORGANIZE_FILES} 个文件，请减少选择后重试`);
    }
    const totalBytes = selected.reduce((sum, file) => sum + (Number(file.size) || 0), 0);
    if (totalBytes > MAX_ORGANIZE_BYTES) {
      throw new LibraryError('too-large', '所选文件总大小超过 2 GB，请分批整理');
    }
    const suppliedDestination = expandHome(body.destination);
    const rawDestination = suppliedDestination || path.join(os.homedir(), 'Documents', language === 'en' ? 'DSH Session Files' : 'DSH 会话文件');
    if (!path.isAbsolute(rawDestination)) throw new LibraryError('bad-destination', '归档位置必须是绝对路径');
    const destination = path.resolve(rawDestination);
    try {
      await fs.promises.mkdir(destination, { recursive: true });
      const info = await fs.promises.stat(destination);
      if (!info.isDirectory()) throw new Error('not a directory');
    } catch (error) {
      throw new LibraryError('bad-destination', `无法使用归档位置：${formatSessionError(error)}`);
    }

    // Use distinct archive folders when two scanned workspaces share a basename
    // or two scanned sessions share a title. Compute this over the whole library,
    // not just the current selection, so separate organize runs still map the
    // same source to the same distinct folder.
    const workspaceGroups = new Map();
    const sessionGroups = new Map();
    const unknownWorkspace = language === 'en' ? 'No workspace' : '未指定工作区';
    const untitledSession = language === 'en' ? 'Untitled session' : '未命名会话';
    for (const file of library.files) {
      if (!workspaceGroups.has(file.workspace)) {
        const rawName = file.workspaceName === '未指定工作区' ? unknownWorkspace : file.workspaceName;
        workspaceGroups.set(file.workspace, sanitizeArchivePart(rawName, unknownWorkspace));
      }
      const sessionKey = `${file.workspace}\u0000${file.sessionId}`;
      if (!sessionGroups.has(sessionKey)) {
        const shortId = String(file.sessionId).slice(-8);
        const rawTitle = language === 'en' && file.sessionTitle === `会话 ${shortId}`
          ? `Untitled session ${shortId}`
          : file.sessionTitle;
        sessionGroups.set(sessionKey, {
          workspace: file.workspace,
          base: sanitizeArchivePart(rawTitle, untitledSession),
        });
      }
    }
    const workspaceDir = new Map();
    for (const [workspace, base] of workspaceGroups) {
      const sameName = [...workspaceGroups.values()].filter((value) => value === base).length;
      workspaceDir.set(workspace, sameName > 1 ? `${base} (${shortHash(workspace)})` : base);
    }
    const sessionDir = new Map();
    for (const [sessionKey, group] of sessionGroups) {
      const sameName = [...sessionGroups.values()]
        .filter((value) => value.workspace === group.workspace && value.base === group.base).length;
      const shortId = sessionKey.slice(sessionKey.lastIndexOf('\u0000') + 1).slice(-6);
      sessionDir.set(sessionKey, sameName > 1 ? `${group.base} (${shortId})` : group.base);
    }

    const usedTargets = new Set();
    const copied = [];
    const skipped = [];
    for (const file of selected) {
      try {
        const sourceStat = await fs.promises.stat(file.path);
        if (!sourceStat.isFile()) throw new Error('source is not a regular file');
        const sessionKey = `${file.workspace}\u0000${file.sessionId}`;
        const desired = path.join(destination, ...archiveSegments(file, {
          language,
          workspaceDir: workspaceDir.get(file.workspace),
          sessionDir: sessionDir.get(sessionKey),
        }));
        await fs.promises.mkdir(path.dirname(desired), { recursive: true });
        const archivePath = await copyToUniqueTarget(file.path, desired, usedTargets);
        let moved = false;
        if (moveMode) {
          try {
            await fs.promises.unlink(file.path);
            moved = true;
          } catch {
            // Keep the original when it cannot be removed; the archive copy and
            // an undoable operation still exist, and the source remains usable.
          }
        }
        copied.push({
          source: file.path,
          archive: archivePath,
          moved,
          name: file.name,
          bytes: sourceStat.size,
          sessionId: file.sessionId,
          sessionTitle: file.sessionTitle,
          workspaceName: file.workspaceName,
        });
      } catch (error) {
        skipped.push({ path: file.path, reason: formatSessionError(error) });
      }
    }

    if (copied.length === 0) {
      throw new LibraryError('copy-failed', skipped[0] ? `没有文件被复制：${skipped[0].reason}` : '没有文件被复制');
    }

    const exportedAt = Date.now();
    const manifestPrefix = language === 'en' ? 'session-files-manifest' : '整理清单';
    const manifestPath = path.join(destination, `${manifestPrefix}-${timestampForFile(new Date(exportedAt))}.json`);
    let manifestWritten = null;
    let manifestError = null;
    try {
      let finalManifest = manifestPath;
      for (let index = 2; index < 20 && await pathExists(finalManifest); index += 1) {
        finalManifest = manifestPath.replace(/\.json$/, `-${index}.json`);
      }
      const manifest = {
        version: 1,
        exportedAt: new Date(exportedAt).toISOString(),
        destination,
        copiedCount: copied.length,
        skippedCount: skipped.length,
        files: copied,
        skipped,
      };
      await fs.promises.writeFile(finalManifest, JSON.stringify(manifest, null, 2), { encoding: 'utf8', flag: 'wx' });
      manifestWritten = finalManifest;
    } catch (error) {
      manifestWritten = null;
      manifestError = formatSessionError(error);
    }

    const rememberedIndex = organizedRoots.indexOf(destination);
    if (rememberedIndex >= 0) organizedRoots.splice(rememberedIndex, 1);
    organizedRoots.unshift(destination);
    if (organizedRoots.length > MAX_REMEMBERED_ROOTS) organizedRoots.length = MAX_REMEMBERED_ROOTS;

    const operationId = `op-${exportedAt}-${randomUUID().slice(0, 8)}`;
    for (const entry of copied) {
      const previousState = store.files[entry.source] ? { ...store.files[entry.source] } : null;
      entry.previousState = previousState;
      const existing = previousState || {};
      const next = {
        ...existing,
        organized: true,
        organizedAt: exportedAt,
        lastOperationId: operationId,
        archivedPath: entry.archive,
      };
      delete next.ignored;
      store.files[entry.source] = next;
    }
    const operation = {
      id: operationId,
      createdAt: exportedAt,
      mode: moveMode ? 'move' : 'copy',
      destination,
      entries: copied,
      skipped,
      manifestPath: manifestWritten,
      manifestError,
      auto: body.auto === true,
      undoneAt: null,
    };
    store.operations.push(operation);
    if (store.operations.length > MAX_SAVED_OPERATIONS) {
      store.operations.splice(0, store.operations.length - MAX_SAVED_OPERATIONS);
    }
    applyStatusesToData();
    const statePersisted = persistStore();
    const updates = copied.map((entry) => statusUpdate(entry.source));

    return {
      destination,
      copied,
      skipped,
      copiedCount: copied.length,
      copiedBytes: copied.reduce((sum, item) => sum + item.bytes, 0),
      manifestPath: manifestWritten,
      manifestError,
      exportedAt,
      operationId,
      mode: operation.mode,
      updates,
      lastOperation: operationSummary(lastUndoableOperation()),
      statePersisted,
    };
  }

  /** Add or remove favorites, optionally moving the selected favorites into a folder. */
  function favorite(body) {
    requireData();
    const paths = [];
    const seen = new Set();
    for (const item of Array.isArray(body.paths) ? body.paths : []) {
      if (typeof item !== 'string') continue;
      const target = path.resolve(expandHome(item));
      if (seen.has(target) || !knownFiles.has(target)) continue;
      seen.add(target);
      paths.push(target);
    }
    if (paths.length === 0) throw new LibraryError('empty-favorite-selection', '请先选择要收藏的文件');

    const wantFavorite = body.favorite !== false;
    const folderSpecified = Object.prototype.hasOwnProperty.call(body, 'folderId');
    let folderId = null;
    if (folderSpecified && body.folderId !== null && body.folderId !== '') {
      folderId = typeof body.folderId === 'string' && store.favoriteFolders.some((folder) => folder.id === body.folderId)
        ? body.folderId
        : undefined;
      if (folderId === undefined) throw new LibraryError('favorite-folder-not-found', '收藏文件夹不存在，请刷新后重试');
    }

    const addedAt = Date.now();
    for (const target of paths) {
      if (!wantFavorite) {
        delete store.favorites[target];
        continue;
      }
      const existing = store.favorites[target];
      if (!existing) {
        store.favorites[target] = { folderId: folderSpecified ? folderId : null, addedAt };
      } else if (folderSpecified && existing.folderId !== folderId) {
        store.favorites[target] = { ...existing, folderId };
      }
    }
    applyStatusesToData();
    const statePersisted = persistStore();
    return {
      updates: paths.map(statusUpdate),
      favoriteFolders: store.favoriteFolders,
      statePersisted,
    };
  }

  /** Create, rename, or remove a favorites folder. Removing a folder keeps its favorites as unfiled. */
  function favoriteFolder(body) {
    requireData();
    const action = body.action;
    if (action === 'create') {
      if (store.favoriteFolders.length >= MAX_FAVORITE_FOLDERS) {
        throw new LibraryError('favorite-folder-limit', `最多创建 ${MAX_FAVORITE_FOLDERS} 个收藏文件夹`);
      }
      const name = normalizeFavoriteFolderName(body.name);
      if (!name) {
        throw new LibraryError('bad-favorite-folder-name', `收藏文件夹名称需为 1–${MAX_FAVORITE_FOLDER_NAME} 个字符`);
      }
      if (store.favoriteFolders.some((folder) => folder.name.toLowerCase() === name.toLowerCase())) {
        throw new LibraryError('favorite-folder-exists', '已有同名的收藏文件夹');
      }
      const createdAt = Date.now();
      const folder = {
        id: `folder-${createdAt}-${randomUUID().slice(0, 8)}`,
        name,
        createdAt,
      };
      store.favoriteFolders.push(folder);
      const statePersisted = persistStore();
      return { folder, favoriteFolders: store.favoriteFolders, updates: [], statePersisted };
    }

    const id = typeof body.id === 'string' ? body.id : '';
    const folder = store.favoriteFolders.find((candidate) => candidate.id === id);
    if (!folder) throw new LibraryError('favorite-folder-not-found', '收藏文件夹不存在，请刷新后重试');

    if (action === 'rename') {
      const name = normalizeFavoriteFolderName(body.name);
      if (!name) {
        throw new LibraryError('bad-favorite-folder-name', `收藏文件夹名称需为 1–${MAX_FAVORITE_FOLDER_NAME} 个字符`);
      }
      if (store.favoriteFolders.some((candidate) => candidate.id !== id && candidate.name.toLowerCase() === name.toLowerCase())) {
        throw new LibraryError('favorite-folder-exists', '已有同名的收藏文件夹');
      }
      folder.name = name;
      folder.updatedAt = Date.now();
      const statePersisted = persistStore();
      return { folder, favoriteFolders: store.favoriteFolders, updates: [], statePersisted };
    }

    if (action === 'delete') {
      store.favoriteFolders = store.favoriteFolders.filter((candidate) => candidate.id !== id);
      const updates = [];
      for (const [source, favorite] of Object.entries(store.favorites)) {
        if (favorite.folderId !== id) continue;
        store.favorites[source] = { ...favorite, folderId: null };
        if (knownFiles.has(source)) updates.push(statusUpdate(source));
      }
      applyStatusesToData();
      const statePersisted = persistStore();
      return { folderId: id, favoriteFolders: store.favoriteFolders, updates, statePersisted };
    }

    throw new LibraryError('not-found', '未知收藏文件夹操作');
  }

  /** Toggle the ignored flag for scanned files while preserving their organized flag. */
  function mark(body) {
    requireData();
    const paths = [];
    const seen = new Set();
    for (const item of Array.isArray(body.paths) ? body.paths : []) {
      if (typeof item !== 'string') continue;
      const target = path.resolve(expandHome(item));
      if (seen.has(target) || !knownFiles.has(target)) continue;
      seen.add(target);
      paths.push(target);
    }
    if (paths.length === 0) throw new LibraryError('empty-selection', '请先选择要标记的文件');
    const ignored = body.ignored === true;
    for (const target of paths) {
      const existing = { ...(store.files[target] || {}) };
      if (ignored) existing.ignored = true;
      else delete existing.ignored;
      if (Object.keys(existing).length === 0) delete store.files[target];
      else store.files[target] = existing;
    }
    applyStatusesToData();
    const statePersisted = persistStore();
    return {
      updates: paths.map(statusUpdate),
      lastOperation: operationSummary(lastUndoableOperation()),
      statePersisted,
    };
  }

  /** Undo the newest unfinished organize operation (or an explicitly named one). */
  async function undo(body) {
    const library = requireData();
    let operation = null;
    if (typeof body.operationId === 'string' && body.operationId) {
      operation = store.operations.find((item) => item.id === body.operationId) || null;
      if (!operation) throw new LibraryError('nothing-to-undo', '找不到这次整理记录');
      if (operation.undoneAt) throw new LibraryError('nothing-to-undo', '这次整理已经撤销过了');
    } else {
      operation = lastUndoableOperation();
    }
    if (!operation) throw new LibraryError('nothing-to-undo', '没有可撤销的整理操作');

    const restored = [];
    const removed = [];
    const failed = [];
    const touched = new Set();
    for (const entry of operation.entries) {
      touched.add(entry.source);
      if (entry.undoDoneAt) continue;
      try {
        if (entry.moved) {
          if (await pathExists(entry.source)) throw new Error('source path already exists');
          if (!(await pathExists(entry.archive))) throw new Error('archived file is missing');
          await fs.promises.mkdir(path.dirname(entry.source), { recursive: true });
          try {
            await fs.promises.rename(entry.archive, entry.source);
          } catch (error) {
            if (error?.code !== 'EXDEV') throw error;
            await fs.promises.copyFile(entry.archive, entry.source, fs.constants.COPYFILE_EXCL);
            try { await fs.promises.unlink(entry.archive); } catch {}
          }
          restored.push(entry.source);
        } else {
          try {
            await fs.promises.unlink(entry.archive);
            removed.push(entry.archive);
          } catch (error) {
            if (error?.code !== 'ENOENT') throw error;
          }
        }
        const current = store.files[entry.source];
        if (Object.prototype.hasOwnProperty.call(entry, 'previousState')) {
          if (entry.previousState) {
            const restoredEntry = { ...entry.previousState };
            if (current?.ignored) restoredEntry.ignored = true;
            store.files[entry.source] = restoredEntry;
          } else if (current?.ignored) {
            store.files[entry.source] = { ignored: true };
          } else {
            delete store.files[entry.source];
          }
        } else if (current) {
          // Backward compatibility for operations saved before previousState existed.
          delete current.organized;
          delete current.organizedAt;
          delete current.lastOperationId;
          delete current.archivedPath;
          if (!current.ignored) delete store.files[entry.source];
        }
        entry.undoDoneAt = Date.now();
      } catch (error) {
        failed.push({ path: entry.source, reason: formatSessionError(error) });
      }
    }
    const allDone = operation.entries.every((entry) => entry.undoDoneAt);
    if (allDone) {
      operation.undoneAt = Date.now();
      delete operation.undoFailures;
      if (operation.manifestPath) {
        try { await fs.promises.unlink(operation.manifestPath); } catch {}
      }
    } else if (failed.length > 0) {
      operation.undoFailures = failed;
    }
    applyStatusesToData();
    const statePersisted = persistStore();
    return {
      operationId: operation.id,
      restored,
      removed,
      failed,
      updates: [...touched].map(statusUpdate),
      operationCompleted: Boolean(allDone),
      auto: operation.auto === true,
      lastOperation: operationSummary(lastUndoableOperation()),
      statePersisted,
    };
  }

  /** Build one ZIP per top-level conversation from the selected files. */
  async function exportSessions(body) {
    const library = requireData();
    const language = body.locale === 'en' ? 'en' : 'zh';
    const requested = Array.isArray(body.paths) ? body.paths.filter((item) => typeof item === 'string') : [];
    if (requested.length === 0) throw new LibraryError('empty-selection', '请先选择要导出的文件');
    const wanted = new Set(requested.map((item) => path.resolve(expandHome(item))));
    const selected = library.files.filter((file) => wanted.has(file.path));
    if (selected.length === 0) throw new LibraryError('empty-selection', '所选文件已不在最新清单中，请刷新后重试');
    if (selected.length > MAX_EXPORT_FILES) {
      throw new LibraryError('too-many-files', `一次最多导出 ${MAX_EXPORT_FILES} 个文件，请减少选择后重试`);
    }
    const selectedBytes = selected.reduce((sum, file) => sum + (Number(file.size) || 0), 0);
    if (selectedBytes > MAX_EXPORT_BYTES) {
      throw new LibraryError('export-too-large', '所选文件总大小超过 512 MB，请分批导出');
    }
    const suppliedDestination = expandHome(body.destination);
    const rawDestination = suppliedDestination || path.join(os.homedir(), 'Documents', language === 'en' ? 'DSH Session Exports' : 'DSH 会话导出');
    if (!path.isAbsolute(rawDestination)) throw new LibraryError('bad-destination', '导出位置必须是绝对路径');
    const destination = path.resolve(rawDestination);
    try {
      await fs.promises.mkdir(destination, { recursive: true });
      const info = await fs.promises.stat(destination);
      if (!info.isDirectory()) throw new Error('not a directory');
    } catch (error) {
      throw new LibraryError('bad-destination', `无法使用导出位置：${formatSessionError(error)}`);
    }

    // Use the same collision-resistant folder names as normal archiving so
    // same-named workspaces or sessions do not merge inside a session ZIP.
    const workspaceGroups = new Map();
    const sessionGroups = new Map();
    const unknownWorkspace = language === 'en' ? 'No workspace' : '未指定工作区';
    const untitledSession = language === 'en' ? 'Untitled session' : '未命名会话';
    for (const file of library.files) {
      if (!workspaceGroups.has(file.workspace)) {
        const rawName = file.workspaceName === '未指定工作区' ? unknownWorkspace : file.workspaceName;
        workspaceGroups.set(file.workspace, sanitizeArchivePart(rawName, unknownWorkspace));
      }
      const sessionKey = `${file.workspace}\u0000${file.sessionId}`;
      if (!sessionGroups.has(sessionKey)) {
        const shortId = String(file.sessionId).slice(-8);
        const rawTitle = language === 'en' && file.sessionTitle === `会话 ${shortId}`
          ? `Untitled session ${shortId}`
          : file.sessionTitle;
        sessionGroups.set(sessionKey, {
          workspace: file.workspace,
          base: sanitizeArchivePart(rawTitle, untitledSession),
        });
      }
    }
    const workspaceDir = new Map();
    for (const [workspace, base] of workspaceGroups) {
      const sameName = [...workspaceGroups.values()].filter((value) => value === base).length;
      workspaceDir.set(workspace, sameName > 1 ? `${base} (${shortHash(workspace)})` : base);
    }
    const sessionDir = new Map();
    for (const [sessionKey, group] of sessionGroups) {
      const sameName = [...sessionGroups.values()]
        .filter((value) => value.workspace === group.workspace && value.base === group.base).length;
      const shortId = sessionKey.slice(sessionKey.lastIndexOf('\u0000') + 1).slice(-6);
      sessionDir.set(sessionKey, sameName > 1 ? `${group.base} (${shortId})` : group.base);
    }

    const groups = new Map();
    for (const file of selected) {
      const sessionId = file.conversationSessionId || file.sessionId;
      if (!groups.has(sessionId)) {
        groups.set(sessionId, {
          sessionId,
          sessionTitle: file.conversationSessionTitle || file.sessionTitle || sessionId,
          files: [],
        });
      }
      groups.get(sessionId).files.push(file);
    }

    const exportedAt = Date.now();
    const exports = [];
    const skipped = [];
    for (const group of groups.values()) {
      const usedNames = new Set(['export-manifest.json']);
      const zipEntries = [];
      const manifestFiles = [];
      const groupSkipped = [];
      for (const file of group.files) {
        try {
          const stat = await fs.promises.stat(file.path);
          if (!stat.isFile()) throw new Error('source is not a regular file');
          const data = await fs.promises.readFile(file.path);
          const desired = archiveSegments(file, {
            language,
            workspaceDir: workspaceDir.get(file.workspace),
            sessionDir: sessionDir.get(`${file.workspace}\u0000${file.sessionId}`),
          }).join('/');
          let entryName = desired;
          const extension = path.extname(desired);
          const stem = extension ? desired.slice(0, -extension.length) : desired;
          for (let index = 2; usedNames.has(entryName); index += 1) entryName = `${stem} (${index})${extension}`;
          usedNames.add(entryName);
          zipEntries.push({ name: entryName, data, mtime: new Date(stat.mtimeMs) });
          manifestFiles.push({
            zipPath: entryName,
            sourcePath: file.path,
            name: file.name,
            bytes: data.length,
            sessionId: file.sessionId,
            sessionTitle: file.sessionTitle,
            workspaceName: file.workspaceName,
            relativePath: file.relativePath,
            ops: Array.isArray(file.ops) ? file.ops : [],
          });
        } catch (error) {
          const item = { path: file.path, reason: formatSessionError(error) };
          groupSkipped.push(item);
          skipped.push(item);
        }
      }
      if (zipEntries.length === 0) continue;
      const manifest = {
        version: 1,
        exportedAt: new Date(exportedAt).toISOString(),
        sessionId: group.sessionId,
        sessionTitle: group.sessionTitle,
        files: manifestFiles,
        skipped: groupSkipped,
      };
      zipEntries.unshift({
        name: 'export-manifest.json',
        data: Buffer.from(JSON.stringify(manifest, null, 2), 'utf8'),
        mtime: new Date(exportedAt),
      });
      const zipBuffer = createZip(zipEntries);
      const safeTitle = sanitizeArchivePart(group.sessionTitle, language === 'en' ? 'session' : '会话').slice(0, 60) || 'session';
      const stem = `${safeTitle}-${String(group.sessionId).slice(-8)}`;
      let zipPath = path.join(destination, `${stem}.zip`);
      for (let index = 2; await pathExists(zipPath); index += 1) {
        zipPath = path.join(destination, `${stem} (${index}).zip`);
      }
      await fs.promises.writeFile(zipPath, zipBuffer, { flag: 'wx' });
      exports.push({
        sessionId: group.sessionId,
        sessionTitle: group.sessionTitle,
        path: zipPath,
        fileCount: manifestFiles.length,
        bytes: zipBuffer.length,
        skippedCount: groupSkipped.length,
      });
    }
    if (exports.length === 0) {
      throw new LibraryError('export-failed', skipped[0] ? `没有文件被导出：${skipped[0].reason}` : '没有文件被导出');
    }
    const rememberedIndex = organizedRoots.indexOf(destination);
    if (rememberedIndex >= 0) organizedRoots.splice(rememberedIndex, 1);
    organizedRoots.unshift(destination);
    if (organizedRoots.length > MAX_REMEMBERED_ROOTS) organizedRoots.length = MAX_REMEMBERED_ROOTS;
    return {
      destination,
      exports,
      exportCount: exports.length,
      fileCount: exports.reduce((sum, item) => sum + item.fileCount, 0),
      exportedBytes: exports.reduce((sum, item) => sum + item.bytes, 0),
      skipped,
      exportedAt,
    };
  }

  function isAllowedRevealTarget(target) {
    if (knownFiles.has(target)) return true;
    return organizedRoots.some((root) => target === root || target.startsWith(root + path.sep));
  }

  async function reveal(body) {
    const raw = typeof body.path === 'string' ? expandHome(body.path) : '';
    if (!raw) throw new LibraryError('bad-path', '缺少要打开的文件路径');
    const target = path.resolve(raw);
    if (!isAllowedRevealTarget(target)) throw new LibraryError('bad-path', '该路径不在本次会话文件清单或归档目录中');
    const desktopFiles = getDesktopFiles();
    if (!desktopFiles || typeof desktopFiles.open !== 'function') {
      throw new LibraryError('desktop-unavailable', '当前运行环境不支持打开文件');
    }
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), OPEN_TIMEOUT_MS);
    const action = body.action === 'open' ? undefined : 'reveal';
    try {
      await desktopFiles.open({ path: target, ...(action === 'reveal' ? { action } : {}) }, controller.signal);
      return { path: target, action: action ?? 'open' };
    } catch (error) {
      throw new LibraryError('open-failed', formatSessionError(error));
    } finally {
      clearTimeout(timer);
    }
  }

  function dispose() {
    if (scheduledTimer) {
      clearTimeout(scheduledTimer);
      scheduledTimer = null;
    }
    pdfSummaryCache.clear();
  }

  return {
    snapshot,
    startScan,
    organize,
    undo,
    mark,
    favorite,
    favoriteFolder,
    exportSessions,
    reveal,
    read,
    hidden,
    revision: () => store.stateRevision,
    invalidate,
    touch,
    dispose,
  };
}

export function apply(ctx) {
  let connectionContext = null;

  ctx.inject(['webServer', 'sessionQuery'], (sctx) => {
    sctx.inject(['connection.authentication'], (actx) => {
      connectionContext = actx;
      actx.effect(() => () => {
        if (connectionContext === actx) connectionContext = null;
      }, 'dsh-session-files: bridge auth context');
    });

    const getConnection = () => {
      try {
        return (connectionContext ?? sctx).get('connection');
      } catch {
        return undefined;
      }
    };
    const library = createLibrary(sctx.get('sessionQuery'), () => {
      try { return sctx.get('desktopFiles'); } catch { return undefined; }
    }, () => {
      try { return sctx.get('officeKit'); } catch { return undefined; }
    });
    sctx.effect(() => sctx.on('session/event', (_session, event) => {
      if (event?.type === 'tool/result' || event?.type === 'session/title') library.invalidate();
    }), 'dsh-session-files: invalidate on session events');
    sctx.effect(() => () => library.dispose(), 'dsh-session-files: rescan timer');

    const guard = (req, res) => {
      if (!sameOrigin(req)) {
        req.resume();
        writeJson(res, 403, { ok: false, code: 'forbidden', error: '仅接受同源的本地请求' });
        return false;
      }
      const rejection = bridgeAuthRejection(req, getConnection());
      if (rejection !== undefined) {
        req.resume();
        writeJson(res, typeof rejection === 'number' ? rejection : 401, { ok: false, code: 'unauthorized', error: '请求未通过 DSH 连接鉴权' });
        return false;
      }
      if (req.method !== 'POST') {
        writeJson(res, 405, { ok: false, code: 'method-not-allowed', error: '仅支持 POST 请求' });
        return false;
      }
      return true;
    };

    const handler = (action) => async (req, res) => {
      if (!guard(req, res)) return;
      const body = await readJsonBody(req);
      if (body === undefined) {
        writeJson(res, 400, { ok: false, code: 'bad-json', error: '请求体不是有效的 JSON 对象，或内容过大' });
        return;
      }
      library.touch();
      try {
        let value;
        if (action === 'scan') value = library.startScan({ refresh: body.refresh === true });
        else if (action === 'status') value = library.snapshot();
        else if (action === 'read') value = await library.read(body);
        else if (action === 'hidden') value = library.hidden(body);
        else if (action === 'mark') value = library.mark(body);
        else if (action === 'favorite') value = library.favorite(body);
        else if (action === 'favorite-folder') value = library.favoriteFolder(body);
        else if (action === 'organize') value = await library.organize(body);
        else if (action === 'undo') value = await library.undo(body);
        else if (action === 'export') value = await library.exportSessions(body);
        else if (action === 'reveal') value = await library.reveal(body);
        else throw new LibraryError('not-found', '未知操作');
        writeJson(res, 200, { ok: true, ...value, stateRevision: library.revision() });
      } catch (error) {
        const code = error instanceof LibraryError ? error.code : 'internal-error';
        const status = code === 'internal-error' ? 500 : code === 'not-found' ? 404 : 400;
        writeJson(res, status, { ok: false, code, error: formatSessionError(error) });
      }
    };

    const routes = [
      { kind: 'exact', path: `${PREFIX}/scan`, handler: handler('scan') },
      { kind: 'exact', path: `${PREFIX}/status`, handler: handler('status') },
      { kind: 'exact', path: `${PREFIX}/read`, handler: handler('read') },
      { kind: 'exact', path: `${PREFIX}/hidden`, handler: handler('hidden') },
      { kind: 'exact', path: `${PREFIX}/mark`, handler: handler('mark') },
      { kind: 'exact', path: `${PREFIX}/favorite`, handler: handler('favorite') },
      { kind: 'exact', path: `${PREFIX}/favorite-folder`, handler: handler('favorite-folder') },
      { kind: 'exact', path: `${PREFIX}/organize`, handler: handler('organize') },
      { kind: 'exact', path: `${PREFIX}/undo`, handler: handler('undo') },
      { kind: 'exact', path: `${PREFIX}/export`, handler: handler('export') },
      { kind: 'exact', path: `${PREFIX}/reveal`, handler: handler('reveal') },
    ];
    for (const route of routes) {
      sctx.effect(() => sctx.get('webServer').register(route), `dsh-session-files: ${route.path}`);
    }
  });
}
