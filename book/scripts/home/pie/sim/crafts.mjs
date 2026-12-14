// @ts-check
/**
 * pie/sim/crafts.mjs — what a player practises, why, and what the road asks of them.
 *
 * Six crafts, each a dimension of play that someone in the book already practises. The reason to practise one is
 * theirs: the porter stands at the gate in every storm, the feast clerk is always halfway to the next thing, the Genie
 * prices exactly, the torch-ants keep the streets lit, the jazz-geese keep uneven time, and a clown takes a pie in the
 * face as a kindness. Practice counts in every carry; with Setup's Practice set to grow, each rung reached also lends
 * the carry a little of the teacher's knack.
 *
 * A drill bends the road toward one craft for a visit. A dare is one thing a chapter asks, drawn from the chapter's
 * own place, and kept on that chapter when done.
 *
 * Pure: the game counts and applies; this holds the table, the rungs, the drills and the dares.
 */

/** @typedef {'poise' | 'aim' | 'footwork' | 'garden' | 'rhythm' | 'kindness'} CraftId */
/** @typedef {{ id: CraftId, name: string, teacher: string, event: string, why: string, practise: string, perks: [string, string] }} Craft */
/** @typedef {{ id: string, craft: CraftId, need: number, counts: string, says: string, fails?: string }} Dare */

/** Practice climbs four rungs; the counts to reach each. */
export const RUNGS = Object.freeze([0, 8, 30, 90]);
export const RUNG_NAMES = Object.freeze(['Untried', 'Apprentice', 'Journeyed', 'Kept']);

/** @type {ReadonlyArray<Craft>} */
export const CRAFTS = Object.freeze([
  { id: 'poise', name: 'Poise', teacher: 'porter', event: 'poised_throw',
    why: 'The porter holds the parcel gate through every storm in Fifteen. Steadiness is learned by standing still on purpose.',
    practise: 'Throw while the pie is poised: hold your lane a breath first.',
    perks: ['The pie poises a little sooner.', 'The pie poises sooner still, and a poised throw readies the next slice faster.'] },
  { id: 'aim', name: 'Aim', teacher: 'genie', event: 'perfect',
    why: 'The Genie, off-season, prices everything to the coin. A Perfect throw is a price paid exactly.',
    practise: 'Throw Perfect: dead centre, off a wall, off the glass, or off a ramp.',
    perks: ['The gold window opens a little wider.', 'The gold window opens wider still.'] },
  { id: 'footwork', name: 'Footwork', teacher: 'clerk', event: 'hop_clear',
    why: 'A feast clerk is always halfway to the next thing. Quick feet are a habit of being already on the way.',
    practise: 'Hop clean over low things; chain hops for the high one.',
    perks: ['12% longer to chain hops. Quick steps wobble 15% less.', '25% longer to chain hops. Quick steps wobble 30% less. Clean hops steady the pie.'] },
  { id: 'garden', name: 'Gardening', teacher: 'ants', event: 'pollinated',
    why: 'The torch-ants keep lit streets under the berry roots all winter. A garden is kept by small, regular visits.',
    practise: 'Walk through pollen, then pass close to the ants’ sprouts before they ripen.',
    perks: ['A dusting lasts a second longer.', 'A dusting lasts two seconds longer, and draws one more bee.'] },
  { id: 'rhythm', name: 'Rhythm', teacher: 'boof', event: 'in_time',
    why: 'Boof stops with one paw raised for the jazz-geese, who honk a little behind where a sensible goose would. Time is something you listen for.',
    practise: 'Hop so the thing passes under you at the top of the hop, in time.',
    perks: ['A hop in time steadies the pie a little.', 'A hop in time steadies it more, and readies a slice.'] },
  { id: 'kindness', name: 'Kindness', teacher: 'clown', event: 'satisfied',
    why: 'A clown wants exactly what is about to happen to them. A pie in the face, done right, is a kindness.',
    practise: 'Satisfy clowns: fill every pip over their heads.',
    perks: ['A satisfied clown tosses back a little more.', 'More again, and a combo steadies the pie further.'] }
]);

