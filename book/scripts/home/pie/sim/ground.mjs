// @ts-check
/**
 * pie/sim/ground.mjs — a hole or a ditch underfoot, and who keeps their feet.
 *
 * A fall into the ground used to set the carrier a row back down the lanes, which read as the ground moving. Now a
 * fall leaves the carrier where they stood and *shakes* them: the pie tips further, and for a few seconds the edge of
 * a spill holds only half as long, so a second knock is likelier to spill it. A carrier who is sure-footed keeps
 * their feet and takes the knock as any other: with a boneberry meal in them, steadied by a baneberry pinch, carrying
 * a heavy savoury crust, or with footwork practised to its third rung (Journeyed). Nothing else saves them; the way
 * past a hole is round it, and the way past a ditch is over it.
 *
 * Pure: the game asks; this answers.
 */

export const GROUND = Object.freeze({
  /** How much further a fall tips the pie. */
  tilt: 1.25,
  /** The edge's hold while shaken, as a share of its own. */
  edge: 0.5,
  /** How long a fall shakes the carrier. */
  seconds: 4
});

/** The kinds that are ground underfoot. */
export const GROUND_KINDS = Object.freeze(new Set(['hole', 'ditch']));

/** Recipes whose crust is heavy enough to keep the carrier's feet. */
const HEAVY = Object.freeze(new Set(['savoury', 'hearth_damper']));

/**
 * What a fall comes to.
 * @param {string} kind
 * @param {{ fed?: number, steadied?: number, recipe?: string, footworkRung?: number }} carrier
 * @returns {{ ground: boolean, sure: string, tilt: number, edge: number, seconds: number }}
 *   sure: why the carrier kept their feet ('' when they did not)
 */
export function fallOf(kind, { fed = 0, steadied = 0, recipe = '', footworkRung = 0 } = {}) {
  if (!GROUND_KINDS.has(kind)) return { ground: false, sure: '', tilt: 1, edge: 1, seconds: 0 };
  const sure = fed > 0 ? 'fed' : steadied > 0 ? 'steadied' : HEAVY.has(recipe) ? 'heavy' : footworkRung >= 2 ? 'footwork' : '';
  if (sure) return { ground: true, sure, tilt: 1, edge: 1, seconds: 0 };
  return { ground: true, sure: '', tilt: GROUND.tilt, edge: GROUND.edge, seconds: GROUND.seconds };
}
