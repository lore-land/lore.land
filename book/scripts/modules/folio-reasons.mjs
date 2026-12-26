// @ts-check
/**
 * folio-reasons.mjs — why this folio, and why now.
 *
 * spwashi.com puts one folio out a day by the calendar, with the question it asks. lore.land shows the same pages for
 * a reason: each piece on the worktable (book/content/world/worktable.json) says why the land keeps it near
 * (`because`), and what brings it to the front (`out`): the chapter you were last in, something you did in the lanes,
 * a day of the year. When nothing in particular does, it is somebody's turn, and the shelf says so.
 *
 * Pure: pieces and circumstances in, a piece and its reason out. The words name the reader's own doing and nothing
 * about the reader.
 */

/** @typedef {{ id: string, title: string, near?: { href: string, label: string }, because?: string, out?: { chapters?: number[], days?: string[], deed?: string }, paint?: string[] }} Piece */
/** @typedef {{ now?: Date | number, chapter?: number, deeds?: Record<string, boolean>, last?: string, folios?: Record<string, string> }} Circumstance chapter: the last one read, 0 for none · last: the folio last pressed in the lanes */

const WORDS = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen', 'Twenty', 'Twenty-One', 'Twenty-Two', 'Twenty-Three', 'Twenty-Four', 'Twenty-Five', 'Twenty-Six'];

/** What each deed is called when it is the reason. */
export const DEEDS = Object.freeze(/** @type {Record<string, string>} */ ({
  glass: 'you broke a pane that was not there',
  spilled: 'a pie got away from you',
  clowns: 'a clown went home satisfied',
  pie: 'you have carried a pie this far',
  guest: 'somebody new is on the characters page'
}));

const two = (/** @type {number} */ n) => String(n).padStart(2, '0');
/** The day's number, in the reader's own time. */
const dayOf = (/** @type {Date} */ d) => Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000);

/**
 * The piece to put in front, and why. The reasons are tried in order: what you just pressed, the day, the chapter,
 * a deed, and then turns. Where several pieces have the same claim, they take it in turn by the day.
 * @template {Piece} T
 * @param {readonly T[]} pieces @param {Circumstance} [at]
 * @returns {{ piece: T, why: string, kind: 'pressed' | 'day' | 'chapter' | 'deed' | 'turn' } | null}
 */
export function outFront(pieces, { now = Date.now(), chapter = 0, deeds = {}, last = '' } = {}) {
  if (!pieces.length) return null;
  const day = new Date(now);
  const turn = dayOf(day);
  const by = (/** @type {T[]} */ list) => list[turn % list.length];
  const pressed = pieces.find((p) => p.id === last);
  if (pressed) return { piece: pressed, why: 'Out in front because it was still warm from the lanes.', kind: 'pressed' };
  const today = `${two(day.getMonth() + 1)}-${two(day.getDate())}`;
  const dated = pieces.filter((p) => p.out?.days?.includes(today));
  if (dated.length) return { piece: by(dated), why: 'Out in front because it is that day.', kind: 'day' };
  const near = chapter ? pieces.filter((p) => p.out?.chapters?.includes(chapter)) : [];
  if (near.length) return { piece: by(near), why: `Out in front because you were last in Chapter ${WORDS[chapter] || chapter}.`, kind: 'chapter' };
  const done = pieces.filter((p) => p.out?.deed && deeds[p.out.deed]);
  if (done.length) { const piece = by(done); return { piece, why: `Out in front because ${DEEDS[piece.out?.deed || ''] || 'of something you did'}.`, kind: 'deed' }; }
  return { piece: by([...pieces]), why: 'Out in front because it is its turn.', kind: 'turn' };
}

/**
 * The folio a mime is working on in a chapter of the game: one that belongs there and is not yet clear, then one that
 * belongs there, then any that is not yet clear.
 * @template {Piece} T
 * @param {readonly T[]} pieces @param {number} chapter @param {Record<string, string>} [folios] @param {number} [roll] 0..1
 * @returns {T | null}
 */
export function folioFor(pieces, chapter, folios = {}, roll = 0) {
  const paintable = pieces.filter((p) => (p.paint || []).length >= 3 && p.because);
  const here = paintable.filter((p) => p.out?.chapters?.includes(chapter));
  const notYet = (/** @type {T[]} */ list) => list.filter((p) => folios[p.id] !== 'clear');
  const from = [notYet(here), here, notYet(paintable), paintable].find((list) => list.length);
  return from ? from[Math.min(from.length - 1, Math.floor(Math.max(0, roll) * from.length))] : null;
}

/** Pressed folios read back from a record: only shaped ids, only the two ways a page sets. @param {unknown} stored */
export function readFolios(stored) {
  const from = stored && typeof stored === 'object' ? /** @type {Record<string, unknown>} */ (stored) : {};
  return /** @type {Record<string, 'clear' | 'cloudy'>} */ (Object.fromEntries(Object.entries(from).filter(([id, how]) => /^folio-[a-z0-9-]{3,40}$/.test(id) && (how === 'clear' || how === 'cloudy'))));
}
