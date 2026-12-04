// @ts-check
/**
 * almanac-sets.mjs — a chapter's set: every wonder that lives there (its home, and its echoes), and how many of them
 * this reader has kept *there*. A wonder kept in Chapter One is still to find in the chapters it echoes into, so a set
 * is a reason to go back, and the almanac's "found in so many of the places it lives" is the sum of them.
 *
 * Pure: the almanac page and the game both read it. Nothing is stored here.
 */

/** @typedef {{ id: string, home?: number, echoes?: number[] }} Wonder */
/** @typedef {Record<string, { first?: string, places?: number[] }>} Kept */

/** The wonders that live in a chapter. @param {number} n @param {ReadonlyArray<Wonder>} wonders */
export const setOf = (n, wonders) => wonders.filter((w) => w.home === n || (w.echoes || []).includes(n));

/**
 * How a chapter's set stands: kept there, of all that live there.
 * @param {number} n @param {ReadonlyArray<Wonder>} wonders @param {Kept} kept
 */
export function setStanding(n, wonders, kept = {}) {
  const set = setOf(n, wonders);
  const here = set.filter((w) => (kept[w.id]?.places || []).includes(n));
  return { chapter: n, have: here.length, need: set.length, complete: set.length > 0 && here.length === set.length, ids: set.map((w) => w.id), kept: here.map((w) => w.id) };
}

/** Every chapter's set, 1 to total. @param {number} total @param {ReadonlyArray<Wonder>} wonders @param {Kept} kept */
export const allSets = (total, wonders, kept = {}) => Array.from({ length: total }, (_, i) => setStanding(i + 1, wonders, kept));

/**
 * What keeping a wonder in a chapter did to that chapter's set: whether this keep was new there, and whether it
 * completed the set. The store is read after the keep.
 * @param {string} id @param {number} n @param {ReadonlyArray<Wonder>} wonders @param {Kept} kept @param {boolean} newPlace
 */
export function setAfterKeep(id, n, wonders, kept, newPlace) {
  const st = setStanding(n, wonders, kept);
  return { ...st, counted: newPlace && st.ids.includes(id), completed: newPlace && st.complete && st.ids.includes(id) };
}
