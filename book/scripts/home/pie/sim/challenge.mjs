// @ts-check
/**
 * pie/sim/challenge.mjs — every dial of how hard a carry is, in one place, and what a carry is for.
 *
 * The lanes read their numbers from challengeOf(view, …) instead of keeping their own: how busy the road is, how
 * often clowns come, how hard a knock lands, how fast the pie settles and how much a step jostles it, how long the
 * edge of a spill holds, and the pace. A preset sets them all at once; any one can be turned on its own after.
 *
 * The motive is what a carry is for. 'carry' is the book's: get the pie as far as it will go. 'song' is for a carry
 * that is not meant to be hard: the road is gentle, and what is counted is moving in time, phrase by phrase (a
 * maneuver graded on the beat by timing.mjs). Nothing here changes what a carry is; only what it keeps score of.
 *
 * Recovery at rest and recovery on the move are separate so a pause matters.
 */
import { handsOf } from './heart.mjs';
import { LEVEL } from './footing.mjs';

/** The dials Setup shows for the challenge, with the value each takes when not chosen. */
export const DIALS = Object.freeze({
  pace: 1,
  road: 'written',
  clowns: 'written',
  knocks: 1,
  edge: 'written',
  settling: 1,
  motive: 'carry'
});

/** Named mixes of the dials, each the kind of day a carry is. The first is for a carry that is not meant to be hard,
 * and keeps its score in song. */
export const PRESETS = Object.freeze({
  walk: Object.freeze({ name: 'A walk home', says: 'Nowhere to be. A gentle road, a forgiving pie, and the score kept in phrases played in time.', view: { pace: 0.8, road: 'gentle', clowns: 'few', knocks: 0.75, edge: 'long', settling: 1.25, motive: 'song' } }),
  written: Object.freeze({ name: 'As written', says: 'Quick steps build tilt. Pause to settle, or step toward the low side. A gold catch doubles the relief.', view: { ...DIALS } }),
  day: Object.freeze({ name: 'A full day', says: 'Brisker and busier, and the edge holds only a moment.', view: { pace: 1.2, road: 'busy', clowns: 'written', knocks: 1, edge: 'brief', settling: 0.8, motive: 'carry' } }),
  rush: Object.freeze({ name: 'Everything at once', says: 'A crowd that wants something, hard knocks, restless hands, and no edge to catch it on.', view: { pace: 1.2, road: 'busy', clowns: 'many', knocks: 1.25, edge: 'off', settling: 0.4, motive: 'carry' } })
});

/** mult × the chapter's busyness, + add; most: the most things a full row holds. */
const ROAD = Object.freeze({ gentle: { mult: 0.7, add: 0, most: 2 }, written: { mult: 1, add: 0, most: 3 }, busy: { mult: 1.25, add: 0.08, most: 3 } });
const CLOWNS = Object.freeze({ few: 0.45, written: 1, many: 1.9 });
/** How long the edge holds, as a multiple of what the heart allows, and how long it needs after a catch. */
const EDGE = Object.freeze({ long: { holds: true, time: 1.6, cool: 6 }, written: { holds: true, time: 1, cool: 9 }, brief: { holds: true, time: 0.6, cool: 12 }, off: { holds: false, time: 0, cool: 0 } });

/** @param {Record<string, unknown>} view */
const dialsOf = (view = {}) => ({
  pace: view.pace ?? DIALS.pace, road: view.road ?? DIALS.road, clowns: view.clowns ?? DIALS.clowns,
  knocks: view.knocks ?? DIALS.knocks, edge: view.edge ?? DIALS.edge,
  settling: view.settling ?? DIALS.settling, motive: view.motive ?? DIALS.motive
});

/** The preset the dials now match, or null for a mix of one's own. @param {Record<string, unknown>} view */
export function presetOf(view = {}) {
  const now = dialsOf(view);
  const hit = Object.entries(PRESETS).find(([, p]) => Object.entries(p.view).every(([k, v]) => String(now[/** @type {keyof typeof DIALS} */ (k)]) === String(v)));
  return hit ? hit[0] : null;
}

/**
 * The numbers a carry runs on now.
 * @param {Record<string, unknown>} view the saved Setup choices
 * @param {{ heart?: number, drillBusy?: number, footing?: import('./footing.mjs').Footing }} [now] the carrier's heart; a drill's own busyness (crafts.mjs); what the road is like underfoot (footing.mjs)
 */
export function challengeOf(view = {}, { heart = 0.5, drillBusy = 1, footing = LEVEL } = {}) {
  const d = dialsOf(view);
  const road = ROAD[/** @type {keyof typeof ROAD} */ (d.road)] || ROAD.written;
  const settling = Number(d.settling) || 1;
  const hands = handsOf(heart);
  const edge = EDGE[/** @type {keyof typeof EDGE} */ (d.edge)] || EDGE.written;
  return {
    pace: Number(d.pace) || 1,
    /** The road's busyness: base × mult × drill, plus add. */
    road: { mult: road.mult * drillBusy, add: road.add, most: road.most },
    clowns: CLOWNS[/** @type {keyof typeof CLOWNS} */ (d.clowns)] ?? 1,
    knock: (Number(d.knocks) || 1) * footing.knock,
    settle: settling * hands.settle * footing.settle,
    /** How fast the next slice is ready, as a multiple. */
    ready: footing.ready,
    movingRecovery: settling > 1 ? 1 : settling === 1 ? 0.35 : settling >= 0.8 ? 0.15 : 0,
    jostle: hands.jostle * (1 + (1 - settling) * 0.5) * footing.jostle,
    edge: { holds: edge.holds, time: hands.teeter * edge.time, cool: edge.cool },
    motive: d.motive === 'song' ? 'song' : 'carry'
  };
}
