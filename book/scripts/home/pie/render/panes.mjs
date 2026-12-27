// @ts-check
/**
 * pie/render/panes.mjs — small action panes: one move of the game, drawn as a picture.
 *
 * Each pane is a strip of the lanes seen from above, with the carrier and the one thing that matters, and an arrow
 * or a mark for the move: step toward the lean, hop the ditch, catch in order, step into the answer. They sit on the
 * guide's notes (pie/tune/guide.mjs) and on the carry's end card, so a mechanic is shown as well as said.
 *
 * Canon kept: the carrier is the figure in plain lines (one circle, one rectangle, four lines, two dots, always ink),
 * with the hat floating above and never landing; nobody speaks in a pane, a mime least of all. Every id is prefixed,
 * so any number of panes can share a page. Pure strings; nothing here runs per frame.
 */

const INK = '#2a2026';
const PAPER = '#fbf4e4';
const LANE = 'rgba(42, 32, 38, 0.16)';
const GOLD = '#d9a24a';
const RED = '#c0392b';
const BERRY = '#3d6f8f';
const CRUST = '#e0a95a';

/** The figure in plain lines, with its pie, standing at (x, y) (its feet). Tilt leans the pie. */
const figure = (x, y, { tilt = 0, pie = true } = {}) => `
  <g stroke="${INK}" stroke-width="1.6" fill="none" stroke-linecap="round">
    <ellipse cx="${x}" cy="${y - 37}" rx="7" ry="2.4" fill="${INK}" stroke="none"/>
    <path d="M ${x - 4.5} ${y - 37} a 4.5 4 0 0 1 9 0" fill="${INK}" stroke="none"/>
    <circle cx="${x}" cy="${y - 27}" r="5"/>
    <rect x="${x - 5}" y="${y - 21}" width="10" height="11"/>
    <line x1="${x - 5}" y1="${y - 18}" x2="${x - 10}" y2="${y - 13}"/><line x1="${x + 5}" y1="${y - 18}" x2="${x + 10}" y2="${y - 13}"/>
    <line x1="${x - 3}" y1="${y - 10}" x2="${x - 4}" y2="${y}"/><line x1="${x + 3}" y1="${y - 10}" x2="${x + 4}" y2="${y}"/>
  </g>
  <circle cx="${x - 1.8}" cy="${y - 27.5}" r="0.9" fill="${INK}"/><circle cx="${x + 1.8}" cy="${y - 27.5}" r="0.9" fill="${INK}"/>
  ${pie ? `<g transform="rotate(${tilt * 28} ${x} ${y - 14})"><ellipse cx="${x}" cy="${y - 14}" rx="11" ry="3.6" fill="${CRUST}" stroke="${INK}" stroke-width="1"/></g>` : ''}`;

const lanes = (w, h, n = 5) => Array.from({ length: n - 1 }, (_, i) => {
  const x = ((i + 1) * w) / n;
  return `<line x1="${x}" y1="4" x2="${x}" y2="${h - 4}" stroke="${LANE}" stroke-dasharray="3 4"/>`;
}).join('');

const arrow = (x1, y1, x2, y2, color = GOLD) => {
  const a = Math.atan2(y2 - y1, x2 - x1);
  const hx = (d, s) => x2 - Math.cos(a + s) * d;
  const hy = (d, s) => y2 - Math.sin(a + s) * d;
  return `<g stroke="${color}" stroke-width="2.2" fill="none" stroke-linecap="round"><path d="M ${x1} ${y1} L ${x2} ${y2}"/><path d="M ${hx(6, 0.5)} ${hy(6, 0.5)} L ${x2} ${y2} L ${hx(6, -0.5)} ${hy(6, -0.5)}"/></g>`;
};

