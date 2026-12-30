// Design-system recommendation engine: maps an app description to style, palette, navigation,
// components and anti-patterns, then emits Android Java + XML resources.
import { loadDatasets, search, getEntry } from './search-engine.mjs';
import { generateScheme, validateScheme, toColorsXml, colorResName, normalizeHex, contrastRatio } from './color.mjs';
import { compareVersions, findAttr } from './api-index.mjs';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

/**
 * @param {{query:string, seed?:string, style?:string, variant?:string, projectName?:string, datasets?:Map<string,any>}} input
 */
export function generateDesignSystem(input) {
  const datasets = input.datasets ?? loadDatasets();
  const hit = search(input.query, { domain: 'products', limit: 3, datasets })[0];
  const product = hit?.entry ?? getEntry('products', 'general-productivity', datasets);
  const styleId = input.style ?? product.style;
  const style = getEntry('styles', styleId, datasets);
  if (!style) throw new Error(`Unknown style "${styleId}". Available: ${datasets.get('styles').entries.map((s) => s.id).join(', ')}`);
  const palette = getEntry('colors', product.palette, datasets);
  const seed = normalizeHex(input.seed ?? palette.seed);
  const scheme = generateScheme(seed, { variant: input.variant });
  const contrast = { light: validateScheme(scheme.light), dark: validateScheme(scheme.dark) };
  const components = (product.components || []).map((id) => getEntry('components', id, datasets)).filter(Boolean);
  const antiPatterns = (product.antiPatterns || []).map((id) => getEntry('anti-patterns', id, datasets)).filter(Boolean);
  const screens = (product.screens || []).map((id) => getEntry('screens', id, datasets)).filter(Boolean);
  const typo = getEntry('typography', style.typography, datasets);
  const shape = getEntry('shapes', style.shape, datasets);
  // Font choice: the product's own category first, then the words of the request.
  const fonts = datasets.get('typography-fonts')?.entries ?? [];
  const fontRec = fonts.find((f) => f.id === product.font)
    ?? search(`${product.id} ${product.name} ${input.query}`, { domain: 'typography-fonts', limit: 1, datasets })[0]?.entry ?? null;
  return {
    query: input.query,
    matchedProduct: { id: product.id, name: product.name, score: hit?.score ?? 0, fallback: !hit },
    projectName: input.projectName ?? 'MyApp',
    style, palette: { id: palette.id, name: palette.name, seed, notes: palette.summary, usedCustomSeed: Boolean(input.seed) },
    scheme, contrast, typography: typo, fontRecommendation: fontRec, shape, spacing: getEntry('guidelines', 'spacing-4dp-grid', datasets),
    navigation: product.navigation, components, screens, antiPatterns,
    accessibility: product.accessibility || [], implementation: product.implementation || [],
  };
}

const TYPE_ROLES = ['Display', 'Headline', 'Title', 'Body', 'Label'].flatMap((g) => ['Large', 'Medium', 'Small'].map((s) => g + s));
const FIXED = ['primary', 'secondary', 'tertiary'].flatMap((n) => { const N = n[0].toUpperCase() + n.slice(1); return [`${n}Fixed`, `${n}FixedDim`, `on${N}Fixed`, `on${N}FixedVariant`]; });
const EXTENDED = ['success', 'warning'].flatMap((n) => { const N = n[0].toUpperCase() + n.slice(1); return [n, `on${N}`, `${n}Container`, `on${N}Container`]; });
const cap = (s) => s[0].toUpperCase() + s.slice(1);

/** Theme attribute that carries a color role. */
export const roleAttr = (r) => ({ background: 'android:colorBackground', inverseSurface: 'colorSurfaceInverse', inverseOnSurface: 'colorOnSurfaceInverse', inversePrimary: 'colorPrimaryInverse' }[r] ?? `color${cap(r)}`);

/** Corner sizes (dp) per shape scale: extra small, small, medium, large, extra large. */
export const SHAPE_SCALES = {
  'shape-m3-default': [4, 8, 12, 16, 28], 'shape-soft': [8, 12, 16, 24, 32], 'shape-sharp': [2, 4, 8, 12, 16], 'shape-expressive': [8, 12, 16, 20, 32],
};
const SHAPE_NAMES = ['ExtraSmall', 'Small', 'Medium', 'Large', 'ExtraLarge'];

/** Drop theme items whose attribute is newer than the project's Material version. */
const supported = (attr, material) => attr.startsWith('android:') || /^color(Primary|Error)$/.test(attr) || !findAttr(attr)?.since || !material || compareVersions(findAttr(attr).since, material) <= 0;

