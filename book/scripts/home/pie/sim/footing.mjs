// @ts-check
/**
 * pie/sim/footing.mjs — what the road is laid with, felt underfoot (Setup › The day › Underfoot).
 *
 * Every ground gives one thing and takes one thing, and the two weigh about the same: no ground is the easy one, and
 * none is a trap. So a chapter's place changes how you carry through it, and laying your own ground (Setup › The board
 * › Ground) is a choice about how you like to carry, not a way to make the road kinder.
 *
 *   settle  how fast the pie steadies        more is easier
 *   ready   how fast the next slice is ready  more is easier
 *   jostle  how much a step tips the pie      less is easier
 *   knock   how hard a knock lands            less is easier
 *
 * They are multiples, handed to challenge.mjs with every other dial of how hard a carry is. Pure.
 */

/** @typedef {{ settle: number, ready: number, jostle: number, knock: number }} Footing */

/** @type {Readonly<Footing>} */
export const LEVEL = Object.freeze({ settle: 1, ready: 1, jostle: 1, knock: 1 });

const foot = (/** @type {Partial<Footing>} */ over) => Object.freeze({ ...LEVEL, ...over });

/** @type {Readonly<Record<string, Readonly<Footing>>>} keyed as grounds.mjs GROUNDS */
export const FOOTING = Object.freeze({
  loam: foot({ knock: 0.86, settle: 0.88 }),
  husk: foot({ jostle: 0.86, knock: 1.14 }),
  roots: foot({ settle: 1.14, jostle: 1.12 }),
  tile: foot({ ready: 1.25, knock: 1.1 }),
  silk: foot({ jostle: 0.84, settle: 0.86 }),
  lattice: foot({ ready: 1.25, jostle: 1.1 }),
  nacre: foot({ settle: 1.16, knock: 1.13 }),
  wing: foot({ jostle: 0.88, ready: 0.78 }),
  scale: foot({ knock: 0.88, ready: 0.78 }),
  comb: foot({ knock: 0.87, jostle: 1.13 }),
  resin: foot({ settle: 1.14, ready: 0.78 }),
  lens: foot({ ready: 1.28, settle: 0.89 })
});

/** @param {boolean} felt @param {string} ground @returns {Readonly<Footing>} */
export const footingOf = (felt, ground) => (felt && FOOTING[ground]) || LEVEL;

/** How kind a footing is, all told: 1 is level. A slice sooner is worth about half what a steadier pie is. @param {Footing} f */
export const kindness = (f) => (f.settle * Math.sqrt(f.ready)) / (f.jostle * f.knock);

/** With a parcel under the arm, a step tips the pie a little more, whatever the road is laid with. @param {Readonly<Footing>} f @param {boolean} carrying */
export const laden = (f, carrying) => (carrying ? { ...f, jostle: f.jostle * 1.08 } : f);
