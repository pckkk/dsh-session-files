import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createLibrary } from '../index.js';

const root = fs.mkdtempSync(path.join(os.tmpdir(), 'dsh-session-files-folders-'));
const workspaceA = path.join(root, 'a', 'shared');
const workspaceB = path.join(root, 'b', 'shared');
fs.mkdirSync(workspaceA, { recursive: true });
fs.mkdirSync(workspaceB, { recursive: true });
const sessions = [];
function makeSession(id, cwd, fileName, title) {
  const filePath = path.join(cwd, fileName);
  fs.writeFileSync(filePath, `content of ${id}`);
  sessions.push({
    session: { id, cwd, createdAt: Date.now() },
    events: [
      { type: 'session/title', seq: 1, time: Date.now(), data: { title } },
      {
        type: 'tool/call', seq: 2, time: Date.now(), data: {
          callId: `call-${id}`, name: 'write', arguments: JSON.stringify({ file_path: filePath, content: 'x' }),
        },
      },
      {
        type: 'tool/result', seq: 3, time: Date.now(), data: {
          message: { role: 'tool', toolCallId: `call-${id}`, content: [{ type: 'text', text: 'Created file' }] },
          meta: { operation: 'create', path: filePath },
        },
      },
    ],
  });
  return filePath;
}
const a1 = makeSession('session-aaaa1111', workspaceA, 'a.md', 'Plan');
const a2 = makeSession('session-bbbb2222', workspaceA, 'b.md', 'Plan');
const b1 = makeSession('session-cccc3333', workspaceB, 'c.md', 'Plan');
const snapshots = new Map(sessions.map((snapshot) => [snapshot.session.id, snapshot]));
const records = sessions.map((snapshot) => ({ header: snapshot.session, live: false, persisted: true }));
const library = createLibrary({
  listSessions: async () => records,
  readSession: async (id) => snapshots.get(id),
}, () => undefined, () => undefined, { stateFile: null });
let state = library.startScan({ refresh: true });
for (let i = 0; i < 200 && state.running; i += 1) {
  await new Promise((resolve) => setTimeout(resolve, 10));
  state = library.snapshot();
}
assert.equal(state.running, false);
assert.equal(state.data.totalFiles, 3);
const destination = path.join(root, 'archive');
try {
  const result = await library.organize({ paths: [a1, a2, b1], destination, locale: 'zh' });
  assert.equal(result.copiedCount, 3);
  assert.equal(result.skipped.length, 0);
  const relative = result.copied.map((item) => path.relative(destination, item.archive));
  assert.equal(new Set(relative).size, 3);
  const bySource = new Map(result.copied.map((item) => [item.source, path.relative(destination, item.archive).split(path.sep)]));
  const foldersA1 = bySource.get(a1);
  const foldersA2 = bySource.get(a2);
  const foldersB1 = bySource.get(b1);
  assert.equal(foldersA1[0], foldersA2[0], 'sessions from the same workspace share its folder');
  assert.notEqual(foldersA1[0], foldersB1[0], 'distinct workspaces with the same basename get distinct folders');
  assert.match(foldersA1[0], /^shared \([0-9a-f]{6}\)$/);
  assert.match(foldersB1[0], /^shared \([0-9a-f]{6}\)$/);
  assert.match(foldersA1[1], /^Plan \([0-9a-f]{6}\)$/);
  assert.match(foldersA2[1], /^Plan \([0-9a-f]{6}\)$/);
  assert.notEqual(foldersA1[1], foldersA2[1], 'same-title sessions in one workspace get distinct folders');
  assert.equal(foldersB1[1], 'Plan');
  console.log('archive folder disambiguation passed', { relative });
} finally {
  fs.rmSync(root, { recursive: true, force: true });
}