/**
 * themes.xml that maps every generated token. `material` is the project's Material version.
 * @param {{parent?:string, name?:string, material?:string, tokens?:boolean, extended?:boolean}} [o]
 */
export function themesXml(o = {}) {
  const { parent = 'Theme.Material3.DayNight.NoActionBar', name = 'Theme.App', material, tokens = true, extended = true } = o;
  const roles = ['primary', 'onPrimary', 'primaryContainer', 'onPrimaryContainer', 'secondary', 'onSecondary', 'secondaryContainer', 'onSecondaryContainer', 'tertiary', 'onTertiary', 'tertiaryContainer', 'onTertiaryContainer', 'error', 'onError', 'errorContainer', 'onErrorContainer',
    'background', 'onBackground', 'surface', 'onSurface', 'surfaceVariant', 'onSurfaceVariant', 'surfaceDim', 'surfaceBright', 'surfaceContainerLowest', 'surfaceContainerLow', 'surfaceContainer', 'surfaceContainerHigh', 'surfaceContainerHighest',
    'outline', 'outlineVariant', 'inverseSurface', 'inverseOnSurface', 'inversePrimary', ...FIXED];
  const L = ['<?xml version="1.0" encoding="utf-8"?>', '<resources xmlns:tools="http://schemas.android.com/tools">', '', `    <style name="Base.${name}" parent="${parent}">`, '        <!-- Color roles -->'];
  const item = (a, v) => { if (supported(a, material)) L.push(`        <item name="${a}">${v}</item>`); };
  for (const r of roles) item(roleAttr(r), `@color/${colorResName(r)}`);
  if (extended) { L.push('        <!-- App-defined semantic colors (attrs.xml) -->'); for (const r of EXTENDED) item(roleAttr(r), `@color/${colorResName(r)}`); }
  if (tokens) {
    L.push('        <!-- Type scale (type.xml) -->');
    for (const r of TYPE_ROLES) item(`textAppearance${r}`, `@style/TextAppearance.App.${r}`);
    L.push('        <!-- Shape scale (shape.xml) -->');
    for (const s of SHAPE_NAMES) item(`shapeAppearanceCorner${s}`, `@style/ShapeAppearance.App.Corner.${s}`);
    for (const s of ['Small', 'Medium', 'Large']) item(`shapeAppearance${s}Component`, `@style/ShapeAppearance.App.Corner.${s}`);
  }
  L.push('    </style>', '', `    <style name="${name}" parent="Base.${name}">`,
    '        <item name="android:windowLightStatusBar">true</item>',
    '        <item name="android:windowLightNavigationBar" tools:targetApi="27">true</item>',
    '    </style>', '', '</resources>');
  return L.join('\n') + '\n';
}

export function nightThemesXml(name = 'Theme.App') {
  return `<?xml version="1.0" encoding="utf-8"?>
<resources xmlns:tools="http://schemas.android.com/tools">

    <!-- Night-only overrides. Colors already switch through values-night/colors.xml. -->
    <style name="${name}" parent="Base.${name}">
        <item name="android:windowLightStatusBar">false</item>
        <item name="android:windowLightNavigationBar" tools:targetApi="27">false</item>
    </style>

</resources>
`;
}

/** type.xml: all 15 roles. Size, line height and tracking stay inherited from Material 3. */
export function typeXml({ font = 'sans-serif', recommended } = {}) {
  const L = ['<?xml version="1.0" encoding="utf-8"?>', '<resources xmlns:tools="http://schemas.android.com/tools">', ''];
  if (recommended && !font.startsWith('@font/')) L.push(`    <!-- Recommended family: ${recommended}. Add its files to res/font/, then replace "${font}" with "@font/<family>". -->`);
  for (const r of TYPE_ROLES) {
    // Material 3 sets these roles in medium weight; a plain family override would lose it.
    const medium = /^(TitleMedium|TitleSmall|Label)/.test(r);
    const family = medium && font === 'sans-serif' ? 'sans-serif-medium' : font;
    L.push(`    <style name="TextAppearance.App.${r}" parent="TextAppearance.Material3.${r}">`, `        <item name="fontFamily">${family}</item>`, `        <item name="android:fontFamily">${family}</item>`);
    if (medium && family === font) L.push('        <item name="android:textFontWeight" tools:targetApi="28">500</item>');
    L.push('    </style>');
  }
  L.push('', '</resources>');
  return L.join('\n') + '\n';
}

