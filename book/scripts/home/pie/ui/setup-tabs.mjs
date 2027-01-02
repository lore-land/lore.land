// @ts-check
/**
 * pie/ui/setup-tabs.mjs — the sections of ⚙ Setup that are drawn rather than listed: the reading specimen, the
 * board's palettes and its hour, the company under the hat, the tropes as far as this reader has come with them,
 * the trials that touch the lanes, and the ledger of what was changed.
 *
 * setup.mjs owns the sheet (its chapters, its rows, where it stands on the screen); this file owns what is inside
 * these sections. Everything is handed in, as the rest of pie/ui/ is: nothing here reaches for the game.
 * The argument is the whole contract. A caller that cannot fill it does not type-check, and neither does a
 * section that reads a field the contract does not have.
 */

import { CRAFTS, RUNGS, perksOf, standingOf, dareFor } from '../sim/crafts.mjs';
import { SEQUENCES, orderWords } from '../sim/sequences.mjs';
import { GUESTS } from '../../../modules/guests.mjs';
import { GROUNDS, groundFor, swatchStyle } from '../../../modules/grounds.mjs';
import { tropeCut } from '../../../modules/chapter-cuts.mjs';

/**
 * @typedef {{
 *   id: string,
 *   name: string,
 *   says?: string,
 *   knack: { name: string, says: string }
 * }} CarrierCard
 * @typedef {{ name: string, first?: number, href?: string, card?: string }} CharacterCard
 * @typedef {{ temperament?: string }} CharacterModel
 * @typedef {{
 *   id: string,
 *   name: string,
 *   sigil?: string,
 *   statement?: string,
 *   prop?: string,
 *   faces?: {
 *     lanes?: { kinds?: readonly string[], says?: string, moments?: readonly unknown[] },
 *     story?: { chambers?: readonly number[] }
 *   }
 * }} TropeCard
 * @typedef {{ index: number, stage: string, lanes: number, read: number }} TropeReach
 * @typedef {{ id: string, layer?: string, label: string, hint?: string, effect?: { on?: string, off?: string } }} SwitchEntry
 * @typedef {{
 *   readSwitches: () => { engaged: boolean, values: Readonly<Record<string, string>> },
 *   SWITCHES: readonly SwitchEntry[],
 *   setSwitch: (id: string, on: boolean) => void
 * }} SwitchModule
 * @typedef {{
 *   view?: Readonly<Record<string, unknown>>,
 *   carriers?: Readonly<Record<string, number>>,
 *   cards?: readonly string[]
 * }} SetupRecord
 * @typedef {{
 *   record: SetupRecord,
 *   nodeOf: <T extends keyof HTMLElementTagNameMap>(tag: T, className?: string, text?: string) => HTMLElementTagNameMap[T],
 *   setting: (key: string) => unknown,
 *   repaint: () => void,
 *   say: (text: string) => void,
 *   CARRIERS: readonly CarrierCard[],
 *   carriersNow?: () => readonly CarrierCard[],
 *   characterOf?: (id: string) => any,
 *   carrierStats: (carrier: CarrierCard) => ReadonlyArray<readonly [string, number]>,
 *   CHARACTERS: Readonly<Record<string, CharacterCard>>,
 *   MODELS: Readonly<Record<string, CharacterModel>>,
 *   portraitSVG: (id: string, opts: { size: number, met: boolean, mood?: string }) => string,
 *   hasMet: (id: string) => boolean,
 *   STAGES: readonly unknown[],
 *   RECIPES: Readonly<Record<string, import('../sim/recipes.mjs').RecipeSpec>>,
 *   readRecipeDiscoveries: () => Record<string, { chapter: number, at: string }>,
 *   recipeLedger: () => { open: boolean, have: number, need: number },
 *   getRecipeChapter: () => number,
 *   getTropes: () => readonly TropeCard[],
 *   tropeStage: (trope: TropeCard) => TropeReach,
 *   tropeRevealOn: () => boolean,
 *   drawSprite: (canvas: HTMLCanvasElement, kind: string, size: number) => void,
 *   SPRITE_KINDS: { has: (kind: string) => boolean },
 *   loadSwitches: () => Promise<SwitchModule>,
 *   refreshSwitches: () => void,
 *   getRun: () => unknown,
 *   getState: () => string,
 *   passing: () => { para?: { text?: string }, leg: { n: number } } | null,
 *   boardHourSays: () => string,
 *   chapterWords: (n: number) => string,
 *   cabinetVoyage: HTMLElement | null,
 *   sceneOf: (n: number) => string,
 *   totalChapters: number,
 *   currentChapter: () => number
 * }} SetupTabsDeps
 * @typedef {{
 *   specimen: () => HTMLElement,
 *   inkCards: (onPick: (id: string) => void) => HTMLElement,
 *   hourLine: () => HTMLElement,
 *   groundCards: (onPick: (id: string) => void) => HTMLElement,
 *   castBody: (onGive: (id: string) => void) => HTMLElement,
 *   othersBody: () => HTMLElement,
 *   recipeBody: () => HTMLElement,
 *   tropesBody: (onFollow: (id: string, name: string) => void) => HTMLElement[],
 *   trialsBody: () => HTMLElement[],
 *   applyLook: () => void,
 *   canonFor: (key: string) => HTMLElement | null,
 *   practiceBody: (onDrill: (id: string) => void) => HTMLElement[]
 * }} SetupTabs
 */

