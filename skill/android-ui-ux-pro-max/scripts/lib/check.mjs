// Static UI quality checker for Android XML layouts, resources and Java sources.
// Static analysis only: it never claims on-device testing.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

const SKIP = new Set(['build', '.gradle', 'node_modules', '.git', '.idea']);

function collect(dir, test, out = [], depth = 0) {
  if (depth > 8) return out;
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
  for (const el of els) {
    const { tag, attrs, line } = el;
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

/** Scan a project (or a single res dir) and summarise. */
export function checkProject(root) {
  const findings = [];
  const rel = (p) => relative(root, p).split('\\').join('/');
  const layouts = collect(root, (p) => /\/res\/layout[^/]*\/[^/]+\.xml$/.test(p.split('\\').join('/')));
  const values = collect(root, (p) => /\/res\/values[^/]*\/(themes|styles)\.xml$/.test(p.split('\\').join('/')));
  const javas = collect(root, (p) => p.endsWith('.java'));
  for (const f of layouts) findings.push(...checkLayout(readFileSync(f, 'utf8'), rel(f)));
  for (const f of values) findings.push(...checkValues(readFileSync(f, 'utf8'), rel(f)));
  for (const f of javas) findings.push(...checkJava(readFileSync(f, 'utf8'), rel(f)));
  const hasRes = collect(root, (p) => /\/res\/values[^/]*\/colors\.xml$/.test(p.split('\\').join('/')));
  const hasNight = collect(root, (p) => /\/res\/values-night[^/]*\//.test(p.split('\\').join('/')));
  if (hasRes.length && !hasNight.length) findings.push({ rule: 'dark-mode', level: 'warn', message: 'colors.xml exists but no values-night resources: dark theme is not defined', file: rel(hasRes[0]), line: 1 });
  const rules = new Set(findings.map((f) => f.rule));
  const summary = {
    scanned: { layouts: layouts.length, valueFiles: values.length, javaFiles: javas.length },
    fail: findings.filter((f) => f.level === 'fail').length,
    warn: findings.filter((f) => f.level === 'warn').length,
    info: findings.filter((f) => f.level === 'info').length,
    rulesTriggered: [...rules].sort(),
  };
  return { summary, findings, deviceTested: false };
}

export function reportToMarkdown(r) {
  const L = ['# UI quality report (static analysis)', '',
    `Scanned ${r.summary.scanned.layouts} layouts, ${r.summary.scanned.valueFiles} theme/style files, ${r.summary.scanned.javaFiles} Java files.`,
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
