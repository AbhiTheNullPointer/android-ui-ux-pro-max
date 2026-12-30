// Which library styles, attributes and classes a piece of XML or Java uses, checked against api/*.json.
import { compareVersions, findAttr, findClass, findStyle, loadApi, suggest } from './api-index.mjs';

const LIB_STYLE = /^(?:Base\.)?(?:Widget|Theme|ThemeOverlay|TextAppearance|ShapeAppearance|ShapeAppearanceOverlay|MaterialAlertDialog|SizeOverlay|Animation)\.(?:Material3|Material3Expressive|MaterialComponents|AppCompat|Design)(?:\.|$)/;
const lineAt = (text, i) => text.slice(0, i).split('\n').length;
const blank = (text, re) => text.replace(re, (m) => m.replace(/[^\n]/g, ' '));

/** @returns {{kind:'style'|'attr'|'class', name:string, line:number, owner?:string}[]} */
export function scanXml(xml) {
  const text = blank(xml, /<!--[\s\S]*?-->/g);
  const uses = [];
  const add = (kind, name, i, owner) => uses.push({ kind, name, line: lineAt(text, i), owner });
  for (const m of text.matchAll(/@style\/([\w.]+)/g)) add('style', m[1], m.index);
  for (const m of text.matchAll(/<style\b[^>]*?\sparent="(?:@style\/)?([\w.]+)"/g)) add('style', m[1], m.index);
  for (const m of text.matchAll(/["'>]\?(?:attr\/)?([A-Za-z]\w*)["'<]/g)) add('attr', m[1], m.index);
  for (const m of text.matchAll(/<item\s+name="([A-Za-z]\w*)"/g)) add('attr', m[1], m.index);
  for (const m of text.matchAll(/<([A-Za-z][\w.]*)((?:\s+[\w:.-]+\s*=\s*"[^"]*")*)\s*\/?>/g)) {
    if (m[1].includes('.')) add('class', m[1], m.index);
    for (const a of m[2].matchAll(/\sapp:(\w+)\s*=/g)) add('attr', a[1], m.index + 1 + m[1].length + a.index, m[1]);
    for (const a of m[2].matchAll(/\sapp:layout_behavior\s*=\s*"([\w.]+)"/g)) add('class', a[1], m.index + 1 + m[1].length + a.index);
  }
  return uses;
}

export function scanJava(java) {
  const text = blank(java, /\/\*[\s\S]*?\*\/|\/\/.*$/gm);
  const uses = [];
  for (const m of text.matchAll(/\b((?:com\.google\.android\.material|androidx)(?:\.[a-z]\w*)+(?:\.[A-Z]\w*)+)/g)) uses.push({ kind: 'class', name: m[1], line: lineAt(text, m.index) });
  for (const m of text.matchAll(/\bcom\.google\.android\.material\.R\.(style|attr)\.(\w+)/g)) uses.push({ kind: m[1], name: m[1] === 'style' ? m[2].replace(/_/g, '.') : m[2], line: lineAt(text, m.index) });
  return uses.filter((u) => !/\.R(\.|$)/.test(u.name));
}

/**
 * The attribute as the view knows it. app:subtitle is new on CollapsingToolbarLayout but old on every Toolbar,
 * so an attribute that the view inherits from an AndroidX class has no Material version.
 */
function attrOn(name, owner) {
  const hit = findAttr(name);
  if (hit?.library !== 'material' || !owner) return hit;
  const { material, androidx } = loadApi();
  for (let c = owner; c; c = (material.classes[c] ?? androidx.classes[c])?.ext) {
    if (material.classes[c]?.attrs?.includes(name)) return hit;
    if (androidx.classes[c]?.attrs?.includes(name)) return { ...hit, library: 'androidx' };
  }
  return hit;
}

let packages;
/** Packages whose public classes are all in the index. */
function indexedPackage(fq) {
  if (!packages) {
    const { material, androidx } = loadApi();
    packages = new Set([...Object.keys(material.classes), ...Object.keys(androidx.classes)].map((c) => c.replace(/\.[A-Z].*$/, '')));
  }
  return packages.has(fq.replace(/\.[A-Z].*$/, ''));
}

/**
 * @param {ReturnType<typeof scanXml>} uses
 * @param {{material?:string, styles?:Set<string>, attrs?:Set<string>}} project
 */
export function checkUses(uses, project = {}) {
  const out = [];
  const near = (n, k) => { const s = suggest(n, k, 2); return s.length ? `. Closest real name: ${s.join(', ')}` : ''; };
  for (const u of uses) {
    let hit = null;
    if (u.kind === 'style') {
      if (project.styles?.has(u.name)) continue;
      hit = findStyle(u.name);
      if (!hit) { if (LIB_STYLE.test(u.name)) out.push({ ...u, problem: 'missing', message: `@style/${u.name} does not exist in Material Components or AppCompat${near(u.name, 'style')}` }); continue; }
      if (!hit.public) out.push({ ...u, problem: 'private', message: `@style/${u.name} is private in Material Components and can change without notice; use the matching theme attribute` });
    } else if (u.kind === 'attr') {
      if (project.attrs?.has(u.name)) continue;
      hit = attrOn(u.name, u.owner);
      if (!hit) { if (u.owner && (findClass(u.owner) || !u.owner.includes('.'))) out.push({ ...u, problem: 'missing', uncertain: !u.owner.startsWith('com.google.android.material.'), message: `app:${u.name} is not an attribute of any indexed library or of this project${near(u.name, 'attr')}` }); continue; }
    } else {
      hit = findClass(u.name);
      if (!hit || (hit.name !== u.name)) { if (u.name.startsWith('com.google.android.material.') || indexedPackage(u.name)) out.push({ ...u, problem: 'missing', uncertain: !u.name.startsWith('com.google.android.material.'), message: `${u.name} does not exist${near(u.name.split('.').at(-1), 'class')}` }); continue; }
    }
    if (hit.library === 'material' && project.material && compareVersions(hit.since, project.material) > 0) out.push({ ...u, problem: 'version', since: hit.since, message: `${u.kind === 'style' ? `@style/${u.name}` : u.kind === 'attr' ? `app:${u.name}` : u.name} needs Material Components ${hit.since}; this project uses ${project.material}` });
  }
  return out;
}

/** Lowest Material version that provides everything used in the given code. */
export function requiredMaterial(xml = '', java = '') {
  const { material } = loadApi();
  let v = material.baseline;
  for (const u of [...scanXml(xml), ...scanJava(java)]) {
    const hit = u.kind === 'style' ? findStyle(u.name) : u.kind === 'attr' ? attrOn(u.name, u.owner) : findClass(u.name);
    if (hit?.library === 'material' && compareVersions(hit.since, v) > 0) v = hit.since;
  }
  return v;
}
