// Library page: searches data/index.json and loads one topic file when an entry is opened.
const REPO = 'https://github.com/AbhiTheNullPointer/android-ui-ux-pro-max';
const $ = (id) => document.getElementById(id);
const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };

const LABELS = {
  useWhen: 'Use it when', hierarchy: 'Structure', variants: 'Variants', theme: 'Theme', states: 'States', a11y: 'Accessibility', mistakes: 'Common mistakes',
  rules: 'Rules', roles: 'Roles', breakpoints: 'Breakpoints', qualifiers: 'Resource folders', fix: 'Fix', layout: 'Layout', components: 'Components',
  files: 'Files in the starter app', howToUse: 'How to use it', bestFor: 'Best for', avoid: 'Avoid', typography: 'Typography', shape: 'Shape', elevation: 'Elevation',
  themeParent: 'Theme parent', style: 'Style', palette: 'Palette', navigation: 'Navigation', screens: 'Screens', antiPatterns: 'Avoid', accessibility: 'Accessibility',
  implementation: 'Implementation', scale: 'Scale', usage: 'Usage', license: 'License', weightsAvailable: 'Weights', seed: 'Seed color', category: 'Category',
};
const CODE = { xml: 'XML', java: 'Java', gradle: 'Gradle' };
const HIDDEN = new Set(['id', 'name', 'summary', 'keywords', 'status', 'minMaterial', 'dos', 'donts', 'bundleNeeded', ...Object.keys(CODE)]);
const topics = new Map();
let index = [];

const escape = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
function highlight(code, lang) {
  const re = lang === 'xml'
    ? /(<!--[\s\S]*?-->)|("[^"]*")|(<\/?[\w.:-]+|\/?>)/g
    : /(\/\*[\s\S]*?\*\/|\/\/[^\n]*)|("(?:[^"\\\n]|\\.)*")|\b(public|private|protected|static|final|class|interface|enum|extends|implements|new|return|if|else|for|while|switch|case|break|default|try|catch|void|int|float|long|boolean|null|true|false|this|super|import|package|implementation|instanceof)\b/g;
  let out = '', last = 0;
  for (const m of code.matchAll(re)) {
    out += escape(code.slice(last, m.index)) + `<span class="c-${m[1] ? 'com' : m[2] ? 'str' : 'tag'}">${escape(m[0])}</span>`;
    last = m.index + m[0].length;
  }
  return out + escape(code.slice(last));
}

function codeBlock(entry) {
  const langs = Object.keys(CODE).filter((k) => entry[k]?.length);
  if (!langs.length) return [];
  const code = el('code', { id: 'code' });
  const show = (lang) => {
    code.innerHTML = highlight([entry[lang]].flat().join('\n'), lang);
    for (const t of tabs) t.setAttribute('aria-pressed', String(t.value === lang));
  };
  const tabs = langs.map((k) => el('button', { type: 'button', className: 'tab', value: k, textContent: CODE[k], onclick: () => show(k) }));
  const button = el('button', { type: 'button', className: 'btn copy', textContent: 'Copy' });
  button.dataset.copy = '#code';
  show(langs[0]);
  return [el('div', { className: 'code' }, el('div', { className: 'bar' }, el('div', {}, ...tabs), button), el('pre', { tabIndex: 0 }, code))];
}

function value(key, v) {
  if (key === 'seed') { const s = el('span', { className: 'sw' }); s.style.background = v; return el('p', {}, s, v); }
  if (key === 'weightsAvailable') return el('p', {}, v.join(', '));
  if (!Array.isArray(v)) return el('p', {}, String(v));
  return el('ul', {}, ...v.map((x) => el('li', {}, key === 'files'
    ? el('a', { href: `${REPO}/blob/main/skill/android-ui-ux-pro-max/${x}`, textContent: x.split('/').slice(-2).join('/') })
    : String(x))));
}

async function open() {
  const [domain, id] = decodeURIComponent(location.hash.slice(1)).split('/');
  if (!index.some((e) => e.domain === domain && e.id === id)) return;
  if (!topics.has(domain)) topics.set(domain, (await (await fetch(`data/${domain}.json`)).json()).entries);
  const e = topics.get(domain).find((x) => x.id === id);
  const meta = [topicName(domain), e.minMaterial && `Material ${e.minMaterial} or newer`, e.status && e.status !== 'stable' && e.status].filter(Boolean);
  const rules = e.dos?.length ? [el('div', { className: 'pair' },
    el('div', {}, el('h3', { textContent: 'Do' }), value('dos', e.dos)), el('div', {}, el('h3', { textContent: "Don't" }), value('donts', e.donts ?? [])))] : [];
  $('entry').replaceChildren(
    el('h2', { textContent: e.name }), el('ul', { className: 'meta' }, ...meta.map((m) => el('li', { textContent: m }))), el('p', { textContent: e.summary }),
    ...codeBlock(e), ...rules,
    ...Object.entries(e).filter(([k, v]) => !HIDDEN.has(k) && v?.length !== 0).flatMap(([k, v]) => [el('h3', { textContent: LABELS[k] ?? k }), value(k, v)]));
  document.title = `${e.name} | Android UI/UX Pro Max`;
  mark();
}

function mark() {
  for (const a of $('results').querySelectorAll('a')) a.hash === location.hash ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current');
}
const topicName = (d) => { const t = d.replace(/-/g, ' '); return t[0].toUpperCase() + t.slice(1); };

function list() {
  const words = $('q').value.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean).map((w) => (w.length > 4 ? w.replace(/s$/, '') : w));
  const score = (e) => words.reduce((sum, w) => {
    const s = (e.name.toLowerCase().includes(w) ? 6 : 0) + (e.id.includes(w) ? 3 : 0) + (e.keywords.toLowerCase().includes(w) ? 3 : 0) + (e.summary.toLowerCase().includes(w) ? 1 : 0);
    return s && sum >= 0 ? sum + s : -1;
  }, 0);
  const found = index.filter((e) => !$('domain').value || e.domain === $('domain').value).map((e) => [score(e), e]).filter(([s]) => s >= 0);
  if (words.length) found.sort((a, b) => b[0] - a[0]);
  $('count').textContent = found.length ? `${found.length} ${found.length === 1 ? 'entry' : 'entries'}` : 'Nothing found. Try a shorter word or all topics.';
  $('results').replaceChildren(...found.map(([, e]) => el('li', {}, el('a', { href: `#${e.domain}/${e.id}` }, e.name, el('small', { textContent: topicName(e.domain) })))));
  mark();
}

try {
  index = await (await fetch('data/index.json')).json();
  $('domain').append(...[...new Set(index.map((e) => e.domain))].map((d) => el('option', { value: d, textContent: topicName(d) })));
  $('q').value = new URLSearchParams(location.search).get('q') ?? '';
  $('q').addEventListener('input', list);
  $('domain').addEventListener('change', list);
  addEventListener('hashchange', async () => { await open(); $('entry').scrollIntoView(); });
  if (!location.hash) history.replaceState(null, '', '#components/chips');
  list();
  await open();
} catch {
  $('count').textContent = 'The entries could not be loaded. Check your connection and reload the page.';
}
