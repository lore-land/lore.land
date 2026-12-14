// @ts-check
/**
 * pie/sim/heart.mjs — how the one under the hat feels about the carry, and the edge of the spill.
 *
 * Heart is the carrier's contentment, 0 to 1, from a middling 0.5 at the start of a carry. Kind and deft things
 * raise it (a clown satisfied, a wonder kept, a tilt caught, a hop in time); a knock lowers it; left alone it drifts
 * back toward the middle. A content carrier has steadier hands: the pie settles faster, a step jostles it less, and
 * at the edge of a spill there is longer to catch it. It shows on their face, and in the ring at their feet.
 *
 * The edge: a pie tilted all the way does not spill at once. It teeters, and the world slows, for as long as the
 * carrier's heart allows; a step toward the lean catches it at the edge. A step the other way, a knock, or the
 * moment running out, and it spills. Once caught, the edge needs a while before it will hold again.
 *
 * Pure: the game counts and draws; this holds the numbers.
 */

export const HEART = Object.freeze({
  start: 0.5,
  /** Per second, back toward the start. */
  drift: 0.012,
  /** How long the edge needs, after a catch, before it will hold again (seconds). */
  edgeCool: 9,
  /** Where a caught pie is set down, and the grace after. */
  caughtAt: 0.7,
  caughtGrace: 0.6,
  /** How much the world slows while the pie teeters. */
  teeterSlow: 0.45
});

/** What each event of the carry does to the heart. Events the lanes already raise (lean in pie-game.mjs). */
export const HEART_EVENTS = Object.freeze({
  satisfied: 0.1, kept: 0.1, caught: 0.06, edge_caught: 0.12, in_time: 0.05, perfect: 0.05, hop_clear: 0.02,
  pollinated: 0.04, chorus: 0.08, phrase: 0.06, boof: 0.08, egg: 0.15, shared: 0.06, deft: 0.03, foiled: 0.08,
  knocked: -0.12, boxed: -0.04, flinched: -0.05
});

const clamp01 = (/** @type {number} */ v) => Math.max(0, Math.min(1, v));

/** The heart after an event, n times. @param {number} h @param {string} event @param {number} [n] */
export const heartAfter = (h, event, n = 1) => clamp01(h + (HEART_EVENTS[/** @type {keyof typeof HEART_EVENTS} */ (event)] || 0) * n);

/** The heart after dt seconds untouched: a little way back toward the middle. @param {number} h @param {number} dt */
export function heartDrift(h, dt) {
  const d = HEART.start - h;
  const step = HEART.drift * dt;
  return Math.abs(d) <= step ? HEART.start : h + Math.sign(d) * step;
}

/** What the heart does to the hands. @param {number} h */
export function handsOf(h) {
  const k = clamp01(h);
  return {
    /** The pie's settling rate, as a multiple. */
    settle: 0.9 + 0.25 * k,
    /** A step's jostle, as a multiple. */
    jostle: 1.1 - 0.2 * k,
    /** Seconds the edge holds. */
    teeter: 0.35 + 0.5 * k
  };
}

/** The face the heart wears when nothing else is happening. @param {number} h */
export const moodOfHeart = (h) => (h >= 0.78 ? 'glad' : h <= 0.18 ? 'worried' : 'calm');

/**
 * Whether the edge will hold now. @param {{ cool?: number, spilling?: boolean }} at
 */
export const edgeHolds = ({ cool = 0, spilling = false } = {}) => !spilling && cool <= 0;

/**
 * A step taken while the pie teeters: toward the lean catches it; away, or with no lean to read, it falls.
 * @param {number} dir @param {number} tiltDir
 * @returns {'caught' | 'fell'}
 */
export const stepAtEdge = (dir, tiltDir) => (Math.sign(dir) !== 0 && Math.sign(dir) === Math.sign(tiltDir) ? 'caught' : 'fell');

/**
 * The same lean drives the plate, the prompt and the reward. At a wall an
 * ordinary outward lean needs rest. The last-chance edge turns it inward.
 * @param {{lane:number, wobble:number, tiltDir:number, teeter?:unknown}} run
 * @param {number} lanes
 */
export function catchPlan(run, lanes) {
  const strength = Math.abs(run.tiltDir);
  const dir = Math.sign(run.tiltDir);
  const room = run.lane + dir >= 0 && run.lane + dir < lanes;
  const active = room && dir && (run.teeter || (run.wobble >= 0.24 && strength >= 0.3));
  const quick = Boolean(active && !run.teeter && run.wobble >= 0.34 && strength >= 0.42);
  return { dir: active ? dir : 0, quick, relief: quick ? 0.28 : 0.14 };
}
