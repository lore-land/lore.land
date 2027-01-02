#!/usr/bin/env node
// @ts-check
/**
 * browser-smoke.mjs — the behaviours checks cannot see, driven in a real browser (npm run smoke).
 *
 * Needs Chrome, so it is not a CI step. Each scenario is something that once passed every check while being wrong:
 * a game whose clock had stopped, a passage changed with no mark, a deed that never reached its margin, a parser path
 * that fell back without saying so.
 */
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { withHarness } from '../../../tools/browser-harness/index.mjs';
import { SEASONS, keptLine } from '../home/pie-seasons.mjs';
import { SHELF_LABEL, mirrored } from '../modules/kept-lines.mjs';
import { readFileSync } from 'node:fs';
import { forksOfChapter } from '../modules/forks.mjs';
import { TOTAL_CHAPTERS } from '../modules/book-extent.mjs';
import { boardLine } from '../home/pie-frame.mjs';
import { PRESETS } from '../home/pie/sim/challenge.mjs';

/** @typedef {import('../../../tools/browser-harness/index.mjs').Page} Page */

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../../..');
/* Reaches the game's closure as the file is served. The repository carries no test hook. */
const HOOK_AT = '  const update = (rawDt) => {';
const HOOK = 'window.__pieTest = { tick: (dt) => update(dt), flySlice, get run() { return run; }, get state() { return state; }, get board() { return board; }, actOutChain: (f) => actOutChain(f), scheme: () => scheme(), enterChapter: (...a) => enterChapter(...a), closeLeg: () => closeLeg(), knock: (t) => knock(t), setClock: (iso) => { seasonClock = () => new Date(iso); }, paste: (t) => pasteSpell(t), carrier: (id) => { run.carrier = carrierById(id); }, jump: () => jump(), laneX: (l) => laneX(l), ring: (...a) => spawnRing(...a), get levels() { return levelData; }, get tempo() { return conductor.tempo; }, allowed: (k) => allowed(k), makeThing: (kind, lane) => makeThing(kind, lane), spawnRow: () => spawnRow(), tension: () => legTension(), progress: () => progress(), bakeRecipe: (...a) => bakeRecipe(...a), spill: (c) => spill(c), setting: (k) => setting(k) };\n';
const SWITCHES = { cohort: 'returning', choices: { 'way-through': 'on', reasons: 'on' }, tried: [], resolved: { 'way-through': 'on', reasons: 'on' } };
/* A new player's story cards stop the clock. */
const PLAYER = { best: 1, runs: 3, view: { story: false, zen: true, focusOnPlay: false }, sound: false, met: [], cards: [] };

/* Where the book forks (forks.mjs): the forks trial alone (the way off, so taking a side must turn it on), and the lines
 * Twelve should draw, written here from way.json by the same module. The shelves trial, for his scheme. */
const FORKS_ON = { cohort: 'returning', choices: { forks: 'on' }, tried: [], resolved: { forks: 'on' } };
const SHELVES_ON = { cohort: 'returning', choices: { shelves: 'on' }, tried: [], resolved: { shelves: 'on' } };
const FORKS_12 = forksOfChapter(12, JSON.parse(readFileSync(resolve(dirname(fileURLToPath(import.meta.url)), '../../content/world/way.json'), 'utf8')), TOTAL_CHAPTERS);

/* A season (pie-seasons.mjs): its switch on, a day inside it, a day after it, and the line it leaves. */
const SEASON = SEASONS[0];
const SEASON_ON = { cohort: 'returning', choices: { seasons: 'on' }, tried: [], resolved: { seasons: 'on' } };
const SEASON_OFF = { cohort: 'returning', choices: { seasons: 'off' }, tried: [], resolved: { seasons: 'off' } };
const SEASON_DAY = SEASON.weekday === undefined ? `${(SEASON.opens || '').slice(0, 8)}${String(Number((SEASON.opens || '').slice(8)) + 1).padStart(2, '0')}` : '2026-12-03';
const SEASON_LINE = keptLine(SEASON, { day: SEASON_DAY, chapter: 1, carrier: 'porter' });
const AFTER_SEASON = SEASON.weekday === undefined ? '2026-12-05T12:00:00' : '2026-12-04T12:00:00';
/** Open the lanes on a day, and start a carry. @param {Page} page @param {string} at */
async function carryOn(page, at) {
  await page.setViewport(1200, 900);
  await page.goto('/pie/?chapter=1');
  await page.waitFor(`window.__pieTest && document.querySelector('[data-pie-card-action]')`);
  await page.ev(`__pieTest.setClock(${JSON.stringify(at)})`);
  await page.ev(`document.querySelector('[data-pie-card-action]').click()`);
  await page.waitFor(`window.__pieTest.state === 'running' && window.__pieTest.run`);
}
/** The page's own clock, started at a moment and running on from it. @param {number} at */
const CLOCK_AT = (at) => `(() => { const Real = window.__RealDate || Date; window.__RealDate = Real; const off = ${at} - Real.now(); window.Date = class extends Real { constructor(...a) { if (a.length) super(...a); else super(Real.now() + off); } static now() { return Real.now() + off; } }; })()`;
/** Clear the road near the pie and set a season's place straight ahead of it. */
const PLACE_AHEAD = `(() => { const r = window.__pieTest.run; r.things = r.things.filter((t) => t.y < 0); r.things.push({ kind: 'place', x: r.x, home: r.x, lane: r.lane, y: r.y - 70, w: 34, h: 20, fatal: false, born: r.t, faint: r.season?.mode !== 'open' }); })()`;

/** The road as it is for somebody carrying for the first time (record.mjs NEWCOMER), given to a player who has carried before, so no card stops the clock. */
const NEW_ROAD = { hat: 'ask', laid: 'arranged', caught: 'ways', tilts: 'berry', pass: 'walked', clothes: 'lent', answers: 'full' };
/** Start a carry on that road. @param {Page} page @param {{ chapter?: number, view?: Record<string, unknown>, more?: Record<string, unknown> }} [how] */
async function newRoad(page, { chapter = 3, view = {}, more = {} } = {}) {
  await seed(page, { 'lore.pie.v1': { ...PLAYER, view: { ...PLAYER.view, cardPace: 'quiet', explains: 'quiet', recipes: 'order', ...NEW_ROAD, ...view }, ...more } });
  await page.goto(`/pie/?chapter=${chapter}`);
  await page.waitFor(`window.__pieTest && document.querySelector('[data-pie-card-action]')`);
  await page.ev(`document.querySelector('[data-pie-card-action]').click()`);
  await page.waitFor(`__pieTest.state === 'running' && __pieTest.run?.leg`);
}

/**
 * Start from a known browser state.
 * @param {Page} page
 * @param {Record<string, unknown>} store
 */
async function seed(page, store) {
  await page.goto('/charm/');
  await page.ev(`(() => { localStorage.clear(); sessionStorage.clear(); for (const [k, v] of Object.entries(${JSON.stringify(store)})) localStorage.setItem(k, JSON.stringify(v)); })()`);
}

/* ⚙ Setup is a small book: chapters across the top, the open chapter's sections under them. A section's tab is in
 * the page once its chapter is open, so reaching one opens its chapter first. */
/** @param {string} id */
const OPEN_TAB = (id) => `(() => { const s = document.querySelector('[data-pie-setup]'); for (const c of s.querySelectorAll('[data-chapter]')) { if (s.querySelector('[data-tab=${id}]')) break; c.click(); } const t = s.querySelector('[data-tab=${id}]'); t?.click(); return Boolean(t); })()`;
/** Open Setup at a section. @param {Page} page @param {string} id */
async function setupAt(page, id) {
  await page.waitFor(`document.querySelector('[data-pie-setup-toggle]')`);
  await page.ev(`(() => { const o = document.querySelector('[data-pie-setup]'); if (o.hidden) document.querySelector('[data-pie-setup-toggle]').click(); })()`);
  await page.waitFor(`document.querySelector('[data-pie-setup] [data-chapter]')`);
  if (!(await page.ev(OPEN_TAB(id)))) throw new Error(`Setup has no section ${id}`);
  await page.waitFor(`document.querySelector('[data-pie-setup] [data-tab=${id}][aria-selected=true]')`);
}

