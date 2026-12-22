import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createLibrary } from '../index.js';

const root = fs.mkdtempSync(path.join(os.tmpdir(), 'dsh-session-files-favorites-'));
const workspace = path.join(root, 'workspace');
fs.mkdirSync(workspace, { recursive: true });
const files = ['a.md', 'b.md', 'c.txt'].map((name) => path.join(workspace, name));
for (const filePath of files) fs.writeFileSync(filePath, `content of ${path.basename(filePath)}`);

const session = { id: 'session-favorite-1', cwd: workspace, createdAt: Date.now() };
const events = [{ type: 'session/title', seq: 1, time: Date.now(), data: { title: 'Favorites test' } }];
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
async function expectCode(action, code) {
  try {
    await action();
  } catch (error) {
    assert.equal(error.code, code);
    return;
  }
  assert.fail(`expected ${code}`);
}

try {
  library.touch();
  library.startScan({ refresh: true });
  let state = await settled(library);
  assert.deepEqual(state.favoriteFolders, []);
  assert.equal(byName(state, 'a.md').favorite, false);
  assert.equal(byName(state, 'a.md').favoriteFolderId, null);

  const created = library.favoriteFolder({ action: 'create', name: '  资料  ' });
  const folderA = created.folder;
  assert.equal(folderA.name, '资料');
  assert.equal(created.statePersisted, true);
  const revisionAfterCreate = library.snapshot().stateRevision;
  assert.ok(Number.isFinite(revisionAfterCreate) && revisionAfterCreate > 0);
  await expectCode(() => library.favoriteFolder({ action: 'create', name: '资料' }), 'favorite-folder-exists');
  const folderB = library.favoriteFolder({ action: 'create', name: '项目' }).folder;
  assert.equal(library.snapshot().favoriteFolders.length, 2);

  const renamed = library.favoriteFolder({ action: 'rename', id: folderA.id, name: '研究' });
  assert.equal(renamed.folder.name, '研究');
  state = library.snapshot();
  assert.equal(state.favoriteFolders.find((folder) => folder.id === folderA.id).name, '研究');

  let result = library.favorite({ paths: [files[0], files[1]], favorite: true, folderId: folderA.id });
  assert.equal(result.updates.every((update) => update.favorite === true && update.favoriteFolderId === folderA.id), true);
  state = library.snapshot();
  assert.ok(state.stateRevision > revisionAfterCreate);
  assert.equal(state.stateRevision, library.revision());
  assert.equal(byName(state, 'a.md').favorite, true);
  assert.equal(byName(state, 'a.md').favoriteFolderId, folderA.id);
  assert.equal(byName(state, 'b.md').favoriteFolderId, folderA.id);

  result = library.favorite({ paths: [files[2]], favorite: true });
  assert.equal(result.updates[0].favorite, true);
  assert.equal(result.updates[0].favoriteFolderId, null);
  result = library.favorite({ paths: [files[2]], favorite: true, folderId: folderB.id });
  assert.equal(result.updates[0].favoriteFolderId, folderB.id);
  assert.equal(byName(library.snapshot(), 'c.txt').favoriteFolderId, folderB.id);

  await expectCode(() => library.favorite({ paths: [files[2]], favorite: true, folderId: 'missing' }), 'favorite-folder-not-found');
  await expectCode(() => library.favorite({ paths: ['/not/in/scan'], favorite: true }), 'empty-favorite-selection');

  result = library.favorite({ paths: [files[0]], favorite: false });
  assert.equal(result.updates[0].favorite, false);
  state = library.snapshot();
  assert.equal(byName(state, 'a.md').favorite, false);
  assert.equal(byName(state, 'b.md').favorite, true);

  // Favoriting is independent from ignore/organize state.
  library.mark({ paths: [files[1]], ignored: true });
  assert.equal(byName(library.snapshot(), 'b.md').favorite, true);
  assert.equal(byName(library.snapshot(), 'b.md').status, 'ignored');
  library.mark({ paths: [files[1]], ignored: false });

  const archive = path.join(root, 'archive');
  const organized = await library.organize({ paths: [files[1]], destination: archive, locale: 'zh', move: false });
  assert.equal(byName(library.snapshot(), 'b.md').favoriteFolderId, folderA.id);
  await library.undo({ operationId: organized.operationId });
  assert.equal(byName(library.snapshot(), 'b.md').favorite, true);
  assert.equal(byName(library.snapshot(), 'b.md').favoriteFolderId, folderA.id);

  // Removing a folder keeps its favorites, moving them to Unfiled.
  result = library.favoriteFolder({ action: 'delete', id: folderB.id });
  assert.equal(result.favoriteFolders.some((folder) => folder.id === folderB.id), false);
  assert.equal(result.updates.find((update) => update.path === files[2]).favorite, true);
  assert.equal(result.updates.find((update) => update.path === files[2]).favoriteFolderId, null);
  state = library.snapshot();
  assert.equal(byName(state, 'c.txt').favorite, true);
  assert.equal(byName(state, 'c.txt').favoriteFolderId, null);
  assert.equal(state.favoriteFolders.length, 1);
  assert.equal(JSON.parse(fs.readFileSync(stateFile, 'utf8')).version, 2);

  // Favorites and folders survive a fresh library instance.
  library.dispose();
  const second = createLibrary(sessionQuery, () => undefined, () => undefined, { stateFile });
  second.startScan({ refresh: true });
  state = await settled(second);
  assert.ok(state.stateRevision >= revisionAfterCreate);
  assert.equal(state.favoriteFolders.length, 1);
  assert.equal(state.favoriteFolders[0].name, '研究');
  assert.equal(byName(state, 'a.md').favorite, false);
  assert.equal(byName(state, 'b.md').favorite, true);
  assert.equal(byName(state, 'b.md').favoriteFolderId, folderA.id);
  assert.equal(byName(state, 'c.txt').favorite, true);
  assert.equal(byName(state, 'c.txt').favoriteFolderId, null);
  second.dispose();

  // A folder reference missing from the folder list is normalized on load.
  const raw = JSON.parse(fs.readFileSync(stateFile, 'utf8'));
  raw.favorites[files[2]].folderId = 'missing-folder';
  raw.favoriteFolders.push({ id: 'bad', name: '   ' });
  fs.writeFileSync(stateFile, JSON.stringify(raw));
  const third = createLibrary(sessionQuery, () => undefined, () => undefined, { stateFile });
  third.startScan({ refresh: true });
  state = await settled(third);
  assert.equal(byName(state, 'c.txt').favorite, true);
  assert.equal(byName(state, 'c.txt').favoriteFolderId, null);
  assert.equal(state.favoriteFolders.some((folder) => folder.id === 'bad'), false);
  third.dispose();

  console.log('favorites and favorite folders passed', {
    folders: state.favoriteFolders.length,
    favorites: state.data.files.filter((file) => file.favorite).length,
    persisted: true,
  });
} finally {
  library.dispose();
  fs.rmSync(root, { recursive: true, force: true });
}
