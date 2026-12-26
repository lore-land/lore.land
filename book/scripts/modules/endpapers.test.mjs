import test from 'node:test';
import assert from 'node:assert/strict';
import { LININGS, PLAIN, keepLining, readLining } from './endpapers.mjs';
import { GROUNDS } from './grounds.mjs';

const memory = (kept = {}) => ({ getItem: (k) => kept[k] ?? null, setItem: (k, v) => { kept[k] = v; }, kept });

test('a copy is unlined until somebody lines it, and can be lined with any ground', () => {
  globalThis.window = { localStorage: memory() };
  assert.equal(readLining(), PLAIN);
  assert.deepEqual(LININGS.map((l) => l.value), [PLAIN, ...Object.keys(GROUNDS)]);
  assert.ok(LININGS.every((l) => l.words && l.says));
});

test('a lining is kept beside the binding, and nothing else in the room is moved', () => {
  const store = memory({ 'lore.nook.v1': '{"binding":"salt","cozy":1.2}' });
  globalThis.window = { localStorage: store };
  keepLining('nacre');
  assert.equal(readLining(), 'nacre');
  assert.deepEqual(JSON.parse(store.kept['lore.nook.v1']), { binding: 'salt', cozy: 1.2, lining: 'nacre' });
  keepLining('gravel');
  assert.equal(readLining(), PLAIN, 'a material nobody has is no lining');
});
