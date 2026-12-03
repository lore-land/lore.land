import test from 'node:test';
import assert from 'node:assert/strict';
import { keepRecipeDiscovery, readRecipeDiscoveries } from './recipe-book.mjs';
import { recipeChapterEffectFor, recipeAvailableInChapter, registerRecipe, resolveRecipeBake, unregisterRecipe } from './recipes.mjs';

function memoryStore(initial = {}) {
  const values = new Map(Object.entries(initial));
  return {
    getItem: (key) => values.get(key) || null,
    setItem: (key, value) => values.set(key, value)
  };
}

test('chapter recipes become available at their first story-linked chapter', () => {
  registerRecipe('custom_recipe', { name: 'Custom recipe' });
  assert.equal(recipeAvailableInChapter('tidal_brine', 19), false);
  assert.equal(recipeAvailableInChapter('tidal_brine', 20), true);
  assert.equal(recipeAvailableInChapter('hearth_damper', 24), false);
  assert.equal(recipeAvailableInChapter('hearth_damper', 25), true);
  assert.equal(recipeAvailableInChapter('custom_recipe', 1), true);
  assert.equal(resolveRecipeBake({ id: 'tidal_brine', prevId: 'warm', richness: 0.7, chapter: 19 }), null);
  assert.equal(resolveRecipeBake({ id: 'tidal_brine', prevId: 'warm', richness: 0.7, chapter: 20 })?.id, 'tidal_brine');
  unregisterRecipe('custom_recipe');
});

test('chapter-specific recipe effects only answer in their own chapter', () => {
  assert.equal(recipeChapterEffectFor('tidal_brine', 19), null);
  assert.equal(recipeChapterEffectFor('tidal_brine', 20)?.filling, 0.06);
  assert.equal(recipeChapterEffectFor('hearth_damper', 25)?.crust, 0.08);
  assert.equal(recipeChapterEffectFor('night_school_pi', 15)?.sliceReady, 0.16);
});

test('first recipe discoveries persist and duplicate bakes do not add unlock progress', () => {
  const storage = memoryStore();
  const first = keepRecipeDiscovery('warm', 1, { storage, at: '2026-12-03' });
  const again = keepRecipeDiscovery('warm', 1, { storage, at: '2026-12-04' });
  const next = keepRecipeDiscovery('tidal_brine', 20, { storage, at: '2026-12-05' });

  assert.equal(first.newlyDiscovered, true);
  assert.equal(first.count, 1);
  assert.equal(again.newlyDiscovered, false);
  assert.equal(again.count, 1);
  assert.equal(next.count, 2);
  assert.deepEqual(Object.keys(readRecipeDiscoveries(storage)), ['warm', 'tidal_brine']);
  assert.equal(readRecipeDiscoveries(storage).warm.at, '2026-12-03');
});