// @ts-check
/**
 * pie/sim/ways.mjs — five things, five ways: how a thing is caught, and what that does to the pie.
 *
 * Five things go in the bowl (sequences.mjs says which, and in what order they make a recipe). There are also five
 * ways to catch one, and the road lends them (elements.mjs): hop something low and you hold a toss; an arrow, a vane
 * or a slide on frost lends a turn; a slow beaver lends its slowness; a hop at its very top is in time; and a pie
 * held still and level is held. A way stays in the hands a few seconds and goes with the next thing caught, or the
 * next slice thrown. At most two are held at once, so there is never more to remember than two hands.
 *
 * The one rule is that how a pie is made is how it flies. A recipe keeps the ways its catches were made in: a tossed
 * jam's slices leave high, a turned one's bend toward a face, a slow one lasts longer, one made in time is ready again
 * sooner, one held level flies truer. So eight recipes and five ways come to a great many different pies, from ten
 * things to learn.
 *
 * What it pays: a catch pays a little of its own kind for each way it was made in, more for two at once, and less each
 * time the same pairing is used again in a carry, so variety is worth more than a habit. The first time a thing is
 * ever caught in a way the pairing is stamped on the grid; a whole line of the grid is worth something for good.
 *
 * Pure: the game catches and throws; this holds the ways, the names and the sums.
 */
import { INGREDIENTS } from './sequences.mjs';

/** @typedef {'held' | 'toss' | 'turn' | 'slow' | 'time'} Way */
/** @typedef {{ id: Way, t: number, of: number }} InHand  t: seconds left; of: how long it was given */

/**
 * word: before the name of a pie ("tossed jam"), but 'in time' goes after. mark: beside the bowl's own marks.
 * hold: seconds in the hands. from, does: for the guide and the grid.
 * @type {Readonly<Record<Way, Readonly<{ word: string, mark: string, hold: number, from: string, does: string }>>>}
 */
export const WAYS = Object.freeze({
  held: Object.freeze({ word: 'held', mark: '=', hold: 0, from: 'a pie held still and level', does: 'flies truer' }),
  toss: Object.freeze({ word: 'tossed', mark: '^', hold: 3.4, from: 'a hop over something low', does: 'leaves high, over what is next' }),
  turn: Object.freeze({ word: 'turned', mark: '~', hold: 3.4, from: 'an arrow, a vane or a slide on frost', does: 'bends toward a face' }),
  slow: Object.freeze({ word: 'slow', mark: '…', hold: 5, from: 'a slow beaver', does: 'is bigger, and lasts' }),
  time: Object.freeze({ word: 'in time', mark: '♪', hold: 3, from: 'a hop at its very top', does: 'is ready again sooner' })
});
export const WAY_IDS = Object.freeze(/** @type {Way[]} */ (Object.keys(WAYS)));
export const THING_IDS = Object.freeze(Object.keys(INGREDIENTS));

/** Two hands. */
export const HANDS = 2;

/** @param {unknown} id @returns {id is Way} */
export const isWay = (id) => typeof id === 'string' && Object.hasOwn(WAYS, id);

/**
 * The hands after one more way is lent. The same way again is only held afresh; a third puts down the oldest.
 * @param {readonly InHand[]} hands @param {string} id @param {{ stay?: number, seconds?: number }} [how] stay: a multiple
 * of the way's own time; seconds: a time of its own (a beaver's slowness lasts as long as it does)
 * @returns {InHand[]}
 */
export function takeUp(hands, id, { stay = 1, seconds = 0 } = {}) {
  if (!isWay(id) || !WAYS[id].hold) return [...hands];
  const t = seconds > 0 ? seconds : WAYS[id].hold * stay;
  return [{ id, t, of: t }, ...hands.filter((h) => h.id !== id)].slice(0, HANDS);
}

/** The hands a moment later. @param {readonly InHand[]} hands @param {number} dt @returns {InHand[]} */
export const tickHands = (hands, dt) => hands.map((h) => ({ ...h, t: h.t - dt })).filter((h) => h.t > 0);

/**
 * The ways the next catch or slice goes with, in the order they are said. Using them empties the hands.
 * @param {readonly InHand[]} hands @param {{ poised?: boolean }} [now] @returns {Way[]}
 */
export function waysNow(hands, { poised = false } = {}) {
  const ids = hands.map((h) => h.id);
  if (poised) ids.push('held');
  return WAY_IDS.filter((id) => ids.includes(id));
}

/** Each way once, in the order they are said. @param {ReadonlyArray<readonly string[]>} lists @returns {Way[]} */
export const together = (lists) => WAY_IDS.filter((id) => lists.some((list) => list.includes(id)));

/** The order the words go in before a name. */
const BEFORE = Object.freeze(/** @type {Way[]} */ (['slow', 'held', 'turn', 'toss']));

/** A pie's name with the ways it was made in: "slow tossed set jam in time". @param {string} name @param {readonly string[]} ways */
export function nameWith(name, ways) {
  const before = BEFORE.filter((id) => ways.includes(id)).map((id) => WAYS[id].word);
  return [...before, name, ...(ways.includes('time') ? [WAYS.time.word] : [])].join(' ');
}

/** The marks of some ways, for a bubble or a ticket. @param {readonly string[]} ways */
export const waysMarks = (ways) => ways.filter(isWay).map((id) => WAYS[id].mark).join('');

/* ─── The grid: five things down, five ways across ─── */

/** @param {string} thing @param {string} way */
export const pairId = (thing, way) => `${thing}:${way}`;
export const PAIRS = Object.freeze(THING_IDS.flatMap((thing) => WAY_IDS.map((way) => pairId(thing, way))));

/**
 * The grid as it stands: what is stamped, and which whole lines are done.
 * @param {Record<string, number>} [kept] how often each pairing has been made
 */
