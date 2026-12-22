import os from 'node:os';
import path from 'node:path';

/** Tool names whose arguments or metadata identify a file the session has written. */
const DIRECT_FILE_TOOLS = new Set([
  'write',
  'edit',
  'write_file',
  'edit_file',
  'create_file',
  'str_replace_editor',
]);

const DOC_EXTENSIONS = new Set([
  'md', 'markdown', 'mdx', 'txt', 'pdf', 'doc', 'docx', 'ppt', 'pptx', 'rtf',
  'pages', 'key', 'odt', 'odp', 'html', 'htm',
]);
const SHEET_EXTENSIONS = new Set(['xlsx', 'xls', 'csv', 'tsv', 'numbers', 'ods']);
const IMAGE_EXTENSIONS = new Set(['png', 'jpg', 'jpeg', 'gif', 'svg', 'webp', 'heic', 'bmp', 'tiff']);
const CODE_EXTENSIONS = new Set([
  'js', 'mjs', 'cjs', 'ts', 'tsx', 'jsx', 'py', 'rb', 'go', 'rs', 'java', 'kt', 'swift',
  'c', 'cc', 'cpp', 'h', 'hpp', 'sh', 'bash', 'zsh', 'fish', 'yml', 'yaml', 'json',
  'jsonc', 'toml', 'xml', 'css', 'scss', 'less', 'sql', 'vue', 'svelte', 'php',
]);

const MAX_PATH_LENGTH = 4096;

/** Classify one file by extension for the filter chips in the page. */
export function classifyFile(filePath) {
  const ext = path.extname(String(filePath ?? '')).slice(1).toLowerCase();
  if (DOC_EXTENSIONS.has(ext)) return 'doc';
  if (SHEET_EXTENSIONS.has(ext)) return 'sheet';
  if (IMAGE_EXTENSIONS.has(ext)) return 'image';
  if (CODE_EXTENSIONS.has(ext)) return 'code';
  return 'other';
}

export function extensionOf(filePath) {
  return path.extname(String(filePath ?? '')).slice(1).toLowerCase();
}

function safeTitle(value, max = 80) {
  const text = String(value ?? '').replace(/\s+/g, ' ').trim();
  if (text.length <= max) return text;
  return text.slice(0, max - 1) + '…';
}

function textFromContent(content) {
  if (typeof content === 'string') return content;
  if (!Array.isArray(content)) return '';
  return content
    .filter((block) => block && block.type === 'text' && typeof block.text === 'string')
    .map((block) => block.text)
    .join('\n');
}

/** Read the latest durable session title, falling back to the first human prompt. */
export function titleOf(events) {
  let title = '';
  for (const event of events) {
    if (event?.type === 'session/title') {
      const next = safeTitle(event.data?.title);
      if (next) title = next;
    }
  }
  if (title) return title;
  for (const event of events) {
    if (event?.type !== 'user/message') continue;
    const data = event.data ?? {};
    if (data.source?.kind === 'user-approval') continue;
    const text = safeTitle(textFromContent(data.content ?? data.message?.content));
    if (text) return text;
  }
  return '';
}

function parseArguments(raw) {
  if (raw && typeof raw === 'object') return raw;
  if (typeof raw !== 'string') return {};
  try {
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
  } catch {
    return {};
  }
}

/** Parse the file lines of the same patch dialect accepted by apply_patch. */
export function pathsFromPatch(input) {
  const entries = [];
  if (typeof input !== 'string') return entries;
  for (const line of input.split(/\r?\n/)) {
    let match = /^\*\*\* (Add File|Update File|Delete File): (.+)$/.exec(line);
    if (match) {
      if (match[1] !== 'Delete File') entries.push({ rawPath: match[2].trim(), op: match[1] });
      continue;
    }
    match = /^\*\*\* Move to: (.+)$/.exec(line);
    if (match) entries.push({ rawPath: match[1].trim(), op: 'Move to' });
  }
  return entries;
}

/** Resolve a path recorded by a session against that session's working directory. */
export function resolveSessionPath(cwd, rawPath) {
  if (typeof rawPath !== 'string') return null;
  let raw = rawPath.trim();
  if (!raw || raw.includes('\0') || raw.length > MAX_PATH_LENGTH) return null;
  if (raw === '~') raw = os.homedir();
  else if (raw.startsWith('~/')) raw = path.join(os.homedir(), raw.slice(2));
  if (path.isAbsolute(raw)) return path.normalize(raw);
  return path.resolve(typeof cwd === 'string' && cwd ? cwd : os.homedir(), raw);
}

function resultText(result) {
  return textFromContent(result?.data?.message?.content);
}

function isSuccessfulResult(result) {
  if (!result) return false;
  if (result.data?.error) return false;
  if (result.data?.message?.isError) return false;
  return true;
}

