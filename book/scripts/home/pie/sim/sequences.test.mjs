import test from 'node:test';
import assert from 'node:assert/strict';
import { SEQUENCES, INGREDIENTS, bowlAfter, towardOf, orderWords, marksOf } from './sequences.mjs';
import { BUILTIN_RECIPES } from './recipes.mjs';

const catchAll = (items, open) => items.reduce((acc, item) => {
  const r = bowlAfter(acc.bowl, item, open);
  return { bowl: r.bowl, made: [...acc.made, ...(r.made ? [r.made] : [])] };
}, { bowl: [], made: [] });

test('every sequence is a real recipe of real ingredients, and no two are the same', () => {
  const seen = new Set();
  for (const [id, seq] of Object.entries(SEQUENCES)) {
    assert.ok(BUILTIN_RECIPES[id], `${id} is not a recipe`);
    assert.ok(seq.length >= 3, `${id} is too short to remember`);
    seq.forEach((i) => assert.ok(INGREDIENTS[i], `${id}: ${i}`));
    assert.ok(!seen.has(seq.join()), `${id} repeats another order`);
    seen.add(seq.join());
  }
});

test('a recipe is made by its catches in order, and not out of it', () => {
  assert.deepEqual(catchAll(['berry', 'berry', 'bane']).made, ['set_jam']);
  assert.deepEqual(catchAll(['bane', 'berry', 'berry']).made, []);
  assert.deepEqual(catchAll(['flour', 'bone', 'bone']).made, ['savoury']);
  assert.deepEqual(catchAll(['bone', 'bone', 'flour']).made, []);
});

test('a catch that does not follow on reduces the bowl to what still begins a recipe', () => {
  // berry, flour, flour: "flour, flour" begins the tempered glaze.
  assert.deepEqual(catchAll(['berry', 'flour', 'flour']).bowl, ['flour', 'flour']);
  // A stray bane at the start of nothing empties the bowl.
  assert.deepEqual(bowlAfter([], 'bane').bowl, []);
  // berry, berry, berry: still two berries toward a jam or a caramel.
  assert.deepEqual(catchAll(['berry', 'berry', 'berry']).bowl, ['berry', 'berry']);
  // And the reduction can still finish: berry, flour, flour, berry makes a tempered glaze.
  assert.deepEqual(catchAll(['berry', 'flour', 'flour', 'berry']).made, ['tempered']);
});

test('the longest recipe a bowl ends with is the one made, and closed recipes are passed over', () => {
  const all = catchAll(['berry', 'flour', 'bone', 'furrow', 'bane']);
  assert.deepEqual(all.made, ['royal']);
  const early = (id) => !['royal', 'hearth_damper', 'savoury', 'tidal_brine', 'night_school_pi'].includes(id);
  assert.deepEqual(catchAll(['berry', 'flour', 'bone', 'furrow', 'bane'], early).made, []);
  assert.deepEqual(catchAll(['flour', 'bone', 'bone'], early).made, []);
});

test('the bowl says what it is on its way to, nearest first, and in words', () => {
  const t = towardOf(['berry', 'berry']);
  assert.deepEqual(t.map((x) => x.id).sort(), ['blistered', 'set_jam']);
  assert.ok(t.every((x) => x.have === 2));
  assert.equal(towardOf(['berry', 'flour'])[0].id, 'night_school_pi');
  assert.equal(orderWords('set_jam'), 'boonberry, boonberry, then baneberry pinch');
  assert.equal(marksOf(['berry', 'flour']), '● ▲');
});
