// Maintainer tool: builds skill/.../api/*.json from real library archives, so that every style,
// attribute, class and method the skill recommends can be checked against the shipped library.
//
//   node scripts/build-api-index.mjs <dir>
//
// <dir> holds exploded AARs named <artifact>-<version>/ (AndroidManifest.xml, classes.jar, R.txt,
// res/, public.txt) downloaded from Google Maven. Needs `javap` (any JDK) on PATH or JAVAP set.
import { execFile } from 'node:child_process';
import { mkdirSync, readFileSync, readdirSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

const exec = promisify(execFile);
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(ROOT, 'skill', 'android-ui-ux-pro-max', 'api');
const dir = resolve(process.argv[2] ?? '.');
const JAVAP = process.env.JAVAP ?? 'javap';

const cmp = (a, b) => { const x = a.split('.').map(Number), y = b.split('.').map(Number); for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] - y[i]; return 0; };
const libs = readdirSync(dir).filter((d) => existsSync(join(dir, d, 'classes.jar'))).map((d) => {
  const m = /^(.*)-(\d+\.\d+\.\d+)$/.exec(d);
  return { name: m[1], version: m[2], path: join(dir, d) };
});
const material = libs.filter((l) => l.name === 'material').sort((a, b) => cmp(a.version, b.version));
const androidx = libs.filter((l) => l.name !== 'material');
/** Libraries without resources have no res directory. */
const list = (d) => (existsSync(d) ? readdirSync(d) : []);
const read = (p) => (existsSync(p) ? readFileSync(p, 'utf8') : '');

/** Names inside a zip, read from its central directory (enough for classes.jar). */
function jarEntries(jar) {
  const b = readFileSync(jar);
  let p = b.lastIndexOf(Buffer.from([0x50, 0x4b, 5, 6]));
  let n = b.readUInt16LE(p + 10); p = b.readUInt32LE(p + 16);
  const names = [];
  while (n-- > 0) { const l = b.readUInt16LE(p + 28); names.push(b.toString('utf8', p + 46, p + 46 + l)); p += 46 + l + b.readUInt16LE(p + 30) + b.readUInt16LE(p + 32); }
  return names;
}

const short = (t) => t.replace(/<.*>/g, '').replace(/\b(?:[a-z_][\w]*\.)+(?=[A-Z])/g, '').replace(/\$/g, '.');

/** Public classes with superclass and declared public/protected-free members. */
async function classes(lib) {
  const names = jarEntries(join(lib.path, 'classes.jar')).filter((n) => n.endsWith('.class') && !/\$\d|\/internal\/|package-info|module-info/.test(n)).map((n) => n.slice(0, -6).replace(/\//g, '.'));
  const chunks = []; for (let i = 0; i < names.length; i += 120) chunks.push(names.slice(i, i + 120));
  const outs = await Promise.all(chunks.map((c) => exec(JAVAP, ['-public', '-cp', join(lib.path, 'classes.jar'), ...c], { maxBuffer: 1 << 28 })));
  const res = new Map(); let cur = null;
  for (const line of outs.map((o) => o.stdout).join('\n').split(/\r?\n/)) {
    const h = /^(public )?(?:(?:abstract|final|static|sealed|non-sealed|strictfp) )*(class|interface|enum) ([\w.$]+)(?:<.*?>)?(?: extends ([\w.$]+))?/.exec(line);
    if (h) { cur = h[1] ? { ext: h[2] === 'class' ? h[4] : undefined, m: new Set(), view: false } : null; if (cur) res.set(h[3], cur); continue; }
    const m = cur && /^ {2}public (.*?)([\w.$]+)\((.*?)\)/.exec(line);
    if (!m) continue;
    const isCtor = !m[1].replace(/\b(final|static|abstract|synchronized|native)\b/g, '').replace(/<.*?>/g, '').trim();
    const params = m[3].replace(/<[^()]*?>/g, '').split(',').map((s) => short(s.trim())).filter(Boolean).join(', ');
    if (isCtor) { if (params === 'Context, AttributeSet') cur.view = true; continue; }
    if (/^(access\$|on(Measure|Layout|Draw|SizeChanged|TouchEvent|AttachedToWindow|DetachedFromWindow|SaveInstanceState|RestoreInstanceState|InitializeAccessibility\w+)$|lambda)/.test(m[2])) continue;
    cur.m.add(`${/\bstatic\b/.test(m[1]) ? 'static ' : ''}${m[2]}(${params})`);
  }
  return res;
}

function styles(lib) {
  const pub = new Set(read(join(lib.path, 'public.txt')).split(/\r?\n/).filter((l) => l.startsWith('style ')).map((l) => l.slice(6)));
  const all = new Set();
  for (const v of list(join(lib.path, 'res')).filter((d) => d.startsWith('values'))) for (const f of readdirSync(join(lib.path, 'res', v))) {
    for (const m of read(join(lib.path, 'res', v, f)).matchAll(/<style name="([^"]+)"/g)) all.add(m[1]);
  }
  return new Map([...all].filter((s) => !/^(Base|Platform|Animation|RtlOverlay|RtlUnderlay|AlertDialog)\b/.test(s)).map((s) => [s, pub.size === 0 || pub.has(s.replace(/\./g, '_'))]));
}

function attrs(lib) {
  const out = new Map();
  const dir = join(lib.path, 'res', 'values');
  const text = existsSync(dir) ? readdirSync(dir).map((f) => read(join(dir, f))).join('\n') : '';
  for (const m of text.matchAll(/<attr\b([^>]*?)(\/>|>([\s\S]*?)<\/attr>)/g)) {
    const name = /name="([^"]+)"/.exec(m[1])?.[1];
    if (!name || name.startsWith('android:')) continue;
    const vals = [...(m[3] ?? '').matchAll(/<(?:enum|flag) name="([^"]+)"/g)].map((x) => x[1]).join('|');
    const fmt = [/format="([^"]+)"/.exec(m[1])?.[1], vals].filter(Boolean).join('|');
    if (fmt || !out.has(name)) out.set(name, fmt || out.get(name) || '');
  }
  return out;
}

