/**
 * pie/sim/record.mjs — shared board geometry constants, localStorage record
 * persistence, discovery aggregation, and CSS-to-canvas palette utilities
 * for Exactly One Pie.
 */
import { PAIRS } from './ways.mjs';
import { readWardrobe } from './clothes.mjs';
import { readShelf } from '../story/parcels.mjs';
import { readFolios } from '../../../modules/folio-reasons.mjs';


export const KEY = 'lore.pie.v1';
export const W = 360;
export const H = 560;
export const LANES = 5;
export const LANE_W = W / LANES;
export const PLAYER_Y = H - 92;
export const COBBLE = 24;
export const PRESENCE_Y = 150;
export const ROWS = 4;
export const ROW_H = 64;
export const rowY = (row) => PLAYER_Y - row * ROW_H;
export const SLICE_COST = 0.14;
export const WASTE_COST = 0.08;
export const FLOUR_GIVES = 0.38;
export const BERRY_GIVES = 0.3;

export const TROPES_URL = '/book/content/world/tropes.json';
export const HEARD_KEY = 'lore.rumours.heard.v1';
export const DEEDS_KEY = 'lore.pie.deeds.v1';
export const LORE_URL = '/book/content/world/pie-lore.json';

export const laneX = (lane) => lane * LANE_W + LANE_W / 2;
export const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
export const rand = (lo, hi) => lo + Math.random() * (hi - lo);
export const pick = (list) => list[Math.floor(Math.random() * list.length)];

export const readStore = (key) => {
  try { return JSON.parse(window.localStorage.getItem(key) || '{}') || {}; }
  catch { return {}; }
};

/* What a first visit starts with where it differs from the table's default: a returning player keeps the default
 * they had (the continuity promise), a new one gets the board as it is now meant to be met. */
export const NEWCOMER = Object.freeze({
  swipeUp: 'hop', panels: 'auto', cardPace: 'breath', music: 'groove', themes: 'themes', cues: 'shaped',
  boardEdge: 'dressed', boardTrack: 'ring', boardSill: 'named', wildlife: 'about',
  garden: 'on', dares: 'on', practice: 'grows', sideways: 'full', tastes: 'own', recipes: 'order', sill: 'ask', bubbles: 'few', parcels: 'carry', folios: 'press', boardGround: 'place', footing: 'felt', explains: 'along', voice: 'wry', menuSounds: 'soft',
  hat: 'ask', laid: 'arranged', caught: 'ways', tilts: 'berry', pass: 'walked', clothes: 'lent', answers: 'full'
});
/* Kept by their own rules below, not by the table: a size may be any pinch, the story's place is two keys. */
const BY_HAND = new Set(['size', 'flowSize', 'storyAt', 'hand']);
const NAME = /^[a-z][a-z0-9_-]{0,39}$/;

/**
 * The view as kept: every Setup row whose stored value is one its row has (pie-frame.mjs ALLOWED, the one table),
 * so a row added to the table is kept without being named here; then the few things that are not rows.
 * @param {Record<string, unknown> | undefined} stored
 * @param {{ newcomer: boolean, ALLOWED: Record<string, unknown[]> }} how
 */
export function readView(stored, { newcomer, ALLOWED }) {
  const v = stored && typeof stored === 'object' ? stored : {};
  /** @type {Record<string, unknown>} */
  const view = {};
  Object.entries(ALLOWED).forEach(([key, values]) => {
    if (BY_HAND.has(key)) return;
    if (values.some((allowed) => allowed === v[key])) view[key] = v[key];
    else if (newcomer && key in NEWCOMER) view[key] = NEWCOMER[key];
  });
  const name = (value) => (typeof value === 'string' && NAME.test(value) ? value : undefined);
  return {
    ...view,
    // Which defaults are this reader's book: fixed at the first visit, so finishing a carry does not turn the
    // choices a new reader started with into choices they are said to have made.
    seat: v.seat === 'new' || v.seat === 'was' ? v.seat : newcomer ? 'new' : 'was',
    story: v.story !== false,
    zen: v.zen === true,
    hand: v.hand === 'left' ? 'left' : 'right',
    labels: v.labels === true,
    heights: v.heights !== false,
    heightsCfg: v.heightsCfg && typeof v.heightsCfg === 'object' ? v.heightsCfg : null,
    size: v.size === 'fit' ? 'fit' : Number.isFinite(v.size) ? Math.min(1.45, Math.max(0.8, v.size)) : undefined,
    flowSize: Number.isFinite(v.flowSize) ? Math.min(1.6, Math.max(0.8, v.flowSize)) : undefined,
    storyAt: ['beside', 'under'].includes(v.storyAt) ? v.storyAt : undefined,
    stripH: Number.isFinite(v.stripH) ? Math.min(16, Math.max(4, v.stripH)) : undefined,
    show: ['inset', 'board'].includes(v.show) ? v.show : 'off',
    cardMore: v.cardMore === true,
    // Not rows: which layout card was last taken, where Setup was left, and the trope a carry follows.
    layoutId: name(v.layoutId),
    setupTab: name(v.setupTab),
    tropeFollow: name(v.tropeFollow)
  };
}

