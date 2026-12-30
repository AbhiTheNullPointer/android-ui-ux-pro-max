import { existsSync, readFileSync, accessSync, constants } from 'node:fs';
import { join } from 'node:path';
import { AGENTS, detectAgents, skillsDir } from './agents.mjs';
import { SKILL_NAME, SOURCE_DIR, listFiles, packageVersion, readManifest, sha256 } from './installer.mjs';
import { isAndroidProject } from '../skill/android-ui-ux-pro-max/scripts/lib/analyze.mjs';
import { loadDatasets } from '../skill/android-ui-ux-pro-max/scripts/lib/search-engine.mjs';

export function doctor({ cwd, home, io, json = false }) {
  const checks = [];
  const add = (name, ok, detail, level = ok ? 'ok' : 'fail') => checks.push({ name, level, detail });
  const major = Number(process.versions.node.split('.')[0]);
  add('Node.js >= 18', major >= 18, `found v${process.versions.node}`);
  add('Package version', true, packageVersion());
  try {
    const md = readFileSync(join(SOURCE_DIR, 'SKILL.md'), 'utf8');
    const ok = /^---\r?\nname: android-ui-ux-pro-max\r?\n/.test(md) && /\ndescription: /.test(md);
    add('Bundled SKILL.md', ok, ok ? `${listFiles(SOURCE_DIR).length} files bundled` : 'front matter missing name/description');
  } catch (e) { add('Bundled SKILL.md', false, e.message); }
  try { const ds = loadDatasets(); add('Datasets', ds.size > 0, `${ds.size} domains, ${[...ds.values()].reduce((n, d) => n + d.entries.length, 0)} entries`); } catch (e) { add('Datasets', false, e.message); }
  add('Android project', isAndroidProject(cwd), isAndroidProject(cwd) ? cwd : 'not detected in the current directory (optional)', isAndroidProject(cwd) ? 'ok' : 'warn');
  try { accessSync(cwd, constants.W_OK); add('Write access (project)', true, cwd); } catch { add('Write access (project)', false, cwd); }
  const det = detectAgents(cwd, existsSync);
  add('Detected agents (project)', true, det.length ? det.join(', ') : 'none', det.length ? 'ok' : 'warn');
  for (const scope of [false, true]) {
    for (const a of AGENTS) {
      const dir = join(skillsDir(a, scope, cwd, home), SKILL_NAME);
      const m = readManifest(dir);
      if (!m) continue;
      const modified = Object.keys(m.files || {}).filter((r) => existsSync(join(dir, r)) && sha256(readFileSync(join(dir, r))) !== m.files[r]).length;
      const outdated = m.version !== packageVersion();
      add(`Installed: ${a.label} (${scope ? 'global' : 'project'})`, true, `v${m.version}${outdated ? ` (package is v${packageVersion()}, run update)` : ''}${modified ? `, ${modified} locally modified file(s)` : ''}`, outdated || modified ? 'warn' : 'ok');
    }
  }
  const failed = checks.some((c) => c.level === 'fail');
  if (json) io.log(JSON.stringify({ ok: !failed, checks }, null, 2));
  else {
    for (const c of checks) io.log(`${c.level === 'ok' ? '[ok]  ' : c.level === 'warn' ? '[warn]' : '[FAIL]'} ${c.name}: ${c.detail}`);
    io.log(failed ? '\nDoctor found problems.' : '\nNo blocking problems found.');
  }
  return failed ? 1 : 0;
}
