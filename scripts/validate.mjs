// Validates JSON datasets, skill metadata, YAML files and internal Markdown links.
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import YAML from 'yaml';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const errors = [];
const fail = (m) => errors.push(m);
const SKIP_DIR = (name) => name === 'node_modules' || name === '_site' || name === '.git' || (name.startsWith('.') && name !== '.github');
const walk = (dir, acc = []) => {
  for (const n of readdirSync(dir)) {
    if (SKIP_DIR(n)) continue;
    const p = join(dir, n);
    statSync(p).isDirectory() ? walk(p, acc) : acc.push(p);
  }
  return acc;
};
const files = walk(ROOT);
const rel = (p) => relative(ROOT, p).split('\\').join('/');

// JSON
for (const f of files.filter((p) => p.endsWith('.json') && !rel(p).startsWith('package-lock'))) {
  try {
    const j = JSON.parse(readFileSync(f, 'utf8'));
    if (rel(f).includes('/data/')) {
      if (!j.domain || !Array.isArray(j.entries) || j.entries.length === 0) fail(`${rel(f)}: dataset needs domain and non-empty entries`);
      const ids = new Set();
      for (const e of j.entries ?? []) {
        for (const k of ['id', 'name', 'summary']) if (!e[k]) fail(`${rel(f)}: entry ${e.id ?? '?'} missing ${k}`);
        if (ids.has(e.id)) fail(`${rel(f)}: duplicate id ${e.id}`);
        ids.add(e.id);
      }
    }
  } catch (e) { fail(`${rel(f)}: invalid JSON (${e.message})`); }
}

// YAML
for (const f of files.filter((p) => /\.ya?ml$/.test(p))) {
  try {
    const docs = YAML.parseAllDocuments(readFileSync(f, 'utf8'));
    for (const d of docs) if (d.errors.length) fail(`${rel(f)}: ${d.errors[0].message}`);
  } catch (e) { fail(`${rel(f)}: invalid YAML (${e.message})`); }
}

// Skill metadata
const skillMd = join(ROOT, 'skill', 'android-ui-ux-pro-max', 'SKILL.md');
const fm = /^---\r?\n([\s\S]*?)\r?\n---\r?\n/.exec(readFileSync(skillMd, 'utf8'));
if (!fm) fail('SKILL.md: missing front matter');
else {
  const meta = YAML.parse(fm[1]);
  if (meta.name !== 'android-ui-ux-pro-max') fail('SKILL.md: name must equal the folder name android-ui-ux-pro-max');
  if (!meta.description || meta.description.length > 1024) fail('SKILL.md: description required, max 1024 chars');
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(meta.name ?? '')) fail('SKILL.md: name must be lowercase kebab-case');
}
const pkg = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8'));
const sj = JSON.parse(readFileSync(join(ROOT, 'skill.json'), 'utf8'));
if (sj.version !== pkg.version) fail(`skill.json version ${sj.version} != package.json ${pkg.version}`);
if (sj.name !== 'android-ui-ux-pro-max') fail('skill.json name mismatch');
if (pkg.bin?.['android-uipro'] !== 'bin/android-uipro.js') fail('package.json bin must expose android-uipro');
for (const f of pkg.files) if (!f.startsWith('!') && !existsSync(join(ROOT, f))) fail(`package.json files entry missing: ${f}`);

// Markdown links (relative only)
for (const f of files.filter((p) => p.endsWith('.md') && !rel(p).startsWith('node_modules'))) {
  const text = readFileSync(f, 'utf8').replace(/```[\s\S]*?```/g, '');
  for (const m of text.matchAll(/\]\((?!https?:|mailto:|#)([^)\s#]+)(?:#[^)]*)?\)/g)) {
    if (!existsSync(resolve(dirname(f), m[1]))) fail(`${rel(f)}: broken link ${m[1]}`);
  }
}

// No secrets
for (const f of files.filter((p) => /\.(ya?ml|json|mjs|js|md)$/.test(p) && !p.endsWith('package-lock.json'))) {
  if (/(npm_[A-Za-z0-9]{30,}|ghp_[A-Za-z0-9]{30,}|NPM_TOKEN\s*[:=]\s*\S{10,})/.test(readFileSync(f, 'utf8'))) fail(`${rel(f)}: possible hardcoded secret`);
}

if (errors.length) { console.error(`Validation failed:\n- ${errors.join('\n- ')}`); process.exit(1); }
console.log(`Validation passed (${files.length} files checked).`);