/**
 * Read persisted `lore.pie.v1` player record, validating view fields against
 * `TEXTURES` and `ALLOWED`.
 */
export function readRecord({ TEXTURES, ALLOWED }) {
  try {
    const parsed = JSON.parse(window.localStorage.getItem(KEY) || '{}');
    const obj = (value) => (value && typeof value === 'object' ? value : {});
    const counts = (value) => Object.fromEntries(Object.entries(obj(value)).map(([key, n]) => [key, Number(n)]).filter(([, n]) => Number.isFinite(n)));
    return {
      best: Number(parsed.best) || 0,
      runs: Number(parsed.runs) || 0,
      waps: Number(parsed.waps) || 0,
      bestWaps: Number(parsed.bestWaps) || 0,
      causes: Object.fromEntries(Object.entries(obj(parsed.causes)).map(([key, value]) => [key === 'subject' ? 'bread_neighbor' : key, value])),
      carriers: obj(parsed.carriers),
      perfects: Number(parsed.perfects) || 0,
      satisfied: Number(parsed.satisfied) || 0,
      // Slices shared with the neighbour carrying bread home, ever (pie/sim/neighbour.mjs): she remembers.
      neighbourly: Number(parsed.neighbourly) || 0,
      // Sill questions answered rightly, ever (pie/sim/sill.mjs).
      remembered: Number(parsed.remembered) || 0,
      shared: Number(parsed.shared) || 0,
      sweetened: Number(parsed.sweetened) || 0,
      foils: Number(parsed.foils) || 0,
      reached: Number(parsed.reached) || 0,
      wasted: Number(parsed.wasted) || 0,
      eggs: Number(parsed.eggs) || 0,
      kept: Number(parsed.kept) || 0,
      lore: Array.isArray(parsed.lore) ? parsed.lore : [],
      met: Array.isArray(parsed.met) ? [...new Set(parsed.met.map((id) => id === 'subject' ? 'bread_neighbor' : id))] : [],
      cards: Array.isArray(parsed.cards) ? [...new Set(parsed.cards.map((id) => id === 'subject' ? 'bread_neighbor' : id))] : [],
      qa: Array.isArray(parsed.qa) ? parsed.qa.slice(-200) : [],
      mimes: { shattered: Math.max(0, Number(parsed.mimes?.shattered) || 0) },
      tropeStages: counts(parsed.tropeStages),
      roomsSeen: counts(parsed.roomsSeen),
      roomsCast: counts(parsed.roomsCast),
      bests: counts(parsed.bests),
      reactions: counts(parsed.reactions),
      // Practice by craft (crafts.mjs), and the dare kept on each chapter, by its id.
      crafts: counts(parsed.crafts),
      // Parcels opened and labels tied (pie/story/parcels.mjs); folios warmed on the road (modules/folio-reasons.mjs).
      parcels: readShelf(parsed.parcels),
      folios: readFolios(parsed.folios),
      folioLast: typeof parsed.folioLast === 'string' && readFolios(parsed.folios)[parsed.folioLast] ? parsed.folioLast : '',
      // What the guide has explained, and how often (pie/tune/guide.mjs); Ledger › Yours can begin it again.
      guide: counts(parsed.guide),
      // The grid of five things caught five ways (pie/sim/ways.mjs), and the clothes lent on, with their marks (clothes.mjs).
      ways: Object.fromEntries(Object.entries(counts(parsed.ways)).filter(([id]) => PAIRS.includes(id))),
      clothes: readWardrobe(parsed.clothes),
      dares: Object.fromEntries(Object.entries(obj(parsed.dares)).filter(([n, id]) => /^\d{1,2}$/.test(n) && typeof id === 'string' && /^[a-z_]{1,40}$/.test(id))),
      view: readView(parsed.view, { newcomer: !Number(parsed.runs), ALLOWED }),
      sound: parsed.sound !== false
    };
  } catch {
    return {
      best: 0, runs: 0, waps: 0, bestWaps: 0, causes: {}, carriers: {},
      perfects: 0, satisfied: 0, shared: 0, sweetened: 0, foils: 0, reached: 0, wasted: 0, eggs: 0, kept: 0,
      lore: [], met: [], cards: [], qa: [], crafts: {}, dares: {}, parcels: readShelf(null), folios: {}, folioLast: '', ways: {}, clothes: {},
      view: { seat: 'new', story: true, zen: false, hand: 'right', show: 'off', swipeUp: 'hop', panels: 'auto', wide: 'window', cardPace: 'breath', cues: 'shaped' },
      sound: true
    };
  }
}

/* Frozen once a saved game is taken or part of the game begun again (pie/ui/ledger-io.mjs): the page reloads, and the
 * record in memory must not be written back over the one just put in its place. */
let frozen = false;
export const freezeRecord = () => { frozen = true; };

