// HCT (hue, chroma, tone) color space, the one Material 3 palettes are defined in.
// Hue and chroma come from CAM16 under the standard sRGB viewing conditions; tone is CIE L*.
// Written from the published CAM16 equations (Li et al. 2017); no third-party code.

const D65 = [95.047, 100, 108.883];
const RGB_TO_XYZ = [[0.41233895, 0.35762064, 0.18051042], [0.2126, 0.7152, 0.0722], [0.01932141, 0.11916382, 0.95034478]];
const XYZ_TO_RGB = [[3.2413774792388685, -1.5376652402851851, -0.49885366846268053], [-0.9691452513005321, 1.8758853451067872, 0.04156585616912061], [0.05562093689691305, -0.20395524564742123, 1.0571799111220335]];
const CAT16 = [[0.401288, 0.650173, -0.051461], [-0.250268, 1.204414, 0.045854], [-0.002079, 0.048952, 0.953127]];
const CAT16_INV = [[1.8620678, -1.0112547, 0.14918678], [0.38752654, 0.62144744, -0.00897398], [-0.0158415, -0.03412294, 1.0499644]];
const mul = (m, v) => m.map((r) => r[0] * v[0] + r[1] * v[1] + r[2] * v[2]);

const linear = (c) => { const s = c / 255; return 100 * (s <= 0.040449936 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4); };
const delinear = (l) => { const n = l / 100; return 255 * (n <= 0.0031308 ? n * 12.92 : 1.055 * n ** (1 / 2.4) - 0.055); };

export const toneToY = (t) => (t > 8 ? 100 * ((t + 16) / 116) ** 3 : (100 * t) / (24389 / 27));
export const yToTone = (y) => (y / 100 > 216 / 24389 ? 116 * Math.cbrt(y / 100) - 16 : ((24389 / 27) * y) / 100);

// Viewing conditions: average surround, L* 50 background, 200 lux adapting luminance.
const VC = (() => {
  const la = (200 / Math.PI) * (toneToY(50) / 100);
  const c = 0.69, nc = 1;
  const rgbW = mul(CAT16, D65);
  const d = Math.min(1, Math.max(0, 1 - (1 / 3.6) * Math.exp((-la - 42) / 92)));
  const rgbD = rgbW.map((w) => d * (100 / w) + 1 - d);
  const k = 1 / (5 * la + 1), k4 = k ** 4;
  const fl = k4 * la + 0.1 * (1 - k4) ** 2 * Math.cbrt(5 * la);
  const n = toneToY(50) / 100;
  const z = 1.48 + Math.sqrt(n);
  const nbb = 0.725 / n ** 0.2;
  const a = rgbW.map((w, i) => { const f = ((fl * rgbD[i] * w) / 100) ** 0.42; return (400 * f) / (f + 27.13); });
  return { c, nc, rgbD, fl, n, z, nbb, ncb: nbb, aw: ((40 * a[0] + 20 * a[1] + a[2]) / 20) * nbb };
})();
const CHROMA_K = (1.64 - 0.29 ** VC.n) ** 0.73;

/** @param {[number,number,number]} rgb 0..255 @returns {{hue:number,chroma:number,tone:number}} */
export function rgbToHct(rgb) {
  const xyz = mul(RGB_TO_XYZ, rgb.map(linear));
  const [ra, ga, ba] = mul(CAT16, xyz).map((v, i) => { const s = v * VC.rgbD[i]; const f = ((VC.fl * Math.abs(s)) / 100) ** 0.42; return (Math.sign(s) * 400 * f) / (f + 27.13); });
  const a = (11 * ra - 12 * ga + ba) / 11, b = (ra + ga - 2 * ba) / 9;
  const u = (20 * ra + 20 * ga + 21 * ba) / 20;
  const hue = ((Math.atan2(b, a) * 180) / Math.PI + 360) % 360;
  const J = 100 * ((((40 * ra + 20 * ga + ba) / 20) * VC.nbb) / VC.aw) ** (VC.c * VC.z);
  const eHue = 0.25 * (Math.cos(((hue < 20.14 ? hue + 360 : hue) * Math.PI) / 180 + 2) + 3.8);
  const t = ((50000 / 13) * eHue * VC.nc * VC.ncb * Math.hypot(a, b)) / (u + 0.305);
  return { hue, chroma: t ** 0.9 * Math.sqrt(J / 100) * CHROMA_K, tone: yToTone(xyz[1]) };
}

/** CAM16 (J, C, h) back to linear sRGB (0..100, possibly out of gamut) and Y. */
function camToLinear(J, C, hue) {
  const h = (hue * Math.PI) / 180;
  const alpha = J === 0 || C === 0 ? 0 : C / Math.sqrt(J / 100);
  const t = (alpha / CHROMA_K) ** (1 / 0.9);
  const p1 = 0.25 * (Math.cos(h + 2) + 3.8) * (50000 / 13) * VC.nc * VC.ncb;
  const p2 = (VC.aw * (J / 100) ** (1 / VC.c / VC.z)) / VC.nbb;
  const g = (23 * (p2 + 0.305) * t) / (23 * p1 + 11 * t * Math.cos(h) + 108 * t * Math.sin(h));
  const a = g * Math.cos(h), b = g * Math.sin(h);
  const resp = [(460 * p2 + 451 * a + 288 * b) / 1403, (460 * p2 - 891 * a - 261 * b) / 1403, (460 * p2 - 220 * a - 6300 * b) / 1403];
  const f = resp.map((r, i) => (Math.sign(r) * (100 / VC.fl) * Math.max(0, (27.13 * Math.abs(r)) / (400 - Math.abs(r))) ** (1 / 0.42)) / VC.rgbD[i]);
  const xyz = mul(CAT16_INV, f);
  return { lin: mul(XYZ_TO_RGB, xyz), y: xyz[1] };
}

/** Color of this hue and chroma whose Y matches the tone, or null when sRGB cannot show it. */
function solve(hue, chroma, tone) {
  const y = toneToY(tone);
  let lo = 0, hi = 100;
  for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (camToLinear(m, chroma, hue).y < y) lo = m; else hi = m; }
  const { lin, y: got } = camToLinear((lo + hi) / 2, chroma, hue);
  if (Math.abs(got - y) > 0.05 || lin.some((v) => v < -0.01 || v > 100.01)) return null;
  return lin.map((v) => Math.min(255, Math.max(0, Math.round(delinear(Math.max(0, v))))));
}

/** HCT to sRGB. Chroma is reduced to the gamut boundary when needed; hue and tone are kept. */
export function hctToRgb(hue, chroma, tone) {
  if (tone <= 0.0001) return [0, 0, 0];
  if (tone >= 99.9999) return [255, 255, 255];
  const grey = Math.min(255, Math.max(0, Math.round(delinear(toneToY(tone)))));
  if (chroma < 0.0001) return [grey, grey, grey];
  const direct = solve(hue, chroma, tone);
  if (direct) return direct;
  let lo = 0, hi = chroma, best = [grey, grey, grey];
  for (let i = 0; i < 24; i++) { const m = (lo + hi) / 2; const s = solve(hue, m, tone); if (s) { best = s; lo = m; } else hi = m; }
  return best;
}