/** @type {[string, (page: Page) => Promise<void>][]} */
const SCENARIOS = [
  ['crossroads keep the reader rail, the depth preference and the ordinary page turn', async (page) => {
    await page.setViewport(390, 844, { mobile: true });
    await page.goto('/book/chapter/05/#workings');
    await page.waitFor("document.querySelector('body > aside .ebook-nav-panel') && document.querySelector('#workings[open] select') && document.querySelector('#workings').getBoundingClientRect().top < 300");
    const chosen = await page.ev(`(() => {
      const choice = document.querySelector('.fork-choice');
      choice.querySelector('summary').click();
      const select = document.querySelector('#workings select');
      select.value = 'table';
      select.dispatchEvent(new Event('change'));
      return [choice.open, choice.querySelector('a').pathname, document.querySelector('.chapter-turn-link').pathname,
        document.querySelector('#workings details').open, !!document.querySelector('#another-turn .ebook-nav-panel')];
    })()`);
    if (!chosen[0] || chosen[1] !== '/book/chapter/10/' || chosen[2] !== '/book/chapter/06/' || !chosen[3] || chosen[4]) throw new Error(JSON.stringify(chosen));
    await page.goto('/?plan=gnobogbg#night-watch');
    await page.waitFor("document.querySelector('#workings[open] details[open]') && document.querySelector('[data-schedule][open]')");
    await page.ev("document.querySelectorAll('.watch-orders button')[1].click()");
    await page.waitFor("document.querySelector('[data-pipe-path]').textContent.includes('saucer only')");
    await page.ev("document.querySelectorAll('.watch-orders button')[0].click();document.querySelector('[data-worker=r]').click();document.querySelectorAll('.watch-orders button')[1].click()");
    await page.waitFor("document.querySelector('[data-pipe-path]').textContent.includes('return pipe')");
    await page.ev("const depth = document.querySelector('#workings select');depth.value='story';depth.dispatchEvent(new Event('change'))");
    await page.goto('/book/chapter/10/');
    await page.waitFor("document.querySelector('#workings:not([open]) select') && !document.querySelector('.fork-choice[open]')");
  }],
  ['Setup shortcuts, taste families and the road percussion mix survive a repaint', async (page) => {
    await page.setViewport(360, 740, { mobile: true });
    await seed(page, { 'lore.pie.v1': PLAYER });
    await page.goto('/pie/');
    await setupAt(page, 'layouts');
    await page.ev("document.querySelector('[data-shortcut=kitchen]').click()");
    await page.waitFor("document.querySelector('[data-row=tastes]') && document.querySelector('[data-row=recipes]') && document.querySelector('.pie-setup-recipe-ledger')");
    await page.ev("document.querySelector('[data-chapter=room]').click();document.querySelector('[data-mix-sound]').click()");
    await page.waitFor("document.querySelector('[data-mix-sound][aria-pressed=true]')");
    await page.ev(`(() => {
      document.querySelector('[data-group="Sound presets"] summary').click();
      document.querySelector('[data-cluster=company]').click();
      document.querySelector('[data-group="Kinetic voices"] summary').click();
      document.querySelector('[data-key=kineticFoley][data-value="0.75"]').click();
    })()`);
    await page.waitFor(`document.querySelector('details[open] [data-key=kineticFoley][aria-pressed=true][data-value="0.75"]')`);
    await page.ev("document.querySelector('[data-tab=listen]').click();document.querySelectorAll('.pie-setup-highlights button')[1].click()");
    await page.waitFor("document.querySelector('.pie-setup-panel [role=status]').textContent.includes('frame drum')");
    await page.ev("document.querySelector('[data-chapter=telling]').click();document.querySelector('[data-tab=workshop]').click()");
    await page.waitFor("document.querySelector('.pie-setup-panel a[href*=workings]')");
  }],
  ['solstice: copy a bill, change its form, then revisit a finished watch', async (page) => {
    await page.setViewport(390, 844, { mobile: true });
    await page.goto('/');
    await page.waitFor("document.querySelector('.winter-forms [aria-current]')");
    const href = await page.ev(`(() => {
      document.querySelector('[data-open=notice]').click();
      const buttons = document.querySelectorAll('.winter-line button');
      buttons[0].click(); buttons[2].click();
      document.querySelector('[data-open=rumor]').click();
      return location.pathname + location.search + location.hash;
    })()`);
    await page.goto('/charm/');
    await page.goto(href);
    await page.waitFor("document.querySelector('#rumor:not([hidden]) [data-hearsay]')?.textContent.includes('The clerk owes the dragon one wish.')");
    const result = await page.ev(`(() => {
      document.querySelector('[data-open=notice]').click();
      document.querySelector('[data-undo]').click();
      const input = document.querySelector('.drip-loop input');
      input.value = 'My private caption'; input.dispatchEvent(new Event('input'));
      document.querySelector('[data-order]').click();
      document.querySelector('[data-start]').click();
      const link = document.querySelector('[data-watch] input').value;
      return [document.querySelector('[data-count]').textContent, link, location.href, document.body.scrollWidth <= innerWidth];
    })()`);
    if (result[0] !== 'Copy 2' || !result[1].includes('watch=') || result[2].includes('private') || !result[3]) throw new Error(JSON.stringify(result));
    await page.goto('/?watch=glommbgo.1700000000000#night-watch');
    await page.waitFor("document.querySelectorAll('[data-watch] li').length === 8");
    if (!await page.ev("document.querySelector('[data-watch] [role=status]').textContent.includes('Dawn')")) throw new Error('Missed dawn');
  }],
  ['solstice: a mantel, a shell and a shift each leave a different next move', async (page) => {
    await page.setViewport(390, 844, { mobile: true });
    await page.goto('/#hearth');
    await page.waitFor("!document.querySelector('#hearth .hearth-choices').hidden");
    const seat = await page.ev(`(() => {
      const before = document.querySelector('#hearth').dataset.boon || '';
      document.querySelector('[data-offer=crumb]').click();
      const hearth = document.querySelector('#hearth');
      return [before, hearth.dataset.boon, document.querySelector('[data-laid]').textContent, document.querySelector('[data-gift] [data-furrow]').href, location.search];
    })()`);
    if (seat[0] || seat[1] !== 'crumb' || !seat[2].includes('crumb') || !seat[3].includes('genre=boon:2,bone:1') || !seat[4].includes('boon=crumb')) throw new Error(JSON.stringify(seat));
    await page.ev(`document.querySelector('[data-shift]').click()`);
    await page.waitFor("location.hash === '#night-watch' && location.search.includes('plan=mmogozgo')");
    if (!await page.ev("document.querySelector('[data-clause]').textContent.toLowerCase().startsWith('connect')")) throw new Error('The shift did not read as a sentence');
    await page.goto('/#nursery');
    await page.waitFor("document.querySelector('#nursery .nest-care:not([hidden])')");
    const sitting = await page.ev(`(() => {
      const open = document.querySelector('#nursery .nest-plates').hasAttribute('data-shell');
      document.querySelectorAll('#nursery .nest-plates button')[2].click();
      document.querySelectorAll('#nursery .nest-voices button')[0].click();
      const name = document.querySelector('#nursery input');
      name.value = 'Private mark';
      name.dispatchEvent(new Event('input'));
      return [open, document.querySelector('#nursery .nest-plates').dataset.shell, document.querySelector('#nursery [data-furrow]').textContent, location.href.includes('Private'), location.search, document.querySelector('#nursery .nest-plates img').alt, document.querySelector('#nursery .cistern img').alt];
    })()`);
    if (sitting[0] || sitting[1] !== '2' || !sitting[2].includes('frame') || sitting[3] || !sitting[4].includes('nest=20')) throw new Error(JSON.stringify(sitting));
    if (!sitting[5].includes('berry-red') || !sitting[6].includes('oven')) throw new Error(`the choice of shell changed the wrong picture: ${JSON.stringify(sitting)}`);
  }],
  ['solstice: a chapter reads as a pocket a track might borrow', async (page) => {
    await page.setViewport(390, 844, { mobile: true });
    await page.goto('/#pocket-note');
    await page.waitFor("document.querySelector('#pocket-note [data-note]').value.includes('96 beats')");
    const card = await page.ev(`(() => {
      const root = document.querySelector('#pocket-note');
      root.open = true;
      const chapter = root.querySelector('[data-chapter]');
      const note = root.querySelector('[data-note]');
      chapter.value = '9';
      chapter.dispatchEvent(new Event('change'));
      const moved = note.value.includes('112 beats') && root.querySelector('[data-summary]').textContent.includes('a fifth');
      note.value = note.value + '\\nPrivate line';
      note.dispatchEvent(new Event('input'));
      chapter.value = '1';
      chapter.dispatchEvent(new Event('change'));
      return [moved, note.value.includes('Private line'), root.querySelector('[data-replace]').hidden, location.href.includes('Private')];
    })()`);
    if (!card[0] || !card[1] || card[2] || card[3]) throw new Error(JSON.stringify(card));
  }],
  ['both decks: filtering preserves face-down cards on a narrow shelf', async (page) => {
    await page.setViewport(375, 800, { mobile: true });
    for (const route of ['/almanac/#cards', '/pie/#pie-deck']) {
      await page.goto(route);
      await page.waitFor("document.querySelector('[data-deck-filter]')");
      const sizes = await page.ev(`['turned','hidden','all'].map(value => {
        document.querySelector('[data-deck-filter] button[value='+value+']').click();
        return [...document.querySelectorAll('[data-face]')].filter(el => el.getClientRects().length).length;
      })`);
      if (!sizes[2] || sizes[0] + sizes[1] !== sizes[2]) throw new Error(route + ' ' + sizes);
    }
  }],
  ['host mode opens a shared reading, shows choices and turns off across pages', async (page) => {
    await seed(page, {});
    await page.setViewport(390, 820, { mobile: true });
    await page.goto('/');
    await page.waitFor(`document.querySelector('[data-room-start]:not([hidden])')`);
    await page.ev(`document.querySelector('[data-room-start]').click()`);
    await page.waitFor(`document.querySelectorAll('.room-options button').length === 3`);
    await page.ev(`document.querySelector('.room-options button').click()`);
    await page.ev(`document.querySelector('.room-host footer button:last-child').click()`);
    await page.waitFor(`location.pathname === '/book/chapter/01/' && document.querySelector('.room-host[open] .room-prose')`, { timeoutMs: 8000 });
    const read = await page.ev(`(() => {
      const panel = document.querySelector('.room-host');
      const first = panel.querySelector('.room-prose').textContent;
      panel.querySelector('footer button:nth-child(2)').click();
      const second = panel.querySelector('.room-prose').textContent;
      panel.querySelector('footer button:first-child').click();
      const back = first === panel.querySelector('.room-prose').textContent;
      panel.querySelector('footer button:nth-child(3)').click();
      return first && second && first !== second && back && panel.scrollWidth <= panel.clientWidth + 1;
    })()`);
    if (!read) throw new Error('Read-aloud navigation or layout failed');
    await page.ev(`document.querySelector('.room-host footer button:last-child').click()`);
    await page.goto('/characters/');
    await page.waitFor(`document.querySelector('.room-launch')?.hidden`);
  }],
  ['host mode follows a real connection on Boof’s map', async (page) => {
    await seed(page, {});
    await page.setViewport(1280, 800);
    await page.goto('/');
    await page.waitFor(`document.querySelector('[data-room-start]:not([hidden])')`);
    await page.ev(`(() => {
      document.querySelector('[data-room-start]').click();
      document.querySelector('.room-options button:last-child').click();
      document.querySelector('.room-host footer button:last-child').click();
    })()`);
    await page.waitFor(`location.hash === '#boofs-map' && !!document.querySelector('.boof-map-walk')`);
    const moved = await page.ev(`(() => {
      const here = () => document.querySelector('.boof-map-note-name').textContent;
      const before = here();
      const path = document.querySelector('.boof-map-walk').textContent.slice(2);
      const launch = document.querySelector('.room-launch');
      const bounds = launch.getBoundingClientRect();
      if (bounds.top < 0 || bounds.bottom > innerHeight) return false;
      launch.click();
      const pick = document.querySelector('.room-options button');
      if (pick.querySelector('strong').textContent !== path) return false;
      pick.click();
      document.querySelector('.room-host footer button:last-child').click();
      return here() !== before;
    })()`);
    if (!moved) throw new Error('The selected trail did not change the map.');
  }],
  ['host mode asks a custom question without changing the game and sends one selected gift', async (page) => {
    await seed(page, { 'lore.pie.v1': PLAYER });
    await page.goto('/pie/?host');
    await page.waitFor(`window.__pieTest && document.querySelector('.room-launch:not([hidden])')`);
    await page.ev(`document.querySelector('[data-pie-card-action]').click()`);
    await page.waitFor(`__pieTest.state === 'running'`);
    const result = await page.ev(`(() => {
      const launch = document.querySelector('.room-launch');
      const panel = document.querySelector('.room-host');
      launch.click();
      const paused = __pieTest.state === 'paused';
      panel.querySelector('footer button:nth-child(2)').click();
      const fields = panel.querySelectorAll('input');
      [fields[0].value, fields[1].value, fields[2].value] = ['Who gets <pie>?', 'The clerk', 'Boof'];
      panel.querySelector('form').requestSubmit();
      const safe = !panel.querySelector('pie') && panel.textContent.includes('<pie>') && panel.querySelectorAll('.room-options button').length === 2;
      panel.querySelector('footer button:nth-child(3)').click();
      const count = () => __pieTest.run.things.filter(t => t.kind === 'dolphin' && t.gift).length;
      const before = count();
      panel.querySelector('.room-options button').click();
      const pending = count() === before && __pieTest.state === 'paused';
      panel.querySelector('footer button:last-child').click();
      const resumed = __pieTest.state === 'running' && count() === before + 1;
      document.querySelector('[data-pie-pause]').click();
      launch.click();
      panel.querySelector('header button').click();
      return { paused, safe, pending, resumed, held: __pieTest.state === 'paused' };
    })()`);
    if (!Object.values(result).every(Boolean)) throw new Error(JSON.stringify(result));
  }],
  ['a chosen day persists every dial even when a shared board is visiting', async (page) => {
    await seed(page, { 'lore.pie.v1': PLAYER });
    const rush = /** @type {Record<string, string | number>} */ (PRESETS.rush.view);
    const shared = boardLine((key) => rush[key]);
    await page.goto(`/pie/?board=${encodeURIComponent(shared)}`);
    await setupAt(page, 'challenge');
    await page.ev(`document.querySelector('[data-day=walk]').click()`);
    const saved = await page.ev(`JSON.parse(localStorage.getItem('lore.pie.v1')).view`);
    for (const [key, value] of Object.entries(PRESETS.walk.view)) {
      if (saved[key] !== value) throw new Error(`${key} was not kept: ${JSON.stringify(saved)}`);
    }
    await page.goto('/pie/');
    await setupAt(page, 'challenge');
    if (!(await page.ev(`document.querySelector('[data-day=walk]')?.getAttribute('aria-pressed') === 'true'`))) throw new Error('the chosen day was not restored');
  }],
  ['berries are gathered and a pantry trade buys the chosen pie', async (page) => {
    await seed(page, { 'lore.pie.v1': PLAYER, 'lore.switches.v1': { cohort: 'returning', choices: { 'chapter-tuned': 'on' }, tried: [], resolved: { 'chapter-tuned': 'on' } } });
    await page.goto('/pie/');
    await page.waitFor(`window.__pieTest && document.querySelector('[data-pie-card-action]')`);
    await page.ev(`document.querySelector('[data-pie-card-action]').click()`);
    await page.waitFor(`window.__pieTest.state === 'running'`);
    await page.ev(`(() => { const r = __pieTest.run; const b = __pieTest.makeThing('berry', r.lane); Object.assign(b, { x: r.x, y: r.y }); r.things.push(b); })()`);
    await page.waitFor(`__pieTest.run.boonberriesHeld === 1`);
    const gathered = await page.ev(`({ eaten: __pieTest.run.berriesEaten.boon, held: __pieTest.run.boonberriesHeld })`);
    if (gathered.eaten !== 0) throw new Error(`a gathered berry was eaten: ${JSON.stringify(gathered)}`);
    await page.ev(`(() => { const r = __pieTest.run; const f = __pieTest.makeThing('furrow', r.lane); Object.assign(f, { x: r.x, y: r.y - 18 }); r.things.push(f); })()`);
    await page.waitFor(`__pieTest.run.furrowWarmth === true`);
    await page.ev(`(() => { document.querySelector('[data-pie-pause]').click(); const r = __pieTest.run; r.aura = 1; r.filling = 1; r.lit = 0; const i = Math.min(r.leg.paras.length - 1, Math.floor(__pieTest.progress() * r.leg.paras.length)); r.leg.paras[i].room = '~{test_room}'; document.querySelector('.pie-pantry').open = true; })()`);
    await page.ev(`Array.from(document.querySelectorAll('.pie-pantry button')).find((b) => b.textContent.includes('Eat a boonberry')).click()`);
    const meal = await page.ev(`({ held: __pieTest.run.boonberriesHeld, eaten: __pieTest.run.berriesEaten.boon, lit: __pieTest.run.lit, filling: __pieTest.run.filling })`);
    if (meal.held !== 0 || meal.eaten !== 1 || meal.lit !== 4 || Math.abs(meal.filling - 0.9) > 0.001) throw new Error(`the room meal did not use the gathered berry: ${JSON.stringify(meal)}`);
    await page.ev(`__pieTest.run.filling = 1`);
    await page.ev(`Array.from(document.querySelectorAll('.pie-pantry button')).find((b) => b.textContent.includes('Hearth Boneberry Pie')).click()`);
    const locked = await page.ev(`({ crust: __pieTest.run.aura, filling: __pieTest.run.filling, text: document.querySelector('.pie-pantry-status').textContent })`);
    if (locked.crust !== 1 || locked.filling !== 1 || !locked.text.includes('Chapter 10')) throw new Error(`a future recipe spent ingredients: ${JSON.stringify(locked)}`);
    await page.ev(`__pieTest.run.recipe = { id: 'tempered', charges: 3 }; Array.from(document.querySelectorAll('.pie-pantry button')).find((b) => b.textContent.includes('Furrow-Caramel Tart')).click()`);
    const traded = await page.ev(`({ id: __pieTest.run.recipe?.id, charges: __pieTest.run.recipe?.charges, crust: __pieTest.run.aura, filling: __pieTest.run.filling })`);
    if (traded.id !== 'blistered' || traded.charges !== 3 || Math.abs(traded.crust - 0.85) > 0.001 || Math.abs(traded.filling - 0.85) > 0.001) throw new Error(`the trade did not buy the named recipe: ${JSON.stringify(traded)}`);
    const inventory = await page.ev(`document.querySelector('.pie-pantry-status').textContent`);
    if (!inventory.includes('Furrow-Caramel Tart: 3 slices remain') || !inventory.includes('No charm carried')) throw new Error(`the pantry did not describe what is carried: ${inventory}`);
    const recipes = await page.ev(`JSON.parse(localStorage.getItem('lore.pie.recipes.v1') || '{}')`);
    if (recipes.blistered?.chapter !== 1) throw new Error(`the trade did not record its recipe: ${JSON.stringify(recipes)}`);
    await page.ev(`__pieTest.run.banePinches = 1; Array.from(document.querySelectorAll('.pie-pantry button')).find((b) => b.textContent.includes('baneberry pinch')).click()`);
    const pinch = await page.ev(`({ pinches: __pieTest.run.banePinches, scent: __pieTest.run.baneScent, steadied: __pieTest.run.steadied })`);
    if (pinch.pinches !== 0 || pinch.scent !== 12 || pinch.steadied < 4) throw new Error(`the pinch did not set its tradeoff: ${JSON.stringify(pinch)}`);
    // With nothing saved, the pinch is marked beside its button, and a tap says why and spends nothing.
    await page.waitFor(`Array.from(document.querySelectorAll('.pie-pantry button[aria-disabled="true"]')).some((b) => b.textContent.includes('baneberry pinch'))`);
    await page.ev(`Array.from(document.querySelectorAll('.pie-pantry button')).find((b) => b.textContent.includes('baneberry pinch')).click()`);
    const why = await page.ev(`({ text: document.querySelector('.pie-pantry-status').textContent, scent: __pieTest.run.baneScent, steadied: __pieTest.run.steadied, brief: document.querySelector('.pie-pantry-brief').textContent, stock: document.querySelector('.pie-pantry-stock').textContent })`);
    if (!/squash a baneberry/i.test(why.text) || !why.stock.includes('Filling')) throw new Error(`a choice not yet to be had did not say why: ${JSON.stringify(why)}`);
    await page.ev(`(() => { const r = __pieTest.run; r.aura = 0.2; r.filling = 0.2; __pieTest.enterChapter(2, { closed: 'carried' }); })()`);
    const warmth = await page.ev(`({ crust: __pieTest.run.aura, filling: __pieTest.run.filling })`);
    if (Math.abs(warmth.crust - 0.26) > 0.001 || Math.abs(warmth.filling - 0.26) > 0.001) throw new Error(`furrow warmth did not travel to the next chapter: ${JSON.stringify(warmth)}`);
  }],
  ['steering keeps both axes, takes over from a destination and rewards an early catch', async (page) => {
    await seed(page, { 'lore.pie.v1': PLAYER });
    await page.goto('/pie/');
    await page.waitFor("window.__pieTest && document.querySelector('[data-pie-card-action]')");
    await page.ev("document.querySelector('[data-pie-card-action]').click()");
    await page.waitFor("window.__pieTest.state === 'running'");
    const buffered = await page.ev(`(() => {
      const r = __pieTest.run;
      Object.assign(r, { lane: 2, row: 0, moveT: 1, moveYT: 1, target: { lane: 0, row: 0 } });
      for (const key of ['ArrowRight', 'ArrowUp', 'ArrowLeft', 'ArrowRight', 'ArrowUp']) {
        document.body.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));
      }
      return [r.queuedStep, r.queuedClimb, r.target];
    })()`);
    if (JSON.stringify(buffered) !== '[1,1,null]') throw new Error(JSON.stringify(buffered));
    await page.waitFor('__pieTest.run.moveT === 1 && __pieTest.run.moveYT === 1');
    const result = await page.ev(`(() => {
      const r = __pieTest.run;
      const arrived = r.lane === 4 && r.row === 2;
      Object.assign(r, { wobble: 0.64, tiltDir: -0.65 });
      document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true }));
      return { arrived, lane: r.lane, relief: 0.64 - r.wobble };
    })()`);
    if (!result.arrived || result.lane !== 3 || result.relief < 0.28) throw new Error(JSON.stringify(result));
  }],
  ['a ditch tips the pie where it leans and leaves the carrier where they stood', async (page) => {
    await seed(page, { 'lore.pie.v1': PLAYER });
    await page.goto('/pie/?chapter=2');
    await page.waitFor(`window.__pieTest && document.querySelector('[data-pie-card-action]')`);
    await page.ev(`document.querySelector('[data-pie-card-action]').click()`);
    await page.waitFor(`window.__pieTest.state === 'running'`);
    const got = await page.ev(`(() => { const t = __pieTest; const r = t.run; r.row = 2; r.tiltDir = -0.3; r.wobble = 0; const d = t.makeThing('ditch', r.lane); Object.assign(d, { x: 400, w: 9999, gap: -1, y: r.y }); const before = { row: r.row }; t.knock(d); return { before: before.row, after: r.row, tilt: r.tiltDir }; })()`);
    if (got.after !== got.before) throw new Error(`a ditch moved the carrier from row ${got.before} to ${got.after}`);
    if (!(got.tilt < -0.3)) throw new Error(`a ditch did not tip the pie further the way it leaned: ${got.tilt}`);
    // Ditches rest between them: a field's rows bring one at most every ten.
    const rows = await page.ev(`(() => { const t = __pieTest; const r = t.run; const at = []; for (let i = 0; i < 300; i += 1) { r.breath = 0; const n = r.things.length; t.spawnRow(); if (r.things.slice(n).some((x) => x.kind === 'ditch')) at.push(r.rows); r.things = []; } return at; })()`);
    const at = /** @type {number[]} */ (rows);
    const tight = at.slice(1).map((n, i) => n - at[i]).filter((gap) => gap < 10);
    if (!rows.length || tight.length) throw new Error(`ditches came too close: ${JSON.stringify(rows)}`);
  }],
  ['clowns come with a taste when tastes are on, and the pantry says what kind a slice is', async (page) => {
    await seed(page, { 'lore.pie.v1': { ...PLAYER, view: { ...PLAYER.view, tastes: 'own' } } });
    await page.goto('/pie/?chapter=1');
    await page.waitFor(`window.__pieTest && document.querySelector('[data-pie-card-action]')`);
    await page.ev(`document.querySelector('[data-pie-card-action]').click()`);
    await page.waitFor(`window.__pieTest.state === 'running'`);
    // A clown spawned with tastes on carries one; the pantry names what kind a slice is now.
    const spawned = await page.ev(`(() => { const t = __pieTest; const r = t.run; const seen = new Set(); for (let i = 0; i < 400; i += 1) { r.breath = 0; const n = r.things.length; t.spawnRow(); r.things.slice(n).filter((x) => x.kind === 'clown').forEach((x) => seen.add(x.taste)); r.things = []; } return [...seen]; })()`);
    if (!spawned.includes('sweet') || spawned.includes(undefined) || spawned.includes(null)) throw new Error(`clowns came without tastes: ${JSON.stringify(spawned)}`);
    await page.ev(`document.querySelector('[data-pie-pause]').click(); document.querySelector('.pie-pantry').open = true`);
    await page.waitFor(`document.querySelector('.pie-pantry-stock')?.textContent.includes('A slice now is')`);
  }],
  ['made in order: two boonberries then a baneberry pinch set a jam, and the pantry keeps the bowl', async (page) => {
    await seed(page, { 'lore.pie.v1': { ...PLAYER, view: { ...PLAYER.view, recipes: 'order', bubbles: 'few' } } });
    await page.goto('/pie/?chapter=4');
    await page.waitFor(`window.__pieTest && document.querySelector('[data-pie-card-action]')`);
    await page.ev(`document.querySelector('[data-pie-card-action]').click()`);
    await page.waitFor(`window.__pieTest.state === 'running'`);
    const berry = `(() => { const r = __pieTest.run; r.things = r.things.filter((t) => t.y < 0); r.aura = 0.8; r.filling = 0.8; const b = __pieTest.makeThing('berry', r.lane); Object.assign(b, { x: r.x, y: r.y }); r.things.push(b); })()`;
    await page.ev(berry);
    await page.waitFor(`__pieTest.run.bowl.length === 1`);
    await page.ev(berry);
    await page.waitFor(`__pieTest.run.bowl.length === 2`);
    await page.ev(`document.querySelector('[data-pie-pause]').click(); document.querySelector('.pie-pantry').open = true`);
    await page.waitFor(`document.querySelector('.pie-pantry-stock')?.textContent.includes('boonberry, boonberry')`);
    await page.ev(`__pieTest.run.banePinches = 1; Array.from(document.querySelectorAll('.pie-pantry button')).find((b) => b.textContent.includes('baneberry pinch')).click()`);
    const got = await page.ev(`({ recipe: __pieTest.run.recipe?.id, bowl: __pieTest.run.bowl.length, caught: __pieTest.run.legCaught.join() })`);
    if (got.recipe !== 'set_jam' || got.bowl !== 0) throw new Error(`berry, berry, pinch did not set a jam: ${JSON.stringify(got)}`);
    if (got.caught !== 'berry,berry,bane') throw new Error(`the leg did not keep its catches in order: ${got.caught}`);
  }],
  ['the sill asks which came second, and the right lane gives crust, filling and a slice', async (page) => {
    await seed(page, { 'lore.pie.v1': { ...PLAYER, view: { ...PLAYER.view, sill: 'ask', bubbles: 'few' } } });
    await page.goto('/pie/?chapter=2');
    await page.waitFor(`window.__pieTest && document.querySelector('[data-pie-card-action]')`);
    await page.ev(`document.querySelector('[data-pie-card-action]').click()`);
    await page.waitFor(`window.__pieTest.state === 'running'`);
    await page.ev(`(() => { const r = __pieTest.run; r.legCaught = ['berry', 'flour', 'bone']; r.legStart = -1e9; })()`);
    await page.waitFor(`__pieTest.run.chapter === 3 && __pieTest.run.sill`);
    const q = await page.ev(`({ answer: __pieTest.run.sill.answer, n: __pieTest.run.things.filter((t) => t.kind === 'answer').length })`);
    if (q.n !== 3) throw new Error(`the sill set ${q.n} answers in the lanes`);
    // Nothing else on the road while it is asked: a pigeon taking its bit of crust, or a slide into another lane, is not the sill's doing.
    await page.ev(`(() => { const r = __pieTest.run; r.breath = 60; r.things = r.things.filter((t) => t.kind === 'answer'); })()`);
    // They come down and wait in their lanes, where a step can reach them.
    await page.waitFor(`__pieTest.run.things.filter((t) => t.kind === 'answer').every((t) => Number.isFinite(t.x) && t.y >= t.hover - 1)`, { timeoutMs: 8000 });
    if (!(await page.ev(`Boolean(__pieTest.run.sill)`))) throw new Error('the sill question passed before its answers came down');
    await page.ev(`(() => { const r = __pieTest.run; r.aura = 0.3; r.filling = 0.3; r.sliceReady = 0; const right = r.things.find((t) => t.kind === 'answer' && t.right); r.lane = right.lane; r.x = right.x; })()`);
    await page.waitFor(`!__pieTest.run.sill`);
    const after = await page.ev(`({ aura: __pieTest.run.aura, filling: __pieTest.run.filling, slice: __pieTest.run.sliceReady, left: __pieTest.run.things.filter((t) => t.kind === 'answer' && !t.wapped).length })`);
    if (!(after.aura > 0.4 && after.filling > 0.4 && after.slice >= 1) || after.left) throw new Error(`a right answer did not give: ${JSON.stringify(after)}`);
  }],
  ['a fall into a hole shakes the carrier and shortens the edge, and a boneberry meal keeps their feet', async (page) => {
    await seed(page, { 'lore.pie.v1': PLAYER });
    await page.goto('/pie/?chapter=1');
    await page.waitFor(`window.__pieTest && document.querySelector('[data-pie-card-action]')`);
    await page.ev(`document.querySelector('[data-pie-card-action]').click()`);
    await page.waitFor(`window.__pieTest.state === 'running'`);
    const fall = (/** @type {number} */ fed) => page.ev(`(() => { const t = __pieTest; const r = t.run; r.hurtT = 0; r.wobble = 0; r.shaken = 0; r.fed = ${fed}; r.row = 1; const h = t.makeThing('hole', r.lane); Object.assign(h, { x: r.x, y: r.y }); t.knock(h); return { row: r.row, shaken: r.shaken, tilt: r.wobble }; })()`);
    const plain = await fall(0);
    const fed = await fall(3);
    if (plain.row !== 1 || !(plain.shaken > 0)) throw new Error(`a hole moved or did not shake the carrier: ${JSON.stringify(plain)}`);
    if (fed.shaken > 0 || !(fed.tilt < plain.tilt)) throw new Error(`a fed carrier was shaken: ${JSON.stringify({ plain, fed })}`);
  }],
  ['a rain check needs two whole shares and halves just one knock', async (page) => {
    await seed(page, { 'lore.pie.v1': { ...PLAYER, sound: true, view: { ...PLAYER.view, music: 'kinetic', zen: false } } });
    await page.goto('/pie/?chapter=15');
    await page.waitFor(`window.__pieTest?.levels.raincheck && document.querySelector('[data-pie-card-action]')`);
    await page.ev(`document.querySelector('[data-pie-card-action]').click()`);
    await page.waitFor(`__pieTest.state === 'running'`);
    const got = await page.ev(`(() => {
      const t = __pieTest, r = t.run;
      const share = (kind, missing = null) => {
        const target = t.makeThing(kind, r.lane);
        target.y = r.y - 80;
        r.things = [target];
        t.flySlice({ x: target.x, y: target.y, t: 0, vx: 0, vy: -1, reach: 100, ramped: new Set(), missing }, 0);
        return r.slip;
      };
      const stages = [share('clerk', 'crust'), share('clerk')];
      const clerk = r.exchange?.who;
      stages.push(share('bread_neighbor'));
      if (clerk !== 'clerk' || r.exchange?.who !== 'bread_neighbor') throw new Error('Missing Kinetic Grammar response');
      const heard = document.querySelector('[data-pie-live]').textContent;
      const hit = () => {
        r.hurtT = r.wobble = r.frill = 0;
        t.knock({ kind: 'post', x: r.x, y: r.y });
        return r.wobble;
      };
      return { stages, heard, first: hit(), second: hit(), after: r.slip };
    })()`);
    if (!got.heard.includes('Next knock tips half as far') || got.stages.join('/') !== '/clerk/roof' || got.after !== 'spent' || !got.first || got.first * 2 !== got.second) throw new Error(JSON.stringify(got));
  }],
  ['the neighbour who knows you is by the road in other chapters, with a heel of her loaf', async (page) => {
    await seed(page, { 'lore.pie.v1': { ...PLAYER, neighbourly: 3, view: { ...PLAYER.view, bubbles: 'few' } } });
    await page.goto('/pie/?chapter=12');
    await page.waitFor(`window.__pieTest && document.querySelector('[data-pie-card-action]')`);
    await page.ev(`document.querySelector('[data-pie-card-action]').click()`);
    await page.waitFor(`window.__pieTest.state === 'running'`);
    const got = await page.ev(`(() => { const t = __pieTest; const r = t.run; let her = 0; let heel = 0; for (let i = 0; i < 400; i += 1) { r.breath = 0; r.rows = 9; const n = r.things.length; t.spawnRow(); const fresh = r.things.slice(n); her += fresh.filter((x) => x.kind === 'bread_neighbor' && x.visit && !x.fatal).length; heel += fresh.filter((x) => x.heel).length; r.things = []; } return { her, heel }; })()`);
    if (!got.her || !got.heel) throw new Error(`the neighbour did not visit: ${JSON.stringify(got)}`);
    const reward = await page.ev(`(() => {
      const t = __pieTest, r = t.run;
      const collect = (pile) => {
        r.things = [Object.assign(pile, { x: r.x, y: r.y - 18 })];
        r.sliceReady = r.aura = 0;
        r.wobble = 0.5;
        t.tick(0.001);
        return { ready: r.sliceReady, flour: r.aura, tilt: r.wobble };
      };
      const heel = Object.assign(t.makeThing('pile', r.lane), { heel: true });
      return { plain: collect(t.makeThing('pile', r.lane)), first: collect(heel), again: collect(heel) };
    })()`);
    const { plain, first, again } = reward;
    if (plain.ready >= 1 || first.ready !== 1 || first.tilt >= plain.tilt || !first.flour || again.ready >= 1 || again.flour || again.tilt < plain.tilt - 0.01) throw new Error(JSON.stringify(reward));
  }],
  ['the guide explains a knock with a pane of the move, in its wry voice, and the end card recaps what stood out', async (page) => {
    await seed(page, { 'lore.pie.v1': { ...PLAYER, view: { ...PLAYER.view, explains: 'along', voice: 'wry', edge: 'off', zen: false } } });
    await page.goto('/pie/?chapter=1');
    await page.waitFor(`window.__pieTest && document.querySelector('[data-pie-card-action]')`);
    await page.ev(`document.querySelector('[data-pie-card-action]').click()`);
    await page.waitFor(`window.__pieTest.state === 'running'`);
    await page.ev(`(() => { const t = __pieTest; const r = t.run; r.hurtT = 0; r.wobble = 0; const s = t.makeThing('stone', r.lane); Object.assign(s, { x: r.x, y: r.y }); t.knock(s); })()`);
    await page.waitFor(`document.querySelector('.pie-caption.has-art svg.pie-pane') && /opinions about pies/.test(document.querySelector('[data-pie-toast-line]').textContent)`, { timeoutMs: 12000 });
    await page.ev(`(() => { const t = __pieTest; const r = t.run; r.satisfied = 2; r.tasteMet = 1; r.waps = 3; r.hurtT = 0; r.wobble = 1.1; const s = t.makeThing('stone', r.lane); Object.assign(s, { x: r.x, y: r.y }); t.knock(s); })()`);
    await page.waitFor(`window.__pieTest.state === 'over'`, { timeoutMs: 8000 });
    await page.waitFor(`document.querySelector('[data-pie-card-recap]:not([hidden]) li')`, { timeoutMs: 8000 });
    const recap = await page.ev(`document.querySelector('[data-pie-card-recap]').textContent`);
    if (!/went home delighted/.test(recap)) throw new Error(`the end card's recap is not in the wry voice: ${recap}`);
    const kept = await page.ev(`JSON.parse(localStorage.getItem('lore.pie.v1')).guide`);
    if (!kept?.knock) throw new Error(`the guide did not remember what it explained: ${JSON.stringify(kept)}`);
  }],
  ['existing recipes stay available when chapter tuning is off', async (page) => {
    await seed(page, { 'lore.pie.v1': PLAYER, 'lore.switches.v1': { cohort: 'returning', choices: { 'chapter-tuned': 'off' }, tried: [], resolved: { 'chapter-tuned': 'off' } } });
    await page.goto('/pie/?chapter=1');
    await page.waitFor(`window.__pieTest && document.querySelector('[data-pie-card-action]')`);
    await page.ev(`document.querySelector('[data-pie-card-action]').click()`);
    await page.waitFor(`window.__pieTest.state === 'running'`);
    await page.ev(`(() => { document.querySelector('[data-pie-pause]').click(); __pieTest.run.aura = 1; __pieTest.run.filling = 1; document.querySelector('.pie-pantry').open = true; Array.from(document.querySelectorAll('.pie-pantry button')).find((b) => b.textContent.includes('Hearth Boneberry Pie')).click(); })()`);
    const result = await page.ev(`({ id: __pieTest.run.recipe?.id, chapter: JSON.parse(localStorage.getItem('lore.pie.recipes.v1') || '{}').savoury?.chapter })`);
    if (result.id !== 'savoury' || result.chapter !== 1) throw new Error(`an existing trade was held back: ${JSON.stringify(result)}`);
  }],
  ['the game clock runs, and a set-aside chapter is stepped over', async (page) => {
    await seed(page, { 'lore.switches.v1': SWITCHES, 'lore.pie.v1': PLAYER, 'lore.way.v1': { aside: [2], apart: [], now: [2] } });
    await page.goto('/pie/?chapter=1');
    await page.waitFor(`window.__pieTest && document.querySelector('[data-pie-card-action]')`);
    await page.ev(`document.querySelector('[data-pie-card-action]').click()`);
    await page.waitFor(`__pieTest.state === 'running'`);
    const t = await page.ev('__pieTest.run.t');
    await page.waitFor(`__pieTest.run.t > ${t} + 1`);
    const chapter = await page.ev(`(() => { const r = __pieTest.run; __pieTest.closeLeg(); __pieTest.enterChapter(r.chapter + 1, { closed: 'carried', note: '' }); return __pieTest.run.chapter; })()`);
    if (chapter !== 3) throw new Error(`expected Chapter 3 after stepping over 2, got ${chapter}`);
  }],
  ['a deed in the lanes reaches its margin', async (page) => {
    await seed(page, { 'lore.switches.v1': SWITCHES, 'lore.pie.v1': PLAYER });
    await page.goto('/pie/?chapter=6');
    await page.waitFor(`window.__pieTest && document.querySelector('[data-pie-card-action]')`);
    await page.ev(`document.querySelector('[data-pie-card-action]').click()`);
    await page.waitFor(`__pieTest.state === 'running'`);
    await page.ev(`(() => { const r = __pieTest.run; r.hurtT = 0; __pieTest.knock({ kind: 'pane', x: r.x, y: r.y }); __pieTest.closeLeg(); })()`);
    const deeds = await page.ev(`JSON.parse(localStorage.getItem('lore.pie.deeds.v1'))`);
    if (!deeds?.[6]?.pane_struck) throw new Error(`no pane_struck kept: ${JSON.stringify(deeds)}`);
    await page.setViewport(1400, 900);
    await page.goto('/book/chapter/06/');
    await page.waitFor(`document.querySelector('[data-ebook-section]')`);
    const told = await page.ev(`(async () => { for (const s of document.querySelectorAll('main.chapter [data-ebook-section]')) { s.scrollIntoView(); await new Promise((r) => setTimeout(r, 900)); if (/struck \\d+ pane/.test(document.body.textContent)) return true; } return false; })()`);
    if (!told) throw new Error('the margin never said how many panes were struck');
  }],
  ['a passage told another way is marked, and can be put back', async (page) => {
    await seed(page, { 'lore.switches.v1': SWITCHES, 'lore.way.v1': { aside: [], apart: ['two_pies'], now: [] } });
    await page.goto('/book/chapter/12/');
    await page.waitFor(`document.querySelectorAll('main.chapter .way-swapped').length >= 5`);
    await page.ev(`[...document.querySelectorAll('.way-note .way-pick')].find((b) => /as written/.test(b.textContent)).click()`);
    const back = await page.ev(`(() => { const m = document.querySelector('main.chapter'); return m.textContent.includes('received in welcome') && m.querySelectorAll('.way-swapped').length === 0; })()`);
    if (!back) throw new Error('the words did not come back');
  }],
  ['a way from a link holds for the visit and leaves the address', async (page) => {
    await seed(page, { 'lore.switches.v1': { cohort: 'returning', choices: {}, tried: [], resolved: {} } });
    await page.goto(`/book/chapter/06/?way=${encodeURIComponent('^way{ !aside[7] }')}`);
    await page.waitFor(`sessionStorage.getItem('lore.way.visit')`);
    await page.waitFor(`!location.search.includes('way=')`);
    if (await page.ev(`localStorage.getItem('lore.way.v1')`)) throw new Error('a link wrote the reader\'s own way');
  }],
  ['a chapter draws its forks from their own lines, and a side taken there tells it that way at once', async (page) => {
    await seed(page, { 'lore.switches.v1': FORKS_ON });
    await page.goto('/book/chapter/12/');
    await page.waitFor(`document.querySelectorAll('.way-forks[data-way-forks="12"] .way-fork').length === ${FORKS_12.length}`);
    // Each fork is drawn from its own line: the line shown reads whole with the real parser, and is the line forks.mjs writes.
    const drawn = await page.ev(`(async () => { const seed = await import('/book/scripts/vendor/spw-seed.mjs'); return [...document.querySelectorAll('.way-fork')].map((f) => { const line = f.querySelector('.spell-line').textContent.replace(/\\s+/g, ' ').trim(); const c = seed.parse(line, { lexProfile: 'prose' }).completeness; return { id: f.dataset.fork, side: f.dataset.side, line, whole: c.complete && !c.proseFallback, sides: f.querySelectorAll('.way-fork-side').length }; }); })()`);
    FORKS_12.forEach((want) => {
      const got = drawn.find((/** @type {{ id: string }} */ d) => d.id === want.id);
      if (!got) throw new Error(`no fork ${want.id} at the end of Twelve`);
      if (got.line !== want.line) throw new Error(`${want.id} drew ${got.line}, not its own line ${want.line}`);
      if (!got.whole || got.sides !== 2) throw new Error(`${want.id}: ${JSON.stringify(got)}`);
      if (got.side !== (want.kind === 'chapter' ? 'kept' : 'meet')) throw new Error(`${want.id}: a reader with no way is on ${got.side}, not the book as it stands`);
    });
    if (await page.ev(`document.querySelectorAll('main.chapter .way-swapped').length`)) throw new Error('a passage was told another way before any side was taken');
    // Take the other side: the way is written, turned on by that hand, and the chapter is told that way at once.
    await page.ev(`(() => { document.querySelector('.way-forks').open = true; document.querySelector('[data-fork="two_pies"] .way-fork-side[data-side="apart"]').click(); })()`);
    await page.waitFor(`document.querySelectorAll('main.chapter .way-swapped').length >= 5 && document.querySelector('[data-fork="two_pies"]').dataset.side === 'apart'`);
    const kept = await page.ev(`({ way: JSON.parse(localStorage.getItem('lore.way.v1')), on: JSON.parse(localStorage.getItem('lore.switches.v1')).choices['way-through'], said: document.querySelector('.way-forks .way-receipt').textContent })`);
    if (!kept.way?.apart?.includes('two_pies') || kept.on !== 'on') throw new Error(`taking a side did not write the way: ${JSON.stringify(kept)}`);
    if (!kept.said.includes('^way{ =apart[two_pies] }')) throw new Error(`the receipt did not say the new way: ${kept.said}`);
    // And back: the words as written, and nothing left marked.
    await page.ev(`document.querySelector('[data-fork="two_pies"] .way-fork-side[data-side="meet"]').click()`);
    await page.waitFor(`(() => { const m = document.querySelector('main.chapter'); return m.textContent.includes('received in welcome') && m.querySelectorAll('.way-swapped').length === 0 && document.querySelector('[data-fork="two_pies"]').dataset.side === 'meet'; })()`);
    // Setting the chapter itself aside says so at its head; taking it back takes the note away.
    await page.ev(`document.querySelector('[data-fork="c12"] .way-fork-side[data-side="aside"]').click()`);
    await page.waitFor(`/is set aside/.test(document.querySelector('.way-note')?.textContent || '')`);
    await page.ev(`document.querySelector('[data-fork="c12"] .way-fork-side[data-side="kept"]').click()`);
    await page.waitFor(`!document.querySelector('.way-note')`);
    // A way set before the reader switched it off is read back, not written over, when a side turns it on again.
    await seed(page, { 'lore.switches.v1': FORKS_ON, 'lore.way.v1': { aside: [2], apart: [], now: [2] } });
    await page.goto('/book/chapter/12/');
    await page.waitFor(`document.querySelector('[data-fork="two_pies"] .way-fork-side[data-side="apart"]')`);
    await page.ev(`document.querySelector('[data-fork="two_pies"] .way-fork-side[data-side="apart"]').click()`);
    await page.waitFor(`document.querySelector('[data-fork="two_pies"]').dataset.side === 'apart'`);
    const after = await page.ev(`JSON.parse(localStorage.getItem('lore.way.v1'))`);
    if (!after?.aside?.includes(2) || !after.apart?.includes('two_pies')) throw new Error(`taking a side wrote over the way the reader had: ${JSON.stringify(after)}`);
    // With the switch off, a chapter adds no fold and fetches nothing for it.
    await seed(page, { 'lore.switches.v1': { cohort: 'returning', choices: {}, tried: [], resolved: {} } });
    await page.goto('/book/chapter/12/');
    await page.waitFor(`document.querySelector('.chapter-turn')`);
    await new Promise((r) => setTimeout(r, 1200));
    const off = await page.ev(`({ fold: Boolean(document.querySelector('.way-forks')), fetched: performance.getEntriesByType('resource').filter((e) => /\\/world\\/way\\.json|\\/modules\\/forks\\.mjs/.test(e.name)).map((e) => e.name) })`);
    if (off.fold || off.fetched.length) throw new Error(`with the switch off: ${JSON.stringify(off)}`);
  }],
  ['his scheme, drawn by the shelves, shows the line that chose it once a carry', async (page) => {
    await seed(page, { 'lore.switches.v1': SHELVES_ON, 'lore.pie.v1': PLAYER });
    await page.goto('/pie/?chapter=3');
    await page.waitFor(`window.__pieTest && document.querySelector('[data-pie-card-action]')`);
    await page.ev(`document.querySelector('[data-pie-card-action]').click()`);
    await page.waitFor(`__pieTest.state === 'running'`);
    const t = await page.ev('__pieTest.run.t');
    await page.waitFor(`__pieTest.run.t > ${t} + 0.5`);
    await page.ev(`(() => { __pieTest.run.marchNext = false; __pieTest.scheme(); })()`);
    const first = await page.ev(`(async () => { const r = __pieTest.run; const seed = await import('/book/scripts/vendor/spw-seed.mjs'); const whole = (l) => { const c = seed.parse(l, { lexProfile: 'prose' }).completeness; return c.complete && !c.proseFallback; }; return { fork: r.schemeFork, drew: r.bane?.id, tagged: r.tags.filter((g) => /^=bane@banewap\\{/.test(g.text)).length, whole: r.schemeFork ? whole(r.schemeFork.ranked) && whole(r.schemeFork.drawn) : false }; })()`);
    if (!first.fork) throw new Error('the shelves drew his scheme and no line said so');
    if (first.fork.drawn !== `=bane@banewap{ @${first.drew} }` || !first.fork.ranked.includes(`@${first.drew}`)) throw new Error(`the line that chose does not name the scheme drawn (${first.drew}): ${JSON.stringify(first.fork)}`);
    if (!first.whole || first.tagged !== 1) throw new Error(`the line that chose: ${JSON.stringify(first)}`);
    // Once a carry: a second scheme keeps the first line and adds no other.
    await page.ev(`(() => { __pieTest.run.schemeFork.seen = 1; __pieTest.run.bane = null; __pieTest.run.marchNext = false; __pieTest.scheme(); })()`);
    const second = await page.ev(`({ seen: __pieTest.run.schemeFork.seen, tagged: __pieTest.run.tags.filter((g) => /^=bane@banewap\\{/.test(g.text)).length })`);
    if (second.seen !== 1 || second.tagged > 1) throw new Error(`the line was shown twice in one carry: ${JSON.stringify(second)}`);
    // A march the bane chain called was chosen by the chain, not the odds: no line chose it, so none is shown.
    await page.goto('/pie/?chapter=6');
    await page.waitFor(`window.__pieTest && document.querySelector('[data-pie-card-action]')`);
    await page.ev(`document.querySelector('[data-pie-card-action]').click()`);
    await page.waitFor(`__pieTest.state === 'running'`);
    await page.ev(`(() => { __pieTest.run.marchNext = true; __pieTest.scheme(); })()`);
    const called = await page.ev(`({ id: __pieTest.run.bane?.id, fork: Boolean(__pieTest.run.schemeFork) })`);
    if (called.id !== 'march' || called.fork) throw new Error(`a march the chain called: ${JSON.stringify(called)}`);
    // With the shelves off, no line chose, and none is shown.
    await seed(page, { 'lore.switches.v1': { cohort: 'returning', choices: {}, tried: [], resolved: {} }, 'lore.pie.v1': PLAYER });
    await page.goto('/pie/?chapter=3');
    await page.waitFor(`window.__pieTest && document.querySelector('[data-pie-card-action]')`);
    await page.ev(`document.querySelector('[data-pie-card-action]').click()`);
    await page.waitFor(`__pieTest.state === 'running'`);
    await page.ev(`__pieTest.scheme()`);
    if (await page.ev(`Boolean(__pieTest.run.schemeFork)`)) throw new Error('a line was shown with the shelves off');
  }],
  ['a switch hands its room back at once', async (page) => {
    await page.setViewport(1440, 900);
    await seed(page, { 'lore.pie.v1': { ...PLAYER, view: { story: true, zen: false, focusOnPlay: false, cardPace: 'quiet', panels: 'auto' } } });
    await page.goto('/pie/?chapter=3');
    await page.waitFor(`window.__pieTest && document.querySelector('.pie-voyage').dataset.tracks`);
    await page.ev(`document.querySelector('[data-pie-toggle="zen"]').click()`);
    await page.waitFor(`document.querySelector('.pie-voyage').dataset.tracks === 'solo'`);
    await page.waitFor(`Math.abs((() => { const b = document.querySelector('.pie-cabinet').getBoundingClientRect(); return (b.left + b.right) / 2 - document.documentElement.clientWidth / 2; })()) < 12`);
    await page.ev(`document.querySelector('[data-pie-toggle="zen"]').click()`);
    await page.ev(`document.querySelector('[data-pie-toggle="story"]').click()`);
    await page.waitFor(`document.querySelector('.pie-voyage').dataset.tracks === 'pair'`);
    const caption = await page.ev(`Boolean(document.querySelector('.pie-caption').offsetParent)`);
    if (!caption) throw new Error('folding the story took the caption with it');
  }],
  ['Setup leaves the lanes in view, and no choice runs off it', async (page) => {
    for (const [w, h] of [[1440, 900], [390, 844]]) {
      await page.setViewport(w, h);
      await seed(page, { 'lore.pie.v1': { ...PLAYER, view: { story: true, zen: false, focusOnPlay: false, cardPace: 'quiet', panels: 'auto' } } });
      await page.goto('/pie/?chapter=3');
      await page.waitFor(`document.querySelector('[data-pie-setup-toggle]')?.offsetParent`);
      await page.ev(`document.querySelector('.pie-cabinet').scrollIntoView({ block: 'start', behavior: 'instant' }); document.querySelector('[data-pie-setup-toggle]').click()`);
      await page.waitFor(`document.querySelector('[data-pie-setup]').matches(':popover-open')`);
      const seen = await page.ev(`(() => { const s = document.querySelector('[data-pie-setup]'); const a = s.getBoundingClientRect(); const b = document.querySelector('.pie-screen').getBoundingClientRect(); const ix = Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left)); const iy = Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top)); const wide = [...s.querySelectorAll('[data-chapter]')].map((c) => c.dataset.chapter).some((c) => { s.querySelector('[data-chapter=' + c + ']').click(); return [...s.querySelectorAll('[role=tab]')].map((t) => t.dataset.tab).some((id) => { s.querySelector('[data-tab=' + id + ']').click(); const p = s.querySelector('.pie-setup-panel'); return p.scrollWidth > p.clientWidth + 1 || s.scrollWidth > s.clientWidth + 1; }); }); return { covered: (ix * iy) / (b.width * b.height), wide }; })()`);
      if (seen.covered > 0.62) throw new Error(`Setup covers ${Math.round(seen.covered * 100)}% of the lanes at ${w}`);
      if (seen.wide) throw new Error(`a section of Setup runs off its side at ${w}`);
    }
  }],
  ['a filled screen is all lanes and ground, the buttons clear of the road in play', async (page) => {
    /** @type {Array<[number, number, string]>} */
    const screens = [[390, 844, 'one_thumb'], [844, 390, 'two_thumbs'], [768, 1024, 'propped']];
    for (const [w, h, hold] of screens) {
      await page.setViewport(w, h, { mobile: true });
      await seed(page, { 'lore.pie.v1': { ...PLAYER, view: { story: true, zen: false, focusOnPlay: false, cardPace: 'quiet', panels: 'auto', hold, fill: 'fill' } } });
      await page.goto('/pie/?chapter=3');
      await page.waitFor(`window.__pieTest && document.querySelector('[data-pie-fullscreen]')?.offsetParent`);
      // Headless refuses requestFullscreen without a real gesture, so this takes the immersive path, as an iPhone does.
      await page.ev(`document.querySelector('[data-pie-fullscreen]').click()`);
      await page.waitFor(`window.__pieTest.board.filled`);
      const seen = await page.ev(`(() => { const b = window.__pieTest.board; const c = document.querySelector('.pie-screen canvas').getBoundingClientRect(); const keys = [...document.querySelectorAll('.pie-screen .pie-steps .pie-step')].filter((k) => k.offsetParent).map((k) => k.getBoundingClientRect()); const left = -b.x0 * b.s, top = -b.y0 * b.s, right = left + 360 * b.s, played = top + 520 * b.s; return { canvas: [c.width, c.height], view: [innerWidth, innerHeight], inside: b.x0 <= 0.5 && b.y0 <= 0.5 && b.x0 + b.w >= 359.5 && b.y0 + b.h >= 559.5, over: keys.filter((k) => k.left < right && k.right > left && k.top < played && k.bottom > top).length, keys: keys.length }; })()`);
      if (Math.abs(seen.canvas[0] - seen.view[0]) > 1 || Math.abs(seen.canvas[1] - seen.view[1]) > 1) throw new Error(`the filled canvas is ${seen.canvas.join('×')} on a ${seen.view.join('×')} screen`);
      if (!seen.inside) throw new Error(`the world is cut at ${w}×${h}`);
      if (!seen.keys) throw new Error(`no buttons stand on a filled screen at ${w}×${h}`);
      if (seen.over) throw new Error(`${seen.over} button(s) over the road in play at ${w}×${h}`);
    }
  }],
  ['an anthill is a bump and gossip, never a spill', async (page) => {
    await page.setViewport(1200, 900);
    await seed(page, { 'lore.switches.v1': { cohort: 'returning', choices: { anthills: 'on' }, tried: [], resolved: { anthills: 'on' } }, 'lore.pie.v1': PLAYER });
    await page.goto('/pie/?chapter=1');
    await page.waitFor(`window.__pieTest && document.querySelector('[data-pie-card-action]')`);
    await page.ev(`document.querySelector('[data-pie-card-action]').click()`);
    await page.waitFor(`window.__pieTest.state === 'running' && window.__pieTest.run`);
    // Clear the road near the pie, and set an anthill straight ahead of it.
    await page.ev(`(() => { const r = window.__pieTest.run; r.things = r.things.filter((t) => t.y < 0); r.things.push({ kind: 'anthill', x: r.x, home: r.x, lane: r.lane, y: r.y - 70, w: 36, h: 18, fatal: false, born: r.t }); })()`);
    await page.waitFor(`window.__pieTest.run.tags.some((t) => /THE ANTS GOSSIP/.test(t.text))`, { timeoutMs: 8000 });
    const state = await page.ev(`window.__pieTest.state`);
    if (state !== 'running') throw new Error(`an anthill ended the carry (${state})`);
  }],
  ['the story is paced: no two captions crowd in the first half minute', async (page) => {
    await page.setViewport(1200, 900);
    await seed(page, { 'lore.switches.v1': { cohort: 'returning', choices: { shelves: 'on' }, tried: [], resolved: { shelves: 'on' } }, 'lore.pie.v1': { ...PLAYER, view: { story: true, zen: false, focusOnPlay: false, cardPace: 'quiet', panels: 'auto' } } });
    // Chapter Fourteen's rooms are short and much in it is met for the first time: the densest opening in the book.
    await page.goto('/pie/?chapter=14');
    await page.waitFor(`window.__pieTest && document.querySelector('[data-pie-card-action]')`);
    await page.ev(`document.querySelector('[data-pie-card-action]').click()`);
    await page.waitFor(`window.__pieTest.state === 'running'`);
    await page.ev(`(() => { const t0 = performance.now(); window.__caps = []; const el = document.querySelector('[data-pie-toast-title]'); new MutationObserver(() => window.__caps.push({ t: (performance.now() - t0) / 1000, text: el.textContent })).observe(el, { childList: true, characterData: true, subtree: true }); setInterval(() => { const r = window.__pieTest.run; if (r) r.wobble = 0; }, 100); })()`);
    await new Promise((r) => setTimeout(r, 30000));
    const caps = await page.ev(`window.__caps.filter((c, i, all) => !all.slice(0, i).some((o) => Math.abs(o.t - c.t) < 0.15)).filter((c) => !/has a scheme|foiled|^Pushed back|withdraws/i.test(c.text))`);
    const gaps = caps.slice(1).map((/** @type {{ t: number }} */ c, /** @type {number} */ i) => c.t - caps[i].t);
    if (caps.length < 3) throw new Error(`only ${caps.length} captions in 30 seconds: the carry may have stopped`);
    if (Math.min(...gaps) < 2.4) throw new Error(`two captions ${Math.min(...gaps).toFixed(2)} s apart in the first half minute`);
  }],
  ['a first carry on a phone: a tap plays, and the lanes run ten seconds before any card', async (page) => {
    // A new player on a phone used to tap Play and meet a card a second later, with the clock stopped under it.
    await page.setViewport(390, 844, { mobile: true });
    await page.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
    await seed(page, {});
    await page.goto('/pie/');
    await page.waitFor(`window.__pieTest && document.querySelector('[data-pie-card-action]')`);
    // A finger taps Play once the page has settled. The page scrolls smoothly, so a tap measured mid-scroll can land on
    // a mode button (introductions open their cards at once, as they should): the tap waits until Play is under it.
    await page.ev(`document.querySelector('[data-pie-card-action]').scrollIntoView({ block: 'center', behavior: 'instant' })`);
    await page.waitFor(`(() => { const e = document.querySelector('[data-pie-card-action]'); const b = e.getBoundingClientRect(); const x = b.x + b.width / 2, y = b.y + b.height / 2; const was = window.__at; window.__at = x + ',' + y; return was === window.__at && document.elementFromPoint(x, y) === e; })()`, { timeoutMs: 8000 });
    const at = await page.ev(`(() => { const b = document.querySelector('[data-pie-card-action]').getBoundingClientRect(); return { x: b.x + b.width / 2, y: b.y + b.height / 2 }; })()`);
    await page.send('Input.synthesizeTapGesture', { x: at.x, y: at.y, gestureSourceType: 'touch' });
    await page.waitFor(`window.__pieTest.state === 'running'`, { timeoutMs: 6000 });
    await page.ev(`setInterval(() => { const r = window.__pieTest.run; if (r) r.wobble = 0; }, 100)`);
    await page.waitFor(`window.__pieTest.state !== 'running' || window.__pieTest.run.t > 10`, { timeoutMs: 40000 });
    const t = await page.ev(`window.__pieTest.state + ' at ' + window.__pieTest.run.t.toFixed(1) + ' s'`);
    if (!t.startsWith('running')) throw new Error(`the carry stopped before ten seconds: ${t}`);
  }],
  ['a find opens by skill and not by gifts: the Genie steers three donuts from three lanes, and the haggle plays', async (page) => {
    await page.setViewport(1200, 900);
    await seed(page, { 'lore.pie.v1': PLAYER });
    await page.goto('/pie/?chapter=1&live');
    await page.waitFor(`window.__pieTest && document.querySelector('[data-pie-card-action]')`);
    await page.ev(`document.querySelector('[data-pie-card-action]').click()`);
    await page.waitFor(`window.__pieTest.state === 'running'`);
    await page.ev(`setInterval(() => { const r = window.__pieTest.run; if (r) r.wobble = 0; }, 100)`);
    /** Three donuts met one after another: from one lane (standing still) or from three (steering). */
    const eatThree = (/** @type {boolean} */ steer) => page.ev(`(async () => { const t = window.__pieTest; for (let i = 0; i < 3; i += 1) { const r = t.run; r.things = r.things.filter((x) => x.y < 0 && !x.fatal); const lane = ${steer ? 'i + 1' : '2'}; r.x = t.laneX(lane); r.lane = lane; r.things.push({ kind: 'donut', x: r.x, home: r.x, lane, y: r.y - 6, w: 24, h: 22, fatal: false, born: r.t }); await new Promise((ok) => setTimeout(ok, 350)); } return { donuts: t.run.donuts, found: JSON.parse(localStorage.getItem('lore.pie.finds.v1') || '{}') }; })()`);
    await page.ev(`window.__pieTest.carrier('genie')`);
    const still = await eatThree(false);
    if (still.found.haggle) throw new Error('the haggle opened for a Genie standing still in one lane');
    const porter = await page.ev(`(window.__pieTest.carrier('porter'), true)`) && await eatThree(true);
    if (porter.found.haggle) throw new Error('the haggle opened for a carrier who is not the Genie');
    await page.ev(`window.__pieTest.carrier('genie')`);
    const steered = await eatThree(true);
    if (!steered.found.haggle?.line?.endsWith(' elggah_}')) throw new Error(`the haggle did not open, or its line is not sealed: ${JSON.stringify(steered.found)}`);
    const after = await page.ev(`({ haggled: window.__pieTest.run.haggled, moments: (window.__pieTest.run.moments || []).map((m) => m.kind), room: JSON.parse(sessionStorage.getItem('lore.pie.live.finds') || '[]'), said: [...document.querySelectorAll('.pie-live-gift[data-phase=found]')].map((p) => p.textContent) })`);
    if (!after.haggled || !after.moments.includes('haggle')) throw new Error(`the haggle opened but its moment or its gift did not: ${JSON.stringify(after)}`);
    if (!after.room.includes('haggle') || !after.said.length) throw new Error(`the room was not told: ${JSON.stringify(after)}`);
    // Heard as drawn: a tock for each struck price, then the coin, on the carry's own clock.
    await page.waitFor(`(window.__pieTest.run.moments || []).some((m) => m.kind === 'haggle' && m.heard === 3 && m.coin)`, { timeoutMs: 6000 });
    // What the hands did, handed to the book: the deed kept on its chapter, the lean said, the artifact made.
    await page.waitFor(`JSON.parse(localStorage.getItem('lore.almanac.v1') || '{}')['struck-price-tag']`, { timeoutMs: 6000 });
    const kept = await page.ev(`({ deeds: JSON.parse(localStorage.getItem('lore.pie.deeds.v1') || '{}'), why: window.__pieTest.run.leanWhy || {}, legs: window.__pieTest.run.legEvents || {} })`);
    if (kept.deeds[1]?.find_haggle !== 1 || kept.legs.find_haggle) throw new Error(`the haggle was not kept once on Chapter One: ${JSON.stringify(kept.deeds)}`);
    if (kept.why.find_haggle !== 1 || !(kept.why.donut >= 3)) throw new Error(`the haggle and the donuts did not lean the land: ${JSON.stringify(kept.why)}`);
  }],
  ['a find is retold in its chapter: the margin at the Genie\'s price tag counts the haggles', async (page) => {
    await page.setViewport(1200, 900);
    await seed(page, { 'lore.pie.deeds.v1': { 5: { find_haggle: 2 } } });
    await page.goto('/book/chapter/05/');
    // The margin follows the paragraph being read: the one where he reads a gauge the way he reads a price tag.
    await page.waitFor(`[...document.querySelectorAll('main p')].some((p) => /price tag/.test(p.textContent)) && document.querySelector('.reading-ref')`, { timeoutMs: 8000 });
    await page.ev(`[...document.querySelectorAll('main p')].find((p) => /price tag/.test(p.textContent)).scrollIntoView({ block: 'center', behavior: 'instant' })`);
    await page.waitFor(`[...document.querySelectorAll('.reading-ref-item[data-track=lanes], .reading-ref-whisper')].some((e) => /Priced against himself/.test(e.textContent) && /proved it 2 times/.test(e.textContent))`, { timeoutMs: 8000 });
  }],
  ['a find turns a rival gift by skill: a bane rose hopped, the off switch thrown, and the sniff wilts the thorns', async (page) => {
    await page.setViewport(1200, 900);
    await seed(page, { 'lore.pie.v1': { ...PLAYER, reached: 6 } });
    await page.goto('/pie/?chapter=5');
    await page.waitFor(`window.__pieTest && document.querySelector('[data-pie-card-action]')`);
    await page.ev(`document.querySelector('[data-pie-card-action]').click()`);
    await page.waitFor(`window.__pieTest.state === 'running'`);
    await page.ev(`setInterval(() => { const r = window.__pieTest.run; if (r) r.wobble = 0; }, 100)`);
    // A bane rose ahead, and another further up; a hop over the near one.
    await page.ev(`(() => { const t = window.__pieTest; const r = t.run; r.unkept = 0; r.things = r.things.filter((x) => x.y < 0 && !x.fatal); r.things.push({ kind: 'banerose', rival: true, x: r.x, home: r.x, lane: r.lane, y: -200, w: 30, h: 26, fatal: true, born: r.t }); t.jump(); })()`);
    // In the hang of the hop, a bane rose arrives under the carrier.
    await page.waitFor(`window.__pieTest.run.jumpT > 0 && window.__pieTest.run.jumpT < 0.42`, { timeoutMs: 3000 });
    await page.ev(`(() => { const r = window.__pieTest.run; r.things.push({ kind: 'banerose', rival: true, x: r.x, home: r.x, lane: r.lane, y: r.y, w: 30, h: 26, fatal: true, born: r.t }); })()`);
    await page.waitFor(`window.__pieTest.run.things.some((x) => x.kind === 'banerose' && x.cleared)`, { timeoutMs: 3000 });
    // His scheme, and its switch thrown at once.
    await page.ev(`(() => { const t = window.__pieTest; t.scheme(); const r = t.run; r.things.push({ kind: 'switch', x: r.x, home: r.x, lane: r.lane, y: r.y - 6, w: 26, h: 26, fatal: false, born: r.t }); })()`);
    await page.waitFor(`JSON.parse(localStorage.getItem('lore.pie.finds.v1') || '{}').sniff`, { timeoutMs: 5000 });
    const after = await page.ev(`({ moments: (window.__pieTest.run.moments || []).map((m) => m.kind), wilted: window.__pieTest.run.things.filter((x) => x.kind === 'banerose' && !x.cleared).map((x) => x.wilted && !x.fatal), why: window.__pieTest.run.leanWhy || {} })`);
    if (!after.moments.includes('sniff') || !after.wilted.length || !after.wilted.every(Boolean)) throw new Error(`the sniff opened but its moment or its wilting did not: ${JSON.stringify(after)}`);
    if (!(after.why.turned >= 1) || after.why.find_sniff !== 1) throw new Error(`a rival rose hopped, and the sniff, did not lean the land: ${JSON.stringify(after.why)}`);
  }],
  ['the bloom garden (a trial): in Chapter Eleven his scheme opens bane roses, never in the way through, and the sniff needs no stream', async (page) => {
    await page.setViewport(1200, 900);
    // Off, as every trial starts: his scheme opens nothing. (Cards never pause here: a first meeting in Chapter Eleven
    // used to open a card now and then, stop the clock, and leave his first beat unplayed.)
    await seed(page, { 'lore.pie.v1': { ...PLAYER, reached: 12, view: { ...PLAYER.view, cardPace: 'quiet' } } });
    await page.goto('/pie/?chapter=11');
    await page.waitFor(`window.__pieTest && document.querySelector('[data-pie-card-action]')`);
    await page.ev(`document.querySelector('[data-pie-card-action]').click()`);
    await page.waitFor(`window.__pieTest.state === 'running'`);
    await page.ev(`setInterval(() => { const r = window.__pieTest.run; if (r) { r.wobble = 0; r.unkept = 5; } }, 100)`);
    await page.ev(`window.__pieTest.scheme()`);
    await new Promise((r) => setTimeout(r, 2600));
    if (await page.ev(`window.__pieTest.run.things.some((x) => x.bloom)`)) throw new Error('the bloom garden opened roses with its trial off');
    await page.goto('/pie/?chapter=11&try=bloom-garden');
    await page.waitFor(`window.__pieTest && document.querySelector('[data-pie-card-action]')`);
    await page.ev(`document.querySelector('[data-pie-card-action]').click()`);
    await page.waitFor(`window.__pieTest.state === 'running'`);
    await page.ev(`setInterval(() => { const r = window.__pieTest.run; if (r) { r.wobble = 0; r.unkept = 5; } }, 100)`);
    await page.ev(`window.__pieTest.scheme()`);
    await page.waitFor(`window.__pieTest.state !== 'running' || window.__pieTest.run.things.some((x) => x.kind === 'banerose' && x.bloom)`, { timeoutMs: 15000 });
    const clock = await page.ev(`window.__pieTest.state`);
    if (clock !== 'running') throw new Error(`the clock stopped before his first beat (${clock})`);
    const roses = await page.ev(`window.__pieTest.run.things.filter((x) => x.bloom).map((x) => ({ lane: x.lane, safe: x.wayWas, rival: Boolean(x.rival) }))`);
    if (roses.some((/** @type {{ lane: number, safe: number, rival: boolean }} */ r) => r.lane === r.safe || r.rival)) throw new Error(`a bloom rose opened in the way through, or came as a rival's: ${JSON.stringify(roses)}`);
    // Hopped (one brought under the carrier in the hang, as steering would), then his switch thrown: the sniff, unstreamed.
    await page.ev(`(() => { const r = window.__pieTest.run; r.unkept = 0; window.__pieTest.jump(); })()`);
    await page.waitFor(`window.__pieTest.run.jumpT > 0 && window.__pieTest.run.jumpT < 0.42`, { timeoutMs: 3000 });
    // Held under the carrier through the hang, not placed once: on a loaded machine a frame can be long enough for a
    // rose placed once to fall past the hop window between two frames.
    await page.ev(`(() => { const t = window.__pieTest; const rose = t.run.things.find((x) => x.bloom && !x.cleared); const pin = setInterval(() => { const r = t.run; if (!r || rose.cleared || !(r.jumpT > 0)) { clearInterval(pin); return; } Object.assign(rose, { x: r.x, home: r.x, lane: r.lane, y: r.y }); }, 10); })()`);
    await page.waitFor(`window.__pieTest.run.things.some((x) => x.bloom && x.cleared)`, { timeoutMs: 3000 });
    await page.ev(`(() => { const r = window.__pieTest.run; r.things.push({ kind: 'switch', x: r.x, home: r.x, lane: r.lane, y: r.y - 6, w: 26, h: 26, fatal: false, born: r.t }); })()`);
    await page.waitFor(`JSON.parse(localStorage.getItem('lore.pie.finds.v1') || '{}').sniff`, { timeoutMs: 5000 });
    await page.waitFor(`JSON.parse(localStorage.getItem('lore.almanac.v1') || '{}')['pressed-rose']`, { timeoutMs: 6000 });
    const deeds = await page.ev(`JSON.parse(localStorage.getItem('lore.pie.deeds.v1') || '{}')`);
    if (deeds[11]?.find_sniff !== 1) throw new Error(`the sniff was not kept on Chapter Eleven: ${JSON.stringify(deeds)}`);
  }],
  ['each leg plays its chapter (a trial): nothing before the book names it, a shape like the chapter, no scheme after his turn, no Egg after the shell; off, as it was', async (page) => {
    await page.setViewport(1200, 900);
    // A regular who has met everything, him included: what was met must not reopen what a tuned leg holds back.
    const REGULAR = { ...PLAYER, reached: 15, met: ['bane', 'boon', 'throne', 'bread_neighbor', 'wasps', 'banner', 'clerk', 'pigeon', 'snail', 'post', 'pane', 'spool', 'beaver'], view: { ...PLAYER.view, cardPace: 'quiet' } };
    const TUNED = { cohort: 'returning', choices: { 'chapter-tuned': 'on' }, tried: [], resolved: { 'chapter-tuned': 'on' } };
    /** Start a carry at a chapter, once its level lines are read. @param {number} n */
    const start = async (n) => {
      await page.goto(`/pie/?chapter=${n}`);
      await page.waitFor(`window.__pieTest && document.querySelector('[data-pie-card-action]')`);
      await page.ev(`document.querySelector('[data-pie-card-action]').click()`);
      await page.waitFor(`window.__pieTest.state === 'running' && Boolean(window.__pieTest.levels.levels[${n}]?.leg)`);
      await page.ev(`setInterval(() => { const r = window.__pieTest.run; if (r) r.wobble = 0; }, 100)`);
    };
    /** Enter a chapter mid-carry and wait for its leg. @param {number} n */
    const enter = async (n) => {
      await page.ev(`window.__pieTest.enterChapter(${n}, { closed: 'carried', note: '' })`);
      await page.waitFor(`window.__pieTest.run.chapter === ${n} && window.__pieTest.run.leg?.n === ${n}`, { timeoutMs: 6000 });
    };
    const EARLY = ['throne', 'bread_neighbor', 'wasps', 'banner', 'clerk', 'pigeon', 'snail', 'post', 'pane', 'spool', 'beaver', 'table'];
    /* Eighty rows of the leg in hand: every kind they bring, and any whose line meets it in a later leg. */
    const MEETS = `(() => { const lv = window.__pieTest.levels.levels; const at = {}; Object.keys(lv).map(Number).sort((a, b) => a - b).forEach((k) => (lv[k].leg?.meets || []).forEach((kind) => { if (!(kind in at)) at[kind] = k; })); return at; })()`;
    /** @param {number} n */
    const rowsAt = (n) => page.ev(`(() => { const t = window.__pieTest; const r = t.run; const at = ${MEETS}; const seen = new Set(); for (let i = 0; i < 80; i += 1) { r.breath = 0; r.rows = 9; const before = r.things.length; t.spawnRow(); r.things.slice(before).forEach((x) => seen.add(x.kind)); r.things = r.things.slice(0, before); } return { seen: [...seen], early: [...seen].filter((k) => (at[k] || 0) > ${n}) }; })()`);

    await seed(page, { 'lore.switches.v1': TUNED, 'lore.pie.v1': REGULAR });
    await start(12);
    // After his turn, called straight (as the bane shelf's chain and a passage that names him call him), he does not come.
    await page.ev(`window.__pieTest.scheme()`);
    const called = await page.ev(`({ bane: Boolean(window.__pieTest.run.bane), allowed: window.__pieTest.allowed('bane') })`);
    if (called.bane || called.allowed) throw new Error(`Mr. BaneWAP schemes in Chapter Twelve, after his turn: ${JSON.stringify(called)}`);
    // The presence timer falling to him: the moment stays quiet, and the clock goes on.
    const t0 = await page.ev(`window.__pieTest.run.t`);
    await page.ev(`(() => { const r = window.__pieTest.run; r.boon = null; r.bane = null; r.lastPresence = 'boon'; r.mimeFlourAt = -99; r.rivalCall = false; r.nextPresence = 0; })()`);
    await page.waitFor(`window.__pieTest.run.t > ${t0} + 1.5`, { timeoutMs: 8000 });
    const timer = await page.ev(`({ bane: Boolean(window.__pieTest.run.bane), boon: Boolean(window.__pieTest.run.boon), next: window.__pieTest.run.nextPresence })`);
    if (timer.bane || timer.boon || !(timer.next > 0)) throw new Error(`the presence timer, falling to him after his turn: ${JSON.stringify(timer)}`);
    // ...and the next moment is Mr. BoonWAP's, as it would have been: the quiet does not swallow every turn after it.
    await page.ev(`window.__pieTest.run.nextPresence = 0`);
    await page.waitFor(`Boolean(window.__pieTest.run.boon)`, { timeoutMs: 4000 });
    await page.ev(`window.__pieTest.run.boon = null`);
    // Every leg, in its own place: nothing comes down it that its line meets later, for a regular who has met it all.
    for (let n = 1; n <= 15; n += 1) {
      await enter(n);
      const leg = await rowsAt(n);
      if (leg.early.length) throw new Error(`leg ${n}, tuned, brought in ${leg.early.join(', ')} before the leg that meets them: ${JSON.stringify(leg.seen)}`);
    }
    // Friday in Fourteen arrives with everyone the book has by then: the feast clerks wait for Fifteen.
    await enter(14);
    await page.ev(`(() => { const t = window.__pieTest; const r = t.run; r.legStart -= (0.9 - t.progress()) * r.legLength; })()`);
    await page.waitFor(`window.__pieTest.run.friday === true`, { timeoutMs: 6000 });
    const friday = await page.ev(`window.__pieTest.run.things.map((x) => x.kind)`);
    if (friday.includes('clerk') || !friday.includes('bread_neighbor')) throw new Error(`Friday's row, tuned: ${JSON.stringify(friday)}`);
    // Leg Four, for a regular who has met them all: the rented court's things and Bonk City's wait for their chapters.
    await enter(4);
    // The boon shelf's chain calls him straight: before Bonk City, a tuned leg keeps him out.
    await page.ev(`(() => { const t = window.__pieTest; t.run.boon = null; t.run.bane = null; t.actOutChain({ shelf: 'boon', line: '', says: 'court', complete: false }); })()`);
    if (await page.ev(`Boolean(window.__pieTest.run.boon)`)) throw new Error('the boon chain brought Mr. BoonWAP into leg Four');
    const four = { kinds: (await rowsAt(4)).seen, throne: await page.ev(`window.__pieTest.allowed('throne')`), chair: await page.ev(`window.__pieTest.allowed('chair')`), bane: await page.ev(`window.__pieTest.allowed('bane')`), boon: await page.ev(`window.__pieTest.allowed('boon')`) };
    if (four.kinds.some((/** @type {string} */ k) => EARLY.includes(k)) || four.throne || !four.chair || !four.bane || four.boon) throw new Error(`leg Four, tuned: ${JSON.stringify(four)}`);
    // Its own mix (&kinds: the bane-side chair, the hill's stones): no chair comes down the rented court's mix.
    if (!four.kinds.includes('chair')) throw new Error(`leg Four did not keep its own mix: ${JSON.stringify(four.kinds)}`);
    // Chapter Eleven peaks first: its leg is tautest at the start and slack at the end.
    await enter(11);
    const shape = await page.ev(`(() => { const t = window.__pieTest; const r = t.run; const at = (p) => { r.legStart -= (p - t.progress()) * r.legLength; return t.tension(); }; return { start: at(0.02), end: at(0.97) }; })()`);
    if (!(shape.start > 0.8 && shape.end < 0.35)) throw new Error(`Chapter Eleven's leg does not fall as the chapter does: ${JSON.stringify(shape)}`);
    // The shell is left empty in Thirteen: the Egg is not passed in Fourteen, and the Thursday still keeps people out.
    // (Friday, forced above, is kept for the carry: a carry meets the Thursday once, so it is set back for this look.)
    await enter(14);
    const fourteen = await page.ev(`(window.__pieTest.run.friday = false, { egg: Number.isFinite(window.__pieTest.run.eggAt), clown: window.__pieTest.allowed('clown') })`);
    if (fourteen.egg || fourteen.clown) throw new Error(`leg Fourteen, tuned: ${JSON.stringify(fourteen)}`);

    // Off, for the same regular: his scheme, the court's things, the build every leg had and the Thursday, as they were.
    await seed(page, { 'lore.switches.v1': { cohort: 'returning', choices: {}, tried: [], resolved: {} }, 'lore.pie.v1': REGULAR });
    await start(12);
    await page.ev(`window.__pieTest.scheme()`);
    if (!(await page.ev(`Boolean(window.__pieTest.run.bane)`))) throw new Error('with the trial off, Mr. BaneWAP no longer schemes in Chapter Twelve');
    await page.ev(`window.__pieTest.run.bane = null`);
    await enter(4);
    const off = { throne: await page.ev(`window.__pieTest.allowed('throne')`), flat: await page.ev(`Math.abs(window.__pieTest.tension() - window.__pieTest.progress()) < 1e-9`) };
    await enter(14);
    const offThursday = await page.ev(`window.__pieTest.allowed('clown')`);
    if (!off.throne || !off.flat || offThursday) throw new Error(`with the trial off: ${JSON.stringify({ ...off, clownOnThursday: offThursday })}`);
  }],
  ['an indexed chapter score retunes the active carry and a duplicate leaves that score in place', async (page) => {
    await seed(page, { 'lore.pie.v1': { ...PLAYER, reached: 16 } });
    await page.goto('/pie/?chapter=16');
    await page.waitFor(`window.__pieTest?.levels.levels[16] && document.querySelector('[data-pie-card-action]')`);
    await page.ev(`document.querySelector('[data-pie-card-action]').click()`);
    await page.waitFor(`window.__pieTest.state === 'running' && window.__pieTest.run?.chapter === 16`);

    const result = await page.ev(`(() => {
      const game = window.__pieTest;
      const send = (source) => {
        const detail = { path: '/.spw/runtime/pie-levels.spw', source, whole: true, taken: [], kept: [] };
        window.dispatchEvent(new CustomEvent('lore:spw-surface', { detail }));
        return detail;
      };
      const head = '^chapter[16]{';
      const original = game.levels.text;
      const revised = original.replace(head + '\\n    %tempo[104]', head + '\\n    %tempo[101]');
      const accepted = send(revised);
      const tempo = game.tempo;
      const repeated = revised.replace(head, '*ch16{ %tempo[97] }\\n  ' + head);
      const rejected = send(repeated);
      return { accepted: accepted.taken, rejected: rejected.kept, tempo, after: game.tempo };
    })()`);
    if (result.tempo !== 101 || result.after !== 101 ||
      !result.accepted.includes('the chapter levels') || !result.rejected.includes('the chapter levels')) {
      throw new Error(`the saved chapter score did not hold: ${JSON.stringify(result)}`);
    }
  }],
  ['carried by a dolphin, the pie still takes its donuts and roses, and still passes what would knock it', async (page) => {
    // Unkept used to pass everything, so a Ring Tide dolphin carried the pie straight past the tide's own donuts.
    await page.setViewport(1200, 900);
    await seed(page, { 'lore.pie.v1': PLAYER });
    await page.goto('/pie/?chapter=1&live');
    await page.waitFor(`window.__pieTest && document.querySelector('[data-pie-card-action]')`);
    await page.ev(`document.querySelector('[data-pie-card-action]').click()`);
    await page.waitFor(`window.__pieTest.state === 'running'`);
    await page.ev(`setInterval(() => { const r = window.__pieTest.run; if (r) { r.wobble = 0; r.unkept = 5; } }, 50)`);
    await page.ev(`(() => { const r = window.__pieTest.run; r.things = r.things.filter((x) => x.y < 0 && !x.fatal); const at = { x: r.x, home: r.x, lane: r.lane, born: r.t }; r.things.push({ ...at, kind: 'donut', y: r.y - 6, w: 24, h: 22, fatal: false }, { ...at, kind: 'boonrose', y: r.y - 40, w: 26, h: 24, fatal: false }, { ...at, kind: 'stone', y: r.y - 80, w: 30, h: 24, fatal: true }); })()`);
    await page.waitFor(`window.__pieTest.run.donuts >= 1 && (window.__pieTest.run.deeds || []).some((d) => d.kind === 'boonrose')`, { timeoutMs: 6000 });
    await page.waitFor(`window.__pieTest.run.things.some((x) => x.kind === 'stone' && x.passed) || !window.__pieTest.run.things.some((x) => x.kind === 'stone')`, { timeoutMs: 6000 });
    const after = await page.ev(`({ state: window.__pieTest.state, knocked: window.__pieTest.run.things.some((x) => x.kind === 'stone' && x.knocked), why: window.__pieTest.run.leanWhy || {} })`);
    if (after.state !== 'running' || after.knocked || after.why.knocked) throw new Error(`unkept, a stone still knocked the pie: ${JSON.stringify(after)}`);
  }],
  ['a ring is drawn: the widening circle round a catch, a gift or a find shows on the canvas', async (page) => {
    // No ring was ever drawn (its radius was read from fields no ring has), and nothing noticed, since a ring changes no state.
    await page.setViewport(1200, 900);
    await seed(page, { 'lore.pie.v1': PLAYER });
    await page.goto('/pie/?chapter=1');
    await page.waitFor(`window.__pieTest && document.querySelector('[data-pie-card-action]')`);
    await page.ev(`document.querySelector('[data-pie-card-action]').click()`);
    await page.waitFor(`window.__pieTest.state === 'running'`);
    const green = `(() => { const c = document.querySelector('.pie-screen canvas'); const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i + 1] > d[i] + 45 && d[i + 1] > d[i + 2] + 45) n += 1; return n; })()`;
    const before = await page.ev(green);
    await page.ev(`window.__pieTest.ring(180, 260, 60, '#00ff00', 2)`);
    await new Promise((r) => setTimeout(r, 300));
    const after = await page.ev(green);
    if (!(after > before + 40)) throw new Error(`a ring was spawned and not drawn: ${before} green pixels before, ${after} after`);
  }],
  ['Boof offers a short exchange and an optional next line', async (page) => {
    await page.setViewport(1200, 900);
    await seed(page, { 'lore.pie.v1': PLAYER });
    await page.goto('/pie/?chapter=1');
    await page.waitFor(`window.__pieTest && document.querySelector('[data-pie-card-action]')`);
    await page.ev(`document.querySelector('[data-pie-card-action]').click()`);
    await page.waitFor(`window.__pieTest.state === 'running'`);
    await page.ev(`(() => { const run = window.__pieTest.run; run.boofIn = 1000; run.boof = { x: run.x, y: run.y - 10, vx: 0, touched: false }; })()`);
    await page.waitFor(`document.querySelector('[data-pie-episodes-list] .pie-episode-choice')`);
    const opening = await page.ev(`document.querySelector('[data-pie-episodes-list] .pie-episode-line').textContent`);
    if (!opening.includes('Do we have to hurry?')) throw new Error(`unexpected opening exchange: ${opening}`);
    await page.ev(`document.querySelector('[data-pie-episodes-list] .pie-episode-choice').click()`);
    await page.waitFor(`document.querySelector('[data-pie-episodes-list] .pie-episode-continuation')`);
    const continuation = await page.ev(`document.querySelector('[data-pie-episodes-list] .pie-episode-continuation').textContent`);
    if (!continuation.includes('thaw comes with us')) throw new Error(`unexpected continuation: ${continuation}`);
  }],
  ['a Chapter 20 recipe keeps its first bake, answers in story, and completes the ledger', async (page) => {
    await page.setViewport(1200, 900);
    const switches = { cohort: 'returning', choices: { reactions: 'on' }, tried: [], resolved: { reactions: 'on' } };
    const found = {
      warm: { chapter: 1, at: '2026-12-01' },
      thin: { chapter: 1, at: '2026-12-02' }
    };
    await seed(page, { 'lore.pie.v1': PLAYER, 'lore.switches.v1': switches, 'lore.pie.recipes.v1': found });
    await page.goto('/pie/?chapter=20');
    await page.waitFor(`window.__pieTest && document.querySelector('[data-pie-card-action]')`);
    await page.ev(`document.querySelector('[data-pie-card-action]').click()`);
    await page.waitFor(`window.__pieTest.state === 'running'`);
    await page.ev(`(() => { const r = window.__pieTest.run; r.aura = 0.24; r.filling = 0.3; window.__pieTest.bakeRecipe('tidal_brine', 3, 'a sweet-salt fold'); })()`);
    await page.waitFor(`JSON.parse(localStorage.getItem('lore.unlocks.v1') || '{}').kept?.recipe_ledger`, { timeoutMs: 10000 });
    const baked = await page.ev(`(() => { const r = window.__pieTest.run; const book = JSON.parse(localStorage.getItem('lore.pie.recipes.v1') || '{}'); const unlocks = JSON.parse(localStorage.getItem('lore.unlocks.v1') || '{}'); return { recipe: r.recipe?.id, filling: r.filling, reaction: r.reacted?.['recipe:tidal_brine'], kept: book.tidal_brine, count: Object.keys(book).length, unlock: unlocks.kept?.recipe_ledger }; })()`);
    if (baked.recipe !== 'tidal_brine' || Math.abs(baked.filling - 0.36) > 0.001) throw new Error(`the chapter recipe did not leave its filling gift: ${JSON.stringify(baked)}`);
    if (baked.reaction !== 1 || baked.kept?.chapter !== 20 || baked.count !== 3 || !baked.unlock) throw new Error(`the first bake was not storied and unlocked: ${JSON.stringify(baked)}`);
    await setupAt(page, 'cast');
    const ledger = await page.ev(`(() => { const shelf = document.querySelector('.pie-setup-recipe-ledger'); return { text: shelf?.textContent || '', open: shelf?.querySelector('details')?.open, found: shelf?.textContent.includes('Found in Chapter 20'), recipe: [...(shelf?.querySelectorAll('li') || [])].some((li) => li.textContent.includes('Third-Chime Brine Tart') && li.textContent.includes('canal tide')) }; })()`);
    if (!ledger.open || !ledger.found || !ledger.recipe) throw new Error(`the unlocked chapter ledger is incomplete: ${JSON.stringify(ledger)}`);
  }],
  ['Kinetic Grammar gives Boof the call and the carrier the answer unless motion is reduced', async (page) => {
    await seed(page, { 'lore.pie.v1': { ...PLAYER, view: { ...PLAYER.view, music: 'kinetic', zen: false } } });
    for (const value of ['no-preference', 'reduce']) {
      await page.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value }] });
      await page.goto('/pie/?chapter=1');
      await page.waitFor(`window.__pieTest && document.querySelector('[data-pie-card-action]')`);
      await page.ev(`document.querySelector('[data-pie-card-action]').click()`);
      await page.waitFor(`__pieTest.state === 'running'`);
      const pose = await page.ev(`(() => {
        const t = __pieTest, r = t.run;
        r.boof = { x: 1, y: 100, vx: 65, touched: false };
        const moves = new Set();
        for (let i = 0; i < 100; i++) {
          r.things = [];
          t.tick(1 / 60);
          if (r.exchangePose?.bound > 0.1) moves.add('call');
          if (r.exchangePose?.bob < -0.1) moves.add('answer');
        }
        return [r.exchange?.who, ...moves].join('/');
      })()`);
      if (pose !== (value === 'reduce' ? 'boof' : 'boof/call/answer')) throw new Error(value + ' ' + pose);
    }
    await page.send('Emulation.setEmulatedMedia', { features: [] });
  }],
  ['Kinetic Grammar persists and renders each solo on the lane clock', async (page) => {
    await seed(page, { 'lore.pie.v1': PLAYER });
    await page.goto('/pie/');
    await setupAt(page, 'music');
    await page.ev(`document.querySelector('[data-key=music][data-value=kinetic]').click()`);
    await page.ev(`document.querySelector('[data-key=kineticSolo][data-value=lattice]').click()`);
    await page.goto('/pie/');
    await setupAt(page, 'music');
    await page.waitFor(`document.querySelector('[data-key=kineticSolo][data-value=lattice][aria-pressed=true]')`);
    await page.ev(`Array.from(document.querySelectorAll('button')).find(b => b.textContent.includes('Preview takes')).click()`);
    await page.waitFor(`document.body.textContent.includes('Two bars with turns')`);
    const peaks = await page.ev(`(async () => {
      const { createKinetic } = await import('/book/scripts/home/pie/audio/kinetic.mjs');
      const ctx = new OfflineAudioContext(2, 5 * 48000, 48000);
      const desk = createKinetic(ctx, ctx.destination);
      await desk.prepare();
      desk.sync(true);
      const motion = { speed: 200, lane: 1, wobble: 0, jumping: false, combo: 2 };
      desk.pulse([{ k: 0, in: 0 }], motion, {}, 100, 293.66);
      desk.sync(false);
      desk.sync(true);
      const voices = ['lattice', 'viscosity', 'refraction', 'suspension'];
      voices.forEach((kineticSolo, i) => desk.pulse([{ k: 28, in: 1 + i }], motion, { kineticSolo }, 100, 293.66));
      const samples = (await ctx.startRendering()).getChannelData(0);
      return [0,1,2,3,4].map(i => samples.slice(48000*i,48000*(i+1)).reduce((m,x) => Math.max(m,Math.abs(x)),0));
    })()`);
    if (peaks[0] || peaks.slice(1).some((/** @type {number} */ p) => !(p > 0.0001))) throw new Error(JSON.stringify(peaks));
  }],
  ['offline mix keeps signals clear, ducks repeated warnings and mutes every send', async (page) => {
    await page.goto('/pie/');
    const result = await page.ev(`(async () => {
      const { createMixer } = await import('/book/scripts/home/pie/audio/mixer.mjs');
      const ctx = new OfflineAudioContext(4, 48000, 48000);
      const merger = ctx.createChannelMerger(4);
      const master = ctx.createGain();
      merger.connect(master).connect(ctx.destination);
      const sinks = [0,1,2].map(i => {
        const node = ctx.createGain();
        node.connect(merger, 0, i);
        return node;
      });
      const levels = { master: 1, score: 1, effects: 0, signals: 1, ambience: 0, focus: 'strong' };
      const m = createMixer(ctx, { input: sinks[0], air: sinks[1], song: sinks[2], master }, levels);
      const source = ctx.createConstantSource();
      source.offset.value = 0.25;
      source.connect(m.channels.score.input);
      source.connect(m.channels.signals.air);
      source.connect(m.channels.effects.song);
      source.connect(m.channels.ambience.song);
      source.start();
      m.signal();
      m.signal();
      const buffer = await ctx.startRendering();
      return [0,1,2].map(i => [0,4800,47000].map(t => buffer.getChannelData(i)[t]));
    })()`);
    const [score, signal, silent] = result;
    if (!(score[0] > 0.2 && score[1] > 0.075 && score[1] < 0.09 && score[2] > 0.21)
      || signal.some((/** @type {number} */ v) => v !== score[0]) || silent.some(Boolean)) throw new Error(JSON.stringify(result));
  }],
  ['mixer preferences persist across sound presets and reloads', async (page) => {
    await seed(page, { 'lore.pie.v1': PLAYER });
    await page.goto('/pie/');
    await setupAt(page, 'music');
    const picks = { master: 0.75, score: 0.5, effects: 0, ambience: 0.25, signals: 1, focus: 'strong', menuSounds: 'soft' };
    for (const [key, value] of Object.entries(picks)) {
      await page.ev(`document.querySelector('.pie-setup-opt[data-key=${key}][data-value="${value}"]').click()`);
    }
    await page.ev(`document.querySelector('[data-cluster=storybook]').click()`);
    await page.goto('/pie/');
    await setupAt(page, 'music');
    for (const [key, value] of Object.entries(picks)) {
      if (!await page.ev(`!!document.querySelector('.pie-setup-opt[data-key=${key}][data-value="${value}"][aria-pressed=true]')`)) throw new Error(key);
    }
  }],
  ['pause reader recovers events and chapter text on a narrow screen', async (page) => {
    await page.setViewport(360, 740);
    await seed(page, { 'lore.pie.v1': { ...PLAYER, view: { ...PLAYER.view, zen: false, narration: 'pause' } } });
    await page.goto('/pie/?chapter=15');
    await page.waitFor(`window.__pieTest?.levels.raincheck && document.querySelector('[data-pie-card-action]')`);
    await page.ev(`document.querySelector('[data-pie-card-action]').click()`);
    await page.waitFor(`__pieTest.state === 'running' && __pieTest.run.passages.length`);
    const got = await page.ev(`(() => {
      const t = __pieTest, r = t.run;
      for (const kind of ['clerk', 'bread_neighbor']) {
        const target = t.makeThing(kind, r.lane);
        target.y = r.y - 80;
        r.things = [target];
        t.flySlice({ x: target.x, y: target.y, t: 0, vx: 0, vy: -1, reach: 100, ramped: new Set() }, 0);
      }
      document.querySelector('[data-pie-pause]').click();
      const panel = document.querySelector('.pie-reread');
      const [passages, events, prev, next] = panel.querySelectorAll('button');
      const answer = panel.textContent.includes('half as far');
      // The first trade can also teach a pantry or neighbour rule between these events.
      for (let i = 0; i < 12 && !prev.disabled && !panel.textContent.includes('woman with the loaf'); i++) prev.click();
      const before = panel.textContent.includes('woman with the loaf');
      passages.click();
      const link = panel.querySelector('a').pathname;
      const prose = panel.querySelector('p').textContent === r.passages.at(-1).text;
      events.click();
      const restored = panel.textContent.includes('woman with the loaf');
      for (let i = 0; i < 12 && !next.disabled; i++) next.click();
      const card = panel.parentElement;
      const fits = card.scrollWidth <= card.clientWidth + 1 && panel.textContent.includes('half as far');
      document.querySelector('[data-pie-card-action]').click();
      return { answer, before, restored, prose, fits, link, resumed: !panel.isConnected && t.state === 'running' };
    })()`);
    if (!Object.values(got).every(Boolean) || !got.link.includes('/chapter/15/')) throw new Error(JSON.stringify(got));
  }],
  ['a chapter tune can be read with sound off', async (page) => {
    await page.setViewport(1200, 900);
    await seed(page, { 'lore.pie.v1': { ...PLAYER, sound: false } });
    await page.goto('/pie/');
    await page.waitFor(`window.__pieTest?.levels?.levels?.[1]?.development?.length === 8`);
    await setupAt(page, 'music');
    await page.waitFor(`Array.from(document.querySelectorAll('.pie-setup-exchange > summary')).some((s) => s.textContent.includes('How this chapter'))`);
    const forms = await page.ev(`(() => {
      const summary = Array.from(document.querySelectorAll('.pie-setup-exchange > summary')).find((s) => s.textContent.includes('How this chapter'));
      summary.parentElement.open = true;
      return Array.from(summary.parentElement.querySelectorAll('li'), (item) => item.textContent);
    })()`);
    if (forms.length !== 8 || forms[0] !== 'The original phrase' || !forms[7].includes('guiding note')) throw new Error(`chapter tune did not explain its development: ${JSON.stringify(forms)}`);
  }],
  ['setup menu names what the open chapter is for', async (page) => {
    await page.setViewport(390, 800, { mobile: true });
    await page.goto('/pie/');
    await page.waitFor(`document.querySelector('[data-pie-setup-toggle]')`);
    await page.ev(`document.querySelector('[data-pie-setup-toggle]').click()`);
    await page.waitFor(`document.querySelector('.pie-setup-chapter-says')?.textContent.includes('sit')`);
    const said = await page.ev(`(() => {
      document.querySelector('.pie-setup-chapter[data-chapter=room]').click();
      return document.querySelector('.pie-setup-chapter-says').textContent;
    })()`);
    if (!said.includes('looks and sounds')) throw new Error(said);
  }],
  ['sounds are chosen by ear and written on the board line: a feel, a WAP, a step and a warning', async (page) => {
    await page.setViewport(1200, 900);
    await seed(page, { 'lore.pie.v1': { ...PLAYER, sound: true } });
    await page.goto('/pie/');
    await setupAt(page, 'music');
    const chosen = [['feel', 'jazz'], ['wap', 'cream'], ['steps', 'tiptoe'], ['cues', 'shaped']];
    for (const [key, value] of chosen) {
      await page.waitFor(`document.querySelector('.pie-setup-opt[data-key=${key}][data-value=${value}]')`, { timeoutMs: 3000 });
      await page.ev(`document.querySelector('.pie-setup-opt[data-key=${key}][data-value=${value}]').click()`);
    }
    await page.ev(`document.querySelector('[data-key=swing][data-value=deep]').click()`);
    await page.ev(`document.querySelector('[data-key=glow][data-value=beat]').click()`);
    await page.waitFor(`document.querySelector('.pie-setup-rhythm').textContent.includes('67% swing') && document.querySelectorAll('.pie-setup-beat[data-glow=on] i.is-lit').length === 4`);
    await page.ev(`(() => {
      const dial = document.querySelector('input[data-dial=jazz_lean]');
      dial.closest('details').open = true;
      dial.value = '0';
      dial.dispatchEvent(new Event('input', { bubbles: true }));
    })()`);
    await page.waitFor(`document.querySelectorAll('.pie-setup-beat[data-glow=on]').length === 4 && !document.querySelector('.pie-setup-beat i.is-lit')`);
    await page.ev(`document.querySelector('[data-key=glow][data-value=bar]').click()`);
    await page.waitFor(`document.querySelectorAll('.pie-setup-beat[data-glow=on]').length === 1`);
    const kept = await page.ev(`JSON.parse(localStorage.getItem('lore.pie.v1') || '{}').view || {}`);
    if (chosen.some(([key, value]) => kept[key] !== value)) throw new Error(`the sounds chosen were not kept: ${JSON.stringify(kept)}`);
    await setupAt(page, 'layouts');
    await page.waitFor(`document.querySelector('.pie-setup-board-line')`, { timeoutMs: 3000 });
    const line = await page.ev(`document.querySelector('.pie-setup-board-line').textContent`);
    if (!chosen.every(([key, value]) => line.includes(`=${key}[${value}]`))) throw new Error(`the board line does not say the sounds chosen: ${line}`);
    // Said by ear in the names of its parts (the workbench's spokenLine), once the parser has loaded.
    await page.waitFor(`/^The board line: /.test(document.querySelector('.pie-setup-board-line')?.getAttribute('aria-label') || '')`, { timeoutMs: 8000 });
  }],
  ['Setup can be walked end to end on a phone by its steps, a swipe goes back, and it opens where it was left', async (page) => {
    await page.setViewport(390, 844, { mobile: true });
    await seed(page, { 'lore.pie.v1': PLAYER });
    await page.goto('/pie/');
    await page.waitFor(`document.querySelector('[data-pie-setup-toggle]')`);
    await page.ev(`document.querySelector('[data-pie-setup-toggle]').click()`);
    await page.waitFor(`document.querySelector('.pie-setup-steps')`);
    // Every chapter's sections fit the phone's width with their words showing; no row scrolls sideways, and there is no dropdown.
    const tabs = await page.ev(`(() => {
      const s = document.querySelector('[data-pie-setup]');
      const fits = (pane) => pane.scrollWidth <= pane.clientWidth + 1;
      let count = 0;
      let labels = true;
      let overflow = !fits(s.querySelector('.pie-setup-chapters'));
      const chapters = [...s.querySelectorAll('[data-chapter]')].map((c) => c.dataset.chapter);
      chapters.forEach((c) => {
        s.querySelector('[data-chapter=' + c + ']').click();
        const pane = s.querySelector('.pie-setup-tabs');
        if (!fits(pane)) overflow = true;
        [...pane.querySelectorAll('[role=tab]')].forEach((tab) => {
          count += 1;
          const b = tab.getBoundingClientRect();
          const label = tab.querySelector('.pie-setup-tab-words').getBoundingClientRect();
          if (!(b.width > 0 && label.width > 2 && label.height > 2)) labels = false;
        });
      });
      s.querySelector('[data-chapter=' + chapters[0] + ']').click();
      return { chapters: chapters.length, count, labels, overflow, dropdown: Boolean(document.querySelector('.pie-setup-jump')), first: s.querySelector('[aria-selected=true]')?.dataset.tab };
    })()`);
    if (tabs.chapters < 4 || tabs.count < 12 || !tabs.labels || tabs.overflow || tabs.dropdown) throw new Error(`Setup's phone tabs do not fit: ${JSON.stringify(tabs)}`);
    if (tabs.first !== 'layouts') throw new Error(`Setup's first chapter opened at ${tabs.first}, not its first section`);
    const walked = await page.ev(`(async () => { const seen = []; for (let i = 0; i < 24; i += 1) { const tab = document.querySelector('[data-pie-setup] [aria-selected=true]')?.dataset.tab; seen.push(tab); const next = document.querySelector('.pie-setup-step.is-on'); if (!next) break; next.click(); await new Promise((r) => setTimeout(r, 60)); } return seen; })()`);
    if (walked.length < 12 || walked[walked.length - 1] !== 'guide' || new Set(walked).size !== walked.length) throw new Error(`the steps did not walk Setup once through: ${walked.join(' > ')}`);
    const kept = await page.ev(`JSON.parse(localStorage.getItem('lore.pie.v1')).view.setupTab`);
    if (kept !== 'guide') throw new Error(`Setup did not keep where it was left (${kept})`);
    await page.ev(`document.querySelector('.pie-setup-close').click()`);
    await page.ev(`document.querySelector('[data-pie-setup-toggle]').click()`);
    await page.waitFor(`document.querySelector('[data-pie-setup] [aria-selected=true]')`);
    const reopened = await page.ev(`document.querySelector('[data-pie-setup] [aria-selected=true]').dataset.tab`);
    if (reopened !== 'guide') throw new Error(`Setup reopened at ${reopened}, not where it was left`);
    await setupAt(page, 'layouts');
    await page.waitFor(`document.querySelector('.pie-setup-board-line')`);
    const linked = await page.ev(`(() => {
      const selected = document.querySelector('.pie-setup-tab[aria-selected=true]');
      const panel = document.querySelector('.pie-setup-panel');
      return selected.dataset.tab === 'layouts' && panel.getAttribute('aria-labelledby') === selected.id;
    })()`);
    if (!linked) throw new Error('the selected Setup tab does not label its panel');
  }],
  ['game and music tuning is reachable on a phone, kept across a visit, and reset with Setup', async (page) => {
    await page.setViewport(390, 844, { mobile: true });
    await seed(page, { 'lore.pie.v1': { ...PLAYER, sound: true } });
    await page.goto('/pie/');
    await setupAt(page, 'tuning');
    await page.waitFor(`document.querySelector('.pie-setup-dial input[data-domain=arcs][data-dial=recovery_grace]')`);
    await page.ev(`(() => { const i = document.querySelector('input[data-domain=arcs][data-dial=recovery_grace]'); i.value = '1.4'; i.dispatchEvent(new Event('input', { bubbles: true })); })()`);
    const stored = await page.ev(`JSON.parse(localStorage.getItem('lore.pie.tuning.v1') || '{}').arcs?.recovery_grace`);
    if (stored !== 1.4) throw new Error(`game tuning was not stored (${stored})`);
    await page.goto('/pie/');
    await setupAt(page, 'tuning');
    await page.waitFor(`document.querySelector('input[data-domain=arcs][data-dial=recovery_grace]')`);
    const restored = await page.ev(`Number(document.querySelector('input[data-domain=arcs][data-dial=recovery_grace]').value)`);
    if (restored !== 1.4) throw new Error(`game tuning returned as ${restored}, not 1.4`);
    await page.ev(`document.querySelector('.pie-setup-reset').click()`);
    const reset = await page.ev(`localStorage.getItem('lore.pie.tuning.v1')`);
    if (reset !== null) throw new Error(`Reset left tuning behind: ${reset}`);
  }],
  ['a choice made in Setup is still there on the next visit, whichever row it is', async (page) => {
    // Rows added after the first ones were dropped on reload (kept in the page, lost from the record): voicing, swing, the ear.
    await page.setViewport(1200, 900);
    await seed(page, { 'lore.pie.v1': { ...PLAYER, sound: false } });
    await page.goto('/pie/');
    await setupAt(page, 'music');
    for (const [key, value] of [['voicing', 'velvet'], ['swing', 'deep'], ['ear', 'warm']]) {
      await page.ev(`document.querySelector('.pie-setup-opt[data-key=${key}][data-value=${value}]').click()`);
    }
    await setupAt(page, 'board');
    await page.ev(`document.querySelector('.pie-setup-ink[data-value=lantern]').click()`);
    await page.waitFor(`document.querySelector('.pie-voyage').dataset.boardInk === 'lantern'`);
    await setupAt(page, 'reading');
    await page.ev(`document.querySelector('.pie-setup-opt[data-key=flowLead][data-value="1.95"]').click()`);
    await page.goto('/pie/');
    await page.waitFor(`document.querySelector('[data-pie-setup-toggle]') && document.querySelector('.pie-voyage').dataset.boardInk === 'lantern'`);
    const kept = await page.ev(`(() => { const v = JSON.parse(localStorage.getItem('lore.pie.v1')).view; const voyage = document.querySelector('.pie-voyage'); return { voicing: v.voicing, swing: v.swing, ear: v.ear, ink: v.boardInk, lead: v.flowLead, leadShown: voyage.style.getPropertyValue('--flow-lead'), paper: getComputedStyle(voyage).getPropertyValue('--hub-paper').trim() }; })()`);
    if (kept.voicing !== 'velvet' || kept.swing !== 'deep' || kept.ear !== 'warm' || kept.ink !== 'lantern' || kept.lead !== 1.95) throw new Error(`choices were not kept across a visit: ${JSON.stringify(kept)}`);
    if (kept.leadShown !== '1.95' || kept.paper !== '#131a2b') throw new Error(`kept choices were not applied on the next visit: ${JSON.stringify(kept)}`);
    // Where Setup was left is kept too, and the ledger says what is not the book's.
    await setupAt(page, 'yours');
    const ledger = await page.ev(`[...document.querySelectorAll('.pie-setup-ledger [data-ledger]')].map((li) => li.dataset.ledger)`);
    for (const key of ['voicing', 'swing', 'ear', 'boardInk', 'flowLead']) if (!ledger.includes(key)) throw new Error(`the ledger does not list ${key}: ${ledger.join(', ')}`);
    await page.ev(`document.querySelector('.pie-setup-ledger [data-ledger=boardInk] .pie-setup-undo').click()`);
    await page.waitFor(`!document.querySelector('.pie-voyage').dataset.boardInk && !document.querySelector('.pie-setup-ledger [data-ledger=boardInk]')`);
  }],
  ['the find field finds a choice by a word in it, from any section, and the choice works from there', async (page) => {
    await page.setViewport(390, 844, { mobile: true });
    await seed(page, { 'lore.pie.v1': PLAYER });
    await page.goto('/pie/');
    await setupAt(page, 'layouts');
    const type = (/** @type {string} */ words) => page.ev(`(() => { const f = document.querySelector('.pie-setup-find'); f.focus(); f.value = ${JSON.stringify(words)}; f.dispatchEvent(new Event('input', { bubbles: true })); })()`);
    await type('lanterns');
    const found = await page.ev(`[...document.querySelectorAll('.pie-setup-panel [data-row]')].map((r) => r.dataset.row)`);
    if (!found.includes('boardHour')) throw new Error(`"lanterns" did not find the board's hour (found ${found.join(', ') || 'nothing'})`);
    await page.ev(`document.querySelector('.pie-setup-panel .pie-setup-opt[data-key=boardHour][data-value=night]').click()`);
    const after = await page.ev(`(() => ({ kept: JSON.parse(localStorage.getItem('lore.pie.v1')).view.boardHour, still: document.querySelector('.pie-setup-find').value, rows: document.querySelectorAll('.pie-setup-panel [data-row=boardHour]').length }))()`);
    if (after.kept !== 'night' || after.still !== 'lanterns' || after.rows !== 1) throw new Error(`a choice made from the find field did not hold, or lost the field: ${JSON.stringify(after)}`);
    await type('zzzz');
    if (!(await page.ev(`Boolean(document.querySelector('.pie-setup-found-none'))`))) throw new Error('a word nothing answers to did not say so');
    await type('');
    if (!(await page.ev(`document.querySelector('[data-pie-setup] [data-tab=layouts][aria-selected=true]') && Boolean(document.querySelector('.pie-setup-layouts'))`))) throw new Error('clearing the find field did not return to the section that was open');
  }],
  ['the hat goes to whoever Setup gives it to, stays when told to, and moves every chapter when told to', async (page) => {
    await page.setViewport(1200, 900);
    await seed(page, { 'lore.pie.v1': { ...PLAYER, view: { ...PLAYER.view, carrier: 'porter', hat: 'stays' } } });
    await page.goto('/pie/?chapter=1');
    await page.waitFor(`window.__pieTest && document.querySelector('[data-pie-card-action]')`);
    await page.ev(`document.querySelector('[data-pie-card-action]').click()`);
    await page.waitFor(`__pieTest.state === 'running' && __pieTest.run`);
    const stayed = await page.ev(`(() => { const t = __pieTest; const seen = [t.run.carrier.id]; for (let i = 0; i < 6; i += 1) { t.closeLeg(); t.enterChapter(t.run.chapter + 1, { closed: 'carried', note: '' }); seen.push(t.run.carrier.id); } return seen; })()`);
    if (stayed.some((/** @type {string} */ id) => id !== 'porter')) throw new Error(`the porter was given the hat to keep, and it went ${stayed.join(' > ')}`);
    // Seeded from another page: a carry still running writes its own record back as it is left.
    await seed(page, { 'lore.pie.v1': { ...PLAYER, view: { ...PLAYER.view, carrier: 'lot', hat: 'turns' } } });
    await page.goto('/pie/?chapter=1');
    await page.waitFor(`window.__pieTest && document.querySelector('[data-pie-card-action]')`);
    await page.ev(`document.querySelector('[data-pie-card-action]').click()`);
    await page.waitFor(`__pieTest.state === 'running' && __pieTest.run`);
    const turned = await page.ev(`(() => { const t = __pieTest; const seen = [t.run.carrier.id]; for (let i = 0; i < 5; i += 1) { t.closeLeg(); t.enterChapter(t.run.chapter + 1, { closed: 'carried', note: '' }); seen.push(t.run.carrier.id); } return seen; })()`);
    if (turned.some((/** @type {string} */ id, /** @type {number} */ i) => i > 0 && id === turned[i - 1])) throw new Error(`the hat was to move every chapter, and it went ${turned.join(' > ')}`);
  }],
  ['the board takes its hour from the passage beside it, and a chapter lays its name across the road', async (page) => {
    await page.setViewport(1200, 900);
    await seed(page, { 'lore.pie.v1': { ...PLAYER, view: { ...PLAYER.view, boardHour: 'passage', boardSill: 'named', boardEdge: 'dressed', boardTrack: 'ring' } } });
    await page.goto('/pie/?chapter=6');
    await page.waitFor(`window.__pieTest && document.querySelector('[data-pie-card-action]')`);
    await page.ev(`document.querySelector('[data-pie-card-action]').click()`);
    await page.waitFor(`__pieTest.state === 'running' && __pieTest.run?.leg`);
    const sill = await page.ev(`__pieTest.run.rules.find((r) => r.chapter === 6)?.title`);
    if (sill !== 'Forgiven into Glass') throw new Error(`Chapter Six laid no doorstep with its name (${sill})`);
    // Six opens on a sketched section: "deep blue dusk; every lantern along the winding alleys glows".
    await page.waitFor(`__pieTest.run.lastHour != null`, { timeoutMs: 15000 });
    const hour = await page.ev(`__pieTest.run.lastHour`);
    if (!(hour > 0.6 && hour < 0.9)) throw new Error(`Six's first sketched passage is dusk, and the board's hour came out ${hour}`);
    // The sky is not the place's plain light: its top has leaned toward the hour. Read from the canvas, top row, mid lane gap.
    await new Promise((r) => setTimeout(r, 2500));
    const said = await (async () => { await setupAt(page, 'board'); return page.ev(`document.querySelector('.pie-setup-hour')?.textContent || ''`); })();
    if (!/^Now: (dusk|twilight)/.test(said) || !/From the page/.test(said)) throw new Error(`Setup does not say the hour and the page it came from: ${said}`);
    const { exceptions } = page.problems();
    if (exceptions.length) throw new Error(`the dressed, lit board threw: ${JSON.stringify(exceptions).slice(0, 300)}`);
  }],
  ['the teal counter keeps the ink figure and the selected picture together', async (page) => {
    await page.setViewport(320, 800, { mobile: true });
    await page.goto('/#carry');
    await page.waitFor(`document.querySelector('#slice-1')?.checked`);
    const frames = await page.ev(`(() => {
      const counter = document.querySelector('.carry-figure');
      const visible = selector => getComputedStyle(counter.querySelector(selector)).display !== 'none';
      return [1, 2, 3, 4].every(i => {
        counter.querySelector('label[for=slice-' + i + ']').click();
        return visible('#slice-line-' + i) && visible('.carry-side') === (i === 2)
          && visible('.carry-slice') === (i === 4) && visible('.carry-hat')
          && counter.getBoundingClientRect().right <= innerWidth;
      });
    })()`);
    if (!frames) throw new Error('the picture lost its ink or slipped past the counter');
    await page.waitFor(`document.querySelector('#slice-line-4 img')?.naturalWidth > 0`);
  }],
  ['chapter cutouts switch coats, lift the paint and call a witness', async (page) => {
    await page.setViewport(390, 844, { mobile: true });
    await page.goto('/#chambers');
    await page.waitFor(`document.querySelector('[data-coat=jokes]')?.parentElement.hidden === false`);
    const coats = await page.ev(`(() => {
      const link = document.querySelector('.hub-chapter-list a[href="/book/chapter/18/"]');
      const log = link.querySelector('.hub-ch-log');
      const img = link.querySelector('img');
      const summary = log.textContent;
      document.querySelector('[data-coat=jokes]').click();
      const joke = log.textContent.includes('detective');
      document.querySelector('[data-coat=plates]').click();
      const original = img.src.endsWith('/thumbs/18.webp') && log.textContent === summary;
      document.querySelector('[data-coat=story]').click();
      return joke && original && img.src.endsWith('/cutouts/18.webp') && log.textContent === summary;
    })()`);
    if (!coats) throw new Error('the chapter picture and caption did not switch together');
    await page.goto('/folios/?cut=18#cutouts');
    await page.waitFor(`document.querySelector('#cutouts [data-over]')?.src.endsWith('/18.webp')`);
    const called = await page.ev(`(() => {
      const slider = document.querySelector('.cut-wipe input');
      slider.value = '100';
      slider.dispatchEvent(new Event('input'));
      if (slider.getAttribute('aria-valuetext') !== 'Original plate') return false;
      document.querySelector('#cutouts [data-call]').click();
      return location.search === '?cut=18&witness=1';
    })()`);
    if (!called) throw new Error('the witness did not take the stand');
    await page.goto('/folios/?cut=18&witness=1#cutouts');
    await page.waitFor(`document.querySelector('#cutouts [data-witness]')?.naturalWidth > 0`);
    const returned = await page.ev(`(() => {
      const cut = selector => document.querySelector('#cutouts ' + selector);
      if (cut('[data-witness]').hidden || !cut('[data-witness]').src.endsWith('/shoe.webp')) return false;
      cut('[data-call]').click();
      if (cut('[data-over]').hidden || !cut('[data-line]').textContent.includes('detective')) return false;
      cut('[data-next]').click();
      return location.search === '?cut=19' && cut('[data-read]').pathname === '/book/chapter/19/';
    })()`);
    if (!returned) throw new Error('the witness lost the reader’s place');
  }],
  ['the trope track groups the threads still to cross', async (page) => {
    await seed(page, { 'lore.pie.v1': PLAYER });
    await page.goto('/pie/');
    await page.waitFor(`window.__pieTest && document.querySelector('[data-pie-card-action]')`);
    await new Promise((resolve) => setTimeout(resolve, 600));
    await setupAt(page, 'tropes');
    await page.waitFor(`Array.from(document.querySelectorAll('.pie-setup-exchange > summary')).some((s) => s.textContent.includes('not yet crossed'))`);
    const result = await page.ev(`(() => {
      const summary = Array.from(document.querySelectorAll('.pie-setup-exchange > summary')).find((s) => s.textContent.includes('not yet crossed'));
      const details = summary.parentElement;
      const closed = !details.open;
      details.open = true;
      if (!details.querySelector('.trope-cut[href^="/folios/?cut="] img')) throw new Error('a named trope has no path to its cutout');
      return { closed, count: details.querySelectorAll('.pie-setup-trope').length, text: summary.textContent };
    })()`);
    if (!result.closed || result.count < 1 || !result.text.includes(String(result.count))) throw new Error(`the unexplored threads did not have their own fold: ${JSON.stringify(result)}`);
  }],
  ['a first visit gets the dressed board and no choice it did not make; a returning one keeps the plain board', async (page) => {
    await page.setViewport(1200, 900);
    await seed(page, {});
    await page.goto('/pie/?chapter=1');
    await page.waitFor(`window.__pieTest && document.querySelector('[data-pie-card-action]')`);
    const first = await page.ev(`(() => { const chips = [...document.querySelectorAll('.pie-card-mode')].map((b) => b.textContent.trim()); return chips; })()`);
    if (first.includes('Play')) throw new Error(`the start card says Play twice: ${first.join(' | ')}`);
    await page.ev(`document.querySelector('[data-pie-card-action]').click()`);
    await page.waitFor(`__pieTest.state === 'running' && __pieTest.run`);
    const t = await page.ev('__pieTest.run.t');
    // A first carry pauses on new cards; turn them as a reader would until the clock moves.
    await page.waitFor(`(() => { if (__pieTest.state !== 'running') document.querySelector('[data-pie-card-action]')?.click(); return __pieTest.run.t > ${t} + 0.5; })()`);
    await setupAt(page, 'yours');
    const yours = await page.ev(`[...document.querySelectorAll('.pie-setup-ledger [data-ledger]')].map((li) => li.dataset.ledger)`);
    for (const key of ['boardEdge', 'boardTrack', 'boardSill', 'boardHour', 'music', 'themes', 'cues', 'cardPace', 'panels', 'swipeUp']) {
      if (yours.includes(key)) throw new Error(`a first visit is told it chose ${key}`);
    }
    await page.ev(`document.querySelector('.pie-setup-reset').click()`);
    const reset = await page.ev(`(() => { const v = JSON.parse(localStorage.getItem('lore.pie.v1')).view; return [v.seat, v.boardEdge, v.boardTrack, v.boardSill, v.boardHour || 'place']; })()`);
    if (reset.join() !== 'new,dressed,ring,named,place') throw new Error(`Reset moved a new reader off their own book: ${reset}`);
    await seed(page, { 'lore.pie.v1': { best: 9, runs: 4, view: {}, sound: false, met: [], cards: [] } });
    await page.goto('/pie/');
    await setupAt(page, 'board');
    const was = await page.ev(`['boardHour', 'boardEdge', 'boardTrack', 'boardSill'].map((k) => document.querySelector('.pie-setup-opt[data-key=' + k + '][aria-pressed=true]')?.dataset.value)`);
    if (was.join() !== 'place,plain,line,rule') throw new Error(`a returning reader's board changed under them: ${was}`);
  }],
  ['a company dial says where the book keeps it, and names it only once crossed', async (page) => {
    await page.setViewport(1200, 900);
    await seed(page, { 'lore.pie.v1': PLAYER });
    await page.goto('/pie/');
    // The tropes load beside the game.
    await setupAt(page, 'challenge');
    await page.waitFor(`(() => { document.querySelector('[data-tab=challenge]').click(); return Boolean(document.querySelector('[data-row=clowns] .pie-setup-canon')); })()`);
    const unread = await page.ev(`document.querySelector('[data-row=clowns] .pie-setup-canon').textContent`);
    if (/WAP/.test(unread) || !/not crossed yet, first in Chapter 6/.test(unread)) throw new Error(`an uncrossed trope was named: ${unread}`);
    await page.ev(`localStorage.setItem('lore.tropes.v1', JSON.stringify({ wap: { crossed: { lanes: 3, read: 2, desk: 0 }, seen: 5 } }))`);
    await page.goto('/pie/');
    await setupAt(page, 'challenge');
    await page.waitFor(`(() => { document.querySelector('[data-tab=challenge]').click(); return /WAP:/.test(document.querySelector('[data-row=clowns] .pie-setup-canon')?.textContent || ''); })()`);
    const href = await page.ev(`document.querySelector('[data-row=clowns] .pie-setup-canon a').getAttribute('href')`);
    if (href !== '/book/chapter/06/') throw new Error(`the line does not lead to the chapter: ${href}`);
  }],
  ['the chapter’s creatures live at the sides of the road when asked for, all eight of Fourteen’s, and none when not', async (page) => {
    await page.setViewport(1200, 900);
    await seed(page, { 'lore.pie.v1': { ...PLAYER, view: { ...PLAYER.view, wildlife: 'teeming' } } });
    await page.goto('/pie/?chapter=14');
    await page.waitFor(`window.__pieTest && document.querySelector('[data-pie-card-action]')`);
    await page.ev(`document.querySelector('[data-pie-card-action]').click()`);
    await page.waitFor(`__pieTest.state === 'running' && __pieTest.run?.leg?.fauna`);
    const residents = await page.ev(`__pieTest.run.leg.fauna.length`);
    if (residents < 8) throw new Error(`Fourteen's leg holds ${residents} residents`);
    const t = await page.ev('__pieTest.run.t');
    await page.waitFor(`__pieTest.run.t > ${t} + 2`);
    const { exceptions, consoleErrors } = page.problems();
    if (exceptions.length || consoleErrors.length) throw new Error(`the sides raised: ${JSON.stringify({ exceptions, consoleErrors }).slice(0, 300)}`);
  }],
  ['a trope followed in Setup sends its things up the lanes more often', async (page) => {
    await page.setViewport(1200, 900);
    const count = async (/** @type {string} */ follow) => {
      await seed(page, { 'lore.pie.v1': { ...PLAYER, view: { ...PLAYER.view, ...(follow ? { tropeFollow: follow } : {}) } } });
      await page.goto('/pie/?chapter=1');
      await page.waitFor(`window.__pieTest && document.querySelector('[data-pie-card-action]')`);
      await page.ev(`document.querySelector('[data-pie-card-action]').click()`);
      await page.waitFor(`__pieTest.state === 'running' && __pieTest.run?.leg`);
      // The tropes load beside the game; a carry begun before they have is not following anything yet.
      await new Promise((r) => setTimeout(r, 600));
      // Seeded dice and a fixed filling (a low filling brings berries of its own), so mostly the following differs.
      return page.ev(`(() => { const t = __pieTest; const dice = Math.random; let seed = 7; Math.random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }; let n = 0; try { for (let i = 0; i < 900; i += 1) { t.run.things = []; t.run.breath = 0; t.run.filling = 0.6; t.spawnRow(); n += t.run.things.filter((x) => x.kind === 'berry').length; } } finally { Math.random = dice; } return n; })()`);
    };
    const plain = await count('');
    const followed = await count('glimpse');
    if (!(followed > plain * 1.18)) throw new Error(`following the kindly glimpse brought ${followed} boonberries in 900 rows, against ${plain} unfollowed`);
    // And Setup says so: the trope is marked followed, and the ledger lists it.
    await setupAt(page, 'tropes');
    if (!(await page.ev(`document.querySelector('.pie-setup-trope[data-trope=glimpse]')?.classList.contains('is-followed')`))) throw new Error('Setup does not show the followed trope as followed');
  }],
  ['the tuning desk offers only dials something reads, and says which are still waiting', async (page) => {
    await page.setViewport(1200, 900);
    await seed(page, { 'lore.pie.v1': PLAYER });
    await page.goto('/pie/');
    await page.waitFor(`document.querySelector('.pie-domain-tab[data-domain=storylines]')`);
    await page.ev(`document.querySelector('.pie-domain-tab[data-domain=storylines]').click()`);
    const seen = await page.ev(`(() => { const out = document.querySelector('.pie-domain-tabs').parentElement; return { spell: out.querySelector('.spell-line, pre, code')?.textContent || out.textContent, waiting: out.querySelector('.pie-desk-waiting')?.textContent || '' }; })()`);
    if (/chord_bloom|passage_pulse|value_echo/.test(seen.spell)) throw new Error(`the desk still offers a dial nothing reads: ${seen.spell.slice(0, 200)}`);
    if (!/Room bloom/.test(seen.waiting)) throw new Error(`the desk does not say what is waiting: ${seen.waiting}`);
    // A waiting dial's saved value outlives a neighbour being dragged.
    await seed(page, { 'lore.pie.v1': PLAYER, 'lore.pie.tuning.v1': { minis: { perspective_warp: 1.4 } } });
    await page.goto('/pie/');
    await page.waitFor(`document.querySelector('.pie-domain-tab[data-domain=minis]')`);
    await page.ev(`document.querySelector('.pie-domain-tab[data-domain=minis]').click()`);
    await page.ev(`(() => { const n = document.querySelector('.pie-desk [data-label=mini_tempo].is-scrub'); n.focus(); n.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true })); })()`);
    await page.waitFor(`/%mini_tempo\\[1\\.0?5\\]/.test(document.querySelector('[data-pie-bench-spells]').value)`, { timeoutMs: 8000 });
    const spells = await page.ev(`document.querySelector('[data-pie-bench-spells]').value`);
    if (!/%perspective_warp\[1\.4\]/.test(spells)) throw new Error(`dragging a neighbour reset a waiting dial: ${spells}`);
  }],
  ['the garden: ants plant ahead, pollen dusts the carrier, and a sprout ripens by what was done on the way to it', async (page) => {
    await page.setViewport(1200, 900);
    await seed(page, { 'lore.pie.v1': { ...PLAYER, view: { ...PLAYER.view, garden: 'on' } } });
    await page.goto('/pie/?chapter=6');
    await page.waitFor(`window.__pieTest && document.querySelector('[data-pie-card-action]')`);
    await page.ev(`document.querySelector('[data-pie-card-action]').click()`);
    await page.waitFor(`__pieTest.state === 'running' && __pieTest.run?.leg`);
    // The ants come of their own accord.
    await page.waitFor(`__pieTest.run.garden`, { timeoutMs: 8000 });
    await page.ev(`(() => { const r = __pieTest.run; r.breath = 0; r.garden.plantIn = 0; })()`);
    await page.waitFor(`__pieTest.run.things.some((t) => t.kind === 'sprout')`, { timeoutMs: 8000 });
    // One sprout tended, one not: the carrier dusted and walked past the first; the second planted far off and left.
    const got = await page.ev(`(async () => {
      const r = __pieTest.run;
      r.things = r.things.filter((t) => t.kind !== 'sprout');
      const near = { kind: 'sprout', lane: r.lane, x: r.x, home: r.x, y: r.y - 230, w: 20, h: 20, fatal: false, ghost: true, born: r.t, range: 0, growth: 0 };
      const far = { kind: 'sprout', lane: r.lane, x: r.x, home: r.x, y: r.y - 240, w: 20, h: 20, fatal: false, ghost: true, born: r.t, range: 0, growth: 0 };
      r.things.push(near);
      r.garden.bees = [];
      r.garden.dusted = 4;
      await new Promise((ok) => setTimeout(ok, 1200));
      r.garden.dusted = 0;
      r.garden.bees = [];
      far.x = r.x + 200; far.y = r.y - 260;
      r.things.push(far);
      r.garden.bees = [];
      await new Promise((ok) => setTimeout(ok, 1800));
      return { near: near.kind, nearPollinated: Boolean(near.pollinated), far: far.kind, farPollinated: Boolean(far.pollinated), events: r.legEvents };
    })()`);
    if (got.near !== 'berry' || !got.nearPollinated) throw new Error(`a sprout tended did not ripen into a boonberry: ${JSON.stringify(got)}`);
    if (got.far !== 'baneberry' || got.farPollinated) throw new Error(`a sprout left alone did not turn bane: ${JSON.stringify(got)}`);
    if (!(got.events.pollinated >= 1) || !(got.events.went_bane >= 1)) throw new Error(`the leg did not count the garden: ${JSON.stringify(got.events)}`);
    // Pollen underfoot dusts, and brings bees.
    const dusted = await page.ev(`(async () => { const r = __pieTest.run; r.garden.dusted = 0; r.garden.bees = []; r.things = r.things.filter((t) => t.y < 0); const p = __pieTest.makeThing('pollen', r.lane); p.x = r.x; p.y = r.y - 18; r.things.push(p); await new Promise((ok) => setTimeout(ok, 400)); return { dusted: r.garden.dusted, bees: r.garden.bees.length, state: __pieTest.state }; })()`);
    if (!(dusted.dusted > 0) || dusted.bees < 2 || dusted.state !== 'running') throw new Error(`pollen did not dust the carrier and bring bees, or knocked: ${JSON.stringify(dusted)}`);
    const { exceptions } = page.problems();
    if (exceptions.length) throw new Error(`the garden threw: ${JSON.stringify(exceptions).slice(0, 300)}`);
  }],
  ['practice: a craft counts what the carry does, a rung reached lends its knack, a drill bends the road, and a dare is kept on its chapter', async (page) => {
    await page.setViewport(1200, 900);
    await seed(page, { 'lore.pie.v1': { ...PLAYER, view: { ...PLAYER.view, dares: 'on', practice: 'grows', drill: 'kindness' }, crafts: { poise: 29 } } });
    await page.goto('/pie/?chapter=6');
    await page.waitFor(`window.__pieTest && document.querySelector('[data-pie-card-action]')`);
    await page.ev(`document.querySelector('[data-pie-card-action]').click()`);
    await page.waitFor(`__pieTest.state === 'running' && __pieTest.run?.dare`);
    const dare = await page.ev(`__pieTest.run.dare`);
    if (dare.chapter !== 6 || !dare.says) throw new Error(`Chapter Six asked no dare: ${JSON.stringify(dare)}`);
    // A kindness drill brings clowns: count them over the same seeded rows, drilled and not.
    const clowns = await page.ev(`(() => { const t = __pieTest; const dice = Math.random; let seed = 11; Math.random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }; let n = 0; try { for (let i = 0; i < 600; i += 1) { t.run.things = []; t.run.breath = 0; t.spawnRow(); n += t.run.things.filter((x) => x.kind === 'clown').length; } } finally { Math.random = dice; } return n; })()`);
    // Practice reaches the third rung of poise mid-carry: a poised throw is counted, and the pie poises sooner from then.
    const poise = await page.ev(`(() => { const r = __pieTest.run; r.legEvents.poised_throw = 0; const before = JSON.parse(localStorage.getItem('lore.pie.v1')).crafts.poise; r.stillT = 5; r.wobble = 0; r.hurtT = 0; r.sliceReady = 1; document.dispatchEvent(new KeyboardEvent('keydown', { key: 'x', bubbles: true })); return { before, legs: r.legEvents.poised_throw }; })()`);
    await page.waitFor(`JSON.parse(localStorage.getItem('lore.pie.v1')).crafts.poise >= 30`, { timeoutMs: 5000 });
    // The dare: kept by its count, marked on the chapter, and practised.
    await page.ev(`(() => { const r = __pieTest.run; const d = r.dare; if (d.fails) { d.from = -100; } else { r.legEvents[d.counts] = d.need; } })()`);
    await page.waitFor(`__pieTest.run.dare.state === 'kept'`, { timeoutMs: 5000 });
    const kept = await page.ev(`JSON.parse(localStorage.getItem('lore.pie.v1')).dares`);
    if (kept['6'] !== dare.id) throw new Error(`the dare was not kept on Chapter Six: ${JSON.stringify(kept)}`);
    await seed(page, { 'lore.pie.v1': { ...PLAYER, view: { ...PLAYER.view, drill: 'none' } } });
    await page.goto('/pie/?chapter=6');
    await page.waitFor(`window.__pieTest && document.querySelector('[data-pie-card-action]')`);
    await page.ev(`document.querySelector('[data-pie-card-action]').click()`);
    await page.waitFor(`__pieTest.state === 'running' && __pieTest.run?.leg`);
    const plain = await page.ev(`(() => { const t = __pieTest; const dice = Math.random; let seed = 11; Math.random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }; let n = 0; try { for (let i = 0; i < 600; i += 1) { t.run.things = []; t.run.breath = 0; t.spawnRow(); n += t.run.things.filter((x) => x.kind === 'clown').length; } } finally { Math.random = dice; } return n; })()`);
    if (!(clowns > plain * 1.6)) throw new Error(`a kindness drill brought ${clowns} clowns in 600 rows, against ${plain} undrilled`);
    if (poise.legs !== 1) throw new Error(`a poised throw was not counted: ${JSON.stringify(poise)}`);
    // Setup shows it: the crafts, the drill, the dare strip.
    await setupAt(page, 'practice');
    const panel = await page.ev(`(() => ({ crafts: document.querySelectorAll('.pie-setup-craft').length, dares: document.querySelectorAll('.pie-setup-dares li').length, rows: [...document.querySelectorAll('.pie-setup-panel [data-row]')].map((r) => r.dataset.row) }))()`);
    if (panel.crafts !== 6 || panel.dares < 26 || !['dares', 'drill', 'practice'].every((k) => panel.rows.includes(k))) throw new Error(`Setup's Practice is not whole: ${JSON.stringify(panel)}`);
  }],
  ['collecting: a kept wonder shows its specimen and its chapter’s set, and the almanac draws, sorts and filters what is kept', async (page) => {
    await page.setViewport(1200, 900);
    await seed(page, { 'lore.pie.v1': PLAYER });
    await page.goto('/pie/?chapter=2');
    await page.waitFor(`window.__pieTest && document.querySelector('[data-pie-card-action]')`);
    await page.ev(`document.querySelector('[data-pie-card-action]').click()`);
    await page.waitFor(`__pieTest.state === 'running' && __pieTest.run?.leg?.wonders?.length`);
    // A creature of Two's comes up the lanes and is stepped into.
    await page.ev(`(() => { const r = __pieTest.run; const w = r.leg.wonders.find((x) => x.kind === 'creature'); r.wonderQueue = [{ ...w, at: 0 }]; r.things = r.things.filter((t) => t.y < 0); })()`);
    await page.waitFor(`__pieTest.run.things.some((t) => t.kind === 'wonder')`, { timeoutMs: 15000 });
    await page.ev(`(() => { const r = __pieTest.run; const t = r.things.find((x) => x.kind === 'wonder'); t.hover = null; t.stay = 0; t.x = r.x; t.home = r.x; t.y = r.y - 18; t.wonder.motion = 'stays'; })()`);
    await page.waitFor(`__pieTest.run.specimen`, { timeoutMs: 5000 });
    const card = await page.ev(`(() => { const s = __pieTest.run.specimen; return { id: s.id, isNew: s.isNew, have: s.set.have, need: s.set.need, total: s.total, of: s.of }; })()`);
    if (!card.isNew || card.have !== 1 || !(card.need >= 3) || card.total !== 1 || !(card.of > 90)) throw new Error(`the specimen card says the wrong thing: ${JSON.stringify(card)}`);
    // The almanac: the creature drawn in colour, the others as shapes; Two's set begun; filters that hide and show.
    await page.goto('/almanac/');
    await page.waitFor(`document.querySelector('.almanac-sets-list li') && document.querySelectorAll('.almanac-specimen').length >= 20`);
    const shelf = await page.ev(`(() => {
      const two = document.querySelector('.almanac-set:nth-child(2)');
      const kept = document.querySelector('#wonder-${card.id}');
      return { twoBegun: two.classList.contains('is-begun'), keptDrawn: Boolean(kept?.querySelector('.almanac-specimen')), keptFound: kept?.classList.contains('is-found') };
    })()`);
    if (!shelf.twoBegun || !shelf.keptDrawn || !shelf.keptFound) throw new Error(`the almanac does not show the keep: ${JSON.stringify(shelf)}`);
    await page.ev(`document.querySelector('[data-view-key=show][data-view-value=kept]').click()`);
    const kept = await page.ev(`[...document.querySelectorAll('.almanac-card')].filter((c) => !c.hidden).map((c) => c.id)`);
    if (kept.length !== 1 || kept[0] !== `wonder-${card.id}`) throw new Error(`Kept shows ${kept.join(', ')}`);
    await page.ev(`document.querySelector('[data-view-key=show][data-view-value=all]').click(); document.querySelector('.almanac-set:nth-child(2) button').click()`);
    const two = await page.ev(`[...document.querySelectorAll('.almanac-card')].filter((c) => !c.hidden).length`);
    if (two !== card.need) throw new Error(`Chapter Two's set shows ${two} cards, not its ${card.need}`);
    await page.ev(`document.querySelector('[data-view-key=layout][data-view-value=shelf]').click()`);
    const tile = await page.ev(`(() => { const c = document.querySelector('#wonder-${card.id}'); const folded = c.querySelector('.almanac-card-note')?.offsetParent === null; c.click(); return { folded, opened: c.classList.contains('is-open') && c.querySelector('.almanac-card-note')?.offsetParent !== null }; })()`);
    if (!tile.folded || !tile.opened) throw new Error(`a tile does not fold and open: ${JSON.stringify(tile)}`);
    const remembered = await page.ev(`JSON.parse(localStorage.getItem('lore.almanac.view.v1'))`);
    if (remembered.layout !== 'shelf' || remembered.chapter !== 2) throw new Error(`the view is not kept: ${JSON.stringify(remembered)}`);
  }],
  ['a phone on its side: a newcomer’s Play takes the whole screen, fixed to the screen and not the page, and the lanes fill it', async (page) => {
    await page.setViewport(844, 390, { mobile: true });
    // Headless Chrome has no coarse pointer: say there is one, as a phone would.
    await page.beforeLoad(`(() => { const mm = window.matchMedia.bind(window); window.matchMedia = (q) => (/pointer: ?coarse/.test(q) ? mm('(min-width: 0px)') : mm(q)); })()`);
    await seed(page, {});
    await page.goto('/pie/');
    await page.waitFor(`window.__pieTest && document.querySelector('[data-pie-card-action]')`);
    // The title card's words fit the narrow board: nothing runs past its edge.
    const fits = await page.ev(`(() => { const t = document.querySelector('.pie-card:not([hidden]) .pie-card-title'); return !t || t.scrollWidth <= t.clientWidth + 1; })()`);
    if (!fits) throw new Error('the title card runs past a narrow board');
    for (let i = 0; i < 8; i += 1) {
      if (await page.ev(`__pieTest.state === 'running'`)) break;
      await page.ev(`document.querySelector('[data-pie-card-action]')?.click()`);
      await new Promise((ok) => setTimeout(ok, 400));
    }
    await page.waitFor(`document.querySelector('.pie-voyage.is-fill:is(.is-immersive, .is-full)')`, { timeoutMs: 4000 });
    const box = await page.ev(`(() => { const r = document.querySelector('.pie-cabinet canvas').getBoundingClientRect(); return { top: Math.round(r.top), h: Math.round(r.height), w: Math.round(r.width) }; })()`);
    if (Math.abs(box.top) > 2 || box.h < 380 || box.w < 800) throw new Error(`the lanes do not fill the screen on its side: ${JSON.stringify(box)}`);
  }],
  ['the day a carry is: a named day sets every dial, turning one makes it your own, and a walk home keeps score in phrases', async (page) => {
    await page.setViewport(1200, 900);
    await seed(page, { 'lore.pie.v1': PLAYER });
    await page.goto('/pie/?chapter=3');
    await setupAt(page, 'challenge');
    await page.ev(`document.querySelector('[data-pie-setup] [data-day=walk]').click()`);
    await page.waitFor(`document.querySelector('[data-pie-setup] [data-day=walk][aria-pressed=true]')`);
    const view = await page.ev(`JSON.parse(localStorage.getItem('lore.pie.v1')).view`);
    if (view.motive !== 'song' || view.edge !== 'long' || view.pace !== 0.8 || view.knocks !== 0.75) throw new Error(`a walk home did not set its dials: ${JSON.stringify(view)}`);
    // The carry keeps a phrase: each move is graded and counted under the carrier's feet.
    await page.ev(`document.querySelector('[data-pie-setup-toggle]').click()`);
    await page.waitFor(`window.__pieTest && document.querySelector('[data-pie-card-action]')`);
    await page.ev(`document.querySelector('[data-pie-card-action]').click()`);
    await page.waitFor(`__pieTest.state === 'running' && __pieTest.run`);
    // Each step a moment of game time apart (a card that stops the clock would make them one gesture).
    for (const key of ['ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight']) {
      await page.ev(`document.querySelector('.pie-card:not([hidden]) [data-pie-card-action]')?.click()`);
      const t0 = await page.ev(`__pieTest.run.t`);
      await page.waitFor(`__pieTest.state === 'running' && __pieTest.run.t > ${t0} + 0.2`, { timeoutMs: 4000 });
      await page.ev(`(() => { const r = __pieTest.run; r.things = []; r.moveT = 1; document.dispatchEvent(new KeyboardEvent('keydown', { key: '${key}', bubbles: true })); })()`);
    }
    await page.waitFor(`(__pieTest.run.phrase || []).length + (__pieTest.run.phrases || 0) * 8 >= 3`, { timeoutMs: 4000 });
  }],
  ['the game goes out as a line of Spw and comes back: read before it is taken, part of it begun again, and all of it put back', async (page) => {
    const GAME = { ...PLAYER, best: 41, runs: 12, crafts: { poise: 31, garden: 9 }, dares: { 3: 'plaza_kind' } };
    await seed(page, { 'lore.pie.v1': GAME, 'lore.almanac.v1': { 'torch-ants': { first: '2026-11-02', places: [1, 3] } } });
    await page.goto('/pie/?chapter=3');
    await setupAt(page, 'yours');
    const line = await page.ev(`document.querySelector('.pie-setup-save-line')?.textContent || ''`);
    if (!/^\^save\{/.test(line) || !/%poise\[31\]/.test(line) || !/torch__ants_1_3/.test(line)) throw new Error(`the line does not hold the game: ${line}`);
    const whole = await page.ev(`(async () => { const seed = await import('/book/scripts/vendor/spw-seed.mjs'); const c = seed.parse(${JSON.stringify(line)}, { lexProfile: 'prose' }).completeness; return c.complete && !c.proseFallback; })()`);
    if (!whole) throw new Error(`the line does not read whole with the parser: ${line}`);
    const press = (/** @type {string} */ words) => page.ev(`(() => { const b = [...document.querySelectorAll('[data-pie-setup] .pie-setup-give')].find((x) => x.textContent.trim() === ${JSON.stringify(words)}); if (!b) return false; b.click(); b.click(); return true; })()`);
    // Practice begun again: crafts and dares go, the rest stays, and the page says so when it opens again.
    if (!(await press('Begin practice again'))) throw new Error('no way to begin practice again');
    await page.waitFor(`document.readyState === 'complete' && !JSON.parse(localStorage.getItem('lore.pie.v1')).crafts && localStorage.getItem('lore.pie.setaside.v1')`, { timeoutMs: 8000 });
    const after = await page.ev(`JSON.parse(localStorage.getItem('lore.pie.v1'))`);
    if (after.best !== 41 || after.dares) throw new Error(`beginning practice again took the wrong things: ${JSON.stringify(after)}`);
    // A pasted line is read in Ledger › Yours, and nothing is taken until it is chosen.
    await page.waitFor(`window.__pieTest && document.querySelector('[data-pie-setup-toggle]')`);
    await page.ev(`(() => { const d = new DataTransfer(); d.setData('text', '^save{ *crafts{ %aim[90] } }'); document.body.dispatchEvent(new ClipboardEvent('paste', { clipboardData: d, bubbles: true })); })()`);
    await page.waitFor(`/90 turns of practice/.test(document.querySelector('[data-pie-setup] .pie-setup-save .pie-setup-note')?.textContent || '')`, { timeoutMs: 4000 });
    if ((await page.ev(`JSON.parse(localStorage.getItem('lore.pie.v1')).crafts`)) != null) throw new Error('a pasted line was taken before it was chosen');
    // Put back: the game returns exactly as it was before practice was begun again.
    if (!(await press('Put it back'))) throw new Error('nothing offered to put back');
    await page.waitFor(`document.readyState === 'complete' && JSON.parse(localStorage.getItem('lore.pie.v1')).crafts?.poise === 31 && !localStorage.getItem('lore.pie.setaside.v1')`, { timeoutMs: 8000 });
  }],
  ['the edge: a pie tilted all the way teeters, a step toward the lean catches it, a step away spills it, and the edge needs time to hold again', async (page) => {
    await page.setViewport(1200, 900);
    const begin = async () => {
      await seed(page, { 'lore.pie.v1': PLAYER });
      await page.goto('/pie/?chapter=3');
      await page.waitFor(`window.__pieTest && document.querySelector('[data-pie-card-action]')`);
      await page.ev(`document.querySelector('[data-pie-card-action]').click()`);
      await page.waitFor(`__pieTest.state === 'running' && __pieTest.run`);
      await page.ev(`(() => { const r = __pieTest.run; r.things = []; r.lane = 2; r.x = __pieTest.laneX(2); r.moveT = 1; r.hurtT = 0; r.tiltDir = 0.8; r.wobble = 1.05; })()`);
      await page.waitFor(`__pieTest.run.teeter`, { timeoutMs: 3000 });
    };
    await begin();
    const caught = await page.ev(`(async () => { const r = __pieTest.run; r.moveT = 1; document.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true })); await new Promise((ok) => setTimeout(ok, 300)); return { state: __pieTest.state, wobble: r.wobble, teeter: Boolean(r.teeter), cool: r.edgeCool, heart: r.heart }; })()`);
    if (caught.state !== 'running' || caught.teeter || !(caught.wobble < 0.8) || !(caught.cool > 0)) throw new Error(`a step toward the lean did not catch the pie at the edge: ${JSON.stringify(caught)}`);
    // Tipped again while the edge is cooling: it spills at once.
    await page.ev(`(() => { const r = __pieTest.run; r.hurtT = 0; r.wobble = 1.05; })()`);
    await page.waitFor(`__pieTest.state !== 'running'`, { timeoutMs: 3000 });
    // Tapping the correct half above the carrier must catch, even when a tap normally throws.
    await begin();
    const tapped = await page.ev(`(() => {
      const canvas = document.querySelector('[data-pie-game] canvas');
      const box = canvas.getBoundingClientRect();
      const r = __pieTest.run;
      const count = r.slices.length;
      for (const name of ['pointerdown','pointerup']) canvas.dispatchEvent(new PointerEvent(name, {
        pointerType: 'touch', clientX: box.left + box.width * .85, clientY: box.top + box.height * .25, bubbles: true
      }));
      return !r.teeter && r.lane === 3 && r.edgeCool > 0 && r.slices.length === count;
    })()`);
    if (!tapped) throw new Error('a touch at the edge missed the catch or threw a slice');
    // A step the wrong way at the edge spills it.
    await begin();
    await page.ev(`(() => { __pieTest.run.moveT = 1; document.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true })); })()`);
    await page.waitFor(`__pieTest.state !== 'running'`, { timeoutMs: 3000 });
    // Left alone, the moment runs out and it spills.
    await begin();
    await page.waitFor(`__pieTest.state !== 'running'`, { timeoutMs: 5000 });
    const cause = await page.ev(`__pieTest.run.spill?.cause`);
    if (!cause) throw new Error('a spill at the edge kept no cause');
  }],
  ['a chain acts out its edge: a march called, glass ahead', async (page) => {
    await page.setViewport(1200, 900);
    await seed(page, { 'lore.switches.v1': { cohort: 'returning', choices: { shelves: 'on' }, tried: [], resolved: { shelves: 'on' } }, 'lore.pie.v1': PLAYER });
    await page.goto('/pie/?chapter=6');
    await page.waitFor(`window.__pieTest && document.querySelector('[data-pie-card-action]')`);
    await page.ev(`document.querySelector('[data-pie-card-action]').click()`);
    await page.waitFor(`window.__pieTest.state === 'running'`);
    const seen = await page.ev(`(() => { const t = window.__pieTest; const r = t.run; r.bane = null; r.boon = null;
      t.actOutChain({ shelf: 'bane', line: '=bane@scheme{ @march }', invokes: 'march', says: 'the scheme calls a march', complete: false });
      const called = r.marchNext === true; t.scheme(); const scheme = r.bane?.id;
      const panes = r.things.filter((x) => x.kind === 'pane').length;
      t.actOutChain({ shelf: 'bonk', line: '=bane@pane{ @mimewall }', invokes: 'mimewall', says: 'glass broken, then imaginary glass', complete: false });
      return { called, scheme, more: r.things.filter((x) => x.kind === 'pane').length - panes, edge: r.tags.some((x) => x.text === '=bane@scheme{ @march }') }; })()`);
    if (!seen.called || seen.scheme !== 'march') throw new Error(`the bane chain did not make the next scheme a march (${JSON.stringify(seen)})`);
    if (seen.more < 1) throw new Error('the bonk chain put no glass ahead');
    if (!seen.edge) throw new Error('the edge was not shown as it acted');
  }],
  ['every id in a drawing is its own', async (page) => {
    await page.setViewport(1200, 900);
    await page.goto('/pie/');
    await page.waitFor(`document.querySelectorAll('lore-panel svg').length >= 6`);
    // Through the page's own copy of the module: another copy at another address would count from one again.
    await page.ev(`import(document.querySelector('script[src*="pie-game.mjs"]').src).then(() => import([...performance.getEntriesByType('resource')].find((r) => r.name.includes('characters.mjs')).name)).then((m) => { const d = document.createElement('div'); d.innerHTML = m.portraitSVG('boof') + m.portraitSVG('boof'); document.body.append(d); })`);
    const clash = await page.ev(`(() => { const seen = new Set(); for (const e of document.querySelectorAll('svg [id]')) { if (seen.has(e.id)) return e.id; seen.add(e.id); } return ''; })()`);
    if (clash) throw new Error(`two drawings share the id ${clash}`);
  }],
  ['the real parser runs where it can fall back silently', async (page) => {
    await page.goto('/pie/');
    const reader = await page.ev(`import('/book/scripts/home/pie-spw.mjs').then(async (m) => (await m.loadRules())?.reader)`);
    if (reader !== 'spw-seed') throw new Error(`pie rules were read by ${reader}`);
    const bias = await page.ev(`import('/book/scripts/modules/spw-bias.mjs').then(async (m) => { await m.warmBiasParser(); return m.readBias('=meme[pov]{ pop }').reader; })`);
    if (bias !== 'spw-seed') throw new Error(`a bias spell was read by ${bias}`);
    await page.goto('/book/chapter/10/');
    await page.waitFor(`document.querySelector('.bracework')`);
    await page.ev(`(() => { const plate = document.querySelector('.bracework'); plate.scrollIntoView(); plate.querySelector('button, summary')?.click(); })()`);
    await page.waitFor(`/Read by the Spw interpreter/.test(document.querySelector('.bracework').textContent)`);
  }],
  ['kept lines (a trial): the shelf is one sealed line with holes, a card is a question until kept, a given line is compared and never kept, and the bench knows the book’s bracework', async (page) => {
    const kept = { 'torch-ants': { first: '2026-11-01', places: [1] }, 'salt-whales': { first: '2026-11-02', places: [3] } };
    const on = { cohort: 'returning', choices: { 'kept-lines': 'on' }, tried: [], resolved: { 'kept-lines': 'on' } };
    // Off, the almanac is as it was: no shelf line, no line on any card.
    await seed(page, { 'lore.almanac.v1': kept });
    await page.goto('/almanac/');
    await page.waitFor(`document.querySelector('#wonder-torch-ants')`, { timeoutMs: 8000 });
    const off = await page.ev(`document.querySelectorAll('#shelf-line, .kept-line').length`);
    if (off) throw new Error(`with the switch off the almanac shows ${off} lines`);
    // On: the shelf as one line, holes in place, sealed as the workbench reads it, said by ear by the real parser.
    await seed(page, { 'lore.almanac.v1': kept, 'lore.switches.v1': on });
    await page.goto('/almanac/');
    await page.waitFor(`document.querySelector('#shelf-line .spell-line')?.dataset.said === 'spw-seed'`, { timeoutMs: 10000 });
    const shelf = await page.ev(`(async () => { const line = document.querySelector('#shelf-line .kept-line').dataset.keptLine; const m = await import('/book/scripts/vendor/spw-seed.mjs'); return { line, sealed: (m.scanPairLabels(line).pairs || []).some((p) => p.label === 'shelf' && p.close?.spelling === 'mirrored'), holes: document.querySelectorAll('#shelf-line .spell-other.kept-hole').length }; })()`);
    if (!/^\*shelf\{_shelf @creatures\[torch_ants \?\d+ salt_whales \?\d+\]/.test(shelf.line)) throw new Error(`the shelf line does not keep its order and holes: ${shelf.line}`);
    if (!shelf.sealed || !shelf.holes) throw new Error(`the shelf line is not sealed with holes: ${JSON.stringify(shelf)}`);
    // A card still to find asks; a kept one answers in its kind's sigil.
    const cards = await page.ev(`({ asks: document.querySelector('#wonder-echo-wrens .kept-line')?.dataset.keptLine, answers: document.querySelector('#wonder-torch-ants .kept-line')?.dataset.keptLine, seal: document.querySelector('#wonder-echo-wrens .likeness-mark')?.getAttribute('aria-label') || '' })`);
    if (!/^\?creature\{/.test(cards.asks || '') || /echo|wren/.test(cards.asks) || /wren/i.test(cards.seal)) throw new Error(`an unfound card says more than its hint: ${JSON.stringify(cards)}`);
    if (!/^@torch_ants\{ .*&ants/.test(cards.answers || '')) throw new Error(`a kept card does not answer: ${cards.answers}`);
    // The bench knows {frost & hearth} is the book's, opens the door to it, and keeps nothing for it.
    await page.ev(`(() => { const f = document.querySelector('[data-bench]'); f.elements.a.value = 'hearth'; f.elements.b.value = 'frost'; f.querySelector('input[name=container][value="{}"]').checked = true; f.querySelector('input[name=sigil][value="&"]').checked = true; f.dispatchEvent(new Event('change')); })()`);
    const bench = await page.ev(`({ canon: document.querySelector('[data-bench-canon]')?.dataset.benchCanon, door: document.querySelector('[data-bench-canon] a')?.getAttribute('href') || '', kept: Object.keys(JSON.parse(localStorage.getItem('lore.almanac.v1') || '{}')) })`);
    if (bench.canon !== 'hearth-drift' || !/^\/book\/chapter\/\d\d\/#/.test(bench.door)) throw new Error(`the bench did not know Hearth-drift: ${JSON.stringify(bench)}`);
    if (bench.kept.includes('hearth-drift')) throw new Error('the bench kept a wonder the reader has not found');
    // Someone's line, carried in an address: read for the visit, compared, gone from the address, and never kept.
    const theirs = `*${SHELF_LABEL}{_${SHELF_LABEL} @creatures[torch_ants ?1 lag_stag ?21] .antiques[?12] *artifacts[?11] $contrivances[?15] &bracework[?6] #sayings[first_ink_stays ?14] .day["2026-11-10"] ${mirrored(SHELF_LABEL)}_}`;
    // First as a stranger gets it: the switch off and nothing kept. It is read, and nothing is written.
    await seed(page, {});
    await page.goto(`/almanac/?shelf=${encodeURIComponent(theirs)}`);
    await page.waitFor(`document.querySelector('[data-shelf-read]')?.dataset.shelfRead === 'sealed'`, { timeoutMs: 10000 });
    const stranger = await page.ev(`({ both: document.querySelector('[data-shelf-read]').dataset.shelfBoth, search: location.search, almanac: localStorage.getItem('lore.almanac.v1'), switches: localStorage.getItem('lore.switches.v1') || '' })`);
    if (stranger.both !== '0' || stranger.almanac !== null || /kept-lines/.test(stranger.switches) || /shelf=/.test(stranger.search)) throw new Error(`a stranger's visit changed something: ${JSON.stringify(stranger)}`);
    // Then beside a shelf of one's own.
    await seed(page, { 'lore.almanac.v1': kept, 'lore.switches.v1': on });
    await page.goto(`/almanac/?shelf=${encodeURIComponent(theirs)}`);
    await page.waitFor(`document.querySelector('[data-shelf-read]')?.dataset.shelfRead === 'sealed'`, { timeoutMs: 10000 });
    const read = await page.ev(`({ ...document.querySelector('[data-shelf-read]').dataset, text: document.querySelector('[data-shelf-read]').textContent, search: location.search, kept: Object.keys(JSON.parse(localStorage.getItem('lore.almanac.v1') || '{}')).sort() })`);
    if (read.shelfReader !== 'spw-seed' || read.shelfBoth !== '1' || read.shelfOnlyTheirs !== '2') throw new Error(`the given line was misread: ${JSON.stringify(read)}`);
    if (/shelf=/.test(read.search)) throw new Error(`the line stayed in the address: ${read.search}`);
    if (read.kept.join() !== 'salt-whales,torch-ants') throw new Error(`a given line wrote to the reader's shelf: ${read.kept}`);
    if (/Lag-stag|First ink stays/.test(read.text)) throw new Error('a given line named what this reader has not found');
    // Cut short in passing, it says so.
    await page.ev(`(() => { const t = document.querySelector('[data-shelf-given]'); t.value = ${JSON.stringify(theirs.slice(0, -9))}; t.dispatchEvent(new Event('input')); })()`);
    await page.waitFor(`document.querySelector('[data-shelf-read]')?.dataset.shelfRead === 'cracked'`, { timeoutMs: 6000 });
  }],
  ['kept lines (a trial): a chapter’s wonder card answers its question and says what is still to find here', async (page) => {
    await seed(page, { 'lore.switches.v1': { cohort: 'returning', choices: { 'kept-lines': 'on' }, tried: [], resolved: { 'kept-lines': 'on', wonders: 'on' } } });
    await page.setViewport(1200, 900);
    await page.goto('/book/chapter/01/');
    await page.waitFor(`document.querySelector('.wonder-mark[data-wonder="torch-ants"][role=button]')`, { timeoutMs: 10000 });
    await page.ev(`(() => { const m = document.querySelector('.wonder-mark[data-wonder="torch-ants"]'); m.scrollIntoView({ block: 'center' }); m.click(); })()`);
    await page.waitFor(`document.querySelector('.wonder-card .wonder-card-spw .spell-line')?.dataset.said === 'spw-seed'`, { timeoutMs: 10000 });
    const lines = await page.ev(`({ was: document.querySelector('.wonder-card-was')?.textContent || '', lines: [...document.querySelectorAll('.wonder-card .kept-line')].map((s) => s.dataset.keptLine) })`);
    if (!/^\?creature/.test(lines.was) || !/^@torch_ants\{/.test(lines.lines[0] || '') || !/^\*chapter\[1\]\{ @torch_ants \?\d+ \}$/.test(lines.lines[1] || '')) throw new Error(`the card's lines: ${JSON.stringify(lines)}`);
  }],
  ['RPG Wednesday: the named Wednesday reads a canon creature, and Thursday has no bestiary layer', async (page) => {
    await page.setViewport(1200, 900);
    await page.goto('/?/day.lore.land/*2026-12-02');
    await page.waitFor(`document.querySelector('[data-layer="rpgwednesday"]')`, { timeoutMs: 10000 });
    const wednesday = await page.ev(`(() => { const layer = document.querySelector('[data-layer="rpgwednesday"]'); return { name: layer.querySelector('h2')?.textContent || '', text: layer.textContent || '', href: layer.querySelector('a')?.getAttribute('href') || '' }; })()`);
    if (!wednesday.name || !/RPG Wednesday/.test(wednesday.text) || !/Found in/.test(wednesday.text) || !/How it moves/.test(wednesday.text) || !/Often mistaken for/.test(wednesday.text) || !wednesday.href.startsWith('/almanac/#wonder-')) throw new Error(`the Wednesday bestiary spotlight is incomplete: ${JSON.stringify(wednesday)}`);
    await page.goto('/?/day.lore.land/*2026-12-03');
    await page.waitFor(`document.querySelector('[data-layer="day"]')`, { timeoutMs: 10000 });
    if (await page.ev(`Boolean(document.querySelector('[data-layer="rpgwednesday"]'))`)) throw new Error('the Wednesday bestiary spotlight appeared on Thursday');
  }],
  ['a season: before its days nothing is set, and with the switch off nothing is set in them', async (page) => {
    await seed(page, { 'lore.switches.v1': SEASON_OFF, 'lore.pie.v1': PLAYER });
    await carryOn(page, `${SEASON.weekday === undefined ? `${(SEASON.opens || '').slice(0, 8)}20` : '2026-12-02'}T12:00:00`);
    const early = await page.ev(`window.__pieTest.run.season`);
    if (early) throw new Error(`a season was set before its days: ${JSON.stringify(early)}`);
    await seed(page, { 'lore.switches.v1': SEASON_OFF, 'lore.pie.v1': PLAYER });
    await carryOn(page, `${SEASON_DAY}T12:00:00`);
    const off = await page.ev(`window.__pieTest.run.season`);
    if (off) throw new Error('a season was set with its switch off');
    await seed(page, { 'lore.switches.v1': { cohort: 'returning', choices: { seasons: 'off' }, tried: [] }, 'lore.pie.v1': PLAYER });
    await carryOn(page, `${SEASON_DAY}T12:00:00`);
    if (await page.ev(`Boolean(window.__pieTest.run.season)`)) throw new Error('an explicit opt-out was ignored without a resolved map');
  }],
  ['a season: the Thursday keepsake is enabled by default', async (page) => {
    await seed(page, { 'lore.pie.v1': PLAYER });
    await carryOn(page, `${SEASON_DAY}T12:00:00`);
    const mode = await page.ev(`window.__pieTest.run.season?.mode`);
    if (mode !== 'open') throw new Error(`the default Thursday season is not open: ${mode}`);
    await seed(page, { 'lore.switches.v1': { cohort: 'returning', choices: {}, tried: [], resolved: { seasons: 'off' } }, 'lore.pie.v1': PLAYER });
    await carryOn(page, `${SEASON_DAY}T12:00:00`);
    const returning = await page.ev(`window.__pieTest.run.season?.mode`);
    if (returning !== 'open') throw new Error(`a former implicit-off default was mistaken for a saved opt-out: ${returning}`);
  }],
  ['a season: in its days a place is met, the pie settles, and one sealed line is kept', async (page) => {
    await seed(page, { 'lore.switches.v1': SEASON_ON, 'lore.pie.v1': PLAYER });
    await carryOn(page, `${SEASON_DAY}T12:00:00`);
    const mode = await page.ev(`window.__pieTest.run.season?.mode`);
    if (mode !== 'open') throw new Error(`the season is not open on ${SEASON_DAY}: ${mode}`);
    await page.ev(PLACE_AHEAD);
    await page.waitFor(`window.__pieTest.run.tags.some((t) => /A PLACE, SET EARLY/.test(t.text))`, { timeoutMs: 8000 });
    const got = await page.ev(`(() => { const r = window.__pieTest.run; const kept = JSON.parse(localStorage.getItem('lore.pie.seasons.v1') || '{}'); const box = document.querySelector('.pie-kept-line'); return { state: window.__pieTest.state, warm: r.warm, ready: r.sliceReady, kept, sealed: Boolean(box?.querySelector('.spell-pair-mirror.is-sealed') && box.querySelector('.spell-pair-label.is-sealed')) }; })()`);
    if (got.state !== 'running') throw new Error(`a place ended the carry (${got.state})`);
    if (!(got.warm > 4) || got.ready !== 1) throw new Error(`the place did not settle the pie and ready a slice: ${JSON.stringify(got)}`);
    const mark = got.kept[SEASON.id];
    const dated = mark?.days?.[SEASON_DAY];
    if (mark?.was !== SEASON_DAY || dated?.takes !== 1 || !dated.line?.endsWith(`${[...SEASON.id].reverse().join('')}_}`)) throw new Error(`the day and a sealed line were not kept: ${JSON.stringify(got.kept)}`);
    if (!got.sealed) throw new Error('the kept line is not shown sealed among the carries');
    // Met again the same carry: the day stays, and no second line is written.
    await page.ev(`(() => { const r = window.__pieTest.run; r.tags = []; })()`);
    await page.ev(PLACE_AHEAD);
    await page.waitFor(`window.__pieTest.run.tags.some((t) => /A PLACE, SET EARLY/.test(t.text))`, { timeoutMs: 8000 });
    const again = await page.ev(`JSON.parse(localStorage.getItem('lore.pie.seasons.v1'))`);
    if (again[SEASON.id].days[SEASON_DAY].takes !== 2 || again[SEASON.id].days[SEASON_DAY].line !== dated.line || again[SEASON.id].was !== SEASON_DAY) throw new Error(`a second meeting changed the day or the line: ${JSON.stringify(again)}`);
    // The following Thursday gets its own line, leaving this date's keepsake intact.
    if (SEASON.weekday !== undefined) {
      const next = await page.ev(`(() => { __pieTest.setClock('2026-12-10T12:00:00'); __pieTest.closeLeg(); __pieTest.enterChapter(2, { closed: 'carried', note: '' }); const r = __pieTest.run; r.tags = []; return { chapter: r.chapter, season: r.season?.mode }; })()`);
      if (next.chapter !== 2 || next.season !== 'open') throw new Error(`the following Thursday did not open a new chapter's season: ${JSON.stringify(next)}`);
      await page.ev(PLACE_AHEAD);
      await page.waitFor(`window.__pieTest.run.tags.some((t) => /A PLACE, SET EARLY/.test(t.text))`, { timeoutMs: 8000 });
      const saved = await page.ev(`JSON.parse(localStorage.getItem('lore.pie.seasons.v1'))[${JSON.stringify(SEASON.id)}]`);
      if (!saved.days['2026-12-03']?.line || !saved.days['2026-12-10']?.line || saved.days['2026-12-03'].line === saved.days['2026-12-10'].line) throw new Error(`the next Thursday overwrote the first keepsake: ${JSON.stringify(saved)}`);
    }
  }],
  ['a season: after its days the place stays set for whoever was there and kept the line', async (page) => {
    await seed(page, { 'lore.switches.v1': SEASON_ON, 'lore.pie.v1': PLAYER, 'lore.pie.seasons.v1': { [SEASON.id]: { was: SEASON_DAY, takes: 1, line: SEASON_LINE } } });
    await carryOn(page, AFTER_SEASON);
    const mode = await page.ev(`window.__pieTest.run.season?.mode`);
    if (mode !== 'kept') throw new Error(`the place is not kept for someone who was there with the line: ${mode}`);
    await page.ev(PLACE_AHEAD);
    await page.waitFor(`window.__pieTest.run.tags.some((t) => /STILL SET/.test(t.text))`, { timeoutMs: 8000 });
    const got = await page.ev(`(() => { const r = window.__pieTest.run; return { warm: r.warm, ready: r.sliceReady, kept: JSON.parse(localStorage.getItem('lore.pie.seasons.v1')) }; })()`);
    if (!(got.warm > 0 && got.warm <= 4)) throw new Error(`what is left is not less than the season: warm ${got.warm}`);
    if (got.kept[SEASON.id].takes !== 1) throw new Error('a meeting after the season was counted as being there');
  }],
  ['a season: a line without the day is shown, never kept, and sets nothing', async (page) => {
    await seed(page, { 'lore.switches.v1': SEASON_ON, 'lore.pie.v1': PLAYER, 'lore.pie.seasons.v1': { [SEASON.id]: { line: SEASON_LINE } } });
    await carryOn(page, AFTER_SEASON);
    const held = await page.ev(`window.__pieTest.run.season`);
    if (held) throw new Error('a line alone set the place');
    await seed(page, { 'lore.switches.v1': SEASON_ON, 'lore.pie.v1': PLAYER });
    await carryOn(page, AFTER_SEASON);
    await page.ev(`window.__pieTest.paste(${JSON.stringify(`${SEASON_LINE}\n#from["lore.land/pie#kept:${SEASON.id}"]`)})`);
    await page.waitFor(`/answers to whoever was there/.test(document.querySelector('[data-pie-paste-note]').textContent)`, { timeoutMs: 8000 });
    const got = await page.ev(`({ kept: localStorage.getItem('lore.pie.seasons.v1'), shown: Boolean(document.querySelector('.pie-kept-line[data-pie-kept-stands="tease"] .spell-pair-mirror.is-sealed')), season: window.__pieTest.run.season })`);
    if (got.kept && got.kept !== '{}') throw new Error(`a pasted line was kept by someone who was not there: ${got.kept}`);
    if (!got.shown) throw new Error('the pasted line was not shown, sealed, as pasted and not kept');
    if (got.season) throw new Error('a pasted line set the place');
    // Cut short on the way, it does not close, and is refused even from someone who was there.
    await page.ev(`localStorage.setItem('lore.pie.seasons.v1', ${JSON.stringify(JSON.stringify({ [SEASON.id]: { was: SEASON_DAY, takes: 1 } }))})`);
    await page.ev(`window.__pieTest.paste(${JSON.stringify(SEASON_LINE.slice(0, -6))})`);
    await page.waitFor(`/does not close/.test(document.querySelector('[data-pie-paste-note]').textContent)`, { timeoutMs: 8000 });
    const cut = await page.ev(`JSON.parse(localStorage.getItem('lore.pie.seasons.v1'))`);
    if (cut[SEASON.id].line) throw new Error('a line cut short was kept');
    // Whole, and handed to someone who was there, it is kept.
    await page.ev(`window.__pieTest.paste(${JSON.stringify(SEASON_LINE)})`);
    await page.waitFor(`/you were there/.test(document.querySelector('[data-pie-paste-note]').textContent)`, { timeoutMs: 8000 });
    const whole = await page.ev(`JSON.parse(localStorage.getItem('lore.pie.seasons.v1'))`);
    if (whole[SEASON.id].line !== SEASON_LINE) throw new Error('a whole line handed to someone who was there was not kept');
  }],
  ['the lanes react: a knock is answered in the carrier\u2019s way, a power that runs out is noticed, and with the switch off neither is', async (page) => {
    await seed(page, { 'lore.switches.v1': { cohort: 'returning', choices: { reactions: 'on' }, tried: [], resolved: { reactions: 'on' } }, 'lore.pie.v1': { ...PLAYER, view: { story: false, zen: false, focusOnPlay: false } } });
    await carryOn(page, '2026-06-01T12:00:00');
    await page.ev(`(() => { const r = window.__pieTest.run; r.things = r.things.filter((t) => t.y < 0); r.hurtT = 0; window.__pieTest.knock({ kind: 'post', x: r.x - 10, y: r.y }); })()`);
    const knocked = await page.ev(`({ reacted: window.__pieTest.run.reacted, face: document.querySelector('[data-pie-meanwhile]')?.hidden === false, state: window.__pieTest.state })`);
    if (knocked.reacted?.['knock:post'] !== 1) throw new Error(`a knock was not answered: ${JSON.stringify(knocked)}`);
    if (!knocked.face) throw new Error('nobody\u2019s face came up beside the lanes');
    // A kept light about to run out: when it does, somebody notices.
    await page.ev(`(() => { const r = window.__pieTest.run; r.things = r.things.filter((t) => t.y < 0); r.wobble = 0; r.lit = 0.3; })()`);
    await page.waitFor(`window.__pieTest.run.reacted['end:lit'] === 1`, { timeoutMs: 8000 });
    // (What the narrator says goes through the pacer, which may hold or fold it in a busy first minute: pacing:check
    // holds that nothing offered is lost.)
    // Off, a knock gets the old word and nothing is counted.
    await seed(page, { 'lore.pie.v1': PLAYER });
    await carryOn(page, '2026-06-01T12:00:00');
    await page.ev(`(() => { const r = window.__pieTest.run; r.hurtT = 0; window.__pieTest.knock({ kind: 'post', x: r.x - 10, y: r.y }); r.lit = 0.2; })()`);
    await page.waitFor(`window.__pieTest.run.lit === 0`, { timeoutMs: 6000 });
    const off = await page.ev(`window.__pieTest.run.reacted || null`);
    if (off) throw new Error(`with the switch off something was answered: ${JSON.stringify(off)}`);
  }],
  ['places: with sound on, the gate, a door and a pause run their air with nothing thrown', async (page) => {
    await seed(page, { 'lore.switches.v1': { cohort: 'returning', choices: { places: 'on' }, tried: [], resolved: { places: 'on' } }, 'lore.pie.v1': { ...PLAYER, sound: true } });
    await page.setViewport(1200, 900);
    await page.goto('/pie/?chapter=15');
    await page.waitFor(`window.__pieTest && document.querySelector('[data-pie-card-action]')`);
    await page.ev(`document.querySelector('[data-pie-card-action]').click()`);
    await page.waitFor(`window.__pieTest.state === 'running' && window.__pieTest.run`);
    const t = await page.ev('window.__pieTest.run.t');
    await page.waitFor(`window.__pieTest.run.t > ${t} + 1`);
    const scene = await page.ev(`window.__pieTest.run.sceneId`);
    if (scene !== 'gate') throw new Error(`chapter 15 did not open at the gate: ${scene}`);
    // Through to a chapter drawn in another place, then a pause and back: each changes the air.
    await page.ev(`(() => { const r = window.__pieTest.run; window.__pieTest.closeLeg(); window.__pieTest.enterChapter(3, { closed: 'carried', note: '' }); })()`);
    await page.waitFor(`window.__pieTest.run.sceneId === 'lanes'`);
    await page.ev(`document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))`);
    const t2 = await page.ev('window.__pieTest.run.t');
    await page.ev(`document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))`);
    await page.ev(`window.__pieTest.state === 'paused' && document.querySelector('[data-pie-card-action]')?.click()`);
    await page.waitFor(`window.__pieTest.state === 'running' && window.__pieTest.run.t > ${t2} + 0.5`, { timeoutMs: 8000 });
  }],
  ['a season: a line carried in an address is shown to a stranger, leaves the address, and is not kept', async (page) => {
    // A stranger: no switch on, no day. The line still shows what it is.
    await seed(page, { 'lore.pie.v1': PLAYER });
    await page.setViewport(1200, 900);
    await page.goto(`/pie/?kept=${encodeURIComponent(SEASON_LINE)}`);
    await page.waitFor(`/answers to whoever was there/.test(document.querySelector('[data-pie-paste-note]')?.textContent || '')`, { timeoutMs: 8000 });
    const got = await page.ev(`({ search: location.search, kept: localStorage.getItem('lore.pie.seasons.v1'), shown: Boolean(document.querySelector('.pie-kept-line[data-pie-kept-stands="tease"] .spell-pair-mirror.is-sealed')) })`);
    if (/kept=/.test(got.search)) throw new Error(`the line stayed in the address: ${got.search}`);
    if (got.kept) throw new Error(`an address wrote to the reader's seasons: ${got.kept}`);
    if (!got.shown) throw new Error('the carried line was not shown sealed');
    // Someone who was there, holding a line of their own: an address shows the other line and changes nothing.
    const mine = { [SEASON.id]: { was: SEASON_DAY, takes: 1, line: SEASON_LINE } };
    await seed(page, { 'lore.switches.v1': SEASON_ON, 'lore.pie.v1': PLAYER, 'lore.pie.seasons.v1': mine });
    const other = SEASON_LINE.replace('~warm[4]', '~warm[10] !level ~unkept[6]');
    await page.goto(`/pie/?kept=${encodeURIComponent(other)}`);
    await page.waitFor(`/carried in an address/.test(document.querySelector('[data-pie-paste-note]')?.textContent || '')`, { timeoutMs: 8000 });
    const kept = await page.ev(`JSON.parse(localStorage.getItem('lore.pie.seasons.v1'))`);
    if (kept[SEASON.id].line !== SEASON_LINE) throw new Error('an address replaced a line the reader held');
    // And a rewritten line, pasted and kept, still plays only what the season left.
    await carryOn(page, AFTER_SEASON);
    await page.ev(`window.__pieTest.paste(${JSON.stringify(other)})`);
    await page.waitFor(`/you were there/.test(document.querySelector('[data-pie-paste-note]')?.textContent || '')`, { timeoutMs: 8000 });
    await page.ev(`(() => { const r = window.__pieTest.run; r.wobble = 0.5; r.unkept = 0; r.season = { season: r.season?.season, mode: 'kept', set: true }; })()`);
    await page.ev(PLACE_AHEAD);
    await page.waitFor(`window.__pieTest.run.tags.some((t) => /STILL SET/.test(t.text))`, { timeoutMs: 8000 });
    const played = await page.ev(`({ warm: window.__pieTest.run.warm, unkept: window.__pieTest.run.unkept })`);
    if (!(played.warm > 0 && played.warm <= 4) || played.unkept > 0) throw new Error(`a rewritten line played more than the season left: ${JSON.stringify(played)}`);
  }],
  ['callbacks (a trial): a clown walks into a mime’s wall three times and Twenty-Five answers; the porter needs two', async (page) => {
    const ON = { cohort: 'returning', choices: { callbacks: 'on' }, tried: [], resolved: { callbacks: 'on' } };
    const knock = (/** @type {number} */ times) => `(async () => { const r = window.__pieTest.run; for (let i = 0; i < ${times}; i += 1) { r.things = r.things.filter((t) => t.y < 0); r.hurtT = 0; r.wobble = 0; window.__pieTest.knock({ kind: 'mimewall', x: r.x - 10, y: r.y }); await new Promise((ok) => setTimeout(ok, 700)); } return { state: window.__pieTest.state, callbacks: r.callbacks || null }; })()`;
    for (const [who, times, id, words] of /** @type {const} */ ([['clown', 3, 'sill', 'He did not reach for it, nor ask when the bell would ring.'], ['porter', 2, 'elbows', 'Neither party wasted a syllable on who owned the air.']])) {
      await seed(page, { 'lore.switches.v1': ON, 'lore.pie.v1': PLAYER });
      await carryOn(page, '2026-06-01T12:00:00');
      // The quoted chapter is fetched as the carry starts.
      await new Promise((r) => setTimeout(r, 900));
      await page.ev(`window.__pieTest.carrier('${who}')`);
      const got = await page.ev(knock(times));
      if (got.state !== 'running') throw new Error(`${times} knocks spilled the ${who}'s pie`);
      if (!got.callbacks?.landed?.includes(id)) throw new Error(`${id} did not land for the ${who}: ${JSON.stringify(got.callbacks)}`);
      if (got.callbacks.said[times - 1] !== words) throw new Error(`${id} landed other words: ${JSON.stringify(got.callbacks.said)}`);
      const deeds = await page.ev(`JSON.parse(localStorage.getItem('lore.pie.deeds.v1') || '{}')`);
      if (!Object.values(deeds).some((d) => d?.[`joke_${id}`] === 1)) throw new Error(`${id} was not kept as a deed: ${JSON.stringify(deeds)}`);
    }
  }],
  ['callbacks (a trial): three clerks and the porter writes his own name; the Genie prices the third of a thing once its margin is heard; off, nothing calls back; a spill meets exactly one', async (page) => {
    const ON = { cohort: 'returning', choices: { callbacks: 'on' }, tried: [], resolved: { callbacks: 'on' } };
    // With the tropes trial on too, so a stage that rises at the spill is said between the spill and the end card.
    const WITH_STAGES = { cohort: 'returning', choices: { callbacks: 'on', 'trope-reveal': 'on' }, tried: [], resolved: { callbacks: 'on', 'trope-reveal': 'on' } };
    // Three knocks a breath apart, the road ahead cleared and the pie steadied before each, so none of them spills it.
    const knockThrice = (/** @type {string} */ kind) => `(async () => { const r = window.__pieTest.run; for (let i = 0; i < 3; i += 1) { r.things = r.things.filter((t) => t.y < 0); r.hurtT = 0; r.wobble = 0; window.__pieTest.knock({ kind: '${kind}', x: r.x - 10, y: r.y }); await new Promise((ok) => setTimeout(ok, 700)); } return { state: window.__pieTest.state, callbacks: r.callbacks || null, t: r.t }; })()`;
    // On, carried by the porter: a slip with a word at the top, what porters write, and what he wrote, in the book's words.
    await seed(page, { 'lore.switches.v1': WITH_STAGES, 'lore.pie.v1': PLAYER });
    await carryOn(page, '2026-06-01T12:00:00');
    const t0 = await page.ev('window.__pieTest.run.t');
    await page.ev(`window.__pieTest.carrier('porter')`);
    const porter = await page.ev(knockThrice('clerk'));
    if (porter.state !== 'running') throw new Error(`three knocks spilled the pie: ${JSON.stringify(porter)}`);
    if (!(porter.t > t0)) throw new Error('the game clock did not advance');
    if (!porter.callbacks?.landed?.includes('damage')) throw new Error(`the porter's callback did not land: ${JSON.stringify(porter.callbacks)}`);
    if (porter.callbacks.said.length !== 3 || porter.callbacks.said[2] !== 'He wrote his own name.') throw new Error(`it landed other words: ${JSON.stringify(porter.callbacks.said)}`);
    const kept = await page.ev(`({ deeds: JSON.parse(localStorage.getItem('lore.pie.deeds.v1') || '{}'), tropes: JSON.parse(localStorage.getItem('lore.tropes.v1') || '{}') })`);
    if (!Object.values(kept.deeds).some((d) => d?.joke_damage === 1)) throw new Error(`the landing was not kept as a deed: ${JSON.stringify(kept.deeds)}`);
    if (!(kept.tropes.records?.crossed?.lanes > 0)) throw new Error(`landing did not meet records in the lanes: ${JSON.stringify(kept.tropes)}`);
    // A spill meets exactly one in the lanes (tropes.json faces.lanes.moments), and the end card still comes.
    await page.ev(`(() => { const r = window.__pieTest.run; r.wobble = 1.5; r.rattled = 0.6; })()`);
    await page.waitFor(`window.__pieTest.state === 'over'`, { timeoutMs: 8000 });
    const spilled = await page.ev(`JSON.parse(localStorage.getItem('lore.tropes.v1') || '{}')['exactly-one'] || null`);
    if (!(spilled?.crossed?.lanes > 0)) throw new Error(`a spill did not meet exactly one: ${JSON.stringify(spilled)}`);
    // The Genie, with Five's margin heard: the third pane lands his own row for glass, once, and not before.
    await seed(page, { 'lore.switches.v1': ON, 'lore.pie.v1': PLAYER, 'lore.rumours.heard.v1': { 'rumour-haggle': '2026-11-13' } });
    await carryOn(page, '2026-06-01T12:00:00');
    await page.ev(`window.__pieTest.carrier('genie')`);
    const genie = await page.ev(knockThrice('pane'));
    if (!genie.callbacks?.landed?.includes('priced') || genie.callbacks.said.length !== 1) throw new Error(`the Genie's callback did not land once, on the third: ${JSON.stringify(genie.callbacks)}`);
    if (genie.callbacks.said[0] !== 'The Genie looks at the glass as if it were a bill.') throw new Error(`the third pane landed other words: ${JSON.stringify(genie.callbacks.said)}`);
    // The margin not heard: nothing is priced.
    await seed(page, { 'lore.switches.v1': ON, 'lore.pie.v1': PLAYER });
    await carryOn(page, '2026-06-01T12:00:00');
    await page.ev(`window.__pieTest.carrier('genie')`);
    const unheard = await page.ev(knockThrice('post'));
    if (unheard.callbacks?.landed?.length) throw new Error(`a callback landed for a reader who never heard its margin: ${JSON.stringify(unheard.callbacks)}`);
    // Off: nothing calls back.
    await seed(page, { 'lore.pie.v1': PLAYER });
    await carryOn(page, '2026-06-01T12:00:00');
    await page.ev(`window.__pieTest.carrier('porter')`);
    const off = await page.ev(knockThrice('clerk'));
    if (off.callbacks) throw new Error(`with the switch off something called back: ${JSON.stringify(off.callbacks)}`);
  }],
  ['a kept copy of a module gives way to the network, and the offline page lists what was kept', async (page) => {
    // The shelf outlives releases and is older than this release's cache; caches.match() once let it answer forever.
    await page.goto('/charm/?sw=force');
    await page.waitFor(`Boolean(navigator.serviceWorker.controller)`, { timeoutMs: 15000 });
    try {
      const got = await page.ev(`(async () => {
        const shelf = await caches.open('lore-kept-assets-v1');
        const stale = () => new Response('export const STALE = true;', { headers: { 'content-type': 'text/javascript' } });
        await shelf.put('/book/scripts/modules/book-extent.mjs', stale());
        await shelf.put('/book/scripts/modules/book-extent.mjs?v=smoke', stale());
        const plain = await (await fetch('/book/scripts/modules/book-extent.mjs')).text();
        const versioned = await (await fetch('/book/scripts/modules/book-extent.mjs?v=smoke')).text();
        await new Promise((r) => setTimeout(r, 400));
        const kept = await (await shelf.match('/book/scripts/modules/book-extent.mjs')).text();
        return { plain: plain.includes('STALE'), versioned: versioned.includes('STALE'), kept: kept.includes('STALE') };
      })()`);
      if (got.plain) throw new Error('a module with no ?v= token answered from the kept shelf, not the network');
      if (!got.versioned) throw new Error('a versioned module on the kept shelf was not served from it');
      if (got.kept) throw new Error('the answer from the network did not refresh the kept shelf');
      await page.ev(`(async () => {
        const pages = await caches.open('lore-pages-v1');
        const kept = (title) => new Response('<title>' + title + ' · Lore.Land</title>', { headers: { 'content-type': 'text/html' } });
        await pages.put('/book/chapter/01/', kept('The Maps That Look Away'));
        await pages.put('/pie/', kept('The Pie Game'));
      })()`);
      await page.goto('/book/pwa/offline.html');
      await page.waitFor(`!document.getElementById('rooms').hidden`);
      const shelf = await page.ev(`({ chapters: document.getElementById('shelf').textContent, rooms: document.getElementById('rooms').textContent })`);
      if (!shelf.chapters.includes('The Maps That Look Away') || !shelf.rooms.includes('The Pie Game')) throw new Error(`the offline shelf missed a kept page: ${JSON.stringify(shelf)}`);
    } finally {
      await page.ev(`(async () => { for (const r of await navigator.serviceWorker.getRegistrations()) await r.unregister(); for (const k of await caches.keys()) await caches.delete(k); })()`);
    }
  }],
  ['midnight: the lamps are lit up to the stroke, the year turns on it, and Santa goes with it', async (page) => {
    // The real thing, not ?midnight: the page's clock is moved to eleven seconds before the reader's own New Year.
    await seed(page, {});
    await page.beforeLoad(CLOCK_AT(new Date(2027, 0, 1).getTime() - 11000));
    await page.goto('/');
    await page.waitFor(`document.querySelector('.hearth-guest') && document.querySelector('.hearth-plate') && document.querySelectorAll('.nest-hats img').length === 3 && Number(document.querySelector('.midnight')?.dataset.lit) > 1`, { timeoutMs: 10000 });
    const before = await page.ev(`({ lit: document.querySelectorAll('.midnight-lamp.is-lit').length, turned: document.querySelector('.midnight').classList.contains('is-turned'), left: new Date(2027, 0, 1) - Date.now(), clicks: getComputedStyle(document.querySelector('.midnight')).pointerEvents })`);
    if (before.left > 0 && (before.turned || before.lit > 12)) throw new Error(`the year turned early: ${JSON.stringify(before)}`);
    if (before.clicks !== 'none') throw new Error('the lamps take clicks from the page');
    await page.waitFor(`document.querySelector('.midnight.is-turned')`, { timeoutMs: 12000 });
    const after = await page.ev(`({ late: Date.now() - new Date(2027, 0, 1), lit: document.querySelectorAll('.midnight-lamp.is-lit').length, said: document.querySelector('.midnight-said').textContent, guest: Boolean(document.querySelector('.hearth-guest, .hearth-plate, .nest-hats')) })`);
    if (after.late < 0 || after.late > 900 || after.lit !== 13) throw new Error(`the stroke was not on the stroke: ${JSON.stringify(after)}`);
    if (!after.said.includes('2027') || after.guest) throw new Error(`the New Year left something of the old one: ${JSON.stringify(after)}`);
    await page.waitFor(`!document.querySelector('.midnight')`, { timeoutMs: 13000 });
  }],
  ['Santa is in the cast and among the carriers until the New Year, and in neither after it', async (page) => {
    await seed(page, { 'lore.pie.v1': { ...PLAYER, view: { ...PLAYER.view, carrier: 'santa' } } });
    const look = async () => {
      await page.goto('/characters/');
      await page.waitFor(`document.querySelectorAll('#cast-grid > *').length > 10`);
      const cast = await page.ev(`document.getElementById('cast-grid').textContent.includes('Santa')`);
      await page.goto('/pie/?chapter=1');
      await page.waitFor(`window.__pieTest && document.querySelector('[data-pie-card-action]')`);
      await page.ev(`document.querySelector('[data-pie-card-action]').click()`);
      await page.waitFor(`window.__pieTest.run?.carrier`);
      return { cast, carrier: await page.ev(`window.__pieTest.run.carrier.id`) };
    };
    await page.beforeLoad(CLOCK_AT(new Date(2026, 11, 31, 12).getTime()));
    const here = await look();
    if (!here.cast || here.carrier !== 'santa') throw new Error(`Santa was not about on the last day of the year: ${JSON.stringify(here)}`);
    await page.beforeLoad(CLOCK_AT(new Date(2027, 0, 1, 9).getTime()));
    const gone = await look();
    if (gone.cast || gone.carrier === 'santa') throw new Error(`Santa stayed past the New Year: ${JSON.stringify(gone)}`);
  }],
  ['parcels: one taken in the lanes is opened at the next doorstep, and its label can be put on the right parcel', async (page) => {
    await seed(page, { 'lore.pie.v1': { ...PLAYER, view: { ...PLAYER.view, parcels: 'carry', folios: 'off' }, parcels: { kept: { washing: 1 }, tied: [] } } });
    await carryOn(page, '2026-12-20T12:00:00');
    await page.ev(`(() => { const r = __pieTest.run; r.things = r.things.filter((t) => t.y < 0); const p = __pieTest.makeThing('parcel', r.lane); p.parcel = 'jars'; p.y = r.y - 40; r.things.push(p); })()`);
    await page.waitFor(`__pieTest.run.parcel?.id === 'jars'`);
    await page.ev(`__pieTest.enterChapter(2)`);
    await page.waitFor(`JSON.parse(localStorage.getItem('lore.pie.v1')).parcels?.kept?.jars`);
    if (await page.ev(`Boolean(__pieTest.run.parcel)`)) throw new Error('a delivered parcel is still under the arm');
    // Its label is true of exactly one other parcel; the wrong one costs nothing.
    await page.goto('/pie/');
    await page.waitFor(`document.querySelector('[data-pie-parcels-body] [data-label=jars]')`);
    const shelf = await page.ev(`({ kept: document.querySelectorAll('.parcel:not(.is-shut)').length, words: document.querySelector('.parcel-count').textContent })`);
    if (shelf.kept !== 2 || !shelf.words.startsWith('2 of 13')) throw new Error(`the shelf did not keep what was delivered: ${JSON.stringify(shelf)}`);
  }],
  ['folios: a pie carried past a mime’s pane sets the page clear, and that folio stands in front on the wall with its reason', async (page) => {
    await seed(page, { 'lore.pie.v1': { ...PLAYER, view: { ...PLAYER.view, parcels: 'off', folios: 'press' } }, 'lore.switches.v1': { cohort: 'returning', choices: { 'folio-front': 'on' }, tried: [], resolved: { 'folio-front': 'on' } } });
    await carryOn(page, '2026-12-20T12:00:00');
    const id = await page.ev(`(async () => { const piece = (await (await fetch('/book/content/world/worktable.json')).json()).pieces[2]; const r = __pieTest.run; r.things = r.things.filter((t) => t.y < 0); const lane = r.lane > 0 ? r.lane - 1 : r.lane + 1; const pane = __pieTest.makeThing('mimewall', lane); pane.folio = piece; pane.y = r.y - 30; r.things.push(pane); return piece.id; })()`);
    await page.waitFor(`JSON.parse(localStorage.getItem('lore.pie.v1')).folios?.[${JSON.stringify(id)}] === 'clear'`);
    await page.goto('/folios/');
    await page.waitFor(`document.querySelector('#worktable .worktable-card')`);
    const wall = await page.ev(`(() => { const c = document.querySelector('#worktable .worktable-card'); return { id: c.dataset.folio, front: c.classList.contains('is-front'), why: c.querySelector('.worktable-why')?.textContent || '', set: c.querySelector('.worktable-set')?.textContent || '', each: [...document.querySelectorAll('#worktable .worktable-card')].every((x) => x.querySelector('.worktable-because')) }; })()`);
    if (wall.id !== id || !wall.front || wall.why.length < 12 || !wall.set.includes('clear') || !wall.each) throw new Error(`the wall does not say why: ${JSON.stringify(wall)}`);
  }],
  ['a copy lined at the binder’s is lined in the chapters, and pictures among the words come only when asked for', async (page) => {
    await seed(page, { 'lore.switches.v1': { cohort: 'returning', choices: {}, tried: [], resolved: {} } });
    await page.goto('/');
    await page.waitFor(`document.querySelector('.bindery-phrase[data-choice=lining]')?.dataset.told`);
    await page.ev(`document.querySelector('.bindery-phrase[data-choice=lining]').click()`);
    const lining = await page.ev(`document.querySelector('.endpapers')?.dataset.lining`);
    if (!lining) throw new Error('the binder’s sentence lined nothing');
    await page.goto('/book/chapter/06/');
    await page.waitFor(`document.querySelector('.endpapers')?.dataset.lining === ${JSON.stringify(lining)} && document.documentElement.dataset.switchesReady`);
    const shown = `getComputedStyle(document.querySelector('.chapter-figure--inset')).display !== 'none'`;
    if (await page.ev(shown)) throw new Error('a returning reader’s page changed under them');
    await seed(page, { 'lore.switches.v1': { cohort: 'returning', choices: { 'plates-inside': 'on' }, tried: [], resolved: {} } });
    await page.goto('/book/chapter/06/');
    await page.waitFor(`document.documentElement.dataset.switchPlatesInside === 'on'`);
    if (!(await page.ev(shown))) throw new Error('the picture asked for did not come');
  }],
  ['pages that open on words lay no photograph under them, and their pictures arrive', async (page) => {
    for (const [route, picture] of [['/world/civic-magic.html', '.hub-hero-media img'], ['/world/boonberry-commons.html', '.hub-hero-media img'],
      ['/book/timeline.html', '.timeline-row img'], ['/pie/unlocks/', '.unlock-card-plate img'],
      ['/almanac/', '#antiques .almanac-plate img'], ['/folios/', '.folio-how-plate img'], ['/topics/', ''], ['/zine/', ''], ['/characters/boof.html', '']]) {
      await page.goto(route);
      await page.waitFor(`document.readyState === 'complete'`);
      if (await page.ev(`getComputedStyle(document.body).backgroundImage.includes('celestial_sun')`)) throw new Error(`${route} has the sun photograph under its words: name its scene on the body`);
      if (!picture) continue;
      await page.ev(`document.querySelector(${JSON.stringify(picture)}).scrollIntoView({ block: 'center', behavior: 'instant' })`);
      await page.waitFor(`document.querySelector(${JSON.stringify(picture)}).naturalWidth > 0`);
    }
  }],
  ['a long picture on a phone is followed from one end to the other, and stays whole when less motion is asked for', async (page) => {
    await page.setViewport(390, 800, { mobile: true });
    await seed(page, { 'lore.switches.v1': { cohort: 'new', choices: { 'plates-inside': 'on' }, tried: [], resolved: {} } });
    await page.goto('/book/chapter/25/');
    await page.waitFor(`document.documentElement.dataset.switchPlatesInside === 'on'`);
    /** @param {string} block */
    const at = (block) => page.ev(`(async () => {
      const img = document.querySelector('.chapter-figure--long img');
      img.scrollIntoView({ block: ${JSON.stringify(block)}, behavior: 'instant' });
      await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
      return { x: parseFloat(getComputedStyle(img).objectPosition), tall: img.clientHeight };
    })()`);
    const low = await at('end');
    const high = await at('start');
    if (low.tall < 140) throw new Error(`the picture is a ribbon ${low.tall}px tall`);
    if (!(low.x < 15 && high.x > 85)) throw new Error(`it is not followed end to end: ${JSON.stringify({ low, high })}`);
    await page.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
    const still = await at('center');
    if (still.x !== 50 || still.tall > 90) throw new Error(`with less motion the whole of it does not show: ${JSON.stringify(still)}`);
  }],
  ['the list of every chapter has its menu on a phone', async (page) => {
    await page.setViewport(390, 800, { mobile: true });
    await page.goto('/book/timeline.html');
    await page.waitFor(`document.querySelector('.hub-menu-toggle')`);
    await page.ev(`document.querySelector('.hub-menu-toggle').click()`);
    await page.waitFor(`getComputedStyle(document.querySelector('.hub-nav')).display !== 'none'`);
  }],
  ['a tap on the game before it has arrived is kept, and answered when it does', async (page) => {
    // Tapped the moment each button is parsed, long before any module has run.
    await page.beforeLoad(`new MutationObserver((_, seen) => { const b = document.querySelector('[data-pie-setup-toggle]'); if (b && window.pieEarlyTap) { seen.disconnect(); b.click(); window.tapped = b.getAttribute('aria-busy'); } }).observe(document, { childList: true, subtree: true });`);
    await page.goto('/pie/');
    if (await page.ev('window.tapped') !== 'true') throw new Error('the early tap was not marked as kept');
    await page.waitFor(`document.querySelector('.pie-setup-chapter-says')?.textContent.includes('sit')`);
    if (await page.ev(`Boolean(document.querySelector('[data-pie-game] [aria-busy]') || window.pieEarlyTap)`)) throw new Error('the tap was answered and still shows as waiting');
  }],
  ['the new road is for somebody new: a returning player keeps the road, the gauge, the hand-over, the clothes and the sound they had', async (page) => {
    await page.setViewport(1200, 900);
    const at = () => page.ev(`Object.fromEntries(${JSON.stringify(Object.keys(NEW_ROAD))}.map((k) => [k, __pieTest.setting(k)]))`);
    await seed(page, {});
    await page.goto('/pie/');
    await page.waitFor('window.__pieTest');
    const first = await at();
    if (JSON.stringify(first) !== JSON.stringify(NEW_ROAD)) throw new Error(`a first visit did not get the new road: ${JSON.stringify(first)}`);
    await setupAt(page, 'yours');
    const told = await page.ev(`[...document.querySelectorAll('.pie-setup-ledger [data-ledger]')].map((li) => li.dataset.ledger)`);
    for (const key of Object.keys(NEW_ROAD)) if (told.includes(key)) throw new Error(`a first visit is told it chose ${key}`);
    await seed(page, { 'lore.pie.v1': { best: 9, runs: 4, view: {}, sound: false, met: [], cards: [] } });
    await page.goto('/pie/');
    await page.waitFor('window.__pieTest');
    const was = await at();
    if (Object.values(was).join() !== 'moves,chance,plain,gauge,quick,own,plain') throw new Error(`a returning player was moved off what they had: ${JSON.stringify(was)}`);
  }],
  ['caught in a way: a hop over something low, then a boonberry, is a tossed one; its square is stamped and stays, and the ledger shows it', async (page) => {
    await page.setViewport(1200, 900);
    await newRoad(page);
    await page.ev(`(() => { const T = __pieTest; const r = T.run; r.things = r.things.filter((t) => t.y < 0); r.aura = 0.6; r.filling = 0.6; const s = T.makeThing('stone', r.lane); Object.assign(s, { x: r.x, y: r.y - 64 }); r.things.push(s); T.jump(); })()`);
    await page.waitFor(`__pieTest.run.hands?.some((h) => h.id === 'toss')`, { timeoutMs: 4000 });
    await page.ev(`(() => { const T = __pieTest; const r = T.run; r.things = r.things.filter((t) => t.y < 0); const b = T.makeThing('berry', r.lane); Object.assign(b, { x: r.x, y: r.y }); r.things.push(b); })()`);
    await page.waitFor(`__pieTest.run.bowl.length === 1`, { timeoutMs: 4000 });
    const now = await page.ev(`({ hands: __pieTest.run.hands.length, pairs: Object.keys(__pieTest.run.pairs || {}), kept: JSON.parse(localStorage.getItem('lore.pie.v1')).ways })`);
    if (now.hands !== 0 || !now.pairs.includes('berry:toss') || !now.kept?.['berry:toss']) throw new Error(`a boonberry caught after a hop was not a tossed one: ${JSON.stringify(now)}`);
    await setupAt(page, 'kept');
    await page.waitFor(`document.querySelector('.pie-kept-grid [data-pair="berry:toss"].is-stamped')`);
    const grid = await page.ev(`({ cells: document.querySelectorAll('.pie-kept-grid td[data-pair]').length, stamped: document.querySelectorAll('.pie-kept-grid .is-stamped').length, says: document.querySelector('.pie-kept-grid [data-pair="berry:toss"]').textContent, garments: document.querySelectorAll('.pie-kept-clothes li').length })`);
    if (grid.cells !== 25 || grid.stamped < 1 || !/caught 1 time/.test(grid.says) || grid.garments !== 6) throw new Error(`the ledger does not show the grid as it is kept: ${JSON.stringify(grid)}`);
  }],
  ['hand to hand: two people wait, a step into one\u2019s lane gives them the pie, what was worn goes with it, and the road never stops', async (page) => {
    await page.setViewport(1200, 900);
    await newRoad(page, { view: { carrier: 'clown', hat: 'ask' } });
    await page.ev(`(() => { const T = __pieTest; const r = T.run; r.things = []; r.lane = 2; r.x = T.laneX(2); r.wobble = 0.1; r.moveT = 1; r.offerDue = true; T.spawnRow(); })()`);
    const met = await page.ev(`(() => { const r = __pieTest.run; const w = r.things.filter((t) => t.kind === 'relief'); r.things = w; w.forEach((t) => { t.y = r.y - 40; }); return { from: r.carrier.id, who: w.map((t) => [t.lane, t.who.id]), t: r.t }; })()`);
    if (met.who.length !== 2 || met.who.some((/** @type {[number, string]} */ [lane, id]) => lane === 2 || id === met.from)) throw new Error(`two others were to wait to either side: ${JSON.stringify(met)}`);
    const [lane, id] = met.who[0];
    await page.ev(`(async () => { for (let i = 0; i < ${Math.abs(lane - 2)}; i += 1) { document.dispatchEvent(new KeyboardEvent('keydown', { key: '${lane < 2 ? 'ArrowLeft' : 'ArrowRight'}', bubbles: true })); await new Promise((ok) => setTimeout(ok, 140)); } })()`);
    await page.waitFor(`__pieTest.run.carrier.id === ${JSON.stringify(id)}`, { timeoutMs: 5000 });
    await page.waitFor(`__pieTest.run.cleanPasses === 1 && !__pieTest.run.pass`, { timeoutMs: 5000 });
    const after = await page.ev(`({ state: __pieTest.state, t: __pieTest.run.t, wobble: __pieTest.run.wobble, wear: __pieTest.run.wear, waiting: __pieTest.run.things.filter((t) => t.kind === 'relief' && t.waits !== false).length, spill: Boolean(__pieTest.run.spill) })`);
    if (after.state !== 'running' || after.spill || !(after.t > met.t + 1)) throw new Error(`the road stopped for the pass: ${JSON.stringify({ met, after })}`);
    if (after.wear !== (id === 'clown' ? '' : 'ruff')) throw new Error(`the clown's ruff did not go with the pie: ${JSON.stringify(after)}`);
    if (after.waiting) throw new Error('somebody is still waiting for a pie that has been handed on');
  }],
  ['the end of a carry says what tipped it, and on a small phone Play again is in reach', async (page) => {
    await page.setViewport(360, 640, { mobile: true });
    await newRoad(page, { more: { clothes: { ruff: { worn: 1, home: 0, marks: ['flour'] } } } });
    await page.ev(`(() => { const T = __pieTest; const r = T.run; Object.assign(r, { tips: { step: 4.1, land: 1.9, hurry: 0.8, knock: 0.7 }, recipesMade: ['set_jam', 'savoury'], bestPie: { id: 'set_jam', ways: ['toss'], name: 'tossed set jam' }, stamps: 2, passes: 1, cleanPasses: 1 }); T.spill('wobble'); })()`);
    await page.waitFor(`__pieTest.state === 'over' && document.querySelector('[data-pie-card-action]')?.offsetParent`, { timeoutMs: 9000 });
    const end = await page.ev(`(() => { const c = document.querySelector('.pie-card').getBoundingClientRect(); const b = document.querySelector('[data-pie-card-action]').getBoundingClientRect(); const hit = document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2); return { says: document.querySelector('.pie-card').textContent, reach: b.top >= c.top - 1 && b.bottom <= c.bottom + 1, hit: Boolean(hit?.closest('[data-pie-card-action]')) }; })()`);
    if (!/heavy landings/i.test(end.says) || !/ruff/i.test(end.says)) throw new Error(`the end card does not say what tipped it or what is cut for it: ${end.says.slice(0, 400)}`);
    if (!end.reach || !end.hit) throw new Error(`Play again is out of reach on a small phone: ${JSON.stringify({ reach: end.reach, hit: end.hit })}`);
  }],
  ['the grid and the wardrobe go out on the save line, are begun again alone, and are put back', async (page) => {
    await seed(page, { 'lore.pie.v1': { ...PLAYER, best: 41, ways: { 'berry:toss': 4, 'flour:held': 2 }, clothes: { ruff: { worn: 3, home: 1, marks: ['flour', 'bane'] } } } });
    await page.goto('/pie/?chapter=3');
    await setupAt(page, 'yours');
    const line = await page.ev(`document.querySelector('.pie-setup-save-line')?.textContent || ''`);
    if (!/berry_toss_4/.test(line) || !/ruff_3_1_flour_bane/.test(line)) throw new Error(`the line leaves out the grid or the clothes: ${line}`);
    const whole = await page.ev(`(async () => { const seed = await import('/book/scripts/vendor/spw-seed.mjs'); const c = seed.parse(${JSON.stringify(line)}, { lexProfile: 'prose' }).completeness; return c.complete && !c.proseFallback; })()`);
    if (!whole) throw new Error(`the line does not read whole with the parser: ${line}`);
    const press = (/** @type {string} */ words) => page.ev(`(() => { const b = [...document.querySelectorAll('[data-pie-setup] .pie-setup-give')].find((x) => x.textContent.trim() === ${JSON.stringify(words)}); if (!b) return false; b.click(); b.click(); return true; })()`);
    if (!(await press('Begin ways and clothes again'))) throw new Error('no way to begin the grid and the clothes again');
    await page.waitFor(`document.readyState === 'complete' && !JSON.parse(localStorage.getItem('lore.pie.v1')).ways && localStorage.getItem('lore.pie.setaside.v1')`, { timeoutMs: 8000 });
    const left = await page.ev(`JSON.parse(localStorage.getItem('lore.pie.v1'))`);
    if (left.best !== 41 || left.clothes) throw new Error(`beginning the grid again took the wrong things: ${JSON.stringify(left)}`);
    await page.waitFor(`window.__pieTest && document.querySelector('[data-pie-setup-toggle]')`);
    await setupAt(page, 'yours');
    if (!(await press('Put it back'))) throw new Error('nothing offered to put back');
    await page.waitFor(`document.readyState === 'complete' && JSON.parse(localStorage.getItem('lore.pie.v1')).ways?.['berry:toss'] === 4 && JSON.parse(localStorage.getItem('lore.pie.v1')).clothes?.ruff?.home === 1`, { timeoutMs: 8000 });
  }],
  ['with Answers on the music leans and is still heard, and with it off again it goes straight through', async (page) => {
    // The audition page measures at the speakers. The bed plays while the pie tips to its edge and back.
    await page.goto('/tools/audio_synthesis/pie-sound-audition.html');
    await page.waitFor(`typeof window.__events === 'function'`, { timeoutMs: 20000 });
    const heard = async (/** @type {string} */ answers) => page.ev(`(async () => { window.__engines.after.setSoundConfig({ answers: ${JSON.stringify(answers)} }); const events = [{ t: 0, hook: 'setMusicBed', args: [true] }, ...Array.from({ length: 24 }, (_, i) => ({ t: 0.4 + i * 0.12, hook: 'setSoundTilt', args: [Math.sin((i / 23) * Math.PI) * 0.95, 0.9, false] })), { t: 3.6, hook: 'setMusicBed', args: [false] }]; const r = await window.__events(events); return r.level; })()`);
    const levels = [await heard('plain'), await heard('full'), await heard('plain')];
    if (levels.some((l) => !(l > -70))) throw new Error(`the music went silent: ${levels.map((l) => Number(l).toFixed(1)).join(', ')} dB`);
    if (Math.max(...levels) - Math.min(...levels) > 6) throw new Error(`the music changes level with the answers: ${levels.map((l) => Number(l).toFixed(1)).join(', ')} dB`);
  }],
  ['editor: the sticker & profile card studio renders, stamps stickers, and writes Spw invites', async (page) => {
    await page.goto('/editor/');
    await page.waitFor(`Boolean(document.querySelector('svg.editor-canvas-svg [data-sticker-id]'))`, { timeoutMs: 8000 });
    const beforeCount = await page.ev(`document.querySelectorAll('svg.editor-canvas-svg [data-sticker-id]').length`);
    await page.ev(`document.querySelector('[data-editor-trope-stickers] .editor-sticker-btn')?.click()`);
    await page.waitFor(`document.querySelectorAll('svg.editor-canvas-svg [data-sticker-id]').length > ${beforeCount}`, { timeoutMs: 4000 });
    const out = await page.ev(`({ spw: document.querySelector('[data-editor-spw]')?.textContent || '', invite: document.querySelector('[data-editor-play-invite]')?.getAttribute('href') || '', stickers: document.querySelectorAll('svg.editor-canvas-svg [data-sticker-id]').length })`);
    if (out.stickers !== beforeCount + 1) throw new Error(`stamping did not add one sticker: ${JSON.stringify(out)}`);
    if (!/^\^card\[profile\]/.test(out.spw)) throw new Error(`missing Spw card output: ${out.spw}`);
    if (!out.invite.includes('/pie/?')) throw new Error(`missing playable pie invite href: ${out.invite}`);
  }]
];

// SMOKE_ONLY=pattern runs only the scenarios whose names match it (case aside), for walking one change quickly.
const CHOSEN = process.env.SMOKE_ONLY ? SCENARIOS.filter(([name]) => new RegExp(String(process.env.SMOKE_ONLY), 'i').test(name)) : SCENARIOS;
/** @type {number} */
let failures;
try {
failures = await withHarness({
  root: ROOT,
  allowDotPaths: ['.spw', '.well-known'],
  denyPaths: ['.spw/_workbench', '.spw/tools', 'node_modules', '.studio'],
  transforms: [{ path: 'book/scripts/home/pie-game.mjs', apply: (text) => {
    if (!text.includes(HOOK_AT)) throw new Error('browser-smoke: the hook point has moved in pie-game.mjs');
    return text.replace(HOOK_AT, HOOK + HOOK_AT);
  } }]
}, async (harness) => {
  let failed = 0;
  for (const [name, run] of CHOSEN) {
    /** @type {Page | null} */
    let page = null;
    try {
      page = await harness.open();
      // Each scenario starts as a first visit: what the one before it kept must not decide whether this one passes.
      await page.send('Storage.clearDataForOrigin', { origin: harness.baseUrl, storageTypes: 'local_storage' });
      await run(page);
      const { exceptions } = page.problems();
      if (exceptions.length) throw new Error(`uncaught: ${exceptions[0].split('\n')[0]}`);
      console.log(`  ok  ${name}`);
    } catch (error) {
      failed += 1;
      console.error(`  FAIL ${name}\n       ${error instanceof Error ? error.message : String(error)}`);
    }
    await page?.close();
  }
  return failed;
});
} catch (error) {
  // The browser itself could not start or stay up, which says nothing about the site.
  console.error(`smoke[blocked]{${error instanceof Error ? error.message : String(error)}}`);
  process.exit(2);
}
console.log(`smoke[${failures ? 'fail' : 'ok'}]{${CHOSEN.length - failures} of ${CHOSEN.length}${CHOSEN.length < SCENARIOS.length ? `, chosen by SMOKE_ONLY from ${SCENARIOS.length}` : ''}}`);
process.exit(failures ? 1 : 0);
