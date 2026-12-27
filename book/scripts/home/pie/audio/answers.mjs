// @ts-check
/**
 * pie/audio/answers.mjs — how the road answers in sound, with Setup's Answers set to "Everything answers".
 *
 * Four rules, one to a question, so that what is heard can be learned:
 *
 *   what    is a note.          Each of the five things that go in the bowl has its own degree of a five-note scale, so
 *                               a recipe made in order is a tune: jam is sol, sol, la; a blistered pie sol, sol, mi.
 *   how     is an ornament.     Caught held, the note is held; tossed, it goes up the octave; on a turn, it is turned;
 *                               slow, it takes its time; in time, it is said again on the pulse. Two ways, both.
 *   who     is an instrument.   Whoever carries the pie plays it. Handed on, both play the one note they both hold.
 *   tilt    is a lean.          A berry rolls across a dish toward the side the pie leans to, and the music goes with
 *                               it. Level, the music is whole. A knock sounds like what was struck.
 *
 * Pure: these are lists of notes, in the scale and on the chapter's pulse. pie-sound.mjs plays them.
 */

/** @typedef {import('../sim/ways.mjs').Way} Way */
/** @typedef {{ deg: number, at: number, dur: number, vol: number }} Note deg: a step of the five-note scale (5 is the octave); at: in sixteenths; dur: seconds; vol: a share */

/** The five-note scale each key uses, in semitones: the notes of it that sit well over any of the rooms' chords. */
export const FIVE = Object.freeze({ major: Object.freeze([0, 2, 4, 7, 9]), minor: Object.freeze([0, 3, 5, 7, 10]), open: Object.freeze([0, 2, 5, 7, 9]) });
/** @param {number} deg @param {'major' | 'minor' | 'open'} [mode] */
export const semiOf = (deg, mode = 'major') => {
  const scale = FIVE[mode] || FIVE.major;
  return scale[((deg % 5) + 5) % 5] + 12 * Math.floor(deg / 5);
};

/** What each thing in the bowl is sung as: flour is home, a boonberry the fifth. @type {Readonly<Record<string, number>>} */
export const DEGREE_OF = Object.freeze({ flour: 0, bone: 1, furrow: 2, berry: 3, bane: 4 });

/** What each carrier plays, and in which octave it sits. The figure in plain lines plays whatever the band leads with. */
export const PLAYS = Object.freeze(/** @type {Record<string, readonly [string, number]>} */ ({
  figure: Object.freeze(['lead', 12]), porter: Object.freeze(['marimba', 0]), clerk: Object.freeze(['kalimba', 0]), genie: Object.freeze(['vibes', 12]),
  clown: Object.freeze(['musicBox', 12]), washer: Object.freeze(['pluck', 0]), santa: Object.freeze(['celesta', 12])
}));
/** @param {string} [who] */
export const playsOf = (who = '') => PLAYS[who] || PLAYS.figure;

/* ─── How: ornaments ─── */

/** Each way is something done to a phrase, so two of them together are both done to it, in this order. */
const ORNAMENTS = Object.freeze(/** @type {Record<Way, (notes: Note[]) => Note[]>} */ ({
  // Turned: the note, the one above, the note.
  turn: (notes) => {
    const last = notes[notes.length - 1];
    return [...notes.slice(0, -1), { ...last, dur: 0.09 }, { ...last, deg: last.deg + 1, at: last.at + 0.5, dur: 0.09, vol: last.vol * 0.8 }, { ...last, at: last.at + 1 }];
  },
  // Tossed: up it goes.
  toss: (notes) => {
    const last = notes[notes.length - 1];
    return [...notes, { ...last, deg: last.deg + 5, at: last.at + 0.75, dur: last.dur * 0.8, vol: last.vol * 0.55 }];
  },
  // In time: said again, on the next pulse.
  time: (notes) => {
    const last = notes[notes.length - 1];
    return [...notes, { ...last, at: Math.floor(last.at) + 2, dur: 0.12, vol: last.vol * 0.6 }];
  },
  // Held: the last of it rings on.
  held: (notes) => notes.map((n, i) => (i === notes.length - 1 ? { ...n, dur: n.dur * 2.4 } : n)),
  // Slow: it all takes half as long again, with the octave below under the first of it.
  slow: (notes) => [{ ...notes[0], deg: notes[0].deg - 5, dur: 0.7, vol: notes[0].vol * 0.6 }, ...notes.map((n) => ({ ...n, at: n.at * 1.6, dur: n.dur * 1.5 }))]
}));
/** The order ornaments are put on in, whatever order the ways were taken up. @type {readonly Way[]} */
const PUT_ON = Object.freeze(/** @type {Way[]} */ (['turn', 'toss', 'time', 'held', 'slow']));

