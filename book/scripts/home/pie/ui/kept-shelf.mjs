// @ts-check
/**
 * pie/ui/kept-shelf.mjs — Setup › Ledger › Caught and worn: the grid of five things caught five ways (sim/ways.mjs),
 * and the clothes that have been lent on (sim/clothes.mjs).
 *
 * The grid is a table a reader can walk by row and column: a row is a thing, a column a way of catching it, and a
 * square is stamped the first time the two are put together. A whole row or a whole column is worth something for
 * good, and says so. The clothes hang on a stand, with the marks they have come back with; one that has not been lent
 * yet is its outline, and whose it is.
 *
 * Everything is handed in, as the rest of pie/ui/ is. Nothing here changes the game but the one choice it offers:
 * a garment that has been lent can be put on for every carry.
 */
import { CLOTHES, CLOTHES_IDS, MARKS, readWardrobe } from '../sim/clothes.mjs';
import { INGREDIENTS } from '../sim/sequences.mjs';
import { LINE, THING_IDS, WAYS, WAY_IDS, gridOf, pairId } from '../sim/ways.mjs';
import { drawWorn } from '../render/wear.mjs';

/** What is drawn on the road for each thing that goes in the bowl. @type {Readonly<Record<string, string>>} */
const SPRITE_OF = Object.freeze({ berry: 'berry', flour: 'pile', bone: 'boneberry', bane: 'baneberry', furrow: 'furrow' });

/** @param {string} text */
const cap = (text) => text.charAt(0).toUpperCase() + text.slice(1);
/** @param {readonly string[]} list */
const listed = (list) => (list.length < 2 ? list.join('') : `${list.slice(0, -1).join(', ')} and ${list[list.length - 1]}`);

/** The line over the grid: how much of it there is, and what its whole lines are worth. @param {Record<string, number>} kept */
export function gridSays(kept) {
  const g = gridOf(kept);
  if (!g.made) return 'Nothing stamped yet. Catch a thing in a way and its square is stamped: hop something low and you hold a toss, and the next thing you catch is tossed.';
  const lines = [
    ...g.things.map((t) => `${cap(INGREDIENTS[/** @type {keyof typeof INGREDIENTS} */ (t)].word)} is caught every way, and gives a quarter more.`),
    ...g.ways.map((w) => `Everything is caught ${WAYS[w].word}, and it stays in your hands half as long again.`)
  ];
  if (g.made === g.of) return `All ${g.of}: five things, five ways. The rim of the plate is gold.`;
  return `${g.made} of ${g.of} stamped. ${lines.length ? lines.join(' ') : 'A whole row or a whole column is worth something for good.'}`;
}

/** What a garment has been through, in words. @param {import('../sim/clothes.mjs').Worn | undefined} worn */
export function wornSays(worn) {
  if (!worn || (!worn.worn && !worn.home)) return '';
  const times = (/** @type {number} */ n) => (n === 1 ? 'once' : n === 2 ? 'twice' : `${n} times`);
  const marks = [...new Set(worn.marks.filter((m) => m !== 'none'))].map((m) => MARKS[m]);
  return [
    worn.worn ? `Worn ${times(worn.worn)}` : '',
    worn.home ? `${worn.worn ? 'home' : 'Home'} ${times(worn.home)}` : ''
  ].filter(Boolean).join(', ') + (marks.length ? `. It has ${listed(marks)} on it.` : '.');
}

/**
 * @param {{
 *   nodeOf: <T extends keyof HTMLElementTagNameMap>(tag: T, className?: string, text?: string) => HTMLElementTagNameMap[T],
 *   record: { ways?: Record<string, number>, clothes?: unknown },
 *   setting: (key: string) => unknown,
 *   drawSprite: (canvas: HTMLCanvasElement, kind: string, size: number) => void,
 *   onWear: (id: string) => void
 * }} deps onWear: a garment chosen for every carry, or 'lent' for whatever is lent
 * @returns {HTMLElement[]}
 */
