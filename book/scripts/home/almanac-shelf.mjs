/**
 * almanac-shelf.mjs — how the almanac is looked through: its chapter sets, a shelf of small tiles or the full cards,
 * what is shown (all, kept, still to find, one chapter's), and the creatures drawn as specimens.
 *
 * The almanac page paints the cards; this dresses them after each paint. The choices stay in this browser
 * (lore.almanac.view.v1). On a phone the shelf of tiles is where it opens, until the reader chooses the cards.
 */
import { allSets, setOf } from '../modules/almanac-sets.mjs';
import { drawSpecimen } from './pie/render/fauna.mjs';
import { palette, mix } from './pie/sim/record.mjs';

const VIEW_KEY = 'lore.almanac.view.v1';
const WORDS = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen',
  'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen', 'Twenty', 'Twenty-One', 'Twenty-Two', 'Twenty-Three',
  'Twenty-Four', 'Twenty-Five', 'Twenty-Six'];

const readView = () => {
  let v = {};
  try { v = JSON.parse(localStorage.getItem(VIEW_KEY) || '{}') || {}; } catch { v = {}; }
  const narrow = window.matchMedia('(max-width: 40rem)').matches;
  return {
    layout: v.layout === 'cards' || v.layout === 'shelf' ? v.layout : narrow ? 'shelf' : 'cards',
    show: ['all', 'kept', 'tofind'].includes(v.show) ? v.show : 'all',
    chapter: Number.isInteger(v.chapter) && v.chapter > 0 ? v.chapter : 0
  };
};
const writeView = (v) => { try { localStorage.setItem(VIEW_KEY, JSON.stringify(v)); } catch { /* this visit only */ } };

/**
 * @param {{ data: any, readAlmanac: () => Record<string, any>, el: (tag: string, attrs?: object, ...children: any[]) => HTMLElement, total: number }} deps
 */
