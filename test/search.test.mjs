import { test } from 'node:test';
import assert from 'node:assert/strict';
import { search, loadDatasets, tokenize, formatEntry } from '../skill/android-ui-ux-pro-max/scripts/lib/search-engine.mjs';

test('tokenize drops stop words and plural s', () => {
  assert.deepEqual(tokenize('Build the Android chips'), ['chip']);
});

test('finds bottom sheet component first', () => {
  const r = search('modal bottom sheet filter', { limit: 3 });
  assert.equal(r[0].entry.id, 'bottom-sheet');
});

test('domain filter restricts results and unknown domain throws', () => {
  const r = search('login', { domain: 'screens' });
  assert.ok(r.length > 0 && r.every((x) => x.domain === 'screens'));
  assert.throws(() => search('x', { domain: 'nope' }), /Unknown domain/);
});

test('empty or stop-word-only query returns nothing', () => {
  assert.deepEqual(search('the and of'), []);
});

test('product search maps learning apps to education', () => {
  assert.equal(search('online course for students', { domain: 'products' })[0].entry.id, 'education');
});

test('formatEntry renders code fences', () => {
  const ds = loadDatasets();
  const md = formatEntry('components', ds.get('components').entries[0]);
  assert.match(md, /```xml/);
  assert.match(md, /```java/);
});
