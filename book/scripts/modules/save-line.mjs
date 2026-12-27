// @ts-check
/**
 * save-line.mjs — the game's state as one line of Spw, read back; and setting part of it aside to begin again.
 *
 *   ^save{ =at[2026_12_04] =release[2026_12_03_E]
 *     *carries{ %best[12] %runs[40] … }   *crafts{ %poise[12] … }   *dares{ ~kept[c6_plaza_kind …] }
 *     *almanac{ ~kept[torch-ants_1_2_8 …] }   *recipes{ ~kept[savoury_10 …] }   *met{ ~ids[…] }   *cards{ ~ids[…] }
 *     *parcels{ ~kept[jars_2 …] ~tied[jars …] }   *folios{ ~clear[…] ~cloudy[…] }   *ways{ ~kept[berry_toss_4 …] }
 *     *clothes{ ~kept[ruff_3_1_flour_bane …] }   *board{ =music[full] … } }
 *
 * The line is what a player carries to another browser, or keeps against a bad afternoon. It reads whole with the
 * workbench's own parser (save-line.test.mjs holds it to that), and the small reader here reads it without the
 * parser, as the board line's does. Nothing in a line is trusted: every number is held to a range, every id to a
 * shape, every chapter to the book, and what is not understood is said, not guessed.
 *
 * Setting aside: a scope of the game (practice, carries, the almanac, recipes, or all of it) is copied to one
 * set-aside slot before it is cleared or replaced, so "put it back" is always one step. Pure apart from the storage
 * handed in.
 */

/** @typedef {{ getItem: (k: string) => string | null, setItem: (k: string, v: string) => void, removeItem: (k: string) => void }} Store */

export const KEYS = Object.freeze({ record: 'lore.pie.v1', almanac: 'lore.almanac.v1', recipes: 'lore.pie.recipes.v1', aside: 'lore.pie.setaside.v1' });

/** The counts a carry keeps, in the order they are written. */
export const CARRY_COUNTS = Object.freeze(['best', 'runs', 'waps', 'bestWaps', 'perfects', 'satisfied', 'shared', 'sweetened', 'foils', 'reached', 'wasted', 'eggs', 'kept', 'neighbourly', 'remembered']);
const CRAFT_IDS = Object.freeze(['poise', 'aim', 'footwork', 'garden', 'rhythm', 'kindness']);
const ID = /^[a-z][a-z0-9-]{0,47}$/;
const PARCEL = /^[a-z]{3,16}$/;
const PAIR = /^[a-z]{3,12}:[a-z]{3,12}$/;
const MAX_COUNT = 1e6;

const json = (/** @type {string | null} */ text, /** @type {any} */ fallback) => { try { return JSON.parse(text || 'null') ?? fallback; } catch { return fallback; } };
const count = (/** @type {unknown} */ n) => Math.max(0, Math.min(MAX_COUNT, Math.floor(Number(n) || 0)));
/** An id as a word Spw reads: hyphens become a double underscore, so an id with an underscore stays itself. */
const word = (/** @type {string} */ id) => id.replace(/-/g, '__');
const unword = (/** @type {string} */ w) => w.replace(/__/g, '-');

/**
 * The line for what this browser holds.
 * @param {Store} ls @param {{ release?: string, at?: string, board?: string }} [opts] board: the ^board{ … } line Setup writes
 */
