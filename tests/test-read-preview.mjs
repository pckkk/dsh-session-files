import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createLibrary } from '../index.js';

const root = fs.mkdtempSync(path.join(os.tmpdir(), 'dsh-session-files-read-'));
const workspace = path.join(root, 'workspace');
fs.mkdirSync(workspace, { recursive: true });
const note = path.join(workspace, 'note.md');
const image = path.join(workspace, 'diagram.svg');
const pdf = path.join(workspace, 'report.pdf');
const big = path.join(workspace, 'big.txt');
fs.writeFileSync(note, '# Note\n\nHello preview.\n');
fs.writeFileSync(image, '<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10"><rect width="10" height="10" fill="#4f8ecb"/></svg>');
fs.writeFileSync(pdf, Buffer.from([0x25, 0x50, 0x44, 0x46, 0x00, 0x01]));
fs.writeFileSync(big, 'a'.repeat(512 * 1024 + 20));

const session = { id: 'session-read-1', cwd: workspace, createdAt: Date.now() };
const events = [
  { type: 'session/title', seq: 1, time: Date.now(), data: { title: 'Read previews' } },
];
let seq = 2;
for (const filePath of [note, image, pdf, big]) {
  const callId = `call-${seq}`;
  events.push(
    { type: 'tool/call', seq: seq++, time: Date.now(), data: { callId, name: 'write', arguments: JSON.stringify({ file_path: filePath, content: 'x' }) } },
    { type: 'tool/result', seq: seq++, time: Date.now(), data: { message: { role: 'tool', toolCallId: callId, content: [{ type: 'text', text: 'Created' }] }, meta: { operation: 'create', path: filePath } } },
  );
}
const snapshot = { session, events };
const records = [{ header: session, live: false, persisted: true }];
const sessionQuery = {
  listSessions: async () => records,
  readSession: async () => snapshot,
};

let renderCalls = 0;
const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9Wl2nSwAAAAASUVORK5CYII=', 'base64');
const officeKit = {
  async renderImages(request, signal) {
    renderCalls += 1;
    assert.equal(request.extension, 'pdf');
    assert.deepEqual(request.pages, [1]);
    assert.equal(request.maxImages, 1);
    const read = await request.source.read(signal, 10 * 1024 * 1024);
    assert.equal(read.version, request.source.version);
    assert.deepEqual(Buffer.from(read.bytes), fs.readFileSync(pdf));
    return {
      images: [{ png: new Uint8Array(png), width: 1, height: 1, page: 1 }],
      pageCount: 3,
      dpi: request.dpi,
      missingFonts: [],
      renderer: 'poppler',
    };
  },
};
const library = createLibrary(sessionQuery, () => undefined, () => officeKit, { stateFile: null });
const fallback = createLibrary(sessionQuery, () => undefined, () => ({
  async renderImages() { throw new Error('renderer down'); },
}), { stateFile: null });

async function settled(target) {
  for (let i = 0; i < 400; i += 1) {
    const state = target.snapshot();
    if (!state.running) return state;
    await new Promise((resolve) => setTimeout(resolve, 10));
  }
  throw new Error('scan did not settle');
}

try {
  library.touch();
  library.startScan({ refresh: true });
  const state = await settled(library);
  assert.equal(state.data.totalFiles, 4);

  let preview = await library.read({ path: note });
  assert.equal(preview.kind, 'text');
  assert.equal(preview.text, '# Note\n\nHello preview.\n');
  assert.equal(preview.truncated, false);

  preview = await library.read({ path: image });
  assert.equal(preview.kind, 'image');
  assert.equal(preview.mimeType, 'image/svg+xml');
  assert.ok(preview.dataUrl.startsWith('data:image/svg+xml;base64,'));

  preview = await library.read({ path: pdf });
  assert.equal(preview.kind, 'pdf-summary');
  assert.equal(preview.pageCount, 3);
  assert.equal(preview.pageCountEstimated, false);
  assert.equal(preview.renderer, 'poppler');
  assert.equal(preview.thumbnailError, false);
  assert.ok(preview.thumbnailDataUrl.startsWith('data:image/png;base64,'));
  await library.read({ path: pdf });
  assert.equal(renderCalls, 1, 'same file version reuses the cached summary');

  preview = await library.read({ path: big });
  assert.equal(preview.kind, 'text');
  assert.equal(preview.truncated, true);
  assert.equal(preview.text.length, 512 * 1024);

  await assert.rejects(() => library.read({ path: '/etc/hosts' }), (error) => error.code === 'bad-path');

  fallback.startScan({ refresh: true });
  await settled(fallback);
  const degraded = await fallback.read({ path: pdf });
  assert.equal(degraded.kind, 'pdf-summary');
  assert.equal(degraded.thumbnailDataUrl, null);
  assert.equal(degraded.thumbnailError, true);
  assert.equal(degraded.pageCount, null);

  fs.rmSync(note);
  preview = await library.read({ path: note });
  assert.equal(preview.kind, 'missing');

  console.log('read previews passed', {
    kinds: ['text', 'image', 'pdf-summary', 'missing'],
    pdfPages: 3,
    pdfCached: renderCalls === 1,
    truncatedAt: 512 * 1024,
  });
} finally {
  library.dispose();
  fallback.dispose();
  fs.rmSync(root, { recursive: true, force: true });
}