const berry = (x, y, r = 4.5, fill = BERRY) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${INK}" stroke-width="0.9"/><circle cx="${x - r * 0.35}" cy="${y - r * 0.35}" r="${r * 0.28}" fill="#fff" opacity="0.7"/>`;
const flour = (x, y) => `<path d="M ${x - 7} ${y + 3} Q ${x} ${y - 7} ${x + 7} ${y + 3} Z" fill="#efe3c8" stroke="${INK}" stroke-width="0.9"/>`;
const pinch = (x, y) => `<path d="M ${x} ${y - 5} L ${x + 1.6} ${y - 1.4} L ${x + 5} ${y} L ${x + 1.6} ${y + 1.4} L ${x} ${y + 5} L ${x - 1.6} ${y + 1.4} L ${x - 5} ${y} L ${x - 1.6} ${y - 1.4} Z" fill="#8a4fb0" stroke="${INK}" stroke-width="0.7"/>`;
const stone = (x, y) => `<path d="M ${x - 9} ${y + 4} Q ${x - 8} ${y - 6} ${x} ${y - 6} Q ${x + 9} ${y - 5} ${x + 9} ${y + 4} Z" fill="#8a8496" stroke="${INK}" stroke-width="1"/>`;
const clown = (x, y) => `
  <rect x="${x - 6}" y="${y - 12}" width="12" height="12" rx="3" fill="#f2c94c" stroke="${INK}" stroke-width="0.9"/>
  <circle cx="${x - 2.5}" cy="${y - 7}" r="1" fill="${RED}"/><circle cx="${x + 2.5}" cy="${y - 4}" r="1" fill="${RED}"/>
  <circle cx="${x}" cy="${y - 18}" r="5.5" fill="#fbf7f0" stroke="${INK}" stroke-width="0.9"/>
  <circle cx="${x}" cy="${y - 17.5}" r="1.5" fill="${RED}"/>
  <circle cx="${x - 5.5}" cy="${y - 20}" r="2.6" fill="${RED}"/><circle cx="${x + 5.5}" cy="${y - 20}" r="2.6" fill="${RED}"/>`;
const mime = (x, y) => `
  <rect x="${x - 5}" y="${y - 13}" width="10" height="13" fill="#fff" stroke="${INK}" stroke-width="0.9"/>
  ${[0, 3, 6, 9].map((d) => `<line x1="${x - 5}" y1="${y - 12 + d}" x2="${x + 5}" y2="${y - 12 + d}" stroke="${INK}" stroke-width="1.3"/>`).join('')}
  <circle cx="${x}" cy="${y - 18}" r="5" fill="#fff" stroke="${INK}" stroke-width="0.9"/>
  <path d="M ${x - 5} ${y - 21} Q ${x} ${y - 27} ${x + 5} ${y - 21} Z" fill="${INK}"/>`;
const ticket = (x, y, inner) => `<rect x="${x - 14}" y="${y - 8}" width="28" height="14" rx="5" fill="${PAPER}" stroke="${GOLD}" stroke-width="1"/>${inner}`;
const medallion = (x, y, inner, ring = GOLD) => `<circle cx="${x}" cy="${y}" r="9" fill="${PAPER}" stroke="${ring}" stroke-width="2"/>${inner}`;

/** Somebody who is not the figure: a coat, a face, and their arms where they are wanted. */
const someone = (x, y, { coat = '#4a5a4a', arms = '', alpha = 1 } = {}) => `<g opacity="${alpha}"><path d="M ${x - 3} ${y - 9} L ${x - 4} ${y} M ${x + 3} ${y - 9} L ${x + 4} ${y}" stroke="${INK}" stroke-width="1.8" stroke-linecap="round"/><path d="M ${x - 6} ${y - 21} h 12 l 1.4 13 h -14.8 Z" fill="${coat}" stroke="${INK}" stroke-width="0.9"/><circle cx="${x}" cy="${y - 27}" r="5" fill="#e8bd96" stroke="${INK}" stroke-width="0.9"/><circle cx="${x - 1.8}" cy="${y - 27.5}" r="0.8" fill="${INK}"/><circle cx="${x + 1.8}" cy="${y - 27.5}" r="0.8" fill="${INK}"/>${arms}</g>`;
const noHat = (x, y) => `<g stroke="${INK}" stroke-width="1" fill="none" stroke-dasharray="2 2"><ellipse cx="${x}" cy="${y}" rx="8" ry="2.4"/><path d="M ${x - 5} ${y} a 5 5 0 0 1 10 0"/></g>`;
const feet = (x, y, color = GOLD) => [-5, 5].map((d, i) => `<g fill="${color}" stroke="${INK}" stroke-width="0.7"><ellipse cx="${x + d}" cy="${y - i * 3}" rx="2.6" ry="4"/><ellipse cx="${x + d}" cy="${y + 6 - i * 3}" rx="1.9" ry="2"/></g>`).join('');
const way = (x, y, mark, lit = false) => `<circle cx="${x}" cy="${y}" r="8" fill="${lit ? GOLD : PAPER}" stroke="${GOLD}" stroke-width="1.8"/><text x="${x}" y="${y + (mark === '^' ? 6.4 : 4)}" font-size="12" font-weight="700" font-family="ui-monospace, monospace" fill="${INK}" text-anchor="middle">${mark}</text>`;

