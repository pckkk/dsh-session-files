import assert from 'node:assert/strict';
import { apply } from '../index.js';

const routes = [];
const listeners = new Map();
const cleanups = [];
const sessionQuery = {
  listSessions: async () => [],
  readSession: async () => { throw new Error('unused'); },
};
const sctx = {
  effect(callback, label) {
    const cleanup = callback();
    if (typeof cleanup === 'function') cleanups.push({ label, cleanup });
    return () => {};
  },
  get(name) {
    if (name === 'sessionQuery') return sessionQuery;
    if (name === 'webServer') {
      return {
        register(route) {
          routes.push(route);
          return () => {};
        },
      };
    }
    if (name === 'connection') return { admit(request) { return { peer: { request } }; } };
    return undefined;
  },
  inject(dependencies, callback) {
    assert.deepEqual(dependencies, ['connection.authentication']);
    callback(sctx);
  },
  on(event, listener) {
    listeners.set(event, listener);
    return () => {};
  },
};
const ctx = {
  inject(dependencies, callback) {
    assert.deepEqual(dependencies, ['webServer', 'sessionQuery']);
    callback(sctx);
  },
};
apply(ctx);
assert.deepEqual(routes.map((route) => route.path), [
  '/api/dsh-session-files/scan',
  '/api/dsh-session-files/status',
  '/api/dsh-session-files/read',
  '/api/dsh-session-files/hidden',
  '/api/dsh-session-files/mark',
  '/api/dsh-session-files/favorite',
  '/api/dsh-session-files/favorite-folder',
  '/api/dsh-session-files/organize',
  '/api/dsh-session-files/undo',
  '/api/dsh-session-files/export',
  '/api/dsh-session-files/reveal',
]);
assert.ok(routes.every((route) => route.kind === 'exact'));
assert.equal(typeof listeners.get('session/event'), 'function');
assert.doesNotThrow(() => listeners.get('session/event')({ id: 'session-x' }, { type: 'tool/result' }));
let rejected = false;
await routes.find((route) => route.path.endsWith('/scan')).handler(
  { headers: { host: 'example.invalid', origin: 'http://evil.invalid' }, method: 'POST', resume() {} },
  {
    writeHead() {},
    end(payload) { rejected = JSON.parse(payload).ok === false; },
  },
);
assert.equal(rejected, true, 'cross-origin requests must fail closed');
for (const item of cleanups.reverse()) item.cleanup();
console.log('host apply smoke test passed', { routes: routes.length, events: [...listeners.keys()] });
