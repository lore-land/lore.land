// @ts-check
/**
 * pie/sim/elements.mjs — what each thing on the road is, in one record that play, drawing, sound and the guide read.
 *
 * A thing used to be described in pieces: how low it stands in pie-world.mjs, what it sounds like in pie-sound.mjs,
 * its colours inside its own drawing, what it helps in whichever branch of the game had been written by hand. Here
 * each has one line:
 *
 *   made    what it is made of. Its colours come from this (render/materials.mjs) and so does its knock
 *           (audio/answers.mjs), so a thing looks and sounds like the same stuff.
 *   stands  how it meets you: flat underfoot, low enough to hop, tall, wide (across every lane), in the air, someone
 *           with a face, or a good to be caught.
 *   into    what goes in the bowl when it is caught (sequences.mjs).
 *   lends   the way it lends the next thing caught or thrown (ways.mjs), by what you do with it: hop it, step on it,
 *           pass it, or send a slice by it.
 *
 * A new thing on the road needs its line here; elements.test.mjs holds the table to the rest of the game.
 */

/** @typedef {'stone' | 'earth' | 'glass' | 'wood' | 'gilt' | 'brass' | 'iron' | 'cloth' | 'paper' | 'water' | 'ice' | 'feather' | 'swarm' | 'hush' | 'fur' | 'flour' | 'fruit' | 'leaf' | 'ember'} Made */
/** @typedef {'flat' | 'low' | 'tall' | 'wide' | 'air' | 'face' | 'good'} Stands */
/** @typedef {{ hop?: string, step?: string, pass?: string, slice?: string }} Lends */
/** @typedef {{ made: Made, stands: Stands, into?: string, lends?: Lends }} Element */

const HOP = Object.freeze({ hop: 'toss' });

/** @type {Readonly<Record<string, Readonly<Element>>>} */
export const ELEMENTS = Object.freeze({
  // Low things: a hop over any of them lends a toss.
  stone: { made: 'stone', stands: 'low', lends: HOP },
  hole: { made: 'earth', stands: 'low', lends: HOP },
  ditch: { made: 'earth', stands: 'wide', lends: HOP },
  snail: { made: 'glass', stands: 'low', lends: HOP },
  spool: { made: 'wood', stands: 'low', lends: HOP },
  banner: { made: 'cloth', stands: 'wide', lends: HOP },
  banerose: { made: 'leaf', stands: 'low', lends: HOP },
  puddle: { made: 'water', stands: 'low', lends: HOP },
  frost: { made: 'ice', stands: 'low', lends: { hop: 'toss', step: 'turn' } },
  sack: { made: 'cloth', stands: 'low', into: 'flour', lends: HOP },
  anthill: { made: 'earth', stands: 'low' },
  // Things that turn what goes by them.
  post: { made: 'brass', stands: 'tall', lends: { slice: 'turn' } },
  pane: { made: 'glass', stands: 'tall', lends: { slice: 'turn' } },
  arrow: { made: 'brass', stands: 'flat', lends: { step: 'turn' } },
  vane: { made: 'iron', stands: 'air', lends: { pass: 'turn' } },
  // Someone who keeps their own time.
  beaver: { made: 'fur', stands: 'good', lends: { step: 'slow' } },
  // What goes in the bowl.
  pile: { made: 'flour', stands: 'flat', into: 'flour', lends: { slice: 'toss' } },
  berry: { made: 'fruit', stands: 'good', into: 'berry' },
  boneberry: { made: 'fruit', stands: 'good', into: 'bone' },
  baneberry: { made: 'fruit', stands: 'flat', into: 'bane' },
  furrow: { made: 'earth', stands: 'flat', into: 'furrow' },
  grate: { made: 'iron', stands: 'flat', into: 'furrow' },
  // Tall things, and people about their business.
  throne: { made: 'gilt', stands: 'tall' },
  chair: { made: 'wood', stands: 'tall' },
  table: { made: 'wood', stands: 'wide' },
  dividers: { made: 'brass', stands: 'tall' },
  clerk: { made: 'paper', stands: 'face' },
  bread_neighbor: { made: 'cloth', stands: 'face' },
  mime: { made: 'hush', stands: 'face' },
  mimewall: { made: 'hush', stands: 'tall' },
  march: { made: 'hush', stands: 'wide' },
  wasps: { made: 'swarm', stands: 'air' },
  pigeon: { made: 'feather', stands: 'air' },
  // Met, not knocked into.
  clown: { made: 'cloth', stands: 'face' },
  relief: { made: 'cloth', stands: 'face' },
  switch: { made: 'iron', stands: 'good' },
  horn: { made: 'brass', stands: 'good' },
  wonder: { made: 'gilt', stands: 'good' },
  egg: { made: 'ember', stands: 'good' },
  parcel: { made: 'paper', stands: 'good' },
  answer: { made: 'paper', stands: 'good' },
  pollen: { made: 'leaf', stands: 'flat' },
  antgift: { made: 'paper', stands: 'flat' },
  place: { made: 'cloth', stands: 'good' },
  dolphin: { made: 'water', stands: 'good' },
  donut: { made: 'flour', stands: 'good' },
  boonrose: { made: 'leaf', stands: 'good' }
});

/** @type {Readonly<Element>} */
const PLAIN = Object.freeze({ made: 'stone', stands: 'tall' });

/** @param {string} kind @returns {Readonly<Element>} */
export const elementOf = (kind) => (Object.hasOwn(ELEMENTS, kind) ? ELEMENTS[kind] : PLAIN);

/** The way a thing lends when this is done with it, or ''. @param {string} kind @param {keyof Lends} by */
export const lendsBy = (kind, by) => elementOf(kind).lends?.[by] || '';

/** The kinds that go in the bowl as one ingredient. @param {string} item */
export const kindsOf = (item) => Object.keys(ELEMENTS).filter((kind) => ELEMENTS[kind].into === item);