export function writeSave(ls, { release = '', at = '', board = '' } = {}) {
  const record = json(ls.getItem(KEYS.record), {});
  const almanac = json(ls.getItem(KEYS.almanac), {});
  const recipes = json(ls.getItem(KEYS.recipes), {});
  const parts = [];
  if (at) parts.push(`=at[${at.replace(/-/g, '_')}]`);
  if (release) parts.push(`=release[${release.replace(/\./g, '_')}]`);
  const carries = CARRY_COUNTS.filter((k) => count(record[k]) > 0).map((k) => `%${k.replace(/[A-Z]/g, (c) => `_${c.toLowerCase()}`)}[${count(record[k])}]`);
  if (carries.length) parts.push(`*carries{ ${carries.join(' ')} }`);
  const crafts = CRAFT_IDS.filter((k) => count(record.crafts?.[k]) > 0).map((k) => `%${k}[${count(record.crafts[k])}]`);
  if (crafts.length) parts.push(`*crafts{ ${crafts.join(' ')} }`);
  const dares = Object.entries(record.dares || {}).filter(([n, id]) => /^\d+$/.test(n) && typeof id === 'string' && /^[a-z_]+$/.test(id)).map(([n, id]) => `c${n}_${id}`);
  if (dares.length) parts.push(`*dares{ ~kept[${dares.join(' ')}] }`);
  const kept = Object.entries(almanac).filter(([id]) => ID.test(id)).map(([id, e]) => [word(id), ...((e && Array.isArray(e.places)) ? e.places.map(count).filter((/** @type {number} */ n) => n > 0) : [])].join('_'));
  if (kept.length) parts.push(`*almanac{ ~kept[${kept.join(' ')}] }`);
  const baked = Object.entries(recipes).filter(([id]) => /^[a-z][a-z0-9_]{0,40}$/.test(id)).map(([id, e]) => `${id}${e?.chapter ? `_c${count(e.chapter)}` : ''}`);
  if (baked.length) parts.push(`*recipes{ ~kept[${baked.join(' ')}] }`);
  const ids = (/** @type {unknown} */ list) => (Array.isArray(list) ? list.filter((x) => typeof x === 'string' && ID.test(x)).map(word) : []);
  if (ids(record.met).length) parts.push(`*met{ ~ids[${ids(record.met).join(' ')}] }`);
  if (ids(record.cards).length) parts.push(`*cards{ ~ids[${ids(record.cards).join(' ')}] }`);
  const shelf = record.parcels || {};
  const opened = Object.entries(shelf.kept || {}).filter(([id, n]) => PARCEL.test(id) && count(n) > 0).map(([id, n]) => `${id}_${count(n)}`);
  const tied = (Array.isArray(shelf.tied) ? shelf.tied : []).filter((/** @type {unknown} */ id) => typeof id === 'string' && PARCEL.test(id));
  if (opened.length) parts.push(`*parcels{ ~kept[${opened.join(' ')}]${tied.length ? ` ~tied[${tied.join(' ')}]` : ''} }`);
  const pressed = (/** @type {string} */ how) => Object.entries(record.folios || {}).filter(([id, h]) => ID.test(id) && h === how).map(([id]) => word(id));
  const sets = ['clear', 'cloudy'].filter((how) => pressed(how).length).map((how) => `~${how}[${pressed(how).join(' ')}]`);
  if (sets.length) parts.push(`*folios{ ${sets.join(' ')} }`);
  // How things were caught (pie/sim/ways.mjs): a thing, a way and how often. What was lent (clothes.mjs): a garment, how
  // often it was carried in and came home, and the marks on it.
  const caught = Object.entries(record.ways || {}).filter(([id, n]) => PAIR.test(id) && count(n) > 0).map(([id, n]) => `${id.replace(':', '_')}_${count(n)}`);
  if (caught.length) parts.push(`*ways{ ~kept[${caught.join(' ')}] }`);
  const worn = Object.entries(record.clothes || {}).filter(([id, w]) => PARCEL.test(id) && w && typeof w === 'object')
    .map(([id, w]) => [id, count(w.worn), count(w.home), ...(Array.isArray(w.marks) ? w.marks.filter((/** @type {unknown} */ m) => typeof m === 'string' && PARCEL.test(m)) : [])].join('_'));
  if (worn.length) parts.push(`*clothes{ ~kept[${worn.join(' ')}] }`);
  const terms = /\^board\s*\{([\s\S]*)\}/.exec(board)?.[1]?.trim();
  if (terms) parts.push(`*board{ ${terms} }`);
  return `^save{ ${parts.join(' ')} }`;
}

/** The block of a name, read by matching braces. @param {string} body @param {string} name */
function blockOf(body, name) {
  const at = body.search(new RegExp(`\\*${name}\\s*\\{`));
  if (at < 0) return null;
  let depth = 0;
  const open = body.indexOf('{', at);
  for (let i = open; i < body.length; i += 1) {
    if (body[i] === '{') depth += 1;
    if (body[i] === '}') { depth -= 1; if (depth === 0) return body.slice(open + 1, i); }
  }
  return null;
}
const listOf = (/** @type {string | null} */ block, /** @type {string} */ name) => {
  const m = block == null ? null : new RegExp(`~${name}\\[([^\\]]*)\\]`).exec(block);
  return m ? m[1].trim().split(/\s+/).filter(Boolean) : [];
};