export function gridOf(kept = {}) {
  const has = (/** @type {string} */ thing, /** @type {string} */ way) => (kept[pairId(thing, way)] || 0) > 0;
  const things = THING_IDS.filter((thing) => WAY_IDS.every((way) => has(thing, way)));
  const ways = WAY_IDS.filter((way) => THING_IDS.every((thing) => has(thing, way)));
  return { made: PAIRS.filter((id) => (kept[id] || 0) > 0).length, of: PAIRS.length, things, ways };
}

/** A thing caught in every way pays this much more; a way that has caught every thing stays in the hands this much longer. */
export const LINE = Object.freeze({ thing: 1.25, way: 1.5 });

/* ─── What a catch pays ─── */

/** What a pairing is worth the first time in a carry, and each time after. */
export const FRESH = Object.freeze([1, 0.7, 0.5, 0.35, 0.25]);
/** @param {number} times already made this carry */
export const freshness = (times) => FRESH[Math.min(FRESH.length - 1, Math.max(0, Math.floor(times) || 0))];

/** What each thing gives a little more of when it is caught in a way: its own kind of help. */
const OWN = Object.freeze(/** @type {Record<string, Partial<Record<'crust' | 'filling' | 'slice' | 'steady' | 'heart', number>>>} */ ({
  flour: { crust: 0.07 },
  berry: { filling: 0.07 },
  bone: { crust: 0.035, filling: 0.035, heart: 0.02 },
  bane: { slice: 0.3 },
  furrow: { steady: 0.09 }
}));

/** Two ways at once are worth more than the two apart. */
export const BOTH = 1.3;

/**
 * What one catch pays for how it was made, over what the thing gives anyway.
 * @param {string} thing @param {readonly string[]} ways @param {{ seen?: Record<string, number>, kept?: Record<string, number> }} [books]
 * seen: this carry's pairings; kept: every carry's
 */
export function catchPays(thing, ways, { seen = {}, kept = {} } = {}) {
  const pays = { crust: 0, filling: 0, slice: 0, steady: 0, heart: 0 };
  const own = OWN[thing];
  const used = ways.filter(isWay);
  const pairs = own ? used.map((way) => pairId(thing, way)) : [];
  if (!own || !pairs.length) return { ...pays, pairs: [], fresh: [] };
  const line = gridOf(kept).things.includes(thing) ? LINE.thing : 1;
  const worth = pairs.reduce((sum, id) => sum + freshness(seen[id] || 0), 0) * (pairs.length > 1 ? BOTH : 1) * line;
  (/** @type {Array<keyof typeof pays>} */ (Object.keys(own))).forEach((k) => { pays[k] = Number(((own[k] || 0) * worth).toFixed(4)); });
  return { ...pays, pairs, fresh: pairs.filter((id) => !(kept[id] > 0)) };
}

/** How long a way stays in the hands for someone who has caught every thing in it. @param {string} way @param {Record<string, number>} [kept] */
export const stayOf = (way, kept = {}) => (gridOf(kept).ways.includes(/** @type {Way} */ (way)) ? LINE.way : 1);

/* ─── How a pie flies ─── */

/** What the ways a pie was made in do to one slice of it. @param {readonly string[]} ways */
export function sliceOf(ways) {
  const has = (/** @type {Way} */ way) => ways.includes(way);
  return {
    /** Pixels it flies over what stands in the lanes. */
    loft: has('toss') ? 120 : 0,
    /** Whether it bends toward a face. */
    bends: has('turn'),
    size: has('slow') ? 1.18 : 1,
    speed: has('slow') ? 0.9 : 1,
    /** How much of the next slice is ready at once. */
    ready: has('time') ? 0.35 : 0,
    /** Added to the width of a true line, in pixels. */
    truer: has('held') ? 4 : 0
  };
}

/** A recipe's slices: one more for each way it was made in, and another for a slow one. @param {number} charges @param {readonly string[]} ways */
export const chargesWith = (charges, ways) => charges + ways.filter(isWay).length + (ways.includes('slow') ? 1 : 0);

/* ─── What a clown asks for: its own kind of pie (tastes.mjs), and now and then a way as well ─── */

/** How much more a slice fills when it comes the way the ticket asks. */
export const ASKED = 1.4;
/** How often a clown asks for a way. */
export const ASKS = 0.34;
/** The ways a ticket can ask for, the ones met oftenest first. */
const ASKABLE = Object.freeze(/** @type {Array<[Way, number]>} */ ([['toss', 0.34], ['turn', 0.28], ['held', 0.2], ['time', 0.1], ['slow', 0.08]]));

/** A way for a clown's ticket, or ''. @param {() => number} rand @param {(way: Way) => boolean} [here] whether the road lends it here @returns {Way | ''} */
export function askFor(rand, here = () => true) {
  if (rand() >= ASKS) return '';
  const open = ASKABLE.filter(([way]) => here(way));
  let r = rand() * open.reduce((n, [, w]) => n + w, 0);
  for (const [way, w] of open) { r -= w; if (r <= 0) return way; }
  return open[0]?.[0] || '';
}

/** The bowl's ways after a catch: one list for each thing still in the bowl. @param {ReadonlyArray<readonly string[]>} was @param {readonly string[]} caught @param {number} left how many things the bowl holds now */
export const bowlWays = (was, caught, left) => (left > 0 ? [...was, caught].slice(-left).map((list) => [...list]) : []);

/** How a made recipe was made: the ways of its own catches, the last of them this one. @param {ReadonlyArray<readonly string[]>} was @param {readonly string[]} caught @param {number} length the recipe's */
export const madeWays = (was, caught, length) => together([...was, caught].slice(-Math.max(1, length)));
