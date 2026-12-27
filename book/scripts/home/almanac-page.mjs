import { frameDeck } from '../modules/deck-filter.mjs';
// The almanac page: what this reader has found in the chapters, where else
// each thing lives, and a bench for combining found things into small
// realms (the night school's game; bracework as a toy). Everything is read
// from this browser's own shelf; nothing is sent anywhere.
import { loadAlmanac, readAlmanac, collectWonder } from '../modules/almanac.mjs?v=2026_12_25.A';
import { KINDS, KIND_ORDER, MOTIONS, kindBadgeNode, kindLines } from '../modules/kinds.mjs?v=2026_11_09.G';
import { SIGHTINGS, readSightings, sightingsFigure } from '../modules/sightings.mjs?v=2026_11_05.B';
import { loadPalettes, reconcile, readPaletteState, layersOf, paletteTokens, paletteExtraction, readCards, cardsTurned, allCards, LAYERS, LAYER_WAYS } from '../modules/collection.mjs?v=2026_12_26.A';
import { CARD_TYPES } from './pie-cards.mjs?v=2026_12_26.A';
import { CHARACTERS, portraitSVG, hasMet } from '../modules/characters.mjs?v=2026_12_25.A';
import { renderSpell } from '../modules/spw-spell.mjs?v=2026_12_25.A';
import { loadLikeness, likenessItem, likenessMark, findSimilar, dressAsset, atlasStrip, describeLikeness } from '../modules/likeness.mjs?v=2026_12_25.A';
import { wonderLine, explainThing, shelfLine, readShelfLine, compareShelves, sealedByWorkbench, benchCanon, wordOf, SHELF_LABEL, mirrored, markHoles, sayLinesIn } from '../modules/kept-lines.mjs?v=2026_11_13.B';
import { noteSpark, syncDerivedSparks, bindSiteResonance } from '../modules/intrinsic-rewards.mjs?v=2026_12_25.A';

import { initShelf } from './almanac-shelf.mjs';
import { TOTAL_CHAPTERS } from '../modules/book-extent.mjs';
const COMBINES_KEY = 'lore.almanac.combines.v1';
// The series look, as chapter-render.mjs PLATE_PROMPT_STYLE / _FLAGS (kept in step by hand).
const PLATE_STYLE = 'lore.land, teal and amber lit from within, leaf-dark ground, vignette and grain';
const PLATE_FLAGS = '--raw --stylize 1000 --v 8.2';
const pad = (n) => String(n).padStart(2, '0');
const $ = (selector) => document.querySelector(selector);

function el(tag, attrs = {}, ...children) {
  const node = document.createElement(tag);
  Object.entries(attrs).forEach(([key, value]) => {
    if (value == null || value === false) return;
    if (key === 'className') node.className = value;
    else node.setAttribute(key, value === true ? '' : String(value));
  });
  children.flat().forEach((child) => { if (child != null && child !== false) node.append(child); });
  return node;
}

function readCombines() {
  try {
    const value = JSON.parse(window.localStorage.getItem(COMBINES_KEY) || '[]');
    return Array.isArray(value) ? value : [];
  } catch {
    return [];
  }
}

function writeCombines(list) {
  try {
    window.localStorage.setItem(COMBINES_KEY, JSON.stringify(list.slice(0, 12)));
  } catch {
    // A blocked shelf: the combine lasts as long as this page.
  }
}

/* ─── The drawing ───────────────────────────────────────────────────── */

function paintFigure() {
  const seen = readSightings();
  const count = SIGHTINGS.filter((s) => seen[s.id]).length;
  $('[data-almanac-sketch]').innerHTML = sightingsFigure(seen);
  $('[data-almanac-sightings]').textContent = count === SIGHTINGS.length
    ? 'Nine sightings, nine strokes. The drawing is whole, and he still has no name.'
    : count
      ? `${count} of ${SIGHTINGS.length} strokes, one for each time you noticed him. He turns up in the margins before he turns up in the story.`
      : 'A blank page. Each time you notice him in the chapters, his drawing gains a line.';
}

/* ─── The shelves ───────────────────────────────────────────────────── */

function placeChips(data, wonder, kept) {
  const places = data.places(wonder.id);
  const livesIn = [...new Set(places.map((p) => p.c))].sort((a, b) => a - b);
  return livesIn.map((n) => {
    const place = places.find((p) => p.c === n);
    const found = kept?.places?.includes(n);
    return el('a', {
      className: `almanac-place${found ? ' is-found' : ''}`,
      href: `/book/chapter/${pad(n)}/#${place.id}`,
      title: `${pad(n)} · ${data.titleOf(n)}${found ? ' — found here' : ''}`
    }, pad(n));
  });
}

/* A kept wonder offers its plate prompt (PLAN.E L10): the scene in words, ready to paint from. */
/* Plate prompts are a maker's tool: shown, as in the chapters, only to a reader who has tried them
 * (reading-switches.mjs 'prompts', or ?try=prompts). */
const promptsOn = (() => {
  try {
    if ((new URLSearchParams(location.search).get('try') || '').split(',').includes('prompts')) return true;
    const sw = JSON.parse(localStorage.getItem('lore.switches.v1') || 'null');
    return sw?.choices?.prompts === 'on' || sw?.resolved?.prompts === 'on';
  } catch { return false; }
})();

