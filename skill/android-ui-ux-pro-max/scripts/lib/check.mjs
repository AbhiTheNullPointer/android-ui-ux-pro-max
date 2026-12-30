// Static UI quality checker for Android XML layouts, resources and Java sources.
// Static analysis only: it never claims on-device testing.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { checkUses, scanJava, scanXml } from './api-usage.mjs';

const SKIP = new Set(['build', '.gradle', 'node_modules', '.git', '.idea']);

function collect(dir, test, out = [], depth = 0) {
  if (depth > 20) return out; // Java packages nest deeply
  let names; try { names = readdirSync(dir); } catch { return out; }
  for (const n of names) {
    if (SKIP.has(n) || n.startsWith('.')) continue; // dot-dirs hold agent skills, IDE and VCS data
    const p = join(dir, n);
    let st; try { st = statSync(p); } catch { continue; }
    if (st.isDirectory()) collect(p, test, out, depth + 1);
    else if (test(p)) out.push(p);
  }
  return out;
}

const ATTR_RE = /([\w:.-]+)\s*=\s*"([^"]*)"/g;
const CLICKABLE = /(Button|ImageButton|CheckBox|RadioButton|Switch|Chip|FloatingActionButton)$/;
const IMAGE = /(ImageView|ImageButton|FloatingActionButton|ShapeableImageView)$/;