export function writeRecordWithVisit(record, visitBoard) {
  if (frozen) return;
  let out = record;
  if (visitBoard && Object.keys(visitBoard.before).length) {
    const view = { ...record.view };
    Object.entries(visitBoard.before).forEach(([key, value]) => {
      if (value === undefined) delete view[key];
      else view[key] = value;
    });
    out = { ...record, view };
  }
  try { window.localStorage.setItem(KEY, JSON.stringify(out)); } catch { /* the run still counted */ }
}

export const ROOM_TOTALS = {};

export const roomsReadIn = (n) => {
  try {
    const list = JSON.parse(window.localStorage.getItem('lore.rooms.v1') || '{}')[String(n)];
    return Array.isArray(list) ? list.length : 0;
  } catch { return 0; }
};

export const roomsDone = () => Object.entries(ROOM_TOTALS)
  .filter(([n, total]) => total > 0 && roomsReadIn(n) >= total)
  .map(([n]) => Number(n));

export function discoveries(record, { carriesSummary, readCarries }) {
  const read = (key, fallback) => {
    try { return JSON.parse(window.localStorage.getItem(key) || 'null') ?? fallback; } catch { return fallback; }
  };
  const progress = read('lore.chapter.progress.v1', {});
  const tellings = read('lore.tellings.v1', {});
  const visited = Array.isArray(progress?.visited) ? progress.visited.map(Number) : [];
  const sum = carriesSummary(readCarries());
  return {
    chapters: visited.length,
    visited,
    roomsDone: roomsDone(),
    wonders: Object.keys(read('lore.almanac.v1', {}) || {}).length,
    sightings: Object.keys(read('lore.sightings.v1', {}) || {}).length,
    tellings: Object.values(tellings || {}).reduce((total, list) => total + (Array.isArray(list) ? list.length : 0), 0),
    waps: record.waps,
    satisfied: record.satisfied || 0,
    shared: record.shared || 0,
    sweetened: record.sweetened || 0,
    perfects: record.perfects,
    foils: record.foils,
    reached: record.reached,
    carried: sum.carried,
    wonback: sum.wonBack,
    mimes: sum.taken
  };
}

export function isUnlocked(line, found) {
  const { kind, n } = line.unlock || { kind: 'always' };
  if (kind === 'always') return true;
  if (line.ground?.chapter && found.roomsDone?.includes(Number(line.ground.chapter))) return true;
  if (kind === 'chapter') return found.visited.includes(Number(n));
  return (found[kind] ?? 0) >= Number(n);
}

let probe = null;
export function rgbOf(value, fallback) {
  if (!probe) {
    const c = document.createElement('canvas');
    c.width = 1;
    c.height = 1;
    probe = c.getContext('2d', { willReadFrequently: true });
  }
  const span = document.createElement('span');
  span.style.color = fallback;
  span.style.color = value;
  document.body.append(span);
  const computed = getComputedStyle(span).color;
  span.remove();
  probe.clearRect(0, 0, 1, 1);
  probe.fillStyle = fallback;
  probe.fillStyle = computed;
  probe.fillRect(0, 0, 1, 1);
  const [r, g, b] = probe.getImageData(0, 0, 1, 1).data;
  return `rgb(${r}, ${g}, ${b})`;
}

/**
 * The page's colours, as the canvas needs them. Read from `from` when given (the voyage, which ⚙ Setup may give
 * a palette of its own), else from the body.
 * @param {Element | null} [from]
 */
export function palette(from = null) {
  const style = getComputedStyle(from || document.body);
  const v = (name, fallback) => rgbOf(style.getPropertyValue(name).trim() || fallback, fallback);
  return {
    paper: v('--hub-paper', '#f3ede1'),
    deep: v('--hub-paper-deep', '#e6dcc8'),
    ink: v('--hub-ink', '#161d2b'),
    muted: v('--hub-muted', '#5b6472'),
    accent: v('--hub-accent', '#246270'),
    gold: v('--hub-gold', '#c4922e'),
    hearth: v('--hub-hearth', '#b0602a'),
    berry: v('--hub-berry', '#5b3a6e'),
    night: v('--hub-night', '#12394a')
  };
}

export const channels = (rgb) => (rgb.match(/[\d.]+/g) || [0, 0, 0]).slice(0, 3).map(Number);

const luma = (rgb) => { const [r, g, b] = channels(rgb); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };

/** A surface raised off the board, for words or marks to sit on: lighter on a light board (toward white, as these
 * surfaces always were); on a dark board (lantern, night covers) a little toward its ink, so it stays dark and the
 * ink on it still reads. Light itself (a star, the moon, a highlight) is not a surface: mix it toward white. */
export const raised = (colors, t) => (luma(colors.paper) >= luma(colors.ink)
  ? mix(colors.paper, 'rgb(255, 255, 255)', t)
  : mix(colors.paper, colors.ink, t * 0.16));

export function mix(a, b, t) {
  const x = channels(a);
  const y = channels(b);
  return `rgb(${x.map((n, i) => Math.round(n + (y[i] - n) * t)).join(', ')})`;
}