/* ─── What you keep, as lines (kept-lines.mjs), a trial ────────────────
 * Every card carries its line (its likeness read as Spw: a question until it is kept), the shelves are one sealed
 * line a reader can give away, and the bench knows the bracework the book writes. A shelf's line carried in an
 * address (?shelf=) is read for this visit, then leaves the address; it is compared, never kept. */
const carriedShelf = (() => {
  try {
    const url = new URL(location.href);
    const line = url.searchParams.get('shelf');
    if (!line) return '';
    url.searchParams.delete('shelf');
    history.replaceState(history.state, '', `${url.pathname}${url.search}${url.hash}`);
    return line;
  } catch { return ''; }
})();
const linesOn = (() => {
  if (carriedShelf) return true;
  try {
    if ((new URLSearchParams(location.search).get('try') || '').split(',').includes('kept-lines')) return true;
    const sw = JSON.parse(localStorage.getItem('lore.switches.v1') || 'null');
    return sw?.choices?.['kept-lines'] === 'on' || sw?.resolved?.['kept-lines'] === 'on';
  } catch { return false; }
})();

/* The workbench (vendor/spw-seed.mjs), loaded only when a line is on the page: it says each line in the names of
 * its parts, for whoever reads by ear, and reads a given line's seal for itself. */
let seedPromise = null;
const loadSeed = () => { seedPromise = seedPromise || import('../vendor/spw-seed.mjs?v=2026_12_25.A').catch(() => null); return seedPromise; };
function sayLines(root = document) {
  if (!linesOn) return;
  loadSeed().then((m) => sayLinesIn(root, m?.spokenLine)).catch(() => {});
}

/** A line, shown: lit by role, its holes marked, said by ear once the workbench arrives. */
function lineSpell(line, { label, say = '', explain = null, copy = false, layout = 'line' }) {
  const spell = renderSpell(line, { cast: false, layout, label, explain, copy });
  spell.classList.add('is-compact', 'kept-line');
  spell.dataset.keptLine = line;
  spell.dataset.keptSay = say;
  return markHoles(spell);
}

/* A card's line: its likeness read as Spw. Unrecorded, the probe stands where its name will be. */
function thingLineNode(wonder, kept) {
  if (!linesOn) return null;
  const line = wonderLine(wonder, likenessItem(`wonder:${wonder.id}`), Boolean(kept));
  if (!line) return null;
  const kindWord = KINDS[wonder.kind]?.word || wonder.kind;
  const lead = kept ? wordOf(wonder.id) : wordOf(kindWord);
  return lineSpell(line, {
    label: kept ? `${wonder.name}, as a line` : `A ${kindWord} still to find, as a line`,
    say: kept ? `${wonder.name}, as a line: ` : `A ${kindWord} still to find: `,
    explain: (atom, sigil, label) => explainThing(sigil, label, { found: Boolean(kept), name: wonder.name, kindWord, lead })
  });
}

function promptBlock(wonder) {
  const prompt = wonder.prompt;
  if (!promptsOn || !prompt?.hint) return null;
  const line = `${prompt.hint}, ${PLATE_STYLE} ${PLATE_FLAGS}`;
  const copy = el('button', { type: 'button', className: 'almanac-prompt-copy' }, 'Copy');
  copy.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(line);
      copy.textContent = 'Copied';
    } catch {
      copy.textContent = 'Select and copy';
    }
  });
  return el('details', { className: 'almanac-prompt' },
    el('summary', {}, 'Plate prompt'),
    el('dl', {},
      el('dt', {}, 'Vantage'), el('dd', {}, prompt.vantage || ''),
      el('dt', {}, 'Light'), el('dd', {}, prompt.light || ''),
      el('dt', {}, 'Scent'), el('dd', {}, prompt.scent || '')),
    el('p', { className: 'almanac-prompt-line' }, el('code', {}, line)),
    copy);
}

/* A thing's likeness (likeness.mjs): its seal in the corner, and the way to what is like it. */
const likenessSeal = (id, kept = true) => {
  const item = likenessItem(id);
  // Unrecorded, the seal says what it draws and not the name the card is still keeping back.
  return item ? el('span', { className: 'almanac-likeness-seal' }, likenessMark(item, { size: 34, ...(kept ? {} : { title: describeLikeness(item) }) })) : null;
};
const likenessFind = (id) => (likenessItem(id) ? el('p', { className: 'almanac-likeness' }, findSimilar(id)) : null);

/* What an unrecorded wonder lets slip, by its kind: a clue for the hunt, in the book or the lanes. A creature
 * says how it moves (look up for a flier, down for a burrower); an antique, who keeps it; an artifact, what left
 * it; one made in the lanes, the deed that makes it. */
function clueFor(wonder) {
  if (wonder.made_by) return el('p', { className: 'almanac-card-clue' }, el('span', {}, 'Made in the lanes · '), `${wonder.made_by.says}. `, el('a', { href: '/pie/' }, 'Carry the pie →'));
  if (wonder.kind === 'creature' && wonder.motion) return el('p', { className: 'almanac-card-clue' }, el('span', {}, 'It moves · '), MOTIONS[wonder.motion] || wonder.motion);
  if (wonder.kind === 'antique' && wonder.provenance?.kept) return el('p', { className: 'almanac-card-clue' }, el('span', {}, 'Kept by · '), wonder.provenance.kept);
  if (wonder.kind === 'artifact' && wonder.residue?.left_by) return el('p', { className: 'almanac-card-clue' }, el('span', {}, 'Left by · '), wonder.residue.left_by);
  return null;
}

