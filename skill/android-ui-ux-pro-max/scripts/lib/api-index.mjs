// Lookup over api/*.json: the real styles, attributes, classes and methods shipped in Material
// Components (with the version that introduced each) plus the AndroidX libraries used with it.
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const API_DIR = join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'api');
let cache;

/** @returns {{material:any, androidx:any, bySimple:Map<string,string[]>, androidxStyles:Set<string>}} */
export function loadApi() {
  if (cache) return cache;
  const material = JSON.parse(readFileSync(join(API_DIR, 'material.json'), 'utf8'));
  const androidx = JSON.parse(readFileSync(join(API_DIR, 'androidx.json'), 'utf8'));
  const bySimple = new Map();
  for (const c of [...Object.keys(material.classes), ...Object.keys(androidx.classes)]) {
    const s = c.split('.').at(-1);
    if (!bySimple.has(s)) bySimple.set(s, []);
    bySimple.get(s).push(c);
  }
  cache = { material, androidx, bySimple, androidxStyles: new Set(androidx.styles) };
  return cache;
}

export function compareVersions(a, b) {
  const p = (v) => String(v).split(/[.-]/).slice(0, 3).map((n) => parseInt(n, 10) || 0);
  const x = p(a), y = p(b);
  for (let i = 0; i < 3; i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) - (y[i] || 0);
  return 0;
}

