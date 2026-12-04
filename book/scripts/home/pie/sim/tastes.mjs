// @ts-check
/**
 * pie/sim/tastes.mjs — what a clown is hungry for, besides how hungry.
 *
 * A clown's appetite has had one dimension: how many slices (want, the pips over its head). With Setup's Clowns'
 * tastes set to "Each its own", it has two: how many, and what kind. Every recipe belongs to one of three families,
 * and a clown says which it wants on its ticket. A slice of its own family fills half again as much, and the clown
 * says so; any other slice still counts as it always did. Nothing is taken away for a wrong slice: the taste is a
 * reason to bake one thing rather than another before a clown comes, and to remember who wanted what.
 *
 * Pure: the game asks; this answers.
 */

/** @typedef {'sweet' | 'savoury' | 'crisp'} Taste */

/** The three families, the recipes in each, and how a clown says it. */
export const TASTES = Object.freeze({
  sweet: Object.freeze({ name: 'Sweet', recipes: Object.freeze(['warm', 'set_jam', 'royal']), wants: 'something sweet', glyph: 'berry' }),
  savoury: Object.freeze({ name: 'Savoury', recipes: Object.freeze(['savoury', 'tidal_brine', 'hearth_damper']), wants: 'something savoury', glyph: 'sprig' }),
  crisp: Object.freeze({ name: 'Crisp', recipes: Object.freeze(['thin', 'tempered', 'blistered', 'night_school_pi']), wants: 'something crisp', glyph: 'flute' })
});

/** How much more a slice of the clown's own taste fills. */
export const OWN_TASTE = 1.5;

/** The family a recipe belongs to; an unknown recipe is sweet (the warm pie is the book's own). @param {string} id */
export function tasteOfRecipe(id) {
  const hit = /** @type {Array<[Taste, { recipes: readonly string[] }]>} */ (Object.entries(TASTES)).find(([, t]) => t.recipes.includes(id));
  return hit ? hit[0] : 'sweet';
}

/**
 * A clown's taste: only a family the carrier could bake here (some recipe of it is open in this chapter), weighted
 * toward the sweet, which is always open.
 * @param {() => number} rand @param {(recipeId: string) => boolean} open whether a recipe can be had here
 * @returns {Taste}
 */
export function tasteFor(rand, open = () => true) {
  const weights = /** @type {Array<[Taste, number]>} */ ([['sweet', 0.5], ['crisp', 0.3], ['savoury', 0.2]])
    .filter(([taste]) => TASTES[taste].recipes.some(open));
  const total = weights.reduce((a, [, w]) => a + w, 0);
  let r = rand() * total;
  for (const [taste, w] of weights) { r -= w; if (r <= 0) return taste; }
  return 'sweet';
}

/**
 * What a slice comes to for a clown with a taste: the portion it fills, and whether it was its own.
 * @param {Taste | null | undefined} taste @param {string} recipeId @param {number} portion
 */
export function deliveryOf(taste, recipeId, portion) {
  const own = Boolean(taste) && tasteOfRecipe(recipeId) === taste;
  return { own, portion: own ? portion * OWN_TASTE : portion };
}
