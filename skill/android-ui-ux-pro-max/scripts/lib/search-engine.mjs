// Lightweight BM25-style search over the local JSON datasets. No network, no dependencies.
import { readFileSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { importsFor } from './api-index.mjs';

export const SKILL_ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
export const DATA_DIR = join(SKILL_ROOT, 'data');

/**
 * @typedef {{id:string,name:string,[k:string]:any}} Entry
 * @typedef {{domain:string,description:string,entries:Entry[]}} Dataset
 */

const STOP = new Set(['a', 'an', 'the', 'and', 'or', 'for', 'to', 'of', 'in', 'on', 'with', 'my', 'me', 'i', 'is', 'are', 'app', 'android', 'screen', 'build', 'make', 'create', 'want']);

export function tokenize(text) {
  return String(text)
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((t) => t && !STOP.has(t))
    .map((t) => (t.length > 4 && t.endsWith('s') && !t.endsWith('ss') ? t.slice(0, -1) : t));
}

/** @returns {Map<string, Dataset>} */
export function loadDatasets(dataDir = DATA_DIR) {
  const map = new Map();
  for (const file of readdirSync(dataDir).filter((f) => f.endsWith('.json')).sort()) {
    const ds = JSON.parse(readFileSync(join(dataDir, file), 'utf8'));
    map.set(ds.domain, ds);
  }
  return map;
}

function flatten(v) {
  if (v == null) return '';
  if (typeof v === 'string' || typeof v === 'number') return String(v);
  if (Array.isArray(v)) return v.map(flatten).join(' ');
  if (typeof v === 'object') return Object.values(v).map(flatten).join(' ');
  return '';
}

const CODE_KEYS = new Set(['xml', 'java', 'gradle', 'snippet']);

function weightedTerms(entry) {
  const tf = new Map();
  const add = (text, w) => {
    for (const t of tokenize(text)) tf.set(t, (tf.get(t) || 0) + w);
  };
  add(entry.name, 4);
  add(entry.id, 2);
  add(flatten(entry.keywords), 4);
  add(flatten(entry.tags), 3);
  add(entry.summary, 2);
  for (const [k, v] of Object.entries(entry)) {
    if (['name', 'id', 'keywords', 'tags', 'summary'].includes(k) || CODE_KEYS.has(k)) continue;
    add(flatten(v), 0.7);
  }
  return tf;
}

/**
 * @param {string} query
 * @param {{domain?:string, limit?:number, datasets?:Map<string,Dataset>}} [opts]
 */
export function search(query, opts = {}) {
  const datasets = opts.datasets ?? loadDatasets();
  const limit = opts.limit ?? 5;
  const qTerms = [...new Set(tokenize(query))];
  if (opts.domain && !datasets.has(opts.domain)) {
    throw new Error(`Unknown domain "${opts.domain}". Available: ${[...datasets.keys()].join(', ')}`);
  }
  if (qTerms.length === 0) return [];
  const docs = [];
  for (const [domain, ds] of datasets) {
    if (opts.domain && domain !== opts.domain) continue;
    for (const entry of ds.entries) {
      const tf = weightedTerms(entry);
      let len = 0;
      for (const n of tf.values()) len += n;
      docs.push({ domain, entry, tf, len });
    }
  }
  if (docs.length === 0) return [];
  const avg = docs.reduce((s, d) => s + d.len, 0) / docs.length || 1;
  const df = new Map();
  for (const t of qTerms) df.set(t, docs.filter((d) => d.tf.has(t)).length);
  const k1 = 1.4, b = 0.7;
  const q = query.toLowerCase();
  const scored = docs.map((d) => {
    let score = 0;
    for (const t of qTerms) {
      const f = d.tf.get(t) || 0;
      if (!f) continue;
      const idf = Math.log(1 + (docs.length - df.get(t) + 0.5) / (df.get(t) + 0.5));
      score += idf * ((f * (k1 + 1)) / (f + k1 * (1 - b + (b * d.len) / avg)));
    }
    if (score > 0 && (d.entry.name.toLowerCase() === q || d.entry.id === q)) score *= 2;
    else if (score > 0 && d.entry.name.toLowerCase().includes(q)) score *= 1.3;
    return { domain: d.domain, entry: d.entry, score: Math.round(score * 1000) / 1000 };
  });
  return scored.filter((r) => r.score > 0).sort((a, b2) => b2.score - a.score).slice(0, limit);
}

function title(key) {
  return key.replace(/([A-Z])/g, ' $1').replace(/^./, (c) => c.toUpperCase());
}

/** Render an entry as Markdown. */
export function formatEntry(domain, entry) {
  const out = [`### ${entry.name} \`[${domain}/${entry.id}]\``];
  if (entry.summary) out.push(entry.summary);
  for (const [k, v] of Object.entries(entry)) {
    if (['id', 'name', 'summary', 'keywords', 'tags'].includes(k)) continue;
    if (CODE_KEYS.has(k) && Array.isArray(v)) {
      const imports = k === 'java' ? importsFor(v.join('\n')).filter((i) => !v.includes(i)) : [];
      if (imports.length) out.push(`**Imports**\n\`\`\`java\n${imports.join('\n')}\n\`\`\``);
      out.push(`**${title(k)}**\n\`\`\`${k === 'gradle' ? 'groovy' : k}\n${v.join('\n')}\n\`\`\``);
    } else if (Array.isArray(v)) {
      out.push(`**${title(k)}**\n${v.map((x) => `- ${typeof x === 'string' ? x : JSON.stringify(x)}`).join('\n')}`);
    } else if (v && typeof v === 'object') {
      out.push(`**${title(k)}**\n${Object.entries(v).map(([a, b]) => `- ${a}: ${flatten(b)}`).join('\n')}`);
    } else if (v !== undefined && v !== '') {
      out.push(`**${title(k)}:** ${v}`);
    }
  }
  return out.join('\n\n');
}

export function getEntry(domain, id, datasets = loadDatasets()) {
  return datasets.get(domain)?.entries.find((e) => e.id === id);
}