/** Parse XML text into elements with line numbers and nesting depth (lightweight, no DOM). */
export function parseLayout(text) {
  const els = [];
  let depth = 0;
  const stripped = text.replace(/<!--[\s\S]*?-->/g, (m) => m.replace(/[^\n]/g, ' '));
  const tokens = [...stripped.matchAll(/<\/([\w.]+)\s*>|<([A-Za-z][\w.]*)((?:\s+[\w:.-]+\s*=\s*"[^"]*")*)\s*(\/?)>/g)];
  for (const t of tokens) {
    if (t[1]) { depth--; continue; }
    const attrs = {};
    for (const a of t[3].matchAll(ATTR_RE)) attrs[a[1]] = a[2];
    const line = stripped.slice(0, t.index).split('\n').length;
    els.push({ tag: t[2], attrs, line, depth });
    if (!t[4]) depth++;
  }
  return els;
}

const dp = (v) => { const m = /^(\d+(?:\.\d+)?)dp$/.exec(v || ''); return m ? Number(m[1]) : null; };

/** @returns {{rule:string,level:'fail'|'warn'|'info',message:string,file:string,line:number}[]} */
export function checkLayout(text, file) {
  const out = [];
  const add = (rule, level, message, line) => out.push({ rule, level, message, file, line });
  const els = parseLayout(text);
  let maxDepth = 0;
  const parents = [];
  for (const el of els) {
    const { tag, attrs, line } = el;
    parents.length = el.depth;
    if (/\.RecyclerView$/.test(tag) && attrs['android:layout_height'] === 'wrap_content' && parents.some((p) => /(^|\.)(Nested)?ScrollView$/.test(p))) add('list-in-scrollview', 'warn', 'RecyclerView with wrap_content inside a vertical scroll view creates every row at once; make it the only scrolling view (ConcatAdapter for headers)', line);
    parents[el.depth] = tag;
    maxDepth = Math.max(maxDepth, el.depth);
    for (const [k, v] of Object.entries(attrs)) {
      if (/^#[0-9A-Fa-f]{3,8}$/.test(v) && !k.startsWith('tools:')) add('hardcoded-color', 'warn', `${k}="${v}": use a theme attribute (?attr/colorSurface...) or a color resource`, line);
      if (k === 'android:text' && !/^[@?]/.test(v) && v.trim()) add('hardcoded-string', 'warn', `android:text="${v}": move to strings.xml`, line);
      if ((k === 'android:hint' || k === 'android:contentDescription') && !/^[@?]/.test(v) && v.trim()) add('hardcoded-string', 'warn', `${k}="${v}": move to strings.xml (localization)`, line);
      if (k === 'android:textSize' && /(dp|dip|px)$/.test(v)) add('text-size-unit', 'fail', `android:textSize="${v}": use sp (or a TextAppearance) so text scales with user font size`, line);
      if (/^android:layout_(margin|padding)|^android:padding/.test(k) || /^android:layout_margin/.test(k)) {
        const n = dp(v);
        if (n !== null && n > 0 && n % 4 !== 0 && n !== 2 && n !== 6) add('off-grid-spacing', 'info', `${k}="${v}" is off the 4dp grid`, line);
      }
    }
    if (/^android\.support\./.test(tag)) add('legacy-support-lib', 'fail', `${tag}: android.support.* is obsolete; use AndroidX`, line);
    if (tag === 'Switch' || tag === 'androidx.appcompat.widget.SwitchCompat') add('legacy-widget', 'warn', `${tag}: prefer com.google.android.material.materialswitch.MaterialSwitch`, line);
    if (tag === 'ListView' || tag === 'GridView') add('legacy-widget', 'warn', `${tag}: prefer RecyclerView`, line);
    if (tag === 'fragment') add('legacy-widget', 'warn', '<fragment>: prefer androidx.fragment.app.FragmentContainerView', line);
    if (tag === 'Button') add('plain-button', 'info', '<Button> is auto-inflated as MaterialButton with a Material theme, but declaring com.google.android.material.button.MaterialButton with a style is clearer', line);
    if (IMAGE.test(tag)) {
      const decorative = attrs['android:importantForAccessibility'] === 'no';
      if (!attrs['android:contentDescription'] && !decorative && !attrs['android:labelFor']) add('missing-content-description', 'fail', `${tag} needs android:contentDescription (or importantForAccessibility="no" if decorative)`, line);
    }
    if (CLICKABLE.test(tag) || attrs['android:clickable'] === 'true') {
      for (const dim of ['android:layout_height', 'android:layout_width']) {
        const n = dp(attrs[dim]);
        if (n !== null && n < 48 && !attrs['app:minTouchTargetSize'] && !/FloatingActionButton|Chip|CheckBox|RadioButton|Switch/.test(tag)) {
          add('touch-target', 'warn', `${tag} ${dim}="${attrs[dim]}" is below the 48dp minimum touch target`, line);
        }
      }
    }
    if (/TextInputEditText|EditText/.test(tag) && !attrs['android:inputType'] && !/Spinner|AutoComplete/.test(tag)) add('input-type', 'info', `${tag} has no android:inputType (keyboard, autofill and IME behaviour suffer)`, line);
    if (/TextInputLayout/.test(tag) && !attrs['android:hint']) add('input-label', 'warn', 'TextInputLayout without android:hint has no visible label', line);
    if (attrs['android:layout_width'] === 'match_parent' && attrs['android:layout_height'] && /^\d+dp$/.test(attrs['android:layout_height']) && /^(TextView|com\.google\.android\.material\.textview\.MaterialTextView)$/.test(tag)) {
      add('fixed-text-height', 'warn', `${tag} has a fixed height; large font scales will clip text. Prefer wrap_content or minHeight`, line);
    }
  }
  if (maxDepth > 7) add('deep-nesting', 'warn', `View hierarchy is ${maxDepth + 1} levels deep; flatten with ConstraintLayout`, 1);
  return out;
}

export function checkValues(text, file) {
  const out = [];
  const add = (rule, level, message, line = 1) => out.push({ rule, level, message, file, line });
  for (const m of text.matchAll(/parent="(Theme\.AppCompat[^"]*|Theme\.MaterialComponents[^"]*)"/g)) {
    add('legacy-theme', 'warn', `Parent ${m[1]}: Theme.Material3.* is the current baseline (migrate only if the user asks for a redesign)`, text.slice(0, m.index).split('\n').length);
  }
  if (/parent="Theme\.AppCompat\.Light[^"]*"|parent="Theme\.MaterialComponents\.Light[^"]*"/.test(text)) add('no-daynight', 'warn', 'Light-only theme parent: dark mode will not work. Use a .DayNight parent');
  return out;
}

const JAVA_RULES = [
  [/\bAsyncTask\b/, 'deprecated-api', 'fail', 'AsyncTask is removed/deprecated: use Executors, Handler(Looper) or a lifecycle-aware component'],
  [/\bstartActivityForResult\s*\(/, 'deprecated-api', 'warn', 'startActivityForResult is deprecated: use ActivityResultContracts'],
  [/\bvoid\s+onBackPressed\s*\(/, 'deprecated-api', 'warn', 'onBackPressed override: use OnBackPressedCallback (predictive back)'],
  [/getResources\(\)\.getColor\(\s*[^,()]+\)/, 'deprecated-api', 'warn', 'Resources.getColor(int) is deprecated: use ContextCompat.getColor'],
  [/new\s+Handler\(\s*\)/, 'deprecated-api', 'warn', 'new Handler() without a Looper is deprecated: pass Looper.getMainLooper()'],
  [/Color\.parseColor\(\s*"/, 'hardcoded-color', 'warn', 'Color.parseColor with a literal: use theme attributes / MaterialColors.getColor'],
  [/setStatusBarColor|setNavigationBarColor/, 'system-bars', 'warn', 'Status/navigation bar color setters are deprecated on API 35+: use EdgeToEdge.enable() and window insets'],
  [/R\.layout\.[a-z_]+\)\s*;[\s\S]{0,40}findViewById[\s\S]{0,400}findViewById[\s\S]{0,400}findViewById[\s\S]{0,400}findViewById[\s\S]{0,400}findViewById/, 'view-lookup', 'info', 'Many findViewById calls: consider ViewBinding'],
];

export function checkJava(text, file) {
  const out = [];
  for (const [re, rule, level, message] of JAVA_RULES) {
    const m = re.exec(text);
    if (m) out.push({ rule, level, message, file, line: text.slice(0, m.index).split('\n').length });
  }
  return out;
}

const posix = (p) => p.split('\\').join('/');
/** Resources that come from libraries, by naming convention. */
const LIBRARY_RESOURCE = /^(abc_|mtrl_|m3_|material_|design_|androidx_|appcompat_|common_google|appbar_scrolling_view_behavior|searchbar_scrolling_view_behavior|bottom_sheet_behavior|side_sheet_behavior|hide_bottom_view_on_scroll_behavior|fab_transformation_|character_counter|password_toggle|error_icon|clear_text|exposed_dropdown|path_password|status_bar_notification|bottomsheet_|side_sheet_|searchview_|search_menu_title|ic_call_)/;
const RES_TYPES = 'string|drawable|layout|menu|dimen|color|array|plurals|font|navigation|xml|anim|animator|mipmap|raw|integer|bool';

/** Everything the res folders and Gradle files of a project define. */
function projectIndex(root) {
  const resources = new Set(), styles = new Set(), attrs = new Set(), ids = new Set();
  const res = collect(root, (p) => /\/res\/[^/]+\/[^/]+$/.test(posix(p)));
  for (const f of res) {
    const [, dir, file] = /\/res\/([^/]+)\/([^/]+)$/.exec(posix(f));
    const type = dir.split('-')[0];
    if (type !== 'values') resources.add(`${type}/${file.split('.')[0]}`);
    if (!file.endsWith('.xml')) continue;
    const text = readFileSync(f, 'utf8');
    for (const m of text.matchAll(/@\+id\/(\w+)/g)) ids.add(m[1]);
    if (type !== 'values') continue;
    for (const m of text.matchAll(/<(string-array|integer-array|array|string|dimen|color|style|plurals|attr|integer|bool|drawable|item)\b([^>]*)>/g)) {
      const name = /\bname="([^"]+)"/.exec(m[2])?.[1];
      if (!name) continue;
      const type2 = m[1] === 'item' ? /\btype="(\w+)"/.exec(m[2])?.[1] : m[1].endsWith('array') ? 'array' : m[1];
      if (type2 === 'style') styles.add(name);
      else if (type2 === 'attr') attrs.add(name);
      else if (type2 === 'id') ids.add(name);
      else if (type2) resources.add(`${type2}/${name}`);
    }
  }
  let material, viewBinding = false;
  for (const f of collect(root, (p) => /\.(gradle|kts|toml)$/.test(p))) {
    const text = readFileSync(f, 'utf8');
    viewBinding ||= /viewBinding\s*=?\s*true/.test(text);
    for (const m of text.matchAll(/resValue\s*\(?\s*["'](\w+)["']\s*,\s*["'](\w+)["']/g)) resources.add(`${m[1]}/${m[2]}`);
    material ??= /com\.google\.android\.material:material:(\d[\w.-]*)/.exec(text)?.[1];
    const ref = /com\.google\.android\.material:material"[^\n]*version\.ref\s*=\s*"([\w-]+)"/.exec(text)?.[1] ?? (/com\.google\.android\.material"[^\n]*name\s*=\s*"material"[^\n]*version\.ref\s*=\s*"([\w-]+)"/.exec(text)?.[1]);
    if (ref) material ??= new RegExp(`^\\s*${ref}\\s*=\\s*"(\\d[^"]*)"`, 'm').exec(text)?.[1];
  }
  return { resources, styles, attrs, ids, material, viewBinding, hasRes: res.length > 0 };
}

const LEVEL = { missing: 'fail', version: 'fail', private: 'warn' };
const RULE = { missing: 'unknown-api', version: 'material-version', private: 'private-style' };

function checkApi(text, file, java, project) {
  const seen = new Set();
  const out = [];
  for (const u of checkUses(java ? scanJava(text) : scanXml(text), project)) {
    if (seen.has(u.message)) continue; // one finding per name and file
    seen.add(u.message);
    out.push({ rule: RULE[u.problem], level: u.uncertain ? 'warn' : LEVEL[u.problem], message: u.message, file, line: u.line });
  }
  return out;
}

function checkReferences(text, file, java, project) {
  const out = [], seen = new Set();
  const src = text.replace(java ? /\/\*[\s\S]*?\*\/|\/\/.*$/gm : /<!--[\s\S]*?-->/g, (m) => m.replace(/[^\n]/g, ' '));
  if (java && /import (?!static)[\w.]+\.R;/.test(src) && /import (com\.google\.android\.material|androidx?)[\w.]*\.R;/.test(src)) return out;
  const re = java ? new RegExp(`(?<![\\w.])R\\.(${RES_TYPES}|id)\\.(\\w+)`, 'g') : new RegExp(`(?<!tools:[\\w]+=")@(${RES_TYPES})/([\\w.]+)`, 'g');
  for (const m of src.matchAll(re)) {
    const ref = `${m[1]}/${m[2]}`;
    if (seen.has(ref) || LIBRARY_RESOURCE.test(m[2])) continue;
    seen.add(ref);
    if (m[1] === 'id' ? project.ids.has(m[2]) : project.resources.has(ref)) continue;
    out.push({ rule: 'missing-resource', level: 'fail', message: `${java ? `R.${m[1]}.${m[2]}` : `@${ref}`} is not defined in this project (ignore this if a dependency provides it)`, file, line: src.slice(0, m.index).split('\n').length });
  }
  return out;
}

/** Phone/tablet variants of the same layout file. */
function checkVariants(layouts, rel, project) {
  const out = [];
  const byName = new Map();
  for (const f of layouts) {
    const [, res, dir, name] = /^(.*\/res)\/(layout[^/]*)\/([^/]+)$/.exec(posix(f));
    const key = `${res}/${name}`;
    if (!byName.has(key)) byName.set(key, []);
    byName.get(key).push({ f, dir, els: parseLayout(readFileSync(f, 'utf8')) });
  }
  for (const variants of byName.values()) {
    const wide = variants.filter((v) => /-(s?w)(\d+)dp/.test(v.dir));
    const base = variants.find((v) => v.dir === 'layout');
    const bar = base?.els.find((e) => /\.BottomNavigationView$/.test(e.tag));
    if (bar && !wide.length) out.push({ rule: 'adaptive-navigation', level: 'warn', message: 'BottomNavigationView has no layout-w600dp variant; use a NavigationRailView from 600dp', file: rel(base.f), line: bar.line });
    if (variants.length < 2) continue;
    if (project.viewBinding) {
      const root = variants[0].els[0]?.attrs['android:id'];
      const other = variants.find((v) => v.els[0]?.attrs['android:id'] !== root);
      if (other) out.push({ rule: 'variant-root-id', level: 'fail', message: `ViewBinding needs the same root android:id in every variant: ${variants[0].dir} has ${root ?? 'none'}, ${other.dir} has ${other.els[0]?.attrs['android:id'] ?? 'none'}`, file: rel(other.f), line: 1 });
    }
    const idsOf = (v) => new Set(v.els.map((e) => e.attrs['android:id']?.replace(/^@\+?id\//, '')).filter(Boolean));
    if (base) for (const v of variants) {
      if (v === base) continue;
      const have = idsOf(v);
      const gone = [...idsOf(base)].filter((i) => !have.has(i));
      if (gone.length) out.push({ rule: 'variant-ids', level: 'info', message: `Missing here but present in layout/: ${gone.join(', ')}. Java code must treat these views as nullable`, file: rel(v.f), line: 1 });
    }
  }
  return out;
}

/** Scan a project (or a single res dir) and summarise. */
export function checkProject(root) {
  const findings = [];
  const rel = (p) => posix(relative(root, p));
  const layouts = collect(root, (p) => /\/res\/layout[^/]*\/[^/]+\.xml$/.test(posix(p)));
  const allValues = collect(root, (p) => /\/res\/values[^/]*\/[^/]+\.xml$/.test(posix(p)));
  const values = allValues.filter((p) => /\/(themes|styles)\.xml$/.test(posix(p)));
  const otherXml = collect(root, (p) => /\/res\/(menu|navigation|drawable|color|xml)[^/]*\/[^/]+\.xml$/.test(posix(p)));
  const javas = collect(root, (p) => p.endsWith('.java'));
  const project = projectIndex(root);
  for (const f of layouts) findings.push(...checkLayout(readFileSync(f, 'utf8'), rel(f)));
  for (const f of values) findings.push(...checkValues(readFileSync(f, 'utf8'), rel(f)));
  for (const f of javas) findings.push(...checkJava(readFileSync(f, 'utf8'), rel(f)));
  for (const f of [...layouts, ...allValues, ...javas]) findings.push(...checkApi(readFileSync(f, 'utf8'), rel(f), f.endsWith('.java'), project));
  if (project.hasRes) for (const f of [...layouts, ...allValues, ...otherXml, ...javas.filter((p) => /\/src\/(main|debug|release)\//.test(posix(p)))]) findings.push(...checkReferences(readFileSync(f, 'utf8'), rel(f), f.endsWith('.java'), project));
  findings.push(...checkVariants(layouts, rel, project));
  for (const f of collect(root, (p) => /\/AndroidManifest\.xml$/.test(posix(p)))) {
    const text = readFileSync(f, 'utf8');
    const m = /android:screenOrientation="((?:sensor|reverse|user)?(?:P|p)ortrait|(?:sensor|reverse|user)?(?:L|l)andscape|locked|nosensor)"/.exec(text);
    if (m) findings.push({ rule: 'orientation-lock', level: 'warn', message: `screenOrientation="${m[1]}" letterboxes the app on tablets and is ignored on displays of 600dp and wider from target API 36`, file: rel(f), line: text.slice(0, m.index).split('\n').length });
  }
  const hasRes = allValues.filter((p) => /\/colors\.xml$/.test(posix(p)));
  const hasNight = allValues.filter((p) => /\/res\/values-night[^/]*\//.test(posix(p)));
  if (hasRes.length && !hasNight.length) findings.push({ rule: 'dark-mode', level: 'warn', message: 'colors.xml exists but no values-night resources: dark theme is not defined', file: rel(hasRes[0]), line: 1 });
  const rules = new Set(findings.map((f) => f.rule));
  const summary = {
    scanned: { layouts: layouts.length, valueFiles: values.length, javaFiles: javas.length },
    materialVersion: project.material ?? null,
    fail: findings.filter((f) => f.level === 'fail').length,
    warn: findings.filter((f) => f.level === 'warn').length,
    info: findings.filter((f) => f.level === 'info').length,
    rulesTriggered: [...rules].sort(),
  };
  return { summary, findings, deviceTested: false };
}

export function reportToMarkdown(r) {
  const L = ['# UI quality report (static analysis)', '',
    `Scanned ${r.summary.scanned.layouts} layouts, ${r.summary.scanned.valueFiles} theme/style files, ${r.summary.scanned.javaFiles} Java files. Material Components: ${r.summary.materialVersion ?? 'version not found, so version checks were skipped'}.`,
    `Failed: ${r.summary.fail} | Warnings: ${r.summary.warn} | Info: ${r.summary.info}`, ''];
  for (const [level, label] of [['fail', 'Failed checks'], ['warn', 'Warnings'], ['info', 'Suggested improvements']]) {
    const items = r.findings.filter((f) => f.level === level);
    if (!items.length) continue;
    L.push(`## ${label}`, ...items.map((f) => `- [${f.rule}] ${f.file}:${f.line}: ${f.message}`), '');
  }
  if (r.summary.fail + r.summary.warn + r.summary.info === 0) L.push('No issues found by the static rules.', '');
  L.push('Not covered by static analysis: real contrast of rendered pixels, TalkBack behaviour, font scale at 200%, tablet and landscape layout, and runtime states. No device or emulator testing was performed by this tool; do not report it as tested.');
  return L.join('\n');
}