function styleables(lib) {
  const out = {};
  for (const m of read(join(lib.path, 'R.txt')).matchAll(/^int styleable (\w+) \d+$/gm)) {
    const i = m[1].indexOf('_android_');
    const name = i > 0 ? m[1].slice(0, i) : null;
    out[m[1]] = name;
  }
  const groups = [...read(join(lib.path, 'R.txt')).matchAll(/^int\[\] styleable (\w+) /gm)].map((m) => m[1]).sort((a, b) => b.length - a.length);
  const res = {};
  for (const key of Object.keys(out)) {
    const g = groups.find((x) => key.startsWith(`${x}_`));
    if (g) (res[g] ??= []).push(key.slice(g.length + 1).replace(/^android_/, 'android:'));
  }
  return res;
}

// ---- Material, across versions -------------------------------------------------------------
const latest = material.at(-1);
const perVersion = await Promise.all(material.map(async (l) => ({ v: l.version, styles: styles(l), attrs: attrs(l), classes: await classes(l) })));
const since = (pick, key) => perVersion.find((p) => pick(p).has(key)).v;
const base = material[0].version;
const L = perVersion.at(-1);

const styleIdx = {};
for (const [s, isPublic] of [...L.styles].sort()) styleIdx[s] = since((p) => p.styles, s) + (isPublic ? '' : '*');
const attrIdx = {};
for (const [a, fmt] of [...L.attrs].sort()) attrIdx[a] = [since((p) => p.attrs, a), fmt];
const removed = {};
for (const p of perVersion) for (const s of p.styles.keys()) if (!L.styles.has(s) && /Material3/.test(s)) removed[s] = p.v;

const sty = styleables(latest);
const isPrivate = (n) => /\.internal\.|\.utilities\.|^com\.google.*(Delegate|Drawable(Compat)?)$/.test(n) && !/MaterialShapeDrawable|BadgeDrawable/.test(n);
const classIdx = {};
for (const [name, c] of [...L.classes].sort((a, b) => (a[0] < b[0] ? -1 : 1))) {
  if (isPrivate(name)) continue;
  const s = since((p) => p.classes, name);
  const e = { since: s };
  if (c.view) e.view = true;
  if (c.ext && c.ext !== 'java.lang.Object') e.ext = c.ext.replace(/\$/g, '.');
  const own = sty[name.split('.').at(-1)];
  if (own) e.attrs = own.sort();
  const methods = [...c.m].sort().map((m) => {
    const ms = perVersion.find((p) => p.classes.get(name)?.m.has(m)).v;
    return cmp(ms, s) > 0 ? `${m} @${ms}` : m;
  });
  if (methods.length) e.methods = methods;
  classIdx[name.replace(/\$/g, '.')] = e;
}
mkdirSync(OUT, { recursive: true });
const dump = (o) => `{\n${Object.entries(o).map(([k, v]) => (v && typeof v === 'object' && !Array.isArray(v) ? `${JSON.stringify(k)}: {\n${Object.entries(v).map(([a, b]) => `${JSON.stringify(a)}:${JSON.stringify(b)}`).join(',\n')}\n}` : `${JSON.stringify(k)}: ${JSON.stringify(v)}`)).join(',\n')}\n}\n`;
writeFileSync(join(OUT, 'material.json'), dump({
  library: 'com.google.android.material:material', baseline: base, latest: latest.version, versions: material.map((m) => m.version),
  note: 'Generated by scripts/build-api-index.mjs from the published AARs. Style value = first indexed version containing it; a trailing * means the resource is not in public.txt (private).',
  styles: styleIdx, removedStyles: removed, attrs: attrIdx, classes: classIdx,
}));

// ---- AndroidX: existence only --------------------------------------------------------------
const ax = { libraries: {}, attrs: {}, styles: [], classes: {} };
const parts = await Promise.all(androidx.map(async (l) => ({ l, a: attrs(l), s: styles(l), c: await classes(l), sty: styleables(l) })));
for (const { l, a, s, c, sty: st } of parts.sort((x, y) => (x.l.name < y.l.name ? -1 : 1))) {
  ax.libraries[l.name] = l.version;
  for (const [k, f] of a) if (!attrIdx[k]) ax.attrs[k] = f;
  if (['appcompat', 'preference'].includes(l.name)) ax.styles.push(...[...s.keys()].filter((x) => /^(Theme|Widget|TextAppearance|ThemeOverlay|Preference)\b/.test(x)));
  for (const [n, k] of c) {
    if (isPrivate(n)) continue;
    const own = st[n.split('.').at(-1)];
    const e = { lib: l.name };
    if (k.view) { e.view = true; if (k.ext) e.ext = k.ext.replace(/\$/g, '.'); if (own) e.attrs = own.filter((x) => !x.startsWith('android:')); }
    ax.classes[n.replace(/\$/g, '.')] = e;
  }
}
writeFileSync(join(OUT, 'androidx.json'), dump(ax));
console.log(`material ${latest.version}: ${Object.keys(styleIdx).length} styles, ${Object.keys(attrIdx).length} attrs, ${Object.keys(classIdx).length} classes; androidx: ${Object.keys(ax.attrs).length} attrs, ${Object.keys(ax.classes).length} classes`);