/** Each pane: what is in the strip of road. w × h is 160 × 90. */
const PANES = Object.freeze({
  knock: () => `${stone(80, 30)}${arrow(80, 40, 80, 52, RED)}${figure(80, 84, { tilt: 0.45 })}<circle cx="80" cy="70" r="15" fill="none" stroke="${RED}" stroke-width="1.6" stroke-dasharray="3 3"/>`,
  edge: () => `${figure(80, 84, { tilt: 0.9 })}${arrow(92, 62, 122, 62)}<text x="122" y="80" font-size="9" font-family="Georgia, serif" fill="${INK}" text-anchor="middle">lean</text>`,
  take: () => `${stone(64, 34)}${figure(80, 84, { tilt: 0.3 })}<g font-family="Georgia, serif" font-size="9" fill="${INK}"><rect x="112" y="40" width="36" height="5" rx="2" fill="#efe3c8" stroke="${INK}" stroke-width="0.6"/><rect x="112" y="40" width="18" height="5" rx="2" fill="${CRUST}"/><rect x="112" y="52" width="36" height="5" rx="2" fill="#efe3c8" stroke="${INK}" stroke-width="0.6"/><rect x="112" y="52" width="26" height="5" rx="2" fill="${BERRY}"/></g>`,
  hop: () => `<rect x="4" y="60" width="152" height="12" fill="#3a2716" stroke="#6a4a2c" stroke-width="2"/><path d="M 50 88 Q 80 6 110 88" fill="none" stroke="${GOLD}" stroke-width="1.4" stroke-dasharray="2 3"/>${figure(80, 50)}${arrow(122, 84, 122, 50)}`,
  shaken: () => `<ellipse cx="80" cy="24" rx="16" ry="6" fill="#2a1d12"/><path d="M 80 32 v 8" stroke="${INK}" stroke-width="1" stroke-dasharray="2 2"/>${figure(80, 86, { tilt: -0.55 })}<path d="M 58 54 l -6 -3 M 58 60 l -7 0 M 102 54 l 6 -3 M 102 60 l 7 0" stroke="${INK}" stroke-width="1.2"/><circle cx="80" cy="72" r="15" fill="none" stroke="${RED}" stroke-width="1.6" stroke-dasharray="1 4"/><path d="M 112 70 a 8 8 0 1 1 0.1 0 Z M 112 70 v -8" fill="none" stroke="${RED}" stroke-width="1.2"/>`,
  wap: () => `${clown(118, 40)}${figure(48, 84)}<path d="M 56 66 Q 90 30 112 30" fill="none" stroke="${GOLD}" stroke-width="1.6" stroke-dasharray="3 3"/><path d="M 108 24 l 8 4 l -8 4 Z" fill="${CRUST}" stroke="${INK}" stroke-width="0.8"/>`,
  taste: () => `${clown(110, 62)}${ticket(110, 34, `${berry(102, 33, 3.6)}<circle cx="112" cy="33" r="3.6" fill="#fff" stroke="${GOLD}"/><circle cx="121" cy="33" r="3.6" fill="#fff" stroke="${GOLD}"/>`)}${figure(44, 84)}${arrow(58, 60, 92, 50)}`,
  order: () => `${berry(30, 30)}<text x="42" y="34" font-size="10" fill="${INK}">→</text>${berry(58, 30)}<text x="70" y="34" font-size="10" fill="${INK}">→</text>${pinch(86, 30)}<text x="100" y="34" font-size="10" fill="${INK}">=</text><path d="M 112 22 h 30 v 4 q -2 16 -15 16 q -13 0 -15 -16 Z" fill="#d86aa0" stroke="${INK}" stroke-width="1"/><text x="80" y="64" font-size="10" font-family="Georgia, serif" fill="${INK}" text-anchor="middle">first · second · third</text>`,
  pantry: () => `<text x="30" y="36" font-size="22" font-family="Georgia, serif" fill="${GOLD}" text-anchor="middle">~</text>${berry(66, 28)}${arrow(78, 30, 98, 30)}<path d="M 108 18 h 34 v 26 h -34 Z" fill="${PAPER}" stroke="${INK}" stroke-width="1"/><path d="M 108 26 h 34" stroke="${INK}" stroke-width="0.8"/>${figure(80, 88, { pie: true })}`,
  sill: () => `${medallion(40, 34, berry(40, 34, 3.6))}${medallion(80, 34, flour(80, 35))}${medallion(120, 34, `<path d="M 120 29 l 4 5 l -4 5 l -4 -5 Z" fill="#7d6a52"/>`)}<text x="80" y="18" font-size="9" font-family="Georgia, serif" fill="${INK}" text-anchor="middle">which came second?</text>${figure(80, 88)}${arrow(80, 66, 80, 50)}`,
  ground: () => `${[0, 1, 2, 3].map((i) => `<path d="M ${10 + i * 38} 84 q 9 -9 18 0 q 9 -9 18 0" stroke="#8a6a44" stroke-width="2" fill="none"/>`).join('')}${[0, 1, 2].map((i) => `<path d="M ${28 + i * 38} 72 q 9 -8 18 0 q 9 -8 18 0" stroke="#5f8f78" stroke-width="1.6" fill="none" opacity="0.8"/>`).join('')}${figure(80, 66)}<path d="M 46 40 v 16 m -5 -5 l 5 5 l 5 -5" stroke="${GOLD}" stroke-width="1.8" fill="none"/><path d="M 114 56 v -16 m -5 5 l 5 -5 l 5 5" stroke="${GOLD}" stroke-width="1.8" fill="none"/>`,
  parcel: () => `${figure(52, 78)}<rect x="66" y="48" width="26" height="20" rx="2" fill="#4c6a86" stroke="${INK}" stroke-width="1"/><path d="M76 48 v20 M66 58 h26 M76 48 q-8 -9 -6 0 M76 48 q8 -9 6 0" stroke="#e8d9a8" stroke-width="1.6" fill="none"/><path d="M100 58 h18 m-5 -4 l5 4 l-5 4" stroke="${GOLD}" stroke-width="1.6" fill="none"/><path d="M126 80 V40 q9 -10 18 0 V80Z" fill="#8a5a44" stroke="${INK}" stroke-width="1"/><circle cx="140" cy="61" r="1.4" fill="${GOLD}"/><path d="M120 80 h30" stroke="${INK}" stroke-width="2"/>`,
  folio: () => `${mime(46, 60)}<rect x="66" y="28" width="30" height="38" fill="#f8f3e6" stroke="${INK}" stroke-width="1"/><path d="M68 34 h26 M68 42 h26" stroke="#6f93b0" stroke-width="6"/><path d="M68 51 h18" stroke="#c0407f" stroke-width="6"/><rect x="62" y="24" width="38" height="46" rx="3" fill="none" stroke="#8fa9bf" stroke-width="1.8"/><path d="M84 25 l-14 44" stroke="#fff" stroke-width="3" opacity="0.7"/>${figure(126, 86)}<path d="M118 62 q-7 -3 -12 -8 M119 56 q-6 -3 -10 -8" stroke="${GOLD}" stroke-width="1.5" fill="none"/>`,
  mime: () => `${mime(64, 58)}<g stroke="#5a7896" stroke-width="1.4" fill="none">${[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([sx, sy]) => `<path d="M ${100 + sx * 12} ${44 + sy * 4} v ${sy * 8} h ${-sx * 8}"/>`).join('')}</g>${figure(132, 88)}<path d="M 124 66 Q 112 56 104 48" stroke="${GOLD}" stroke-width="1.4" stroke-dasharray="3 3" fill="none"/>`,
  neighbour: () => `<rect x="104" y="44" width="16" height="22" fill="#3e4a38" stroke="${INK}" stroke-width="0.9"/><circle cx="112" cy="38" r="6" fill="#e2b48c" stroke="${INK}" stroke-width="0.9"/><path d="M 118 54 q 10 -6 14 2 q -4 6 -14 2 Z" fill="#c98a3e" stroke="${INK}" stroke-width="0.8"/>${figure(44, 84)}<path d="M 56 62 Q 80 40 102 46" fill="none" stroke="${GOLD}" stroke-width="1.4" stroke-dasharray="3 3"/><path d="M 112 18 c -6 -6 -12 2 0 9 c 12 -7 6 -15 0 -9 Z" fill="${RED}"/>`,
  tilt: () => `${figure(72, 78, { tilt: 0.5 })}<path d="M 50 70 A 24 24 0 0 0 94 70" fill="none" stroke="${INK}" stroke-width="5.4" stroke-linecap="round"/><path d="M 50 70 A 24 24 0 0 0 94 70" fill="none" stroke="#fffaf0" stroke-width="3.4" stroke-linecap="round"/><path d="M 80 82.6 A 24 24 0 0 0 94 70" fill="none" stroke="${GOLD}" stroke-width="3.4" stroke-linecap="round"/>${berry(87, 75, 4)}${feet(122, 68)}<path d="M 100 56 q 8 -6 15 -1" stroke="${GOLD}" stroke-width="1.8" fill="none" stroke-linecap="round"/><path d="M 111 51 l 4.4 4 l -5.6 2" stroke="${GOLD}" stroke-width="1.8" fill="none" stroke-linecap="round"/>`,
  ways: () => `${['=', '^', '~', '…', '♪'].map((m, i) => way(24 + i * 28, 16, m, i === 1 || i === 2)).join('')}${berry(80, 42)}${figure(80, 88)}${way(58, 62, '^', true)}${way(102, 62, '~', true)}`,
  ask: () => `${clown(112, 64)}<rect x="88" y="26" width="48" height="15" rx="5" fill="${PAPER}" stroke="${GOLD}" stroke-width="1"/>${berry(97, 33.5, 3.4)}<circle cx="107" cy="33.5" r="3.4" fill="#fff" stroke="${GOLD}"/><circle cx="126" cy="33.5" r="6.4" fill="${GOLD}"/><text x="126" y="37.6" font-size="10" font-weight="700" font-family="ui-monospace, monospace" fill="${INK}" text-anchor="middle">~</text>${figure(40, 84)}<path d="M 52 62 Q 84 78 100 52" fill="none" stroke="${GOLD}" stroke-width="1.6" stroke-dasharray="3 3"/>`,
  relief: () => `${noHat(48, 12)}${someone(48, 48, { coat: '#3f6f66', arms: `<path d="M 42 30 L 35 38 M 54 30 L 61 38" stroke="${INK}" stroke-width="1.6" stroke-linecap="round"/>` })}${noHat(112, 12)}${someone(112, 48, { coat: '#24344f', arms: `<path d="M 106 30 L 99 38 M 118 30 L 125 38" stroke="${INK}" stroke-width="1.6" stroke-linecap="round"/>` })}${figure(80, 88)}${arrow(92, 72, 106, 56)}`,
  pass: () => `<g stroke="${INK}" stroke-width="1.6" fill="none" stroke-linecap="round"><circle cx="66" cy="42" r="5.6"/><rect x="60" y="49" width="12" height="14"/><path d="M 63 63 L 62 76 M 69 63 L 70 76 M 71 52 L 78 60"/></g><circle cx="64.2" cy="41.5" r="0.9" fill="${INK}"/><circle cx="67.8" cy="41.5" r="0.9" fill="${INK}"/>${someone(96, 76, { coat: '#e2573f', arms: `<path d="M 91 57 L 84 61" stroke="${INK}" stroke-width="1.8" stroke-linecap="round"/>` })}<ellipse cx="81" cy="62" rx="13" ry="4.2" fill="${CRUST}" stroke="${INK}" stroke-width="1"/><ellipse cx="80" cy="25" rx="8" ry="2.6" fill="${INK}"/><path d="M 75 25 a 5 4.6 0 0 1 10 0" fill="${INK}"/><path d="M 62 28 Q 70 14 78 18 M 86 18 Q 96 20 98 32" stroke="${GOLD}" stroke-width="1.5" fill="none" stroke-dasharray="3 3"/>`,
  clothes: () => `${someone(40, 70, { coat: '#24344f' })}${arrow(56, 46, 84, 46)}<path d="M 64 26 h 14 l 1.6 13 h -17 Z" fill="#24344f" stroke="${RED}" stroke-width="1"/><path d="M 71 26 v 13" stroke="${RED}" stroke-width="0.9"/>${figure(114, 80)}<path d="M 99 67 h 9 v 13 q -4.6 -2 -9 0 Z" fill="#24344f" stroke="${INK}" stroke-width="0.8"/><circle cx="105" cy="72" r="0.9" fill="${GOLD}"/><circle cx="105" cy="75.4" r="0.9" fill="${GOLD}"/>`
});

/** The pane ids there are. */
export const PANE_IDS = Object.freeze(Object.keys(PANES));

let made = 0;
/**
 * One pane as an SVG string.
 * @param {string} id @param {{ w?: number, h?: number, label?: string }} [opts]
 */
export function paneSVG(id, { w = 160, h = 90, label = '' } = {}) {
  const draw = PANES[/** @type {keyof typeof PANES} */ (id)];
  if (!draw) return '';
  made += 1;
  const clip = `pane-${id}-${made}`;
  return `<svg class="pie-pane" viewBox="0 0 160 90" width="${w}" height="${h}" role="img" aria-label="${label || id}"><defs><clipPath id="${clip}"><rect x="0" y="0" width="160" height="90" rx="8"/></clipPath></defs><g clip-path="url(#${clip})"><rect x="0" y="0" width="160" height="90" fill="${PAPER}"/>${lanes(160, 90)}${draw()}</g><rect x="0.5" y="0.5" width="159" height="89" rx="8" fill="none" stroke="${GOLD}" stroke-opacity="0.7"/></svg>`;
}