/* Its plate: a drawn study until it is painted. Unrecorded, it is only a shape in the dark, a clue to look for. */
function plateFigure(wonder, kept) {
  const plate = wonder.plate;
  if (!plate?.src) return null;
  const img = el('img', {
    src: plate.src,
    alt: kept ? plate.alt || `${wonder.name}, ${plate.state === 'study' ? 'a drawn study' : 'its plate'}` : '',
    loading: 'lazy',
    decoding: 'async',
    width: plate.width || 600,
    height: plate.height || 400
  });
  const className = `almanac-card-plate${plate.height > plate.width ? ' is-portrait' : ''}`;
  if (!kept) return el('figure', { className: `${className} is-veiled`, 'aria-hidden': 'true' }, img);
  return el('figure', { className }, img,
    el('figcaption', {}, plate.state === 'study' ? 'A drawn study · the plate is still to paint' : 'Plate'));
}

function card(data, wonder, kept) {
  const chips = placeChips(data, wonder, kept);
  const id = `wonder:${wonder.id}`;
  const badge = kindBadgeNode(wonder.kind, { size: 30, label: KINDS[wonder.kind]?.word || wonder.kind });
  if (!kept) {
    return el('li', { className: 'almanac-card is-unfound', id: `wonder-${wonder.id}`, 'data-kind': wonder.kind },
      likenessSeal(id, false),
      plateFigure(wonder, false),
      el('p', { className: 'almanac-card-kicker' }, badge, ` Unrecorded · ${wonder.region}`),
      el('p', { className: 'almanac-card-hint' }, wonder.hint),
      thingLineNode(wonder, null),
      clueFor(wonder),
      chips.length ? el('p', { className: 'almanac-card-places' }, el('span', {}, 'Look in'), ...chips) : null,
      likenessFind(id));
  }
  return el('li', { className: 'almanac-card is-found', id: `wonder-${wonder.id}`, 'data-kind': wonder.kind },
    likenessSeal(id),
    plateFigure(wonder, true),
    el('p', { className: 'almanac-card-kicker' }, badge, ` ${wonder.region}`),
    el('p', { className: 'almanac-card-name' }, wonder.name),
    thingLineNode(wonder, kept),
    el('p', { className: 'almanac-card-note' }, wonder.note),
    wonder.craft ? el('p', { className: 'almanac-card-craft' }, el('span', {}, 'In the workshop · '), wonder.craft) : null,
    ...kindLines(wonder).map(([label, text]) => el('p', { className: 'almanac-card-line' }, el('span', {}, `${label} · `), text)),
    chips.length ? el('p', { className: 'almanac-card-places' }, el('span', {}, chips.length > 1 ? 'Lives in' : 'Found in'), ...chips) : null,
    promptBlock(wonder),
    el('p', { className: 'almanac-card-first' }, `First kept ${kept.first}`),
    likenessFind(id));
}

/* Artifacts made in the lanes: deeds the carries kept (lore.pie.deeds.v1) make them, here as in the game. */
function makeFromDeeds(data) {
  let deeds = {};
  try { deeds = JSON.parse(localStorage.getItem('lore.pie.deeds.v1') || '{}') || {}; } catch { deeds = {}; }
  const total = (key) => Object.values(deeds).reduce((sum, d) => sum + (d?.[key] || 0), 0);
  const state = readAlmanac();
  data.wonders.filter((w) => w.made_by && !state[w.id] && total(w.made_by.deed) >= w.made_by.at_least)
    .forEach((w) => { try { collectWonder(w.id, w.home); } catch { /* the shelf is blocked: seen, not kept */ } });
}

function paintShelves(data) {
  makeFromDeeds(data);
  const state = readAlmanac();
  let placesTotal = 0;
  let placesFound = 0;
  KIND_ORDER.forEach((kind) => {
    if (!$(`[data-shelf="${kind}"]`)) return;
    // The shelf's heading wears its kind's badge, the same one its cards and the lanes' medallions wear.
    const sigil = $(`[data-shelf="${kind}"]`).closest('.almanac-shelf')?.querySelector('.almanac-sigil');
    if (sigil && !sigil.querySelector('svg')) { sigil.replaceChildren(kindBadgeNode(kind, { size: 26 })); sigil.classList.add('has-badge'); }
    const list = data.wonders.filter((w) => w.kind === kind);
    // Found first, in the order the book meets them; then the unrecorded.
    const ordered = [...list.filter((w) => state[w.id]), ...list.filter((w) => !state[w.id])];
    $(`[data-shelf="${kind}"]`).replaceChildren(...ordered.map((w) => card(data, w, state[w.id])));
    $(`[data-shelf-count="${kind}"]`).textContent = `${list.filter((w) => state[w.id]).length} of ${list.length}`;
    list.forEach((w) => {
      const lives = new Set(data.places(w.id).map((p) => p.c));
      placesTotal += lives.size;
      placesFound += [...lives].filter((n) => state[w.id]?.places?.includes(n)).length;
    });
  });
  paintShelfLine(data, state);
  sayLines();
  const kept = data.wonders.filter((w) => state[w.id]).length;
  $('[data-almanac-tally]').textContent = kept
    ? `${kept} of ${data.wonders.length} kept · found in ${placesFound} of ${placesTotal} places they live.`
    : `Nothing kept yet. ${data.wonders.length} wonders live in the chapters; the dotted words are doors.`;
  paintProgress(data, kept);
}

