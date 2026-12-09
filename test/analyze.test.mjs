import { test } from 'node:test';
import assert from 'node:assert/strict';
import { analyzeProject } from '../skill/android-ui-ux-pro-max/scripts/lib/analyze.mjs';
import { tmp, write } from './helpers.mjs';

test('detects Java + XML Material project details', () => {
  const root = tmp();
  write(root, 'settings.gradle', "include ':app'");
  write(root, 'app/build.gradle', `android { compileSdk 34\n defaultConfig { minSdk 24\n targetSdk 34 }\n buildFeatures { viewBinding true } }
dependencies { implementation 'com.google.android.material:material:1.12.0'\n implementation 'androidx.appcompat:appcompat:1.7.0' }`);
  write(root, 'app/src/main/AndroidManifest.xml', '<manifest package="com.demo"><application android:theme="@style/Theme.Demo"/></manifest>');
  write(root, 'app/src/main/java/com/demo/MainActivity.java', 'package com.demo; public class MainActivity {}');
  write(root, 'app/src/main/res/layout/activity_main.xml', '<FrameLayout/>');
  write(root, 'app/src/main/res/values/themes.xml', '<resources><style name="Theme.Demo" parent="Theme.MaterialComponents.DayNight.NoActionBar"/></resources>');
  const a = analyzeProject(root);
  assert.equal(a.isAndroidProject, true);
  assert.equal(a.language.primary, 'java');
  assert.equal(a.ui, 'xml-views');
  assert.equal(a.sdk.minSdk, 24);
  assert.equal(a.dependencies.material, '1.12.0');
  assert.equal(a.viewBinding, true);
  assert.equal(a.appTheme, '@style/Theme.Demo');
  assert.ok(a.warnings.some((w) => /Legacy theme/.test(w)));
  assert.ok(a.warnings.some((w) => /values-night/.test(w)));
});

test('warns for Kotlin/Compose projects and non-android folders', () => {
  const root = tmp();
  write(root, 'settings.gradle.kts', 'include(":app")');
  write(root, 'app/build.gradle.kts', 'android { buildFeatures { compose = true } }\n dependencies { implementation("androidx.compose.ui:ui:1.6.0") }');
  write(root, 'app/src/main/java/A.kt', 'class A');
  const a = analyzeProject(root);
  assert.equal(a.language.primary, 'kotlin');
  assert.ok(a.warnings.some((w) => /Compose/.test(w)));
  assert.equal(analyzeProject(tmp()).isAndroidProject, false);
});
