import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { main, parse } from '../src/cli.mjs';
import { tmp, write, capture } from './helpers.mjs';

const BIN = fileURLToPath(new URL('../bin/android-uipro.js', import.meta.url));
const sh = (args, cwd) => spawnSync(process.execPath, [BIN, ...args], { cwd, encoding: 'utf8', env: { ...process.env, HOME: cwd, USERPROFILE: cwd } });

test('--version and --help via the real binary', () => {
  assert.match(sh(['--version'], tmp()).stdout, /^\d+\.\d+\.\d+/);
  const h = sh(['--help'], tmp());
  assert.equal(h.status, 0);
  assert.match(h.stdout, /android-uipro/);
});

test('parse handles value flags and rejects unknown options', () => {
  assert.deepEqual(parse(['init', '--ai', 'claude', '--dry-run']).flags, { ai: 'claude', 'dry-run': true });
  assert.throws(() => parse(['--bogus']), /Unknown option/);
  assert.throws(() => parse(['--ai']), /needs a value/);
});

test('init without agent in non-interactive mode and nothing detected fails with guidance', async () => {
  const c = capture();
  const code = await main(['init', '--dir', tmp()], c.io, { interactive: false, home: tmp() });
  assert.equal(code, 2);
  assert.match(c.errText(), /--ai/);
});

test('init --ai claude --dry-run then real init, doctor, update, uninstall via binary', () => {
  const cwd = tmp();
  write(cwd, 'settings.gradle', '');
  let r = sh(['init', '--ai', 'claude', '--dry-run'], cwd);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /would be created/);
  assert.equal(existsSync(join(cwd, '.claude')), false);
  r = sh(['init', '--ai', 'claude'], cwd);
  assert.equal(r.status, 0, r.stderr);
  assert.ok(existsSync(join(cwd, '.claude/skills/android-ui-ux-pro-max/SKILL.md')));
  r = sh(['doctor'], cwd);
  assert.equal(r.status, 0, r.stdout);
  assert.match(r.stdout, /Installed: Claude Code/);
  r = sh(['update', '--dry-run'], cwd);
  assert.equal(r.status, 0);
  r = sh(['uninstall'], cwd);
  assert.equal(r.status, 0);
  assert.equal(existsSync(join(cwd, '.claude/skills/android-ui-ux-pro-max/SKILL.md')), false);
});

test('search, design-system, analyze and check commands run through the CLI', () => {
  const cwd = tmp();
  assert.match(sh(['search', 'floating action button', '--limit', '1'], cwd).stdout, /Floating Action Button/);
  assert.match(sh(['design-system', 'food delivery app', '--seed', '#E8590C'], cwd).stdout, /## 12\./);
  assert.match(sh(['analyze', cwd], cwd).stdout, /Android project analysis/);
  assert.match(sh(['check', cwd], cwd).stdout, /UI quality report/);
});
