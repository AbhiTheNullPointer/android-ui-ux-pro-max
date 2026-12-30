// Builds the website into _site/: node scripts/build-site.mjs [--out dir] [--serve [port]]
// Numbers, tables and colors come from the skill itself, so the site cannot fall behind it.
import { cpSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync, existsSync } from 'node:fs';
import { createServer } from 'node:http';
import { dirname, extname, join, resolve, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { AGENTS, AGENT_IDS } from '../src/agents.mjs';
import { generateScheme } from '../skill/android-ui-ux-pro-max/scripts/lib/color.mjs';
import { loadApi } from '../skill/android-ui-ux-pro-max/scripts/lib/api-index.mjs';
import { loadDatasets } from '../skill/android-ui-ux-pro-max/scripts/lib/search-engine.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const SKILL = join(ROOT, 'skill', 'android-ui-ux-pro-max');
const STARTER = join(SKILL, 'templates', 'starter-app');
const pkg = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8'));
const REPO = /github\.com\/([^/]+\/[^/.]+)/.exec(pkg.repository.url)[1];
const URL_ROOT = pkg.homepage.replace(/\/?$/, '/');

const PAGES = {
  'index.html': { nav: 'Home', title: 'Android UI/UX Pro Max', description: 'A free skill that teaches AI coding agents Material Design 3 for Android in Java and XML, on phones and tablets.' },
  'guide.html': { nav: 'Guide', title: 'Install and use | Android UI/UX Pro Max', description: 'How to install the skill in Claude Code, Cursor, Copilot and other agents, start a new Android app and check an existing one.' },
  'browse.html': { nav: 'Library', title: 'Library | Android UI/UX Pro Max', description: 'Search Material 3 components, screens and layouts for Android Views, with XML and Java to copy.' },
  '404.html': { title: 'Page not found | Android UI/UX Pro Max', description: 'This page does not exist.' },
};

const COMMANDS = [
  ['init', 'Install the skill. Options: --ai, --global, --dry-run, --force, --dir.'],
  ['update', 'Refresh the installed copies.'],
  ['uninstall', 'Remove the installed copies.'],
  ['doctor', 'Check Node.js, the skill and the installations.'],
  ['list', 'Show the supported agents and their folders.'],
  ['create <dir> --package <id>', 'Create a complete Android Studio project.'],
  ['search <words>', 'Search the library. Options: --domain, --limit.'],
  ['api <name>', 'Look up a style, attribute, class or method and the version that added it.'],
  ['design-system <description>', 'Recommend or write a theme. Options: --seed, --style, --material, --write.'],
  ['analyze [path]', 'Describe a project without changing it.'],
  ['check [path]', 'Report UI problems.'],
];

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const first = (re, file) => re.exec(readFileSync(join(STARTER, file), 'utf8'))[1];

function values() {
  const data = loadDatasets();
  const { material } = loadApi();
  const size = (o) => Object.keys(o).length;
  const all = [...data.values()].flatMap((d) => d.entries);
  const [styles, attrs, classes] = [material.styles, material.attrs, material.classes].map(size);
  return {
    repo: REPO, base: URL_ROOT, version: pkg.version,
    components: data.get('components').entries.length, screens: data.get('screens').entries.length, antipatterns: data.get('anti-patterns').entries.length,
    entries: all.length, snippets: all.filter((e) => e.xml || e.java).length,
    styles, attrs, classes, names: (styles + attrs + classes).toLocaleString('en-US'), material: material.latest,
    seed: `#${first(/seed #([0-9A-F]{6})/i, 'app/src/main/res/values/colors.xml')}`,
    agp: first(/^agp = "([^"]+)"/m, 'gradle/libs.versions.toml'), compile_sdk: first(/compileSdk (\d+)/, 'app/build.gradle'), min_sdk: first(/minSdk (\d+)/, 'app/build.gradle'),
    agent_ids: AGENT_IDS.map((id) => `<code>${id}</code>`).join(', '),
    agent_options: AGENTS.map((a) => `<option value="${a.id}">${esc(a.label)}</option>`).join(''),
    agent_rows: AGENTS.map((a) => `<tr><td>${esc(a.label)}</td><td><code>${a.id}</code></td><td><code>${a.projectDir}/</code></td><td>${a.status === 'documented' ? 'Documented' : 'Convention'}</td></tr>`).join(''),
    command_rows: COMMANDS.map(([c, d]) => `<tr><td><code>${esc(c)}</code></td><td>${esc(d)}</td></tr>`).join(''),
  };
}

function head(file, v) {
  const p = PAGES[file];
  const url = URL_ROOT + (file === 'index.html' ? '' : file);
  return `<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(p.title)}</title>
<meta name="description" content="${esc(p.description)}">
${file === '404.html' ? '<meta name="robots" content="noindex">' : `<link rel="canonical" href="${url}">`}
<meta property="og:type" content="website">
<meta property="og:title" content="${esc(p.title)}">
<meta property="og:description" content="${esc(p.description)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${URL_ROOT}img/social.png">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="${generateScheme(v.seed).light.primaryFixedDim}">
<link rel="icon" href="img/logo.svg" type="image/svg+xml">
<link rel="preload" href="fonts/roboto-flex.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="theme.css">
<link rel="stylesheet" href="styles.css">`;
}

