import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { loadDatasets } from '../skill/android-ui-ux-pro-max/scripts/lib/search-engine.mjs';

const ds = loadDatasets();
const ids = (d) => new Set(ds.get(d).entries.map((e) => e.id));

test('every dataset has unique ids and required fields', () => {
  for (const [domain, d] of ds) {
    const seen = new Set();
    for (const e of d.entries) {
      assert.ok(e.id && e.name && e.summary, `${domain}/${e.id} missing id/name/summary`);
      assert.ok(!seen.has(e.id), `duplicate ${domain}/${e.id}`);
      seen.add(e.id);
    }
  }
});

test('product references resolve', () => {
  const map = { style: 'styles', palette: 'colors' };
  for (const p of ds.get('products').entries) {
    for (const [k, dom] of Object.entries(map)) assert.ok(ids(dom).has(p[k]), `${p.id}.${k}=${p[k]}`);
    for (const c of p.components) assert.ok(ids('components').has(c), `${p.id} component ${c}`);
    for (const c of p.screens) assert.ok(ids('screens').has(c), `${p.id} screen ${c}`);
    for (const c of p.antiPatterns) assert.ok(ids('anti-patterns').has(c), `${p.id} anti ${c}`);
  }
});

test('style references resolve', () => {
  for (const s of ds.get('styles').entries) {
    assert.ok(ids('typography').has(s.typography), `${s.id} typography`);
    assert.ok(ids('shapes').has(s.shape), `${s.id} shape`);
  }
});

test('screen component references resolve', () => {
  for (const s of ds.get('screens').entries) for (const c of s.components || []) assert.ok(ids('components').has(c), `${s.id} -> ${c}`);
});

test('components carry xml, java, a11y and mistakes', () => {
  for (const c of ds.get('components').entries) {
    for (const k of ['xml', 'java', 'a11y', 'mistakes', 'states', 'theme', 'status']) assert.ok(c[k], `${c.id} missing ${k}`);
    assert.ok(['stable', 'maintenance', 'experimental'].includes(c.status));
  }
});

test('variants, rules and theme notes name only styles and attributes that exist', () => {
  const api = (f) => JSON.parse(readFileSync(new URL(`../skill/android-ui-ux-pro-max/api/${f}.json`, import.meta.url), 'utf8'));
  const material = api('material'); const attrs = { ...api('androidx').attrs, ...material.attrs };
  for (const c of ds.get('components').entries) {
    for (const t of [...(c.variants || []), ...(c.dos || []), ...(c.donts || []), c.theme]) {
      for (const m of t.matchAll(/@style\/([\w.]*\w)/g)) assert.ok(material.styles[m[1]] && !material.styles[m[1]].endsWith('*'), `${c.id}: ${m[1]}`);
      for (const m of t.matchAll(/(?:\?attr\/|app:)(\w+)/g)) assert.ok(attrs[m[1]], `${c.id}: ${m[1]}`);
    }
  }
});

test('every official Material 3 component has rules', () => {
  const m3 = ['top-app-bar', 'collapsing-app-bar', 'search-app-bar', 'badges', 'bottom-sheet', 'button-group', 'buttons', 'cards', 'carousel', 'checkbox-radio', 'chips', 'input-chips', 'assist-chips', 'suggestion-chips', 'date-picker', 'dialogs', 'divider', 'extended-fab', 'fab', 'fab-menu', 'icon-buttons', 'lists', 'loading-indicator', 'menu', 'bottom-navigation', 'navigation-drawer', 'navigation-rail', 'progress', 'search', 'segmented-buttons', 'side-sheet', 'slider', 'snackbar', 'split-button', 'switch', 'tabs', 'text-input', 'time-picker', 'docked-toolbar', 'floating-toolbar', 'tooltips'];
  for (const id of m3) {
    const c = ds.get('components').entries.find((e) => e.id === id);
    assert.ok(c?.dos?.length && c?.donts?.length, id);
  }
});

test('no Kotlin or Compose code in snippets', () => {
  for (const c of ds.get('components').entries) {
    const code = [...(c.java || []), ...(c.xml || [])].join('\n');
    assert.ok(!/\bfun \w+\(|@Composable|\bval \w+ =/.test(code), `${c.id} contains Kotlin/Compose`);
  }
});
