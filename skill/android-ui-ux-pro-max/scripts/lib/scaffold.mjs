// Creates a new Android Studio project from templates/starter-app, renamed and themed.
import { chmodSync, copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { SKILL_ROOT } from './search-engine.mjs';
import { emitResources, generateDesignSystem } from './design-system.mjs';

export const STARTER = join(SKILL_ROOT, 'templates', 'starter-app');
export const STARTER_PACKAGE = 'com.example.app';
/** Material version pinned in the starter's version catalog. */
export const starterMaterial = () => /^material = "([^"]+)"/m.exec(readFileSync(join(STARTER, 'gradle', 'libs.versions.toml'), 'utf8'))[1];

/** Left behind when the starter itself is opened in Android Studio. */
const BUILD_OUTPUT = new Set(['.gradle', '.idea', '.kotlin', 'build', 'local.properties']);

function walk(dir, base = '', out = []) {
  for (const n of readdirSync(dir)) {
    if (BUILD_OUTPUT.has(n)) continue;
    const rel = base ? `${base}/${n}` : n;
    if (statSync(join(dir, n)).isDirectory()) walk(join(dir, n), rel, out); else out.push(rel);
  }
  return out;
}

const GITIGNORE = ['*.iml', '.gradle/', '.idea/', 'build/', 'local.properties', '.DS_Store', 'captures/', '.externalNativeBuild/', '.cxx/', ''].join('\n');
const xmlText = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/'/g, "\\'").replace(/"/g, '\\"');

/** @param {{dir:string, packageName:string, name?:string, description?:string, seed?:string, style?:string, variant?:string}} o */
export function createProject(o) {
  if (!/^[a-z][a-z0-9_]*(\.[a-z][a-z0-9_]*)+$/.test(o.packageName)) throw new Error(`Invalid package "${o.packageName}" (expected something like com.example.myapp)`);
  if (existsSync(o.dir) && readdirSync(o.dir).length) throw new Error(`${o.dir} is not empty`);
  const name = o.name || basename(o.dir);
  const ds = generateDesignSystem({ query: o.description || 'online learning app for students', seed: o.seed, style: o.style, variant: o.variant, projectName: name });
  const tokens = Object.fromEntries(Object.entries(emitResources(ds, { material: starterMaterial() })).map(([p, c]) => [`app/src/main/${p}`, c]));
  const files = walk(STARTER);
  for (const rel of new Set([...files, ...Object.keys(tokens)])) {
    if (rel.endsWith('.jar')) {
      const jar = join(o.dir, ...rel.split('/'));
      mkdirSync(dirname(jar), { recursive: true });
      copyFileSync(join(STARTER, ...rel.split('/')), jar);
      continue;
    }
    let text = tokens[rel] ?? readFileSync(join(STARTER, ...rel.split('/')), 'utf8');
    text = text.replaceAll(STARTER_PACKAGE, o.packageName);
    if (rel === 'settings.gradle') text = text.replace(/rootProject\.name = .*/, `rootProject.name = ${JSON.stringify(name).replace(/\$/g, '\\$')}`);
    if (rel.endsWith('values/strings.xml')) text = text.replace(/(<string name="app_name">)[^<]*/, (_, a) => a + xmlText(name));
    const target = join(o.dir, ...rel.replace(STARTER_PACKAGE.replaceAll('.', '/'), o.packageName.replaceAll('.', '/')).split('/'));
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, text);
    if (rel === 'gradlew') chmodSync(target, 0o755);
  }
  writeFileSync(join(o.dir, '.gitignore'), GITIGNORE); // npm does not publish .gitignore files
  return { dir: o.dir, packageName: o.packageName, name, seed: ds.scheme.seed, files: files.length };
}
