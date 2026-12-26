// @ts-check
/**
 * guests.mjs — who is about for a while, and is not of the book.
 *
 * A guest is a character with a last day. While they are here they are drawn, met and carried like anyone
 * (characters.mjs portraitSVG and hasMet read this table; pie-world.mjs has how they carry). From the first moment of
 * the day in `gone`, in the reader's own time, they are nowhere: not in the lot, not in Setup, not on the
 * characters page or by the hearth, and nothing is left where they stood. Nothing in a chapter may lean on a guest.
 *
 * To ask someone back, change `from` and `gone`. The dates and the reasons are in .spw/surfaces/seasons.spw.
 */

/** @typedef {{ name: string, card: string, first: null, href: string, line: string, palette: Record<string, string>, material: string, from: [number, number, number] | null, gone: [number, number, number], model: { traits: string[], temperament: string, knack: string }, reason: { want: string, limit: string, escape: string, reason: string }, weight: { carries: string, hands_on: string, eased: string, ground: string }, draw: (f: (k: string) => string, s: (k: string) => string, mien: (m: Record<string, string>) => string) => string }} Guest */

/** @type {Readonly<Record<string, Guest>>} */
export const GUESTS = Object.freeze({
  santa: {
    name: 'Santa', card: 'carrier-santa', first: null, href: '/pie/?carrier=santa',
    line: 'Here until the New Year. Has been left a great many pies, and this is the first he has been asked to carry.',
    palette: { ground: '#efe9dc', a: '#a8352c', b: '#e6b48e', c: '#231f22', d: '#fbf8f0', accent: '#c4922e' }, material: 'wool',
    from: null, gone: [2027, 1, 1],
    model: {
      traits: ['unhurried', 'good with roofs', 'here until the New Year'],
      temperament: 'Has never once been late, and has stopped mentioning it.',
      knack: 'The sack: a parcel he is carrying cannot be knocked loose.'
    },
    reason: {
      want: 'To be handed something, for once.',
      limit: 'He is gone at midnight.',
      escape: 'For a carry you are expected everywhere, and you are on time.',
      reason: 'The book asks who catches the weight of a granted thing. Here is somebody who has carried everyone else’s for a very long time, given one pie and nowhere to leave it.'
    },
    weight: {
      carries: 'Everybody’s, for one night.',
      hands_on: 'Down the chimney, quietly, with no name on it.',
      eased: 'A slice left out on a plate, by somebody who stayed up to see if he would eat it.',
      ground: 'The lanes, until the New Year'
    },
    draw: (f, s, mien) => `
      <path d="M22 60 Q14 42 30 38 Q40 40 38 56 L36 76 Q22 76 22 60Z" fill="#8a6a44"/><path d="M26 42 q6 4 10 0" stroke-width="2" ${s('accent')} fill="none"/>
      <path d="M32 78 Q30 46 50 42 Q70 46 68 78Z" ${f('a')}/>
      <path d="M31 78 h38" stroke-width="5" ${s('d')} stroke-linecap="round"/><path d="M50 46 v30" stroke-width="4" ${s('d')}/>
      <path d="M34 66 h32" stroke-width="3.4" ${s('c')}/><rect x="46.5" y="63" width="7" height="6" rx="1" fill="none" stroke-width="1.8" ${s('accent')}/>
      <circle cx="50" cy="32" r="10" ${f('b')}/>
      <path d="M39 33 Q40 52 50 53 Q60 52 61 33 Q56 39 50 37.6 Q44 39 39 33Z" ${f('d')}/>
      <path d="M39 27 Q42 11 58 11 Q66 12 69 22 Q62 17 60 27Z" ${f('a')}/><path d="M38.5 27 h23" stroke-width="4.6" ${s('d')} stroke-linecap="round"/><circle cx="69" cy="23.5" r="3.2" ${f('d')}/>
      ${mien({
    calm: `<circle cx="46.4" cy="32" r="1.5" ${f('c')}/><circle cx="53.6" cy="32" r="1.5" ${f('c')}/>`,
    glad: `<path d="M44.6 32.6 q1.9 -2.2 3.8 0 M51.6 32.6 q1.9 -2.2 3.8 0" stroke-width="1.3" ${s('c')} fill="none"/><path d="M46 41.5 q4 3 8 0" stroke-width="1.2" ${s('c')} fill="none"/>`,
    worried: `<circle cx="46.4" cy="32.6" r="1.5" ${f('c')}/><circle cx="53.6" cy="32.6" r="1.5" ${f('c')}/><path d="M43.6 29.8 l4 -1.3 M56.4 29.8 l-4 -1.3" stroke-width="1.1" ${s('d')}/>`,
    surprised: `<circle cx="46.4" cy="32" r="2.1" ${f('c')}/><circle cx="53.6" cy="32" r="2.1" ${f('c')}/><circle cx="50" cy="42" r="1.5" ${f('c')}/>`,
    thinking: `<circle cx="47.4" cy="31" r="1.5" ${f('c')}/><circle cx="54.6" cy="31" r="1.5" ${f('c')}/>`
  })}`
  }
});

const dayStart = (/** @type {[number, number, number]} */ [y, m, d]) => new Date(y, m - 1, d).getTime();

/** Whether a guest is about, in the reader's own time. @param {string} id @param {Date | number} [now] */
export function guestHere(id, now = Date.now()) {
  const g = Object.hasOwn(GUESTS, id) ? GUESTS[id] : null;
  if (!g) return false;
  const t = Number(now);
  return (!g.from || t >= dayStart(g.from)) && t < dayStart(g.gone);
}

/** Everyone visiting now. @param {Date | number} [now] */
export const guestsHere = (now = Date.now()) => Object.keys(GUESTS).filter((id) => guestHere(id, now));

/** The last day somebody is here, in words. @param {string} id */
export const lastDay = (id) => new Date(dayStart(GUESTS[id].gone) - 1).toLocaleDateString('en-GB', { day: 'numeric', month: 'long' });
