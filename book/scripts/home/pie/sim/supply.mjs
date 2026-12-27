// @ts-check
/**
 * pie/sim/supply.mjs — how the road's goods come: often enough, never in a flood, and where a hand can reach.
 *
 * The goods (boonberries, boneberries, baneberries, flour piles) used to come by an even chance on every row. That
 * keeps the right average and gets the feel wrong: a berry two rows running and then none for twenty, three goods in
 * one lane one atop another. A carrier who is learning what the pie needs next (which ingredient, in what order)
 * cannot plan on a road like that.
 *
 * Here each good keeps a credit. Every row adds its chance to the credit; when the credit passes a mark the good comes
 * and the credit pays one. The mark moves a little each time, so the road is not a metronome, but over a carry each
 * good comes as often as its chance says, and a long drought cannot happen.
 *
 * Where it comes: a lane no other good took this row, and most often a step from the way through (a good is for
 * reaching). A good with a lean of its own takes its own side: a baneberry is a temptation, and lies a little off the
 * way; a boneberry keeps to the edges, where Bone.land's hedges are.
 *
 * Pure: the game passes its own random; this keeps the credits.
 */

/** How far the mark may move from one: a good comes between (1 - give) and (1 + give) credits after the last. */
export const GIVE = 0.45;
/** How far under its credit a good may be lent. */
export const LENT = 1.25;

/** @typedef {'berry' | 'boneberry' | 'baneberry' | 'pile' | 'pollen' | 'warm'} Good */

/** Where each good would rather lie, by its distance from the way through (0 on it, 1 a step off, 2+ further). */
const LEAN = Object.freeze({
  berry: [1, 1.6, 0.7],
  pile: [1.3, 1.2, 0.6],
  baneberry: [0.4, 1.2, 1.5],
  boneberry: [0.6, 1, 1.2],
  // Pollen is underfoot, for walking into: most often on the way through or a step off it.
  pollen: [1.5, 1.2, 0.4],
  // Something warm is for standing on: on the way through, or a step off it.
  warm: [1.4, 1.3, 0.4]
});

/** A supply for one carry. @param {() => number} rand */
export function createSupply(rand) {
  /** @type {Record<string, { credit: number, mark: number }>} */
  const books = {};
  const markOf = () => 1 + (rand() * 2 - 1) * GIVE;
  return {
    /**
     * Whether a good comes this row, given its chance now. A chance of 0 (not allowed here, or not in this room)
     * leaves its credit where it was, so a good does not arrive in a rush when it is allowed again.
     * @param {string} good @param {number} chance per row, 0 to 1
     */
    due(good, chance) {
      const p = Math.max(0, Math.min(1, Number(chance) || 0));
      if (p <= 0) return false;
      const b = (books[good] ||= { credit: rand() * 0.6, mark: markOf() });
      b.credit += p;
      if (b.credit < b.mark) return false;
      b.credit -= 1;
      b.mark = markOf();
      return true;
    },
    /** A good that was due and found no lane is owed again, for the next row. @param {string} good */
    owe(good) {
      const b = books[good];
      if (b) b.credit = Math.max(b.credit, b.mark - 1e-6);
    },
    /**
     * A good lent early (arrange.mjs lays what the bowl is waiting for): paid for from its own credit, which may go a
     * little under, so it is that much longer coming again and the carry's total stays the same. False when it has
     * been lent as far as it will go. @param {string} good
     */
    lend(good) {
      const b = (books[good] ||= { credit: rand() * 0.6, mark: markOf() });
      if (b.credit - 1 < -LENT) return false;
      b.credit -= 1;
      return true;
    },
    /** For the record and tests: what each good is owed. */
    get books() { return books; }
  };
}

/**
 * A lane for a good: free this row, not taken by another good this row, and leaning toward where that good lies.
 * @param {string} good @param {number[]} free lanes nothing solid holds @param {Set<number>} taken lanes a good has
 * already taken this row @param {number} safe the way through @param {() => number} rand
 * @returns {number | null} null when there is nowhere left (the good waits for another row)
 */
export function laneFor(good, free, taken, safe, rand) {
  const open = free.filter((lane) => !taken.has(lane));
  if (!open.length) return null;
  const lean = LEAN[/** @type {Good} */ (good)] || [1, 1, 1];
  const weights = open.map((lane) => lean[Math.min(2, Math.abs(lane - safe))]);
  const total = weights.reduce((a, b) => a + b, 0);
  let r = rand() * total;
  for (let i = 0; i < open.length; i += 1) {
    r -= weights[i];
    if (r <= 0) return open[i];
  }
  return open[open.length - 1];
}
