#!/usr/bin/env node
// Standalone entry for agents: node scripts/search.mjs <command> ...
import { writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { loadDatasets, search, formatEntry } from './lib/search-engine.mjs';
import { generateDesignSystem, toMarkdown, emitResources } from './lib/design-system.mjs';
import { analyzeProject, analysisToMarkdown } from './lib/analyze.mjs';
import { checkProject, reportToMarkdown } from './lib/check.mjs';

export function parseArgs(argv) {
  const pos = []; const flags = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith('--')) {
      const [k, inline] = a.slice(2).split('=');
      if (inline !== undefined) flags[k] = inline;
      else if (argv[i + 1] && !argv[i + 1].startsWith('--') && ['domain', 'limit', 'seed', 'style', 'project-name', 'format', 'out', 'dir'].includes(k)) flags[k] = argv[++i];
      else flags[k] = true;
    } else pos.push(a);
  }
  return { pos, flags };
}

export function run(argv, io = { log: console.log, error: console.error }) {
  const { pos, flags } = parseArgs(argv);
  const cmd = pos.shift();
  if (!cmd || cmd === 'help' || flags.help) {
    io.log('Usage: search.mjs <search|design-system|analyze|check|domains> [query] [--domain d] [--limit n] [--seed #hex] [--style id] [--format md|json] [--emit-xml] [--dir path]');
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
  if (cmd === 'design-system') {
    const q = pos.join(' ');
    if (!q) { io.error('design-system needs a description, e.g. design-system "online learning app for students"'); return 2; }
    const ds = generateDesignSystem({ query: q, seed: flags.seed, style: flags.style, projectName: flags['project-name'] });
    if (flags.format === 'json') io.log(JSON.stringify(ds, null, 2));
    else if (flags['emit-xml']) for (const [p, c] of Object.entries(emitResources(ds))) io.log(`<!-- ${p} -->\n${c}`);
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
