// @ts-check
/**
 * pie/sim/arrange.mjs — the road laid so that things meet: the same goods as ever, in an order that goes together.
 *
 * Measured on the road as it was (thirty seeded carries of every chapter): of the things that help another thing, one
 * in seven had its partner in reach, and of forty thousand low things not one had anything worth hopping for behind
 * it. Recipes were made of what happened to turn up. With Setup's Laying set to "Arranged", the amounts stay the
 * supply's (supply.mjs) and only the order and the place are chosen here:
 *
 *   order   when a good is due, it is more often the one that follows on from what is already in the bowl. The good
 *           it stood in for is owed, so over a carry each still comes as often as its chance says.
 *   one     goods come one after another down the road and not side by side, where only one could be taken.
 *   over    a fruit is often laid just beyond something low in a reachable lane, so a hop has somewhere to land.
 *   line    an arrow on the road is laid with someone hungry up the lanes on the side it points.
 *   warm    a chapter with no warm furrow has a warm grate now and then, so every recipe can be made everywhere.
 *
 * Nothing here blocks a lane, so the way through is never touched. Pure: the row maker (rows-run.mjs) passes its own
 * random and lays what this says.
 */

/** @typedef {'pile' | 'berry' | 'boneberry' | 'baneberry' | 'warm'} RoadGood */

/** Which good on the road each ingredient is. @type {Readonly<Record<string, RoadGood>>} */
export const GOOD_OF = Object.freeze({ flour: 'pile', berry: 'berry', bone: 'boneberry', bane: 'baneberry', furrow: 'warm' });

/** How often a good due is swapped for the one the bowl is waiting for; the rest of the time the road is itself. */
export const FOLLOWS = 0.62;
/** How often a fruit goes beyond something low, when there is something low in reach. */
export const OVER = 0.55;
/** How often an arrow is laid with someone to throw to. */
export const LINE = 0.75;
/** A grate's chance in a row, where the place has no furrows of its own. */
export const GRATE = 0.075;

/**
 * What the bowl is waiting for, as goods on the road, nearest recipe first. An empty bowl waits for the start of any
 * recipe, so it asks for nothing in particular.
 * @param {ReadonlyArray<{ next: string }>} toward sequences.mjs towardOf @returns {RoadGood[]}
 */
export const wantsOf = (toward) => [...new Set(toward.map((t) => GOOD_OF[t.next]).filter(Boolean))];

/**
 * The goods to lay this row: one, the one that follows on where it can (two, where three are due at once).
 * @param {readonly string[]} due the goods the supply says are due now
 * @param {{ wants?: readonly string[], here?: readonly string[], supply: { owe: (good: string) => void, lend: (good: string) => boolean }, rand: () => number }} on
 * wants: what the bowl is waiting for, best first; here: the goods that can come in this place at all
 * @returns {string[]}
 */
export function orderGoods(due, { wants = [], here = [], supply, rand }) {
  if (!due.length) return [];
  const wanted = wants.filter((g) => here.includes(g));
  const ready = wanted.find((g) => due.includes(g));
  let lay = ready || due[Math.floor(rand() * due.length)];
  if (!ready && wanted.length && rand() < FOLLOWS) {
    // Not due yet, and lent early: it will be that much longer coming again.
    const lent = wanted.find((g) => supply.lend(g));
    if (lent) lay = lent;
  }
  // One a row, so they come one after another. When a place is thick with them, two.
  const second = due.length > 2 ? due.find((g) => g !== lay) : undefined;
  const laid = second ? [lay, second] : [lay];
  due.forEach((g) => { if (!laid.includes(g)) supply.owe(g); });
  return laid;
}

/**
 * A place beyond something low for a fruit, or null: the lane of a low thing a step from the way through, and how far
 * beyond it, so that a hop over the one comes down at the other.
 * @param {readonly number[]} lows the lanes with something low in them this row @param {number} safe the way through
 * @param {number} speed pixels a second @param {() => number} rand
 */
export function placeOver(lows, safe, speed, rand) {
  const near = lows.filter((lane) => Math.abs(lane - safe) <= 2);
  if (!near.length || rand() >= OVER) return null;
  near.sort((a, b) => Math.abs(a - safe) - Math.abs(b - safe));
  return { lane: near[0], beyond: Math.round(Math.max(72, Math.min(112, speed * 0.52))) };
}

/**
 * Someone hungry for an arrow to point at, or null: a lane over on the side it points, and how far up the lanes. An
 * arrow at the edge of the road is turned to point back into it.
 * @param {{ lane: number, angle: number }} arrow @param {number} lanes @param {() => number} rand
 */
export function placeOnLine(arrow, lanes, rand) {
  if (rand() >= LINE) return null;
  const side = Math.sign(arrow.angle) || 1;
  const turned = arrow.lane + side < 0 || arrow.lane + side >= lanes;
  const to = turned ? -side : side;
  return { angle: Math.abs(arrow.angle) * to, lane: arrow.lane + to, beyond: 190 };
}
