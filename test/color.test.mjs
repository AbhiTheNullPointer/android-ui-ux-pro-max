import { test } from 'node:test';
import assert from 'node:assert/strict';
import { contrastRatio, generateScheme, hexToRgb, normalizeHex, toColorsXml, validateScheme } from '../skill/android-ui-ux-pro-max/scripts/lib/color.mjs';
import { rgbToHct } from '../skill/android-ui-ux-pro-max/scripts/lib/hct.mjs';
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

test('HCT matches reference values for the sRGB primaries', () => {
  // Published CAM16/HCT values for the sRGB primaries.
  for (const [hex, h, c, t] of [['#FF0000', 27.41, 113.36, 53.23], ['#00FF00', 142.14, 108.41, 87.74], ['#0000FF', 282.79, 87.23, 32.3]]) {
    const { hue, chroma, tone } = rgbToHct(hexToRgb(hex));
    assert.ok(Math.abs(hue - h) < 0.1 && Math.abs(chroma - c) < 0.1 && Math.abs(tone - t) < 0.1, `${hex}: ${hue} ${chroma} ${tone}`);
  }
});
