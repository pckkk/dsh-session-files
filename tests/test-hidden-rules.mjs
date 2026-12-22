import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createLibrary } from '../index.js';

const root = fs.mkdtempSync(path.join(os.tmpdir(), 'dsh-session-files-hidden-'));
const workspace = path.join(root, 'workspace');
const outside = path.join(root, 'outside');
const relativeFiles = [
  'notes/keep.md',
  'notes/temp.tmp',
  'node_modules/pkg/index.js',
  '.DS_Store',
  'src/.DS_Store',
  'dist/app.js',
];
for (const relative of relativeFiles) {
  const filePath = path.join(workspace, relative);
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, relative);
}
const outsideFile = path.join(outside, 'cache.tmp');
fs.mkdirSync(outside, { recursive: true });
fs.writeFileSync(outsideFile, 'cache');
const allFiles = [...relativeFiles.map((relative) => path.join(workspace, relative)), outsideFile];

const session = { id: 'session-hidden-1', cwd: workspace, createdAt: Date.now() };
const events = [{ type: 'session/title', seq: 1, time: Date.now(), data: { title: 'Hidden rules' } }];
let seq = 2;
for (const filePath of allFiles) {
  const callId = `call-${seq}`;
  events.push(
    { type: 'tool/call', seq: seq++, time: Date.now(), data: { callId, name: 'write', arguments: JSON.stringify({ file_path: filePath, content: 'x' }) } },
    { type: 'tool/result', seq: seq++, time: Date.now(), data: { message: { role: 'tool', toolCallId: callId, content: [{ type: 'text', text: 'Created' }] }, meta: { operation: 'create', path: filePath } } },
  );
}
const snapshot = { session, events };
const records = [{ header: session, live: false, persisted: true }];
const library = createLibrary({
  listSessions: async () => records,
  readSession: async () => snapshot,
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
  library.startScan({ refresh: true });
  const state = await settled();
  assert.equal(state.data.totalFiles, allFiles.length);

  let result = library.hidden({
    patterns: ['./**/*.tmp', '**/node_modules/**', '**/.DS_Store', '**/node_modules/**', '', '   '],
  });
  assert.deepEqual(result.patterns, ['**/*.tmp', '**/node_modules/**', '**/.DS_Store']);
  const hidden = new Set(result.paths);
  for (const expected of [
    path.join(workspace, 'notes/temp.tmp'),
    path.join(workspace, 'node_modules/pkg/index.js'),
    path.join(workspace, '.DS_Store'),
    path.join(workspace, 'src/.DS_Store'),
    outsideFile,
  ]) assert.ok(hidden.has(expected), `expected hidden: ${expected}`);
  assert.equal(hidden.has(path.join(workspace, 'notes/keep.md')), false);
  assert.equal(hidden.has(path.join(workspace, 'dist/app.js')), false);

  result = library.hidden({ patterns: ['dist/**'] });
  assert.deepEqual(result.paths, [path.join(workspace, 'dist/app.js')]);

  const absoluteKeepPattern = path.join(workspace, 'notes/keep.md').replace(/\\/g, '/');
  result = library.hidden({ patterns: [absoluteKeepPattern] });
  assert.deepEqual(result.paths, [path.join(workspace, 'notes/keep.md')], 'leading-slash absolute globs must match absolute paths');

  result = library.hidden({ patterns: [] });
  assert.deepEqual(result.paths, []);

  result = library.hidden({ patterns: ['['] });
  assert.deepEqual(result.paths, [], 'unusable glob hides nothing and does not throw');

  console.log('hidden rules passed', {
    hiddenByDefaultRules: hidden.size,
    examples: ['**/*.tmp', '**/node_modules/**', '**/.DS_Store'],
  });
} finally {
  library.dispose();
  fs.rmSync(root, { recursive: true, force: true });
}
