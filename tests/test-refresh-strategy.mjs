import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createLibrary } from '../index.js';

const root = fs.mkdtempSync(path.join(os.tmpdir(), 'dsh-session-files-refresh-'));
const workspace = path.join(root, 'workspace');
fs.mkdirSync(workspace, { recursive: true });
const firstFile = path.join(workspace, 'first.md');
const secondFile = path.join(workspace, 'second.md');
fs.writeFileSync(firstFile, 'first');

function eventFor(filePath, index) {
  const callId = `call-${index}`;
  return [
    {
      type: 'tool/call', seq: index * 2, time: Date.now() + index, data: {
        callId, name: 'write', arguments: JSON.stringify({ file_path: filePath, content: 'x' }),
      },
    },
    {
      type: 'tool/result', seq: index * 2 + 1, time: Date.now() + index + 1, data: {
        message: { role: 'tool', toolCallId: callId, content: [{ type: 'text', text: 'Created file' }] },
        meta: { operation: 'create', path: filePath },
      },
    },
  ];
}

const header = { id: 'session-refresh-1', cwd: workspace, createdAt: Date.now() };
const snapshot = {
  session: header,
  events: [
    { type: 'session/title', seq: 0, time: Date.now(), data: { title: 'Refresh test' } },
    ...eventFor(firstFile, 1),
  ],
};
const snapshots = new Map([[header.id, snapshot]]);
const records = [{ header, live: false, persisted: true }];
const library = createLibrary({
  listSessions: async () => records,
  readSession: async (id) => snapshots.get(id),
}, () => undefined, () => undefined, { stateFile: null });

async function settled() {
  for (let i = 0; i < 400; i += 1) {
    const state = library.snapshot();
    if (!state.running) return state;
    await new Promise((resolve) => setTimeout(resolve, 10));
  }
  throw new Error('scan did not settle');
}

try {
  let state = library.startScan({ refresh: true });
  assert.equal(state.running, true);
  state = await settled();
  assert.equal(state.data.totalFiles, 1);
  assert.equal(state.dirty, false);

  // No page heartbeat: an invalidation is remembered but does not schedule work.
  library.invalidate();
  state = library.snapshot();
  assert.equal(state.dirty, true);
  assert.equal(state.running, false);
  await new Promise((resolve) => setTimeout(resolve, 900));
  assert.equal(library.snapshot().running, false);

  // A dirty library bypasses the normal cache on the next scan request.
  state = library.startScan({ refresh: false });
  assert.equal(state.running, true);
  state = await settled();
  assert.equal(state.data.totalFiles, 1);
  assert.equal(state.dirty, false);

  // While the page is active, new session/file output triggers a debounced rescan.
  snapshot.events.push(...eventFor(secondFile, 2));
  fs.writeFileSync(secondFile, 'second');
  library.touch();
  library.invalidate();
  await new Promise((resolve) => setTimeout(resolve, 850));
  state = await settled();
  assert.equal(state.data.totalFiles, 2, 'active page auto-rescan picks up the new file');
  assert.equal(state.dirty, false);
  assert.ok(state.data.files.some((file) => file.name === 'second.md'));

  console.log('refresh strategy passed', {
    filesBefore: 1,
    filesAfter: 2,
    cacheStillHadDirtyFlag: true,
  });
} finally {
  library.dispose();
  fs.rmSync(root, { recursive: true, force: true });
}
