// @ts-check
/**
 * pie/tune/recap.mjs — what a carry came to, told in a few lines.
 *
 * The end card says what stood out, not everything: the two or three most telling things of the carry, in the
 * guide's voice (plain, or with a wink), and the rest only to the live region and the carry sheet. The narrator
 * tells it; no character is given a line.
 *
 * Pure: the game hands in its counts; this chooses and words them.
 */

/** @typedef {{ waps?: number, perfects?: number, bestCombo?: number, satisfied?: number, tasteMet?: number,
 *   recipesMade?: string[], remembered?: number, shared?: number, foils?: number, kept?: number, sweetened?: number,
 *   cleared?: number, squashed?: number, wasted?: number, asked?: number, bestPie?: string, stamps?: number,
 *   grid?: { made: number, of: number }, passes?: number, cleanPasses?: number }} Counts
 * asked: tickets answered the way they asked; bestPie: the pie made in the most ways, by name; stamps: squares new to the grid */

const n = (/** @type {unknown} */ v) => Math.max(0, Number(v) || 0);
const times = (/** @type {number} */ k) => (k === 1 ? 'once' : k === 2 ? 'twice' : `${k} times`);
const s = (/** @type {number} */ k, /** @type {string} */ one, /** @type {string} */ many) => (k === 1 ? one : many);

/**
 * The carry's lines, most telling first.
 * @param {Counts} c @param {{ voice?: string, names?: (id: string) => string }} [how]
 * @returns {{ top: string[], all: string[] }} top: what the end card shows (at most three); all: every line
 */
export function carryRecap(c, { voice = 'plain', names = (id) => id } = {}) {
  const wry = voice === 'wry';
  /** @type {Array<[number, string]>} weight, line */
  const lines = [];
  const satisfied = n(c.satisfied);
  const tasteMet = n(c.tasteMet);
  if (satisfied) lines.push([5 + satisfied, wry
    ? `${satisfied} ${s(satisfied, 'clown', 'clowns')} went home delighted${tasteMet ? `, ${tasteMet} with exactly what was on the ticket` : ''}. The pie was never smaller.`
    : `${satisfied} ${s(satisfied, 'clown', 'clowns')} satisfied${tasteMet ? `, ${tasteMet} with just the kind they wanted` : ''}.`]);
  else if (n(c.waps)) lines.push([3, wry ? `${n(c.waps)} WAP${n(c.waps) === 1 ? '' : 's'}, and not a crumb less on the plate.` : `${n(c.waps)} WAP${n(c.waps) === 1 ? '' : 's'} given.`]);
  const made = (c.recipesMade || []).filter(Boolean);
  if (made.length) {
    const list = [...new Set(made)].map(names).join(', ');
    const best = c.bestPie ? (wry ? ` The one to remember was the ${c.bestPie}.` : ` The best was a ${c.bestPie}.`) : '';
    lines.push([6 + made.length, `${wry ? `From the bowl: ${list}.` : `Baked on the way: ${list}.`}${best}`]);
  }
  const asked = n(c.asked);
  if (asked) lines.push([5 + asked, wry ? `${asked} ${s(asked, 'ticket', 'tickets')} answered to the letter, which clowns do notice.` : `${asked} ${s(asked, 'ticket', 'tickets')} answered exactly as asked.`]);
  const stamps = n(c.stamps);
  if (stamps && c.grid) lines.push([4 + stamps, wry
    ? `${stamps} ${s(stamps, 'thing', 'things')} caught in a way you never had before: ${c.grid.made} squares of ${c.grid.of}.`
    : `${stamps} new ${s(stamps, 'square', 'squares')} on the grid: ${c.grid.made} of ${c.grid.of}.`]);
  const passes = n(c.passes);
  const clean = n(c.cleanPasses);
  if (passes) lines.push([3 + clean, wry
    ? `The pie changed hands ${times(passes)}${clean === passes ? ' and never noticed' : clean ? `, ${times(clean)} without a tremor` : ''}.`
    : `Handed on ${times(passes)}${clean ? `, ${clean === passes ? 'level' : `${times(clean)} level`}` : ''}.`]);
  const remembered = n(c.remembered);
  if (remembered) lines.push([7, wry ? `The sill asked; you remembered ${times(remembered)}.` : `${remembered} sill ${s(remembered, 'question', 'questions')} answered rightly.`]);
  const perfects = n(c.perfects);
  const combo = n(c.bestCombo);
  if (perfects || combo >= 3) lines.push([2 + perfects + combo, wry
    ? `${perfects ? `${perfects} ${s(perfects, 'throw', 'throws')} so true ${s(perfects, 'it', 'they')} counted twice` : 'Some tidy throwing'}${combo >= 2 ? `, and ${combo} in a row at best` : ''}.`
    : `${perfects ? `${perfects} perfect ${s(perfects, 'throw', 'throws')}` : 'Throws'}${combo >= 2 ? `; ${combo} in a row at best` : ''}.`]);
  const shared = n(c.shared);
  if (shared) lines.push([6, wry ? `${shared} ${s(shared, 'slice', 'slices')} shared, and the road is friendlier for it.` : `${shared} ${s(shared, 'slice', 'slices')} shared.`]);
  const foils = n(c.foils);
  if (foils) lines.push([8, wry ? `Mr. BaneWAP foiled ${times(foils)}, which was not his plan.` : `Mr. BaneWAP foiled ${times(foils)}.`]);
  const kept = n(c.kept);
  if (kept) lines.push([5, wry ? `${kept} ${s(kept, 'wonder', 'wonders')} kept for the almanac.` : `Wonders kept: ${kept}.`]);
  const sweetened = n(c.sweetened);
  if (sweetened) lines.push([3, wry ? `${sweetened} ${s(sweetened, 'baneberry', 'baneberries')} sweetened before he could have them.` : `Baneberries sweetened: ${sweetened}.`]);
  const squashed = n(c.squashed);
  if (squashed) lines.push([2, wry ? `${squashed} ${s(squashed, 'baneberry', 'baneberries')} squashed out of his reach.` : `Baneberries kept from him: ${squashed}.`]);
  const cleared = n(c.cleared);
  if (cleared) lines.push([1 + cleared / 4, wry ? `${cleared} clean ${s(cleared, 'hop', 'hops')}.` : `Hopped clear: ${cleared}.`]);
  const wasted = n(c.wasted);
  if (wasted) lines.push([1, wry ? `${wasted} ${s(wasted, 'slice', 'slices')} flew off to feed the birds.` : `Slices wasted: ${wasted}.`]);
  const ranked = lines.sort((a, b) => b[0] - a[0]).map(([, line]) => line);
  return { top: ranked.slice(0, 3), all: ranked };
}
