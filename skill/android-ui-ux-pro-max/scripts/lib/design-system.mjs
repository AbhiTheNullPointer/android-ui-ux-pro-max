// Design-system recommendation engine: maps an app description to style, palette, navigation,
// components and anti-patterns, then emits Android Java + XML resources.
import { loadDatasets, search, getEntry } from './search-engine.mjs';
import { generateScheme, validateScheme, toColorsXml, colorResName, normalizeHex } from './color.mjs';

/**
 * @param {{query:string, seed?:string, style?:string, projectName?:string, datasets?:Map<string,any>}} input
 */
export function generateDesignSystem(input) {
  const datasets = input.datasets ?? loadDatasets();
  const hit = search(input.query, { domain: 'products', limit: 3, datasets })[0];
  const product = hit?.entry ?? getEntry('products', 'general-productivity', datasets);
  const styleId = input.style ?? product.style;
  const style = getEntry('styles', styleId, datasets);
  if (!style) throw new Error(`Unknown style "${styleId}". Run: android-uipro search "" --domain styles`);
  const palette = getEntry('colors', product.palette, datasets);
  const seed = normalizeHex(input.seed ?? palette.seed);
  const scheme = generateScheme(seed);
  const contrast = { light: validateScheme(scheme.light), dark: validateScheme(scheme.dark) };
  const components = (product.components || []).map((id) => getEntry('components', id, datasets)).filter(Boolean);
  const antiPatterns = (product.antiPatterns || []).map((id) => getEntry('anti-patterns', id, datasets)).filter(Boolean);
  const screens = (product.screens || []).map((id) => getEntry('screens', id, datasets)).filter(Boolean);
  const typo = getEntry('typography', style.typography, datasets);
  const shape = getEntry('shapes', style.shape, datasets);
  // Intelligent font selection: search typography-fonts domain for the product category
  const fontHits = search(input.query, { domain: 'typography-fonts', limit: 2, datasets });
  const fontRec = fontHits[0]?.entry ?? null;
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

export function themesXml(parent = 'Theme.Material3.DayNight.NoActionBar', name = 'Theme.App') {
  const roles = ['primary', 'onPrimary', 'primaryContainer', 'onPrimaryContainer', 'secondary', 'onSecondary', 'secondaryContainer', 'onSecondaryContainer', 'tertiary', 'onTertiary', 'tertiaryContainer', 'onTertiaryContainer', 'error', 'onError', 'errorContainer', 'onErrorContainer', 'surface', 'onSurface', 'surfaceVariant', 'onSurfaceVariant', 'outline', 'outlineVariant'];
  const attr = (r) => `colorOn${r.slice(2)}`;
  const lines = [`<resources xmlns:tools="http://schemas.android.com/tools">`, `    <style name="Base.${name}" parent="${parent}">`];
  for (const r of roles) {
    const a = r.startsWith('on') ? attr(r) : `color${r[0].toUpperCase()}${r.slice(1)}`;
    lines.push(`        <item name="${a}">@color/${colorResName(r)}</item>`);
  }
  lines.push(
    `        <item name="android:colorBackground">@color/${colorResName('background')}</item>`,
    `        <item name="colorOnBackground">@color/${colorResName('onBackground')}</item>`,
    `        <item name="colorSurfaceInverse">@color/${colorResName('inverseSurface')}</item>`,
    `        <item name="colorOnSurfaceInverse">@color/${colorResName('inverseOnSurface')}</item>`,
    `        <item name="colorPrimaryInverse">@color/${colorResName('inversePrimary')}</item>`,
  );
  for (const r of ['surfaceDim', 'surfaceBright', 'surfaceContainerLowest', 'surfaceContainerLow', 'surfaceContainer', 'surfaceContainerHigh', 'surfaceContainerHighest']) {
    lines.push(`        <item name="color${r[0].toUpperCase()}${r.slice(1)}">@color/${colorResName(r)}</item>`);
  }
  lines.push('    </style>', '',
    `    <style name="${name}" parent="Base.${name}">`,
    '        <item name="android:windowLightStatusBar">true</item>',
    '        <item name="android:windowLightNavigationBar" tools:targetApi="27">true</item>',
    '    </style>', '</resources>');
  return lines.join('\n') + '\n';
}

export function nightThemesXml(name = 'Theme.App') {
  return `<resources xmlns:tools="http://schemas.android.com/tools">
    <!-- Night-only overrides. Colors already switch through values-night/colors.xml. -->
    <style name="${name}" parent="Base.${name}">
        <item name="android:windowLightStatusBar">false</item>
        <item name="android:windowLightNavigationBar" tools:targetApi="27">false</item>
    </style>
</resources>
`;
}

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
    'The palette is an approximation of Material tonal palettes. Generate the final one with Material Theme Builder if exact HCT values matter.', '');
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
    'Phone (< 600dp): single column, bottom navigation, full-width cards.',
    'Medium (600–839dp): navigation rail, two-column content where useful.',
    'Expanded (≥ 840dp): permanent navigation drawer or rail, multi-pane, constrained content max-width.',
    'Templates: `templates/res/layout/`, `layout-w600dp/`, `layout-w840dp/`.',
    'Reference: `references/adaptive-layouts.md`.', '');
  L.push('## 9. Screen structure', ...ds.screens.map((s) => `- **${s.name}**: ${s.layout}`), '');
  L.push('## 10. Accessibility rules', ...ds.accessibility.map((a) => `- ${a}`), '');
  L.push('## 11. Anti-patterns to avoid', ...ds.antiPatterns.map((a) => `- **${a.name}**: ${a.summary}`), '');
  L.push('## 12. Implementation recommendations', ...ds.implementation.map((a) => `- ${a}`),
    '- Generate resources with `android-uipro design-system "<query>" --emit-xml` and review before merging.',
    '- Inspect the project first (`android-uipro analyze`) and keep existing architecture, navigation and dependency versions.', '');
  return L.join('\n');
}

export function emitResources(ds) {
  return {
    'res/values/colors.xml': toColorsXml(ds.scheme.light, `Light scheme generated from seed ${ds.scheme.seed}`),
    'res/values-night/colors.xml': toColorsXml(ds.scheme.dark, `Dark scheme generated from seed ${ds.scheme.seed}`),
    'res/values/themes.xml': themesXml(),
    'res/values-night/themes.xml': nightThemesXml(),
  };
}