/**
 * A line read back into what it would put in this browser: { record, almanac, recipes, board, unknown, ok }.
 * record holds only the parts the line names; total: the book's chapters, so a chapter past it is refused.
 * @param {unknown} text @param {{ total?: number }} [opts]
 */
export function readSave(text, { total = 26 } = {}) {
  /** @type {string[]} */
  const unknown = [];
  const src = String(text || '').trim();
  const outer = /^\^save\s*\{([\s\S]*)\}$/.exec(src);
  if (!outer) return { ok: false, record: {}, almanac: null, recipes: null, board: '', unknown: ['no ^save{ … } in it'], at: '' };
  const body = outer[1];
  const known = new Set(['carries', 'crafts', 'dares', 'almanac', 'recipes', 'met', 'cards', 'parcels', 'folios', 'ways', 'clothes', 'board']);
  [...body.matchAll(/\*([a-z_]+)\s*\{/g)].forEach(([, name]) => { if (!known.has(name)) unknown.push(`*${name}: not a part of the game a line carries`); });
  /** @type {Record<string, any>} */
  const record = {};
  const carries = blockOf(body, 'carries');
  if (carries != null) {
    [...carries.matchAll(/%([a-z_]+)\[([^\]]*)\]/g)].forEach(([, k, v]) => {
      const key = k.replace(/_([a-z])/g, (_, c) => c.toUpperCase());
      if (CARRY_COUNTS.includes(key)) record[key] = count(v);
      else unknown.push(`%${k}: not a count a carry keeps`);
    });
  }
  const crafts = blockOf(body, 'crafts');
  if (crafts != null) {
    record.crafts = {};
    [...crafts.matchAll(/%([a-z_]+)\[([^\]]*)\]/g)].forEach(([, k, v]) => {
      if (CRAFT_IDS.includes(k)) record.crafts[k] = count(v);
      else unknown.push(`%${k}: not a craft`);
    });
  }
  const dares = blockOf(body, 'dares');
  if (dares != null) {
    record.dares = {};
    listOf(dares, 'kept').forEach((d) => {
      const m = /^c(\d{1,2})_([a-z_]+)$/.exec(d);
      if (m && Number(m[1]) >= 1 && Number(m[1]) <= total) record.dares[m[1]] = m[2];
      else unknown.push(`${d}: not a dare kept on a chapter of this book`);
    });
  }
  const ids = (/** @type {string} */ name) => listOf(blockOf(body, name), 'ids').map(unword).filter((id) => { const ok = ID.test(id); if (!ok) unknown.push(`${id}: not an id`); return ok; });
  if (blockOf(body, 'met') != null) record.met = ids('met');
  if (blockOf(body, 'cards') != null) record.cards = ids('cards');
  /** @type {Record<string, { first: string, places: number[] }> | null} */
  let almanac = null;
  const al = blockOf(body, 'almanac');
  if (al != null) {
    almanac = {};
    listOf(al, 'kept').forEach((entry) => {
      const [idWord, ...nums] = entry.split(/_(?=\d)/);
      const id = unword(idWord);
      const places = nums.map(count).filter((n) => n >= 1 && n <= total);
      if (ID.test(id)) /** @type {any} */ (almanac)[id] = { first: '', places: [...new Set(places)] };
      else unknown.push(`${entry}: not a wonder`);
    });
  }
  /** @type {Record<string, { chapter: number, at: string }> | null} */
  let recipes = null;
  const rc = blockOf(body, 'recipes');
  if (rc != null) {
    recipes = {};
    listOf(rc, 'kept').forEach((entry) => {
      const m = /^([a-z][a-z0-9_]*?)(?:_c(\d{1,2}))?$/.exec(entry);
      if (m) /** @type {any} */ (recipes)[m[1]] = { chapter: Math.min(total, count(m[2] || 1)) || 1, at: '' };
      else unknown.push(`${entry}: not a recipe`);
    });
  }
  const shelf = blockOf(body, 'parcels');
  if (shelf != null) {
    /** @type {Record<string, number>} */
    const opened = {};
    listOf(shelf, 'kept').forEach((entry) => {
      const m = /^([a-z]{3,16})_(\d{1,4})$/.exec(entry);
      if (m) opened[m[1]] = count(m[2]);
      else unknown.push(`${entry}: not a parcel`);
    });
    // Which parcels there are, and which labels can be tied, is the shelf's own to say when it is read (parcels.mjs readShelf).
    record.parcels = { kept: opened, tied: listOf(shelf, 'tied').filter((id) => PARCEL.test(id)) };
  }
  const pressed = blockOf(body, 'folios');
  if (pressed != null) {
    const how = (/** @type {string} */ name) => listOf(pressed, name).map(unword).filter((id) => ID.test(id)).map((id) => [id, name]);
    record.folios = Object.fromEntries([...how('cloudy'), ...how('clear')]);
  }
  const caught = blockOf(body, 'ways');
  if (caught != null) {
    // Which things and ways there are is the grid's to say when it is read (ways.mjs gridOf counts only its own).
    record.ways = {};
    listOf(caught, 'kept').forEach((entry) => {
      const m = /^([a-z]{3,12})_([a-z]{3,12})_(\d{1,7})$/.exec(entry);
      if (m) record.ways[`${m[1]}:${m[2]}`] = count(m[3]);
      else unknown.push(`${entry}: not a thing caught in a way`);
    });
  }
  const worn = blockOf(body, 'clothes');
  if (worn != null) {
    // Which garments and marks there are is the wardrobe's (clothes.mjs readWardrobe).
    record.clothes = {};
    listOf(worn, 'kept').forEach((entry) => {
      const m = /^([a-z]{3,16})_(\d{1,4})_(\d{1,4})((?:_[a-z]{3,16}){0,9})$/.exec(entry);
      if (m) record.clothes[m[1]] = { worn: count(m[2]), home: count(m[3]), marks: m[4].split('_').filter(Boolean) };
      else unknown.push(`${entry}: not a garment`);
    });
  }
  const boardBody = blockOf(body, 'board');
  const at = /=at\[([0-9_]+)\]/.exec(body)?.[1]?.replace(/_/g, '-') || '';
  return { ok: true, record, almanac, recipes, board: boardBody != null ? `^board{ ${boardBody.trim()} }` : '', unknown, at };
}

