// Maintainer tool: compiles every XML and Java snippet in data/*.json against the real libraries.
//
//   ANDROID_HOME=... JAVA_HOME=... node scripts/verify-snippets.mjs <work dir> [--gradle <path>] [--only <text>]
//
// It copies templates/starter-app into <work dir>, adds each snippet as resources and classes, and
// runs AAPT2 and javac through Gradle. App-specific names a snippet refers to (strings, icons,
// openDetails(), ...) are stubbed; styles, attributes, dimensions, classes and methods are not.
import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { importsFor } from '../skill/android-ui-ux-pro-max/scripts/lib/api-index.mjs';
import { loadDatasets } from '../skill/android-ui-ux-pro-max/scripts/lib/search-engine.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const STARTER = join(ROOT, 'skill', 'android-ui-ux-pro-max', 'templates', 'starter-app');
const args = process.argv.slice(2);
const flag = (n) => { const i = args.indexOf(n); return i < 0 ? undefined : args.splice(i, 2)[1]; };
const gradle = flag('--gradle') ?? 'gradle';
const only = flag('--only');
if (!args[0]) { console.error('Usage: node scripts/verify-snippets.mjs <work dir> [--gradle <path>] [--only <text>]'); process.exit(2); }
const work = resolve(args[0]);
const app = join(work, 'app');
const src = join(app, 'src', 'main');

const EXTRA_DEPS = ['androidx.preference:preference:1.2.1', 'androidx.viewpager2:viewpager2:1.1.0', 'androidx.window:window:1.5.1', 'androidx.window:window-java:1.5.1', 'androidx.drawerlayout:drawerlayout:1.2.0', 'androidx.transition:transition:1.5.1', 'androidx.dynamicanimation:dynamicanimation:1.1.0'];
/** Framework packages every generated class imports; library imports come from the API index. */
const FRAMEWORK = ['android.app', 'android.content', 'android.content.res', 'android.os', 'android.view', 'android.view.inputmethod', 'android.widget', 'android.graphics', 'android.graphics.drawable', 'android.util', 'android.text', 'android.text.format', 'android.animation', 'android.net', 'java.util', 'java.util.concurrent'];
const NS = { android: 'http://schemas.android.com/apk/res/android', app: 'http://schemas.android.com/apk/res-auto', tools: 'http://schemas.android.com/tools' };

const problems = [];
const camel = (s) => s.split('_').filter(Boolean).map((p) => p[0].toUpperCase() + p.slice(1)).join('');
const walk = (d) => (existsSync(d) ? readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(d, e.name)) : [join(d, e.name)])) : []);
const put = (p, s) => { mkdirSync(dirname(p), { recursive: true }); writeFileSync(p, s); };

