import assert from 'node:assert/strict';
import { readFile, stat } from 'node:fs/promises';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const required = ['index.html','styles.css','app.js','search.mjs','corpus.mjs','manus-routes.json','assets/icon.svg','assets/discover-wave.jpg'];
for (const file of required) {
  const source = await readFile(resolve(root, 'apps/pages/site', file));
  const output = await readFile(resolve(root, 'docs', file));
  assert.deepEqual(output, source, `${file} must match its source`);
  assert.ok(output.length > 0, `${file} must be nonempty`);
}
const html = await readFile(resolve(root, 'docs/index.html'), 'utf8');
assert.ok(html.includes('SAMPLE DEMO') && html.includes('not a live web index'), 'Site must label sample-data limitations');
for (const match of html.matchAll(/(?:src|href)="(\.\/[^"#]+)"/g)) await stat(resolve(root, 'docs', match[1]));
assert.ok(!/(?:src|href)="\/[^/]/.test(html), 'Assets must be repository-relative for Pages');
const app = await readFile(resolve(root, 'docs/app.js'), 'utf8');
assert.ok(!/\b(?:fetch|XMLHttpRequest)\s*\(/.test(app), 'Pages demo must not depend on a server or paid API');
assert.ok(!/\.innerHTML\s*=/.test(app), 'Render query and source text safely');
assert.ok((await stat(resolve(root, 'docs/.nojekyll'))).isFile());
console.log('Pages packaging checks passed: source parity, relative assets, sample labels, no API dependency, safe text rendering.');