/** What a read line holds, in a few plain words. @param {ReturnType<typeof readSave>} read */
export function sayRead(read) {
  if (!read.ok) return 'Nothing in it was a saved game.';
  const r = read.record;
  const n = (/** @type {Record<string, unknown> | unknown[] | null | undefined} */ x) => (x ? Object.keys(x).length : 0);
  const crafts = Object.values(r.crafts || {}).reduce((s, v) => s + Number(v), 0);
  return [
    r.runs != null ? `${r.runs} carr${r.runs === 1 ? 'y' : 'ies'}, best ${r.best || 0} cobbles` : null,
    read.almanac ? `${n(read.almanac)} wonders kept` : null,
    r.crafts ? `${crafts} turn${crafts === 1 ? '' : 's'} of practice` : null,
    r.dares ? `${n(r.dares)} dares kept` : null,
    read.recipes ? `${n(read.recipes)} recipes` : null,
    r.met ? `${r.met.length} things met` : null,
    r.parcels ? `${n(r.parcels.kept)} parcel${n(r.parcels.kept) === 1 ? '' : 's'} opened, ${r.parcels.tied.length} label${r.parcels.tied.length === 1 ? '' : 's'} tied` : null,
    r.folios ? `${n(r.folios)} folio${n(r.folios) === 1 ? '' : 's'} pressed` : null,
    r.ways ? `${n(r.ways)} thing${n(r.ways) === 1 ? '' : 's'} caught in a way` : null,
    r.clothes ? `${n(r.clothes)} garment${n(r.clothes) === 1 ? '' : 's'} lent` : null,
    read.board ? 'the board as it was set' : null
  ].filter(Boolean).join(', ') || 'an empty game';
}

/* ─── Setting aside, and putting back ─── */

