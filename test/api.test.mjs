import { test } from 'node:test';
import assert from 'node:assert/strict';
import { compareVersions, describeApi, findAttr, findClass, findStyle, importsFor, viewAttrs } from '../skill/android-ui-ux-pro-max/scripts/lib/api-index.mjs';
import { checkUses, requiredMaterial, scanJava, scanXml } from '../skill/android-ui-ux-pro-max/scripts/lib/api-usage.mjs';
import { formatEntry, loadDatasets } from '../skill/android-ui-ux-pro-max/scripts/lib/search-engine.mjs';

const code = (v) => (v ?? []).join('\n');
const entries = [...loadDatasets()].flatMap(([domain, d]) => d.entries.map((e) => ({ domain, e })));

test('index knows real names and rejects invented ones', () => {
  assert.equal(findStyle('@style/Widget.Material3.Button.TonalButton').public, true);
  assert.equal(findStyle('ShapeAppearanceOverlay.Material3.Corner.Full'), null);
  assert.equal(findClass('MaterialSplitButton').since, '1.13.0');
  assert.equal(findClass('FloatingActionButtonMenu'), null);
  assert.equal(findAttr('app:shapeAppearanceOverlay').library, 'material');
  assert.ok(viewAttrs('MaterialSplitButton').some((g) => g.from.endsWith('MaterialButtonGroup')), 'inherited attributes');
  assert.ok(compareVersions('1.9.0', '1.13.0') < 0);
  assert.equal(describeApi('Widget.Material3.Button.Tonal2').found, false);
});

test('no snippet uses a style, attribute or class that does not exist', () => {
  const bad = [];
  for (const { domain, e } of entries) {
    const java = code(e.java);
    // Styles and attrs a snippet declares itself are fine.
    const styles = new Set([...code(e.xml).matchAll(/<style name="([^"]+)"/g)].map((m) => m[1]));
    for (const u of checkUses([...scanXml(code(e.xml)), ...scanJava(`${java}\n${importsFor(java).join('\n')}`)], { styles })) {
      if (u.problem !== 'version') bad.push(`${domain}/${e.id}: ${u.message}`);
    }
  }
  assert.deepEqual(bad, []);
});

test('components state a minimum Material version that covers what they use', () => {
  for (const { domain, e } of entries) {
    if (domain !== 'components') continue;
    const java = code(e.java);
    // A comment such as "Sizes (Material 1.14)" gives the version of the optional variant below it.
    let stated = e.minMaterial;
    for (const part of code(e.xml).split(/(?=<!--)/)) {
      const m = /^<!--[^>]*?Material (1\.\d+)/.exec(part);
      stated = m && compareVersions(`${m[1]}.0`, e.minMaterial) > 0 ? `${m[1]}.0` : e.minMaterial;
      const need = requiredMaterial(part);
      assert.ok(compareVersions(stated, need) >= 0, `${e.id}: XML says ${stated}, uses API from ${need}`);
    }
    const need = requiredMaterial('', `${java}\n${importsFor(java).join('\n')}`);
    assert.ok(compareVersions(e.minMaterial, need) >= 0, `${e.id}: minMaterial ${e.minMaterial}, Java uses API from ${need}`);
  }
});

test('an attribute inherited from AndroidX has no Material version', () => {
  const on = (view) => requiredMaterial(`<${view} app:subtitle="x" />`);
  assert.equal(on('com.google.android.material.appbar.MaterialToolbar'), on('androidx.appcompat.widget.Toolbar'));
  assert.equal(on('com.google.android.material.appbar.CollapsingToolbarLayout'), '1.13.0');
});

test('snippets are complete code without "..." placeholders', () => {
  for (const { domain, e } of entries) assert.ok(!/(^|\s|<)\.\.\.(\s|>|\/|$)/m.test(`${code(e.xml)}\n${code(e.java)}`), `${domain}/${e.id}`);
});

test('imports prefer the Material and AndroidX class over the framework one', () => {
  const imports = importsFor('PopupMenu m; Insets i; SearchView s; @NonNull View v; // MaterialButton in a comment\nclass Slider {}');
  assert.ok(imports.includes('import androidx.appcompat.widget.PopupMenu;'));
  assert.ok(imports.includes('import androidx.core.graphics.Insets;'));
  assert.ok(imports.includes('import com.google.android.material.search.SearchView;'));
  assert.ok(imports.includes('import androidx.annotation.NonNull;'));
  assert.ok(!imports.some((i) => /MaterialButton|Slider|\.View;/.test(i)), 'comments, own classes and framework classes are skipped');
});

test('search output lists imports with Java code', () => {
  const card = loadDatasets().get('components').entries.find((e) => e.id === 'cards');
  assert.match(formatEntry('components', card), /import com\.google\.android\.material\.card\.MaterialCardView;/);
});
