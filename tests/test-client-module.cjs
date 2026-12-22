const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, '..', 'client.js'), 'utf8');
let loaded;
const sandbox = {
  window: { __ModuleLoader__: { load(definition) { loaded = definition; } } },
  console,
  URL,
  setTimeout,
  clearTimeout,
  document: undefined,
};
vm.runInNewContext(source, sandbox, { filename: 'client.js' });
assert.equal(loaded.id, '@local/dsh-session-files');
assert.equal(typeof loaded.factory, 'function');

const fakeReact = {
  createElement() { return {}; },
  useEffect() {},
  useMemo() {},
  useRef() { return { current: null }; },
  useState(initial) { return [typeof initial === 'function' ? initial() : initial, () => {}]; },
};
const fakePrimitives = {
  MarkdownText() { return {}; },
};
const requestedModules = [];
const plugin = loaded.factory((name) => {
  requestedModules.push(name);
  if (name === '@deepseek-ai/dsh-client-ui-primitives/client') return fakePrimitives;
  return fakeReact;
});
assert.ok(requestedModules.includes('@deepseek-ai/dsh-client-ui-primitives/client'));
assert.deepEqual(Array.from(plugin.inject), ['slots', 'locale']);
assert.equal(typeof plugin.apply, 'function');

const dictionaries = {};
const registrations = [];
const cleanups = [];
const fakeLocale = {
  register(namespace, locale, dict) {
    assert.equal(dictionaries[locale], undefined);
    dictionaries[locale] = dict;
    return () => { delete dictionaries[locale]; };
  },
  bind(namespace) {
    return (key, params) => {
      const dict = dictionaries.zh && dictionaries.zh[key] !== undefined ? dictionaries.zh : dictionaries.en;
      let text = dict?.[key] ?? key;
      if (params) text = text.replace(/\{(\w+)\}/g, (match, name) => (name in params ? String(params[name]) : match));
      return text;
    };
  },
  getLocale() { return { active: 'zh', locales: [], revision: 0 }; },
  subscribe() { return () => {}; },
};
const fakeUiWorkspace = { pickDirectory: async () => null };
const ctx = {
  effect(callback) { const cleanup = callback(); if (typeof cleanup === 'function') cleanups.push(cleanup); return () => {}; },
  get(name) {
    if (name === 'locale') return fakeLocale;
    if (name === 'uiWorkspace') return fakeUiWorkspace;
    return undefined;
  },
  slots: {
    inject(owner, callback) { assert.ok(owner === 'sidebar.panellist' || owner === 'main' || owner === 'shell.overlay'); return callback(); },
    register(options, component) { registrations.push({ options, component }); return () => {}; },
  },
};
plugin.apply(ctx);
assert.ok(dictionaries.zh, 'Chinese dictionary registered');
assert.ok(dictionaries.en, 'English dictionary registered');
assert.deepEqual(Object.keys(dictionaries.zh).sort(), Object.keys(dictionaries.en).sort());
const sidebar = registrations.find((item) => item.options.name === 'sidebar.panellist');
const main = registrations.find((item) => item.options.name === 'main');
const overlay = registrations.find((item) => item.options.name === 'shell.overlay');
assert.ok(sidebar && sidebar.options.id === 'dsh-session-files' && sidebar.options.order === 26);
assert.ok(main && main.options.key === 'dsh-session-files');
assert.ok(overlay && overlay.options.id === 'dsh-session-files-preview-feedback');
assert.equal(typeof sidebar.options.label, 'function');
assert.ok(sidebar.options.label().includes('文件') || sidebar.options.label().length > 0);
assert.equal(typeof sidebar.component, 'function');
assert.equal(typeof main.component, 'function');
const literalKeys = [...source.matchAll(/\bt\('([^']+)'/g)].map((match) => match[1]);
const missing = [...new Set(literalKeys)].filter((key) => !(key in dictionaries.en));
assert.deepEqual(missing, []);
assert.ok(Object.keys(dictionaries.en).includes('defaultDestination'));
const summary = {
  keys: Object.keys(dictionaries.en).length,
  registrations: registrations.map((item) => item.options.name + ':' + (item.options.id || item.options.key)),
  sidebarLabel: sidebar.options.label(),
};
for (const cleanup of cleanups.reverse()) cleanup();
console.log('client module smoke test passed', summary);
