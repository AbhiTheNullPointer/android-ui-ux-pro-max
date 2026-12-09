import { test } from 'node:test';
import assert from 'node:assert/strict';
import { checkLayout, checkJava, checkProject, reportToMarkdown } from '../skill/android-ui-ux-pro-max/scripts/lib/check.mjs';
import { tmp, write } from './helpers.mjs';

const BAD = `<LinearLayout xmlns:android="http://schemas.android.com/apk/res/android" android:layout_width="match_parent" android:layout_height="match_parent">
  <ImageView android:layout_width="24dp" android:layout_height="24dp" android:src="@drawable/ic" />
  <TextView android:layout_width="wrap_content" android:layout_height="wrap_content" android:text="Hello" android:textColor="#FF0000" android:textSize="14dp" />
  <ImageButton android:layout_width="32dp" android:layout_height="32dp" android:contentDescription="@string/x" />
</LinearLayout>`;

test('flags hex color, literal text, dp text size, missing description, small target', () => {
  const rules = checkLayout(BAD, 'a.xml').map((f) => f.rule);
  for (const r of ['hardcoded-color', 'hardcoded-string', 'text-size-unit', 'missing-content-description', 'touch-target']) assert.ok(rules.includes(r), r);
});

test('clean layout has no failures', () => {
  const good = `<LinearLayout xmlns:android="http://schemas.android.com/apk/res/android" android:layout_width="match_parent" android:layout_height="wrap_content">
  <TextView android:layout_width="wrap_content" android:layout_height="wrap_content" android:text="@string/hello" android:textAppearance="?attr/textAppearanceBodyLarge" />
</LinearLayout>`;
  assert.equal(checkLayout(good, 'g.xml').filter((f) => f.level !== 'info').length, 0);
});

test('comments are ignored', () => {
  assert.equal(checkLayout('<!-- <ImageView android:layout_width="1dp"/> -->\n<View xmlns:android="http://schemas.android.com/apk/res/android"/>', 'c.xml').length, 0);
});

test('java deprecated API detection', () => {
  const rules = checkJava('class A { void f(){ new AsyncTask(); } @Override public void onBackPressed(){} }', 'A.java').map((f) => f.rule);
  assert.ok(rules.includes('deprecated-api'));
});

test('project check reports fail count and never claims device testing', () => {
  const root = tmp();
  write(root, 'app/src/main/res/layout/activity_main.xml', BAD);
  write(root, 'app/src/main/res/values/colors.xml', '<resources/>');
  const r = checkProject(root);
  assert.ok(r.summary.fail >= 2);
  assert.equal(r.deviceTested, false);
  assert.ok(r.findings.some((f) => f.rule === 'dark-mode'));
  assert.match(reportToMarkdown(r), /No device or emulator testing was performed/);
});

test('hidden directories such as installed agent skills are not scanned', () => {
  const root = tmp();
  write(root, '.claude/skills/x/templates/res/layout/a.xml', '<ImageView xmlns:android="http://schemas.android.com/apk/res/android" android:layout_width="1dp" android:layout_height="1dp"/>');
  assert.equal(checkProject(root).summary.scanned.layouts, 0);
});