/** A phrase with its ways put on it. @param {Note[]} notes @param {readonly string[]} [how] @returns {Note[]} */
export const ornamented = (notes, how = []) => (notes.length ? PUT_ON.filter((w) => how.includes(w)).reduce((list, w) => ORNAMENTS[w](list), notes) : notes);

/* ─── What: a catch, and a recipe ─── */

/** One catch: its own note, caught the way it was. @param {string} what @param {readonly string[]} [how] @returns {Note[]} */
export const catchNotes = (what, how = []) => ornamented([{ deg: DEGREE_OF[what] ?? 0, at: 0, dur: 0.26, vol: 1 }], how);

/** A way just taken up: its ornament, on the home note, quietly, so it is known again when it is used. @param {string} way @returns {Note[]} */
export const wayNotes = (way) => ornamented([{ deg: 0, at: 0, dur: 0.16, vol: 0.5 }], [way]);

/**
 * A recipe made: its catches again as one phrase, a sixteenth apart, the last with the ways it was made in on it.
 * @param {readonly string[]} order the recipe's own sequence @param {readonly string[]} [how]
 * @returns {{ notes: Note[], lands: number }} lands: when the last of it has been said, in sixteenths, for the chord to come in on
 */
export function recipeNotes(order, how = []) {
  const said = order.map((what, i) => ({ deg: DEGREE_OF[what] ?? 0, at: i, dur: 0.2, vol: 0.8 }));
  if (!said.length) return { notes: [], lands: 0 };
  const head = said.slice(0, -1);
  const tail = ornamented([{ ...said[said.length - 1], at: 0, dur: 0.34, vol: 1 }], how).map((n) => ({ ...n, at: n.at + head.length }));
  return { notes: [...head, ...tail], lands: head.length + 1 };
}

/* ─── Who: the pie changing hands ─── */

/** The few notes each carrier is known by, in the five-note scale. */
const KNOWN_BY = Object.freeze(/** @type {Record<string, readonly number[]>} */ ({
  figure: Object.freeze([0, 1, 3]), porter: Object.freeze([0, 0, 2]), clerk: Object.freeze([0, 1, 2]), genie: Object.freeze([0, 3, 1]),
  clown: Object.freeze([0, 2, 3]), washer: Object.freeze([2, 1, 0]), santa: Object.freeze([4, 3, 0])
}));

/**
 * The pie handed on: the one who had it says their notes and comes to the fifth; both have hold of that note; the one
 * who has it now goes on from it. A clean pass has them on it together. Caught between them, one is a little late.
 * @param {string} from @param {string} to @param {boolean} [clean]
 * @returns {{ first: Note[], both: Note[], next: Note[] }}
 */
export function passNotes(from, to, clean = true) {
  const a = KNOWN_BY[from] || KNOWN_BY.figure;
  const b = KNOWN_BY[to] || KNOWN_BY.figure;
  const SHARED = 3;
  return {
    first: a.slice(0, 2).map((deg, i) => ({ deg, at: i, dur: 0.16, vol: 0.62 })),
    both: [{ deg: SHARED, at: 2, dur: 0.5, vol: 0.8 }, { deg: SHARED, at: clean ? 2 : 2.45, dur: 0.5, vol: 0.8 }],
    next: b.map((deg, i) => ({ deg, at: 4 + i, dur: i === b.length - 1 ? 0.42 : 0.18, vol: 0.85 }))
  };
}

/* ─── Tilt: a berry in a dish, and the music leaning ─── */

/**
 * The berry rolling across the dish: a few small ticks toward the side the pie leans to, brighter nearer the lip. Not
 * notes: nothing here has to agree with the key.
 * @param {number} from @param {number} to how far it had rolled, and has, 0 to 1 @param {number} dir which side
 * @returns {{ ticks: Array<{ f: number, at: number, vol: number, side: number }>, rest: boolean }} at: seconds; rest: it has come back to the middle
 */
