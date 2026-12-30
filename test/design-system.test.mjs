import { test } from 'node:test';
import assert from 'node:assert/strict';
import { generateDesignSystem, toMarkdown, emitResources } from '../skill/android-ui-ux-pro-max/scripts/lib/design-system.mjs';

test('learning app resolves education style and all 12 sections', () => {
  const ds = generateDesignSystem({ query: 'online learning app for students', projectName: 'Demo' });
  assert.equal(ds.matchedProduct.id, 'education');
  const md = toMarkdown(ds);
  for (let i = 1; i <= 12; i++) assert.match(md, new RegExp(`## ${i}\\. `));
});

test('custom seed and style override are honoured', () => {
  const ds = generateDesignSystem({ query: 'banking app', seed: '#ff5722', style: 'premium-dark' });
  assert.equal(ds.scheme.seed, '#FF5722');
  assert.equal(ds.style.id, 'premium-dark');
  assert.ok([...ds.contrast.light, ...ds.contrast.dark].every((c) => c.ok));
});

test('unrecognised query falls back to generic category', () => {
  const ds = generateDesignSystem({ query: 'zzzz qqqq' });
  assert.equal(ds.matchedProduct.fallback, true);
});

test('unknown style is an error', () => {
  assert.throws(() => generateDesignSystem({ query: 'x', style: 'nope' }), /Unknown style/);
});

test('emitted resources include day and night files and a theme with Material3 parent', () => {
  const r = emitResources(generateDesignSystem({ query: 'music player' }));
  for (const f of ['values/colors', 'values-night/colors', 'values/themes', 'values-night/themes', 'values/attrs', 'values/type', 'values/shape', 'values/dimens', 'values-w600dp/dimens', 'values-w840dp/dimens', 'values-w1200dp/dimens']) assert.ok(r[`res/${f}.xml`], f);
  assert.match(r['res/values/themes.xml'], /parent="Theme\.Material3\.DayNight\.NoActionBar"/);
  assert.match(r['res/values/themes.xml'], /<item name="colorOnPrimaryContainer">@color\/md_theme_onPrimaryContainer<\/item>/);
});