/* ─── Where you are, as a spell: every collection at once, in the notation the book is written in ───
 * Rooms read (.), wonders kept (*), cards turned (&), palettes begun ($), lore heard (#), people met (@),
 * and ^next: the first chapter with rooms still unread. It plays, and it copies with where it came from. */
async function paintProgress(data, kept) {
  const out = $('[data-almanac-progress]');
  if (!out) return;
  const store = (key, fallback) => { try { return JSON.parse(localStorage.getItem(key) || 'null') ?? fallback; } catch { return fallback; } };
  const [catalog, lore] = await Promise.all([
    fetch('/book/content/catalog.json').then((r) => r.json()).catch(() => ({ chapters: [] })),
    fetch('/book/content/world/pie-lore.json').then((r) => r.json()).catch(() => ({ lines: [] }))
  ]);
  const roomsByChapter = store('lore.rooms.v1', {});
  const roomsTotal = (catalog.chapters || []).reduce((sum, c) => sum + (c.rooms || 0), 0);
  const roomsDone = Object.values(roomsByChapter).reduce((sum, list) => sum + (Array.isArray(list) ? list.length : 0), 0);
  const next = (catalog.chapters || []).find((c) => c.rooms && (roomsByChapter[String(c.number)] || []).length < c.rooms);
  const cards = cardsTurned();
  const allCardKinds = Object.keys(allCards());
  const palettesBegun = Object.keys(readPaletteState() || {}).length;
  const heard = (store('lore.pie.v1', {}).lore || []).length;
  const met = Object.keys(CHARACTERS).filter((id) => hasMet(id)).length;
  const spell = `@reader{ .rooms[${roomsDone} of ${roomsTotal}] *wonders[${kept} of ${data.wonders.length}] &cards[${allCardKinds.filter((k) => cards.has(k)).length} of ${allCardKinds.length}] $palettes[${palettesBegun} of 16] #lore[${heard} of ${(lore.lines || []).length}] @met[${met} of ${Object.keys(CHARACTERS).length}] ^next[${next ? `chapter_${next.number}` : 'everywhere'}] }`;
  const says = {
    rooms: 'Rooms read, of every room in the book. A chapter read whole steadies the pie there, and the pies will tell you what they know of it.',
    wonders: 'Wonders kept, of every wonder that lives in the chapters.',
    cards: 'Cards turned, by reading or in the lanes.',
    palettes: 'Palettes begun: a chapter read to its end, carried, or its wonders kept.',
    lore: 'Lines the pies have let slip in The Pie Game; each is set beside its room on the page.',
    met: 'People met.',
    next: next ? `The first chapter with rooms still unread: ${chapterName(next.number)}.` : 'Every room read.'
  };
  out.replaceChildren(renderSpell(spell, { cast: true, play: true, copy: 'lore.land/almanac#progress', label: 'Where you are, as a spell', explain: (atom, sigil, label) => says[label] || null }));
  if (next) {
    const a = document.createElement('a');
    a.className = 'almanac-progress-next';
    a.href = `/book/chapter/${String(next.number).padStart(2, '0')}/`;
    a.textContent = `Read on in ${chapterName(next.number)} →`;
    out.append(a);
  }
}

/* ─── Palettes and cards (collection.mjs) ───────────────────────────── */

const CHAPTER_WORDS = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen'];
const chapterName = (n) => `Chapter ${CHAPTER_WORDS[n] || n}`;

async function copyText(button, text, done) {
  try {
    await navigator.clipboard.writeText(text);
    button.textContent = done;
  } catch {
    button.textContent = 'Select and copy it above';
  }
}

function paletteCard(data, p, state) {
  const layers = layersOf(p.id, state);
  const begun = layers.length > 0;
  const li = el('li', { className: `palette-card${begun ? '' : ' is-unbegun'}`, id: `palette-${p.id}` });
  Object.entries(paletteTokens(p)).forEach(([name, value]) => li.style.setProperty(name, value));
  LAYERS.forEach((layer) => li.classList.toggle(`has-${layer}`, layers.includes(layer)));
  const title = p.chapter ? data.titleOf(p.chapter) : 'Won back';
  const source = p.folio || p.plate;
  const extraction = paletteExtraction(p);
  const spw = renderSpell(extraction.spw, { cast: false });
  spw.classList.add('is-compact');
  const css = el('pre', { className: 'palette-extract-code' }, extraction.css);
  const copySpw = el('button', { type: 'button', className: 'palette-copy' }, 'Copy the Spw atom');
  const copyCss = el('button', { type: 'button', className: 'palette-copy' }, 'Copy the CSS tokens');
  copySpw.addEventListener('click', () => copyText(copySpw, extraction.spw, 'Copied the atom'));
  copyCss.addEventListener('click', () => copyText(copyCss, extraction.css, 'Copied the tokens'));
  li.append(...[
    el('div', { className: 'palette-swatches', 'aria-hidden': 'true' },
      ...['ground', 'ink', 'accent', 'glow', 'edge'].map((key) => {
        const chip = el('i', { className: `palette-swatch is-${key}`, title: `${key} ${p.colors[key]}` });
        chip.style.setProperty('--swatch', p.colors[key]);
        return chip;
      })),
    // The type, projected: the chapter's own title in the palette's lettering, ink on its ground.
    el('p', { className: 'palette-specimen' }, title || p.name),
    el('p', { className: 'almanac-card-kicker' }, p.chapter ? chapterName(p.chapter) : 'Mimes Against WAP'),
    el('h3', {}, p.name),
    el('p', { className: 'palette-gloss' }, p.gloss),
    el('p', { className: 'palette-type-note' }, `Lettering: ${p.type?.from || 'the book’s own'}.`),
    el('ul', { className: 'palette-layers' },
      ...LAYERS.map((layer) => el('li', { className: layers.includes(layer) ? 'is-kept' : '' },
        el('b', {}, layer), ` · ${p.earn === 'won-back' ? 'win a chapter back' : LAYER_WAYS[layer]}`))),
    source ? el('p', { className: 'palette-source' }, p.folio ? 'From the folio ' : 'From ',
      el('a', { href: source.href, ...(p.folio ? { rel: 'noopener' } : {}) }, source.title),
      p.folio ? ' on spwashi.com' : '') : null,
    begun ? el('details', { className: 'palette-extract' },
      el('summary', {}, 'Carry it away'),
      spw, el('p', {}, copySpw),
      css, el('p', {}, copyCss)) : null,
    likenessFind(`palette:${p.id}`)].filter(Boolean));
  return li;
}