export const CRAFT_IDS = Object.freeze(CRAFTS.map((c) => c.id));
/** @param {string} id */
export const craftById = (id) => CRAFTS.find((c) => c.id === id) || null;
/** The craft an event counts toward, if any. @param {string} event */
export const craftOfEvent = (event) => CRAFTS.find((c) => c.event === event)?.id || null;

/** The rung a count has reached, 0 to 3. @param {number} n */
export function rungOf(n) {
  let r = 0;
  RUNGS.forEach((need, i) => { if ((Number(n) || 0) >= need) r = i; });
  return r;
}

/** Where a count stands: its rung, the next rung's need, and the share of the way there. @param {number} n */
export function standingOf(n) {
  const count = Math.max(0, Number(n) || 0);
  const rung = rungOf(count);
  const next = RUNGS[rung + 1];
  const from = RUNGS[rung];
  return { count, rung, name: RUNG_NAMES[rung], next: next ?? null, share: next == null ? 1 : (count - from) / (next - from) };
}

/**
 * The perks practice lends, as numbers the game reads. With growth off every number is the plain one.
 * @param {Record<string, number>} counts @param {{ grows?: boolean }} [opts]
 */
export function perksOf(counts = {}, { grows = true } = {}) {
  const r = (/** @type {CraftId} */ id) => (grows ? rungOf(counts[id] || 0) : 0);
  const step = (/** @type {CraftId} */ id, /** @type {number} */ a, /** @type {number} */ b) => (r(id) >= 3 ? b : r(id) >= 2 ? a : 0);
  return {
    poiseNeed: 1 - step('poise', 0.08, 0.16),
    poisedSlice: step('poise', 0, 0.15),
    goldWindow: step('aim', 1, 2),
    rushFactor: 1 - step('footwork', 0.15, 0.30),
    chainWindow: 1 + step('footwork', 0.12, 0.25),
    hopSteady: step('footwork', 0, 0.04),
    dustSeconds: step('garden', 1, 2),
    extraBee: step('garden', 0, 1),
    inTimeSteady: step('rhythm', 0.04, 0.08),
    inTimeSlice: step('rhythm', 0, 0.2),
    tossBack: step('kindness', 0.03, 0.06),
    comboSteady: step('kindness', 0, 0.05)
  };
}

/* ─── Drills: a visit's road bent toward one craft ─── */

/**
 * How a drill weights what the road brings, by kind, and how busy the road is overall.
 * @type {Readonly<Record<string, { busy: number, more: Readonly<Record<string, number>>, garden?: boolean }>>}
 */
export const DRILLS = Object.freeze({
  none: { busy: 1, more: {} },
  poise: { busy: 0.75, more: { clown: 1.8 } },
  aim: { busy: 0.9, more: { clown: 2.2, pane: 1.6, pile: 1.6, post: 1.3 } },
  footwork: { busy: 1.1, more: { stone: 1.6, hole: 1.6, snail: 1.5, spool: 1.5, ditch: 1.8, banner: 1.5 } },
  garden: { busy: 0.85, more: { pollen: 2.6 }, garden: true },
  rhythm: { busy: 1, more: { stone: 1.4, hole: 1.4, spool: 1.3, snail: 1.3 } },
  kindness: { busy: 0.85, more: { clown: 2.6 } }
});
/** @param {string} drill @param {string} kind */
export const drillWeight = (drill, kind) => DRILLS[drill]?.more?.[kind] ?? 1;

/* ─── Dares: one thing a chapter asks ─── */

