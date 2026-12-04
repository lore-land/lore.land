// @ts-check
/**
 * pie/sim/garden.mjs — the garden in the lanes: ants plant, pollen dusts, bees carry it, and a sprout ripens by what
 * was done on the way to it.
 *
 * A torch-ant column runs up the lanes ahead of the carrier and plants a sprout (canon: the ants roll boonberries home
 * and keep them under the snow). The sprout grows as the road brings it down. Pollinated by then, it ripens into a
 * boonberry, which foresees; left alone, a baneberry, which foretells. One object, two signs, decided by play.
 *
 * Pollen lies in a lane like flour. Walk into it and the carrier is dusted for a few seconds: dusted, whatever sprout
 * the carrier passes close to is pollinated, and bees come to the pollen (they mostly want jazz, so under the jazz
 * feel they come in greater numbers and stay longer), flying ahead to the sprouts the carrier cannot reach. Three
 * sprouts in one dusting is the bees taking a chorus.
 *
 * Pure: the game spawns, moves and draws; this holds the numbers and the decisions. Nobody speaks.
 */

/** @typedef {{ x: number, y: number, pollinated?: boolean, ripe?: boolean }} Sprout */
/** @typedef {{ x: number, y: number, target: Sprout | null, t: number, done?: boolean }} Bee */

export const GARDEN = Object.freeze({
  /** Seconds a dusting lasts, and how many more under the jazz feel. */
  dusted: 6,
  jazzDusted: 2.5,
  /** Bees that come to a dusting, and how many more under the jazz feel. */
  bees: 2,
  jazzBees: 2,
  /** How close a dusted carrier must come to a sprout to pollinate it: lanes across, and px ahead up the road.
   * The reach runs further than the ripening point, so a sprout can be tended all the way down to it. */
  reachX: 1.25,
  reachY: 170,
  /** Where a sprout ripens: px above the carrier's feet, just before it reaches the pie. */
  ripensAt: 80,
  /** How far ahead (px up the road from the carrier) the ants plant, and how fast they run. */
  plantAhead: 300,
  antSpeed: 260,
  /** Seconds between plantings, as a range; drills and the chapter shorten it. */
  plantEvery: [7, 12],
  /** Sprouts pollinated in one dusting that make a chorus. */
  chorus: 3,
  /** Bee speed in px a second, and how close a bee must come to pollinate. */
  beeSpeed: 210,
  beeReach: 14
});

/** How grown a sprout is as it comes down the road: 0 just planted, 1 ripe. @param {number} y @param {number} carrierY */
export const growthOf = (y, carrierY) => {
  const planted = carrierY - GARDEN.plantAhead;
  const ripe = carrierY - GARDEN.ripensAt;
  return Math.max(0, Math.min(1, (y - planted) / Math.max(1, ripe - planted)));
};

/** What a sprout becomes when it ripens. @param {Sprout} sprout @returns {'berry' | 'baneberry'} */
export const ripensInto = (sprout) => (sprout.pollinated ? 'berry' : 'baneberry');

/**
 * Whether a dusted carrier pollinates a sprout from where it stands.
 * @param {Sprout} sprout @param {{ x: number, y: number, dusted: number, laneW: number }} carrier
 */
export function pollinates(sprout, { x, y, dusted, laneW }) {
  if (sprout.pollinated || sprout.ripe || !(dusted > 0)) return false;
  return Math.abs(sprout.x - x) <= laneW * GARDEN.reachX && sprout.y < y + 20 && y - sprout.y <= GARDEN.reachY;
}

/** How long a dusting lasts and how many bees come. @param {{ jazz?: boolean, rung?: number }} [at] */
export function dusting({ jazz = false, rung = 0 } = {}) {
  return {
    seconds: GARDEN.dusted + (jazz ? GARDEN.jazzDusted : 0) + Math.max(0, rung - 1),
    bees: GARDEN.bees + (jazz ? GARDEN.jazzBees : 0)
  };
}

/**
 * The sprout a bee goes for: the nearest one not yet pollinated, still growing, and not already someone's.
 * @param {Bee} bee @param {Sprout[]} sprouts @param {Bee[]} [others]
 */
export function beeTarget(bee, sprouts, others = []) {
  const taken = new Set(others.filter((b) => b !== bee && b.target).map((b) => b.target));
  let best = null;
  let bestD = Infinity;
  for (const s of sprouts) {
    if (s.pollinated || s.ripe || taken.has(s)) continue;
    const d = Math.hypot(s.x - bee.x, s.y - bee.y);
    if (d < bestD) { best = s; bestD = d; }
  }
  return best;
}

/**
 * One step of a bee: toward its sprout (which keeps coming down the road), or circling the carrier while there is
 * none. Returns the sprout it pollinated this step, if any.
 * @param {Bee} bee @param {number} dt @param {{ sprouts: Sprout[], bees: Bee[], home: { x: number, y: number } }} at
 * @returns {Sprout | null}
 */
export function beeStep(bee, dt, { sprouts, bees, home }) {
  bee.t += dt;
  if (!bee.target || bee.target.pollinated || bee.target.ripe) bee.target = beeTarget(bee, sprouts, bees);
  const goal = bee.target ? { x: bee.target.x, y: bee.target.y - 6 } : { x: home.x + Math.cos(bee.t * 3) * 26, y: home.y - 40 + Math.sin(bee.t * 4) * 10 };
  const dx = goal.x - bee.x;
  const dy = goal.y - bee.y;
  const d = Math.hypot(dx, dy);
  const step = Math.min(d, GARDEN.beeSpeed * dt);
  if (d > 0) {
    bee.x += (dx / d) * step + Math.sin(bee.t * 17) * 0.6;
    bee.y += (dy / d) * step;
  }
  if (bee.target && Math.hypot(bee.target.x - bee.x, bee.target.y - 6 - bee.y) <= GARDEN.beeReach) {
    const done = bee.target;
    done.pollinated = true;
    bee.target = null;
    return done;
  }
  return null;
}

/** Seconds until the next planting. @param {number} rand in [0, 1) @param {{ drill?: boolean, scene?: string }} [at] */
export function nextPlanting(rand, { drill = false, scene = '' } = {}) {
  const [lo, hi] = GARDEN.plantEvery;
  const k = (drill ? 0.55 : 1) * (scene === 'field' || scene === 'table' ? 0.8 : 1);
  return (lo + (hi - lo) * Math.max(0, Math.min(1, rand))) * k;
}

/** How often a pile of pollen comes up in a row, by place: fields and gardens most, courts least. */
export const POLLEN_ODDS = Object.freeze({ field: 0.1, gate: 0.04, lanes: 0.05, plaza: 0.07, court: 0.03, table: 0.06 });