async function paintPalettes(data) {
  const palettes = await loadPalettes();
  if (!palettes.length) return;
  await reconcile(palettes);
  const state = readPaletteState();
  const begun = palettes.filter((p) => layersOf(p.id, state).length);
  const layerCount = palettes.reduce((sum, p) => sum + layersOf(p.id, state).length, 0);
  $('[data-palette-count]').textContent = `${begun.length} of ${palettes.length} begun · ${layerCount} of ${palettes.length * LAYERS.length} layers`;
  const ordered = [...begun, ...palettes.filter((p) => !begun.includes(p))];
  $('[data-palettes]').replaceChildren(...ordered.map((p) => paletteCard(data, p, state)));
}

/* A character card wears its portrait: in colour once met, a silhouette with a question mark before. */
const characterFor = (kind) => Object.keys(CHARACTERS).find((id) => CHARACTERS[id].card === kind) || null;
const portraitFor = (kind, met) => {
  const who = characterFor(kind);
  if (!who) return null;
  const span = el('span', { className: 'deck-portrait lore-portrait' });
  span.innerHTML = portraitSVG(who, { size: 72, met });
  // Veiled, glimpsed or met, by this reader's shelves (likeness.mjs), with its seal at the rim.
  if (likenessItem(`character:${who}`)) dressAsset(span, `character:${who}`, { sealSize: 22 });
  return span;
};
const deckLikeness = (kind) => {
  const who = characterFor(kind);
  return likenessFind(who ? `character:${who}` : `card:${kind}`);
};

function paintDeck() {
  const cards = allCards();
  const shelf = readCards();
  const turned = cardsTurned();
  const kinds = Object.keys(cards);
  $('[data-deck-count]').textContent = `${kinds.filter((k) => turned.has(k)).length} of ${kinds.length} turned`;
  // Turned first; then the rest in the order the book meets them, the lanes' own last.
  const unturned = kinds.filter((k) => !turned.has(k)).sort((a, b) => (cards[a].chapter || 99) - (cards[b].chapter || 99));
  const ordered = [...kinds.filter((k) => turned.has(k)), ...unturned];
  $('[data-deck]').replaceChildren(...ordered.map((kind) => {
    const card = cards[kind];
    const kept = shelf[kind];
    if (!turned.has(kind)) {
      const silhouette = portraitFor(kind, false);
      return el('li', { 'data-frame': 'panel', 'data-face': 'hidden', className: `deck-card is-face-down type-${card.type}` },
        el('p', { className: 'almanac-card-kicker' }, CARD_TYPES[card.type] || card.type),
        silhouette || el('p', { className: 'deck-card-back' }, '?'),
        el('p', { className: 'deck-card-hint' }, card.chapter ? `Somewhere from ${chapterName(card.chapter)} on` : 'Only in the lanes'),
        deckLikeness(kind));
    }
    const where = kept?.how === 'lanes'
      ? `Met in the lanes${kept.chapter ? `, ${chapterName(kept.chapter)}` : ''}`
      : kept?.chapter ? `Met reading ${chapterName(kept.chapter)}` : 'Met in the lanes';
    return el('li', { 'data-frame': 'panel', 'data-face': 'turned', className: `deck-card type-${card.type}` },
      el('p', { className: 'almanac-card-kicker' }, CARD_TYPES[card.type] || card.type),
      portraitFor(kind, true),
      el('h3', {}, card.name),
      el('p', {}, card.story),
      el('details', { className: 'deck-card-lanes' }, el('summary', {}, 'In the lanes'), card.lanes),
      el('p', { className: 'almanac-card-first' }, `${where}${kept?.first ? ` · ${kept.first}` : ''}`),
      deckLikeness(kind));
  }));
  frameDeck($('[data-deck]'), 'Filter the almanac deck');
}

/* Each shelf shows the studies of its sigil from the seed atlas, and links into it. */
function placeAtlasStrips() {
  [['#bestiary', '@'], ['#antiques', '.'], ['#artifacts', '*'], ['#contrivances', '$'], ['#bracework', '&'], ['#sayings', '#'], ['#keepsakes', '='], ['#cards', '@!']]
    .forEach(([selector, sigils]) => {
      const lede = document.querySelector(`${selector} .almanac-shelf-lede`);
      if (!lede || lede.nextElementSibling?.classList.contains('likeness-atlas-strip')) return;
      const strip = atlasStrip(sigils.length > 1 ? [...sigils] : sigils, { n: 2 });
      if (strip) lede.after(strip);
    });
}

