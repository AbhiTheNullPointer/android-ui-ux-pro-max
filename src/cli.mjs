import { existsSync } from 'node:fs';
import { createInterface } from 'node:readline';
import { homedir } from 'node:os';
import { resolve, join } from 'node:path';
import { AGENTS, AGENT_IDS, detectAgents, resolveAgentSelection, scopeRoot, skillsDir, getAgent } from './agents.mjs';
import { SKILL_NAME, apply, packageVersion, plan, readManifest, uninstall } from './installer.mjs';
import { run as runSkillScript } from '../skill/android-ui-ux-pro-max/scripts/search.mjs';
import { isAndroidProject } from '../skill/android-ui-ux-pro-max/scripts/lib/analyze.mjs';
import { doctor } from './doctor.mjs';

const BOOL = new Set(['global', 'dry-run', 'force', 'yes', 'help', 'version', 'json', 'emit-xml']);
const VALUE = new Set(['ai', 'dir', 'domain', 'limit', 'seed', 'style', 'project-name', 'format', 'out', 'variant', 'write', 'material', 'font', 'package']);

export function parse(argv) {
  const pos = []; const flags = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '-h') flags.help = true;
    else if (a === '-v' || a === '-V') flags.version = true;
    else if (a === '-y') flags.yes = true;
    else if (a.startsWith('--')) {
      const [k, inline] = a.slice(2).split('=');
      if (VALUE.has(k)) {
        const v = inline ?? argv[++i];
        if (v === undefined || (inline === undefined && String(v).startsWith('--'))) throw new UsageError(`--${k} needs a value`);
        flags[k] = v;
      } else if (BOOL.has(k)) flags[k] = inline === undefined ? true : inline !== 'false';
      else throw new UsageError(`Unknown option --${k}`);
    } else pos.push(a);
  }
  return { pos, flags };
}

class UsageError extends Error {}

export const HELP = `android-uipro ${'{version}'}
Android UI/UX Pro Max: Java + XML + Material 3 design intelligence for AI coding agents.

Usage: android-uipro <command> [options]

Install commands
  init [--ai <agent[,agent]|all|detected>] [--global] [--dry-run] [--force] [--yes] [--dir <path>]
  update [--ai ...] [--global] [--dry-run] [--force] [--dir <path>]
  uninstall [--ai ...] [--global] [--dry-run] [--dir <path>]
  doctor [--dir <path>] [--json]
  list                       Show supported agents and install paths

Design tools (also usable by agents through the installed skill)
  search <query> [--domain <d>] [--limit <n>] [--format json]
  api <name>                 Look up a real Material class, @style or attribute (and its minimum version)
  design-system <description> [--seed #RRGGBB] [--variant <v>] [--style <id>] [--format json] [--out <file>]
                             [--emit-xml | --write <res dir>] [--material <version>] [--font @font/<name>]
  create <dir> --package <id> [--project-name <name>] [--seed #RRGGBB] [description]
                             New Java + XML app for phones and tablets, themed for the description
  analyze [path]             Read-only project analysis
  check [path]               Static UI quality checks (layouts, themes, Java)

Agents: ${AGENT_IDS.join(', ')}
Options: -h/--help, -v/--version, -y/--yes
Existing files are never overwritten without --force or confirmation; a backup is made first.`;

function color(code, s) { return process.stdout.isTTY && !process.env.NO_COLOR ? `\x1b[${code}m${s}\x1b[0m` : s; }
const green = (s) => color(32, s), yellow = (s) => color(33, s), dim = (s) => color(2, s), bold = (s) => color(1, s);

async function ask(question) {
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  return new Promise((res) => rl.question(question, (a) => { rl.close(); res(a.trim()); }));
}

async function chooseAgents(detected, io) {
  io.log('\nSelect agents to install for (comma-separated numbers, "all", or Enter for detected):');
  AGENTS.forEach((a, i) => io.log(`  ${String(i + 1).padStart(2)}. ${a.label}${detected.includes(a.id) ? green('  (detected)') : ''}`));
  const ans = await ask('> ');
  if (!ans) return detected;
  if (ans.toLowerCase() === 'all') return AGENT_IDS;
  const ids = ans.split(',').map((n) => AGENTS[Number(n.trim()) - 1]?.id).filter(Boolean);
  if (!ids.length) throw new UsageError('No valid selection.');
  return ids;
}

function printItem(r, io, dry) {
  const names = r.agents.map((id) => getAgent(id).label).join(', ');
  io.log(`\n${bold(names)} ${dim(r.targetDir)}`);
  if (r.state === 'already-installed') return io.log(yellow('  Already installed. Run "android-uipro update" to refresh.'));
  if (r.state === 'not-installed') return io.log(yellow('  Not installed here (nothing to update).'));
  if (r.state === 'blocked-unmanaged') return io.log(yellow(`  Skipped: folder exists and was not installed by android-uipro (${r.skipped.length} differing file(s)). Re-run with --force to overwrite; a backup is created first.`));
  const verb = dry ? 'would be' : 'were';
  if (r.created.length) io.log(green(`  ${r.created.length} file(s) ${verb} created`));
  if (r.updated.length) io.log(green(`  ${r.updated.length} file(s) ${verb} updated`));
  if (r.unchanged.length) io.log(dim(`  ${r.unchanged.length} file(s) unchanged`));
  if (r.removed.length) io.log(`  ${r.removed.length} obsolete file(s) ${verb} removed`);
  if (r.skipped.length) io.log(yellow(`  ${r.skipped.length} locally modified file(s) kept: ${r.skipped.slice(0, 5).join(', ')}${r.skipped.length > 5 ? ', ...' : ''} (use --force to overwrite with backup)`));
  if (r.backedUp.length) io.log(`  Backups: ${r.backedUp.length} file(s) in .android-uipro-backup/`);
}