/* The board's palettes (pie.css [data-board-ink]): each card is painted in the palette it offers. */
const INKS = Object.freeze([
  ['cover', 'As the cover', 'The colours this copy is bound in.'],
  ['dawn', 'Dawn field', 'Frost paper, first light.'],
  ['vellum', 'Press vellum', 'Archival rag, walnut ink, verdigris.'],
  ['lantern', 'Lantern night', 'Night cloth, lantern gold.'],
  ['baize', 'Scullery baize', 'Deep green cloth, stoneware cream, brass.'],
  ['ember', 'Hearth ember', 'Kiln-warm paper, brick red.'],
  ['frost', 'Salt frost', 'Salt white, cold teal.'],
  ['ink', 'Plain ink', 'Black line on white.']
]);

/* The lanes in small, drawn in whatever palette its card carries: sky, road, lane lines, a lit lane, the carrier,
 * something to knock into, something to go toward, and the hour's disc. */
const inkMini = () => `<svg viewBox="0 0 100 56" aria-hidden="true">
  <rect width="100" height="56" fill="var(--hub-paper)"/>
  <rect y="34" width="100" height="22" fill="var(--hub-paper-deep)"/>
  <rect x="40" width="20" height="56" fill="var(--hub-gold)" opacity="0.28"/>
  <path d="M20 0v56M40 0v56M60 0v56M80 0v56" stroke="var(--hub-muted)" stroke-width="0.8" stroke-dasharray="3 4" opacity="0.7"/>
  <circle cx="82" cy="11" r="5" fill="var(--hub-gold)" opacity="0.85"/>
  <rect x="24" y="16" width="12" height="9" rx="2" fill="var(--hub-hearth)"/>
  <circle cx="70" cy="26" r="4.5" fill="var(--hub-accent)"/>
  <circle cx="12" cy="40" r="3.5" fill="var(--hub-berry)"/>
  <path d="M50 36v10M46 40h8M47 50l3-4 3 4" stroke="var(--hub-ink)" stroke-width="1.6" fill="none" stroke-linecap="round"/>
  <circle cx="50" cy="33" r="2.6" fill="none" stroke="var(--hub-ink)" stroke-width="1.6"/>
  <rect x="4" y="4" width="26" height="6" rx="3" fill="var(--hub-panel)" stroke="var(--hub-ink)" stroke-width="0.6"/>
</svg>`;

/* The trials that change something in the lanes (reading-switches.mjs; the game reads each by id). */
const LANE_TRIALS = Object.freeze([
  'teach-menu', 'places', 'reactions', 'chapter-tuned', 'trope-reveal', 'callbacks', 'shelves', 'sound-design',
  'carrier-tune', 'mimes-remember', 'anthills', 'seasons', 'bloom-garden', 'texture-finds', 'reasons'
]);

/* The dials something in the game reads. A dial with no reader is not shown: moving it would change nothing. */
export const LIVE_DIALS = Object.freeze({
  board: [['scenes', 'sky_warmth'], ['scenes', 'ground_grain'], ['characters', 'stroke_weight'], ['characters', 'obstacle_contrast']],
  cast: [['characters', 'bounce_scale'], ['arcs', 'recovery_grace'], ['minis', 'mini_tempo']],
  game: [['characters', 'obstacle_contrast'], ['characters', 'bounce_scale'], ['arcs', 'recovery_grace'], ['minis', 'mini_tempo']],
  music: [['characters', 'jazz_lean'], ['scenes', 'room_air'], ['unlocks', 'pocket_sparkle'], ['unlocks', 'sympathetic_gain']]
});

/**
 * @param {SetupTabsDeps} deps
 * @returns {SetupTabs}
 */