/* ─── Your shelf, as one sealed line (kept-lines.mjs, the kept-lines trial) ───
 * Painted with the shelves, in the same pass, so nothing under it moves after it lands. */
const localDay = () => { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };

function paintShelfLine(data, state) {
  if (!linesOn) return;
  const line = shelfLine(data.wonders, state, { day: localDay() });
  const counts = Object.fromEntries(KIND_ORDER.map((k) => {
    const list = data.wonders.filter((w) => w.kind === k);
    return [wordOf(KINDS[k].words), [list.filter((w) => state[w.id]).length, list.length, KINDS[k].words]];
  }));
  const explain = (atom, sigil, label) => {
    if (label === SHELF_LABEL) return 'Your shelf: everything kept, between a label and the label mirrored, so a line cut short shows where it stops.';
    if (label === 'day') return 'The day the line was written.';
    const c = counts[label];
    return c ? `${c[0]} of ${c[1]} ${c[2]} kept, in the order the book meets them. Each ?n is a run of n still to find.` : '';
  };
  let section = document.getElementById('shelf-line');
  if (!section) {
    section = el('section', { className: 'almanac-shelfline', id: 'shelf-line', 'aria-labelledby': 'shelf-line-title' });
    document.getElementById('bestiary')?.before(section);
  }
  const spell = lineSpell(line, { label: 'Your shelf, as one line', say: 'Your shelf, as one line: ', explain, copy: 'lore.land/almanac#shelf-line', layout: 'auto' });
  const link = el('button', { type: 'button', className: 'almanac-shelfline-link' }, 'Copy a link to it');
  link.addEventListener('click', () => copyText(link, `${location.origin}/almanac/?shelf=${encodeURIComponent(line)}#shelf-line`, 'Copied a link'));
  const given = el('textarea', { className: 'almanac-shelfline-given', rows: '3', spellcheck: 'false', 'aria-label': 'A shelf’s line someone gave you', placeholder: `*${SHELF_LABEL}{_${SHELF_LABEL} … ${mirrored(SHELF_LABEL)}_}`, 'data-shelf-given': true });
  const out = el('div', { className: 'almanac-shelfline-read', 'data-shelf-read': '', 'aria-live': 'polite' });
  const other = el('details', { className: 'almanac-shelfline-other' },
    el('summary', {}, 'Read a shelf someone gave you'),
    el('p', {}, 'Paste their line. It is read beside yours: what you both keep, and where to look for what they found that you have not. The reading gives those by hint and not by name, though the line itself carries its own words. Nothing in it is kept.'),
    given, out);
  given.addEventListener('input', () => readGiven(data, given.value, out));
  section.replaceChildren(
    el('div', { className: 'almanac-shelf-head' },
      el('h2', { id: 'shelf-line-title' }, el('span', { className: 'almanac-sigil', 'aria-hidden': 'true' }, '*'), ' Your shelf, as one line'),
      el('p', { className: 'almanac-shelf-count' }, 'sealed at both ends')),
    el('p', { className: 'almanac-shelf-lede' }, 'Everything you have kept, in the notation the book is written in: each shelf under its sigil, in the order the book meets it. A ? and a number is a run still to find. It shows where the gaps fall and nothing of what fills them. The line opens with a label and closes with the label mirrored, so a line cut short shows where it stops. Copy it, give it away, and read someone else’s beside it.'),
    spell,
    el('p', { className: 'almanac-shelfline-actions' }, link),
    other);
  if (carriedShelf) {
    other.open = true;
    given.value = carriedShelf;
    readGiven(data, carriedShelf, out);
  }
}

