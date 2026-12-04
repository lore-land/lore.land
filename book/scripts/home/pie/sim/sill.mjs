// @ts-check
/**
 * pie/sim/sill.mjs — a question at a chapter's sill, answered in the lanes.
 *
 * With Setup's Sill set to "A question", a chapter carried to its end asks one thing of what was done in it: what
 * was the second (or first, or fourth) thing caught? Three answers come down the lanes as medallions, each an
 * ingredient's mark, and the carrier answers by stepping into one. Right, and the sill gives: crust, filling, and a
 * slice ready. Wrong, and it only says what it was. Nothing is ever taken for a wrong answer.
 *
 * It asks for an ordinal on purpose: not how many, but which came when, which is what remembering a recipe in order
 * (sequences.mjs) asks too. Pure: the game asks; this chooses the question and its answers.
 */
import { INGREDIENTS } from './sequences.mjs';

export const ORDINALS = Object.freeze(['first', 'second', 'third', 'fourth', 'fifth']);
export const SHORT = Object.freeze(['1st', '2nd', '3rd', '4th', '5th']);

/** What a right answer gives. */
export const SILL_GIFT = Object.freeze({ crust: 0.12, filling: 0.12, slice: 1 });

/**
 * The question for a leg's catches, or null when too little was caught to ask about.
 * @param {readonly string[]} caught the leg's catches, in order
 * @param {() => number} rand
 * @returns {{ at: number, ordinal: string, short: string, answer: string, options: string[] } | null}
 */
export function sillQuestion(caught, rand) {
  const known = caught.filter((c) => Object.hasOwn(INGREDIENTS, c));
  if (known.length < 2) return null;
  const at = Math.floor(rand() * Math.min(ORDINALS.length, known.length));
  const answer = known[at];
  // The wrong answers are the leg's own other catches where it had them, so the question asks for the order and
  // not only what was caught; any other ingredient fills in.
  const others = [...new Set(known.filter((c) => c !== answer))];
  const rest = Object.keys(INGREDIENTS).filter((c) => c !== answer && !others.includes(c));
  const pool = [...others.sort(() => rand() - 0.5), ...rest.sort(() => rand() - 0.5)];
  const options = [answer, ...pool.slice(0, 2)].sort(() => rand() - 0.5);
  return { at, ordinal: ORDINALS[at], short: SHORT[at], answer, options };
}
