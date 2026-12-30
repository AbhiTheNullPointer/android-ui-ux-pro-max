import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, readFileSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { buildSite } from '../scripts/build-site.mjs';
import { AGENTS } from '../src/agents.mjs';
import { loadDatasets } from '../skill/android-ui-ux-pro-max/scripts/lib/search-engine.mjs';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const out = join(mkdtempSync(join(tmpdir(), 'site-')), 'out');
buildSite(out);
const pages = Object.fromEntries(readdirSync(out).filter((f) => f.endsWith('.html')).map((f) => [f, readFileSync(join(out, f), 'utf8')]));

test('website: local links, images and anchors exist', () => {
  for (const [page, html] of Object.entries(pages)) {
    assert.ok(!html.includes('{{'), `${page} has an unfilled value`);
    for (const [, url] of html.matchAll(/(?:href|src)="([^"]+)"/g)) {
      if (/^https?:/.test(url)) continue;
      const [file, hash] = url.split('#');
      assert.ok(existsSync(join(out, file || page)), `${page}: ${url}`);
      if (hash) assert.ok(pages[file || page].includes(`id="${hash}"`), `${page}: ${url}`);
    }
  }
});

test('website: browser files import only what the build ships', () => {
  for (const f of ['site.mjs', 'theme.mjs', 'browse.mjs', 'engine/color.mjs', 'engine/hct.mjs']) {
    for (const [, from] of readFileSync(join(out, f), 'utf8').matchAll(/^import .* from '([^']+)'/gm)) {
      assert.ok(existsSync(join(out, f, '..', from)), `${f}: ${from}`);
    }
  }
});

test('website: the library lists every entry', () => {
  const index = JSON.parse(readFileSync(join(out, 'data', 'index.json'), 'utf8'));
  assert.equal(index.length, [...loadDatasets().values()].reduce((n, d) => n + d.entries.length, 0));
});

test('README: numbers and agents match the skill', () => {
  const readme = read('README.md');
  const data = loadDatasets();
  const all = [...data.values()].flatMap((d) => d.entries);
  const api = JSON.parse(read('skill/android-ui-ux-pro-max/api/material.json'));
  for (const s of [`${data.get('components').entries.length} component guides`, `${all.length} searchable entries`, `${all.filter((e) => e.xml || e.java).length} entries with XML or Java`,
    `${data.get('screens').entries.length} screen patterns`, `${data.get('anti-patterns').entries.length} things to avoid`,
    `${Object.keys(api.styles).length} styles, ${Object.keys(api.attrs).length} attributes and ${Object.keys(api.classes).length} classes`]) assert.ok(readme.includes(s), s);
  for (const a of AGENTS) assert.match(readme, new RegExp(`\\| \`${a.id}\` \\| \`${a.projectDir.replaceAll('.', '\\.')}/\`.*\\| ${a.status} \\|`), a.id);
});
