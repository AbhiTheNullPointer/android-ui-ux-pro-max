// Color utilities: contrast math and an approximate Material 3 tonal-palette generator.
// Tones approximate CIE L* by matching relative luminance. Final production palettes should
// still be generated with Material Theme Builder / material-color-utilities (HCT).

/** @typedef {{h:number,s:number,l:number}} Hsl */

export function normalizeHex(hex) {
  let h = String(hex).trim().replace(/^#/, '');
  if (h.length === 3) h = h.split('').map((c) => c + c).join('');
  if (!/^[0-9a-fA-F]{6}$/.test(h)) throw new Error(`Invalid hex color: "${hex}" (expected #RGB or #RRGGBB)`);
  return `#${h.toUpperCase()}`;
}

export function hexToRgb(hex) {
  const h = normalizeHex(hex).slice(1);
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
}

export function rgbToHex([r, g, b]) {
  const c = (v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0');
  return `#${c(r)}${c(g)}${c(b)}`.toUpperCase();
}

/** @returns {Hsl} h in degrees, s and l in 0..1 */
export function rgbToHsl([r, g, b]) {
  const rn = r / 255, gn = g / 255, bn = b / 255;
  const max = Math.max(rn, gn, bn), min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  const d = max - min;
  if (d === 0) return { h: 0, s: 0, l };
  const s = d / (1 - Math.abs(2 * l - 1));
  let h;
  if (max === rn) h = ((gn - bn) / d) % 6;
  else if (max === gn) h = (bn - rn) / d + 2;
  else h = (rn - gn) / d + 4;
  h = (h * 60 + 360) % 360;
  return { h, s, l };
}

/** @param {Hsl} hsl */
export function hslToRgb({ h, s, l }) {
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const hp = (((h % 360) + 360) % 360) / 60;
  const x = c * (1 - Math.abs((hp % 2) - 1));
  let r = 0, g = 0, b = 0;
  if (hp < 1) [r, g, b] = [c, x, 0];
  else if (hp < 2) [r, g, b] = [x, c, 0];
  else if (hp < 3) [r, g, b] = [0, c, x];
  else if (hp < 4) [r, g, b] = [0, x, c];
  else if (hp < 5) [r, g, b] = [x, 0, c];
  else [r, g, b] = [c, 0, x];
  const m = l - c / 2;
  return [(r + m) * 255, (g + m) * 255, (b + m) * 255];
}

export function luminance(hex) {
  const lin = hexToRgb(hex).map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * lin[0] + 0.7152 * lin[1] + 0.0722 * lin[2];
}

/** WCAG 2.x contrast ratio, 1..21. */
export function contrastRatio(a, b) {
  const la = luminance(a), lb = luminance(b);
  const [hi, lo] = la > lb ? [la, lb] : [lb, la];
  return (hi + 0.05) / (lo + 0.05);
}

function toneToLuminance(tone) {
  const t = Math.max(0, Math.min(100, tone));
  return t > 8 ? ((t + 16) / 116) ** 3 : t / 903.3;
}

/** Color with the given hue/saturation whose luminance matches Material tone (0..100). */
export function tonalColor(hue, saturation, tone) {
  if (tone <= 0) return '#000000';
  if (tone >= 100) return '#FFFFFF';
  const target = toneToLuminance(tone);
  let lo = 0, hi = 1;
  for (let i = 0; i < 40; i++) {
    const mid = (lo + hi) / 2;
    const hex = rgbToHex(hslToRgb({ h: hue, s: saturation, l: mid }));
    if (luminance(hex) < target) lo = mid; else hi = mid;
  }
  return rgbToHex(hslToRgb({ h: hue, s: saturation, l: (lo + hi) / 2 }));
}

/**
 * Build light and dark Material 3 role maps from a brand seed color.
 * @param {string} seedHex
 * @param {{tertiaryHueShift?:number}} [opts]
 */
export function generateScheme(seedHex, opts = {}) {
  const seed = rgbToHsl(hexToRgb(seedHex));
  const hue = seed.h;
  const pS = Math.min(0.85, Math.max(0.4, seed.s));
  const tHue = (hue + (opts.tertiaryHueShift ?? 60)) % 360;
  const P = (t) => tonalColor(hue, pS, t);
  const S = (t) => tonalColor(hue, 0.22, t);
  const T = (t) => tonalColor(tHue, 0.38, t);
  const N = (t) => tonalColor(hue, 0.05, t);
  const NV = (t) => tonalColor(hue, 0.1, t);

  const light = {
    primary: P(40), onPrimary: '#FFFFFF', primaryContainer: P(90), onPrimaryContainer: P(10),
    secondary: S(40), onSecondary: '#FFFFFF', secondaryContainer: S(90), onSecondaryContainer: S(10),
    tertiary: T(40), onTertiary: '#FFFFFF', tertiaryContainer: T(90), onTertiaryContainer: T(10),
    error: '#B3261E', onError: '#FFFFFF', errorContainer: '#F9DEDC', onErrorContainer: '#410E0B',
    background: N(98), onBackground: N(10),
    surface: N(98), onSurface: N(10), surfaceVariant: NV(90), onSurfaceVariant: NV(30),
    surfaceDim: N(87), surfaceBright: N(98),
    surfaceContainerLowest: '#FFFFFF', surfaceContainerLow: N(96), surfaceContainer: N(94),
    surfaceContainerHigh: N(92), surfaceContainerHighest: N(90),
    outline: NV(50), outlineVariant: NV(80),
    inverseSurface: N(20), inverseOnSurface: N(95), inversePrimary: P(80),
  };
  const dark = {
    primary: P(80), onPrimary: P(20), primaryContainer: P(30), onPrimaryContainer: P(90),
    secondary: S(80), onSecondary: S(20), secondaryContainer: S(30), onSecondaryContainer: S(90),
    tertiary: T(80), onTertiary: T(20), tertiaryContainer: T(30), onTertiaryContainer: T(90),
    error: '#F2B8B5', onError: '#601410', errorContainer: '#8C1D18', onErrorContainer: '#F9DEDC',
    background: N(6), onBackground: N(90),
    surface: N(6), onSurface: N(90), surfaceVariant: NV(30), onSurfaceVariant: NV(80),
    surfaceDim: N(6), surfaceBright: N(24),
    surfaceContainerLowest: N(4), surfaceContainerLow: N(10), surfaceContainer: N(12),
    surfaceContainerHigh: N(17), surfaceContainerHighest: N(22),
    outline: NV(60), outlineVariant: NV(30),
    inverseSurface: N(90), inverseOnSurface: N(20), inversePrimary: P(40),
  };
  return { seed: normalizeHex(seedHex), light, dark };
}

/** Role pairs that must reach a minimum contrast ratio. */
export const CONTRAST_PAIRS = [
  ['onPrimary', 'primary'], ['onPrimaryContainer', 'primaryContainer'],
  ['onSecondary', 'secondary'], ['onSecondaryContainer', 'secondaryContainer'],
  ['onTertiary', 'tertiary'], ['onTertiaryContainer', 'tertiaryContainer'],
  ['onError', 'error'], ['onErrorContainer', 'errorContainer'],
  ['onSurface', 'surface'], ['onBackground', 'background'],
  ['onSurfaceVariant', 'surfaceVariant'], ['inverseOnSurface', 'inverseSurface'],
];

/** @returns {{pair:string, ratio:number, ok:boolean}[]} */
export function validateScheme(roles, min = 4.5) {
  return CONTRAST_PAIRS.map(([fg, bg]) => {
    const ratio = contrastRatio(roles[fg], roles[bg]);
    return { pair: `${fg}/${bg}`, ratio: Math.round(ratio * 100) / 100, ok: ratio >= min };
  });
}

const cap = (s) => s[0].toUpperCase() + s.slice(1);
/** Role name -> Android resource name, e.g. onPrimaryContainer -> md_theme_onPrimaryContainer */
export const colorResName = (role) => `md_theme_${role}`;

export function toColorsXml(roles, header = '') {
  const lines = ['<?xml version="1.0" encoding="utf-8"?>', '<resources>'];
  if (header) lines.push(`    <!-- ${header} -->`);
  for (const [role, hex] of Object.entries(roles)) lines.push(`    <color name="${colorResName(role)}">${hex}</color>`);
  lines.push('</resources>');
  return lines.join('\n') + '\n';
}

export { cap as capitalize };
