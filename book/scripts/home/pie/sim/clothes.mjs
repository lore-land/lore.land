// @ts-check
/**
 * pie/sim/clothes.mjs — what is lent when the pie changes hands: one garment, one cause of tilting it guards against.
 *
 * With Setup's Clothes set to "Lent on", whoever hands the pie over lends the next carrier what they are wearing, and
 * it does one thing: each garment is cut for one family of tilts (tilt.mjs). So a carrier has two gifts at a time,
 * their own knack and what they were lent, and the two make a great many different carriers from a few parts.
 *
 * The figure in plain lines is one circle, one rectangle, four lines, two dots, always ink: nothing is ever drawn on
 * them. They carry what they were lent folded over an arm, and hand on the same thing, having nothing of their own.
 * When a garment comes back to whoever it belongs to it is home, and it carries a mark from the road.
 *
 * Pure: the game hands over; this says what is lent, what it does and what mark it brings back.
 */

/** @typedef {import('./tilt.mjs').Family} Family */
/** @typedef {{ of: string, name: string, short: string, guards: Family | 'edge', by: number, does: string, home: string }} Garment */

/**
 * of: whose it is. guards, by: the family of tilts it eases, and to what share; 'edge' is how much longer the edge of
 * a spill holds. does: what it is worth to the next carrier. home: said when it comes back.
 * @type {Readonly<Record<string, Readonly<Garment>>>}
 */
export const CLOTHES = Object.freeze({
  strap: Object.freeze({ of: 'porter', name: 'the porter’s strap', short: 'Strap', guards: 'knock', by: 0.8, does: 'Knocks tip the pie a fifth less.', home: 'The porter has the strap back.' }),
  waistcoat: Object.freeze({ of: 'clerk', name: 'the clerk’s waistcoat', short: 'Waistcoat', guards: 'hurry', by: 0.5, does: 'Hurried steps tip it half as far.', home: 'The clerk has the waistcoat back.' }),
  collar: Object.freeze({ of: 'genie', name: 'the Genie’s collar', short: 'Collar', guards: 'throw', by: 0, does: 'A throw on the move tips nothing.', home: 'The Genie has the collar back.' }),
  ruff: Object.freeze({ of: 'clown', name: 'the clown’s ruff', short: 'Ruff', guards: 'land', by: 0, does: 'Every landing is a light one.', home: 'The clown has the ruff back.' }),
  apron: Object.freeze({ of: 'washer', name: 'the washer-up’s apron', short: 'Apron', guards: 'slip', by: 0.3, does: 'Puddles and flour bags hardly tip it.', home: 'The washer-up has the apron back.' }),
  ribbon: Object.freeze({ of: 'santa', name: 'a length of parcel ribbon', short: 'Ribbon', guards: 'edge', by: 1.5, does: 'The edge of a spill holds half as long again.', home: 'The ribbon is back on its reel.' })
});
export const CLOTHES_IDS = Object.freeze(Object.keys(CLOTHES));

/** What a carrier wears of their own, or '' (the figure in plain lines). @param {string} carrierId */
export const ownOf = (carrierId) => CLOTHES_IDS.find((id) => CLOTHES[id].of === carrierId) || '';

/**
 * What passes at a hand-over.
 * @param {string} leaver who hands the pie on @param {string} comer who takes it @param {string} [worn] what the leaver had been lent
 * @returns {{ wear: string, home: string }} wear: what the next carrier has on now, ''; home: a garment that came back to its owner, ''
 */
export function lentAt(leaver, comer, worn = '') {
  const passes = ownOf(leaver) || (CLOTHES[worn] ? worn : '');
  if (CLOTHES[worn]?.of === comer) return { wear: ownOf(leaver), home: worn };
  if (!passes || CLOTHES[passes].of === comer) return { wear: '', home: passes && CLOTHES[passes].of === comer ? passes : '' };
  return { wear: passes, home: '' };
}

/** What is worn does to a family of tilts, as a multiple. @param {string} wear @param {string} family */
export const guardOf = (wear, family) => (CLOTHES[wear]?.guards === family ? CLOTHES[wear].by : 1);

/** How much longer the edge holds for what is worn. @param {string} wear */
export const edgeWith = (wear) => (CLOTHES[wear]?.guards === 'edge' ? CLOTHES[wear].by : 1);

/** The garment cut for a family of tilts, or ''. @param {string} family */
export const cutFor = (family) => CLOTHES_IDS.find((id) => CLOTHES[id].guards === family) || '';

/** The marks a garment can come back with: what the chapter had most of. @type {Readonly<Record<string, string>>} */
export const MARKS = Object.freeze({
  flour: 'a dusting of flour', berry: 'a boonberry stain', bone: 'a smear of boneberry', bane: 'one violet spot',
  furrow: 'a warm scorch', knock: 'a scuff', none: 'a crease'
});
/** The most marks a garment keeps to show; the oldest washes out. */
export const MARKS_KEPT = 5;

/** @param {readonly string[]} caught what the chapter's catches were @param {number} [knocks] */
export function markFrom(caught, knocks = 0) {
  /** @type {Record<string, number>} */
  const count = {};
  caught.forEach((c) => { if (Object.hasOwn(MARKS, c)) count[c] = (count[c] || 0) + 1; });
  if (knocks > 0) count.knock = knocks;
  const best = Object.entries(count).sort((a, b) => b[1] - a[1])[0];
  return best ? best[0] : 'none';
}

/** @typedef {{ worn: number, home: number, marks: string[] }} Worn */

/** The wardrobe as it is kept, read safely. @param {unknown} raw @returns {Record<string, Worn>} */
export function readWardrobe(raw) {
  /** @type {Record<string, Worn>} */
  const out = {};
  if (!raw || typeof raw !== 'object') return out;
  Object.entries(/** @type {Record<string, any>} */ (raw)).forEach(([id, w]) => {
    if (!Object.hasOwn(CLOTHES, id) || !w || typeof w !== 'object') return;
    const n = (/** @type {unknown} */ v) => Math.max(0, Math.min(9999, Math.floor(Number(v) || 0)));
    out[id] = { worn: n(w.worn), home: n(w.home), marks: (Array.isArray(w.marks) ? w.marks : []).filter((/** @type {string} */ m) => Object.hasOwn(MARKS, m)).slice(-MARKS_KEPT) };
  });
  return out;
}

/** The wardrobe after a garment is worn for a chapter. @param {Record<string, Worn>} wardrobe @param {string} id @param {string} mark @param {boolean} [home] */
export function wornFor(wardrobe, id, mark, home = false) {
  if (!Object.hasOwn(CLOTHES, id)) return wardrobe;
  const was = wardrobe[id] || { worn: 0, home: 0, marks: [] };
  return { ...wardrobe, [id]: { worn: was.worn + 1, home: was.home + (home ? 1 : 0), marks: [...was.marks, Object.hasOwn(MARKS, mark) ? mark : 'none'].slice(-MARKS_KEPT) } };
}