export function rollTicks(from, to, dir) {
  const went = Math.min(1, Math.abs(to - from));
  const n = Math.max(1, Math.min(4, Math.round(went * 9)));
  const s = Math.sign(dir) || 0;
  const ticks = Array.from({ length: n }, (_, i) => {
    const at = (i + 1) / n;
    const where = Math.min(1, from + (to - from) * at);
    // Rising to the right and falling to the left, for an ear that hears both sides as one.
    return { f: 1250 + 700 * where + s * 160 * at * (to >= from ? 1 : -1), at: 0.05 * i + 0.012 * i * i, vol: 0.4 + 0.6 * where, side: s * 0.55 * where };
  });
  return { ticks, rest: to < 0.1 && from > to };
}

/** Where the music stands for how the pie is: across the speakers, and how far it has closed. @param {number} wobble @param {number} dir */
export function leanOf(wobble, dir) {
  const k = Math.max(0, Math.min(1, ((Number(wobble) || 0) - 0.18) / 0.82));
  const s = Math.tanh((Number(dir) || 0) * 3);
  return { pan: s * 0.45 * k, cutoff: Math.round(15000 * (1800 / 15000) ** (k * k * (3 - 2 * k))) };
}

/* ─── What was struck ─── */

/**
 * What a knock sounds of, by what the thing is made of (sim/elements.mjs), over the pie's own thud. thud: how much of
 * that is left. ring: a few partials, [ratio, seconds, share]. puff: breath, [from Hz, to Hz, seconds, share].
 * @typedef {{ thud: number, at?: number, ring?: ReadonlyArray<readonly [number, number, number]>, puff?: readonly [number, number, number, number] }} Struck
 * @type {Readonly<Record<string, Struck>>}
 */
export const STRUCK = Object.freeze({
  stone: { thud: 1, at: 210, ring: [[1, 0.06, 0.7], [2.7, 0.03, 0.3]] },
  earth: { thud: 1, puff: [520, 160, 0.14, 0.8] },
  wood: { thud: 0.85, at: 430, ring: [[1, 0.09, 1], [2.25, 0.04, 0.35]] },
  gilt: { thud: 0.85, at: 430, ring: [[1, 0.08, 0.8], [3.4, 0.16, 0.3]] },
  brass: { thud: 0.7, at: 392, ring: [[1, 0.5, 0.7], [2.76, 0.24, 0.4], [5.4, 0.09, 0.2]] },
  iron: { thud: 0.8, at: 262, ring: [[1, 0.3, 0.7], [2.76, 0.14, 0.4]] },
  glass: { thud: 0.7, at: 1180, ring: [[1, 0.2, 0.5], [1.51, 0.14, 0.35], [2.4, 0.08, 0.25]], puff: [5200, 6800, 0.09, 0.35] },
  ice: { thud: 0.8, at: 980, ring: [[1, 0.1, 0.4], [1.7, 0.06, 0.25]] },
  cloth: { thud: 0.6, puff: [900, 260, 0.16, 1] },
  flour: { thud: 0.6, puff: [900, 260, 0.16, 1] },
  paper: { thud: 0.6, puff: [3000, 1400, 0.07, 0.7] },
  water: { thud: 0.6, puff: [1600, 380, 0.15, 0.9] },
  feather: { thud: 0.6, puff: [2200, 900, 0.18, 0.7] },
  swarm: { thud: 0.7, puff: [2600, 2100, 0.12, 0.6] },
  fur: { thud: 0.75, puff: [700, 240, 0.12, 0.7] },
  leaf: { thud: 0.7, puff: [2400, 1100, 0.14, 0.7] },
  fruit: { thud: 0.8, puff: [420, 130, 0.1, 0.8] },
  ember: { thud: 0.8, puff: [1800, 500, 0.2, 0.6] },
  // A mime's pane is imaginary and so is the noise it makes. Only the pie is heard.
  hush: { thud: 0.3 }
});
/** @param {string} [made] */
export const struckOf = (made = '') => (Object.hasOwn(STRUCK, made) ? STRUCK[made] : STRUCK.stone);
