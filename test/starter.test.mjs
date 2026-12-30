import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { checkProject } from '../skill/android-ui-ux-pro-max/scripts/lib/check.mjs';
import { emitResources, generateDesignSystem, writeResources } from '../skill/android-ui-ux-pro-max/scripts/lib/design-system.mjs';
import { createProject, STARTER, starterMaterial } from '../skill/android-ui-ux-pro-max/scripts/lib/scaffold.mjs';
import { loadDatasets, SKILL_ROOT } from '../skill/android-ui-ux-pro-max/scripts/lib/search-engine.mjs';
import { tmp } from './helpers.mjs';

test('starter app passes the UI checker without failures or warnings', () => {
  const r = checkProject(STARTER);
  assert.equal(r.summary.scanned.javaFiles, 28);
  assert.deepEqual(r.findings.filter((f) => f.level !== 'info'), []);
});

test('starter token files are the current generator output', () => {
  const files = emitResources(generateDesignSystem({ query: 'online learning app for students' }), { material: starterMaterial() });
  for (const [path, text] of Object.entries(files)) {
    const have = readFileSync(join(STARTER, 'app/src/main', path), 'utf8').replace(/\r\n/g, '\n');
    assert.equal(have, text, `${path} is stale: run design-system "online learning app for students" --material ${starterMaterial()} --write <starter res> --force`);
  }
});

test('files named by complete screens exist', () => {
  for (const d of ['complete-screens', 'screens']) for (const e of loadDatasets().get(d).entries) for (const f of e.files ?? []) assert.ok(existsSync(join(SKILL_ROOT, f)), `${e.id}: ${f}`);
});

test('create renames the package, sets the name and refuses a non-empty folder', () => {
  const dir = join(tmp(), 'Demo');
  createProject({ dir, packageName: 'in.demo.app', name: "Ria's & Co", seed: '#B3261E' });
  for (const n of ['.gradle', 'build']) assert.ok(!existsSync(join(dir, n)), `${n} must not be copied`);
  assert.ok(existsSync(join(dir, 'app/src/main/java/in/demo/app/MainActivity.java')));
  assert.match(readFileSync(join(dir, 'app/build.gradle'), 'utf8'), /applicationId 'in\.demo\.app'/);
  assert.match(readFileSync(join(dir, 'app/src/main/res/values/strings.xml'), 'utf8'), /Ria\\'s &amp; Co/);
  assert.deepEqual(readFileSync(join(dir, 'gradle/wrapper/gradle-wrapper.jar')), readFileSync(join(STARTER, 'gradle/wrapper/gradle-wrapper.jar')));
  assert.equal(checkProject(dir).summary.fail, 0);
  assert.throws(() => createProject({ dir, packageName: 'in.demo.app' }), /not empty/);
  assert.throws(() => createProject({ dir: join(tmp(), 'x'), packageName: 'Bad Name' }), /Invalid package/);
});

test('writeResources keeps existing files unless forced', () => {
  const dir = tmp();
  const files = { 'res/values/colors.xml': 'new' };
  assert.equal(writeResources(files, dir).written.length, 1);
  assert.equal(writeResources({ 'res/values/colors.xml': 'newer' }, dir).skipped.length, 1);
  assert.equal(readFileSync(join(dir, 'values/colors.xml'), 'utf8'), 'new');
  writeResources({ 'res/values/colors.xml': 'newer' }, dir, { force: true });
  assert.equal(readFileSync(join(dir, 'values/colors.xml'), 'utf8'), 'newer');
});

test('theme leaves out roles newer than the project Material version', () => {
  const ds = generateDesignSystem({ query: 'music player' });
  assert.ok(!emitResources(ds, { material: '1.7.0' })['res/values/themes.xml'].includes('name="colorSurfaceContainer"'));
  assert.ok(emitResources(ds, { material: '1.9.0' })['res/values/themes.xml'].includes('name="colorSurfaceContainer"'));
});

test('animated logo draws the same shapes as the still logo and ends within a second', () => {
  const res = (p) => readFileSync(join(STARTER, 'app/src/main/res', p), 'utf8');
  const paths = (xml) => [...xml.matchAll(/android:pathData="([^"]+)"/g)].map((m) => m[1]);
  const animated = res('drawable/logo_animated.xml');
  assert.deepEqual(paths(animated), paths(res('drawable/ic_logo.xml')));
  const names = new Set([...animated.matchAll(/<(?:group|path)\s+android:name="(\w+)"/g)].map((m) => m[1]));
  for (const [, target] of animated.matchAll(/<target android:name="(\w+)"/g)) assert.ok(names.has(target), target);
  const end = Math.max(...[...animated.matchAll(/android:duration="(\d+)"[\s\S]*?android:startOffset="(\d+)"/g)].map((m) => Number(m[1]) + Number(m[2])));
  const declared = Number(/DURATION_MS = (\d+)/.exec(readFileSync(join(STARTER, 'app/src/main/java/com/example/app/util/AnimatedLogo.java'), 'utf8'))[1]);
  assert.equal(end, declared);
  assert.ok(end <= 1000);
  assert.match(res('values/styles.xml'), new RegExp(`windowSplashScreenAnimationDuration">${declared}<`));
});

test('feature lists have one icon and one text per title', () => {
  const strings = readFileSync(join(STARTER, 'app/src/main/res/values/strings.xml'), 'utf8');
  const count = (name) => (new RegExp(`name="${name}">([\\s\\S]*?)</string-array>`).exec(strings)[1].match(/<item>/g) ?? []).length;
  const icons = (file, field) => new RegExp(`${field} = \\{([^}]*)\\}`).exec(readFileSync(join(STARTER, 'app/src/main/java/com/example/app/ui/welcome', file), 'utf8'))[1].split(',').length;
  for (const [prefix, file, field] of [['welcome_feature', 'WelcomeFragment.java', 'FEATURE_ICONS'], ['welcome_permission', 'WelcomeFragment.java', 'PERMISSION_ICONS'], ['whats_new', 'WhatsNewSheet.java', ' ICONS']]) {
    assert.equal(count(`${prefix}_texts`), count(`${prefix}_titles`), prefix);
    assert.equal(icons(file, field), count(`${prefix}_titles`), prefix);
  }
  assert.equal(count('faq_answers'), count('faq_questions'));
});
