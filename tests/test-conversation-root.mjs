import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { buildLibrary, scanSession } from '../lib/scan-core.js';

const root = fs.mkdtempSync(path.join(os.tmpdir(), 'dsh-session-files-root-'));
const workspace = path.join(root, 'workspace');
fs.mkdirSync(workspace, { recursive: true });
const filePath = path.join(workspace, 'child-output.md');
fs.writeFileSync(filePath, 'output');

function event(seq, callId) {
  return [
    { type: 'tool/call', seq: seq * 2, time: 1000 + seq, data: { callId, name: 'write', arguments: JSON.stringify({ file_path: filePath, content: 'x' }) } },
    { type: 'tool/result', seq: seq * 2 + 1, time: 1001 + seq, data: { message: { role: 'tool', toolCallId: callId, content: [{ type: 'text', text: 'Created' }] }, meta: { operation: 'create', path: filePath } } },
  ];
}
const parentHeader = { id: 'session-parent-1111', cwd: workspace, createdAt: 100 };
const childHeader = { id: 'session-child-2222', cwd: workspace, createdAt: 200, parentSession: parentHeader.id, origin: 'subagent' };
const parent = scanSession({
  session: parentHeader,
  events: [{ type: 'session/title', seq: 0, time: 100, data: { title: 'Parent conversation' } }],
}, parentHeader);
const child = scanSession({
  session: childHeader,
  events: [
    { type: 'session/title', seq: 0, time: 200, data: { title: 'Child worker' } },
    ...event(1, 'call-1'),
  ],
}, childHeader);
assert.equal(child.parentSession, parentHeader.id);
assert.equal(child.origin, 'subagent');
const library = await buildLibrary([parent, child], async (candidate) => {
  if (candidate !== filePath) return null;
  const stat = fs.statSync(candidate);
  return { isFile: true, size: stat.size, mtimeMs: stat.mtimeMs };
});
try {
  assert.equal(library.totalFiles, 1);
  const file = library.files[0];
  assert.equal(file.sessionId, childHeader.id);
  assert.equal(file.sessionTitle, 'Child worker');
  assert.equal(file.conversationSessionId, parentHeader.id, 'subagent output jumps to its top-level parent conversation');
  assert.equal(file.conversationSessionTitle, 'Parent conversation');
  console.log('conversation root mapping passed', {
    owner: file.sessionId,
    conversation: file.conversationSessionId,
    conversationTitle: file.conversationSessionTitle,
  });
} finally {
  fs.rmSync(root, { recursive: true, force: true });
}