/** @returns {Promise<number>} exit code */
export async function main(argv, io = { log: console.log, error: console.error }, env = {}) {
  const home = env.home ?? homedir();
  const interactive = env.interactive ?? Boolean(process.stdin.isTTY && process.stdout.isTTY);
  let parsed;
  try { parsed = parse(argv); } catch (e) { io.error(`Error: ${e.message}\nRun "android-uipro --help".`); return 2; }
  const { pos, flags } = parsed;
  const cmd = pos[0];
  if (flags.version) { io.log(packageVersion()); return 0; }
  if (flags.help || !cmd || cmd === 'help') { io.log(HELP.replace('{version}', packageVersion())); return 0; }
  const cwd = resolve(flags.dir ?? env.cwd ?? process.cwd());
  const global = Boolean(flags.global);
  try {
    if (['search', 'api', 'design-system', 'create', 'analyze', 'check'].includes(cmd)) {
      const args = [cmd, ...pos.slice(1)];
      for (const k of ['domain', 'limit', 'seed', 'style', 'project-name', 'format', 'out', 'variant', 'write', 'material', 'font', 'package']) if (flags[k]) args.push(`--${k}=${flags[k]}`);
      if (flags['emit-xml']) args.push('--emit-xml');
      if (flags.force) args.push('--force');
      if (flags.json) args.push('--format=json');
      if (cmd === 'analyze' || cmd === 'check') { if (flags.dir) args.push(`--dir=${flags.dir}`); }
      return runSkillScript(args, io);
    }
    if (cmd === 'list') {
      io.log('Supported agents (status "documented" = path found in public skill tooling/docs; "convention" = unverified path):\n');
      for (const a of AGENTS) io.log(`${a.id.padEnd(12)} ${a.label.padEnd(34)} project: ${a.projectDir.padEnd(18)} global: ~/${a.globalDir.join('/')}  [${a.status}]`);
      io.log('\nNone of these installs has been exercised inside the real agent applications by this project; see README "Agent compatibility".');
      return 0;
    }
    if (cmd === 'doctor') return doctor({ cwd, home, io, json: Boolean(flags.json) });
    if (!['init', 'update', 'uninstall'].includes(cmd)) { io.error(`Unknown command "${cmd}". Run "android-uipro --help".`); return 2; }

    const root = scopeRoot(global, cwd, home);
    const detected = detectAgents(root, existsSync);
    let ids;
    if (flags.ai) ids = resolveAgentSelection(flags.ai, detected);
    else if (cmd !== 'init') {
      ids = AGENT_IDS.filter((id) => readManifest(join(skillsDir(getAgent(id), global, cwd, home), SKILL_NAME)));
      if (!ids.length) { io.log(`No android-uipro installation found in ${global ? 'the global scope' : cwd}.`); return 0; }
    } else if (interactive && !flags.yes) ids = await chooseAgents(detected, io);
    else if (detected.length) ids = detected;
    else { io.error('No AI coding agent detected. Pass --ai <agent> (e.g. --ai claude) or --ai all.'); return 2; }
    if (cmd === 'init' && !flags.global && !isAndroidProject(cwd)) io.log(yellow(`Note: ${cwd} does not look like an Android project root (no settings.gradle or app manifest). Installing anyway.`));
    const dry = Boolean(flags['dry-run']);
    if (dry) io.log(dim('Dry run: no files will be written.'));

    if (cmd === 'uninstall') {
      const results = uninstall({ agentIds: ids, global, cwd, home, dryRun: dry });
      for (const r of results) {
        io.log(`\n${bold(r.agents.map((id) => getAgent(id).label).join(', '))} ${dim(r.targetDir)}`);
        if (r.status === 'absent') io.log(dim('  Not installed.'));
        else if (r.status === 'unmanaged') io.log(yellow('  Folder exists but was not installed by android-uipro; left untouched.'));
        else { io.log(green(`  ${r.removed.length} file(s) ${dry ? 'would be ' : ''}removed`)); if (r.kept.length) io.log(yellow(`  Kept ${r.kept.length} modified file(s): ${r.kept.join(', ')}`)); }
      }
      return 0;
    }

    let items = plan({ agentIds: ids, global, cwd, home, force: Boolean(flags.force), mode: cmd });
    if (cmd === 'init' && interactive && !flags.yes && !flags.force) {
      for (const it of items) {
        if (it.state === 'blocked-unmanaged') {
          const a = await ask(`${it.targetDir} exists and differs. Overwrite (a backup is made first)? [y/N] `);
          if (/^y(es)?$/i.test(a)) it.files.forEach((f) => { if (f.action === 'conflict') f.action = 'overwrite'; }), it.extras.forEach((f) => { if (f.action === 'conflict') f.action = 'overwrite'; }), it.state = 'ready';
        }
      }
    }
    let blocked = 0;
    for (const it of items) {
      const r = apply(it, { dryRun: dry });
      if (r.state === 'blocked-unmanaged') blocked++;
      printItem(r, io, dry);
    }
    const label = cmd === 'init' ? 'Installation' : 'Update';
    io.log(`\n${label} ${dry ? 'preview ' : ''}complete. Skill: ${SKILL_NAME} v${packageVersion()}`);
    if (!dry && cmd === 'init') io.log(dim('Tip: add ".android-uipro-backup/" to .gitignore. Restart your AI agent so it discovers the skill.'));
    return blocked ? 1 : 0;
  } catch (e) {
    if (e instanceof UsageError) { io.error(`Error: ${e.message}`); return 2; }
    io.error(`Error: ${e.message}`);
    return 1;
  }
}
