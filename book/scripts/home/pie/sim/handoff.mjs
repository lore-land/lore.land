// @ts-check
/**
 * pie/sim/handoff.mjs — how the pie is handed on: two people, one plate, and a moment when both of them have it.
 *
 * The next carrier comes in from the side, takes hold, and for a beat there are four hands on the plate; then the hat
 * goes over, and the first walks off the other way with nothing to carry. The pie itself never leaves its place, so
 * whoever is playing never loses it. A pie handed over level is a clean pass, and settles altogether; one handed over
 * tipping is caught between them, and is half as tipped as it was. Neither is ever worse than not passing it.
 *
 * With Setup's hat set to "You choose", people wait by the door of each chapter with their hands out. Step into one's
 * lane and the pie is theirs to carry; walk by, and the hat stays where it is.
 *
 * Pure: the game moves people; this says where they are in the pass, and how it went.
 */

export const PASS = Object.freeze({
  /** Seconds the whole of it takes, walked. */
  secs: 1.5,
  /** When both have hold of the plate, and when the first lets go (shares of the whole). */
  meet: 0.36,
  part: 0.6,
  /** A pie no more tipped than this when it changes hands is a clean pass. */
  level: 0.28,
  /** How far apart they stand with four hands on the plate. */
  close: 13
});

const smooth = (/** @type {number} */ u) => { const k = Math.max(0, Math.min(1, u)); return k * k * (3 - 2 * k); };

/**
 * Where everyone is at a share of the pass.
 * @param {number} u 0 to 1 @param {number} side the side the next carrier comes from, -1 or 1 @param {number} span how far off they start and end
 * @param {boolean} [still] reduced motion: they stand side by side and fade, and nobody walks
 */
export function passAt(u, side, span, still = false) {
  const s = side < 0 ? -1 : 1;
  const k = Math.max(0, Math.min(1, u));
  const { meet, part, close } = PASS;
  const hold = k < meet ? 'first' : k < part ? 'both' : 'next';
  if (still) {
    const over = smooth((k - meet) / (part - meet));
    return { hold, first: { dx: k < part ? -s * close : -s * close, alpha: k < part ? 1 : 1 - smooth((k - part) / (1 - part)), arm: k < part }, next: { dx: k < part ? s * close : 0, alpha: smooth(k / meet), arm: k >= meet }, hat: over };
  }
  const come = smooth(k / meet);
  const go = smooth((k - part) / (1 - part));
  // The first makes room as the next arrives; when they let go the next steps into their place.
  const firstX = k < part ? -s * close * smooth((k - meet * 0.5) / (meet * 0.5)) : -s * (close + (span - close) * go);
  const nextX = k < meet ? s * (span - (span - close) * come) : k < part ? s * close : s * close * (1 - smooth((k - part) / 0.18));
  return {
    hold,
    first: { dx: firstX, alpha: k < part ? 1 : 1 - Math.max(0, (go - 0.55) / 0.45), arm: k < part },
    next: { dx: nextX, alpha: Math.min(1, k / 0.12), arm: k >= meet * 0.75 },
    hat: smooth((k - meet) / (part - meet))
  };
}

/** How the pass went: level enough to be clean, or caught between them. @param {number} wobble */
export const passed = (wobble) => (wobble <= PASS.level
  ? { clean: true, wobble: 0, slice: 1 }
  : { clean: false, wobble: wobble * 0.5, slice: 0 });

/**
 * Who waits by the door: two people, not the one carrying, not the same one twice, and someone not seen lately first.
 * @template {{ id: string, weight: number }} C
 * @param {readonly C[]} everyone @param {string} carrying @param {readonly string[]} lately the last few who carried @param {() => number} rand @param {number} [n]
 * @returns {C[]}
 */
export function whoWaits(everyone, carrying, lately, rand, n = 2) {
  const pool = everyone.filter((c) => c.id !== carrying);
  /** @type {C[]} */
  const out = [];
  while (out.length < n && out.length < pool.length) {
    const left = pool.filter((c) => !out.includes(c));
    const weights = left.map((c) => c.weight * (lately.includes(c.id) ? 0.35 : 1));
    let r = rand() * weights.reduce((a, b) => a + b, 0);
    let at = left.length - 1;
    for (let i = 0; i < left.length; i += 1) { r -= weights[i]; if (r <= 0) { at = i; break; } }
    out.push(left[at]);
  }
  return out;
}

/** The lanes people wait in: never the carrier's own (a hand-over is a step taken), one on each side where there are two sides, the nearest first. @param {number} lane @param {number} lanes @param {number} n @param {() => number} rand */
export function whereTheyWait(lane, lanes, n, rand) {
  const open = [...Array(lanes).keys()].filter((l) => l !== lane);
  // The nearest first on each side, so both can be reached with a step or two.
  const left = open.filter((l) => l < lane).reverse();
  const right = open.filter((l) => l > lane);
  const order = [];
  const sides = rand() < 0.5 ? [left, right] : [right, left];
  while (sides[0].length || sides[1].length) sides.forEach((s) => { const l = s.shift(); if (l != null) order.push(l); });
  return order.slice(0, n);
}
