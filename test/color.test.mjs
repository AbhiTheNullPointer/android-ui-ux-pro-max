import { test } from 'node:test';
import assert from 'node:assert/strict';
import { contrastRatio, generateScheme, validateScheme, normalizeHex, toColorsXml } from '../skill/android-ui-ux-pro-max/scripts/lib/color.mjs';
import { loadDatasets } from '../skill/android-ui-ux-pro-max/scripts/lib/search-engine.mjs';

test('contrast of black on white is 21', () => {
  assert.equal(Math.round(contrastRatio('#000000', '#FFFFFF')), 21);
});

test('normalizeHex expands shorthand and rejects invalid input', () => {
  assert.equal(normalizeHex('#abc'), '#AABBCC');
  assert.throws(() => normalizeHex('blue'), /Invalid hex/);
});

test('every palette seed yields schemes meeting 4.5:1 for all role pairs, light and dark', () => {
  for (const p of loadDatasets().get('colors').entries) {
    const s = generateScheme(p.seed);
    for (const mode of ['light', 'dark']) {
      const bad = validateScheme(s[mode]).filter((c) => !c.ok);
      assert.deepEqual(bad, [], `${p.id} ${mode}`);
    }
  }
});

test('colors xml uses md_theme_ names', () => {
  const xml = toColorsXml(generateScheme('#6750A4').light);
  assert.match(xml, /<color name="md_theme_primary">#[0-9A-F]{6}<\/color>/);
});
