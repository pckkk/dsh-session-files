import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const tests = [
  'test-client-module.cjs',
  'test-host-apply-smoke.mjs',
  'test-favorites.mjs',
  'test-organize-undo.mjs',
  'test-export-zip.mjs',
  'test-hidden-rules.mjs',
  'test-read-preview.mjs',
  'test-refresh-strategy.mjs',
  'test-conversation-root.mjs',
  'test-scan-core.mjs',
  'test-archive-folders.mjs',
];

for (const name of tests) {
  const file = fileURLToPath(new URL(name, import.meta.url));
  execFileSync(process.execPath, [file], { stdio: 'inherit' });
}
console.log(`All ${tests.length} test files passed.`);