const header = (file) => `<a class="skip" href="${file === 'index.html' ? '' : file}#main">Skip to content</a>
<header><div class="wrap"><a class="brand" href="index.html" aria-label="Android UI/UX Pro Max, home"><img src="img/logo.svg" width="36" height="36" alt=""><span>Android UI/UX Pro Max</span></a>
<nav aria-label="Main">${Object.entries(PAGES).filter(([f, p]) => p.nav && f !== 'index.html').map(([f, p]) => `<a href="${f}"${f === file ? ' aria-current="page"' : ''}>${p.nav}</a>`).join('')}<a href="https://github.com/${REPO}">GitHub</a></nav></div></header>`;

const footer = (v) => `<footer><div class="wrap">
<div><p><strong>Android UI/UX Pro Max ${v.version}</strong></p><p>Free and open source under the MIT license.</p><p class="small">Material Design and Android are trademarks of Google LLC. This project is independent and not affiliated with or endorsed by Google.</p></div>
<ul><li><a href="guide.html">Install and use</a></li><li><a href="browse.html">Library</a></li><li><a href="guide.html#problems">Fix problems</a></li></ul>
<ul><li><a href="https://github.com/${REPO}">Source code</a></li><li><a href="https://github.com/${REPO}/issues">Issues</a></li><li><a href="https://github.com/${REPO}/blob/main/CHANGELOG.md">Changelog</a></li></ul>
</div></footer>`;

export function buildSite(out) {
  const v = values();
  rmSync(out, { recursive: true, force: true });
  mkdirSync(join(out, 'data'), { recursive: true });
  mkdirSync(join(out, 'engine'));
  cpSync(join(ROOT, 'website'), out, { recursive: true });

  for (const file of Object.keys(PAGES)) {
    const parts = { ...v, head: head(file, v), header: header(file), footer: footer(v) };
    const html = readFileSync(join(out, file), 'utf8').replace(/\{\{(\w+)\}\}/g, (_, k) => {
      if (parts[k] === undefined) throw new Error(`${file}: unknown value {{${k}}}`);
      return parts[k];
    });
    writeFileSync(join(out, file), html);
  }

  const { light, dark } = generateScheme(v.seed);
  writeFileSync(join(out, 'theme.css'), `:root{${Object.keys(light).map((r) => `--${r}:light-dark(${light[r]},${dark[r]})`).join(';')}}\n`);
  for (const f of ['color.mjs', 'hct.mjs']) cpSync(join(SKILL, 'scripts', 'lib', f), join(out, 'engine', f));

  const index = [];
  for (const [domain, d] of loadDatasets()) {
    writeFileSync(join(out, 'data', `${domain}.json`), JSON.stringify(d));
    for (const e of d.entries) index.push({ domain, id: e.id, name: e.name, summary: e.summary, keywords: (e.keywords ?? []).join(' ') });
  }
  const order = ['components', 'screens', 'complete-screens', 'adaptive-layouts'];
  const rank = (e) => (order.indexOf(e.domain) + 1 || order.length + 1);
  index.sort((a, b) => rank(a) - rank(b));
  writeFileSync(join(out, 'data', 'index.json'), JSON.stringify(index));

  writeFileSync(join(out, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${Object.keys(PAGES).filter((f) => f !== '404.html').map((f) => `<url><loc>${URL_ROOT}${f === 'index.html' ? '' : f}</loc></url>`).join('')}</urlset>\n`);
  return { out, files: readdirSync(out, { recursive: true }).length };
}

function serve(dir, port) {
  const types = { '.html': 'text/html', '.css': 'text/css', '.mjs': 'text/javascript', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2' };
  createServer((req, res) => {
    const path = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
    const file = resolve(dir, `.${path.endsWith('/') ? `${path}index.html` : path}`);
    if (!file.startsWith(dir + sep) || !existsSync(file) || !extname(file)) { res.writeHead(404, { 'content-type': 'text/html' }).end(readFileSync(join(dir, '404.html'))); return; }
    res.writeHead(200, { 'content-type': types[extname(file)] ?? 'text/plain' }).end(readFileSync(file));
  }).listen(port, '127.0.0.1', () => console.log(`http://localhost:${port}/`));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args = process.argv.slice(2);
  const option = (name, fallback) => { const i = args.indexOf(name); return i < 0 ? undefined : args[i + 1] && !args[i + 1].startsWith('--') ? args[i + 1] : fallback; };
  const out = resolve(option('--out') ?? join(ROOT, '_site'));
  // The folder is emptied first, so refuse one that holds something else.
  if (existsSync(out) && readdirSync(out).length && !existsSync(join(out, 'theme.css'))) { console.error(`${out} is not empty and is not an earlier build.`); process.exit(1); }
  const r = buildSite(out);
  console.log(`Built ${r.files} files in ${r.out}`);
  if (args.includes('--serve')) serve(out, Number(option('--serve', 4173)));
}
