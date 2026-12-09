// Read-only Android project analyzer. Never modifies files.
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

const SKIP = new Set(['build', '.gradle', 'node_modules', '.git', '.idea', '.android-uipro-backup']);

function walk(dir, maxDepth, visit, depth = 0) {
  if (depth > maxDepth) return;
  let names;
  try { names = readdirSync(dir); } catch { return; }
  for (const n of names) {
    if (SKIP.has(n) || n.startsWith('.')) continue; // dot-dirs hold agent skills, IDE and VCS data
    const p = join(dir, n);
    let st;
    try { st = statSync(p); } catch { continue; }
    if (st.isDirectory()) walk(p, maxDepth, visit, depth + 1);
    else visit(p);
  }
}

const read = (p) => { try { return readFileSync(p, 'utf8'); } catch { return ''; } };
const m1 = (text, re) => (text.match(re) || [])[1];

export function isAndroidProject(dir) {
  return ['settings.gradle', 'settings.gradle.kts'].some((f) => existsSync(join(dir, f))) ||
    existsSync(join(dir, 'app', 'src', 'main', 'AndroidManifest.xml'));
}

/** @returns {object} */
export function analyzeProject(root) {
  const res = {
    root, isAndroidProject: isAndroidProject(root), buildFiles: [], modules: [], manifests: [],
    language: { java: 0, kotlin: 0, primary: 'unknown' }, ui: 'unknown', compose: false,
    viewBinding: false, dataBinding: false, sdk: {}, dependencies: {}, themes: [], themeParents: [],
    resources: { layouts: 0, drawables: 0, hasValuesNight: false, hasNavigationGraph: false, hasMenus: false, fonts: 0 },
    architecture: [], warnings: [],
  };
  const files = [];
  walk(root, 7, (p) => files.push(p));
  const rel = (p) => relative(root, p).split('\\').join('/');

  let toml = '';
  for (const p of files) {
    const r = rel(p);
    if (/(^|\/)build\.gradle(\.kts)?$/.test(r) || /(^|\/)settings\.gradle(\.kts)?$/.test(r)) res.buildFiles.push(r);
    if (r.endsWith('gradle/libs.versions.toml')) { toml = read(p); res.buildFiles.push(r); }
    if (r.endsWith('AndroidManifest.xml') && r.includes('src/')) res.manifests.push(r);
    if (/\/src\/[^/]+\/java\/.+\.java$/.test(r) || /\/src\/[^/]+\/kotlin\/.+\.java$/.test(r)) res.language.java++;
    if (/\.kt$/.test(r) && r.includes('/src/')) res.language.kotlin++;
    if (/\/res\/layout[^/]*\/[^/]+\.xml$/.test(r)) res.resources.layouts++;
    if (/\/res\/drawable[^/]*\/[^/]+/.test(r)) res.resources.drawables++;
    if (/\/res\/values-night[^/]*\//.test(r)) res.resources.hasValuesNight = true;
    if (/\/res\/navigation\//.test(r)) res.resources.hasNavigationGraph = true;
    if (/\/res\/menu\//.test(r)) res.resources.hasMenus = true;
    if (/\/res\/font\//.test(r)) res.resources.fonts++;
    if (/\/res\/values[^/]*\/(themes|styles)\.xml$/.test(r)) res.themes.push(r);
  }
  const gradleText = res.buildFiles.map((f) => read(join(root, f))).join('\n') + '\n' + toml;

  const grab = (names) => { for (const n of names) { const v = m1(gradleText, new RegExp(`${n}\\s*(?:=|\\s)\\s*['"]?(\\d+)`)); if (v) return Number(v); } return undefined; };
  res.sdk = {
    minSdk: grab(['minSdk', 'minSdkVersion']), targetSdk: grab(['targetSdk', 'targetSdkVersion']),
    compileSdk: grab(['compileSdk', 'compileSdkVersion']),
  };
  const dep = (name, pattern) => {
    const v = m1(gradleText, new RegExp(`${pattern}:([0-9][\\w.\\-]*)`)) ||
      m1(toml, new RegExp(`^\\s*${name}\\s*=\\s*"([^"]+)"`, 'm'));
    return v;
  };
  res.dependencies = {
    material: dep('material', 'com\\.google\\.android\\.material:material') || (/libs\.material|material3|google\.android\.material/.test(gradleText) ? 'declared (version via catalog/BOM)' : undefined),
    appcompat: dep('appcompat', 'androidx\\.appcompat:appcompat'),
    constraintlayout: dep('constraintlayout', 'androidx\\.constraintlayout:constraintlayout'),
    recyclerview: dep('recyclerview', 'androidx\\.recyclerview:recyclerview'),
  };
  res.compose = /compose\s*=\s*true|androidx\.compose|composeOptions/.test(gradleText);
  res.viewBinding = /viewBinding\s*(\{[^}]*enabled\s*=\s*true|=\s*true|\s+true)/.test(gradleText) || /viewBinding\s*=\s*true/.test(gradleText);
  res.dataBinding = /dataBinding\s*(\{[^}]*enabled\s*=\s*true|=\s*true)/.test(gradleText);
  const kotlinPlugin = /org\.jetbrains\.kotlin|kotlin-android|kotlin\("android"\)/.test(gradleText);
  const { java, kotlin } = res.language;
  res.language.primary = java + kotlin === 0 ? (kotlinPlugin ? 'kotlin' : 'unknown') : java >= kotlin ? 'java' : 'kotlin';
  res.ui = res.compose && res.resources.layouts < 3 ? 'compose' : res.resources.layouts > 0 ? 'xml-views' : 'unknown';

  for (const t of res.themes) {
    const txt = read(join(root, t));
    for (const mm of txt.matchAll(/<style\s+name="([^"]+)"\s+parent="([^"]+)"/g)) res.themeParents.push({ file: t, name: mm[1], parent: mm[2] });
  }
  for (const mf of res.manifests) {
    const txt = read(join(root, mf));
    const th = m1(txt, /<application[^>]*android:theme="([^"]+)"/);
    if (th) res.appTheme = th;
    const pk = m1(txt, /package="([^"]+)"/);
    if (pk) res.package = pk;
  }
  const srcText = files.filter((f) => /\.(java|kt)$/.test(f)).slice(0, 400).map(read).join('\n');
  const flag = (re, label) => { if (re.test(srcText) || re.test(gradleText)) res.architecture.push(label); };
  flag(/ViewModel/, 'ViewModel'); flag(/androidx\.room|Room\./, 'Room'); flag(/dagger\.hilt|@HiltAndroidApp/, 'Hilt');
  flag(/retrofit2/, 'Retrofit'); flag(/androidx\.navigation|NavHostFragment/, 'Navigation component');
  flag(/LiveData|StateFlow/, 'LiveData/StateFlow'); flag(/RecyclerView/, 'RecyclerView');

  if (!res.isAndroidProject) res.warnings.push('No settings.gradle(.kts) or app/src/main/AndroidManifest.xml found; this may not be an Android project root.');
  if (res.language.primary === 'kotlin') res.warnings.push('Project is primarily Kotlin. This skill generates Java + XML by default; follow existing Kotlin conventions or ask before mixing.');
  if (res.ui === 'compose') res.warnings.push('Compose UI detected. This skill targets XML Views; do not convert Compose screens to XML unless asked.');
  if (!res.resources.hasValuesNight) res.warnings.push('No values-night resources: dark theme is not customised.');
  if (res.sdk.minSdk && res.sdk.minSdk < 23) res.warnings.push(`minSdk ${res.sdk.minSdk} is below 23; Material Components 1.14.0+ requires minSdk 23.`);
  const old = res.themeParents.filter((t) => /AppCompat|MaterialComponents/.test(t.parent));
  if (old.length) res.warnings.push(`Legacy theme parents (${old.map((o) => o.parent).join(', ')}). Migrating to Theme.Material3.* is a separate, opt-in step.`);
  return res;
}

export function analysisToMarkdown(a) {
  const L = ['# Android project analysis', '', `Root: \`${a.root}\``, '',
    `- Android project: ${a.isAndroidProject ? 'yes' : 'not detected'}`,
    `- Primary language: ${a.language.primary} (Java files: ${a.language.java}, Kotlin files: ${a.language.kotlin})`,
    `- UI toolkit: ${a.ui}${a.compose ? ' (Compose present)' : ''}`,
    `- SDK: minSdk ${a.sdk.minSdk ?? '?'}, targetSdk ${a.sdk.targetSdk ?? '?'}, compileSdk ${a.sdk.compileSdk ?? '?'}`,
    `- Material Components: ${a.dependencies.material ?? 'not found'}`,
    `- AppCompat: ${a.dependencies.appcompat ?? 'not found'}; ConstraintLayout: ${a.dependencies.constraintlayout ?? 'not found'}; RecyclerView: ${a.dependencies.recyclerview ?? 'not found'}`,
    `- View/Data binding: ${a.viewBinding ? 'viewBinding ' : ''}${a.dataBinding ? 'dataBinding' : ''}${!a.viewBinding && !a.dataBinding ? 'none detected' : ''}`,
    `- App theme: ${a.appTheme ?? 'not found'}; theme styles: ${a.themeParents.map((t) => `${t.name} < ${t.parent}`).join('; ') || 'none'}`,
    `- Resources: ${a.resources.layouts} layouts, ${a.resources.drawables} drawables, values-night: ${a.resources.hasValuesNight ? 'yes' : 'no'}, navigation graph: ${a.resources.hasNavigationGraph ? 'yes' : 'no'}, fonts: ${a.resources.fonts}`,
    `- Architecture hints: ${a.architecture.join(', ') || 'none detected'}`, ''];
  if (a.warnings.length) L.push('## Warnings', ...a.warnings.map((w) => `- ${w}`), '');
  L.push('Detection is regex-based and read-only; confirm unusual setups (version catalogs, convention plugins) by reading the build files.');
  return L.join('\n');
}