/** Style lookup. Accepts "@style/Name" or "Name". Returns null when no indexed library defines it. */
export function findStyle(name) {
  const { material, androidxStyles } = loadApi();
  const n = String(name).replace(/^@style\//, '');
  const v = material.styles[n];
  if (v) return { name: n, since: v.replace('*', ''), public: !v.endsWith('*'), library: 'material' };
  if (androidxStyles.has(n)) return { name: n, public: true, library: 'androidx' };
  return null;
}

export function findAttr(name) {
  const { material, androidx } = loadApi();
  const n = String(name).replace(/^(app:|\?attr\/|\?)/, '');
  if (material.attrs[n]) return { name: n, since: material.attrs[n][0], format: material.attrs[n][1], library: 'material' };
  if (n in androidx.attrs) return { name: n, format: androidx.attrs[n], library: 'androidx' };
  return null;
}

/** Class lookup by fully qualified or simple name (nested classes use dots). */
export function findClass(name) {
  const { material, androidx, bySimple } = loadApi();
  const fq = material.classes[name] || androidx.classes[name] ? name : bySimple.get(name)?.[0];
  if (!fq) return null;
  const e = material.classes[fq];
  return e ? { name: fq, library: 'material', ...e } : { name: fq, library: androidx.classes[fq].lib, ...androidx.classes[fq] };
}

/** Attributes a view reads, including those declared by its superclasses in the index. */
export function viewAttrs(name) {
  const out = [];
  for (let c = findClass(name); c; c = c.ext ? findClass(c.ext) : null) {
    if (c.attrs?.length) out.push({ from: c.name, attrs: c.attrs });
    if (c.ext === c.name) break;
  }
  return out;
}

function distance(a, b, max) {
  if (Math.abs(a.length - b.length) > max) return Infinity;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    for (let j = 1; j <= b.length; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    prev = cur;
  }
  return prev[b.length];
}

/** Closest real names for an invented one. */
export function suggest(name, kind = 'style', limit = 3) {
  const { material, androidx, bySimple } = loadApi();
  const pool = kind === 'style' ? Object.keys(material.styles) : kind === 'attr' ? [...Object.keys(material.attrs), ...Object.keys(androidx.attrs)] : [...bySimple.keys()];
  const q = name.toLowerCase();
  const segs = q.split('.');
  return pool.map((p) => {
    const l = p.toLowerCase();
    const shared = segs.length > 1 ? segs.filter((s) => l.split('.').includes(s)).length / Math.max(segs.length, l.split('.').length) : 0;
    const d = distance(q, l, 14);
    return [p, d / Math.max(q.length, l.length) - shared * 0.5];
  }).sort((a, b) => a[1] - b[1]).slice(0, limit).filter((x) => x[1] < 0.35).map((x) => x[0]);
}

/** Markdown answer for `api <name>`: exact class/style/attr, otherwise a substring search. */
export function describeApi(query, { limit = 40 } = {}) {
  const { material, androidx } = loadApi();
  const q = String(query).trim().replace(/^(@style\/|app:|\?attr\/)/, '');
  const L = [];
  const c = findClass(q);
  if (c) {
    L.push(`### class ${c.name}`, `${c.library === 'material' ? `Material Components, since ${c.since}${c.since === material.baseline ? ' or earlier' : ''}` : `androidx ${c.library} ${androidx.libraries[c.library]}`}${c.ext ? `; extends ${c.ext}` : ''}`);
    for (const g of viewAttrs(c.name)) L.push(`\n**XML attributes (${g.from.split('.').at(-1)})**`, g.attrs.map((a) => {
      const f = a.startsWith('android:') ? null : findAttr(a);
      return `- ${a.startsWith('android:') ? a : `app:${a}`}${f?.format ? ` (${f.format})` : ''}${f?.since && f.since !== material.baseline ? ` @${f.since}` : ''}`;
    }).join('\n'));
    if (c.methods) L.push('\n**Public methods** (@version = added later than the class)', c.methods.map((m) => `- ${m}`).join('\n'));
    const base = c.name.split('.').at(-1).replace(/(View|Layout)$/, '');
    const st = Object.keys(material.styles).filter((s) => s.startsWith('Widget.Material3') && s.includes(base));
    if (st.length) L.push('\n**Styles**', st.map((s) => `- @style/${s} (${material.styles[s].replace('*', ', private')})`).join('\n'));
  }
  const s = findStyle(q);
  if (s) L.push(`### style @style/${s.name}`, s.library === 'material' ? `Material Components, since ${s.since}${s.since === material.baseline ? ' or earlier' : ''}${s.public ? '' : '. PRIVATE: not in public.txt; reach it through a theme attribute instead of referencing it'}` : 'AppCompat / AndroidX');
  const a = findAttr(q);
  if (a) L.push(`### attribute app:${a.name} / ?attr/${a.name}`, `${a.library === 'material' ? `Material Components, since ${a.since}${a.since === material.baseline ? ' or earlier' : ''}` : 'AndroidX'}${a.format ? `; format ${a.format}` : ''}`);
  if (L.length) return { found: true, text: L.join('\n') };
  const t = q.toLowerCase();
  const hits = [
    ...Object.keys(material.classes).filter((n) => n.split('.').at(-1).toLowerCase().includes(t)).map((n) => `class ${n} (${material.classes[n].since})`),
    ...Object.keys(material.styles).filter((n) => n.toLowerCase().includes(t)).map((n) => `@style/${n} (${material.styles[n].replace('*', ', private')})`),
    ...Object.keys(material.attrs).filter((n) => n.toLowerCase().includes(t)).map((n) => `attr ${n} (${material.attrs[n][0]})`),
  ];
  if (hits.length) return { found: true, text: `No exact match for "${q}". ${hits.length} partial match(es):\n${hits.slice(0, limit).map((h) => `- ${h}`).join('\n')}${hits.length > limit ? `\n- ... ${hits.length - limit} more` : ''}` };
  const near = [...suggest(q, 'style'), ...suggest(q, 'attr'), ...suggest(q, 'class')].slice(0, 5);
  return { found: false, text: `"${q}" does not exist in Material Components ${material.baseline}-${material.latest} or the indexed AndroidX libraries. Do not use it.${near.length ? ` Closest real names: ${near.join(', ')}` : ''}` };
}

const ANNOTATIONS = new Set(['NonNull', 'Nullable', 'Px', 'ColorInt', 'AttrRes', 'StringRes', 'DrawableRes', 'LayoutRes', 'IdRes', 'DimenRes', 'MainThread', 'WorkerThread', 'RequiresApi', 'OptIn']);
/** Simple names that exist both in the framework and in AndroidX, where the snippets mean AndroidX. */
const PREFERRED = { Insets: 'androidx.core.graphics.Insets', Toolbar: 'androidx.appcompat.widget.Toolbar', PopupMenu: 'androidx.appcompat.widget.PopupMenu', SearchView: 'com.google.android.material.search.SearchView', Fragment: 'androidx.fragment.app.Fragment', DialogFragment: 'androidx.fragment.app.DialogFragment', TransitionManager: 'androidx.transition.TransitionManager', AutoTransition: 'androidx.transition.AutoTransition' };
const FRAMEWORK_WINS = new Set(['View', 'Notification', 'Person', 'ActionMode', 'Preference', 'Observer', 'Animatable', 'LayoutParams', 'Builder', 'Callback', 'State', 'Type', 'Orientation', 'Style']);

/** Import statements for the Material and AndroidX classes used in Java code. */
export function importsFor(code) {
  const { bySimple } = loadApi();
  const text = String(code).replace(/\/\*[\s\S]*?\*\/|\/\/.*$|"(?:[^"\\]|\\.)*"/gm, ' ');
  const out = new Set();
  for (const m of text.matchAll(/(?<![\w.])@?([A-Z]\w*)/g)) {
    const n = m[1];
    if (new RegExp(`\\b(?:class|interface|enum) ${n}\\b`).test(text)) continue;
    if (ANNOTATIONS.has(n)) { out.add(`import androidx.annotation.${n};`); continue; }
    if (FRAMEWORK_WINS.has(n)) continue;
    const top = (bySimple.get(n) ?? []).filter((c) => !/[A-Z]\w*\.[A-Z]/.test(c) && !c.includes('.transition.platform.')); // nested classes are written Outer.Inner
    const pick = PREFERRED[n] ?? top[0];
    if (pick) out.add(`import ${pick};`);
  }
  return [...out].sort();
}
