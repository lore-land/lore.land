import test from 'node:test';
import assert from 'node:assert/strict';
import { freshCopy, putMarksBack } from './begin-again.mjs';

test('a fresh copy sets recipe discoveries aside and restores them alongside new ones', () => {
  const previous = globalThis.window;
  const values = new Map([['lore.pie.recipes.v1', JSON.stringify({ savoury: { chapter: 10, at: '2026-12-03' } })]]);
  globalThis.window = { localStorage: {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
    removeItem: (key) => values.delete(key)
  } };
  try {
    freshCopy();
    assert.equal(values.has('lore.pie.recipes.v1'), false);
    values.set('lore.pie.recipes.v1', JSON.stringify({ blistered: { chapter: 1, at: '2026-12-04' } }));
    assert.equal(putMarksBack(), true);
    assert.deepEqual(Object.keys(JSON.parse(values.get('lore.pie.recipes.v1'))).sort(), ['blistered', 'savoury']);
  } finally {
    globalThis.window = previous;
  }
});
