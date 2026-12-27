// @ts-check
/**
 * pie/sim/tilt.mjs — why the pie tips. Every cause has a name, a family, and a way to do it better.
 *
 * The tilt used to be one number that forty places added to, so a carrier could see that the pie was tipping and not
 * why. Now everything that tips it says which cause it is: the plate shows it, the ear hears it (audio/answers.mjs),
 * the end of a carry says which family did most of it, and each garment (clothes.mjs) guards against one family.
 *
 * Pure: createTilt() is given the run, and is the only thing that moves run.wobble up or down by a cause.
 */

/** @typedef {'step' | 'hurry' | 'throw' | 'land' | 'slip' | 'knock' | 'meddle'} Family */

/** The families, how each is said, and how to tip it less. @type {Readonly<Record<Family, Readonly<{ name: string, better: string }>>>} */
export const FAMILIES = Object.freeze({
  step: Object.freeze({ name: 'steps', better: 'Every step tips the pie a little. Stand a moment and it settles.' }),
  hurry: Object.freeze({ name: 'hurried steps', better: 'Two steps close together tip it nearly twice as far as two apart. Leave a breath between them.' }),
  throw: Object.freeze({ name: 'throws on the move', better: 'Stand still until the pie is poised, then throw: a poised throw steadies it.' }),
  land: Object.freeze({ name: 'heavy landings', better: 'A hop over nothing lands heavily. A hop that clears something lands light.' }),
  slip: Object.freeze({ name: 'slips underfoot', better: 'Puddles and flour bags are low: hop them, or go round.' }),
  knock: Object.freeze({ name: 'knocks', better: 'A knock tips the pie away from what hit you. Step the way it leans, early, for double relief.' }),
  meddle: Object.freeze({ name: 'Mr. BaneWAP’s meddling', better: 'Every scheme has an off switch on the way through. Reach it and the meddling stops.' })
});

/** Each cause: its family, and the word that is shown as it happens ('' for one too small to say). @type {Readonly<Record<string, Readonly<{ of: Family, word: string }>>>} */
export const CAUSES_OF_TILT = Object.freeze({
  step: { of: 'step', word: '' },
  climb: { of: 'step', word: '' },
  hurry: { of: 'hurry', word: 'HURRIED' },
  bump: { of: 'step', word: 'NO ROOM' },
  reach: { of: 'throw', word: 'NOT READY YET' },
  throw: { of: 'throw', word: '' },
  plate: { of: 'throw', word: 'OFF THE PLATE' },
  leap: { of: 'land', word: '' },
  land: { of: 'land', word: 'LANDED HEAVILY' },
  autohop: { of: 'land', word: '' },
  puddle: { of: 'slip', word: 'SLID' },
  flour: { of: 'slip', word: '' },
  gust: { of: 'meddle', word: 'BLOWN' },
  tax: { of: 'meddle', word: 'TAXED' },
  flinch: { of: 'meddle', word: '' },
  knock: { of: 'knock', word: '' },
  anthill: { of: 'knock', word: 'BUMPED' },
  wonder: { of: 'step', word: '' },
  other: { of: 'step', word: '' }
});

/** @param {string} cause @returns {Family} */
export const familyOf = (cause) => (CAUSES_OF_TILT[cause] || CAUSES_OF_TILT.other).of;

/** A tip smaller than this is felt and not said. */
export const NOTICE = 0.045;

/**
 * @param {{ getRun: () => any, guard?: (family: Family) => number, onTip?: (tip: { cause: string, family: Family, from: number, to: number, dir: number }) => void,
 *   onSteady?: (steady: { cause: string, from: number, to: number }) => void }} deps
 * guard: what is worn does to a family (a multiple); onTip and onSteady: told of each, after it has happened
 */
export function createTilt({ getRun, guard = () => 1, onTip = () => {}, onSteady = () => {} }) {
  /**
   * Tip the pie. Returns how far it went.
   * @param {number} amount @param {string} cause @param {{ cap?: number }} [how] cap: how far past level this can take it
   */
  function tip(amount, cause, { cap = 1.2 } = {}) {
    const run = getRun();
    if (!run || !(amount > 0)) return 0;
    const family = familyOf(cause);
    const from = run.wobble;
    const eased = amount * guard(family);
    const to = Math.max(from, Math.min(cap, from + eased));
    run.wobble = to;
    const went = to - from;
    run.tips ||= {};
    run.tips[family] = (run.tips[family] || 0) + eased;
    if (went >= NOTICE) run.tipped = { cause, family, from, to, t: 0, dir: Math.sign(run.tiltDir || 0) };
    onTip({ cause, family, from, to, dir: Math.sign(run.tiltDir || 0) });
    return went;
  }
  /** Steady the pie, down to a floor. Returns how far it came back. @param {number} amount @param {string} [cause] @param {number} [floor] */
  function steady(amount, cause = '', floor = 0) {
    const run = getRun();
    if (!run || !(amount > 0)) return 0;
    const from = run.wobble;
    const to = Math.min(from, Math.max(floor, from - amount));
    run.wobble = to;
    if (from - to >= NOTICE) onSteady({ cause, from, to });
    return from - to;
  }
  return { tip, steady };
}

/**
 * What did most of the tipping in a carry that a carrier can do something about, for the end card: its name, its share
 * of that, and how to do better. A plain step is the price of going anywhere, so it is only said when there was hardly
 * anything else; past says that plain steps did more than what is named.
 * @param {Record<string, number>} [tips] @param {{ least?: number, share?: number, lead?: number }} [how] least: a carry too
 * level to remark on; share, lead: how far one family has to stand out from the rest
 */
export function heaviest(tips = {}, { least = 0.8, share = 0.25, lead = 1.15 } = {}) {
  const all = Object.entries(tips).filter(([k, v]) => Object.hasOwn(FAMILIES, k) && v > 0);
  const total = all.reduce((n, [, v]) => n + v, 0);
  if (total < least) return null;
  const steps = tips.step || 0;
  const rest = all.filter(([k]) => k !== 'step').sort((a, b) => b[1] - a[1]);
  const said = (/** @type {string} */ family, /** @type {number} */ of) => ({ family: /** @type {Family} */ (family), share: tips[family] / of, past: steps > tips[family], ...FAMILIES[/** @type {Family} */ (family)] });
  if (total - steps < total * 0.12) return said('step', total);
  const [top, next] = rest;
  if (top[1] / (total - steps) < share || (next && top[1] < next[1] * lead)) return null;
  return said(top[0], total - steps);
}

/**
 * Where the berry on the plate has rolled: -1 at the left lip, 0 in the middle, 1 at the right lip.
 * @param {number} wobble @param {number} tiltDir
 */
export const rolledTo = (wobble, tiltDir) => Math.max(-1, Math.min(1, wobble)) * Math.tanh((tiltDir || 0) * 3);
