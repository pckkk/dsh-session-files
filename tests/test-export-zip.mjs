import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createLibrary } from '../index.js';

const root = fs.mkdtempSync(path.join(os.tmpdir(), 'dsh-session-files-export-'));
const workspace = path.join(root, 'workspace');
fs.mkdirSync(path.join(workspace, 'docs'), { recursive: true });
const a = path.join(workspace, 'docs', 'a.md');
const b = path.join(workspace, 'b.txt');
fs.writeFileSync(a, '# Delivered\n');
fs.writeFileSync(b, 'secondary\n');

const session = { id: 'session-export-1', cwd: workspace, createdAt: Date.now() };
const events = [
  { type: 'session/title', seq: 0, time: Date.now(), data: { title: 'Export test' } },
  { type: 'tool/call', seq: 1, time: 1000, data: { callId: 'write-a', name: 'write', arguments: JSON.stringify({ file_path: a, content: 'x' }) } },
  { type: 'tool/result', seq: 2, time: 1001, data: { message: { role: 'tool', toolCallId: 'write-a', content: [{ type: 'text', text: 'Created' }] }, meta: { operation: 'create', path: a } } },
  { type: 'tool/call', seq: 3, time: 1002, data: { callId: 'present-a', name: 'present', arguments: JSON.stringify({ files: [{ path: 'docs/a.md', description: 'Delivered file' }] }) } },
  { type: 'tool/result', seq: 4, time: 1003, data: { message: { role: 'tool', toolCallId: 'present-a', content: [{ type: 'text', text: 'Presented' }] } } },
  { type: 'tool/call', seq: 5, time: 1004, data: { callId: 'write-b', name: 'write', arguments: JSON.stringify({ file_path: b, content: 'x' }) } },
  { type: 'tool/result', seq: 6, time: 1005, data: { message: { role: 'tool', toolCallId: 'write-b', content: [{ type: 'text', text: 'Created' }] }, meta: { operation: 'create', path: b } } },
];
const snapshot = { session, events };
const records = [{ header: session, live: false, persisted: true }];
const library = createLibrary({
  listSessions: async () => records,
  readSession: async () => snapshot,
}, () => undefined, () => undefined, { stateFile: path.join(root, 'state.json') });

async function settled() {
  for (let i = 0; i < 400; i += 1) {
    const current = library.snapshot();
    if (!current.running) return current;
    await new Promise((resolve) => setTimeout(resolve, 10));
  }
  throw new Error('scan did not settle');
}

try {
  library.startScan({ refresh: true });
  const scan = await settled();
  const fileA = scan.data.files.find((file) => file.name === 'a.md');
  assert.ok(fileA.ops.includes('present'), 'present metadata must survive into the library');
  const destination = path.join(root, 'exports');
  const result = await library.exportSessions({ paths: [a, b], destination, locale: 'en' });
  assert.equal(result.exportCount, 1);
  assert.equal(result.fileCount, 2);
  assert.equal(result.exports[0].sessionTitle, 'Export test');
  assert.match(path.basename(result.exports[0].path), /^Export test-export-1\.zip$/);
  assert.ok(fs.existsSync(result.exports[0].path));

  const zipPath = result.exports[0].path;
  const listing = JSON.parse(execFileSync('python3', ['-c', [
    'import json,sys,zipfile',
    'z=zipfile.ZipFile(sys.argv[1])',
    'print(json.dumps({"names":z.namelist(),"manifest":json.loads(z.read("export-manifest.json").decode()),"a":z.read("workspace/Export test/docs/a.md").decode()}))',
  ].join('\n'), zipPath], { encoding: 'utf8' }));
  assert.ok(listing.names.includes('export-manifest.json'));
  assert.ok(listing.names.includes('workspace/Export test/docs/a.md'));
  assert.ok(listing.names.includes('workspace/Export test/b.txt'));
  assert.equal(listing.a, '# Delivered\n');
  assert.equal(listing.manifest.files.length, 2);
  assert.ok(listing.manifest.files.find((file) => file.name === 'a.md').ops.includes('present'));
  assert.equal(listing.manifest.files.find((file) => file.name === 'a.md').zipPath, 'workspace/Export test/docs/a.md');

  console.log('export zip passed', {
    exportCount: result.exportCount,
    filesInZip: result.fileCount,
    zipName: path.basename(zipPath),
  });
} finally {
  library.dispose();
  fs.rmSync(root, { recursive: true, force: true });
}