/** @type {Readonly<Record<string, ReadonlyArray<Dare>>>} */
const DARES_BY_PLACE = Object.freeze({
  field: [
    { id: 'field_garden', craft: 'garden', need: 2, counts: 'pollinated', says: 'Pollinate two of the ants’ sprouts before they ripen.' },
    { id: 'field_hops', craft: 'footwork', need: 5, counts: 'hop_clear', says: 'Hop clean over five low things in the furrows.' }
  ],
  gate: [
    { id: 'gate_poise', craft: 'poise', need: 3, counts: 'poised_throw', says: 'Three poised throws at the parcel gate, the porter’s way.' },
    { id: 'gate_steady', craft: 'poise', need: 0, counts: 'knocked', says: 'Through the gate without a knock for forty cobbles.', fails: 'knocked' }
  ],
  lanes: [
    { id: 'lanes_aim', craft: 'aim', need: 3, counts: 'perfect', says: 'Three Perfect throws in the lanes that curve for everyone.' },
    { id: 'lanes_time', craft: 'rhythm', need: 3, counts: 'in_time', says: 'Three hops in time, on the cobbles.' }
  ],
  plaza: [
    { id: 'plaza_kind', craft: 'kindness', need: 4, counts: 'satisfied', says: 'Send four clowns home from the plaza satisfied.' },
    { id: 'plaza_aim', craft: 'aim', need: 2, counts: 'perfect', says: 'Two Perfect throws while the pie holds court.' }
  ],
  court: [
    { id: 'court_steady', craft: 'poise', need: 0, counts: 'knocked', says: 'Through the rented court without a knock for forty cobbles.', fails: 'knocked' },
    { id: 'court_time', craft: 'rhythm', need: 3, counts: 'in_time', says: 'Three hops in time on the court’s flagstones.' }
  ],
  table: [
    { id: 'table_kind', craft: 'kindness', need: 3, counts: 'satisfied', says: 'Three clowns satisfied at the long table.' },
    { id: 'table_garden', craft: 'garden', need: 2, counts: 'pollinated', says: 'Pollinate two sprouts between the chairs.' }
  ],
  scullery: [
    { id: 'scullery_poise', craft: 'poise', need: 3, counts: 'poised_throw', says: 'Three poised throws behind the green baize curtain.' },
    { id: 'scullery_steady', craft: 'poise', need: 0, counts: 'knocked', says: 'Keep the stoneware stack level for forty cobbles.', fails: 'knocked' }
  ],
  belfry: [
    { id: 'belfry_time', craft: 'rhythm', need: 3, counts: 'in_time', says: 'Three hops in time under the flour-hushed bell.' },
    { id: 'belfry_hops', craft: 'footwork', need: 4, counts: 'hop_clear', says: 'Hop clean over four sacks in the white loft.' }
  ],
  canal: [
    { id: 'canal_time', craft: 'rhythm', need: 3, counts: 'in_time', says: 'Keep time on every third chime across the lock sill.' },
    { id: 'canal_aim', craft: 'aim', need: 2, counts: 'perfect', says: 'Two Perfect throws between the swollen gates.' }
  ],
  bakehouse: [
    { id: 'bakehouse_kind', craft: 'kindness', need: 4, counts: 'satisfied', says: 'Send four waiting clowns home warm from the vault.' },
    { id: 'bakehouse_poise', craft: 'poise', need: 3, counts: 'poised_throw', says: 'Three poised throws before the damper pulls open.' }
  ]
});

/** Cobbles a no-knock dare must hold for. */
export const STEADY_COBBLES = 40;

/**
 * The dare a chapter asks: from its place, alternating between that place's two by the chapter's number, so the same
 * chapter always asks the same thing.
 * @param {number} chapter @param {string} scene
 * @returns {Dare}
 */
export function dareFor(chapter, scene) {
  const list = DARES_BY_PLACE[scene] || DARES_BY_PLACE.lanes;
  return list[Math.abs(Number(chapter) || 1) % list.length];
}

/**
 * How a dare stands from what the leg has counted.
 * @param {Dare} dare @param {Record<string, number>} events @param {{ cobbles?: number }} [at]
 * @returns {{ state: 'open' | 'kept' | 'missed', have: number, need: number }}
 */
export function dareStanding(dare, events = {}, { cobbles = 0 } = {}) {
  if (dare.fails) {
    if ((events[dare.fails] || 0) > 0) return { state: 'missed', have: Math.min(cobbles, STEADY_COBBLES), need: STEADY_COBBLES };
    return { state: cobbles >= STEADY_COBBLES ? 'kept' : 'open', have: Math.min(cobbles, STEADY_COBBLES), need: STEADY_COBBLES };
  }
  const have = events[dare.counts] || 0;
  return { state: have >= dare.need ? 'kept' : 'open', have: Math.min(have, dare.need), need: dare.need };
}

/** Practice a kept dare adds to its craft. */
export const DARE_BONUS = 5;