// ---- project -------------------------------------------------------------------------------
rmSync(src, { recursive: true, force: true });
cpSync(STARTER, work, { recursive: true });
let gradleFile = readFileSync(join(app, 'build.gradle'), 'utf8');
gradleFile = gradleFile.replace(/dependencies \{/, `dependencies {\n${EXTRA_DEPS.map((d) => `    implementation '${d}'`).join('\n')}`)
  + "\ntasks.withType(JavaCompile).configureEach { options.compilerArgs += ['-Xmaxerrs', '1000', '-Xmaxwarns', '1000', '-XDshould-stop.ifError=FLOW', '-Xlint:deprecation'] }\n";
put(join(app, 'build.gradle'), gradleFile);

const declared = new Set();
for (const f of walk(join(src, 'res'))) {
  const dir = relative(join(src, 'res'), f).split(/[\\/]/)[0].split('-')[0];
  if (dir !== 'values') declared.add(`${dir}/${f.split(/[\\/]/).at(-1).split('.')[0]}`);
  for (const m of readFileSync(f, 'utf8').matchAll(/<(string-array|string|dimen|color|style|plurals|attr|integer|bool)\b[^>]*? name="([^"]+)"/g)) declared.add(`${m[1] === 'string-array' ? 'array' : m[1]}/${m[2]}`);
  for (const m of readFileSync(f, 'utf8').matchAll(/@\+id\/(\w+)/g)) declared.add(`id/${m[1]}`);
}

// ---- snippets ------------------------------------------------------------------------------
const stubs = new Set();
const owner = new Map(); // generated file name -> dataset entry
let count = 0;

function kindOf(xml) {
  const root = /<([A-Za-z][\w.:-]*)/.exec(xml.replace(/<!--[\s\S]*?-->/g, '').replace(/<\?.*?\?>/, ''))?.[1];
  if (!root) return null;
  if (root === 'resources' || ['style', 'dimen', 'color', 'string', 'attr', 'declare-styleable'].includes(root)) return 'values';
  if (root === 'menu' || root === 'PreferenceScreen') return root === 'menu' ? 'menu' : 'xml';
  if (root === 'font-family') return 'font';
  if (['selector', 'shape', 'ripple', 'vector', 'layer-list', 'animated-vector', 'animated-selector', 'inset'].includes(root)) return 'drawable';
  if (['set', 'objectAnimator', 'animator'].includes(root)) return 'animator';
  if (root === 'navigation') return 'navigation';
  return 'layout';
}

function addNamespaces(xml) {
  const need = Object.entries(NS).filter(([k]) => new RegExp(`\\s${k}:`).test(xml) && !xml.includes(`xmlns:${k}=`)).map(([k, v]) => ` xmlns:${k}="${v}"`).join('');
  return xml.replace(/<([A-Za-z][\w.:-]*)/, `<$1${need}`);
}

function rootCount(xml) {
  let depth = 0, roots = 0;
  for (const m of xml.replace(/<!--[\s\S]*?-->/g, '').matchAll(/<(\/?)([A-Za-z][\w.:-]*)(?:[^<>"]|"[^"]*")*?(\/?)>/g)) {
    if (m[1]) depth--;
    else { if (depth === 0) roots++; if (!m[3]) depth++; }
  }
  return roots;
}

for (const [domain, ds] of loadDatasets()) {
  for (const e of ds.entries) {
    const id = `${domain}/${e.id}`;
    if (only && !id.includes(only)) continue;
    const tag = `${domain}_${e.id}`.replace(/[^a-z0-9]+/g, '_');
    let xml = (e.xml ?? []).join('\n').replace(/^<\?xml.*?\?>\s*/gm, '');
    let java = (e.java ?? []).join('\n');
    if (!xml.trim() && !java.trim()) continue;
    count++;
    if (/(\s|<)\.\.\.[\s>/]/.test(`${xml}\n${java}`)) problems.push(`${id}: snippet contains a "..." placeholder`);

    // "<!-- res/layout/name.xml ... -->" starts a file; text before the first marker is one unnamed file.
    const parts = [];
    let cur = { path: null, text: '' };
    for (const line of xml.split('\n')) {
      const m = /^<!-- res\/([\w-]+)\/(\w+)\.xml\b.*-->$/.exec(line.trim());
      if (m) { if (cur.text.trim()) parts.push(cur); cur = { path: [m[1], m[2]], text: '' }; } else cur.text += `${line}\n`;
    }
    if (cur.text.trim()) parts.push(cur);

    const renames = [];
    for (const p of parts) {
      p.kind = p.path ? p.path[0].split('-')[0] : kindOf(p.text);
      if (!p.kind) continue;
      if (p.kind === 'values') {
        for (const m of p.text.matchAll(/<(string-array|string|dimen|color|style|plurals|attr|integer|bool)\b[^>]*? name="([^":]+)"/g)) {
          const to = m[1] === 'style' ? `${m[2]}.X_${tag}` : `${m[2]}_x_${tag}`;
          if (!renames.some((r) => r[0] === m[1] && r[1] === m[2])) renames.push([m[1], m[2], to]);
        }
      } else if (p.path) renames.push([p.kind, p.path[1], `${tag}__${p.path[1]}`]);
    }
    const esc = (s) => s.replace(/[.]/g, '\\.');
    const rename = (t) => {
      for (const [type, from, to] of renames) {
        const r = type === 'string-array' ? 'array' : type;
        t = t.replace(new RegExp(`(@(?:\\+)?${r}/)${esc(from)}(?![\\w.])`, 'g'), `$1${to}`)
          .replace(new RegExp(`(\\bR\\.${r}\\.)${from.replace(/\./g, '_')}\\b`, 'g'), `$1${to.replace(/\./g, '_')}`);
        if (type === 'layout') t = t.replace(new RegExp(`\\b${camel(from)}Binding\\b`, 'g'), `${camel(to)}Binding`);
        if (type === 'style') t = t.replace(new RegExp(`( parent=")${esc(from)}"`, 'g'), `$1${to}"`);
        if (type !== 'layout' && !['menu', 'drawable', 'xml', 'font', 'animator', 'navigation'].includes(type)) t = t.replace(new RegExp(`(<${type}\\b[^>]*? name=")${esc(from)}"`, 'g'), `$1${to}"`);
      }
      return t;
    };

    for (const [i, p] of parts.entries()) {
      if (!p.kind) continue;
      let text = rename(p.text);
      const file = p.path && p.kind !== 'values' ? `${tag}__${p.path[1]}` : `${tag}__${i}`;
      const dir = p.path ? p.path[0] : p.kind;
      if (p.kind === 'values' && !/<resources/.test(text)) text = `<resources>\n${text}</resources>`;
      if (p.kind === 'layout' && rootCount(text) > 1) text = `<LinearLayout android:orientation="vertical" android:layout_width="match_parent" android:layout_height="match_parent">\n${text}</LinearLayout>`;
      text = `<?xml version="1.0" encoding="utf-8"?>\n${addNamespaces(text)}`;
      put(join(src, 'res', dir, `${file}.xml`), text);
      owner.set(file, id);
      declared.add(`${p.kind}/${file}`);
      for (const m of text.matchAll(/@\+id\/(\w+)/g)) declared.add(`id/${m[1]}`);
      for (const m of text.matchAll(/"@(\w+)\/([\w.]+)"|>@(\w+)\/([\w.]+)</g)) stubs.add(`${m[1] ?? m[3]}/${m[2] ?? m[4]}|${id}`);
    }
    for (const [type, , to] of renames) declared.add(`${type === 'string-array' ? 'array' : type}/${to}`);

    if (java.trim()) {
      java = rename(java);
      for (const m of java.matchAll(/(?<![\w.])R\.(\w+)\.(\w+)/g)) stubs.add(`${m[1]}/${m[2]}|${id}`);
      const cls = `Snippet_${tag}`;
      owner.set(cls, id);
      const own = [...java.matchAll(/^import .*;$/gm)].map((m) => m[0]);
      const blocks = java.replace(/^import .*;$/gm, '').split('\n');
      const out = { cls: [], member: [], body: [] };
      let where = null, start = '', pending = [];
      for (const line of blocks) {
        if (where) { out[where].push(line); if (/^\}|^ {8}\}\);$/.test(line) && (/^\}/.test(line) || out[where].at(-1).trim() === '});' && !/\{\s*$/.test(start))) where = null; continue; }
        if (/^@\w+(\(.*\))?$/.test(line)) { pending.push(line); continue; }
        const isClass = /^(?:(?:public|final|abstract|static) )*(?:class|interface|enum) /.test(line);
        const isMember = !isClass && (/^(?:@\w+ )*(?:(?:public|private|protected|static|final) )+.*[({;]/.test(line) || /^(?:@\w+ )*(?:void|boolean|int|float|String) \w+\([^)]*\) \{/.test(line));
        const k = isClass ? 'cls' : isMember ? 'member' : 'body';
        out[k].push(...pending, isClass ? line.replace(/^public /, '').replace(/^(?!static)/, 'static ').replace('static static', 'static') : line); pending = [];
        if (k !== 'body' && !/[;}]\s*$/.test(line)) { where = k; start = line; } // continues on the next lines
      }
      const lib = importsFor(java).filter((l) => !own.includes(l));
      put(join(src, 'java', 'com', 'example', 'app', 'snippets', `${cls}.java`), [
        'package com.example.app.snippets;', '', ...FRAMEWORK.map((p) => `import ${p}.*;`), ...own, ...lib,
        'import com.example.app.R;', 'import com.example.app.data.Course;', 'import com.example.app.databinding.*;', '',
        `@SuppressWarnings("unused") class ${cls} extends SnippetBase {`, ...out.cls, ...out.member, '    void snippet() throws Exception {', ...out.body, '    }', '}', ''].join('\n'));
    }
  }
}
put(join(src, 'java', 'com', 'example', 'app', 'snippets', 'SnippetBase.java'), `package com.example.app.snippets;
/** What a snippet may assume: it runs in an Activity that has these app objects. */
abstract class SnippetBase extends androidx.appcompat.app.AppCompatActivity {
    protected android.content.SharedPreferences prefs;
    protected com.example.app.data.Course item;
    protected java.util.List<com.example.app.data.Course> items;
}
`);

