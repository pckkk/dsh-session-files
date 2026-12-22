import assert from 'node:assert/strict';
import path from 'node:path';
import { archiveSegments, buildLibrary, scanSession, titleOf } from '../lib/scan-core.js';

const call = (seq, time, callId, name, args) => ({
  type: 'tool/call', seq, time, data: { turn: 1, step: 1, callId, name, arguments: JSON.stringify(args) },
});
const result = (seq, time, callId, meta, text = 'ok', isError = false) => ({
  type: 'tool/result', seq, time, data: {
    turn: 1, step: 1, message: { role: 'tool', toolCallId: callId, isError, content: [{ type: 'text', text }] }, meta,
  },
});

const cwd = '/tmp/dsf-fixture/project';
const snapshot = {
  session: { id: 'session-a', cwd, createdAt: 1000 },
  events: [
    { type: 'user/message', seq: 1, time: 1001, data: { content: [{ type: 'text', text: 'Write a guide' }], source: { kind: 'user' } } },
    call(2, 1100, 'c1', 'write', { file_path: path.join(cwd, 'out', 'guide.md'), content: 'x' }),
    result(3, 1101, 'c1', { operation: 'create', path: path.join(cwd, 'out', 'guide.md') }),
    call(4, 1200, 'c2', 'edit', { file_path: path.join(cwd, 'out', 'guide.md'), old_string: 'x', new_string: 'y' }),
    result(5, 1201, 'c2', { path: path.join(cwd, 'out', 'guide.md') }),
    call(6, 1300, 'c3', 'write', { file_path: path.join(cwd, 'failed.txt') }),
    result(7, 1301, 'c3', { operation: 'update', path: path.join(cwd, 'failed.txt') }, 'failed', true),
    call(8, 1400, 'c4', 'apply_patch', { input: `*** Begin Patch\n*** Add File: ${path.join(cwd, 'src', 'app.js')}\n+const a = 1;\n*** Update File: ${path.join(cwd, 'README.md')}\n@@\n-a\n+b\n*** Delete File: ${path.join(cwd, 'old.txt')}\n*** Move to: ${path.join(cwd, 'docs', 'moved.md')}\n*** End Patch` }),
    result(9, 1401, 'c4', { diffs: [] }, 'Success. Updated the following files:\nA src/app.js'),
    call(10, 1500, 'c5', 'present', { files: [{ path: 'out/guide.md', description: 'Final guide' }, 'report.pdf'] }),
    result(11, 1501, 'c5', {}, 'Presented'),
    call(12, 1600, 'c6', 'document_convert', { input: path.join(cwd, 'report.docx'), format: 'pdf' }),
    result(13, 1601, 'c6', { path: path.join(cwd, 'report.docx'), file: '/tmp/outside/converted.pdf' }, 'Converted'),
    { type: 'session/title', seq: 14, time: 2000, data: { title: 'Guide session' } },
  ],
};
const parsed = scanSession(snapshot, snapshot.session);
assert.equal(parsed.title, 'Guide session');
assert.equal(parsed.files.length, 6);
assert.equal(parsed.files.find((file) => file.path.endsWith('guide.md')).ops.includes('present'), true);
assert.equal(parsed.files.find((file) => file.path.endsWith('guide.md')).description, 'Final guide');
assert.equal(parsed.files.find((file) => file.path.endsWith('old.txt')), undefined);
assert.equal(parsed.files.find((file) => file.path.endsWith('failed.txt')), undefined);
assert.equal(parsed.files.find((file) => file.path.endsWith('moved.md')).tool, 'apply_patch');
assert.equal(parsed.files.find((file) => file.path.endsWith('app.js')).ops[0], 'add-file');
assert.equal(parsed.files.find((file) => file.path.endsWith('converted.pdf')).path, '/tmp/outside/converted.pdf');

assert.equal(titleOf([{ type: 'user/message', data: { content: [{ type: 'text', text: 'Fallback title' }], source: { kind: 'user' } } }]), 'Fallback title');
assert.equal(titleOf([{ type: 'user/message', data: { content: [{ type: 'text', text: 'Approval' }], source: { kind: 'user-approval' } } }]), '');

const snapshotB = {
  session: { id: 'session-b', cwd: '/tmp/dsf-fixture/second', createdAt: 3000 },
  events: [
    { type: 'user/message', seq: 1, time: 3001, data: { content: [{ type: 'text', text: 'Second session' }], source: { kind: 'user' } } },
    call(2, 3100, 'd1', 'write', { file_path: path.join(cwd, 'out', 'guide.md'), content: 'new' }),
    result(3, 3101, 'd1', { operation: 'update', path: path.join(cwd, 'out', 'guide.md') }),
    call(4, 3200, 'd2', 'write', { file_path: path.join('/tmp/dsf-fixture/second', 'local.csv'), content: 'a,b' }),
    result(5, 3201, 'd2', { operation: 'create', path: path.join('/tmp/dsf-fixture/second', 'local.csv') }),
  ],
};
const parsedB = scanSession(snapshotB, snapshotB.session);
assert.equal(parsedB.title, 'Second session');
const exists = new Set([
  path.join(cwd, 'out', 'guide.md'), path.join(cwd, 'src', 'app.js'), path.join(cwd, 'README.md'),
  path.join(cwd, 'docs', 'moved.md'), '/tmp/outside/converted.pdf', path.join('/tmp/dsf-fixture/second', 'local.csv'),
]);
const library = await buildLibrary([parsed, parsedB], async (filePath) => exists.has(filePath) ? { isFile: true, size: 10 + filePath.length, mtimeMs: filePath.endsWith('guide.md') ? 5000 : 4000 } : null, 9999);
assert.equal(library.totalFiles, 6);
assert.equal(library.missingCandidates, 1);
const guide = library.files.find((file) => file.path.endsWith('guide.md'));
assert.equal(guide.sessionId, 'session-b');
assert.equal(guide.sessionCount, 2);
assert.equal(guide.relativePath, 'guide.md');
assert.equal(guide.insideWorkspace, false);
assert.equal(library.files.find((file) => file.path.endsWith('converted.pdf')).relativePath, 'converted.pdf');
assert.equal(library.workspaceCount, 2);
const segments = archiveSegments(guide);
assert.deepEqual(segments, ['second', 'Second session', '外部文件', 'guide.md']);
assert.deepEqual(archiveSegments(guide, { language: 'en' }), ['second', 'Second session', 'External files', 'guide.md']);
assert.deepEqual(archiveSegments(guide, { workspaceDir: 'W', sessionDir: 'S' }), ['W', 'S', '外部文件', 'guide.md']);
assert.deepEqual(
  archiveSegments({ ...guide, sessionTitle: `会话 ${guide.sessionId.slice(-8)}` }, { language: 'en' }),
  ['second', `Untitled session ${guide.sessionId.slice(-8)}`, 'External files', 'guide.md'],
);
const local = library.files.find((file) => file.path.endsWith('local.csv'));
assert.equal(local.relativePath, 'local.csv');
assert.equal(local.insideWorkspace, true);
assert.equal(archiveSegments({ ...guide, relativePath: '../../etc/passwd', insideWorkspace: true }).includes('..'), false);
assert.equal(archiveSegments({ ...guide, relativePath: 'a/../../b.md', insideWorkspace: true }).includes('..'), false);
console.log('scan-core tests passed', { files: library.totalFiles, workspaces: library.workspaceCount, guide: guide.sessionTitle });
