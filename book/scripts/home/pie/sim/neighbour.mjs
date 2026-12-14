// @ts-check
/**
 * pie/sim/neighbour.mjs — the neighbour carrying bread home, and what she remembers of you.
 *
 * She is met in the rented court (chapter Eleven), caught halfway through her errand by an empire nobody meant to be
 * in. Share a whole slice and she gives crust from her loaf. She remembers, across chapters and carries (the record's
 * `neighbourly`, the slices shared with her), and it shows on the whole road after:
 *   - she thinks of you, not her loaf, when you meet again (a heart in her thought bubble);
 *   - her bread is in the land's flour: piles come a little more often for each slice shared, up to five;
 *   - now and then she is by the road in other chapters too, a friend who steps aside rather than a knock, and she
 *     leaves a heel of her loaf in the next lane;
 *   - she likes a savoury slice best: shared, it brings half again as much crust.
 *
 * Pure: the game asks; this answers.
 */

export const NEIGHBOUR = Object.freeze({
  /** A visit's chance per row, once she knows you. */
  visit: 0.035,
  /** How much more often flour piles come for each slice shared, and the most slices that count. */
  loaf: 0.08,
  most: 5,
  /** Crust from a savoury slice, as a multiple. */
  savoury: 1.5
});

/** @param {number} shared slices shared with her, ever */
export const knowsYou = (shared) => (Number(shared) || 0) > 0;

/** How much more often flour comes, by what she remembers. @param {number} shared */
export const loafLift = (shared) => 1 + NEIGHBOUR.loaf * Math.min(NEIGHBOUR.most, Math.max(0, Number(shared) || 0));

/** The clerk can introduce her even on a first carry.
 * @param {number} shared @param {string} [slip] */
export const visitChance = (shared, slip = '') => slip.startsWith('clerk') ? 0.12 : (knowsYou(shared) ? NEIGHBOUR.visit : 0);

/** Crust she gives for a slice, by the slice's taste. @param {number} base @param {string} taste */
export const crustFor = (base, taste) => (taste === 'savoury' ? base * NEIGHBOUR.savoury : base);

/**
 * One slip per carry. The first repeated visit reveals a detail but cannot
 * finish the errand. A spent slip never starts a second one.
 * @param {string} state
 * @param {string} who
 */
export function shareSlip(state, who) {
  if (!['clerk', 'bread_neighbor'].includes(who) || state === 'roof' || state === 'spent') return null;
  if (!state) return { state: who, stage: 'offer' };
  if (state === who) return { state: who + '_again', stage: 'again' };
  if (state === who + '_again') return null;
  return { state: 'roof', stage: 'answer' };
}

/** @param {string} state */
export function slipHint(state) {
  if (state === 'roof') return 'Next knock tips half as far';
  if (state.startsWith('clerk')) return 'Share with the neighbor carrying bread';
  if (state.startsWith('bread_neighbor')) return 'Share with a feast clerk';
  return '';
}