// ---- stubs for app-specific resources ------------------------------------------------------
const values = [];
const APP_ONLY = new Set(['string', 'drawable', 'menu', 'layout', 'id', 'array', 'plurals', 'font', 'raw', 'mipmap']);
for (const s of [...stubs].sort()) {
  const [ref, id] = s.split('|');
  const [type, name] = ref.split(/\/(.*)/);
  if (declared.has(ref) || type === 'style' || type === 'android') continue;
  if (type === 'string' && /^(appbar_scrolling_view_behavior|bottom_sheet_behavior|side_sheet_behavior|hide_bottom_view_on_scroll_behavior|searchbar_scrolling_view_behavior|material_|mtrl_)/.test(name)) continue;
  if (!APP_ONLY.has(type)) { problems.push(`${id}: @${ref} is not defined by the snippet or the design-system output`); continue; }
  declared.add(ref);
  if (type === 'string') values.push(`<string name="${name}">x</string>`);
  else if (type === 'id') values.push(`<item type="id" name="${name}"/>`);
  else if (type === 'array') values.push(`<string-array name="${name}"><item>x</item></string-array>`);
  else if (type === 'plurals') values.push(`<plurals name="${name}"><item quantity="other">%d</item></plurals>`);
  else if (type === 'drawable') put(join(src, 'res', 'drawable', `${name}.xml`), `<shape xmlns:android="${NS.android}"/>`);
  else if (type === 'menu') put(join(src, 'res', 'menu', `${name}.xml`), `<menu xmlns:android="${NS.android}"/>`);
  else if (type === 'layout') put(join(src, 'res', 'layout', `${name}.xml`), `<FrameLayout xmlns:android="${NS.android}" android:layout_width="match_parent" android:layout_height="match_parent"/>`);
  else if (type === 'font') put(join(src, 'res', 'font', `${name}.xml`), `<font-family xmlns:app="${NS.app}" app:fontProviderAuthority="com.google.android.gms.fonts" app:fontProviderPackage="com.google.android.gms" app:fontProviderQuery="Roboto" app:fontProviderCerts="@array/x_certs"/>`);
}
values.push('<string-array name="x_certs"><item>x</item></string-array>');
put(join(src, 'res', 'values', 'x_stubs.xml'), `<resources>\n${values.join('\n')}\n</resources>`);