export function initSetupTabs({
  record, nodeOf, setting, repaint, say,
  CARRIERS, carriersNow = () => CARRIERS, characterOf = (id) => CHARACTERS[id], carrierStats, CHARACTERS, MODELS, portraitSVG, hasMet,
  STAGES, RECIPES, readRecipeDiscoveries, recipeLedger, getRecipeChapter,
  getTropes, tropeStage, tropeRevealOn, drawSprite, SPRITE_KINDS,
  loadSwitches, refreshSwitches,
  getRun, getState, passing, boardHourSays, chapterWords, cabinetVoyage, sceneOf, totalChapters, currentChapter
}) {
  /* ─── How it reads: the passage now passing, set as the choices have it ─── */
  const specimen = () => {
    const at = getRun() && getState() !== 'title' ? passing() : null;
    const words = at?.para?.text
      || document.querySelector('.pie-flow-para.is-passing')?.textContent
      || document.querySelector('.pie-flow-para')?.textContent
      || 'Dawn smelled of frost and wet fur. Boof put her nose to the ground and read the morning the way other people read a notice: quickly, and for what had changed.';
    const short = words.length > 230 ? `${words.slice(0, words.lastIndexOf(' ', 230)).replace(/[,;:]$/, '')}…` : words;
    const box = nodeOf('div', 'pie-setup-specimen');
    ['flowFace', 'flowMark', 'flowInk'].forEach((key) => { box.dataset[key] = String(setting(key)); });
    box.style.setProperty('--flow-lead', String(setting('flowLead')));
    const first = short.split(/(?<=[.!?…])\s+/)[0] || short;
    const cap = nodeOf('p', 'pie-setup-specimen-cap', first.length > 84 ? `${first.slice(0, first.lastIndexOf(' ', 84))}…` : first);
    cap.title = 'The caption in the lanes, at the size chosen below';
    box.append(
      nodeOf('p', 'pie-setup-specimen-head', at ? `${chapterWords(at.leg.n)} · as it is set now` : 'As it is set now'),
      nodeOf('p', 'pie-setup-specimen-words', short),
      cap
    );
    return box;
  };

  /* ─── What the road is laid with: the drawn road, the place's own, or one ground all through ─── */
  /** @param {(id: string) => void} onPick */
  const groundCards = (onPick) => {
    const list = nodeOf('div', 'pie-setup-inks pie-setup-grounds');
    list.setAttribute('role', 'group');
    list.setAttribute('aria-label', 'Ground');
    const run = /** @type {{ sceneId?: string } | null} */ (getRun());
    const here = groundFor('place', run?.sceneId || 'field');
    const cards = [
      ['drawn', 'As drawn', 'Line and wash.', ''],
      ['place', 'As the place lays it', here ? `${GROUNDS[here].name}, just here.` : 'Each its own.', here],
      ...Object.entries(GROUNDS).map(([id, g]) => [id, g.name, setting('footing') === 'felt' ? g.foot : g.says, id])
    ];
    cards.forEach(([id, name, says, tile]) => {
      const b = nodeOf('button', 'pie-setup-ink pie-setup-ground');
      b.type = 'button';
      b.dataset.key = 'boardGround';
      b.dataset.value = id;
      b.setAttribute('aria-pressed', setting('boardGround') === id ? 'true' : 'false');
      const art = nodeOf('span', 'pie-setup-ground-tile');
      if (tile) art.style.cssText = swatchStyle(tile);
      b.append(art, nodeOf('b', '', name), nodeOf('small', '', says));
      b.addEventListener('click', () => onPick(id));
      list.append(b);
    });
    return list;
  };

  /* ─── The board: palettes as cards painted in themselves, and the hour said ─── */
  /** @param {(id: string) => void} onPick */
  const inkCards = (onPick) => {
    const list = nodeOf('div', 'pie-setup-inks');
    list.setAttribute('role', 'group');
    list.setAttribute('aria-label', 'Palette');
    const cover = getComputedStyle(document.body);
    INKS.forEach(([id, name, says]) => {
      const b = nodeOf('button', 'pie-setup-ink');
      b.type = 'button';
      b.dataset.key = 'boardInk';
      b.dataset.value = id;
      b.setAttribute('aria-pressed', setting('boardInk') === id ? 'true' : 'false');
      if (id === 'cover') {
        // The cover's own colours, read from the page: this card sits inside a board that may be painted otherwise.
        ['--hub-paper', '--hub-paper-deep', '--hub-ink', '--hub-muted', '--hub-accent', '--hub-gold', '--hub-hearth', '--hub-berry', '--hub-panel', '--hub-line'].forEach((name) => {
          const value = cover.getPropertyValue(name).trim();
          if (value) b.style.setProperty(name, value);
        });
      } else b.dataset.boardInk = id;
      const art = nodeOf('span', '');
      art.innerHTML = inkMini();
      b.append(art, nodeOf('b', '', name), nodeOf('small', '', says));
      b.addEventListener('click', () => onPick(id));
      list.append(b);
    });
    return list;
  };
  const hourLine = () => nodeOf('p', 'pie-setup-hour', boardHourSays());

  /* ─── The company: who the hat may settle on ─── */
  /** @param {(id: string) => void} onGive */
  const castBody = (onGive) => {
    const chosen = setting('carrier');
    const list = nodeOf('div', 'pie-setup-cast');
    const lot = nodeOf('div', `pie-setup-carrier${chosen === 'lot' ? ' is-chosen' : ''}`);
    const lotFace = nodeOf('span', 'pie-setup-carrier-face');
    lotFace.innerHTML = '<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M14 40h36M20 40c0-16 4-22 12-22s12 6 12 22" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/><path d="M27 50c0-4 10-4 10 0" fill="none" stroke="currentColor" stroke-width="2" stroke-dasharray="2 3" stroke-linecap="round"/></svg>';
    const lotGive = nodeOf('button', 'pie-setup-give', chosen === 'lot' ? 'The hat chooses' : 'Let the hat choose');
    lotGive.type = 'button';
    lotGive.dataset.key = 'carrier';
    lotGive.dataset.value = 'lot';
    lotGive.setAttribute('aria-pressed', chosen === 'lot' ? 'true' : 'false');
    lotGive.addEventListener('click', () => onGive('lot'));
    const lotFoot = nodeOf('span', 'pie-setup-carrier-foot');
    lotFoot.append(nodeOf('span', 'pie-setup-carrier-seen', `${carriersNow().filter((c) => record.carriers?.[c.id]).length} of ${carriersNow().length} have carried for you`), lotGive);
    lot.append(lotFace, nodeOf('b', '', 'By lot'), nodeOf('p', 'pie-setup-carrier-says', 'Nobody has said who. The hat has an opinion, and weighs the figure in plain lines heaviest.'), lotFoot);
    list.append(lot);
    carriersNow().forEach((carrier) => {
      const carried = Number(record.carriers?.[carrier.id]) || 0;
      // Met: carried for this reader, or their card turned in the deck or the book.
      const met = carried > 0 || hasMet(carrier.id) || (record.cards || []).includes(`carrier-${carrier.id}`);
      const card = nodeOf('div', `pie-setup-carrier${chosen === carrier.id ? ' is-chosen' : ''}${met ? '' : ' is-unmet'}`);
      const face = nodeOf('span', 'pie-setup-carrier-face');
      face.innerHTML = portraitSVG(carrier.id, { size: 64, met, mood: chosen === carrier.id ? 'glad' : 'calm' });
      const name = characterOf(carrier.id)?.name || carrier.name;
      const stats = nodeOf('ul', 'pie-setup-stats');
      stats.setAttribute('aria-label', `How ${name} carries`);
      carrierStats(carrier).forEach(([label, value]) => {
        const li = nodeOf('li', '');
        const bar = nodeOf('i', '');
        bar.style.setProperty('--stat', String(Math.round(value * 100) / 100));
        li.append(nodeOf('span', '', label), bar);
        li.title = `${label}: ${Math.round(value * 100)} of 100`;
        stats.append(li);
      });
      const give = nodeOf('button', 'pie-setup-give', chosen === carrier.id ? 'Starts under the hat' : 'Give them the hat');
      give.type = 'button';
      give.dataset.key = 'carrier';
      give.dataset.value = carrier.id;
      give.setAttribute('aria-pressed', chosen === carrier.id ? 'true' : 'false');
      give.addEventListener('click', () => onGive(carrier.id));
      const foot = nodeOf('span', 'pie-setup-carrier-foot');
      const first = characterOf(carrier.id)?.first;
      foot.append(nodeOf('span', 'pie-setup-carrier-seen', carried ? `carried ${carried} time${carried === 1 ? '' : 's'}` : met ? 'met, not yet carried' : `not met yet${first ? ` · first in Chapter ${first}` : ''}`), give);
      card.append(
        face,
        nodeOf('b', '', met ? name : 'Someone the hat has not found yet'),
        nodeOf('p', 'pie-setup-carrier-says', met ? (MODELS[carrier.id]?.temperament || GUESTS[carrier.id]?.line || carrier.says || '') : 'Give them the hat, or let it find them, and they are drawn in.'),
        // Unmet, only the knack's name: what it does is theirs to show.
        nodeOf('p', 'pie-setup-carrier-knack', met ? `${carrier.knack.name}: ${carrier.knack.says}` : `Knack: ${carrier.knack.name.toLowerCase()}.`),
        stats,
        foot
      );
      const canon = met ? canonOfCarrier(carrier.id) : null;
      if (canon) card.append(canon);
      const theirs = met ? characterOf(carrier.id)?.href : undefined;
      if (theirs) {
        const page = nodeOf('a', 'pie-setup-carrier-page', 'Who they are ›');
        page.href = theirs;
        card.append(page);
      }
      list.append(card);
    });
    return list;
  };

  /* Everyone else the lanes hold, met or not yet: a face, a name once met, and where the book first has them. */
  const othersBody = () => {
    const carrierIds = new Set(CARRIERS.map((c) => c.id));
    const list = nodeOf('ul', 'pie-setup-others');
    Object.entries(CHARACTERS).filter(([id]) => !carrierIds.has(id)).forEach(([id, c]) => {
      const met = hasMet(id) || (c.card != null && (record.cards || []).includes(c.card));
      const li = nodeOf('li', met ? '' : 'is-unmet');
      const face = nodeOf('span', '');
      face.innerHTML = portraitSVG(id, { size: 48, met });
      const where = c.first ? `Chapter ${c.first}` : 'the lanes';
      if (met && c.href) {
        const a = nodeOf('a', '', c.name);
        a.href = c.href;
        const b = nodeOf('b', '');
        b.append(a);
        li.append(face, b, nodeOf('small', '', `first in ${where}`));
      } else li.append(face, nodeOf('b', '', met ? c.name : 'Not met yet'), nodeOf('small', '', `first in ${where}`));
      list.append(li);
    });
    const body = nodeOf('div', 'pie-setup-others-body');
    body.append(list, recipeBody());
    return body;
  };

  const recipeBody = () => {
    const ledger = recipeLedger();
    const discoveries = readRecipeDiscoveries();
    const currentChapter = getRecipeChapter();
    const kept = Object.keys(discoveries).length;
    const recipes = Object.values(RECIPES).sort((a, b) => (a.chapter || 1) - (b.chapter || 1) || a.name.localeCompare(b.name));
    const book = nodeOf('details', 'pie-setup-exchange');
    book.open = ledger.open;
    const summary = nodeOf('summary', '', `Chapter recipes · ${kept} found${ledger.open ? '' : ` · ${Math.min(ledger.have, ledger.need)}/${ledger.need} to open the ledger`}`);
    const note = nodeOf('p', 'pie-setup-note', ledger.open
      ? 'The ledger keeps the first chapter and date each recipe was baked. With chapter tuning on, a recipe opens in its first chapter; its chapter gift happens only there.'
      : 'Find three different recipes to open the full ledger. With chapter tuning on, recipes open in their first chapter; recipes available here show their formula.');
    const recipeList = nodeOf('ul', 'pie-setup-recipes');
    // Made in order (Setup › The company › Recipes), a recipe's formula is its order.
    const formulaOf = (/** @type {{ id: string, formula: string }} */ recipe) => (setting('recipes') === 'order' && SEQUENCES[recipe.id] ? `in order: ${orderWords(recipe.id)}` : recipe.formula);
    recipes.forEach((recipe) => {
      const discovery = discoveries[recipe.id];
      const firstChapter = recipe.chapter || null;
      const available = !firstChapter || firstChapter <= currentChapter;
      const item = nodeOf('li', discovery ? '' : 'is-unmet');
      const title = nodeOf('b', '', recipe.name);
      const chapter = nodeOf('span', 'pie-setup-recipe-chapter');
      if (firstChapter) {
        const chapterLink = nodeOf('a', '', `Chapter ${firstChapter}`);
        chapterLink.href = `/book/chapter/${String(firstChapter).padStart(2, '0')}/`;
        chapter.append(chapterLink);
      } else chapter.textContent = 'Any chapter';
      const details = nodeOf('small', '', discovery
        ? `Found in Chapter ${discovery.chapter || firstChapter || 'the lanes'} · ${discovery.at || 'date not kept'} · ${formulaOf(recipe)}. ${recipe.summary}`
        : ledger.open || available
          ? `${available ? 'Available now' : `First available in Chapter ${firstChapter}`} · ${formulaOf(recipe)}. ${recipe.summary}`
          : `First available in Chapter ${firstChapter}.`);
      item.append(title, chapter, details);
      if ((discovery || ledger.open) && recipe.chapterEffect) details.append(` Chapter gift: ${recipe.chapterEffect.says}`);
      recipeList.append(item);
    });
    book.append(summary, note, recipeList);
    const section = nodeOf('section', 'pie-setup-recipe-ledger');
    section.append(nodeOf('h3', '', 'Recipes on the road'), book);
    return section;
  };

  /* ─── Tropes: the track, as far as this reader has come along it ─── */
  /** @param {(id: string, name: string) => void} onFollow */
  const tropesBody = (onFollow) => {
    const tropes = getTropes();
    if (!tropes.length) return [nodeOf('p', 'pie-setup-note', 'The tropes have not loaded yet. Close Setup and open it again in a moment.')];
    const staged = tropeRevealOn();
    const followed = String(record.view?.tropeFollow || '');
    const list = nodeOf('ul', 'pie-setup-tropes');
    const ahead = nodeOf('ul', 'pie-setup-tropes');
    let crossedCount = 0;
    tropes.forEach((trope) => {
      const reach = tropeStage(trope);   // { index, stage, lanes, read }
      const crossed = reach.lanes > 0 || reach.read > 0 || reach.index > 0;
      if (crossed) crossedCount += 1;
      // With the reveal trial on a trope says only as much as the reader has reached; otherwise as it always has.
      const named = !staged || reach.index >= 2;
      const li = nodeOf('li', '');
      const fold = nodeOf('details', `pie-setup-trope${crossed ? '' : ' is-unmet'}${followed === trope.id ? ' is-followed' : ''}`);
      fold.dataset.frame = 'panel';
      fold.dataset.trope = trope.id;
      fold.open = followed === trope.id;
      const head = nodeOf('summary', '');
      const name = nodeOf('span', 'pie-setup-trope-name', named ? trope.name : staged && reach.index >= 1 ? `Something about ${trope.prop || 'the road'}` : 'A trope not yet crossed');
      const lanesKinds = (trope.faces?.lanes?.kinds || []).filter((kind) => SPRITE_KINDS.has(kind));
      name.append(nodeOf('small', '', followed === trope.id ? 'Followed: its things come up the lanes more often'
        : crossed ? `${reach.lanes ? `crossed ${reach.lanes} time${reach.lanes === 1 ? '' : 's'} in the lanes` : 'not yet crossed in the lanes'}${reach.read ? ` · read ${reach.read}` : ''}`
          : `first crossed in Chapter ${(trope.faces?.story?.chambers || [1])[0]}`));
      const dots = nodeOf('span', 'pie-setup-trope-reach');
      dots.setAttribute('role', 'img');
      dots.setAttribute('aria-label', `Reached: ${reach.stage}`);
      dots.title = `Reached: ${reach.stage}`;
      STAGES.forEach((_, i) => dots.append(nodeOf('i', i <= reach.index && crossed ? 'is-reached' : '')));
      dots.append(nodeOf('small', '', crossed ? reach.stage : 'Unmet'));
      head.append(nodeOf('span', 'pie-setup-trope-sigil', trope.sigil || '·'), name, dots);
      const body = nodeOf('div', 'pie-setup-trope-body');
      if (named) body.append(nodeOf('p', '', trope.statement));
      const cut = named && tropeCut(trope.id);
      if (cut) body.append(cut);
      const lanes = nodeOf('p', '');
      lanes.append(nodeOf('b', '', 'In the lanes '), named ? trope.faces?.lanes?.says || '' : 'Carry the pie past it, or read to it, and it says more.');
      body.append(lanes);
      if (lanesKinds.length) {
        const kinds = nodeOf('div', 'pie-setup-trope-kinds');
        lanesKinds.slice(0, 6).forEach((kind) => {
          const c = document.createElement('canvas');
          c.setAttribute('aria-hidden', 'true');
          kinds.append(c);
          try { drawSprite(c, kind, 44); } catch { c.remove(); }
        });
        body.append(kinds);
      }
      const foot = nodeOf('div', 'pie-setup-trope-foot');
      foot.dataset.frame = 'nook';
      const canFollow = (trope.faces?.lanes?.kinds || []).some((kind) => !kind.startsWith('carrier-'));
      if (canFollow) {
        const follow = nodeOf('button', 'pie-setup-follow', followed === trope.id ? 'Following' : 'Follow it');
        follow.type = 'button';
        follow.dataset.follow = trope.id;
        follow.setAttribute('aria-pressed', followed === trope.id ? 'true' : 'false');
        follow.addEventListener('click', () => onFollow(followed === trope.id ? '' : trope.id, trope.name));
        foot.append(follow);
      } else foot.append(nodeOf('span', 'pie-setup-carrier-seen', trope.faces?.lanes?.moments?.length ? 'Met at a moment of the carry, not on the road' : 'Crossed by who is under the hat'));
      (trope.faces?.story?.chambers || []).slice(0, 5).forEach((n) => {
        const a = nodeOf('a', '', `Ch. ${n}`);
        a.href = `/book/chapter/${String(n).padStart(2, '0')}/`;
        foot.append(a);
      });
      body.append(foot);
      fold.append(head, body);
      li.append(fold);
      if (followed === trope.id) list.prepend(li);
      else if (crossed) list.append(li);
      else ahead.append(li);
    });
    /** @type {HTMLElement[]} */
    const parts = [
      nodeOf('p', 'pie-setup-note', `${crossedCount} of ${tropes.length} crossed. The story and the lanes are two strands of one track: a trope is crossed by reading to it or by carrying the pie past its things. Follow one, and its things come up the lanes a little more often.${staged ? ' With “Tropes deepen as you go” on, each says only as much as you have reached.' : ''}`),
    ];
    if (list.children.length) parts.push(list);
    else parts.push(nodeOf('p', 'pie-setup-note', 'Your crossings will gather here as you read and play.'));
    if (ahead.children.length) {
      const future = nodeOf('details', 'pie-setup-exchange');
      future.append(nodeOf('summary', '', `Explore ${ahead.children.length} not yet crossed`), ahead);
      parts.push(future);
    }
    return parts;
  };

  /* ─── Trials: the reader's own switches, the ones the lanes read ─── */
  const trialsBody = () => {
    const box = nodeOf('div', 'pie-setup-trials');
    box.append(nodeOf('p', 'pie-setup-note', 'Reading the switches…'));
    loadSwitches().then((mod) => {
      const state = mod.readSwitches();
      const entries = LANE_TRIALS.flatMap((id) => {
        const entry = mod.SWITCHES.find((item) => item.id === id);
        return entry ? [entry] : [];
      });
      // Trials belong to readers who have earned the workshop (reading-switches.mjs): the same door stands here.
      const open = entries.filter((entry) => entry.layer !== 'trial' || state.engaged);
      const waiting = entries.length - open.length;
      const rows = open.map((entry) => {
        const on = state.values[entry.id] === 'on';
        const row = nodeOf('div', `pie-setup-trial${on ? ' is-on' : ''}`);
        const flip = nodeOf('button', 'pie-setup-switch', on ? 'On' : 'Off');
        flip.type = 'button';
        flip.dataset.switch = entry.id;
        flip.setAttribute('role', 'switch');
        flip.setAttribute('aria-checked', on ? 'true' : 'false');
        flip.setAttribute('aria-pressed', on ? 'true' : 'false');
        flip.setAttribute('aria-label', entry.label);
        flip.addEventListener('click', () => {
          mod.setSwitch(entry.id, !on);
          refreshSwitches();
          say(`${entry.label}: ${!on ? entry.effect?.on || 'on' : entry.effect?.off || 'off'}`);
          repaint();
        });
        row.append(nodeOf('b', '', entry.label), flip);
        if (entry.hint) row.append(nodeOf('p', '', entry.hint));
        row.append(nodeOf('p', 'pie-setup-trial-now', on ? entry.effect?.on || '' : entry.effect?.off || ''));
        return row;
      });
      box.replaceChildren(
        nodeOf('p', 'pie-setup-note', 'Things still being tried in the lanes. Each is off until you turn it on, each says what it changes, and turning one off puts the lanes back as they were. They may change or leave. Most take hold at the next carry.'),
        ...rows,
        ...(waiting ? [nodeOf('p', 'pie-setup-note', `${waiting} more open once you have read three chapters of the book, or with a ?try= link from someone who has.`)] : [])
      );
    }).catch(() => {
      box.replaceChildren(nodeOf('p', 'pie-setup-note', 'The switches could not be read here. They are also in the chapter pages’ own drawer.'));
    });
    return [box];
  };

  /* ─── Where the book keeps what a dial turns ───
   * Some choices in Setup turn a thing the book has a name for: who wears the hat, the title that floats, the clowns.
   * Beside such a choice, the trope it belongs to and the chapters that hold it, read from tropes.json: nothing is
   * said here that the book does not already say. A trope this reader has not crossed is not named; only where it
   * can first be crossed. */
  /** @type {Readonly<Record<string, string>>} */
  const CANON_OF_ROW = Object.freeze({ hat: 'floating-title', clowns: 'wap' });
  /** @param {TropeCard} trope */
  const canonLine = (trope) => {
    const reach = tropeStage(trope);
    const chambers = trope.faces?.story?.chambers || [];
    if (!chambers.length) return null;
    const crossed = reach.lanes > 0 || reach.read > 0;
    const named = crossed && (!tropeRevealOn() || reach.index >= 2);
    const line = nodeOf('p', 'pie-setup-canon');
    line.dataset.canon = trope.id;
    line.append(nodeOf('b', '', 'In the book '), named ? `${trope.name}: ` : 'something you have not crossed yet, first in ');
    (named ? chambers.slice(0, 4) : chambers.slice(0, 1)).forEach((n, i) => {
      const a = nodeOf('a', '', `Chapter ${n}`);
      a.href = `/book/chapter/${String(n).padStart(2, '0')}/`;
      line.append(i ? ', ' : '', a);
    });
    return line;
  };
  /** @param {string} key */
  const canonFor = (key) => {
    const trope = getTropes().find((entry) => entry.id === CANON_OF_ROW[key]);
    return trope ? canonLine(trope) : null;
  };
  /** @param {string} id */
  const canonOfCarrier = (id) => {
    const trope = getTropes().find((entry) => (entry.faces?.lanes?.kinds || []).join() === `carrier-${id}`);
    return trope ? canonLine(trope) : null;
  };

  /* ─── Practice: six crafts, each taught by someone in the book, and the dares the chapters ask ─── */
  /** @param {(id: string) => void} onDrill */
  const practiceBody = (onDrill) => {
    /** @type {Record<string, number>} */
    const counts = /** @type {any} */ (record).crafts || {};
    /** @type {Record<string, string>} */
    const kept = /** @type {any} */ (record).dares || {};
    const grows = setting('practice') === 'grows';
    const drill = String(setting('drill'));
    const lent = perksOf(counts, { grows });
    const list = nodeOf('div', 'pie-setup-crafts');
    CRAFTS.forEach((craft) => {
      const st = standingOf(counts[craft.id] || 0);
      const card = nodeOf('div', `pie-setup-craft${drill === craft.id ? ' is-drilled' : ''}`);
      card.dataset.craft = craft.id;
      const face = nodeOf('span', 'pie-setup-craft-face');
      face.innerHTML = portraitSVG(craft.teacher, { size: 44, met: true, mood: st.rung >= 2 ? 'glad' : 'calm' });
      const head = nodeOf('span', 'pie-setup-craft-head');
      head.append(nodeOf('b', '', craft.name), nodeOf('small', '', `${st.name} · ${st.count}${st.next != null ? ` of ${st.next}` : ''}`));
      const bar = nodeOf('i', 'pie-setup-craft-bar');
      bar.style.setProperty('--share', String(Math.round(st.share * 100) / 100));
      bar.setAttribute('role', 'img');
      bar.setAttribute('aria-label', `${craft.name}: ${st.name}${st.next != null ? `, ${st.count} of ${st.next} to the next rung` : ''}`);
      const rungs = nodeOf('span', 'pie-setup-craft-rungs');
      RUNGS.slice(1).forEach((need, i) => rungs.append(nodeOf('i', st.count >= need ? 'is-reached' : '')));
      const perks = nodeOf('ul', 'pie-setup-craft-perks');
      craft.perks.forEach((p, i) => {
        const earned = st.rung >= i + 2;
        const li = nodeOf('li', earned ? (grows ? 'is-lent' : 'is-earned') : '', p);
        li.title = earned ? (grows ? 'Lent to every carry' : 'Earned; lent when Practice is set to grow') : `At the ${['', '', 'third', 'fourth'][i + 2]} rung`;
        perks.append(li);
      });
      const go = nodeOf('button', 'pie-setup-give', drill === craft.id ? 'Drilling' : 'Drill this');
      go.type = 'button';
      go.dataset.key = 'drill';
      go.dataset.value = craft.id;
      go.setAttribute('aria-pressed', drill === craft.id ? 'true' : 'false');
      go.addEventListener('click', () => onDrill(drill === craft.id ? 'none' : craft.id));
      card.append(face, head, bar, rungs, nodeOf('p', 'pie-setup-craft-why', craft.why), nodeOf('p', 'pie-setup-craft-how', craft.practise), perks, go);
      list.append(card);
    });
    // The dares, one a chapter, from its own place: the kept ones marked, the one in hand said.
    const strip = nodeOf('ol', 'pie-setup-dares');
    let keptCount = 0;
    const here = currentChapter();
    for (let n = 1; n <= totalChapters; n += 1) {
      const dare = dareFor(n, sceneOf(n));
      const done = kept[n] === dare.id;
      if (done) keptCount += 1;
      const li = nodeOf('li', `${done ? 'is-kept' : ''}${n === here ? ' is-here' : ''}`.trim(), String(n));
      li.title = `${chapterWords(n)}: ${dare.says}${done ? ' Kept.' : ''}`;
      strip.append(li);
    }
    const now = dareFor(here, sceneOf(here));
    const said = nodeOf('p', 'pie-setup-note', `${keptCount} of ${totalChapters} dares kept. ${chapterWords(here)} asks: ${now.says}${setting('dares') === 'on' ? '' : ' Turn Dares on below to be asked as each chapter begins.'}`);
    const lentNote = nodeOf('p', 'pie-setup-note', grows
      ? `Practice grows: ${Object.values(lent).filter((v, i) => v !== Object.values(perksOf({}))[i]).length ? 'the rungs reached lend the carry a little of their teacher’s knack.' : 'nothing is lent yet; the third rung of any craft is the first that lends.'}`
      : 'Practice is counted. Set it to grow below, and the third and fourth rungs lend the carry a little of each teacher’s knack.');
    const carried = /** @type {{ carrier?: { id?: string } } | null} */ (getRun());
    const carrierId = getState() !== 'title' ? carried?.carrier?.id : String(setting('carrier'));
    const carrier = carriersNow().find((c) => c.id === carrierId);
    const known = carrier && (getState() !== 'title' || hasMet(carrier.id) || (record.carriers?.[carrier.id] || 0) > 0 || (record.cards || []).includes(`carrier-${carrier.id}`));
    const perspective = known && carrier
      ? `${characterOf(carrier.id)?.name || carrier.name} carries this way: ${MODELS[carrier.id]?.temperament || carrier.says || carrier.knack.says}`
      : 'The carrier brings a way of seeing the road as well as a knack. Give someone the hat, or let it choose.';
    return [
      nodeOf('p', 'pie-setup-subhead', 'Crafts'),
      nodeOf('p', 'pie-setup-note', `A drill gives one craft more room on the road. The passage, its creatures and the other crafts still have their own stories. ${perspective}`),
      lentNote,
      list,
      nodeOf('p', 'pie-setup-subhead', 'Dares'),
      said,
      strip
    ];
  };

  /** Apply the reading and board choices to the voyage: attributes the stylesheet reads, and two sizes. */
  const applyLook = () => {
    if (!cabinetVoyage) return;
    const data = cabinetVoyage.dataset;
    const ink = setting('boardInk');
    if (typeof ink === 'string' && ink !== 'cover') data.boardInk = ink; else delete data.boardInk;
    [['flowFace', 'book'], ['flowMeasure', 'book'], ['flowInk', 'soft'], ['flowMark', 'band']].forEach(([key, plain]) => {
      const value = String(setting(key));
      if (value === plain) delete data[key]; else data[key] = value;
    });
    cabinetVoyage.style.setProperty('--flow-lead', String(setting('flowLead')));
    cabinetVoyage.style.setProperty('--caption-scale', String(setting('captionSize')));
  };

  return { specimen, inkCards, groundCards, hourLine, castBody, othersBody, recipeBody, tropesBody, trialsBody, applyLook, canonFor, practiceBody };
}
