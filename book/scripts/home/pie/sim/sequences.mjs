// @ts-check
/**
 * pie/sim/sequences.mjs — recipes made in order: what the carrier has caught, one after another, and what it is
 * becoming.
 *
 * With Setup's Recipes set to "Made in order", a recipe is an ordered handful of ingredients caught on the road:
 * berry, berry, a baneberry pinch sets a jam; flour, then two boneberries, a Hearth pie. The bowl keeps what has
 * been caught. A catch that does not follow on is not wasted: the bowl *reduces* to the longest run at its end that
 * still begins some recipe (berry, flour, flour keeps "flour, flour", which begins a tempered glaze). So the bowl is
 * always the start of something, and a player who remembers what they have caught, and in what order, can steer it.
 *
 * The ordinal is the point: the second catch matters as much as which catches. Pure: the game catches; this keeps the
 * bowl.
 */

/** The things that can be caught into the bowl, with a word and a mark for each. */
export const INGREDIENTS = Object.freeze({
  berry: Object.freeze({ word: 'boonberry', mark: '●' }),
  flour: Object.freeze({ word: 'flour', mark: '▲' }),
  bone: Object.freeze({ word: 'boneberry', mark: '◆' }),
  bane: Object.freeze({ word: 'baneberry pinch', mark: '✦' }),
  furrow: Object.freeze({ word: 'warm furrow', mark: '≈' })
});

/** @typedef {keyof typeof INGREDIENTS} Ingredient */

/** Each recipe in order. The warm pie is the book's own and the thin one is what runs low; neither has an order. */
export const SEQUENCES = Object.freeze(/** @type {Record<string, readonly Ingredient[]>} */ ({
  tempered: Object.freeze(['flour', 'flour', 'berry']),
  blistered: Object.freeze(['berry', 'berry', 'furrow']),
  set_jam: Object.freeze(['berry', 'berry', 'bane']),
  savoury: Object.freeze(['flour', 'bone', 'bone']),
  night_school_pi: Object.freeze(['berry', 'flour', 'berry', 'flour']),
  tidal_brine: Object.freeze(['berry', 'bane', 'bone']),
  hearth_damper: Object.freeze(['bone', 'flour', 'furrow']),
  royal: Object.freeze(['berry', 'flour', 'bone', 'furrow', 'bane'])
}));

/** The bowl never holds more than the longest recipe less one. */
const LONGEST = Math.max(...Object.values(SEQUENCES).map((s) => s.length));

/** The marks of a bowl or a recipe, for a ticket or a pantry line. @param {readonly string[]} items */
export const marksOf = (items) => items.map((i) => INGREDIENTS[/** @type {Ingredient} */ (i)]?.mark || '·').join(' ');

/** A recipe's order in words: "boonberry, boonberry, then a baneberry pinch". @param {string} id */
export function orderWords(id) {
  const seq = SEQUENCES[id];
  if (!seq) return '';
  const words = seq.map((i) => INGREDIENTS[i].word);
  return words.length < 2 ? words.join('') : `${words.slice(0, -1).join(', ')}, then ${words[words.length - 1]}`;
}

const startsWith = (/** @type {readonly string[]} */ seq, /** @type {readonly string[]} */ head) => head.length <= seq.length && head.every((x, i) => seq[i] === x);

/**
 * The bowl after one more catch.
 * @param {readonly string[]} bowl what was caught, in order
 * @param {string} caught the new catch
 * @param {(recipeId: string) => boolean} [open] whether a recipe can be made here (a chapter not yet reached cannot)
 * @returns {{ bowl: string[], made: string | null, toward: Array<{ id: string, have: number, next: string }> }}
 */
export function bowlAfter(bowl, caught, open = () => true) {
  if (!Object.hasOwn(INGREDIENTS, caught)) return { bowl: [...bowl], made: null, toward: towardOf(bowl, open) };
  const next = [...bowl, caught];
  const recipes = Object.entries(SEQUENCES).filter(([id]) => open(id));
  // Made: the longest recipe the bowl now ends with.
  const done = recipes
    .filter(([, seq]) => seq.length <= next.length && startsWith(seq, next.slice(next.length - seq.length)))
    .sort((a, b) => b[1].length - a[1].length)[0];
  if (done) return { bowl: [], made: done[0], toward: [] };
  // Reduced: the longest run at the end that still begins some recipe.
  for (let k = Math.min(next.length, LONGEST - 1); k > 0; k -= 1) {
    const tail = next.slice(next.length - k);
    if (recipes.some(([, seq]) => seq.length > k && startsWith(seq, tail))) return { bowl: tail, made: null, toward: towardOf(tail, open) };
  }
  return { bowl: [], made: null, toward: [] };
}

/**
 * The recipes a bowl is on its way to, nearest first: how many it has, and what it needs next.
 * @param {readonly string[]} bowl @param {(recipeId: string) => boolean} [open]
 */
export function towardOf(bowl, open = () => true) {
  if (!bowl.length) return [];
  return Object.entries(SEQUENCES)
    .filter(([id, seq]) => open(id) && seq.length > bowl.length && startsWith(seq, bowl))
    .map(([id, seq]) => ({ id, have: bowl.length, next: seq[bowl.length], left: seq.length - bowl.length }))
    .sort((a, b) => a.left - b.left)
    .map(({ id, have, next }) => ({ id, have, next }));
}