// ---- build ---------------------------------------------------------------------------------
const run = (task) => {
  const r = spawnSync(gradle, ['-p', work, task, '--console=plain', '-q', '--continue'], { encoding: 'utf8', shell: process.platform === 'win32', maxBuffer: 1 << 28 });
  return { ok: r.status === 0, out: `${r.stdout}\n${r.stderr}` };
};
const entryOf = (text) => [...owner].find(([f]) => new RegExp(`\\b${f}(\\.xml|\\.java|\\b)`).test(text))?.[1];
let r = run(':app:processDebugResources');
if (!r.ok) {
  for (const l of r.out.split('\n')) if (/error:|ParseError|Message:|Failed to compile|must agree|is invalid|Missing ID|Duplicate/i.test(l)) problems.push(`[xml] ${entryOf(l) ?? ''} ${l.trim().replace(/^.*?(\w+\.xml)/, '$1').slice(0, 300)}`);
  if (!problems.length) problems.push(r.out.slice(0, 3000));
} else {
  r = run(':app:compileDebugJavaWithJavac');
  const undeclared = new Set();
  const lines = r.out.split(/\r?\n/);
  for (let i = 0; i < lines.length; i++) {
    const m = /(\w+)\.java:(\d+): (error|warning): (.*)/.exec(lines[i]);
    if (!m) continue;
    const id = owner.get(m[1]);
    const block = []; for (let j = i + 1; j < lines.length && !/\.java:\d+: (error|warning):/.test(lines[j]) && j < i + 9; j++) block.push(lines[j]);
    const symbol = /symbol:\s+(\w+) (.*)/.exec(block.join('\n'));
    const inOwnClass = /location: class Snippet_/.test(block.join('\n'));
    // Calls to the reader's own methods are fine; undeclared variables and classes are not.
    if (m[3] === 'error' && symbol?.[1] === 'method' && inOwnClass) { undeclared.add(symbol[2]); continue; }
    if (m[3] === 'warning' && !/deprecat|removal/.test(m[4])) continue;
    problems.push(`[java ${m[3]}] ${id ?? m[1]}: ${m[4]}${symbol ? ` ${symbol[0].replace(/\s+/g, ' ')}` : ''} | ${(block[0] ?? '').trim().slice(0, 150)}`);
  }
  if (!r.ok && !lines.some((l) => /\.java:\d+: error/.test(l))) problems.push(r.out.slice(0, 3000));
}
if (problems.length) { console.log(`${problems.length} problem(s) in ${count} snippets:\n- ${[...new Set(problems)].join('\n- ')}`); process.exit(1); }
console.log(`All ${count} snippets compile against the real libraries.`);