/**
 * Extract files a single session wrote, edited, patched, presented or converted.
 * Pure apart from path resolution: callers supply the already-read event log.
 */
export function scanSession(snapshot, listHeader) {
  const header = snapshot?.session ?? snapshot?.header ?? listHeader ?? {};
  const events = Array.isArray(snapshot?.events) ? snapshot.events : [];
  const sessionId = String(header.id ?? listHeader?.id ?? '');
  const cwd = typeof header.cwd === 'string' && header.cwd ? path.normalize(header.cwd) : null;
  const files = new Map();
  const calls = new Map();
  const results = new Map();
  let firstEventAt = 0;
  let lastEventAt = 0;

  for (const event of events) {
    const time = Number(event?.time) || 0;
    if (time && (!firstEventAt || time < firstEventAt)) firstEventAt = time;
    if (time > lastEventAt) lastEventAt = time;
    if (event?.type === 'tool/call' && event.data?.callId) {
      calls.set(String(event.data.callId), {
        callId: String(event.data.callId),
        name: String(event.data.name ?? ''),
        args: parseArguments(event.data.arguments),
        time,
        seq: Number(event.seq) || 0,
      });
    } else if (event?.type === 'tool/result') {
      const callId = event.data?.message?.toolCallId ?? event.data?.toolCallId;
      if (callId) results.set(String(callId), event);
    }
  }

  const add = (rawPath, tool, time, extra = {}) => {
    const resolved = resolveSessionPath(cwd, rawPath);
    if (!resolved) return;
    const previous = files.get(resolved);
    if (!previous) {
      files.set(resolved, {
        path: resolved,
        tool,
        ops: [String(extra.op ?? tool)],
        time: time || 0,
        description: extra.description ? String(extra.description) : '',
        callIds: extra.callId ? [String(extra.callId)] : [],
        seqs: extra.seq ? [extra.seq] : [],
      });
      return;
    }
    if (!previous.ops.includes(String(extra.op ?? tool))) previous.ops.push(String(extra.op ?? tool));
    if (extra.callId && !previous.callIds.includes(String(extra.callId))) previous.callIds.push(String(extra.callId));
    if (extra.seq && !previous.seqs.includes(extra.seq)) previous.seqs.push(extra.seq);
    if ((time || 0) >= previous.time) {
      previous.tool = tool;
      previous.time = time || 0;
      if (extra.description) previous.description = String(extra.description);
    }
  };

  const orderedCalls = [...calls.values()].sort((a, b) => a.time - b.time || a.seq - b.seq);
  for (const call of orderedCalls) {
    const result = results.get(call.callId);
    if (!isSuccessfulResult(result)) continue;
    const args = call.args ?? {};
    const meta = result?.data?.meta && typeof result.data.meta === 'object' ? result.data.meta : {};
    const time = call.time || Number(result?.time) || 0;
    const callId = call.callId;

    if (DIRECT_FILE_TOOLS.has(call.name)) {
      const raw = (typeof meta.path === 'string' && meta.path)
        || args.file_path
        || args.path
        || args.file
        || '';
      if (raw) {
        const operation = typeof meta.operation === 'string'
          ? meta.operation
          : call.name === 'edit' || call.name === 'edit_file' || call.name === 'str_replace_editor' ? 'update' : 'write';
        add(raw, call.name, time, { op: operation, callId, seq: call.seq });
      }
      continue;
    }

    if (call.name === 'apply_patch') {
      for (const entry of pathsFromPatch(args.input ?? args.patch ?? '')) {
        add(entry.rawPath, 'apply_patch', time, { op: entry.op.toLowerCase().replace(/\s+/g, '-'), callId, seq: call.seq });
      }
      // Some patch servers report the affected files only in result metadata.
      const diffs = Array.isArray(meta.diffs) ? meta.diffs : [];
      for (const diff of diffs) {
        if (diff && typeof diff.path === 'string' && !files.has(resolveSessionPath(cwd, diff.path))) {
          add(diff.path, 'apply_patch', time, { op: 'patch', callId, seq: call.seq });
        }
      }
      continue;
    }

    if (call.name === 'present') {
      const entries = Array.isArray(args.files) ? args.files : [];
      for (const entry of entries) {
        if (typeof entry === 'string') add(entry, 'present', time, { op: 'present', callId, seq: call.seq });
        else if (entry && typeof entry.path === 'string') {
          add(entry.path, 'present', time, {
            op: 'present',
            description: entry.description,
            callId,
            seq: call.seq,
          });
        }
      }
      continue;
    }

    if (call.name === 'document_convert' && typeof meta.file === 'string' && meta.file) {
      add(meta.file, 'document_convert', time, { op: 'convert', callId, seq: call.seq });
    }
  }

  // A path re-written in the same session should not surface twice.
  const fileList = [...files.values()]
    .map((file) => ({ ...file, description: safeTitle(file.description, 180) }))
    .sort((a, b) => b.time - a.time || a.path.localeCompare(b.path));

  return {
    sessionId,
    title: titleOf(events) || `会话 ${sessionId.slice(-8)}`,
    cwd,
    parentSession: typeof header.parentSession === 'string' ? header.parentSession : null,
    origin: typeof header.origin === 'string' ? header.origin : null,
    createdAt: Number(header.createdAt) || firstEventAt || 0,
    lastActivityAt: lastEventAt || Number(header.createdAt) || 0,
    files: fileList,
  };
}