export function shapeXml(shapeId = 'shape-m3-default') {
  const sizes = SHAPE_SCALES[shapeId] ?? SHAPE_SCALES['shape-m3-default'];
  const L = ['<?xml version="1.0" encoding="utf-8"?>', '<resources>', '', `    <!-- ${shapeId}. Components pick these up through the theme; avoid per-view radii. -->`];
  SHAPE_NAMES.forEach((n, i) => L.push(`    <style name="ShapeAppearance.App.Corner.${n}" parent="">`, '        <item name="cornerFamily">rounded</item>', `        <item name="cornerSize">${sizes[i]}dp</item>`, '    </style>'));
  L.push('', '    <style name="ShapeAppearance.App.Corner.Full" parent="">', '        <item name="cornerFamily">rounded</item>', '        <item name="cornerSize">50%</item>', '    </style>', '', '</resources>');
  return L.join('\n') + '\n';
}

export function attrsXml() {
  return ['<?xml version="1.0" encoding="utf-8"?>', '<resources>', '', '    <!-- State colors Material does not define. Use as ?attr/colorSuccess in layouts. -->', ...EXTENDED.map((r) => `    <attr name="color${cap(r)}" format="color" />`), '', '</resources>'].join('\n') + '\n';
}

// list_edge_padding + card_margin = screen_margin, so grid cards line up with the screen margin.
const DIMENS = {
  'res/values/dimens.xml': ['Compact windows (width < 600dp) and shared tokens', { space_4: 4, space_8: 8, space_12: 12, space_16: 16, space_20: 20, space_24: 24, space_32: 32, space_40: 40, space_48: 48, space_64: 64, screen_margin: 16, card_margin: 4, list_edge_padding: 12, grid_item_min_width: 160, content_max_width: 640, form_max_width: 480, touch_target_min: 48, icon_small: 20, icon_medium: 24, avatar_medium: 40, avatar_large: 96 }],
  'res/values-w600dp/dimens.xml': ['Medium windows (600-839dp)', { screen_margin: 24, card_margin: 6, list_edge_padding: 18, grid_item_min_width: 200 }],
  'res/values-w840dp/dimens.xml': ['Expanded windows (840-1199dp)', { screen_margin: 24, card_margin: 6, list_edge_padding: 18, grid_item_min_width: 220 }],
  'res/values-w1200dp/dimens.xml': ['Large and extra-large windows (1200dp and wider)', { screen_margin: 32, card_margin: 8, list_edge_padding: 24, grid_item_min_width: 240 }],
};
const dimensXml = ([note, d]) => ['<?xml version="1.0" encoding="utf-8"?>', '<resources>', '', `    <!-- ${note} -->`, ...Object.entries(d).map(([k, v]) => `    <dimen name="${k}">${v}dp</dimen>`), '', '</resources>'].join('\n') + '\n';