export function keptBody({ nodeOf, record, setting, drawSprite, onWear }) {
  const kept = record.ways || {};
  const g = gridOf(kept);

  // ─── The grid ───
  const table = nodeOf('table', 'pie-kept-grid');
  table.append(nodeOf('caption', 'sr-only', 'Five things down, five ways of catching them across'));
  const head = nodeOf('thead', '');
  const headRow = nodeOf('tr', '');
  const corner = nodeOf('td', '');
  headRow.append(corner);
  WAY_IDS.forEach((way) => {
    const th = nodeOf('th', g.ways.includes(way) ? 'is-whole' : '');
    th.scope = 'col';
    const mark = nodeOf('b', '', WAYS[way].mark);
    mark.setAttribute('aria-hidden', 'true');
    th.append(mark, nodeOf('span', '', WAYS[way].word));
    headRow.append(th);
  });
  head.append(headRow);
  const body = nodeOf('tbody', '');
  THING_IDS.forEach((thing) => {
    const row = nodeOf('tr', g.things.includes(thing) ? 'is-whole' : '');
    row.dataset.thing = thing;
    const th = nodeOf('th', '');
    th.scope = 'row';
    const art = nodeOf('canvas', '');
    art.setAttribute('aria-hidden', 'true');
    th.append(art, nodeOf('span', '', INGREDIENTS[/** @type {keyof typeof INGREDIENTS} */ (thing)].word));
    try { drawSprite(art, SPRITE_OF[thing], 40); } catch { art.remove(); }
    row.append(th);
    WAY_IDS.forEach((way) => {
      const n = kept[pairId(thing, way)] || 0;
      const cell = nodeOf('td', `${n ? 'is-stamped' : ''}${g.ways.includes(way) ? ' is-whole' : ''}`.trim());
      cell.dataset.pair = pairId(thing, way);
      const mark = nodeOf('b', '', n ? WAYS[way].mark : '·');
      mark.setAttribute('aria-hidden', 'true');
      cell.append(mark, nodeOf('span', 'sr-only', n ? `caught ${n} time${n === 1 ? '' : 's'}` : 'not yet'));
      if (n) cell.title = `${cap(INGREDIENTS[/** @type {keyof typeof INGREDIENTS} */ (thing)].word)}, ${WAYS[way].word}: ${n} time${n === 1 ? '' : 's'}`;
      row.append(cell);
    });
    body.append(row);
  });
  table.append(head, body);

  // ─── Where each way comes from, and what it does to a pie ───
  const key = nodeOf('dl', 'pie-kept-ways');
  WAY_IDS.forEach((way) => {
    const w = WAYS[way];
    const dt = nodeOf('dt', '');
    const mark = nodeOf('b', '', w.mark);
    mark.setAttribute('aria-hidden', 'true');
    dt.append(mark, ` ${cap(w.word)}`);
    key.append(dt, nodeOf('dd', '', `From ${w.from}. A pie made this way ${w.does}.`));
  });

  // ─── The clothes ───
  const wardrobe = readWardrobe(record.clothes);
  const now = String(setting('clothes'));
  const rail = nodeOf('ul', 'pie-kept-clothes');
  CLOTHES_IDS.forEach((id) => {
    const garment = CLOTHES[id];
    const worn = wardrobe[id];
    const lent = Boolean(worn && (worn.worn || worn.home));
    const li = nodeOf('li', `${lent ? '' : 'is-unlent'}${now === id ? ' is-chosen' : ''}`.trim());
    li.dataset.garment = id;
    const art = nodeOf('canvas', '');
    art.setAttribute('aria-hidden', 'true');
    drawOnStand(art, id, { lent, marks: worn?.marks || [] });
    const words = nodeOf('div', '');
    words.append(nodeOf('b', '', cap(garment.name.replace(/^the /, ''))), nodeOf('p', '', garment.does), nodeOf('small', '', lent ? wornSays(worn) : 'Not lent to you yet.'));
    li.append(art, words);
    if (lent) {
      const wear = nodeOf('button', 'pie-setup-give', now === id ? 'Put it back' : 'Wear it every carry');
      wear.type = 'button';
      wear.dataset.key = 'clothes';
      wear.dataset.value = now === id ? 'lent' : id;
      wear.setAttribute('aria-pressed', now === id ? 'true' : 'false');
      wear.addEventListener('click', () => onWear(now === id ? 'lent' : id));
      li.append(wear);
    }
    rail.append(li);
  });
  const seen = CLOTHES_IDS.filter((id) => wardrobe[id]?.worn || wardrobe[id]?.home).length;

  const parts = [
    nodeOf('p', 'pie-setup-subhead', 'Five things, five ways'),
    nodeOf('p', 'pie-setup-note', gridSays(kept)),
    table,
    key
  ];
  if (setting('caught') !== 'ways') parts.splice(2, 0, nodeOf('p', 'pie-setup-note', 'How things are caught is not counted on your road just now. Company, Caught, turns it on.'));
  parts.push(
    nodeOf('p', 'pie-setup-subhead', 'Clothes'),
    nodeOf('p', 'pie-setup-note', `${seen} of ${CLOTHES_IDS.length} lent to you so far. Whoever hands the pie on lends the next carrier what they are wearing, and each garment is cut for one way of tipping it.`)
  );
  if (now === 'own') parts.push(nodeOf('p', 'pie-setup-note', 'Everyone keeps their own clothes on your road just now. Company, Clothes, has them lent on.'));
  else if (Object.hasOwn(CLOTHES, now)) parts.push(nodeOf('p', 'pie-setup-note', `Every carry starts in ${CLOTHES[now].name} and ends in it. Put it back on its stand to have clothes lent on again.`));
  parts.push(rail);
  return parts;
}

/** A garment on a dressmaker's stand; before it has been lent, only its outline. @param {HTMLCanvasElement} canvas @param {string} id @param {{ lent: boolean, marks: readonly string[] }} how */
function drawOnStand(canvas, id, { lent, marks }) {
  const size = 72;
  const ratio = Math.min(globalThis.devicePixelRatio || 1, 2);
  canvas.width = size * ratio;
  canvas.height = size * ratio;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  ctx.translate(size / 2, 56);
  ctx.scale(1.3, 1.3);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.strokeStyle = 'rgba(96, 70, 44, 0.9)';
  ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.moveTo(0, -4); ctx.lineTo(0, 8); ctx.moveTo(-8, 10); ctx.quadraticCurveTo(0, 5, 8, 10); ctx.stroke();
  ctx.fillStyle = '#e9ddc6';
  ctx.beginPath(); ctx.moveTo(-3, -36); ctx.lineTo(3, -36); ctx.lineTo(3.4, -33); ctx.quadraticCurveTo(12, -32, 11, -24); ctx.quadraticCurveTo(8.4, -16, 10.4, -5); ctx.quadraticCurveTo(0, -1, -10.4, -5); ctx.quadraticCurveTo(-8.4, -16, -11, -24); ctx.quadraticCurveTo(-12, -32, -3.4, -33); ctx.closePath();
  ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.arc(0, -38, 2.2, 0, Math.PI * 2); ctx.fillStyle = '#9a7146'; ctx.fill();
  if (!lent) ctx.globalAlpha = 0.24;
  drawWorn(ctx, id, 0, 0, { marks: lent ? marks : [] });
}