function workspaceNameOf(cwd) {
  if (!cwd) return '未指定工作区';
  const name = path.basename(cwd);
  return name && name !== path.sep ? name : cwd;
}

/**
 * Merge per-session results by absolute file path and attach current filesystem
 * metadata. Missing candidates (temporary files, deleted files) are counted but
 * are not returned as files the user can organize.
 *
 * @param {Array<ReturnType<typeof scanSession> & { error?: string }>} sessions
 * @param {(filePath: string) => Promise<{isFile: boolean, size: number, mtimeMs: number} | null>} statFile
 */
export async function buildLibrary(sessions, statFile, scannedAt = Date.now()) {
  const byPath = new Map();
  let totalCandidates = 0;
  const errors = [];

  for (const session of sessions) {
    if (session?.error) {
      errors.push({ sessionId: session.sessionId ?? '', title: session.title ?? '', message: String(session.error) });
      continue;
    }
    totalCandidates += session.files?.length ?? 0;
    for (const candidate of session.files ?? []) {
      const existing = byPath.get(candidate.path);
      if (!existing) {
        byPath.set(candidate.path, {
          path: candidate.path,
          latest: candidate,
          latestOwner: {
            sessionId: session.sessionId,
            sessionTitle: session.title,
            workspace: session.cwd,
            workspaceName: workspaceNameOf(session.cwd),
            time: candidate.time || 0,
            tool: candidate.tool,
          },
          firstTime: candidate.time || 0,
          ops: new Set(candidate.ops ?? [candidate.tool]),
          sessionIds: new Set([session.sessionId]),
          sessions: [{
            sessionId: session.sessionId,
            sessionTitle: session.title,
            workspace: session.cwd,
            workspaceName: workspaceNameOf(session.cwd),
            time: candidate.time || 0,
            tool: candidate.tool,
          }],
        });
        continue;
      }
      const current = existing;
      current.firstTime = Math.min(current.firstTime || candidate.time || 0, candidate.time || 0);
      for (const op of candidate.ops ?? [candidate.tool]) current.ops.add(op);
      current.sessionIds.add(session.sessionId);
      const ownerCandidate = {
        sessionId: session.sessionId,
        sessionTitle: session.title,
        workspace: session.cwd,
        workspaceName: workspaceNameOf(session.cwd),
        time: candidate.time || 0,
        tool: candidate.tool,
      };
      current.sessions.push(ownerCandidate);
      if ((candidate.time || 0) >= (current.latest.time || 0)) {
        current.latest = candidate;
        current.latestOwner = ownerCandidate;
      }
    }
  }

  const files = [];
  let missingCandidates = 0;
  const entries = [...byPath.values()];
  const sessionById = new Map();
  for (const session of sessions) {
    if (session?.sessionId) sessionById.set(String(session.sessionId), session);
  }
  const conversationRootOf = (sessionId) => {
    let current = String(sessionId ?? '');
    const seen = new Set();
    while (current && !seen.has(current)) {
      seen.add(current);
      const info = sessionById.get(current);
      const parent = info?.parentSession;
      if (typeof parent !== 'string' || !parent || parent === current || !sessionById.has(parent)) break;
      current = parent;
    }
    return current;
  };
  let cursor = 0;
  const workerCount = Math.min(8, Math.max(1, entries.length));
  async function worker() {
    while (cursor < entries.length) {
      const entry = entries[cursor++];
      let stat = null;
      try { stat = await statFile(entry.path); } catch { stat = null; }
      if (!stat || !stat.isFile) {
        missingCandidates += 1;
        continue;
      }
      // The most recently writing session owns the row. A tie keeps the first
      // (newest-first listing order), which is deterministic across rescans.
      const latest = entry.latest;
      const owner = entry.latestOwner;
      const cwd = owner.workspace ?? null;
      const rel = cwd ? path.relative(cwd, entry.path) : '';
      const inside = Boolean(cwd && rel && !rel.startsWith('..') && !path.isAbsolute(rel));
      const workspace = cwd || '未指定工作区';
      const conversationSessionId = conversationRootOf(owner.sessionId) || owner.sessionId;
      const conversationSessionTitle = sessionById.get(conversationSessionId)?.title || owner.sessionTitle;
      files.push({
        path: entry.path,
        name: path.basename(entry.path),
        ext: extensionOf(entry.path),
        type: classifyFile(entry.path),
        size: Number(stat.size) || 0,
        mtimeMs: Number(stat.mtimeMs) || 0,
        firstTime: entry.firstTime,
        sourceTime: latest.time || 0,
        ops: [...entry.ops],
        tool: latest.tool,
        description: latest.description || '',
        sessionId: owner.sessionId,
        sessionTitle: owner.sessionTitle,
        conversationSessionId,
        conversationSessionTitle,
        workspace,
        workspaceName: workspaceNameOf(cwd),
        relativePath: inside ? rel : path.basename(entry.path),
        insideWorkspace: inside,
        sessionIds: [...entry.sessionIds],
        sessionCount: entry.sessionIds.size,
      });
    }
  }
  await Promise.all(Array.from({ length: workerCount }, () => worker()));

  files.sort((a, b) => b.mtimeMs - a.mtimeMs || b.sourceTime - a.sourceTime || a.name.localeCompare(b.name));

  const workspaceMap = new Map();
  const sessionIdsWithFiles = new Set();
  let totalBytes = 0;
  for (const file of files) {
    totalBytes += file.size;
    sessionIdsWithFiles.add(file.sessionId);
    let ws = workspaceMap.get(file.workspace);
    if (!ws) {
      ws = {
        path: file.workspace,
        name: file.workspaceName,
        count: 0,
        bytes: 0,
        sessionIds: new Set(),
      };
      workspaceMap.set(file.workspace, ws);
    }
    ws.count += 1;
    ws.bytes += file.size;
    ws.sessionIds.add(file.sessionId);
  }
  const workspaces = [...workspaceMap.values()]
    .map((ws) => ({
      path: ws.path,
      name: ws.name,
      count: ws.count,
      bytes: ws.bytes,
      sessionCount: ws.sessionIds.size,
    }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));

  return {
    scannedAt,
    scannedSessionCount: sessions.length,
    sessionsWithFiles: sessionIdsWithFiles.size,
    workspaceCount: workspaces.length,
    totalFiles: files.length,
    totalBytes,
    totalCandidates,
    missingCandidates,
    errors,
    workspaces,
    files,
  };
}