export function toMarkdown(ds) {
  const L = [];
  L.push(`# Android Design System: ${ds.projectName}`, '', `Request: "${ds.query}"`,
    `Matched app category: **${ds.matchedProduct.name}**${ds.matchedProduct.fallback ? ' (no close match; generic fallback)' : ''}`, '');
  L.push('## 1. Recommended style', `**${ds.style.name}**. ${ds.style.summary}`, '', `Avoid: ${ds.style.avoid}`, '');
  L.push('## 2. Color palette', `Seed ${ds.scheme.seed} (${ds.palette.name}${ds.palette.usedCustomSeed ? ', custom brand seed' : ''}). ${ds.palette.notes || ''}`, '',
    '| Role | Light | Dark |', '|---|---|---|');
  for (const r of ['primary', 'onPrimary', 'primaryContainer', 'onPrimaryContainer', 'secondary', 'secondaryContainer', 'tertiary', 'surface', 'onSurface', 'surfaceVariant', 'outline', 'error']) {
    L.push(`| ${r} | ${ds.scheme.light[r]} | ${ds.scheme.dark[r]} |`);
  }
  const bad = [...ds.contrast.light, ...ds.contrast.dark].filter((c) => !c.ok);
  L.push('', bad.length ? `Contrast warnings: ${bad.map((b) => `${b.pair} ${b.ratio}`).join(', ')}` : 'Contrast: every on-color/background pair is at least 4.5:1 in light and dark (computed, WCAG 2.x).',
    `Tones come from Material HCT tonal palettes (variant "${ds.scheme.variant}", hue ${ds.scheme.hct.hue}, chroma ${ds.scheme.hct.chroma}).`,
    `Also generated: surface container roles, fixed accent roles, and success/warning colors (success on surface ${contrastRatio(ds.scheme.extended.light.success, ds.scheme.light.surface).toFixed(1)}:1).`, '');
  if (ds.fontRecommendation) {
    L.push('## 3. Typography',
      ds.typography ? ds.typography.summary : '',
      '',
      `### Recommended font: **${ds.fontRecommendation.name}**`,
      ds.fontRecommendation.summary,
      `License: ${ds.fontRecommendation.license} | Bundle needed: ${ds.fontRecommendation.bundleNeeded ? 'yes (place in res/font/)' : 'no (Android system font)'}`,
      `Best for: ${(ds.fontRecommendation.bestFor || []).join(', ')}`,
      '');
  } else {
    L.push('## 3. Typography', ds.typography ? ds.typography.summary : '', '');
  }
  L.push('## 4. Shape system', ds.shape ? `${ds.shape.summary}` : '', '');
  L.push('## 5. Spacing system', ds.spacing ? ds.spacing.summary : '4dp grid; 16dp screen margins on phones, 24dp on large screens.', '');
  L.push('## 6. Elevation', ds.style.elevation, '');
  L.push('## 7. Components', ...ds.components.map((c) => `- **${c.name}** (${c.status}): ${c.summary}`), '');
  L.push('## 8. Navigation pattern', ds.navigation, '');
  L.push('## 8b. Adaptive layout guidance',
    '| Window width | Navigation | Content |', '|---|---|---|',
    '| Compact < 600dp | Bottom navigation | One pane, 16dp margins |',
    '| Medium 600-839dp | Navigation rail | One pane (two only for simple lists), 24dp margins |',
    '| Expanded 840-1199dp | Navigation rail | Two panes: list-detail or main + supporting |',
    '| Large >= 1200dp | Expanded navigation rail (or permanent drawer) | Two panes, wider grids, capped text width |',
    'Working example: `templates/starter-app/`. Reference: `references/adaptive-layouts.md`.', '');
  L.push('## 9. Screen structure', ...ds.screens.map((s) => `- **${s.name}**: ${s.layout}`), '');
  L.push('## 10. Accessibility rules', ...ds.accessibility.map((a) => `- ${a}`), '');
  L.push('## 11. Anti-patterns to avoid', ...ds.antiPatterns.map((a) => `- **${a.name}**: ${a.summary}`), '');
  L.push('## 12. Implementation recommendations', ...ds.implementation.map((a) => `- ${a}`),
    '- Write the token files with `design-system "<query>" --write app/src/main/res --material <project version>` (existing files are kept).',
    '- Inspect the project first (`android-uipro analyze`) and keep existing architecture, navigation and dependency versions.', '');
  return L.join('\n');
}

/**
 * Every resource file of the design system, keyed by path.
 * @param {any} ds
 * @param {{material?:string, font?:string, themeName?:string}} [o] material = the project's Material version; font = "@font/x" or a system family
 */
export function emitResources(ds, o = {}) {
  const { light, dark, extended, seed } = ds.scheme;
  const expressive = ds.style.id === 'm3-expressive' && o.material && compareVersions(o.material, '1.14.0') >= 0;
  const name = o.themeName ?? 'Theme.App';
  return {
    'res/values/colors.xml': toColorsXml({ ...light, ...extended.light }, `Light scheme generated from seed ${seed}`),
    'res/values-night/colors.xml': toColorsXml({ ...dark, ...extended.dark }, `Dark scheme generated from seed ${seed}`),
    'res/values/attrs.xml': attrsXml(),
    'res/values/type.xml': typeXml({ font: o.font, recommended: ds.fontRecommendation?.bundleNeeded ? ds.fontRecommendation.name : undefined }),
    'res/values/shape.xml': shapeXml(ds.shape?.id),
    ...Object.fromEntries(Object.entries(DIMENS).map(([p, d]) => [p, dimensXml(d)])),
    'res/values/themes.xml': themesXml({ name, material: o.material, parent: expressive ? 'Theme.Material3Expressive.DayNight.NoActionBar' : undefined }),
    'res/values-night/themes.xml': nightThemesXml(name),
  };
}

/** Write the resources below a res/ directory. Existing files are kept unless force is set. */
export function writeResources(files, resDir, { force = false } = {}) {
  const res = { written: [], skipped: [] };
  for (const [p, content] of Object.entries(files)) {
    const target = join(resDir, p.replace(/^res\//, ''));
    if (existsSync(target) && !force) { res.skipped.push(p); continue; }
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, content);
    res.written.push(p);
  }
  return res;
}
