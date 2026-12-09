import { test } from 'node:test';
import assert from 'node:assert/strict';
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

test('no Kotlin or Compose code in snippets', () => {
  for (const c of ds.get('components').entries) {
    const code = [...(c.java || []), ...(c.xml || [])].join('\n');
    assert.ok(!/\bfun \w+\(|@Composable|\bval \w+ =/.test(code), `${c.id} contains Kotlin/Compose`);
  }
});
