import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createLibrary } from '../index.js';

const root = fs.mkdtempSync(path.join(os.tmpdir(), 'dsh-session-files-undo-'));
const workspace = path.join(root, 'workspace');
fs.mkdirSync(workspace, { recursive: true });
const files = ['a.md', 'b.md', 'c.txt'].map((name) => path.join(workspace, name));
for (const filePath of files) fs.writeFileSync(filePath, `content of ${path.basename(filePath)}`);

const session = { id: 'session-undo-1', cwd: workspace, createdAt: Date.now() };
const events = [{ type: 'session/title', seq: 1, time: Date.now(), data: { title: 'Undo test' } }];
let seq = 2;
for (const filePath of files) {
  const callId = `call-${seq}`;
  events.push(
    { type: 'tool/call', seq: seq++, time: Date.now(), data: { callId, name: 'write', arguments: JSON.stringify({ file_path: filePath, content: 'x' }) } },
    { type: 'tool/result', seq: seq++, time: Date.now(), data: { message: { role: 'tool', toolCallId: callId, content: [{ type: 'text', text: 'Created' }] }, meta: { operation: 'create', path: filePath } } },
  );
}
const snapshot = { session, events };
const records = [{ header: session, live: false, persisted: true }];
const sessionQuery = { listSessions: async () => records, readSession: async () => snapshot };
const stateFile = path.join(root, 'state', 'state.json');
const library = createLibrary(sessionQuery, () => undefined, () => undefined, { stateFile });

async function settled(lib) {
  for (let i = 0; i < 400; i += 1) {
    const current = lib.snapshot();
    if (!current.running) return current;
    await new Promise((resolve) => setTimeout(resolve, 10));
  }
  throw new Error('scan did not settle');
}
const byName = (state, name) => state.data.files.find((file) => file.name === name);