/** The scopes a player may begin again in, and which stores and record fields each covers. */
export const SCOPES = Object.freeze({
  practice: { name: 'Practice', says: 'crafts and dares', record: ['crafts', 'dares'], stores: [] },
  guide: { name: 'The explanations', says: 'which of the game’s workings it has already explained', record: ['guide'], stores: [] },
  carries: { name: 'Carries', says: 'best, counts, causes, who carried, things met and cards turned', record: [...CARRY_COUNTS, 'causes', 'carriers', 'met', 'cards', 'qa', 'lore', 'bests', 'roomsSeen', 'roomsCast', 'reactions', 'tropeStages'], stores: [] },
  parcels: { name: 'Parcels and folios', says: 'parcels opened, labels tied and folios pressed', record: ['parcels', 'folios', 'folioLast'], stores: [] },
  ways: { name: 'Ways and clothes', says: 'everything caught in a way, and what the clothes have been through', record: ['ways', 'clothes'], stores: [] },
  almanac: { name: 'The almanac', says: 'every wonder kept, in every chapter', record: [], stores: ['almanac'] },
  recipes: { name: 'Recipes', says: 'the recipe ledger', record: [], stores: ['recipes'] },
  game: { name: 'The whole game', says: 'all of the above; Setup’s choices stay', record: ['crafts', 'dares', 'parcels', 'folios', 'folioLast', 'ways', 'clothes', ...CARRY_COUNTS, 'causes', 'carriers', 'met', 'cards', 'qa', 'lore', 'bests', 'roomsSeen', 'roomsCast', 'reactions', 'tropeStages'], stores: ['almanac', 'recipes'] }
});

/** What is set aside now, if anything. @param {Store} ls */
export const asideNow = (ls) => json(ls.getItem(KEYS.aside), null);

/**
 * Copy the stores a change will touch into the set-aside slot (replacing any older one), so it can be put back.
 * @param {Store} ls @param {string} why @param {string[]} stores keys of KEYS
 */
export function setAside(ls, why, stores) {
  /** @type {Record<string, string | null>} */
  const kept = {};
  stores.forEach((k) => { kept[k] = ls.getItem(KEYS[/** @type {keyof typeof KEYS} */ (k)]); });
  ls.setItem(KEYS.aside, JSON.stringify({ at: new Date().toISOString(), why, kept }));
}

/** Begin again in a scope: set aside, then clear its record fields and stores. Setup's choices are never cleared. @param {Store} ls @param {keyof typeof SCOPES} scope */
export function beginAgain(ls, scope) {
  const s = SCOPES[scope];
  if (!s) return false;
  setAside(ls, `began ${s.name.toLowerCase()} again`, ['record', ...s.stores]);
  const record = json(ls.getItem(KEYS.record), {});
  s.record.forEach((k) => { delete record[k]; });
  // A cleared count is zero, not missing, so the record still reads as a player's.
  record.runs = record.runs ?? 0;
  ls.setItem(KEYS.record, JSON.stringify(record));
  s.stores.forEach((k) => ls.removeItem(KEYS[/** @type {keyof typeof KEYS} */ (k)]));
  return true;
}

/**
 * Take a read line as this browser's game: set aside what was here, then write what the line names. Parts the line
 * does not name are left as they were; Setup's choices change only if the line carries a board.
 * @param {Store} ls @param {ReturnType<typeof readSave>} read @param {(board: string) => Record<string, unknown>} [viewOf]
 */
export function takeSave(ls, read, viewOf = () => ({})) {
  if (!read.ok) return false;
  setAside(ls, 'took a saved game', ['record', 'almanac', 'recipes']);
  const record = json(ls.getItem(KEYS.record), {});
  Object.assign(record, read.record);
  if (read.board) record.view = { ...(record.view || {}), ...viewOf(read.board) };
  ls.setItem(KEYS.record, JSON.stringify(record));
  if (read.almanac) {
    const today = new Date().toISOString().slice(0, 10);
    ls.setItem(KEYS.almanac, JSON.stringify(Object.fromEntries(Object.entries(read.almanac).map(([id, e]) => [id, { ...e, first: e.first || today }]))));
  }
  if (read.recipes) ls.setItem(KEYS.recipes, JSON.stringify(read.recipes));
  return true;
}

/** Put back what was set aside, exactly as it was. @param {Store} ls */
export function putBack(ls) {
  const aside = asideNow(ls);
  if (!aside?.kept) return false;
  Object.entries(aside.kept).forEach(([k, v]) => {
    const key = KEYS[/** @type {keyof typeof KEYS} */ (k)];
    if (!key) return;
    if (v == null) ls.removeItem(key); else ls.setItem(key, /** @type {string} */ (v));
  });
  ls.removeItem(KEYS.aside);
  return true;
}
