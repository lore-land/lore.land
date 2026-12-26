/**
 * pie/ui/parcel-shelf.mjs — what the parcels were, and whose label is whose (/pie/ #pie-parcels).
 *
 * An opened parcel is a picture, what was in it, and the label it came with, which is true of one of the others. Take
 * a label, then the parcel it describes: right, and they are tied; wrong, and nothing is lost. The ring beside them
 * is the book's thirteen, with a line for every label tied (story/parcels.mjs has the rule, and the last word).
 */
import { LAST, PARCELS, closed, labelled, opened, parcelSrc, readShelf, tie } from '../story/parcels.mjs';

const R = 82;
const at = (i, r = R) => { const a = -Math.PI / 2 + (i / PARCELS.length) * Math.PI * 2; return [100 + Math.cos(a) * r, 100 + Math.sin(a) * r]; };

/** The ring of thirteen, with a line for each tied label. @param {import('../story/parcels.mjs').Shelf} shelf */
export function ringSVG(shelf) {
  const lines = PARCELS.map((p, i) => {
    if (!shelf.tied.includes(p.id)) return '';
    const [x1, y1] = at(i);
    const [x2, y2] = at(PARCELS.indexOf(/** @type {any} */ (labelled(p.id))));
    return `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" pathLength="1"/>`;
  }).join('');
  const knots = PARCELS.map((p, i) => {
    const [x, y] = at(i);
    return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${shelf.kept[p.id] ? 8 : 5}"${shelf.kept[p.id] ? ` fill="${p.wrap[0]}"` : ' class="is-shut"'}/>`;
  }).join('');
  const words = `${opened(shelf)} of ${PARCELS.length} parcels opened, ${shelf.tied.length} labels tied`;
  return `<svg class="parcel-ring${closed(shelf) ? ' is-closed' : ''}" viewBox="0 0 200 200" role="img" aria-label="${words}"><circle cx="100" cy="100" r="${R}" class="parcel-ring-road"/><g class="parcel-ring-string">${lines}</g>${knots}</svg>`;
}

export function initParcelShelf({ record, writeRecord, nodeOf, setting, say }) {
  const root = document.querySelector('[data-pie-parcels]');
  if (!root) return { paint() {} };
  const body = root.querySelector('[data-pie-parcels-body]');
  const status = root.querySelector('[data-pie-parcels-status]');
  /** The label in hand, by the parcel it came on. */
  let held = '';
  const tell = (text) => { status.textContent = text; say?.(text); };

  const picture = (p, cls = '') => {
    const img = nodeOf('img', cls);
    Object.assign(img, { src: parcelSrc(p.id), alt: p.alt, loading: 'lazy', decoding: 'async' });
    [img.width, img.height] = p.size;
    return img;
  };
  const focusOn = (selector) => body.querySelector(selector)?.focus({ preventScroll: true });

  const take = (id) => {
    held = held === id ? '' : id;
    paint();
    focusOn(`[data-label="${id}"]`);
    if (held) tell('Label in hand. Which parcel is it true of?');
    else tell('You put the label back.');
  };
  const give = (to) => {
    const from = held;
    const { shelf, right, closed: done } = tie(readShelf(record.parcels), from, to);
    held = '';
    if (right) { record.parcels = shelf; writeRecord(record); }
    paint();
    const name = (id) => PARCELS.find((p) => p.id === id).name;
    if (!right) { focusOn(`[data-label="${from}"]`); tell(`Not ${name(to)}. The label goes back on ${name(from)}, no harm done.`); return; }
    focusOn(`[data-parcel="${to}"]`);
    tell(done ? `Tied, and that was the last of them. ${LAST.name}.` : shelf.tied.length === 5 ? 'Tied. Five of them now, and the string holds a knock longer on the road.' : 'Tied.');
    if (done) body.querySelector('.parcel-last')?.scrollIntoView({ block: 'nearest', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  };

  function paint() {
    const shelf = readShelf(record.parcels);
    const seen = opened(shelf);
    const parts = [];
    const head = nodeOf('div', 'parcel-head');
    const ring = nodeOf('div', 'parcel-ring-box');
    ring.innerHTML = ringSVG(shelf);
    const words = nodeOf('div', 'parcel-words');
    words.append(nodeOf('p', 'parcel-count', seen
      ? `${seen} of ${PARCELS.length} opened. ${shelf.tied.length} label${shelf.tied.length === 1 ? '' : 's'} tied.`
      : 'None opened yet. There is one in the lanes each chapter; carry it to the next doorstep.'));
    if (seen && !shelf.tied.length) words.append(nodeOf('p', '', 'Every label is true, and none is on its own parcel. Take a label, then the parcel it describes.'));
    if (setting('parcels') !== 'carry') words.append(nodeOf('p', 'parcel-off', 'Parcels are not on your road just now: Setup, The company, Parcels.'));
    head.append(ring, words);
    parts.push(head);
    if (closed(shelf)) {
      const last = nodeOf('figure', 'parcel-last');
      const cap = nodeOf('figcaption', '');
      cap.append(nodeOf('b', '', LAST.name), nodeOf('span', '', LAST.opened), nodeOf('small', '', 'Every carry begins with one knock already half caught.'));
      last.append(picture(LAST), cap);
      parts.push(last);
    }
    const list = nodeOf('ul', 'parcel-list');
    PARCELS.forEach((p, i) => {
      const li = nodeOf('li', `parcel${shelf.kept[p.id] ? '' : ' is-shut'}${held === p.id ? ' is-held' : ''}`);
      li.dataset.parcel = p.id;
      li.tabIndex = -1;
      li.style.setProperty('--paper', p.wrap[0]);
      li.style.setProperty('--string', p.wrap[1]);
      if (!shelf.kept[p.id]) {
        li.append(nodeOf('span', 'parcel-wrapped'), nodeOf('p', 'parcel-where', `Tied up still. In the lanes in Chapter ${i + 1}, and again in ${i + 14}.`));
        list.append(li);
        return;
      }
      const label = nodeOf('button', 'parcel-label', p.label);
      label.type = 'button';
      label.dataset.label = p.id;
      const tied = shelf.tied.includes(p.id);
      const about = labelled(p.id);
      label.setAttribute('aria-pressed', held === p.id ? 'true' : 'false');
      if (tied) { label.disabled = true; label.classList.add('is-tied'); }
      else label.addEventListener('click', () => take(p.id));
      li.append(picture(p), nodeOf('b', 'parcel-name', p.name), nodeOf('p', 'parcel-opened', p.opened), label);
      if (tied && about) li.append(nodeOf('p', 'parcel-true', `True of ${about.name}.`));
      if (held && held !== p.id) {
        const pickIt = nodeOf('button', 'parcel-pick', 'It describes this one');
        pickIt.type = 'button';
        pickIt.setAttribute('aria-label', `The label describes ${p.name}`);
        pickIt.addEventListener('click', () => give(p.id));
        li.append(pickIt);
      }
      list.append(li);
    });
    parts.push(list);
    body.replaceChildren(...parts);
  }
  paint();
  return { paint };
}
