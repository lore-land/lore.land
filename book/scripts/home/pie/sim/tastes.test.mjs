import test from 'node:test';
import assert from 'node:assert/strict';
import { TASTES, OWN_TASTE, tasteOfRecipe, tasteFor, deliveryOf } from './tastes.mjs';
import { BUILTIN_RECIPES } from './recipes.mjs';

test('every built-in recipe belongs to exactly one taste', () => {
  for (const id of Object.keys(BUILTIN_RECIPES)) {
    const families = Object.values(TASTES).filter((t) => t.recipes.includes(id));
    assert.equal(families.length, 1, `${id} is in ${families.length} tastes`);
  }
  for (const t of Object.values(TASTES)) for (const id of t.recipes) assert.ok(BUILTIN_RECIPES[id], `${id} is not a recipe`);
});

test('a slice of its own taste fills half again; any other counts as it always did', () => {
  assert.deepEqual(deliveryOf('sweet', 'warm', 1), { own: true, portion: OWN_TASTE });
  assert.deepEqual(deliveryOf('savoury', 'warm', 1), { own: false, portion: 1 });
  assert.deepEqual(deliveryOf('crisp', 'thin', 0.5), { own: true, portion: 0.5 * OWN_TASTE });
  assert.deepEqual(deliveryOf(null, 'warm', 1), { own: false, portion: 1 });
  assert.equal(tasteOfRecipe('no_such'), 'sweet');
});

test('a clown only wants what can be baked here', () => {
  let seed = 9;
  const rand = () => { seed = (seed * 48271) % 2147483647; return seed / 2147483647; };
  const early = (id) => id !== 'savoury' && id !== 'tidal_brine' && id !== 'hearth_damper';
  const seen = new Set();
  for (let i = 0; i < 400; i += 1) seen.add(tasteFor(rand, early));
  assert.ok(!seen.has('savoury'));
  assert.ok(seen.has('sweet') && seen.has('crisp'));
  for (let i = 0; i < 400; i += 1) seen.add(tasteFor(rand));
  assert.ok(seen.has('savoury'));
});
