// @ts-check
/**
 * pie/sim/timing.mjs — whether a maneuver fell in time, and the phrase a song carry keeps.
 *
 * A maneuver (a step, a climb, a hop, a throw: maneuver() in pie-game.mjs) is graded against the conductor's swung
 * grid: on the beat, on the and (a syncopation, which counts), or loose. A song carry keeps phrases of eight graded moves; a phrase with enough in it in time is
 * played, and each played phrase adds to the music. Pure.
 */

export const TIMING = Object.freeze({
  /** Moves in a phrase, and how many must be in time for it to be played. */
  phrase: 8,
  played: 5,
  /** A move this soon after the last one is the same gesture, not a new note. */
  apart: 0.12
});

/** @typedef {'on' | 'and' | 'loose'} Grade */

/**
 * A maneuver graded from the conductor's swung moment (pie-rhythm.mjs swungMoment): swing-aware, so a pushed or
 * laid-back note still lands where the music is. A sixteenth that is not a beat or its and is loose.
 * A second move on the same subdivision is not another note in time. The conductor marks that with freshHit=false.
 * @param {{ inPocket?: boolean, freshHit?: boolean, step?: number } | null | undefined} moment
 * @returns {Grade}
 */
export function gradeOf(moment) {
  if (!moment?.inPocket || moment.freshHit === false) return 'loose';
  const step = ((Number(moment.step) || 0) % 16 + 16) % 16;
  if (step % 4 === 0) return 'on';
  if (step % 4 === 2) return 'and';
  return 'loose';
}

/**
 * A phrase after one more graded move: the moves so far, and whether it closed (and was played) with this one.
 * @param {Grade[]} moves @param {Grade} grade
 * @returns {{ moves: Grade[], closed: boolean, played: boolean, inTime: number }}
 */
export function phraseAfter(moves, grade) {
  const next = [...moves, grade];
  const inTime = next.filter((g) => g !== 'loose').length;
  if (next.length < TIMING.phrase) return { moves: next, closed: false, played: false, inTime };
  return { moves: [], closed: true, played: inTime >= TIMING.played, inTime };
}