let readingN = 0;
/* Someone's shelf, read beside this reader's. Compared and shown; never written to lore.almanac.v1. */
async function readGiven(data, text, out) {
  const n = (readingN += 1);
  const src = String(text || '').replace(/#from\["[^"]*"\]/g, '').trim();
  if (!src) { out.replaceChildren(); out.dataset.shelfRead = ''; return; }
  const read = readShelfLine(src, data.wonders);
  if (!read) {
    out.dataset.shelfRead = 'unread';
    out.replaceChildren(el('p', {}, `That is not a shelf’s line. One opens *${SHELF_LABEL}{_${SHELF_LABEL} and closes ${mirrored(SHELF_LABEL)}_}.`));
    return;
  }
  // The workbench reads the seal for itself (scanPairLabels); the small reader's view stands until it has loaded.
  const m = await loadSeed();
  if (n !== readingN) return;
  let workbench = null;
  try { workbench = m?.scanPairLabels ? sealedByWorkbench(m.scanPairLabels(src)) : null; } catch { workbench = null; }
  const sealed = read.sealed && workbench !== false;
  const mine = new Set(Object.keys(readAlmanac()).filter((id) => data.byId.has(id)));
  const { both, onlyTheirs, onlyMine } = compareShelves(mine, read.kept);
  const parts = [el('p', { className: 'almanac-shelfline-state' }, sealed
    ? `A sealed line${read.day ? `, written ${read.day}` : ''}. It keeps ${read.kept.size} of ${read.size}. You keep ${mine.size} of ${data.wonders.length}, and ${both.length} of them both.`
    : `That line does not close. A shelf’s line opens with _${SHELF_LABEL} and ends with ${mirrored(SHELF_LABEL)}_; this one was cut short on the way, so it is read as far as it goes: ${read.kept.size} kept.`)];
  if (sealed && read.size !== data.wonders.length) parts.push(el('p', {}, `It was written when the almanac held ${read.size}. It holds ${data.wonders.length} now.`));
  const unread = [...read.unknown, ...read.errors];
  if (unread.length) parts.push(el('p', { className: 'almanac-shelfline-unknown' }, `Left as written, not guessed: ${unread.slice(0, 6).join('; ')}${unread.length > 6 ? '…' : ''}.`));
  if (onlyTheirs.length) {
    const shown = onlyTheirs.slice(0, 30);
    parts.push(el('h3', {}, `Kept there, still to find here · ${onlyTheirs.length}`),
      el('ul', { className: 'almanac-shelfline-hints' }, ...shown.map((id) => {
        const w = data.byId.get(id);
        const chips = placeChips(data, w, null);
        return el('li', { 'data-kind': w.kind },
          kindBadgeNode(w.kind, { size: 22, label: KINDS[w.kind]?.word || w.kind }),
          el('span', { className: 'almanac-shelfline-hint' }, w.hint),
          chips.length ? el('span', { className: 'almanac-card-places' }, el('span', {}, 'Look in'), ...chips) : null);
      })),
      onlyTheirs.length > shown.length ? el('p', {}, `And ${onlyTheirs.length - shown.length} more.`) : null);
  }
  if (onlyMine.length) {
    parts.push(el('h3', {}, `Kept here, still to find there · ${onlyMine.length}`),
      el('p', { className: 'almanac-shelfline-yours' }, ...onlyMine.flatMap((id, i) => [i ? ', ' : '', el('a', { href: `#wonder-${id}` }, data.byId.get(id).name.split(':')[0])])));
  }
  parts.push(el('p', { className: 'almanac-shelfline-note' }, 'Reading a line keeps nothing. Their shelf stays theirs, and yours stays as it was.'));
  out.replaceChildren(...parts.filter(Boolean));
  Object.assign(out.dataset, { shelfRead: sealed ? 'sealed' : 'cracked', shelfReader: workbench === null ? 'small' : 'spw-seed', shelfTheirs: String(read.kept.size), shelfBoth: String(both.length), shelfOnlyTheirs: String(onlyTheirs.length) });
}

/* The bench answers in Spw (the kept-lines trial): the combine is a line, said by ear, and a combine the book itself
 * writes is known for what it is, with the door to where it is written. It is still kept by finding it there. */
function benchExpr(expr) {
  if (!linesOn) return el('code', { className: 'almanac-bench-expr' }, expr);
  const spell = lineSpell(expr, { label: 'The combine, as Spw', say: 'The combine: ' });
  spell.classList.add('almanac-bench-expr');
  return spell;
}

function benchCanonNode(data, expr) {
  if (!linesOn) return null;
  const w = benchCanon(expr, data.wonders);
  if (!w) return null;
  const name = w.name.split(':')[0];
  if (readAlmanac()[w.id]) {
    return el('p', { className: 'almanac-bench-canon', 'data-bench-canon': w.id }, 'The book writes this one: ', el('a', { href: `#wonder-${w.id}` }, name), '. It is on your shelf.');
  }
  const places = data.places(w.id);
  const place = places.find((p) => p.c === w.home) || places[0];
  return el('p', { className: 'almanac-bench-canon', 'data-bench-canon': w.id }, `The makers wrote this before you did, in ${chapterName(w.home)}. `,
    place ? el('a', { href: `/book/chapter/${pad(place.c)}/#${place.id}` }, 'Find it where it is written →') : null);
}

/* ─── The bench ─────────────────────────────────────────────────────── */

const STARTERS =['frost', 'hearth', 'river', 'moon', 'grove', 'dog', 'lantern', 'egg', 'pie', 'bell', 'map', 'Thursday', 'berry', 'snow'];

const CONTAINERS = Object.freeze({
  '[]': { open: '[', close: ']', lead: 'A window. You may only look in.' },
  '{}': { open: '{', close: '}', lead: 'A room. You may stand in it for a minute.' },
  '()': { open: '(', close: ')', lead: 'A gathering. Everything in it has to arrive together.' },
  '<>': { open: '<', close: '>', lead: 'A passage. You may go through it, never stay.' }
});

const SIGILS = Object.freeze({
  '&': (a, b) => `${a} and ${b}, together and still themselves.`,
  '~': (a, b) => `${a}, dreaming of being ${b}.`,
  '@': (a, b) => `${a}, watched by ${b}, and a little changed by being watched.`,
  '^': (a, b) => `${a}, lifted by ${b}.`
});

const WEATHERS = Object.freeze([
  'It smells of warm slate.',
  'It hums in a key nobody budgeted for.',
  'It snows inside, but warm.',
  'Something in it keeps time a beat late.',
  'Its shadow points the wrong way.',
  'The light in it leans hearthward.',
  'It is quieter than it looks.',
  'It leaves crumbs on the sill.',
  'It rings once when tapped, then thinks better of it.',
  'Moths gather on the glass to read it.',
  'It is warmest at the corners.',
  'It fogs when someone tells a lie nearby.'
]);

function wordFor(wonder) {
  const base = wonder.name.split(':')[0].replace(/^the\s+/i, '').trim();
  return base.charAt(0).toLowerCase() + base.slice(1);
}

function slug(word) {
  return word.replace(/\s+/g, '-');
}

function hash(text) {
  let h = 2166136261;
  for (const ch of text) h = Math.imul(h ^ ch.codePointAt(0), 16777619);
  return h >>> 0;
}

function compose(container, sigil, a, b) {
  const shape = CONTAINERS[container];
  const expr = `${shape.open}${slug(a)} ${sigil} ${slug(b)}${shape.close}`;
  if (a === b) {
    return { expr, text: `${shape.lead} A thing combined with itself only becomes more itself. The box stays clear.` };
  }
  const say = SIGILS[sigil](a, b);
  const weather = WEATHERS[hash(expr) % WEATHERS.length];
  const ants = /ant/.test(a + b) ? ' The ants disapprove; they know where the warmth comes from.' : '';
  const cost = ` It runs on borrowed warmth: cold in a week, unless someone holds it.${ants}`;
  return { expr, text: `${shape.lead} ${say.charAt(0).toUpperCase()}${say.slice(1)} ${weather}${cost}` };
}

function paintKept() {
  const list = readCombines();
  const box = $('[data-kept]');
  if (!list.length) {
    box.replaceChildren(el('li', { className: 'almanac-kept-empty' }, 'Nothing kept yet. A kept combine stays here, in this browser.'));
    return;
  }
  box.replaceChildren(...list.map((item, index) => el('li', { className: 'almanac-kept-item' },
    el('code', {}, item.expr),
    el('span', {}, item.text),
    el('button', { type: 'button', className: 'almanac-kept-drop', 'data-drop': String(index), 'aria-label': `Let ${item.expr} go` }, '×'))));
}

function initBench(data) {
  const form = $('[data-bench]');
  const out = $('[data-bench-out]');
  const state = readAlmanac();
  const found = data.wonders.filter((w) => state[w.id]).map(wordFor);
  const words = [...new Set([...found, ...STARTERS])];
  form.querySelectorAll('[data-noun]').forEach((select, index) => {
    select.replaceChildren(
      ...(found.length ? [el('optgroup', { label: 'From your almanac' }, ...found.map((w) => el('option', { value: w }, w)))] : []),
      el('optgroup', { label: 'Always in the hat' }, ...STARTERS.map((w) => el('option', { value: w }, w))));
    select.value = index === 0 ? (found[0] || 'frost') : 'hearth';
  });
  let current = null;
  const render = () => {
    const values = new FormData(form);
    current = compose(values.get('container'), values.get('sigil'), values.get('a'), values.get('b'));
    out.replaceChildren(benchExpr(current.expr), el('span', {}, current.text), ...[benchCanonNode(data, current.expr)].filter(Boolean));
    sayLines(out);
    out.classList.remove('is-fogging');
    void out.offsetWidth;
    out.classList.add('is-fogging');
  };
  form.addEventListener('change', render);
  $('[data-draw]').addEventListener('click', () => {
    const pick = () => words[Math.floor(Math.random() * words.length)];
    form.elements.a.value = pick();
    form.elements.b.value = pick();
    render();
  });
  $('[data-keep]').addEventListener('click', () => {
    if (!current) return;
    const list = readCombines().filter((item) => item.expr !== current.expr);
    list.unshift({ ...current, at: new Date().toISOString().slice(0, 10) });
    writeCombines(list);
    noteSpark('sympathetic_almanac', { expr: current.expr, combines: list.length });
    syncDerivedSparks();
    paintKept();
  });
  $('[data-kept]').addEventListener('click', (event) => {
    const drop = event.target.closest('[data-drop]');
    if (!drop) return;
    const list = readCombines();
    list.splice(Number(drop.getAttribute('data-drop')), 1);
    writeCombines(list);
    paintKept();
  });
  render();
  paintKept();
}

/* A link to one card (/almanac/#wonder-…, from a chapter's wonder card, the lanes' Ask, a search) lands on it.
 * The cards are painted after the almanac is fetched, so the browser's own jump finds nothing: go once they are
 * there, and again once the shelves above have settled, unless the reader has already moved. */
let readerMoved = false;
['wheel', 'touchstart', 'keydown'].forEach((type) => window.addEventListener(type, () => { readerMoved = true; }, { once: true, passive: true }));
function landOnHash() {
  const id = decodeURIComponent(location.hash.slice(1));
  if (!id || readerMoved) return;
  const target = document.getElementById(id) || document.getElementById(`wonder-${id}`);
  if (target) target.scrollIntoView({ block: 'start' });
}
window.addEventListener('hashchange', () => { readerMoved = false; landOnHash(); });

paintFigure();
// The likeness index rides along: a seal and "find similar" on every card, when it arrives.
Promise.all([loadAlmanac(), loadLikeness()]).then(([data]) => {
  if (!data.wonders.length) {
    $('[data-almanac-tally]').textContent = 'The almanac could not be opened just now.';
    return;
  }
  paintShelves(data);
  // Chapter sets, tiles or cards, what is shown, and the creatures drawn (almanac-shelf.mjs).
  initShelf({ data, readAlmanac, el, total: TOTAL_CHAPTERS }).dress();
  paintPalettes(data);
  initBench(data);
  landOnHash();
});
paintDeck();
loadLikeness().then(() => {
  paintDeck();
  placeAtlasStrips();
  requestAnimationFrame(landOnHash);
});
syncDerivedSparks();
bindSiteResonance({ root: document, context: 'almanac' });
