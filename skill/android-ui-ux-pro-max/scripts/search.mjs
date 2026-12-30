#!/usr/bin/env node
// Standalone entry for agents: node scripts/search.mjs <command> ...
import { writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { loadDatasets, search, formatEntry } from './lib/search-engine.mjs';
import { generateDesignSystem, toMarkdown, emitResources, writeResources } from './lib/design-system.mjs';
import { describeApi } from './lib/api-index.mjs';
import { createProject } from './lib/scaffold.mjs';
import { analyzeProject, analysisToMarkdown } from './lib/analyze.mjs';
import { checkProject, reportToMarkdown } from './lib/check.mjs';

const VALUE_FLAGS = ['domain', 'limit', 'seed', 'style', 'variant', 'project-name', 'format', 'out', 'dir', 'write', 'material', 'font', 'package'];

export function parseArgs(argv) {
  const pos = []; const flags = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith('--')) {
      const [k, inline] = a.slice(2).split('=');
      if (inline !== undefined) flags[k] = inline;
      else if (argv[i + 1] && !argv[i + 1].startsWith('--') && VALUE_FLAGS.includes(k)) flags[k] = argv[++i];
      else flags[k] = true;
    } else pos.push(a);
  }
  return { pos, flags };
}

export function run(argv, io = { log: console.log, error: console.error }) {
  const { pos, flags } = parseArgs(argv);
  const cmd = pos.shift();
  if (!cmd || cmd === 'help' || flags.help) {
    io.log(`Usage: search.mjs <command> [args]
  search <query> [--domain d] [--limit n]
  api <class|@style/name|attribute>        what really exists in Material Components, and since which version
  design-system <description> [--seed #hex] [--variant brand|tonal-spot|vibrant|neutral|monochrome] [--style id]
                [--emit-xml | --write <res dir>] [--material <version>] [--font @font/<family>] [--force]
  create <dir> --package com.example.app [--project-name "My App"] [--seed #hex] ["description"]
  analyze [path] | check [path] | domains
Options: --format md|json, --out <file>`);
    return 0;
  }
  if (cmd === 'domains') {
    for (const [d, ds] of loadDatasets()) io.log(`${d}\t${ds.entries.length} entries\t${ds.description}`);
    return 0;
  }
  if (cmd === 'search') {
    const q = pos.join(' ');
    const results = search(q, { domain: flags.domain, limit: Number(flags.limit) || 5 });
    if (flags.format === 'json') io.log(JSON.stringify(results, null, 2));
    else if (!results.length) io.log(`No results for "${q}". Try fewer or different keywords, or run: domains`);
    else for (const r of results) io.log(formatEntry(r.domain, r.entry) + `\n\n(score ${r.score})\n---`);
    return 0;
  }
  if (cmd === 'api') {
    if (!pos.length) { io.error('api needs a name, e.g. api MaterialButton'); return 2; }
    const answers = pos.map((n) => describeApi(n));
    for (const a of answers) io.log(`${a.text}\n`);
    return answers.every((a) => a.found) ? 0 : 1;
  }
  if (cmd === 'create') {
    const dir = pos.shift();
    if (!dir || !flags.package) { io.error('create needs a directory and --package, e.g. create MyApp --package com.example.myapp'); return 2; }
    const r = createProject({ dir: resolve(dir), packageName: String(flags.package), name: flags['project-name'], description: pos.join(' '), seed: flags.seed, style: flags.style, variant: flags.variant });
    io.log(`Created ${r.files} files in ${r.dir}\nPackage ${r.packageName}, app name "${r.name}", seed ${r.seed}.\nOpen the folder in Android Studio and run the app configuration on a phone and on a tablet.`);
    return 0;
  }
  if (cmd === 'design-system') {
    const q = pos.join(' ');
    if (!q) { io.error('design-system needs a description, e.g. design-system "online learning app for students"'); return 2; }
    const ds = generateDesignSystem({ query: q, seed: flags.seed, style: flags.style, variant: flags.variant, projectName: flags['project-name'] });
    const files = () => emitResources(ds, { material: flags.material, font: flags.font });
    if (typeof flags.write === 'string') {
      const r = writeResources(files(), resolve(flags.write), { force: Boolean(flags.force) });
      for (const f of r.written) io.log(`written  ${f}`);
      for (const f of r.skipped) io.log(`kept     ${f} (already exists; merge by hand or use --force)`);
      return 0;
    }
    if (flags.format === 'json') io.log(JSON.stringify(ds, null, 2));
    else if (flags['emit-xml']) for (const [p, c] of Object.entries(files())) io.log(`<!-- ==== ${p} ==== -->\n${c}`);
    else io.log(toMarkdown(ds));
    if (flags.out && typeof flags.out === 'string') {
      const target = resolve(flags.out);
      if (existsSync(target) && !flags.force) { io.error(`Refusing to overwrite ${target} (use --force).`); return 1; }
      mkdirSync(dirname(target), { recursive: true });
      writeFileSync(target, toMarkdown(ds));
    }
    return 0;
  }
  if (cmd === 'analyze') {
    const a = analyzeProject(resolve(flags.dir || pos[0] || '.'));
    io.log(flags.format === 'json' ? JSON.stringify(a, null, 2) : analysisToMarkdown(a));
    return 0;
  }
  if (cmd === 'check') {
    const r = checkProject(resolve(flags.dir || pos[0] || '.'));
    io.log(flags.format === 'json' ? JSON.stringify(r, null, 2) : reportToMarkdown(r));
    return r.summary.fail > 0 ? 1 : 0;
  }
  io.error(`Unknown command "${cmd}".`);
  return 2;
}

import { fileURLToPath } from 'node:url';
if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) {
  try { process.exitCode = run(process.argv.slice(2)); } catch (e) { console.error(`Error: ${e.message}`); process.exitCode = 1; }
}
