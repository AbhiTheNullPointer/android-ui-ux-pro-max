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

test('finds invented names, API newer than the project, undefined resources and phone-only navigation', () => {
  const root = tmp();
  write(root, 'app/build.gradle', 'android { buildFeatures { viewBinding true } }\ndependencies { implementation "com.google.android.material:material:1.12.0" }');
  const ns = 'xmlns:android="http://schemas.android.com/apk/res/android" xmlns:app="http://schemas.android.com/apk/res-auto"';
  write(root, 'app/src/main/res/layout/main.xml', `<FrameLayout ${ns} android:id="@+id/root" android:layout_width="match_parent" android:layout_height="match_parent">
  <com.google.android.material.loadingindicator.LoadingIndicator android:layout_width="wrap_content" android:layout_height="wrap_content"/>
  <com.google.android.material.button.MaterialButton style="@style/Widget.Material3.Button.Tonal" app:buttonShape="round" android:text="@string/nope" android:layout_width="wrap_content" android:layout_height="wrap_content"/>
</FrameLayout>`);
  write(root, 'app/src/main/res/layout-w600dp/main.xml', `<FrameLayout ${ns} android:layout_width="match_parent" android:layout_height="match_parent"/>`);
  write(root, 'app/src/main/res/layout/shell.xml', `<com.google.android.material.bottomnavigation.BottomNavigationView ${ns} android:layout_width="match_parent" android:layout_height="wrap_content"/>`);
  write(root, 'app/src/main/java/a/b/c/d/e/A.java', 'import com.google.android.material.floatingactionbutton.FloatingActionButtonMenu;\nclass A { int x = R.id.missing; int ok = R.id.root; }');
  const r = checkProject(root);
  assert.equal(r.summary.materialVersion, '1.12.0');
  const has = (rule, text) => assert.ok(r.findings.some((f) => f.rule === rule && f.message.includes(text)), `${rule}: ${text}`);
  has('unknown-api', 'Widget.Material3.Button.Tonal ');
  has('unknown-api', 'app:buttonShape');
  has('unknown-api', 'FloatingActionButtonMenu');
  has('material-version', 'needs Material Components 1.13.0');
  has('missing-resource', '@string/nope');
  has('missing-resource', 'R.id.missing');
  has('variant-root-id', 'layout-w600dp');
  has('adaptive-navigation', 'NavigationRailView');
  assert.ok(!r.findings.some((f) => f.message.includes('R.id.root')));
});

test('Material version is read from a version catalog', () => {
  const root = tmp();
  write(root, 'gradle/libs.versions.toml', '[versions]\nmdc = "1.11.0"\n[libraries]\nmaterial = { module = "com.google.android.material:material", version.ref = "mdc" }');
  assert.equal(checkProject(root).summary.materialVersion, '1.11.0');
});

test('names the project defines itself are not reported', () => {
  const root = tmp();
  write(root, 'app/src/main/res/values/attrs.xml', '<resources><attr name="myAttr" format="color"/><style name="Widget.Material3.Mine" parent="Widget.Material3.Button"><item name="myAttr">@null</item></style></resources>');
  write(root, 'app/src/main/res/layout/a.xml', '<com.google.android.material.button.MaterialButton xmlns:android="http://schemas.android.com/apk/res/android" xmlns:app="http://schemas.android.com/apk/res-auto" style="@style/Widget.Material3.Mine" app:myAttr="?attr/colorPrimary" android:layout_width="wrap_content" android:layout_height="wrap_content"/>');
  assert.equal(checkProject(root).findings.filter((f) => f.rule === 'unknown-api').length, 0);
});