/** Remove characters a filesystem cannot safely hold and reject `.`/`..` names. */
export function sanitizeArchivePart(value, fallback = '未命名文件') {
  const text = String(value ?? '')
    .replace(/[\\/:*?"<>|\u0000-\u001f]/g, '-')
    .replace(/\s+/g, ' ')
    .replace(/^\.+|\.+$/g, '')
    .trim()
    .slice(0, 80);
  return text || fallback;
}

const ARCHIVE_LABELS = {
  zh: { unknownWorkspace: '未指定工作区', untitledSession: '未命名会话', external: '外部文件', untitledFile: '未命名文件' },
  en: { unknownWorkspace: 'No workspace', untitledSession: 'Untitled session', external: 'External files', untitledFile: 'Untitled file' },
};

function localizedSessionFolder(file, language, labels) {
  const raw = String(file.sessionTitle ?? '');
  const shortId = String(file.sessionId ?? '').slice(-8);
  if (language === 'en' && shortId && raw === `会话 ${shortId}`) return `Untitled session ${shortId}`;
  return raw;
}

/** Produce archive-relative directories for a file without allowing `..` segments. */
export function archiveSegments(file, options = {}) {
  const language = options.language === 'en' ? 'en' : 'zh';
  const labels = ARCHIVE_LABELS[language];
  const workspace = sanitizeArchivePart(options.workspaceDir ?? file.workspaceName, labels.unknownWorkspace);
  const session = sanitizeArchivePart(
    options.sessionDir ?? localizedSessionFolder(file, language, labels),
    labels.untitledSession,
  );
  const source = file.insideWorkspace
    ? String(file.relativePath ?? file.name)
    : path.join(labels.external, file.name);
  const segments = source.split(/[\\/]+/).filter((part) => part && part !== '.' && part !== '..');
  const safeSource = segments.length
    ? segments.map((part) => sanitizeArchivePart(part, labels.untitledFile))
    : [sanitizeArchivePart(file.name, labels.untitledFile)];
  return [workspace, session, ...safeSource];
}

export function formatSessionError(error) {
  if (error instanceof Error) return error.message;
  return String(error ?? 'unknown error');
}

export { safeTitle };
