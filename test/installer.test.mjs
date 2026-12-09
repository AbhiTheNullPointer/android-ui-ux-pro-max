import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { plan, apply, uninstall, MANIFEST, SKILL_NAME } from '../src/installer.mjs';
import { resolveAgentSelection, AGENT_IDS } from '../src/agents.mjs';
import { tmp, write } from './helpers.mjs';

const run = (o) => plan({ global: false, mode: 'init', ...o }).map((it) => apply(it, { dryRun: o.dryRun, mode: o.mode ?? 'init' }));

test('agent selection parsing', () => {
  assert.deepEqual(resolveAgentSelection('claude, cursor'), ['claude', 'cursor']);
  assert.equal(resolveAgentSelection('all').length, AGENT_IDS.length);
  assert.deepEqual(resolveAgentSelection('detected', ['gemini']), ['gemini']);
  assert.throws(() => resolveAgentSelection('foo'), /Unknown agent/);
});

test('init installs skill + manifest into project; dry-run writes nothing', () => {
  const cwd = tmp(), home = tmp();
  run({ agentIds: ['claude'], cwd, home, dryRun: true });
  assert.equal(existsSync(join(cwd, '.claude')), false);
  const [r] = run({ agentIds: ['claude'], cwd, home });
  assert.ok(r.created.length > 20);
  const dir = join(cwd, '.claude', 'skills', SKILL_NAME);
  assert.ok(existsSync(join(dir, 'SKILL.md')));
  assert.ok(existsSync(join(dir, 'data', 'components.json')));
  assert.ok(existsSync(join(dir, MANIFEST)));
});

test('second init reports already installed', () => {
  const cwd = tmp(), home = tmp();
  run({ agentIds: ['cursor'], cwd, home });
  const [r] = run({ agentIds: ['cursor'], cwd, home });
  assert.equal(r.state, 'already-installed');
});

test('unmanaged existing folder is never overwritten without force; force backs up', () => {
  const cwd = tmp(), home = tmp();
  const p = write(cwd, `.claude/skills/${SKILL_NAME}/SKILL.md`, 'user content');
  const [r] = run({ agentIds: ['claude'], cwd, home });
  assert.equal(r.state, 'blocked-unmanaged');
  assert.equal(readFileSync(p, 'utf8'), 'user content');
  const items = plan({ agentIds: ['claude'], global: false, cwd, home, force: true, mode: 'init' });
  const res = apply(items[0], { force: true });
  assert.equal(res.backedUp.length, 1);
  assert.notEqual(readFileSync(p, 'utf8'), 'user content');
  const backups = readdirSync(join(cwd, '.android-uipro-backup'));
  assert.equal(backups.length, 1);
});

test('update keeps locally modified files, uninstall removes only unmodified ones', () => {
  const cwd = tmp(), home = tmp();
  run({ agentIds: ['gemini'], cwd, home });
  const dir = join(cwd, '.gemini', 'skills', SKILL_NAME);
  writeFileSync(join(dir, 'references', 'workflow.md'), 'my edit');
  const items = plan({ agentIds: ['gemini'], global: false, cwd, home, mode: 'update' });
  assert.equal(items[0].state, 'ready');
  assert.equal(items[0].files.find((f) => f.rel === 'references/workflow.md').action, 'conflict');
  const u = uninstall({ agentIds: ['gemini'], global: false, cwd, home });
  assert.deepEqual(u[0].kept, ['references/workflow.md']);
  assert.equal(readFileSync(join(dir, 'references', 'workflow.md'), 'utf8'), 'my edit');
  assert.equal(existsSync(join(dir, 'SKILL.md')), false);
  assert.equal(existsSync(join(dir, MANIFEST)), false);
});

test('update on missing install reports not-installed', () => {
  const [r] = run({ agentIds: ['claude'], cwd: tmp(), home: tmp(), mode: 'update' });
  assert.equal(r.state, 'not-installed');
});

test('codex and universal share one target; kiro adds a steering file; uninstall removes it', () => {
  const cwd = tmp(), home = tmp();
  const items = plan({ agentIds: ['codex', 'universal', 'kiro'], global: false, cwd, home, mode: 'init' });
  assert.equal(items.length, 2);
  items.forEach((i) => apply(i));
  assert.ok(existsSync(join(cwd, '.agents', 'skills', SKILL_NAME, 'SKILL.md')));
  const steer = join(cwd, '.kiro', 'steering', `${SKILL_NAME}.md`);
  assert.match(readFileSync(steer, 'utf8'), /^---\ninclusion: auto/);
  uninstall({ agentIds: ['kiro'], global: false, cwd, home });
  assert.equal(existsSync(steer), false);
});

test('global install goes under the home directory', () => {
  const cwd = tmp(), home = tmp();
  plan({ agentIds: ['claude'], global: true, cwd, home, mode: 'init' }).forEach((i) => apply(i));
  assert.ok(existsSync(join(home, '.claude', 'skills', SKILL_NAME, 'SKILL.md')));
  assert.equal(existsSync(join(cwd, '.claude')), false);
});