export function initShelf({ data, readAlmanac, el, total }) {
  let view = readView();
  const shelves = () => [...document.querySelectorAll('.almanac-shelf[data-kind] .almanac-cards')];
  const firstShelf = document.querySelector('.almanac-shelf[data-kind]');
  if (!firstShelf) return { dress: () => {} };

  /* ─── The chapter sets: one tile a chapter, its wonders kept there of all that live there ─── */
  const sets = el('section', { className: 'almanac-sets', 'aria-labelledby': 'sets-title' });
  const setsHead = el('div', { className: 'almanac-shelf-head' },
    el('h2', { id: 'sets-title' }, 'Chapter sets'), el('p', { className: 'almanac-shelf-count', 'data-sets-count': '' }));
  const setsLede = el('p', { className: 'almanac-shelf-lede' }, 'Every chapter keeps a set: the wonders that live there. A wonder counts toward a chapter once you have kept it in that chapter, so a set is a reason to go back. Choose a chapter to see only its set.');
  const setsList = el('ol', { className: 'almanac-sets-list' });
  sets.append(setsHead, setsLede, setsList);
  (document.querySelector('.almanac-figure') || firstShelf).after(sets);

  /* ─── The controls: tiles or cards, what is shown, one chapter or all ─── */
  const bar = el('div', { className: 'almanac-view', role: 'group', 'aria-label': 'How the almanac is shown' });
  const seg = (name, options) => {
    const box = el('div', { className: 'almanac-view-seg', role: 'group', 'aria-label': name });
    options.forEach(([key, value, words]) => {
      const b = el('button', { type: 'button', 'data-view-key': key, 'data-view-value': String(value) }, words);
      b.addEventListener('click', () => { view = { ...view, [key]: value }; writeView(view); apply(); });
      box.append(b);
    });
    return box;
  };
  const chapterPick = el('select', { className: 'almanac-view-chapter', 'aria-label': 'Show one chapter’s set' },
    el('option', { value: '0' }, 'Every chapter'),
    ...Array.from({ length: total }, (_, i) => el('option', { value: String(i + 1) }, `Chapter ${WORDS[i + 1] || i + 1}`)));
  chapterPick.addEventListener('change', () => { view = { ...view, chapter: Number(chapterPick.value) || 0 }; writeView(view); apply(); });
  bar.append(
    seg('Layout', [['layout', 'shelf', 'Shelf'], ['layout', 'cards', 'Cards']]),
    seg('Show', [['show', 'all', 'All'], ['show', 'kept', 'Kept'], ['show', 'tofind', 'To find']]),
    chapterPick
  );
  firstShelf.before(bar);

  const paintSets = () => {
    const kept = readAlmanac();
    const all = allSets(total, data.wonders, kept);
    const done = all.filter((s) => s.complete).length;
    setsList.replaceChildren(...all.map((s) => {
      const tile = el('li', { className: `almanac-set${s.complete ? ' is-complete' : ''}${s.have ? ' is-begun' : ''}${view.chapter === s.chapter ? ' is-chosen' : ''}` });
      const b = el('button', { type: 'button', 'aria-pressed': view.chapter === s.chapter ? 'true' : 'false', title: `${data.titleOf?.(s.chapter) || `Chapter ${s.chapter}`}: ${s.have} of ${s.need} kept here` },
        el('b', {}, String(s.chapter)),
        el('span', { className: 'almanac-set-pips', 'aria-hidden': 'true' }, ...Array.from({ length: Math.min(s.need, 8) }, (_, i) => el('i', { className: i < s.have ? 'is-kept' : '' }))),
        el('small', {}, `${s.have}/${s.need}`));
      b.addEventListener('click', () => { view = { ...view, chapter: view.chapter === s.chapter ? 0 : s.chapter }; writeView(view); apply(); bar.scrollIntoView({ block: 'start', behavior: 'smooth' }); });
      tile.append(b);
      return tile;
    }));
    const count = document.querySelector('[data-sets-count]');
    if (count) count.textContent = `${done} of ${total} complete`;
  };

  /* ─── Specimens: each creature drawn on its card, in colour once kept and as a shape before ─── */
  const dressSpecimens = () => {
    const colors = palette();
    document.querySelectorAll('.almanac-card[data-kind="creature"]').forEach((card) => {
      if (card.querySelector('.almanac-specimen')) return;
      const id = card.id.replace(/^wonder-/, '');
      const kept = card.classList.contains('is-found');
      const art = el('canvas', { className: 'almanac-specimen', 'aria-hidden': 'true' });
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      art.width = 120 * ratio;
      art.height = 84 * ratio;
      const c = art.getContext('2d');
      if (!c) return;
      c.scale(ratio, ratio);
      if (drawSpecimen(c, id, { x: 60, y: 44, s: 2.4, kept, colors, mix })) card.prepend(art);
    });
  };

  /* ─── Tiles: a card folds to its picture and name; a tap opens it in place ─── */
  const bindTiles = () => {
    document.querySelectorAll('.almanac-card').forEach((card) => {
      if (card.dataset.tile) return;
      card.dataset.tile = '1';
      card.addEventListener('click', (event) => {
        if (!card.closest('.is-shelf')) return;
        if (event.target.closest('a, button, input, select, summary, .spell-line') && card.classList.contains('is-open')) return;
        card.classList.toggle('is-open');
        card.setAttribute('aria-expanded', card.classList.contains('is-open') ? 'true' : 'false');
      });
      card.addEventListener('keydown', (event) => {
        if (!card.closest('.is-shelf') || event.target !== card || (event.key !== 'Enter' && event.key !== ' ')) return;
        event.preventDefault();
        card.click();
      });
    });
  };

  function apply() {
    const kept = readAlmanac();
    const inChapter = view.chapter ? new Set(setOf(view.chapter, data.wonders).map((w) => w.id)) : null;
    bar.querySelectorAll('[data-view-key]').forEach((b) => b.setAttribute('aria-pressed', String(view[b.dataset.viewKey]) === b.dataset.viewValue ? 'true' : 'false'));
    chapterPick.value = String(view.chapter);
    shelves().forEach((list) => {
      list.classList.toggle('is-shelf', view.layout === 'shelf');
      let shown = 0;
      list.querySelectorAll(':scope > .almanac-card').forEach((card) => {
        const id = card.id.replace(/^wonder-/, '');
        const found = card.classList.contains('is-found');
        // With a chapter chosen, "kept" means kept in that chapter: the set's own sense.
        const keptHere = view.chapter ? (kept[id]?.places || []).includes(view.chapter) : found;
        const hide = (inChapter && !inChapter.has(id)) || (view.show === 'kept' && !keptHere) || (view.show === 'tofind' && keptHere);
        card.hidden = hide;
        if (!hide) shown += 1;
        if (view.layout === 'shelf') { card.tabIndex = 0; card.setAttribute('aria-expanded', card.classList.contains('is-open') ? 'true' : 'false'); }
        else { card.removeAttribute('tabindex'); card.removeAttribute('aria-expanded'); }
      });
      const shelf = list.closest('.almanac-shelf');
      shelf?.classList.toggle('is-empty-view', shown === 0);
      let note = shelf?.querySelector('.almanac-shelf-empty');
      if (shown === 0 && shelf && !note) { note = el('p', { className: 'almanac-shelf-empty' }, 'Nothing on this shelf for what is chosen above.'); list.before(note); }
      if (note) note.hidden = shown !== 0;
    });
    paintSets();
  }

  /** After every paint of the shelves: draw, bind and filter again. */
  function dress() {
    dressSpecimens();
    bindTiles();
    apply();
  }
  return { dress };
}
