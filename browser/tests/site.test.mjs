import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync, writeFileSync, cpSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../../', import.meta.url)), output = join(root, 'dist');
const filesIn = folder => readdirSync(folder, { withFileTypes: true }).flatMap(entry =>
  entry.isDirectory() ? filesIn(join(folder, entry.name)) : [join(folder, entry.name)]);

test('the deployable package is clean, self-contained and resolves references beneath a Pages project path', () => {
  execFileSync('python3', ['browser/tools/build_site.py'], { cwd: root });
  writeFileSync(join(output, 'stale.txt'), 'old release');
  execFileSync('python3', ['browser/tools/build_site.py'], { cwd: root });
  for (const name of ['index.html', 'editor.html', 'guide.html', 'saves.html', '.nojekyll', 'contributions.txt']) assert.ok(existsSync(join(output, name)), name);
  for (const name of ['stale.txt', 'tools', 'tests', 'main.py', '.git']) assert.ok(!existsSync(join(output, name)), name);
  const prefix = 'https://example.test/Spiel-Info-Q11-2022/';
  function check(reference, file, fromRoot = false) {
    if (/^(?:https?:|data:|#)/.test(reference)) return;
    const base = fromRoot ? prefix : prefix + file.slice(output.length + 1);
    const url = new URL(reference, base);
    assert.ok(url.href.startsWith(prefix), file + ' escapes project path: ' + reference);
    const target = join(output, decodeURIComponent(url.pathname.slice('/Spiel-Info-Q11-2022/'.length)));
    assert.ok(existsSync(target), file + ' has missing reference: ' + reference);
    if (url.hash && target.endsWith('.html')) assert.match(readFileSync(target, 'utf8'), new RegExp('id=["\x27]' + url.hash.slice(1) + '["\x27]'));
  }
  for (const file of filesIn(output)) {
    if (file.endsWith('.html')) for (const [, ref] of readFileSync(file, 'utf8').matchAll(/(?:src|href)="([^"]+)"/g)) check(ref, file);
    if (file.endsWith('.mjs')) for (const [, ref] of readFileSync(file, 'utf8').matchAll(/from\s+['"]([^'"]+)['"]/g)) check(ref, file);
    if (file.endsWith('.css')) for (const [, ref] of readFileSync(file, 'utf8').matchAll(/url\(['"]?([^'"\)]+)['"]?\)/g)) check(ref, file);
  }
  for (const file of filesIn(join(root, 'browser/assets')).filter(file => /\.(png|mp3|wav)$/.test(file))) {
    check('./assets/' + file.slice(join(root, 'browser/assets').length + 1), file, true);
  }
});

test('a changed release versions every script, module import and stylesheet with one content identifier', () => {
  const fixture = mkdtempSync(join(tmpdir(), 'flucht-release-'));
  try {
    cpSync(join(root, 'browser'), join(fixture, 'browser'), { recursive: true });
    const build = () => execFileSync('python3', ['browser/tools/build_site.py'], { cwd: fixture });
    const page = () => readFileSync(join(fixture, 'dist/index.html'), 'utf8');
    const version = () => page().match(/main\.mjs\?v=([a-f0-9]+)/)[1];
    build(); const first = version(); build(); assert.equal(version(), first, 'identical content keeps the cache key');
    writeFileSync(join(fixture, 'browser/style.css'), '\nbody { color: #fff; }', { flag: 'a' });
    build(); const changed = version(); assert.notEqual(changed, first);
    for (const file of filesIn(join(fixture, 'dist'))) {
      if (!/\.(html|mjs)$/.test(file)) continue;
      const source = readFileSync(file, 'utf8');
      const references = file.endsWith('.html') ? [...source.matchAll(/(?:src|href)="(\.\/[^"#]+\.(?:mjs|css)(?:\?[^"#]+)?)"/g)]
        : [...source.matchAll(/from\s+['"]([^'"]+\.mjs(?:\?[^'"]+)?)['"]/g)];
      for (const [, reference] of references) assert.equal(new URL(reference, 'https://example.test/').search, '?v=' + changed, reference);
    }
  } finally { rmSync(fixture, { recursive: true, force: true }); }
});