try {
  library.touch();
  library.startScan({ refresh: true });
  await settled(library);

  let result = library.mark({ paths: [files[0]], ignored: true });
  assert.equal(result.updates[0].status, 'ignored');
  assert.equal(result.statePersisted, true);
  let state = library.snapshot();
  assert.equal(byName(state, 'a.md').status, 'ignored');
  assert.ok(fs.existsSync(stateFile));

  const copyDestination = path.join(root, 'copy-archive');
  result = await library.organize({ paths: [files[1], files[2]], destination: copyDestination, locale: 'zh', move: false });
  assert.equal(result.copiedCount, 2);
  assert.equal(result.mode, 'copy');
  assert.equal(result.copied.every((entry) => entry.moved === false), true);
  assert.equal(result.lastOperation.count, 2);
  state = library.snapshot();
  assert.equal(byName(state, 'b.md').status, 'organized');
  assert.equal(byName(state, 'c.txt').status, 'organized');
  for (const entry of result.copied) assert.ok(fs.existsSync(entry.archive));
  const copyOperationId = result.operationId;

  let undone = await library.undo({ operationId: copyOperationId });
  assert.equal(undone.failed.length, 0);
  assert.equal(undone.removed.length, 2);
  for (const entry of result.copied) assert.equal(fs.existsSync(entry.archive), false);
  assert.equal(fs.existsSync(result.manifestPath), false);
  state = library.snapshot();
  assert.equal(byName(state, 'b.md').status, 'unorganized');
  assert.equal(byName(state, 'c.txt').status, 'unorganized');
  assert.equal(state.lastOperation, null);

  const moveDestination = path.join(root, 'move-archive');
  result = await library.organize({ paths: [files[1]], destination: moveDestination, locale: 'zh', move: true });
  assert.equal(result.mode, 'move');
  assert.equal(result.copied[0].moved, true);
  assert.equal(fs.existsSync(files[1]), false);
  assert.ok(fs.existsSync(result.copied[0].archive));
  state = library.snapshot();
  assert.equal(byName(state, 'b.md').status, 'organized');
  assert.equal(state.lastOperation.mode, 'move');

  undone = await library.undo({});
  assert.deepEqual(undone.restored, [files[1]]);
  assert.equal(fs.existsSync(files[1]), true);
  assert.equal(fs.existsSync(result.copied[0].archive), false);
  assert.equal(library.snapshot().lastOperation, null);

  // Undoing a copy of an ignored file restores its previous ignored status.
  result = await library.organize({ paths: [files[0]], destination: copyDestination, locale: 'zh', move: false, auto: true });
  assert.equal(byName(library.snapshot(), 'a.md').status, 'organized');
  undone = await library.undo({ operationId: result.operationId });
  assert.equal(undone.auto, true);
  assert.equal(undone.failed.length, 0);
  assert.equal(byName(library.snapshot(), 'a.md').status, 'ignored');

  // Undoing the second copy restores the earlier organized state and archive.
  const firstCopy = await library.organize({ paths: [files[1]], destination: copyDestination, locale: 'zh', move: false });
  const secondCopy = await library.organize({ paths: [files[1]], destination: copyDestination, locale: 'zh', move: false });
  const firstEntry = firstCopy.copied[0];
  undone = await library.undo({ operationId: secondCopy.operationId });
  assert.equal(undone.failed.length, 0);
  state = library.snapshot();
  assert.equal(byName(state, 'b.md').status, 'organized');
  assert.equal(byName(state, 'b.md').archivedPath, firstEntry.archive);
  assert.ok(fs.existsSync(firstEntry.archive));
  assert.equal(state.lastOperation.id, firstCopy.operationId);
  undone = await library.undo({ operationId: firstCopy.operationId });
  assert.equal(undone.failed.length, 0);
  assert.equal(byName(library.snapshot(), 'b.md').status, 'unorganized');

  // A failed move undo stays retryable and keeps the manifest.
  result = await library.organize({ paths: [files[1]], destination: moveDestination, locale: 'zh', move: true });
  fs.writeFileSync(files[1], 'recreated at source');
  undone = await library.undo({});
  assert.equal(undone.operationCompleted, false);
  assert.equal(undone.failed.length, 1);
  assert.equal(library.snapshot().lastOperation.id, result.operationId);
  assert.ok(fs.existsSync(result.manifestPath));
  fs.rmSync(files[1]);
  undone = await library.undo({});
  assert.equal(undone.operationCompleted, true);
  assert.equal(undone.failed.length, 0);
  assert.equal(fs.readFileSync(files[1], 'utf8'), 'content of b.md');
  assert.equal(library.snapshot().lastOperation, null);

  // EXDEV from a cross-volume rename falls back to copy + unlink.
  result = await library.organize({ paths: [files[1]], destination: moveDestination, locale: 'zh', move: true });
  const originalRename = fs.promises.rename;
  fs.promises.rename = async (...args) => {
    if (args[0] === result.copied[0].archive && args[1] === files[1]) {
      const error = new Error('cross-device rename');
      error.code = 'EXDEV';
      throw error;
    }
    return originalRename.apply(fs.promises, args);
  };
  try {
    undone = await library.undo({});
  } finally {
    fs.promises.rename = originalRename;
  }
  assert.equal(undone.failed.length, 0);
  assert.equal(undone.operationCompleted, true);
  assert.equal(fs.existsSync(files[1]), true);
  assert.equal(fs.existsSync(result.copied[0].archive), false);

  // A fresh library instance restores the ignored/organized state from disk.
  await library.organize({ paths: [files[2]], destination: copyDestination, locale: 'zh', move: false });
  library.dispose();
  const second = createLibrary(sessionQuery, () => undefined, () => undefined, { stateFile });
  second.startScan({ refresh: true });
  const secondState = await settled(second);
  assert.equal(secondState.data.files.find((file) => file.name === 'a.md').status, 'ignored');
  assert.equal(secondState.data.files.find((file) => file.name === 'c.txt').status, 'organized');
  assert.equal(secondState.lastOperation.count, 1);
  second.dispose();

  console.log('organize undo/mark passed', {
    copyUndoRemoved: 2,
    moveUndoRestored: 1,
    persistedStatuses: true,
  });
} finally {
  library.dispose();
  fs.rmSync(root, { recursive: true, force: true });
}
