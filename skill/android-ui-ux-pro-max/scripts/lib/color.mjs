// Color utilities: contrast math and the Material 3 scheme generator (HCT tonal palettes).
import { hctToRgb, rgbToHct } from './hct.mjs';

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

/** Material palette recipes: chroma of each palette as a function of the seed chroma. */
export const VARIANTS = {
  brand: { p: (c) => Math.max(48, c), s: () => 16, t: () => 24, n: () => 4, nv: () => 8 },
  'tonal-spot': { p: () => 36, s: () => 16, t: () => 24, n: () => 6, nv: () => 8 },
  vibrant: { p: () => 130, s: () => 24, t: () => 32, n: () => 10, nv: () => 12 },
  neutral: { p: () => 12, s: () => 8, t: () => 16, n: () => 2, nv: () => 2 },
  monochrome: { p: () => 0, s: () => 0, t: () => 0, n: () => 0, nv: () => 0 },
};

/** HCT color as hex. */
export const tonalColor = (hue, chroma, tone) => rgbToHex(hctToRgb(hue, chroma, tone));

/**
 * Build light and dark Material 3 role maps from a brand seed color, using HCT tonal palettes.
 * @param {string} seedHex
 * @param {{variant?:string, tertiaryHueShift?:number}} [opts]
 */
export function generateScheme(seedHex, opts = {}) {
  const variant = opts.variant ?? 'brand';
  const v = VARIANTS[variant];
  if (!v) throw new Error(`Unknown variant "${variant}". Use: ${Object.keys(VARIANTS).join(', ')}`);
  const { hue, chroma } = rgbToHct(hexToRgb(seedHex));
  const pal = (h, c) => (t) => tonalColor(h, c, t);
  const P = pal(hue, v.p(chroma)), S = pal(hue, v.s(chroma)), T = pal((hue + (opts.tertiaryHueShift ?? 60)) % 360, v.t(chroma));
  const N = pal(hue, v.n(chroma)), NV = pal(hue, v.nv(chroma)), E = pal(25, 84);
  const accent = (name, X, dark) => {
    const N1 = name[0].toUpperCase() + name.slice(1);
    return dark
      ? { [name]: X(80), [`on${N1}`]: X(20), [`${name}Container`]: X(30), [`on${N1}Container`]: X(90) }
      : { [name]: X(40), [`on${N1}`]: X(100), [`${name}Container`]: X(90), [`on${N1}Container`]: X(10) };
  };
  // Fixed roles keep the same color in light and dark.
  const fixed = (name, X) => {
    const N1 = name[0].toUpperCase() + name.slice(1);
    return { [`${name}Fixed`]: X(90), [`${name}FixedDim`]: X(80), [`on${N1}Fixed`]: X(10), [`on${N1}FixedVariant`]: X(30) };
  };
  const fixedRoles = { ...fixed('primary', P), ...fixed('secondary', S), ...fixed('tertiary', T) };
  const light = {
    ...accent('primary', P), ...accent('secondary', S), ...accent('tertiary', T), ...accent('error', E),
    background: N(98), onBackground: N(10),
    surface: N(98), onSurface: N(10), surfaceVariant: NV(90), onSurfaceVariant: NV(30),
    surfaceDim: N(87), surfaceBright: N(98),
    surfaceContainerLowest: N(100), surfaceContainerLow: N(96), surfaceContainer: N(94),
    surfaceContainerHigh: N(92), surfaceContainerHighest: N(90),
    outline: NV(50), outlineVariant: NV(80),
    inverseSurface: N(20), inverseOnSurface: N(95), inversePrimary: P(80), ...fixedRoles,
  };
  const dark = {
    ...accent('primary', P, true), ...accent('secondary', S, true), ...accent('tertiary', T, true), ...accent('error', E, true),
    background: N(6), onBackground: N(90),
    surface: N(6), onSurface: N(90), surfaceVariant: NV(30), onSurfaceVariant: NV(80),
    surfaceDim: N(6), surfaceBright: N(24),
    surfaceContainerLowest: N(4), surfaceContainerLow: N(10), surfaceContainer: N(12),
    surfaceContainerHigh: N(17), surfaceContainerHighest: N(22),
    outline: NV(60), outlineVariant: NV(30),
    inverseSurface: N(90), inverseOnSurface: N(20), inversePrimary: P(40), ...fixedRoles,
  };
  // Semantic state colors Material does not define; hue shifted slightly toward the brand hue.
  const harmonize = (h) => { const d = ((hue - h + 540) % 360) - 180; return (h + Math.sign(d) * Math.min(Math.abs(d) * 0.5, 15) + 360) % 360; };
  const success = pal(harmonize(145), 48), warning = pal(harmonize(80), 56);
  const extended = {
    light: { ...accent('success', success), ...accent('warning', warning) },
    dark: { ...accent('success', success, true), ...accent('warning', warning, true) },
  };
  return { seed: normalizeHex(seedHex), variant, hct: { hue: Math.round(hue), chroma: Math.round(chroma) }, light, dark, extended };
}

/** Role pairs that must reach a minimum contrast ratio. */
export const CONTRAST_PAIRS = [
  ['onPrimary', 'primary'], ['onPrimaryContainer', 'primaryContainer'],
  ['onSecondary', 'secondary'], ['onSecondaryContainer', 'secondaryContainer'],
  ['onTertiary', 'tertiary'], ['onTertiaryContainer', 'tertiaryContainer'],
  ['onError', 'error'], ['onErrorContainer', 'errorContainer'],
  ['onSurface', 'surface'], ['onBackground', 'background'],
  ['onSurfaceVariant', 'surfaceVariant'], ['inverseOnSurface', 'inverseSurface'],
  ['onSurface', 'surfaceContainerHighest'], ['onSurfaceVariant', 'surfaceContainerHighest'], ['primary', 'surface'], ['error', 'surface'],
];

/** @returns {{pair:string, ratio:number, ok:boolean}[]} */
export function validateScheme(roles, min = 4.5) {
  return CONTRAST_PAIRS.map(([fg, bg]) => {
    const ratio = contrastRatio(roles[fg], roles[bg]);
    return { pair: `${fg}/${bg}`, ratio: Math.round(ratio * 100) / 100, ok: ratio >= min };
  });
}

/** Role name -> Android resource name, e.g. onPrimaryContainer -> md_theme_onPrimaryContainer */
export const colorResName = (role) => `md_theme_${role}`;

export function toColorsXml(roles, header = '') {
  const lines = ['<?xml version="1.0" encoding="utf-8"?>', '<resources>'];
  if (header) lines.push(`    <!-- ${header} -->`);
  for (const [role, hex] of Object.entries(roles)) lines.push(`    <color name="${colorResName(role)}">${hex}</color>`);
  lines.push('</resources>');
  return lines.join('\n') + '\n';
}
