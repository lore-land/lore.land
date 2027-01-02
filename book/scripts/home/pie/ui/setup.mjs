/**
 * pie/ui/setup.mjs — Setup drawer/sheet, layout presets, hold selector, ^board{}
 * Spw line editor, sound clusters, domain tuning dials, cabinet & story strip
 * resize grips, and pinch/ctrl-wheel zoom for Exactly One Pie.
 */

import { narrativeBoardSummary, SECTION_NARRATIVE } from '../menu/teach.mjs';
import { initSetupTabs, LIVE_DIALS } from './setup-tabs.mjs';
import { NEWCOMER, freezeRecord } from '../sim/record.mjs';
import { keptBody } from './kept-shelf.mjs';
import { ledgerIO } from './ledger-io.mjs';
import { TASTES } from '../sim/tastes.mjs';
import { workshop } from '../story/meetings.mjs';
import { PRESETS, presetOf } from '../sim/challenge.mjs';
import { DEFAULT_CACHE_RELEASE } from '../../../modules/cache-context.mjs';

const KINETIC = ['kineticSolo', 'kineticFollow', 'kineticResponse', 'kineticFoley', 'lattice', 'viscosity', 'refraction', 'suspension', 'kineticBand'];

const LAYOUTS = Object.freeze([
  ['lanes', 'Lanes first', 'The screen as large as the window allows; the story as a caption in the lanes; nothing else in the way.'],
  ['story_focus', 'Story & lanes', 'Generous, high-contrast prose beside the lanes (or a roomy reading strip under on phones), with narrator captions and zero side clutter.'],
  ['reader', 'Reader', 'The story beside the screen (under it on a phone), large, a passage at a time; the caption box kept.'],
  ['quiet_carry', 'Quiet carry', 'Centered lanes with crisp in-lane subtitles only — no side panels, no heights strip, pure flow through the chapter.'],
  ['tactician', 'Tactician', 'Heights shown with every part, the show in its window, the story on the road where you can step on its words.'],
  ['comic', 'Comic page', 'Every panel: the caption, heights and its meanwhile, the show window, the story as a caption.'],
  ['book_first', 'Book first', 'The story has the larger share: a wide column beside the lanes (a tall strip under them on a phone), set large. For reading the chapter while a carry goes by.'],
  ['large_print', 'Large print', 'Everything that is read, larger and held longer: plain wide-set letters, airy lines, a large slow caption, big buttons with their words.'],
  ['arranged', 'Arranged for this screen', 'Every panel in view, each where this screen holds it best: beside the lanes on a tablet or a phone on its side, under them on a phone held up (the caption riding the lanes), spread either side on a desk.']
]);

const VIEWS = Object.freeze([
  ['The lanes, drawn', '✓', '✓', '✕', '·', '✕'],
  ['The board (▢ Show)', '✓', '✓', '·', '·', '✕'],
  ['⤒ Heights strip', '✕', '·', '✓', '✓', '✕'],
  ['The show window', '·', '✕', '·', '✓', '·'],
  ['The story beside', '·', '·', '·', '✕', '✓'],
  ['The story in the lanes', '·', '✕', '·', '·', '✓']
]);

const LAYOUT_MINIS = Object.freeze({
  lanes: [['lanes', 34, 3, 32, 50]],
  story_focus: [['words', 4, 4, 38, 48], ['lanes', 46, 3, 32, 50], ['caption', 80, 4, 16, 16]],
  reader: [['words', 4, 6, 26, 48], ['lanes', 34, 3, 32, 50], ['caption', 70, 6, 26, 14]],
  quiet_carry: [['lanes', 32, 3, 36, 50], ['caption', 36, 9, 28, 9]],
  tactician: [['lanes', 20, 3, 32, 50], ['heights', 56, 6, 40, 22], ['show', 56, 32, 24, 18]],
  comic: [['caption', 56, 4, 40, 12], ['heights', 56, 19, 40, 18], ['show', 56, 40, 24, 13], ['lanes', 20, 3, 32, 50]],
  book_first: [['words', 4, 4, 52, 48], ['lanes', 62, 8, 26, 40], ['caption', 62, 50, 26, 4]],
  large_print: [['words', 4, 6, 30, 44], ['lanes', 38, 3, 32, 50], ['caption', 74, 6, 22, 22], ['tools', 74, 40, 22, 10]],
  arranged: [['words', 4, 6, 24, 30], ['lanes', 32, 3, 32, 50], ['caption', 68, 6, 28, 12], ['heights', 68, 21, 28, 18]]
});

const MAP_PARTS = Object.freeze([
  ['.pie-flow-prose', 'words', 'Story'], ['.pie-flow-wonders', 'side', 'Wonders'], ['.pie-caption', 'caption', 'Caption'],
  ['.pie-heights', 'heights', 'Heights'], ['.pie-show-inset', 'show', 'Show'], ['.pie-screen', 'lanes', 'Lanes'],
  ['.pie-tools', 'tools', 'Switches'], ['.pie-thumbs', 'tools', 'Pad']
]);

const SOUND_CLUSTERS = Object.freeze([
  ['company', 'In step', 'Kinetic Grammar · full replies', { music: 'kinetic', kineticFollow: 'play', kineticSolo: 'all', kineticResponse: 1, glow: 'beat', answers: 'full' }],
  ['after_hours', 'After hours', 'Kinetic Grammar · gentle swing', { music: 'kinetic', kineticFollow: 'play', kineticSolo: 'all', kineticResponse: 0.5, feel: 'jazz', swing: 'lilt', glow: 'bar', ear: 'warm' }],
  ['storybook', 'Storybook', 'Even & folk-scored', { music: 'full', themes: 'themes', glow: 'bar', cues: 'shaped', feel: 'written', swing: 'chapter', voicing: 'folk', motifCues: 'room', songSpace: 'natural', mix: 'balanced', ear: 'open' }],
  ['hearth_jazz', 'Hearth jazz', 'Deep pocket, vibes & cues', { music: 'full', themes: 'themes', glow: 'beat', cues: 'shaped', feel: 'jazz', swing: 'deep', voicing: 'warm', motifCues: 'board', songSpace: 'hall', mix: 'music', ear: 'warm' }],
  ['gravy_hallway', 'Gravy hallway', 'Swung late-hour brass & pocket', { music: 'full', themes: 'themes', glow: 'beat', cues: 'shaped', feel: 'jazz', swing: 'deep', voicing: 'velvet', motifCues: 'board', songSpace: 'hall', mix: 'music', ear: 'warm' }],
  ['night_school', 'Night school', 'Clean fourths, chalk pulse & study', { music: 'full', themes: 'themes', glow: 'bar', cues: 'shaped', feel: 'written', swing: 'lilt', voicing: 'bright', motifCues: 'room', songSpace: 'natural', mix: 'balanced', ear: 'near' }],
  ['by_ear', 'By ear', 'Strong lane & motif cues', { music: 'groove', themes: 'calls', glow: 'beat', cues: 'shaped', feel: 'jazz', swing: 'lilt', voicing: 'bright', motifCues: 'board', songSpace: 'natural', mix: 'ear', ear: 'bright' }],
  ['hushed', 'Hushed', 'Close room, straight time', { music: 'quiet', themes: 'calls', glow: 'off', cues: 'one', feel: 'written', swing: 'straight', voicing: 'velvet', motifCues: 'off', songSpace: 'close', mix: 'balanced', ear: 'hush' }]
]);

const MOTIF_FORMS = Object.freeze({
  prime: 'The original phrase',
  fragment: 'A shorter piece of the phrase',
  sequence: 'The phrase begins higher',
  retrograde: 'The phrase travels backwards',
  inversion: 'The phrase turns upside down',
  augment: 'The phrase takes more time',
  answer: 'The phrase answers from higher up',
  resolve: 'The phrase comes to rest on a guiding note'
});

/* Setup's sections that are drawn rather than listed: [title, icon, the word on its tab]. The listed ones take theirs
 * from SETUP_GROUPS. SETUP_CHAPTERS (pie-frame.mjs) says which chapter each belongs to, and the order they are walked. */
const DRAWN = Object.freeze({
  listen: ['Listen to character replies', 'sound', 'Listen'],
  workshop: ['How things work', 'setup', 'World'],
  layouts: ['Layouts and holds', 'screen', 'Layouts'],
  tuning: ['Game feel', 'setup', 'Feel'],
  tropes: ['Tropes', 'labels', 'Tropes'],
  trials: ['Trials', 'ask', 'Trials'],
  kept: ['Caught and worn', 'grid', 'Caught'],
  yours: ['What you changed', 'begin', 'Yours'],
  guide: ['Guide', 'book', 'Guide']
});
const TAB_WORDS = Object.freeze({ practice: 'Practice', screen: 'Screen', controls: 'Buttons', touch: 'Touch', story: 'Story', reading: 'Reading', cards: 'Cards', board: 'Board', music: 'Mix', kitchen: 'Tastes', cast: 'Cast', challenge: 'Day' });
/* Words a drawn section answers to in the find field, beside its own title. */
const FIND_WORDS = Object.freeze({
  listen: 'preview audition kinetic grammar boof clown clerk bread neighbour samples percussion',
  music: 'music sound presets mix jazz kinetic grammar foley live ensemble volume',
  kitchen: 'food baking sweet savoury crisp clown appetite garden ingredients',
  workshop: 'story branch plumbing pipes green gwobbles rocket moon garage boof roommate engineer detail',
  layouts: 'layout hold thumb desk tablet phone reader comic tactician arranged large print book first board line link share',
  tuning: 'feel dial contrast squash recovery grace minigame energy tuning desk',
  tropes: 'trope follow track crossing stage seed hint named',
  trials: 'trial switch try places reactions anthills seasons shelves mimes callbacks',
  kept: 'caught ways grid held tossed turned slow in time five things clothes worn wardrobe garment strap waistcoat collar ruff apron ribbon marks',
  yours: 'changed customised reset default undo board line link',
  guide: 'guide help views matrix pinch'
});

const PINCH_LIMITS = { size: [0.8, 1.45], flowSize: [0.8, 1.6] };
const miniBlocks = (blocks, w = 100, h = 56) => `<svg viewBox="0 0 ${w} ${h}" aria-hidden="true" class="pie-mini"><rect class="pie-mini-window" x="0.5" y="0.5" width="${w - 1}" height="${h - 1}" rx="2.5"/>${blocks.map(([kind, x, y, bw, bh]) => `<rect class="pie-mini-${kind}" x="${x}" y="${y}" width="${bw}" height="${bh}" rx="1.2"/>`).join('')}</svg>`;

/**
 * Initialize Setup sheet, layout arrangement, resize grips, and pinch scaling.
 * @param {object} deps
 */
export function initPieSetup({
  root, record, W, H, LANES, clamp, nodeOf,
  SETUP, SETUP_GROUPS, SETUP_CHAPTERS, HOLDS, HEIGHTS_DEFAULTS, TUNING_DOMAINS, TUNING_KEY,
  CARRIERS, carriersNow, characterOf, carrierStats, CHARACTERS, MODELS, portraitSVG, hasMet,
  RECIPES, readRecipeDiscoveries, recipeLedger, getRecipeChapter,
  STAGES, getTropes, tropeStage, tropeRevealOn, drawSprite, SPRITE_KINDS,
  loadSwitches, refreshSwitches, getState, passing, boardHourSays, chapterWords, setStill, refreshColors, sceneOf, totalChapters,
  planPanels, settlePlan, suggestHold, holdMini, boardLine, readBoardLine,
  icon, iconForGlyph, teachLine, handsLine, leanSentence, jokeOf,
  loadParser, foundRhythms, unlockMechanics, standing, parseTuningDomains, effectiveDomain, visitSpells,
  primeAudio, wapSound, feelSample, playTone, laneWarning, playBoardMotifCue, previewKinetic, auditionChapterProgression,
  setMusicBed, setSoundTextures, setSoundFeel, setSoundConfig, setSoundCarrier,
  conductor, levelData, heightsPanel,
  getRun, getChosenStartChapter, getBoard, getFullOn, getPanelPlan, setPanelPlan, setGlassFoot,
  getVisitBoard, setVisitBoard, getFlowProse, getFlowMeasure, setFlowMeasure,
  getCreatorStyle, getSavedTuningDomains, setSavedTuningDomains, getTuningDomains, setTuningDomains, keepTuningDomains,
  domainTune, writeRecord, applyBoardView, applyView, applyShow, setFull, fit, fillingNow,
  storyInMode, themesOn, teachOn, progress, say
}) {
  const cabinetVoyage = root.closest('.pie-voyage');
  const setupBtn = root.querySelector('[data-pie-setup-toggle]');
  const setupOut = root.querySelector('[data-pie-setup]');
  const flowProseBox = document.querySelector('.pie-flow-prose');
  const flowHome = flowProseBox?.parentElement;
  const setting = (key) => { const def = SETUP.find(([k]) => k === key)?.[3]; return record.view[key] ?? def; };
  // Whether the lanes fill the screen is the game's to say (pie-game.mjs filling(): Fill chosen, or a phone on its side).
  const filling = () => fillingNow();
  let activeGroup = record.view?.setupTab || 'layouts';
  let boardExchangeOpen = false;
  const openFolds = new Set();
  let findQuery = '';
  let inkShown = 'cover';
  let pastedSave = '';   // a ^save{ … } pasted on the page, waiting for Ledger › Yours to read it
  // Every section, in the order a hand walks them: its chapter, its names, and the rows it lists (none if drawn).
  const SECTIONS = SETUP_CHAPTERS.flatMap(([chapter, , , ids]) => ids.map((id) => {
    const group = SETUP_GROUPS.find(([gid]) => gid === id);
    return group
      ? { id, chapter, title: group[1], icon: group[2], words: TAB_WORDS[id] || group[1], keys: group[3] }
      : { id, chapter, title: DRAWN[id][0], icon: DRAWN[id][1], words: DRAWN[id][2], keys: null };
  }));
  const sectionOfKey = (key) => (key === 'hold' ? 'layouts' : SECTIONS.find((section) => section.keys?.includes(key))?.id || 'layouts');
  const tabs = initSetupTabs({
    record, nodeOf, setting, say, cabinetVoyage,
    repaint: () => { paintSetup(); requestAnimationFrame(placeSetup); },
    CARRIERS, carriersNow, characterOf, carrierStats, CHARACTERS, MODELS, portraitSVG, hasMet,
    STAGES, RECIPES, readRecipeDiscoveries, recipeLedger, getRecipeChapter,
    getTropes, tropeStage, tropeRevealOn, drawSprite, SPRITE_KINDS,
    loadSwitches, refreshSwitches, getRun, getState, passing, boardHourSays, chapterWords,
    sceneOf, totalChapters, currentChapter: () => getRun()?.chapter || getChosenStartChapter()
  });

  const coarseQuery = window.matchMedia('(pointer: coarse)');
  const viewportBox = () => {
    const vv = window.visualViewport;
    return {
      vw: Math.round(vv?.width || document.documentElement.clientWidth || window.innerWidth),
      vh: Math.round(vv?.height || window.innerHeight),
      top: Math.round(vv?.offsetTop || 0),
      bottomGap: Math.max(0, Math.round(window.innerHeight - ((vv?.offsetTop || 0) + (vv?.height || window.innerHeight))))
    };
  };
  function shortWindow() {
    const { vw, vh } = viewportBox();
    return vh < 36 * 16 && vw > vh * 1.15;
  }
  const placeNow = () => (filling() ? 'over' : null) || record.view.controlsPlace || getPanelPlan()?.place || (shortWindow() && coarseQuery.matches ? 'edges' : 'under');

  const roomFor = (desktop) => {
    const pageW = cabinetVoyage?.clientWidth || 360;
    const tracks = cabinetVoyage?.dataset.tracks;
    const panelPlan = getPanelPlan();
    if (tracks === 'solo') return pageW;
    if (panelPlan?.arrangement === 'side' || tracks === 'pair') return Math.max(240, pageW - 15 * 16 - 24);
    const deskRoom = Math.min(window.innerWidth * (cabinetVoyage.classList.contains('is-story-under') ? 0.5 : 0.42), 760);
    if (panelPlan?.arrangement === 'spread') return Math.max(240, Math.min(deskRoom, pageW - 2 * (15 * 16 + 24)));
    return desktop ? deskRoom : pageW;
  };

  function cabinetRoom() {
    const screenEl = root.querySelector('.pie-screen');
    if (!screenEl || !cabinetVoyage) return null;
    const desktop = window.matchMedia('(min-width: 62rem)').matches;
    const topGap = desktop ? parseFloat(getComputedStyle(root).top) || 72 : 8;
    const pad = root.offsetWidth - screenEl.offsetWidth;
    const room = roomFor(desktop);
    const gap = parseFloat(getComputedStyle(root).rowGap) || 0;
    const below = getPanelPlan() ? 0 : [heightsPanel, root.querySelector('.pie-caption'), root.querySelector('.pie-flow-prose.is-under')]
      .filter((el) => el && el.parentElement === root && !el.hidden && el.offsetParent)
      .reduce((sum, el) => sum + el.offsetHeight + gap, 0);
    const chrome = root.offsetHeight - screenEl.offsetHeight - below;
    const screenH = Math.max(300, window.innerHeight - topGap - 12 - chrome);
    return { pad, room, fitW: Math.round(Math.min(room, Math.max(240, screenH * (W / H) + pad))) };
  }

  function fitCabinet() {
    if (!cabinetVoyage || setting('size') !== 'fit' || filling()) return;
    const screenEl = root.querySelector('.pie-screen');
    if (!screenEl) return;
    const desktop = window.matchMedia('(min-width: 62rem)').matches;
    const topGap = desktop ? parseFloat(getComputedStyle(root).top) || 72 : 8;
    const pad = root.offsetWidth - screenEl.offsetWidth;
    const room = roomFor(desktop);
    const gap = parseFloat(getComputedStyle(root).rowGap) || 0;
    const panelPlan = getPanelPlan();
    const belowFold = () => (panelPlan ? 0 : [heightsPanel, root.querySelector('.pie-caption'), root.querySelector('.pie-flow-prose.is-under')]
      .filter((el) => el && el.parentElement === root && !el.hidden && el.offsetParent)
      .reduce((sum, el) => sum + el.offsetHeight + gap, 0));
    const { vh } = viewportBox();
    let lanesRoom = vh;
    for (let pass = 0; pass < 2; pass += 1) {
      const chrome = root.offsetHeight - screenEl.offsetHeight - belowFold();
      lanesRoom = vh - topGap - 12 - chrome;
      const screenH = Math.max(Math.min(panelPlan ? 260 : 300, vh * 0.6), lanesRoom);
      const w = Math.round(Math.min(room, Math.max(panelPlan ? 200 : 240 * Math.min(1, vh / 560), screenH * (W / H) + pad)));
      cabinetVoyage.style.setProperty('--cabinet-fit', `${w}px`);
    }
    return lanesRoom;
  }

  let fitTimer = 0;
  const onViewportResize = () => {
    clearTimeout(fitTimer);
    fitTimer = setTimeout(() => { applySetup(); if (setupOut && !setupOut.hidden) placeSetup(); }, 120);
  };
  window.addEventListener('resize', onViewportResize);
  window.visualViewport?.addEventListener('resize', onViewportResize);
  window.visualViewport?.addEventListener('scroll', () => { if (setupOut && !setupOut.hidden) placeSetup(); });

  const planNow = () => (setting('panels') !== 'auto' && !filling() ? null : planPanels({
    fill: filling(),
    vw: window.innerWidth,
    vh: window.innerHeight,
    room: cabinetVoyage?.clientWidth || window.innerWidth,
    coarse: coarseQuery.matches,
    want: record.view.zen
      ? { caption: false, strip: false, heights: false, show: false, lanesStory: record.view.storyIn !== 'off' }
      : { caption: setting('caption') !== false, strip: record.view.story !== false, heights: setting('heightsShown') !== false, show: record.view.show === 'inset', lanesStory: record.view.storyIn !== 'off' },
    controls: record.view.controlsPlace || null,
    stripRem: record.view.stripH || 6.4,
    rail: shortWindow()
  }));

  const stepsBar = root.querySelector('.pie-steps');
  const screenBox = root.querySelector('.pie-screen');
  const screenCard = root.querySelector('[data-pie-card]');
  let screenRow = null;

  function placeControls(place) {
    if (!stepsBar || !screenBox) return;
    if (place === 'edges') {
      screenRow = screenRow || nodeOf('div', 'pie-screenrow');
      if (screenBox.parentElement !== screenRow) { screenBox.before(screenRow); screenRow.append(screenBox); }
      if (stepsBar.parentElement !== screenRow) screenRow.append(stepsBar);
      return;
    }
    if (screenRow && screenBox.parentElement === screenRow) { screenRow.before(screenBox); screenRow.remove(); }
    if (place === 'over') { if (stepsBar.parentElement !== screenBox) screenCard.before(stepsBar); }
    else if (stepsBar.parentElement !== root) root.insertBefore(stepsBar, root.querySelector('.pie-thumbs'));
  }

  const showInset = document.querySelector('[data-pie-show-inset]');
  const showInsetHome = showInset?.parentElement;
  const measureGlass = () => {
    const board = getBoard();
    const glass = screenBox?.querySelector(':scope > .pie-caption');
    setGlassFoot(glass && screenBox.clientHeight ? board.y0 + ((glass.offsetTop + glass.offsetHeight) / screenBox.clientHeight) * board.h : 0);
  };
  if (window.ResizeObserver) {
    const glassWatch = new ResizeObserver(measureGlass);
    const captionAtStart = root.querySelector('.pie-caption');
    if (captionAtStart) glassWatch.observe(captionAtStart);
    if (screenBox) glassWatch.observe(screenBox);
  }

  function configuredSwing(chapterNum) {
    const swingSetting = setting('swing');
    const levelSwing = (levelData.levels[chapterNum]?.swing || 50) / 100;
    return swingSetting === 'straight' ? 0.5
      : swingSetting === 'lilt' ? 0.58
      : swingSetting === 'deep' ? 0.67
      : setting('feel') === 'jazz' ? Math.max(levelSwing, 0.66) : null;
  }

  function syncConductorSwing(chapterNum = getRun()?.chapter || getChosenStartChapter()) {
    conductor.setSwingOverride(configuredSwing(chapterNum));
  }

  let lastTerm = '';
  const holdNow = () => (setting('hold') === 'auto' ? suggestHold({ coarse: coarseQuery.matches, vw: window.innerWidth, vh: window.innerHeight }) : setting('hold'));
  const chosenOf = (key) => (key === 'storyAt' ? (record.view.story === false ? 'off' : record.view.storyAt) : record.view[key]);
  const lineNow = () => boardLine(chosenOf);

  function applySetup({ replan = true } = {}) {
    const run = getRun();
    setMusicBed(record.sound && setting('music') === 'full');
    setSoundTextures({ wap: setting('wap'), steps: setting('steps') });
    setSoundFeel(setting('feel'));
    const styleNow = run?.style || getCreatorStyle();
    const charTune = domainTune('characters');
    setSoundConfig({
      swing: setting('swing'),
      voicing: setting('voicing'),
      motifCues: setting('motifCues'),
      songSpace: setting('songSpace'),
      mix: setting('mix'),
      master: setting('master'),
      score: setting('score'),
      effects: setting('effects'),
      signals: setting('signals'),
      ambience: setting('ambience'),
      focus: setting('focus'),
      ear: setting('ear'),
      answers: setting('answers'),
      hopSound: setting('hopSound'),
      styleVoicing: styleNow.voicing,
      styleInterval: styleNow.interval,
      patternMode: String(charTune.pattern_mode || 'chapter'),
      jazzLean: Number(charTune.jazz_lean ?? 1),
      roomAir: Number(domainTune('scenes').room_air ?? 1)
    });
    syncConductorSwing();
    setSoundCarrier(themesOn() && run ? run.carrier.id : '');
    cabinetVoyage?.classList.toggle('is-wide', setting('wide') === 'window');
    cabinetVoyage?.classList.toggle('is-fill', filling());
    if (cabinetVoyage) cabinetVoyage.dataset.hold = holdNow();
    cabinetVoyage?.style.setProperty('--page-w', `${document.documentElement.clientWidth}px`);
    root.classList.toggle('is-short', shortWindow());
    if (replan) setPanelPlan(planNow());
    const plan = getPanelPlan();
    const fitMode = setting('size') === 'fit';
    cabinetVoyage?.classList.toggle('is-fit', fitMode);
    cabinetVoyage?.style.setProperty('--cabinet-scale', String(fitMode ? 1 : setting('size')));
    root.classList.toggle('is-compact-controls', setting('controls') === 'icons');
    root.classList.toggle('is-controls-bottom', setting('controlsAt') === 'bottom');
    root.classList.toggle('is-caption-off', setting('caption') === false);
    cabinetVoyage?.classList.toggle('is-caption-off', setting('caption') === false);
    const arrows = setting('arrows');
    const place = placeNow();
    const plainRow = arrows === 'row' && place === 'under';
    root.classList.toggle('is-arrows', !plainRow);
    root.classList.toggle('is-arrows-cross', arrows === 'cross');
    root.classList.toggle('is-arrows-sides', !plainRow && arrows !== 'cross');
    root.classList.toggle('is-place-edges', place === 'edges');
    root.classList.toggle('is-place-over', place === 'over');
    root.classList.toggle('is-buttons-sides', plainRow && setting('buttons') === 'sides');
    root.classList.toggle('is-buttons-ab', plainRow && setting('buttons') === 'ab');
    root.classList.toggle('is-buttons-swap', setting('buttonsSwap') === true);
    root.style.setProperty('--controls-scale', String(setting('controlsSize')));
    cabinetVoyage?.style.setProperty('--flow-scale', String(setting('flowSize')));
    // How it reads and what the board is painted with (setup-tabs.mjs applyLook); a new palette is read back for the canvas.
    tabs.applyLook();
    setStill(setting('motion') === 'still');
    if (setting('boardInk') !== inkShown) { inkShown = setting('boardInk'); refreshColors(); }
    placeControls(place);
    const side = document.querySelector('.pie-flow-wonders');
    const at = record.view.story === false ? 'off'
      : plan ? (plan.forms.strip === 'verge' ? 'verge' : { spread: 'beside', side: 'side' }[plan.arrangement] || (['full', 'compact'].includes(plan.forms.strip) ? 'under' : 'folded'))
        : setting('storyAt');
    if (flowProseBox && flowHome) {
      if (at === 'verge') { if (flowProseBox.parentElement !== screenBox) screenCard.before(flowProseBox); }
      else if (at === 'under' && flowProseBox.parentElement !== root) root.insertBefore(flowProseBox, heightsPanel?.parentElement === root ? heightsPanel : root.querySelector(':scope > .pie-caption'));
      else if (at === 'side' && side && flowProseBox.parentElement !== side) side.prepend(flowProseBox);
      else if (!['under', 'side'].includes(at) && flowProseBox.parentElement !== flowHome) flowHome.prepend(flowProseBox);
      flowProseBox.classList.toggle('is-under', at === 'under');
      flowProseBox.classList.toggle('is-verge', at === 'verge');
      flowProseBox.classList.toggle('is-side', at === 'side');
      cabinetVoyage?.classList.toggle('is-story-under', at === 'under');
      cabinetVoyage?.classList.toggle('is-strip-folded', at === 'folded');
    }
    if (heightsPanel) heightsPanel.hidden = setting('heightsShown') === false;
    const wide = window.matchMedia('(min-width: 62rem)').matches;
    const captionEl = root.querySelector('.pie-caption') || side?.querySelector('.pie-caption');
    const anchor = () => (stepsBar?.parentElement === root ? stepsBar : root.querySelector('.pie-thumbs'));
    const beside = plan ? ['spread', 'side'].includes(plan.arrangement) : wide && setting('panelsAt') === 'beside';
    if (side && captionEl && heightsPanel) {
      if (beside) {
        if (captionEl.parentElement !== side || heightsPanel.parentElement !== side) {
          if (flowProseBox?.parentElement === side) flowProseBox.after(captionEl, heightsPanel);
          else side.prepend(captionEl, heightsPanel);
        }
      } else {
        if (heightsPanel.parentElement !== root) root.insertBefore(heightsPanel, anchor());
        if (plan?.forms.caption === 'glass') { if (captionEl.parentElement !== screenBox) screenCard.before(captionEl); }
        else if (captionEl.parentElement !== root) root.insertBefore(captionEl, anchor());
      }
      cabinetVoyage?.classList.toggle('is-panels-beside', captionEl.parentElement === side);
    }
    if (cabinetVoyage) {
      const sideBySide = wide || ['spread', 'side'].includes(plan?.arrangement);
      const leftTrack = !record.view.zen && record.view.story !== false && at === 'beside';
      const rightTrack = !record.view.zen && (record.view.story !== false
        || (captionEl?.parentElement === side && setting('caption') !== false)
        || (heightsPanel?.parentElement === side && setting('heightsShown') !== false));
      if (!sideBySide) delete cabinetVoyage.dataset.tracks;
      else cabinetVoyage.dataset.tracks = leftTrack && rightTrack ? 'trio' : rightTrack ? 'pair' : 'solo';
    }
    if (showInset && showInsetHome) {
      if (plan?.forms.show === 'pip') { if (showInset.parentElement !== screenBox) screenCard.before(showInset); }
      else if (showInset.parentElement !== showInsetHome) showInsetHome.append(showInset);
    }
    if (cabinetVoyage && plan) {
      cabinetVoyage.dataset.formCaption = plan.forms.caption;
      cabinetVoyage.dataset.formStrip = plan.forms.strip;
      cabinetVoyage.dataset.formHeights = plan.forms.heights;
      cabinetVoyage.dataset.formShow = plan.forms.show;
    } else if (cabinetVoyage) {
      ['formCaption', 'formStrip', 'formHeights', 'formShow'].forEach((key) => delete cabinetVoyage.dataset[key]);
    }
    cabinetVoyage?.classList.toggle('is-arranged', Boolean(plan));
    cabinetVoyage?.classList.toggle('is-arranged-side', plan?.arrangement === 'side');
    requestAnimationFrame(() => {
      const flowProse = getFlowProse();
      const flowMeasure = getFlowMeasure();
      if (flowProse && at !== 'folded' && at !== 'off' && flowMeasure.length && !flowMeasure.some((m) => m.h)) {
        setFlowMeasure([...flowProse.children].map((li) => ({ top: li.offsetTop, h: li.offsetHeight })));
      }
      const lanesH = fitCabinet();
      measureGlass();
      requestAnimationFrame(fit);
      const settled = setting('size') === 'fit' && Number.isFinite(lanesH) ? settlePlan(getPanelPlan(), lanesH) : null;
      if (settled && settled.settled <= 6) {
        setPanelPlan(settled);
        applySetup({ replan: false });
        if (setupOut && !setupOut.hidden) paintSetup();
        return;
      }
      document.documentElement.classList.remove('pie-settling');
    });
  }
  heightsPanel?.addEventListener('toggle', () => requestAnimationFrame(() => { fitCabinet(); requestAnimationFrame(fit); }));

  const toolsBar = root.querySelector('.pie-tools');
  const splitLabels = () => {
    toolsBar?.querySelectorAll('button').forEach((b) => {
      if (b.querySelector('.tool-icon')) return;
      const text = b.textContent.trim();
      const cut = text.indexOf(' ');
      if (cut < 1) return;
      const glyph = text.slice(0, cut);
      const words = text.slice(cut + 1);
      const mark = Object.assign(document.createElement('span'), { className: 'tool-icon' });
      const drawn = iconForGlyph(glyph, words);
      if (drawn) mark.innerHTML = icon(drawn, { size: 18 }); else mark.textContent = glyph;
      b.replaceChildren(mark, Object.assign(document.createElement('span'), { className: 'tool-words', textContent: words }));
      b.setAttribute('aria-label', words);
      if (!b.title) b.title = words;
    });
  };
  if (toolsBar) new MutationObserver(splitLabels).observe(toolsBar, { childList: true, subtree: true, characterData: true });
  requestAnimationFrame(splitLabels);

  function applyLayout(id) {
    const wide = window.matchMedia('(min-width: 62rem)').matches;
    const v = record.view;
    const set = {
      lanes: { panels: 'manual', size: 'fit', controls: 'icons', controlsAt: 'top', panelsAt: 'beside', storyIn: 'caption', caption: false, heightsShown: false, show: 'off', story: wide },
      story_focus: { panels: 'manual', size: 'fit', storyAt: wide ? 'beside' : 'under', storyIn: wide ? 'off' : 'caption', storyMotion: 'passage', flowSize: 1.24, stripH: 8.2, caption: true, heightsShown: false, show: 'off', story: true },
      reader: { panels: 'manual', size: 'fit', storyAt: wide ? 'beside' : 'under', storyIn: 'off', storyMotion: 'passage', flowSize: 1.18, caption: true, heightsShown: false, story: true },
      quiet_carry: { panels: 'manual', size: 'fit', controls: 'icons', controlsAt: 'top', storyIn: 'caption', caption: false, heightsShown: false, show: 'off', story: false },
      tactician: { panels: 'manual', size: 'fit', heightsShown: true, heights: true, show: 'inset', storyIn: 'road', caption: true, heightsCfg: { ...HEIGHTS_DEFAULTS } },
      comic: { panels: 'manual', size: 'fit', panelsAt: 'beside', caption: true, heightsShown: true, heights: true, show: 'inset', storyIn: 'caption', heightsCfg: { ...HEIGHTS_DEFAULTS, meanwhile: true } },
      arranged: { panels: 'auto', size: 'fit', story: true, caption: true, heightsShown: true, heights: true, storyIn: undefined },
      book_first: { panels: 'manual', size: wide ? 0.86 : 'fit', wide: 'window', storyAt: wide ? 'beside' : 'under', storyIn: 'off', storyMotion: 'passage', flowSize: wide ? 1.36 : 1.18, flowMeasure: 'wide', flowInk: 'even', stripH: 13, caption: true, heightsShown: false, show: 'off', story: true },
      large_print: { panels: 'manual', size: 'fit', storyAt: wide ? 'beside' : 'under', storyIn: 'caption', storyMotion: 'passage', flowSize: 1.36, flowFace: 'spaced', flowLead: 1.95, flowInk: 'strong', captionSize: 1.4, captionHold: 1.35, controls: 'words', controlsSize: 1.2, stripH: 10, caption: true, heightsShown: false, show: 'off', story: true }
    }[id];
    if (!set) return;
    Object.assign(v, set, { layoutId: id });
    writeRecord(record);
    if (heightsPanel && set.heights) heightsPanel.open = true;
    applyView();
    applyShow();
    applySetup();
    paintSetup();
    requestAnimationFrame(placeSetup);
    say(`${LAYOUTS.find(([k]) => k === id)[1]}: ${LAYOUTS.find(([k]) => k === id)[2]}`);
  }

  function viewsMatrix() {
    const box = nodeOf('details', 'pie-setup-matrix');
    box.append(nodeOf('summary', '', 'What each view makes easier'));
    const table = nodeOf('table', '');
    const head = nodeOf('tr', '');
    ['', 'Across', 'Ahead', 'Height', 'Timing', 'Story'].forEach((h) => head.append(nodeOf('th', '', h)));
    table.append(head);
    VIEWS.forEach(([name, ...cells]) => {
      const tr = nodeOf('tr', '');
      tr.append(nodeOf('th', '', name));
      cells.forEach((c) => { const td = nodeOf('td', c === '✓' ? 'is-easier' : c === '✕' ? 'is-harder' : '', c); td.setAttribute('aria-label', c === '✓' ? 'easier' : c === '✕' ? 'harder' : 'no change'); tr.append(td); });
      table.append(tr);
    });
    box.append(table, nodeOf('p', 'pie-setup-note', '✓ easier · ✕ harder · · neither. Height is the hardest to see from above: the ⤒ marks and the heights strip are there for it. The story is hardest to follow while playing: a caption or the road brings it into the lanes.'));
    box.append(nodeOf('p', 'pie-setup-note', 'The lanes gain three dimensions, each shown once: height rises in streaks from chapter Four, games open as a horn from Six, depth draws lines to a far point from Ten. A rented wind streaks across; a re-let redraws the lane edges. Off your left shoulder, a run of good things fills the room: FIFTH, then THIRD, then COLOUR. A knock lets it go. The marks name what is being sung.'));
    return box;
  }

  const notInUse = (key) => {
    const storyOn = record.view.story !== false && !record.view.zen;
    const plainRow = setting('arrows') === 'row' && placeNow() === 'under';
    const wideEnough = window.matchMedia('(min-width: 62rem)').matches;
    if (['buttons', 'buttonsSwap'].includes(key) && !plainRow) return 'Only with the arrows in a row, under the screen.';
    if (['storyMotion', 'storyLine'].includes(key) && !storyOn) return 'Only while the story is shown.';
    if (key === 'groundShow' && setting('boardGround') === 'drawn') return 'Choose a ground above.';
    if (key === 'panelsAt' && setting('panels') === 'auto') return 'The panels are arranged for this screen.';
    if (key === 'panelsAt' && !wideEnough) return 'Only on a wide window.';
    if (key === 'wide' && !wideEnough) return 'Only on a wide window.';
    if (KINETIC.includes(key) && setting('music') !== 'kinetic') return 'Choose Kinetic Grammar under Music.';
    if (key === 'playlist' && setting('music') !== 'songs') return 'Choose Songs under Music.';
    if (key === 'swipeUp' && !coarseQuery.matches) return 'Only on a touch screen.';
    if (key === 'share' && !filling()) return 'Only when the lanes fill a full screen (⛶, with Fill chosen above).';
    return '';
  };

  function paintSetupMap() {
    const out = setupOut?.querySelector('[data-pie-setup-map]');
    if (!out) return;
    const vw = document.documentElement.clientWidth;
    const vh = window.innerHeight;
    const scale = Math.min(150 / vw, 92 / vh);
    const sized = MAP_PARTS.map(([selector, kind, name]) => {
      const el = document.querySelector(selector);
      if (!el || !el.offsetParent) return null;
      const box = el.getBoundingClientRect();
      const x = Math.max(0, box.left);
      const y = Math.max(0, box.top);
      const w = Math.min(vw, box.right) - x;
      const h = Math.min(vh, box.bottom) - y;
      return w > 2 && h > 2 ? { kind, name, block: [kind, +(x * scale).toFixed(1), +(y * scale).toFixed(1), +(w * scale).toFixed(1), +(h * scale).toFixed(1)], share: (w * h) / (vw * vh) } : null;
    }).filter(Boolean);
    const lanes = sized.find((part) => part.kind === 'lanes');
    const sayLine = nodeOf('p', 'pie-setup-map-says', lanes ? `The lanes have ${Math.round(lanes.share * 100)}% of this window.` : 'The lanes are out of view.');
    const key = nodeOf('p', 'pie-setup-map-key', sized.map((part) => part.name).join(' · '));
    const art = nodeOf('span', 'pie-setup-map-art');
    art.innerHTML = miniBlocks(sized.map((part) => part.block), Math.round(vw * scale), Math.round(vh * scale));
    art.style.width = `${Math.round(vw * scale)}px`;
    art.style.height = `${Math.round(vh * scale)}px`;
    const words = nodeOf('span', 'pie-setup-map-words');
    words.append(sayLine, key);
    out.replaceChildren(art, words);
  }

  function applyHold(id) {
    if (id !== 'auto' && !HOLDS[id]) return;
    if (id === 'auto') record.view.hold = 'auto';
    else applyBoardView({ hold: id });
    const visitBoard = getVisitBoard();
    if (visitBoard) { Object.keys(HOLDS[id]?.view || {}).forEach((key) => delete visitBoard.before[key]); delete visitBoard.before.hold; }
    lastTerm = 'hold';
    writeRecord(record);
    applyView();
    applySetup();
    paintSetup();
    requestAnimationFrame(placeSetup);
    say(id === 'auto' ? 'Held as this screen suggests.' : `${HOLDS[id].name}: ${HOLDS[id].says}`);
  }

  const boardBlock = () => {
    const box = nodeOf('div', 'pie-setup-board');
    const line = lineNow();
    const code = nodeOf('code', 'pie-setup-board-line');
    loadParser().then((m) => {
      const said = m?.spokenLine?.(line);
      if (said?.clauses?.length && code.isConnected !== false) code.setAttribute('aria-label', `The board line: ${said.clauses.map((c) => c.says).join(', ')}`);
    }).catch(() => {});
    const changed = lastTerm ? `${lastTerm === 'fill' ? 'frame' : lastTerm === 'share' ? 'lanes' : lastTerm.replace(/[A-Z]/g, (c) => `_${c.toLowerCase()}`)}[` : '';
    line.split(/(\s+)/).forEach((part) => {
      if (changed && part.slice(1).startsWith(changed)) code.append(nodeOf('mark', '', part));
      else code.append(part);
    });
    box.append(code, nodeOf('p', 'pie-setup-board-says', 'Every choice in Setup is a term of this line: @ is whose hands, % is how much, = is what the board is tuned to. The lanes are the same size on every screen, and the line says how this one holds them.'));
    if (getVisitBoard()) {
      const keep = nodeOf('button', 'pie-setup-board-keep', 'Keep this line');
      keep.type = 'button';
      keep.addEventListener('click', () => { setVisitBoard(null); writeRecord(record); paintSetup(); say('The line from the link is kept.'); });
      box.append(nodeOf('p', 'pie-setup-board-says', 'A link brought this line. It holds for this visit; what you had comes back next time unless you keep it.'), keep);
    }
    const acts = nodeOf('div', 'pie-setup-board-acts');
    const copy = nodeOf('button', 'pie-setup-board-copy', 'Copy as a link');
    copy.type = 'button';
    const field = nodeOf('input', 'pie-setup-board-field');
    field.type = 'text';
    field.spellcheck = false;
    field.autocapitalize = 'off';
    field.setAttribute('aria-label', 'A board line to read');
    field.placeholder = '^board{ @hold[two_thumbs] }';
    copy.addEventListener('click', () => {
      const url = `${window.location.origin}${window.location.pathname}?board=${encodeURIComponent(lineNow())}`;
      const done = () => { copy.textContent = 'Copied'; setTimeout(() => { copy.textContent = 'Copy as a link'; }, 1600); };
      try { navigator.clipboard.writeText(url).then(done, () => { field.value = url; field.select(); }); } catch { field.value = url; field.select(); }
    });
    const read = nodeOf('button', 'pie-setup-board-read', 'Read a line');
    read.type = 'button';
    const heard = nodeOf('p', 'pie-setup-board-heard');
    heard.setAttribute('role', 'status');
    read.addEventListener('click', async () => {
      let text = field.value.trim();
      const fromLink = /[?&]board=([^&#]*)/.exec(text);
      if (fromLink) { try { text = decodeURIComponent(fromLink[1]); } catch { text = fromLink[1]; } }
      const parser = await loadParser();
      const { view, unknown, reader } = readBoardLine(text, { parse: parser?.parse || null });
      const keys = Object.keys(view);
      if (keys.length) {
        applyBoardView(view);
        const vb = getVisitBoard();
        if (vb) keys.forEach((key) => delete vb.before[key]);
        lastTerm = keys[keys.length - 1];
        writeRecord(record);
        applyView();
        applySetup();
        paintSetup();
        requestAnimationFrame(placeSetup);
      }
      const out = setupOut.querySelector('.pie-setup-board-heard') || heard;
      out.textContent = `${keys.length ? `Read ${keys.length} term${keys.length === 1 ? '' : 's'}${reader === 'spw-seed' ? ' with the Spw parser' : ''}.` : 'Nothing in it was a choice the board has.'}${unknown.length ? ` Not taken: ${unknown.join('; ')}.` : ''}`;
    });
    acts.append(copy, field, read);
    box.append(acts, heard);
    return box;
  };

  const holdsList = () => {
    const wrap = nodeOf('div', 'pie-setup-holds');
    wrap.setAttribute('role', 'group');
    wrap.setAttribute('aria-label', 'How you hold it');
    wrap.append(nodeOf('p', 'pie-setup-subhead', 'How you hold it'));
    const suggested = suggestHold({ coarse: coarseQuery.matches, vw: window.innerWidth, vh: window.innerHeight });
    const chosen = setting('hold');
    const list = nodeOf('div', 'pie-setup-layouts pie-setup-holdlist');
    [...Object.entries(HOLDS), ['auto', { name: 'As this screen suggests', says: `Nothing chosen: this screen suggests ${HOLDS[suggested].name.toLowerCase()}, and the board follows whatever you set below.` }]].forEach(([id, hold]) => {
      const b = nodeOf('button', 'pie-setup-layout pie-setup-hold');
      b.type = 'button';
      b.dataset.key = 'hold';
      b.dataset.value = id;
      b.title = hold.says;
      b.setAttribute('aria-pressed', chosen === id ? 'true' : 'false');
      const art = nodeOf('span', 'pie-setup-layout-art');
      art.innerHTML = id === 'auto' ? holdMini(suggested) : holdMini(id);
      b.append(art, nodeOf('b', '', `${hold.name}${id === suggested && chosen === 'auto' ? ' · suggested' : ''}`), nodeOf('small', '', hold.says));
      b.addEventListener('click', () => applyHold(id));
      list.append(b);
    });
    wrap.append(list);
    if (HOLDS[holdNow()]?.view.fill === 'fill' && !getFullOn() && document.fullscreenEnabled !== undefined) {
      const go = nodeOf('button', 'pie-setup-board-full', '⛶ Fill the screen with it');
      go.type = 'button';
      go.addEventListener('click', () => { closeSetup(); setFull(true); });
      wrap.append(go);
    }
    return wrap;
  };

  /* One choice made, by whatever drew it (a row's option, a palette card, the hat given): kept, applied, heard where
   * it has a sound, and the sheet painted again where it stood. */
  function setChoice(key, value) {
    const run = getRun();
    if (['panelsAt', 'storyAt'].includes(key) && value !== 'off' && setting('panels') === 'auto') record.view.panels = 'manual';
    if (key === 'storyAt') {
      record.view.story = value !== 'off';
      if (value !== 'off') record.view.storyAt = value;
      applyView();
    } else record.view[key] = value;
    const vb = getVisitBoard();
    if (vb) { delete vb.before[key]; if (key === 'storyAt') delete vb.before.story; }
    lastTerm = key;
    writeRecord(record);
    applySetup();
    if (record.sound && ['wap', 'steps', 'hopSound', 'cues', 'feel', 'swing', 'voicing', 'motifCues', 'songSpace', 'mix', 'master', 'score', 'effects', 'signals', 'focus', 'answers'].includes(key)) {
      try {
        primeAudio();
        if (key === 'score' && value) feelSample(setting('feel'));
        if ((key === 'effects' || key === 'master') && value) playTone('catch');
        if ((key === 'signals' || key === 'focus') && setting('signals') && setting('cues') !== 'off') laneWarning(0, 0.7);
        if (key === 'answers') {
          // A jam, on a turn: three catches and the recipe they make, as they sound this way.
          const who = run?.carrier?.id || 'figure';
          if (value === 'full') { ['berry', 'berry'].forEach((what, i) => setTimeout(() => playTone('bowl', { what, who }), i * 420)); setTimeout(() => playTone('recipe', { id: 'set_jam', how: ['turn'], order: ['berry', 'berry', 'bane'], who }), 900); }
          else { playTone('berry', 1); setTimeout(() => playTone('recipe', 'set_jam'), 620); }
        }
        if (key === 'wap') wapSound(1, 0, 0);
        if (key === 'feel') feelSample(value);
        if (key === 'steps') { playTone('step', -1); setTimeout(() => playTone('step', 1), 180); }
        if (key === 'hopSound' && value !== 'off') playTone('hop', 0);
        if (key === 'cues' && value !== 'off') { laneWarning(0, 0.8, value === 'one' ? 'one' : 'low'); if (value === 'shaped') setTimeout(() => laneWarning(0, 0.8, 'tall'), 420); }
        if (key === 'swing') {
          const chapter = run?.chapter || getChosenStartChapter();
          const level = levelData.levels[chapter];
          auditionChapterProgression(setting('feel'), { chapter, level, swing: conductor.beatState().swing, tempo: (level?.tempo || 96) * setting('pace') });
        }
        if (key === 'voicing' || key === 'songSpace' || key === 'mix') { playBoardMotifCue({ action: 'pantry', pan: 0, depth: value === 'hall' ? 0.55 : value === 'close' ? 0.05 : 0.25, kind: 'berry' }); }
        if (key === 'motifCues' && value !== 'off') { playBoardMotifCue({ action: 'tension', tension: '#11', pan: 0.25, depth: 0.2 }); setTimeout(() => playBoardMotifCue({ action: 'resolve', pan: 0 }), 260); }
      } catch { /* chosen, if not heard */ }
    }
    paintSetup();
    requestAnimationFrame(placeSetup);
    if (teachOn()) {
      const joke = jokeOf(key, value);
      if (joke) say(joke.teach);
    }
  }

  let audition;
  function paintSetup() {
    audition?.abort();
    if (!setupOut) return;
    const run = getRun();
    const savedSetupScroll = setupOut.scrollTop;
    const savedPanelScroll = setupOut.querySelector('.pie-setup-panel')?.scrollTop ?? 0;
    const focused = document.activeElement && setupOut.contains(document.activeElement) ? document.activeElement : null;
    for (const fold of setupOut.querySelectorAll('.pie-mix-group')) {
      if (fold.open) openFolds.add(fold.dataset.group); else openFolds.delete(fold.dataset.group);
    }
    const refocus = focused?.dataset?.cluster ? `[data-cluster="${focused.dataset.cluster}"]`
      : focused?.hasAttribute('data-mix-sound') ? '[data-mix-sound]'
      : focused?.dataset?.key ? `[data-key="${focused.dataset.key}"][data-value="${focused.dataset.value}"]`
      : focused?.dataset?.tab ? `[data-tab="${focused.dataset.tab}"]`
        : focused?.dataset?.chapter ? `[data-chapter="${focused.dataset.chapter}"]`
          : focused?.dataset?.switch ? `[data-switch="${focused.dataset.switch}"]`
            : focused?.dataset?.follow ? `[data-follow="${focused.dataset.follow}"]`
              : focused?.classList?.contains('pie-setup-find') ? '.pie-setup-find' : '';
    const caret = focused?.classList?.contains('pie-setup-find') ? focused.selectionStart : null;
    const currentOf = (key) => (key === 'storyAt' && record.view.story === false ? 'off' : key === 'storyIn' ? storyInMode() : key === 'controlsPlace' ? placeNow() : setting(key));
    // The book's default for this reader: the table's, or what a first visit started with (record.mjs NEWCOMER).
    const defOf = (key) => (record.view.seat === 'new' && key in NEWCOMER ? NEWCOMER[key] : SETUP.find(([k]) => k === key)?.[3]);
    // Two rows are left to the screen until chosen (the story in the lanes, where the pad sits): theirs is a choice
    // only once the reader has made it, whatever the screen resolved it to.
    const BY_SCREEN = ['storyIn', 'controlsPlace'];
    const isCustomized = (key) => {
      const def = defOf(key);
      if (BY_SCREEN.includes(key)) return record.view[key] != null && (key === 'storyIn' || String(record.view[key]) !== String(def));
      return def !== undefined && String(currentOf(key)) !== String(def);
    };
    const wordsOf = (key, value) => SETUP.find(([k]) => k === key)?.[2].find(([v]) => String(v) === String(value))?.[1] ?? (BY_SCREEN.includes(key) ? 'as the screen suggests' : String(value));
    const resetKey = (key) => {
      const row = SETUP.find(([k]) => k === key);
      if (!row) return;
      if (key === 'storyAt') { record.view.story = true; record.view.storyAt = row[3]; applyView(); }
      else if (BY_SCREEN.includes(key)) record.view[key] = undefined;
      else record.view[key] = defOf(key);
      const vb = getVisitBoard();
      if (vb) delete vb.before[key];
      lastTerm = '';
      writeRecord(record);
      applyView();
      applySetup();
      paintSetup();
      requestAnimationFrame(placeSetup);
      say(`${row[1]}: back to the book’s (${wordsOf(key, BY_SCREEN.includes(key) ? 'auto' : defOf(key))}).`);
    };
    const undoButton = (key, label) => {
      const undo = nodeOf('button', 'pie-setup-undo', '↺');
      undo.type = 'button';
      undo.dataset.undo = key;
      const back = wordsOf(key, BY_SCREEN.includes(key) ? 'auto' : defOf(key));
      undo.title = `Back to the book’s: ${back}`;
      undo.setAttribute('aria-label', `${label}: back to the book’s, ${back}`);
      undo.addEventListener('click', () => resetKey(key));
      return undo;
    };
    const rows = SETUP.map(([key, label, options]) => {
      const row = nodeOf('div', 'pie-setup-row');
      row.setAttribute('role', 'group');
      row.setAttribute('aria-label', label);
      row.dataset.row = key;
      const name = nodeOf('span', 'pie-setup-label', label);
      row.append(name);
      const current = currentOf(key);
      if (isCustomized(key)) {
        row.classList.add('is-customized');
        name.append(undoButton(key, label));
      }
      if (getPanelPlan() && key === 'storyAt') {
        row.classList.add('is-overridden');
        row.title = 'The panels are arranged for this screen: choosing here sets them by hand instead.';
      }
      const opts = nodeOf('div', 'pie-setup-opts');
      options.forEach(([value, words]) => {
        const b = nodeOf('button', 'pie-setup-opt', words);
        b.type = 'button';
        b.dataset.key = key;
        b.dataset.value = String(value);
        const about = teachLine(key, value);
        if (about) {
          b.title = about;
          b.setAttribute('aria-description', about);
        }
        b.setAttribute('aria-pressed', String(current) === String(value) ? 'true' : 'false');
        b.addEventListener('click', () => setChoice(key, value));
        opts.append(b);
      });
      row.append(opts);
      if (teachOn() || row.classList.contains('is-customized')) {
        const lesson = teachLine(key, current);
        if (lesson) row.append(nodeOf('p', 'pie-setup-teach', lesson));
      }
      // Where the book keeps what this row turns (setup-tabs.mjs), with Setup's teaching on.
      const canon = teachOn() ? tabs.canonFor(key) : null;
      if (canon) row.append(canon);
      // What the find field reads: the row's name, its options' words, and what each option is said to do.
      row.dataset.find = [label, key, ...options.flatMap(([value, words]) => [words, teachLine(key, value)])].join(' ').toLowerCase();
      return row;
    });
    const rowOf = new Map(SETUP.map(([key], i) => [key, rows[i]]));
    const activeLayout = record.view.layoutId || (setting('panels') === 'auto' ? 'arranged' : '');
    const shortcut = (id, title, note) => {
      const button = nodeOf('button', 'pie-setup-shortcut');
      button.type = 'button';
      button.dataset.shortcut = id;
      button.append(nodeOf('strong', '', title), nodeOf('small', '', note));
      button.addEventListener('click', () => choose(id, { focus: true }));
      return button;
    };
    const highlights = () => {
      const grid = nodeOf('nav', 'pie-setup-highlights');
      grid.setAttribute('aria-label', 'Popular choices');
      grid.append(
        shortcut('music', 'Music & movement', wordsOf('music', currentOf('music'))),
        shortcut('kitchen', 'Tastes & recipes', wordsOf('tastes', currentOf('tastes'))),
        shortcut('cast', 'Cast & handoffs', wordsOf('carrier', currentOf('carrier'))),
        shortcut('challenge', 'Pace & challenge', wordsOf('pace', currentOf('pace'))));
      return grid;
    };
    const layoutsBody = () => {
      const list = nodeOf('div', 'pie-setup-layouts');
      list.setAttribute('role', 'group');
      list.setAttribute('aria-label', 'Layouts');
      LAYOUTS.forEach(([id, label, says]) => {
        const b = nodeOf('button', 'pie-setup-layout');
        b.type = 'button';
        b.dataset.key = 'layout';
        b.dataset.value = id;
        b.setAttribute('aria-pressed', activeLayout === id ? 'true' : 'false');
        b.title = says;
        const art = nodeOf('span', 'pie-setup-layout-art');
        art.innerHTML = miniBlocks(LAYOUT_MINIS[id] || []);
        b.append(art, nodeOf('b', '', label), nodeOf('small', '', says));
        b.addEventListener('click', () => applyLayout(id));
        list.append(b);
      });
      const plan = getPanelPlan();
      const exchange = nodeOf('details', 'pie-setup-exchange');
      exchange.open = boardExchangeOpen || Boolean(getVisitBoard());
      exchange.addEventListener('toggle', () => { boardExchangeOpen = exchange.open; });
      exchange.append(nodeOf('summary', '', 'Share or read a board line · Spw'), boardBlock());
      const map = nodeOf('div', 'pie-setup-map');
      map.dataset.pieSetupMap = '';
      return [highlights(), nodeOf('p', 'pie-setup-subhead', 'What you see'), list, map, ...(plan ? [nodeOf('p', 'pie-setup-plan', `${plan.arrangement === 'fill' ? '' : 'Arranged for this screen. '}${plan.why}`)] : []), holdsList(), exchange];
    };
    const applyCluster = (values, label) => {
      applyBoardView(values);
      const vb = getVisitBoard();
      if (vb) Object.keys(values).forEach((k) => delete vb.before[k]);
      lastTerm = 'music';
      writeRecord(record);
      applyView();
      applySetup();
      if (record.sound) {
        try { primeAudio(); playBoardMotifCue({ action: 'pantry', pan: 0, depth: 0.25, kind: 'berry' }); } catch { /* silent cluster switch */ }
      }
      paintSetup();
      requestAnimationFrame(placeSetup);
      say(`${label} preset applied.`);
    };
    /* Dials: only the ones something in the game reads (setup-tabs.mjs LIVE_DIALS). */
    const tuningGrid = (kind, onChange) => {
      const grid = nodeOf('div', 'pie-setup-domains-grid');
      (LIVE_DIALS[kind] || []).forEach(([domId, dialKey]) => {
        const spec = TUNING_DOMAINS[domId]?.dials?.[dialKey];
        if (!spec) return;
        const wrap = nodeOf('label', 'pie-setup-dial');
        const curVal = Number(domainTune(domId)[dialKey] ?? 1);
        const valSpan = nodeOf('b', '', `${Math.round(curVal * 100)}%`);
        const headSpan = nodeOf('span', 'pie-setup-dial-head');
        headSpan.append(nodeOf('span', '', spec.label), valSpan);
        const input = document.createElement('input');
        input.type = 'range';
        input.min = String(spec.min);
        input.max = String(spec.max);
        input.step = String(spec.step || 0.05);
        input.value = String(curVal);
        input.dataset.domain = domId;
        input.dataset.dial = dialKey;
        input.setAttribute('aria-description', spec.says);
        input.setAttribute('aria-valuetext', `${spec.label}, ${Math.round(curVal * 100)} percent. ${spec.says}`);
        input.addEventListener('input', () => {
          const value = Number(input.value);
          valSpan.textContent = `${Math.round(value * 100)}%`;
          input.setAttribute('aria-valuetext', `${spec.label}, ${Math.round(value * 100)} percent. ${spec.says}`);
          const next = { ...effectiveDomain(domId, getSavedTuningDomains()), [dialKey]: value };
          setSavedTuningDomains({ ...getSavedTuningDomains(), [domId]: next });
          setTuningDomains({ ...getTuningDomains(), [domId]: next });
          keepTuningDomains();
          applySetup({ replan: false });
          onChange?.();
        });
        wrap.append(headSpan, input, nodeOf('small', 'pie-setup-dial-says', spec.says));
        grid.append(wrap);
      });
      return grid;
    };
    const dialFold = (title, kind, onChange) => {
      const fold = nodeOf('details', 'pie-setup-domains-fold');
      fold.append(nodeOf('summary', '', title), tuningGrid(kind, onChange));
      return fold;
    };
    const tuningBody = () => [
      nodeOf('p', 'pie-setup-note', 'Tune legibility, movement, recovery and minigame energy independently. These dials take effect as you move them and stay on this device.'),
      tuningGrid('game'),
      Object.assign(nodeOf('a', 'pie-setup-desk-link', 'Open the Spw tuning desk'), { href: '#pie-tuning-desk', onclick: () => closeSetup() })
    ];
    /* A listed section's rows: the ones in use, then (folded) the ones that are not just now, each saying why. */
    const listed = (keys) => {
      const live = keys.filter((key) => !notInUse(key));
      const resting = keys.filter((key) => notInUse(key));
      const parts = live.map((key) => rowOf.get(key)).filter(Boolean);
      if (resting.length) {
        const fold = nodeOf('details', 'pie-setup-resting');
        fold.append(nodeOf('summary', '', `Not in use just now (${resting.length})`));
        resting.forEach((key) => {
          const row = rowOf.get(key);
          if (!row) return;
          row.querySelector(':scope > .pie-setup-why')?.remove();
          row.append(nodeOf('p', 'pie-setup-why', notInUse(key)));
          fold.append(row);
        });
        parts.push(fold);
      }
      return parts;
    };
    // Keep an expanded group open through a choice and the repaint it triggers.
    const group = (title, summary, ...content) => {
      const fold = nodeOf('details', 'pie-mix-group');
      const head = nodeOf('summary', '', title);
      if (summary) head.append(nodeOf('small', '', summary));
      fold.append(head, ...content);
      fold.dataset.group = title;
      fold.open = openFolds.has(title);
      fold.addEventListener('toggle', () => {
        if (!fold.isConnected) return;
        if (fold.open) openFolds.add(title); else openFolds.delete(title);
      });
      return fold;
    };
    const listenButton = (title, status, scene) => {
      const btn = nodeOf('button', 'pie-setup-audition-btn', title);
      btn.type = 'button';
      btn.disabled = getState() === 'running' || !setting('master') || !setting('score');
      btn.addEventListener('click', async () => {
        audition?.abort();
        audition = new AbortController();
        const { signal } = audition;
        const lv = levelData.levels[run?.chapter || getChosenStartChapter()] || {};
        const bpm = (lv.tempo || conductor.tempo) * Number(setting('pace'));
        status.textContent = 'Loading takes…';
        try {
          const missing = await previewKinetic(record.view, bpm, lv.root || 293.66, signal, scene);
          if (signal.aborted) return;
          status.textContent = !missing ? 'Pause the carry to preview.' : missing.length
            ? 'Unavailable takes · ' + missing.join(', ')
            : scene ? scene.note : 'Two bars with turns and a jump. Boof, then the bread neighbour.';
        } catch { if (!signal.aborted) status.textContent = 'Could not play the preview.'; }
      });
      return btn;
    };
    const listening = () => {
      const status = nodeOf('p', 'pie-setup-note', 'Listen for the footfall on one side and the answer on the other.');
      status.setAttribute('role', 'status');
      const grid = nodeOf('div', 'pie-setup-highlights');
      for (const scene of [
        { who: 'boof', title: 'Boof · in step', note: 'A guiro brushes the grass. A hollow log drum answers across the road.' },
        { who: 'boof', intent: 'brace', title: 'Boof · near a spill', note: 'She cuts her stride short. One soft frame drum waits for the last beat.' },
        { who: 'clerk', title: 'Clerk · a receipt', note: 'Two clipped clave strokes, then time for the ink to dry.' },
        { who: 'bread_neighbor', title: 'Neighbour · a gift', note: 'A slowed cabasa scatters flour. The return step brushes it away.' },
        { who: 'clown', title: 'Clown · just right', note: 'A high wooden knock, a rest, then the weight of the plate coming home.' }
      ]) grid.append(listenButton(scene.title, status, scene));
      const note = getState() === 'running' ? 'Pause to listen.' : !setting('master') || !setting('score') ? 'Raise overall and music volume in Mix to listen.'
        : setting('kineticFollow') === 'freeze' || !setting('kineticResponse') ? 'Choose Follow play and Subtle or Full in Mix for character replies.'
        : setting('kineticSolo') !== 'all' || !setting('kineticFoley') ? 'Road percussion is silent. Choose Mix and raise Road percussion to hear it.'
        : 'Four beats each, using your Kinetic levels. Listening leaves the current score unchanged.';
      return [nodeOf('p', 'pie-setup-note', note), grid, status, shortcut('music', 'Back to the mix', wordsOf('music', currentOf('music')))];
    };
    const musicBody = (keys) => {
      const live = keys.filter((key) => !notInUse(key));
      const parts = [];
      const ch = run?.chapter || getChosenStartChapter();
      const lv = levelData.levels[ch] || {};
      const bar = nodeOf('div', 'pie-setup-cluster-bar');
      bar.setAttribute('role', 'group');
      bar.setAttribute('aria-label', 'Sound clusters');
      SOUND_CLUSTERS.forEach(([cid, label, says, vals]) => {
        const btn = nodeOf('button', 'pie-setup-cluster-chip');
        btn.type = 'button';
        btn.dataset.cluster = cid;
        const match = Object.entries(vals).every(([k, v]) => String(currentOf(k)) === String(v));
        btn.setAttribute('aria-pressed', match ? 'true' : 'false');
        btn.append(nodeOf('b', '', label), nodeOf('small', '', says));
        btn.addEventListener('click', () => applyCluster(vals, label));
        bar.append(btn);
      });
      const presets = group('Sound presets', 'In step, jazz, storybook…', bar);
      const snap = conductor.beatState();
      const tempo = (lv.tempo || snap.tempo) * Number(setting('pace') || 1);
      const swing = configuredSwing(ch) ?? clamp((lv.swing || 50) / 100, 0.5, 0.67);
      const glow = setting('glow');
      const rhythm = nodeOf('div', 'pie-setup-rhythm');
      const rhythmHead = nodeOf('div', 'pie-setup-rhythm-head');
      const hNow = new Date().getHours();
      const periodNow = hNow >= 5 && hNow < 9 ? 'dawn' : hNow >= 9 && hNow < 17 ? 'day' : hNow >= 17 && hNow < 21 ? 'dusk' : 'night';
      const coverNow = document.documentElement.dataset.binding || document.documentElement.dataset.theme || 'rag';
      rhythmHead.append(nodeOf('strong', '', `${Math.round(tempo)} BPM · ${Math.round(swing * 100)}% swing · ${periodNow} · ${coverNow}`));
      rhythm.append(rhythmHead);
      const measure = nodeOf('div', 'pie-setup-measure');
      measure.setAttribute('aria-hidden', 'true');
      measure.style.setProperty('--pickup', `${swing * 50}%`);
      Array.from({ length: 4 }, (_, beat) => {
        const cell = nodeOf('span', 'pie-setup-beat', String(beat + 1));
        cell.dataset.glow = glow === 'beat' || (glow === 'bar' && beat === 0) ? 'on' : 'off';
        cell.append(nodeOf('i', ''));
        measure.append(cell);
      });
      const effects = nodeOf('small', '');
      const updateRhythm = () => {
        const offbeat = setting('feel') === 'jazz' && swing > 0.5 && glow === 'beat'
          && Number(domainTune('characters').jazz_lean) > 0;
        measure.querySelectorAll('i').forEach((dot) => dot.classList.toggle('is-lit', offbeat));
        effects.textContent = `${glow === 'off' ? 'Lane glow off' : glow === 'bar' ? 'Gold on the first beat' : 'Gold on every beat'}${offbeat ? ' · teal on swung pickups' : ''}. Swing shifts the timing of the jazz pocket.${record.view.zen ? ' Zen keeps the lanes still.' : ''}`;
      };
      rhythm.append(measure, effects);
      updateRhythm();
      parts.push(rhythm);
      if (setting('music') === 'songs') {
        parts.push(nodeOf('p', 'pie-setup-note', 'Songs have their own tempo. Follow the lane beat for timed moves.'));
      } else {
        const motifText = Array.isArray(lv.motif) && lv.motif.length ? lv.motif.join(' ') : '0 4 7';
        const progNow = run ? progress() : 0;
        const arcMove = progNow < 0.25 ? 'I · Opening' : progNow < 0.55 ? 'II · Rising' : progNow < 0.82 ? 'III · Bridge' : 'IV · Turnaround';
        const stateTag = run?.motifState?.tension
          ? `tension ${run.motifState.tension}`
          : (run?.jazzPocketT || 0) > 0
            ? 'pocket open'
            : setting('feel') === 'jazz'
              ? (run?.wobble >= 0.58 ? 'altered b9' : run?.wobble >= 0.22 ? 'enclosure' : '6/9 poise')
              : 'at rest';
        const readout = nodeOf('div', 'pie-setup-motif-readout');
        const auditionBtn = nodeOf('button', 'pie-setup-audition-btn', '▶ Hear it');
        auditionBtn.type = 'button';
        auditionBtn.title = 'Hear this chapter’s four-movement progression in the active feel';
        auditionBtn.addEventListener('click', () => {
          try { primeAudio(); auditionChapterProgression(setting('feel'), { chapter: ch, level: lv, swing, tempo }); } catch { /* silent fallback */ }
        });
        rhythmHead.append(auditionBtn);
        readout.append(nodeOf('span', 'pie-setup-motif-text', `Ch. ${ch} (${arcMove}) · motif [${motifText}] · ${stateTag}`));
        parts.push(readout);
        if (Array.isArray(lv.development) && lv.development.length) {
          const story = nodeOf('details', 'pie-setup-exchange');
          story.append(nodeOf('summary', '', 'How this chapter’s tune changes'));
          story.append(nodeOf('p', '', 'In jazz, the chapter’s tune can unfold over these bars. Its notes change, but a small piece returns throughout.'));
          const forms = nodeOf('ol', '');
          lv.development.forEach((form) => forms.append(nodeOf('li', '', MOTIF_FORMS[form] || form)));
          story.append(forms);
          parts.push(story);
        }
      }
      if (teachOn()) {
        let genre = {};
        try { genre = JSON.parse(localStorage.getItem('lore.nook.v1') || 'null')?.genre || {}; } catch { genre = {}; }
        parts.push(nodeOf('p', 'pie-setup-teach', leanSentence(record.view || {}, genre)));
      }
      const rhythmNotes = parts.splice(0);
      const rowsFor = (...ids) => ids.filter((id) => live.includes(id)).map((id) => rowOf.get(id));
      const summary = (...ids) => ids.map((id) => wordsOf(id, currentOf(id))).join(' · ');
      const sound = nodeOf('button', 'pie-setup-audition-btn', record.sound ? '♪ Sound on' : '♪ Turn sound on');
      sound.type = 'button';
      sound.dataset.mixSound = '';
      sound.setAttribute('aria-pressed', String(record.sound));
      sound.addEventListener('click', () => {
        root.querySelector('[data-pie-sound]')?.click();
        paintSetup();
      });
      const header = nodeOf('div', 'pie-mix-head');
      const muted = !setting('master') || !setting('score');
      header.append(sound, nodeOf('small', '', muted ? 'Muted in Volume' : record.sound ? 'During play' : 'Previews still play'));
      parts.push(header, ...rowsFor('music', 'playlist'));
      if (setting('music') === 'kinetic') {
        const status = nodeOf('p', 'pie-setup-note', muted ? 'Raise Overall and Music in Volume.' : getState() === 'running' ? 'Pause to preview.' : '');
        status.setAttribute('role', 'status');
        const preview = nodeOf('div', 'pie-mix-head');
        preview.append(listenButton('▶ Preview takes · 8 beats', status), shortcut('listen', 'Listen by character', 'Compare replies'));
        parts.push(preview, status,
          group('Movement & replies', summary('kineticFollow', 'kineticResponse'), ...rowsFor('kineticFollow', 'kineticResponse', 'answers')),
          group('Kinetic voices', summary('kineticSolo'), ...rowsFor(...KINETIC.filter(k => !['kineticFollow', 'kineticResponse'].includes(k))),
            nodeOf('p', 'pie-setup-note', 'Lattice keeps time. Viscosity follows speed, Refraction turns and Suspension lifts. Road percussion and the live ensemble rest during a solo.')));
      }
      parts.push(presets,
        group('Volume', 'Overall ' + summary('master') + ' · Music ' + summary('score'), ...rowsFor('master', 'score', 'effects', 'signals', 'ambience', 'focus')),
        group('Timing & lane light', summary('feel', 'swing'), ...rowsFor('feel', 'swing', 'glow'), ...rhythmNotes),
        group('Tone & space', summary('voicing', 'ear'), ...rowsFor('themes', 'voicing', 'songSpace', 'mix', 'ear')),
        group('Signals & actions', summary('cues', 'steps'), ...rowsFor('motifCues', 'cues', ...(setting('music') === 'kinetic' ? [] : ['answers']), 'wap', 'steps', 'hopSound', 'menuSounds')),
        dialFold('Fine-tune sound and lane light', 'music', updateRhythm));
      const discovery = parts.length;
      const found = Object.keys(foundRhythms()).map((rid) => levelData.rhythms[rid]?.name).filter(Boolean);
      const total = Object.keys(levelData.rhythms).length;
      parts.push(nodeOf('p', 'pie-setup-rhythms', found.length
        ? `Rhythms you have found: ${found.length}${total ? ` of ${total}` : ''} — ${found.join(', ')}. Each chapter keeps one in a room; play along with it to find it.`
        : `No rhythms found yet${total ? ` (there are ${total})` : ''}. Each chapter keeps one in a room: when the lanes say something here keeps time, step, hop or throw along with it.`));
      parts.push(nodeOf('p', 'pie-setup-rhythms', 'With the music on (either setting past the first), a room says its chord once as it opens, and a pie tilting past poise is a low tone drifting out of tune on the side it leans to. Swung jazz maneuvers open a pocket window and resolve motif tension (b9, #11, sus4).'));
      const said = ['groove', 'in_the_pocket'].map((uid) => [unlockMechanics()[uid], standing(uid)]).filter(([m]) => m);
      if (said.length) {
        const line = nodeOf('p', 'pie-setup-rhythms');
        said.forEach(([m, st], i) => {
          const a = nodeOf('a', '', m.name);
          a.href = `/pie/unlocks/${m.page}/`;
          line.append(i ? ' · ' : 'Unlocks: ', a, st.open ? ' (open)' : ` (${st.have} of ${st.need})`);
        });
        parts.push(line);
      }
      parts.push(group('Rhythms found', String(found.length) + ' of ' + total, ...parts.splice(discovery)));
      return parts;
    };
    const touchBody = (keys) => [
      ...(teachOn() ? [nodeOf('p', 'pie-setup-teach', handsLine({ tap: currentOf('tap'), doubleTap: currentOf('doubleTap'), swipeUp: currentOf('swipeUp') }))] : []),
      ...listed(keys)
    ];
    const readingBody = (keys) => [
      tabs.specimen(),
      ...listed(keys),
      nodeOf('p', 'pie-setup-note', 'By hand: pinch the story (or ctrl and scroll over it) to size its words. These choices set the page the book’s words are on; the words are the book’s.')
    ];
    const boardBody = (keys) => [
      nodeOf('p', 'pie-setup-subhead', 'Palette'),
      tabs.inkCards((id) => setChoice('boardInk', id)),
      ...(isCustomized('boardInk') ? [nodeOf('p', 'pie-setup-teach', teachLine('boardInk', setting('boardInk')))] : []),
      nodeOf('p', 'pie-setup-subhead', 'Ground'),
      tabs.groundCards((id) => setChoice('boardGround', id)),
      nodeOf('p', 'pie-setup-subhead', 'Along the story'),
      tabs.hourLine(),
      ...listed(keys.filter((key) => !['boardInk', 'boardGround'].includes(key))),
      dialFold('Fine-tune the board’s drawing', 'board')
    ];
    const kitchenBody = () => {
      const family = Object.values(TASTES).map(({ name, recipes }) =>
        nodeOf('p', 'pie-setup-note', name + ' · ' + recipes.map(id => RECIPES[id]?.name).filter(Boolean).join(', ')));
      return [...listed(['tastes', 'recipes', 'caught', 'garden']),
        nodeOf('p', 'pie-setup-subhead', 'What goes on a ticket'),
        nodeOf('p', 'pie-setup-note', setting('tastes') === 'own' ? 'Any slice counts. A match fills half again as much. The road only asks for recipes you can make here.' : 'Clowns accept every flavour equally. Choose Each its own for individual orders.'),
        ...family, tabs.recipeBody(), shortcut('challenge', 'How many clowns?', wordsOf('clowns', currentOf('clowns')))];
    };
    const workshopBody = () => {
      const job = workshop(record);
      const ch = run?.chapter || getChosenStartChapter();
      const link = (title, href) => Object.assign(nodeOf('a', 'pie-setup-desk-link', title + ' ↗'), { href, target: '_blank', rel: 'noopener' });
      return [link('Choose a side scene in ' + chapterWords(ch), '/book/chapter/' + String(ch).padStart(2, '0') + '/#another-turn'),
        group('What Boof carried home', job.title,
          nodeOf('p', 'pie-setup-note', job.line), link('Look in the garage', job.href),
          nodeOf('p', 'pie-setup-note', job.next.length ? 'For another glimpse, ' + job.next.join(' or ') + '.' : 'Two seats. The moon can wait.')),
        group('Green’s plumbing', 'RPG Wednesday', nodeOf('p', 'pie-setup-note', 'One warm towel below a leaking joint. Would you still mend it?'), link('Trace a breath', '/#workings')),
        nodeOf('p', 'pie-setup-note', 'Inside How it works, choose how much detail opens on later visits. Side scenes stay folded until you choose one.')];
    };
    const castBody = (keys) => [
      nodeOf('p', 'pie-setup-subhead', 'Under the hat'),
      tabs.castBody((id) => setChoice('carrier', id)),
      nodeOf('p', 'pie-setup-subhead', 'The road they carry on'),
      ...listed(keys.filter((key) => key !== 'carrier')),
      dialFold('Fine-tune how the company moves', 'cast'),
      nodeOf('p', 'pie-setup-subhead', 'Also on the road'),
      tabs.othersBody(),
      Object.assign(nodeOf('a', 'pie-setup-desk-link', 'Everyone and everything you have met, as cards'), { href: '#pie-deck', onclick: () => closeSetup() })
    ];
    const followTrope = (id, name) => {
      record.view.tropeFollow = id || undefined;
      writeRecord(record);
      paintSetup();
      requestAnimationFrame(placeSetup);
      say(id ? `Following ${name}: its things come up the lanes a little more often.` : `No longer following ${name}.`);
    };
    /* The ledger: every choice that is not the book's, where it lives, and its own way back. */
    /* The day a carry is (challenge.mjs): its presets, each setting every dial at once; the dial rows follow. */
    const challengeDays = () => {
      const box = nodeOf('div', 'pie-setup-days');
      const now = presetOf(record.view);
      box.setAttribute('role', 'group');
      box.setAttribute('aria-label', 'What kind of day the carry is');
      Object.entries(PRESETS).forEach(([id, p]) => {
        const b = nodeOf('button', 'pie-setup-day');
        b.type = 'button';
        b.dataset.day = id;
        b.setAttribute('aria-pressed', String(now === id));
        b.append(nodeOf('strong', '', p.name), nodeOf('small', '', p.says));
        b.addEventListener('click', () => {
          const visit = getVisitBoard();
          Object.entries(p.view).forEach(([key, value]) => {
            record.view[key] = value;
            if (visit) delete visit.before[key];
          });
          setChoice('pace', p.view.pace);
          say(`${p.name}: ${p.says}`);
        });
        box.append(b);
      });
      const note = nodeOf('p', 'pie-setup-note', now
        ? 'Each day sets every dial below at once; turn any of them after, and the day is your own.'
        : 'A day of your own: the dials below are set as no named day sets them.');
      const wrap = nodeOf('div', 'pie-setup-days-wrap');
      wrap.append(box, note);
      return wrap;
    };
    const yoursBody = () => {
      const changed = SETUP.filter(([key]) => isCustomized(key));
      const list = nodeOf('ul', 'pie-setup-ledger');
      changed.forEach(([key, label]) => {
        const li = nodeOf('li', '');
        li.dataset.ledger = key;
        const words = nodeOf('span', '');
        words.append(nodeOf('b', '', label), ` ${wordsOf(key, currentOf(key))} `, nodeOf('small', '', `the book’s: ${wordsOf(key, BY_SCREEN.includes(key) ? 'auto' : defOf(key))}`));
        const section = SECTIONS.find((entry) => entry.id === sectionOfKey(key));
        const go = nodeOf('button', 'pie-setup-ledger-go', `${section.words} ›`);
        go.type = 'button';
        go.addEventListener('click', () => choose(section.id, { focus: true }));
        li.append(words, go, undoButton(key, label));
        list.append(li);
      });
      Object.entries(LIVE_DIALS).flatMap(([, dials]) => dials).filter(([dom, dial], i, all) => all.findIndex(([d, k]) => d === dom && k === dial) === i).forEach(([dom, dial]) => {
        const spec = TUNING_DOMAINS[dom]?.dials?.[dial];
        const value = Number(domainTune(dom)[dial] ?? 1);
        const def = Number(TUNING_DOMAINS[dom]?.defaults?.[dial] ?? 1);
        if (!spec || Math.abs(value - def) < 0.001) return;
        const li = nodeOf('li', '');
        const words = nodeOf('span', '');
        words.append(nodeOf('b', '', spec.label), ` ${Math.round(value * 100)}% `, nodeOf('small', '', `the book’s: ${Math.round(def * 100)}%`));
        const undo = nodeOf('button', 'pie-setup-undo', '↺');
        undo.type = 'button';
        undo.setAttribute('aria-label', `${spec.label}: back to ${Math.round(def * 100)} percent`);
        undo.addEventListener('click', () => {
          const next = { ...effectiveDomain(dom, getSavedTuningDomains()), [dial]: def };
          setSavedTuningDomains({ ...getSavedTuningDomains(), [dom]: next });
          setTuningDomains({ ...getTuningDomains(), [dom]: next });
          keepTuningDomains();
          applySetup({ replan: false });
          paintSetup();
        });
        li.append(words, nodeOf('span', ''), undo);
        list.append(li);
      });
      const follows = getTropes().find((trope) => trope.id === record.view.tropeFollow);
      if (follows) {
        const li = nodeOf('li', '');
        const words = nodeOf('span', '');
        words.append(nodeOf('b', '', 'Following'), ` ${follows.name}`);
        const go = nodeOf('button', 'pie-setup-ledger-go', 'Tropes ›');
        go.type = 'button';
        go.addEventListener('click', () => choose('tropes', { focus: true }));
        const undo = nodeOf('button', 'pie-setup-undo', '↺');
        undo.type = 'button';
        undo.setAttribute('aria-label', `Stop following ${follows.name}`);
        undo.addEventListener('click', () => followTrope('', follows.name));
        li.append(words, go, undo);
        list.append(li);
      }
      const count = list.childElementCount;
      return [
        nodeOf('p', 'pie-setup-note', count
          ? `${count} choice${count === 1 ? '' : 's'} here ${count === 1 ? 'is' : 'are'} yours and not the book’s. Each has its own way back (↺); Reset, at the top, takes them all.`
          : 'Nothing here differs from the book’s own board. Every choice you make is listed here, with its own way back.'),
        ...(count ? [list] : []),
        nodeOf('p', 'pie-setup-subhead', 'The board as a line'),
        boardBlock(),
        // The whole game as a line, and beginning again in part (ledger-io.mjs, save-line.mjs).
        ...ledgerIO({
          nodeOf, boardLineNow: lineNow, readBoardLine, release: DEFAULT_CACHE_RELEASE, total: totalChapters,
          freeze: () => { if (getState() === 'running') document.querySelector('[data-pie-pause]')?.click(); freezeRecord(); },
          pasted: () => { const t = pastedSave; pastedSave = ''; return t; }
        })
      ];
    };
    const guideBody = () => [viewsMatrix(), nodeOf('p', 'pie-setup-note', 'By hand: pinch the story to size its words; pinch the cabinet’s frame (not the lanes), or drag its corner ◢, to size the cabinet. On a trackpad, ctrl and scroll does the same.')];
    const bodyOf = (section) => ({
      layouts: layoutsBody, kitchen: kitchenBody, workshop: workshopBody, listen: listening, tuning: tuningBody, guide: guideBody, yours: yoursBody,
      kept: () => keptBody({ nodeOf, record, setting, drawSprite, onWear: (id) => setChoice('clothes', id) }),
      tropes: () => tabs.tropesBody(followTrope), trials: () => tabs.trialsBody(),
      music: () => musicBody(section.keys), touch: () => touchBody(section.keys), reading: () => readingBody(section.keys),
      board: () => boardBody(section.keys), cast: () => castBody(section.keys),
      cards: () => [
        nodeOf('p', 'pie-setup-note', 'Pause to reread the last 12 passages and 12 events, even with the narrator hidden. On pause keeps only urgent notices in play.'),
        ...listed(section.keys)
      ],
      challenge: () => [challengeDays(), ...listed(section.keys)],
      practice: () => [...tabs.practiceBody((id) => setChoice('drill', id)), nodeOf('p', 'pie-setup-subhead', 'How practice works'), ...listed(section.keys)]
    }[section.id] || (() => listed(section.keys)))();
    if (!SECTIONS.some((section) => section.id === activeGroup)) activeGroup = 'layouts';

    /* ── The head: the name, the find field, Reset and Done ── */
    const head = nodeOf('div', 'pie-setup-head');
    head.append(nodeOf('h2', 'pie-setup-title', 'Setup'));
    const find = nodeOf('input', 'pie-setup-find');
    find.type = 'search';
    find.value = findQuery;
    find.placeholder = 'Find a choice…';
    find.spellcheck = false;
    find.autocapitalize = 'off';
    find.setAttribute('aria-label', 'Find a choice in Setup by any word in it');
    find.setAttribute('aria-controls', 'pie-setup-panel');
    const headActs = nodeOf('div', 'pie-setup-head-actions');
    const resetBtn = nodeOf('button', 'pie-setup-reset', 'Reset');
    resetBtn.type = 'button';
    resetBtn.title = 'Return all Setup choices to their defaults';
    resetBtn.addEventListener('click', () => {
      SETUP.forEach(([key, , , def]) => {
        if (key === 'storyAt') { record.view.story = true; record.view.storyAt = def; }
        else if (BY_SCREEN.includes(key)) record.view[key] = undefined;
        else record.view[key] = defOf(key) ?? def;
      });
      record.view.tropeFollow = undefined;
      record.view.layoutId = undefined;
      setSavedTuningDomains({});
      setTuningDomains(parseTuningDomains(visitSpells()));
      try { localStorage.removeItem(TUNING_KEY); } catch { /* this visit only */ }
      setVisitBoard(null);
      lastTerm = '';
      writeRecord(record);
      applyView();
      applySetup();
      paintSetup();
      requestAnimationFrame(placeSetup);
      say('Setup returned to defaults.');
    });
    const close = nodeOf('button', 'pie-setup-close', 'Done');
    close.type = 'button';
    close.addEventListener('click', () => { closeSetup(); setupBtn?.focus({ preventScroll: true }); });
    headActs.append(resetBtn, close);
    head.append(find, headActs);

    /* ── The chapters, and the open chapter's sections ── */
    const chapters = nodeOf('div', 'pie-setup-chapters');
    chapters.setAttribute('role', 'group');
    chapters.setAttribute('aria-label', 'Setup, in chapters');
    const tabsRow = nodeOf('div', 'pie-setup-tabs');
    tabsRow.setAttribute('role', 'tablist');
    const panel = nodeOf('div', 'pie-setup-panel');
    panel.setAttribute('role', 'tabpanel');
    panel.id = 'pie-setup-panel';
    const customIn = (section) => (section.keys || []).some(isCustomized) || (section.id === 'tropes' && Boolean(record.view.tropeFollow));
    SETUP_CHAPTERS.forEach(([cid, name, says]) => {
      const b = nodeOf('button', 'pie-setup-chapter', name);
      b.type = 'button';
      b.dataset.chapter = cid;
      b.title = says;
      b.setAttribute('aria-label', `${name}: ${says}`);
      if (SECTIONS.some((section) => section.chapter === cid && customIn(section))) b.classList.add('is-custom');
      b.addEventListener('click', () => {
        const mine = SECTIONS.filter((section) => section.chapter === cid);
        // Back to where this chapter was last open, if it is the one standing; else to its first section.
        choose((mine.find((section) => section.id === activeGroup) || mine[0]).id);
      });
      chapters.append(b);
    });
    const chapterSays = nodeOf('p', 'pie-setup-chapter-says');
    chapterSays.setAttribute('aria-live', 'polite');
    const paintTabs = (chapterId) => {
      const chapter = SETUP_CHAPTERS.find(([cid]) => cid === chapterId);
      chapterSays.textContent = chapter?.[2] || '';
      chapters.querySelectorAll('[data-chapter]').forEach((b) => {
        const on = b.dataset.chapter === chapterId;
        b.setAttribute('aria-pressed', on ? 'true' : 'false');
        const changed = b.classList.contains('is-custom') ? ' Something in it is changed.' : '';
        b.setAttribute('aria-label', `${b.textContent}: ${b.title}.${changed}`);
      });
      tabsRow.setAttribute('aria-label', `${chapter?.[1] || 'Setup'}: sections`);
      tabsRow.replaceChildren(...SECTIONS.filter((section) => section.chapter === chapterId).map((section) => {
        const t = nodeOf('button', 'pie-setup-tab');
        t.type = 'button';
        t.setAttribute('role', 'tab');
        t.dataset.tab = section.id;
        t.id = `pie-setup-tab-${section.id}`;
        t.setAttribute('aria-controls', panel.id);
        t.setAttribute('aria-label', section.title);
        t.title = section.title;
        if (customIn(section)) t.classList.add('is-custom');
        const mark = nodeOf('span', 'pie-setup-tab-icon');
        mark.innerHTML = icon(section.icon, { size: 16 });
        t.append(mark, nodeOf('span', 'pie-setup-tab-words', section.words));
        t.addEventListener('click', () => choose(section.id));
        t.addEventListener('keydown', (event) => {
          const at = SECTIONS.findIndex((entry) => entry.id === activeGroup);
          const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
          const index = event.key === 'Home' ? 0 : event.key === 'End' ? SECTIONS.length - 1
            : step ? (at + step + SECTIONS.length) % SECTIONS.length : null;
          if (index == null) return;
          event.preventDefault();
          // The arrows walk every section, through one chapter and into the next.
          choose(SECTIONS[index].id, { focus: true });
        });
        return t;
      }));
    };
    const stepper = (id) => {
      const at = SECTIONS.findIndex((section) => section.id === id);
      const nav = nodeOf('nav', 'pie-setup-steps');
      nav.setAttribute('aria-label', 'Sections in order');
      const go = (delta, cls) => {
        const next = SECTIONS[at + delta];
        if (!next) return nodeOf('span', cls);
        const b = nodeOf('button', `pie-setup-step ${cls}`, delta < 0 ? `‹ ${next.words}` : `${next.words} ›`);
        b.type = 'button';
        b.addEventListener('click', () => choose(next.id, { focus: true }));
        return b;
      };
      nav.append(go(-1, 'is-back'), nodeOf('span', 'pie-setup-step-at', `${at + 1} of ${SECTIONS.length}`), go(1, 'is-on'));
      return nav;
    };
    /* What the find field found: rows from every section under their section's name, and the drawn sections that
     * answer to the words. Rows are the sheet's own, moved here while the field has words in it. */
    const paintFound = () => {
      audition?.abort();
      panel.removeAttribute('aria-labelledby');
      const words = findQuery.toLowerCase().split(/\s+/).filter(Boolean);
      const has = (text) => words.every((word) => text.includes(word));
      const out = [];
      SECTIONS.forEach((section) => {
        const named = has(`${section.title} ${section.words} ${FIND_WORDS[section.id] || ''}`.toLowerCase());
        const found = (section.keys || []).filter((key) => has(rowOf.get(key)?.dataset.find || ''));
        if (!named && !found.length) return;
        const go = nodeOf('button', 'pie-setup-ledger-go pie-setup-from', `${section.title} ›`);
        go.type = 'button';
        go.addEventListener('click', () => { findQuery = ''; find.value = ''; choose(section.id, { focus: true }); });
        out.push(go, ...found.map((key) => rowOf.get(key)));
      });
      panel.setAttribute('aria-label', `Choices matching ${findQuery}`);
      panel.replaceChildren(...(out.length ? out : [nodeOf('p', 'pie-setup-found-none', `Nothing in Setup answers to “${findQuery}”. Try a plainer word: size, sound, hat, story, night.`)]));
      panel.scrollTop = 0;
    };
    function choose(id, { focus = false, keepScroll = false } = {}) {
      const section = SECTIONS.find((entry) => entry.id === id) || SECTIONS[0];
      if (section.id !== activeGroup) audition?.abort();
      if (!keepScroll && findQuery) { findQuery = ''; find.value = ''; }
      activeGroup = section.id;
      paintTabs(section.chapter);
      tabsRow.querySelectorAll('[role="tab"]').forEach((t) => {
        const on = t.dataset.tab === section.id;
        t.setAttribute('aria-selected', on ? 'true' : 'false');
        t.tabIndex = on ? 0 : -1;
        if (on && focus) t.focus({ preventScroll: true });
        if (on) panel.setAttribute('aria-labelledby', t.id);
      });
      panel.removeAttribute('aria-label');
      const epigraph = SECTION_NARRATIVE[section.id] ? [nodeOf('p', 'pie-setup-epigraph', SECTION_NARRATIVE[section.id])] : [];
      const about = nodeOf('details', 'pie-setup-exchange');
      about.append(nodeOf('summary', '', 'About this setup'), ...epigraph, narrativeCard);
      panel.replaceChildren(...bodyOf(section), about, stepper(section.id));
      panel.scrollTop = keepScroll ? savedPanelScroll : 0;
      if (record.view.setupTab !== section.id) { record.view.setupTab = section.id; writeRecord(record); }
      paintSetupMap();
    }
    find.addEventListener('input', () => {
      findQuery = find.value.trim();
      if (findQuery) paintFound(); else choose(activeGroup);
    });
    find.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && find.value) { event.stopPropagation(); find.value = ''; findQuery = ''; choose(activeGroup); }
    });
    let swipe = null;
    panel.addEventListener('pointerdown', (event) => {
      if (event.pointerType === 'mouse' || event.target.closest?.('input, select, textarea, [contenteditable], .pie-setup-board')) { swipe = null; return; }
      swipe = { x: event.clientX, y: event.clientY, t: performance.now() };
    });
    panel.addEventListener('pointerup', (event) => {
      if (!swipe) return;
      const dx = event.clientX - swipe.x;
      const dy = event.clientY - swipe.y;
      const quick = performance.now() - swipe.t < 700;
      swipe = null;
      if (findQuery || !quick || Math.abs(dx) < 64 || Math.abs(dx) < Math.abs(dy) * 2) return;
      const at = SECTIONS.findIndex((section) => section.id === activeGroup);
      const next = SECTIONS[at + (dx < 0 ? 1 : -1)];
      if (next) choose(next.id);
    });
    panel.addEventListener('pointercancel', () => { swipe = null; });
    const handle = nodeOf('button', 'pie-setup-handle');
    handle.type = 'button';
    handle.setAttribute('aria-label', 'Sheet height: drag, or tap to see more of the lanes or more of Setup');
    let lift = null;
    handle.addEventListener('pointerdown', (event) => {
      event.preventDefault();
      try { handle.setPointerCapture(event.pointerId); } catch { /* not live */ }
      lift = { y: event.clientY, h: setupOut.getBoundingClientRect().height, moved: false };
    });
    handle.addEventListener('pointermove', (event) => {
      if (!lift) return;
      const { vh } = viewportBox();
      const h = clamp(lift.h - (event.clientY - lift.y), vh * 0.28, Math.min(vh * 0.88, vh - 24));
      if (Math.abs(event.clientY - lift.y) > 4) { lift.moved = true; setupOut.dataset.customHeight = 'true'; }
      setupOut.style.height = `${Math.round(h)}px`;
    });
    const letGo = () => {
      if (!lift) return;
      if (!lift.moved) {
        const { vh } = viewportBox();
        const tall = setupOut.getBoundingClientRect().height > vh * 0.6;
        setupOut.style.height = `${Math.round(vh * (tall ? 0.42 : 0.84))}px`;
      }
      lift = null;
    };
    handle.addEventListener('pointerup', letGo);
    handle.addEventListener('pointercancel', letGo);
    const nav = nodeOf('div', 'pie-setup-nav');
    nav.append(chapters, chapterSays, tabsRow);
    let genreNow = {};
    try { genreNow = JSON.parse(localStorage.getItem('lore.nook.v1') || 'null')?.genre || {}; } catch { genreNow = {}; }
    const narrative = narrativeBoardSummary({
      view: record.view || {},
      chapter: run?.chapter || getChosenStartChapter(),
      layoutLabel: LAYOUTS.find(([lid]) => lid === activeLayout)?.[1] || '',
      genre: genreNow,
      lastKey: lastTerm,
      lastValue: lastTerm ? currentOf(lastTerm) : undefined
    });
    const narrativeCard = nodeOf('div', 'pie-setup-narrative');
    narrativeCard.append(nodeOf('strong', '', narrative.headline), nodeOf('p', '', narrative.detail));
    narrativeCard.dataset.fresh = '';
    setupOut.replaceChildren(handle, head, nav, panel);
    choose(activeGroup, { keepScroll: true });
    if (findQuery) paintFound();
    setupOut.scrollTop = savedSetupScroll;
    paintSetupMap();
    if (refocus) {
      const again = setupOut.querySelector(refocus);
      again?.focus({ preventScroll: true });
      if (caret != null && again?.setSelectionRange) { try { again.setSelectionRange(caret, caret); } catch { /* a field that keeps no caret */ } }
    }
  }
  requestAnimationFrame(applySetup);

  const setScaled = (key, value, persist) => {
    const [lo, hi] = PINCH_LIMITS[key];
    record.view[key] = Math.round(clamp(value, lo, hi) * 10000) / 10000;
    cabinetVoyage?.style.setProperty(key === 'size' ? '--cabinet-scale' : '--flow-scale', String(record.view[key]));
    if (persist) { writeRecord(record); requestAnimationFrame(fit); if (!setupOut?.hidden) paintSetup(); }
  };

  const mediumWidth = () => (window.matchMedia('(min-width: 62rem)').matches
    ? clamp((window.innerHeight - 320) * 0.643, 288, 400)
    : Math.min(cabinetVoyage?.clientWidth || 360, 416));
  const grip = Object.assign(document.createElement('button'), { type: 'button', className: 'pie-grip', textContent: '◢', title: 'Drag to size the cabinet (or use the arrow keys)' });
  grip.setAttribute('aria-label', 'Size the cabinet: drag, or use the arrow keys');
  root.append(grip);
  const sizeTo = (scale, persist) => {
    if (setting('size') === 'fit') cabinetVoyage?.classList.remove('is-fit');
    setScaled('size', scale, persist);
    if (persist) applySetup();
  };
  let gripDrag = null;
  grip.addEventListener('pointerdown', (event) => {
    event.preventDefault();
    try { grip.setPointerCapture(event.pointerId); } catch { /* drag without capture */ }
    gripDrag = { x: event.clientX, y: event.clientY, w: root.offsetWidth, m: mediumWidth() };
  });
  const snapGuide = Object.assign(document.createElement('span'), { className: 'pie-snap-guide' });
  snapGuide.hidden = true;
  root.append(snapGuide);
  function snapWidth(w, m) {
    const r = cabinetRoom();
    if (!r) return { w, label: '' };
    const points = [[r.fitW, 'Fit the window', 'fit'], [Math.round(m), 'Medium', 1], [Math.round(r.room), 'As wide as there is room', null]];
    const near = points.find(([pw]) => Math.abs(w - pw) <= 14);
    if (near) return { w: near[0], label: near[1], named: near[2] };
    const lane = Math.max(36, Math.round((w - r.pad) / LANES / 4) * 4);
    return { w: Math.min(r.room, lane * LANES + r.pad), label: `Lanes ${lane} px wide`, named: null };
  }
  grip.addEventListener('pointermove', (event) => {
    if (!gripDrag) return;
    const d = Math.max(event.clientX - gripDrag.x, (event.clientY - gripDrag.y) * (W / H));
    const snap = snapWidth(gripDrag.w + d, gripDrag.m);
    gripDrag.snap = snap;
    sizeTo(snap.w / gripDrag.m, false);
    snapGuide.textContent = snap.label;
    snapGuide.hidden = false;
  });
  const gripUp = () => {
    if (!gripDrag) return;
    const snap = gripDrag.snap;
    gripDrag = null;
    snapGuide.hidden = true;
    if (snap?.named === 'fit') { record.view.size = 'fit'; writeRecord(record); applySetup(); say('Cabinet: fit the window.'); return; }
    sizeTo(Number(record.view.size) || 1, true);
    say(`Cabinet sized: ${snap?.label || `${Math.round((Number(record.view.size) || 1) * 100)}%`}.`);
  };
  grip.addEventListener('pointerup', gripUp);
  grip.addEventListener('pointercancel', gripUp);
  grip.addEventListener('keydown', (event) => {
    const step = { ArrowRight: 0.04, ArrowUp: 0.04, ArrowLeft: -0.04, ArrowDown: -0.04 }[event.key];
    if (!step) return;
    event.preventDefault();
    event.stopPropagation();
    const m = mediumWidth();
    const snap = snapWidth(root.offsetWidth + Math.sign(step) * LANES * 4, m);
    if (snap.named === 'fit') { record.view.size = 'fit'; writeRecord(record); applySetup(); } else sizeTo(snap.w / m, true);
    say(`Cabinet: ${snap.label}.`);
  });

  const stripGrip = Object.assign(document.createElement('span'), { className: 'pie-strip-grip', tabIndex: 0, title: 'Drag to size the story strip' });
  stripGrip.setAttribute('role', 'separator');
  stripGrip.setAttribute('aria-orientation', 'horizontal');
  stripGrip.setAttribute('aria-label', 'Story strip height: drag, or use the arrow keys');
  flowProseBox?.append(stripGrip);
  const stripTo = (rem, persist) => {
    record.view.stripH = Math.round(clamp(rem, 4, 16) * 10) / 10;
    cabinetVoyage?.style.setProperty('--strip-h', `${record.view.stripH}rem`);
    if (persist) { writeRecord(record); fitCabinet(); requestAnimationFrame(fit); }
  };
  if (record.view.stripH) cabinetVoyage?.style.setProperty('--strip-h', `${record.view.stripH}rem`);
  let stripDrag = null;
  stripGrip.addEventListener('pointerdown', (event) => { event.preventDefault(); try { stripGrip.setPointerCapture(event.pointerId); } catch { /* not live */ } stripDrag = { y: event.clientY, h: record.view.stripH || 6.4 }; });
  stripGrip.addEventListener('pointermove', (event) => { if (stripDrag) stripTo(stripDrag.h + (event.clientY - stripDrag.y) / 16, false); });
  const stripUp = () => { if (!stripDrag) return; stripDrag = null; stripTo(record.view.stripH || 6.4, true); };
  stripGrip.addEventListener('pointerup', stripUp);
  stripGrip.addEventListener('pointercancel', stripUp);
  stripGrip.addEventListener('keydown', (event) => {
    const step = { ArrowDown: 0.5, ArrowUp: -0.5 }[event.key];
    if (!step) return;
    event.preventDefault();
    event.stopPropagation();
    stripTo((record.view.stripH || 6.4) + step, true);
  });

  const placeSetup = ({ initial = false } = {}) => {
    if (!setupOut || setupOut.hidden) return;
    const { vw, vh, top: vvTop, bottomGap } = viewportBox();
    const cab = root.getBoundingClientRect();
    const gap = 10;
    const right = vw - cab.right - gap * 2;
    const left = cab.left - gap * 2;
    const style = setupOut.style;
    const drawer = Math.max(left, right) >= 300;
    setupOut.classList.toggle('is-drawer', drawer);
    setupOut.classList.toggle('is-sheet', !drawer);
    if (drawer) {
      const width = Math.min(Math.max(left, right), 34 * 16);
      style.width = `${width}px`;
      style.height = `${Math.max(240, vh - gap * 2)}px`;
      style.top = `${vvTop + gap}px`;
      style.bottom = 'auto';
      style.left = right >= left ? 'auto' : `${gap}px`;
      style.right = right >= left ? `${gap}px` : 'auto';
    } else {
      let lanes = root.querySelector('.pie-screen')?.getBoundingClientRect();
      if (initial && lanes && lanes.height && lanes.top > 12 && !filling()) {
        window.scrollBy({ top: lanes.top - 8, behavior: 'instant' });
        lanes = root.querySelector('.pie-screen')?.getBoundingClientRect();
      }
      const keep = lanes && lanes.height ? Math.max(0, lanes.top - vvTop) + lanes.height * 0.42 : vh * 0.38;
      style.width = 'auto';
      if (!setupOut.dataset.customHeight || initial) {
        const maxSheet = Math.max(220, Math.min(vh * 0.64, vh - 28));
        const minSheet = Math.min(maxSheet, Math.max(200, vh * 0.42));
        style.height = `${Math.round(clamp(vh - keep, minSheet, maxSheet))}px`;
      } else {
        const curH = setupOut.getBoundingClientRect().height;
        if (curH > vh - 24) style.height = `${Math.max(200, Math.round(vh - 24))}px`;
      }
      style.top = 'auto';
      style.bottom = `${bottomGap}px`;
      style.left = '0px';
      style.right = '0px';
    }
    requestAnimationFrame(() => requestAnimationFrame(paintSetupMap));
  };
  const closeSetup = () => {
    if (!setupOut || setupOut.hidden) return;
    audition?.abort();
    if (setupOut.matches(':popover-open')) setupOut.hidePopover();
    setupOut.hidden = true;
    delete setupOut.dataset.customHeight;
    setupBtn?.setAttribute('aria-expanded', 'false');
  };
  setupBtn?.addEventListener('click', () => {
    const open = setupOut.hidden;
    if (!open) { closeSetup(); return; }
    setupOut.hidden = false;
    setupOut.showPopover?.();
    setupBtn.setAttribute('aria-expanded', 'true');
    paintSetup();
    placeSetup({ initial: true });
    setupOut.querySelector('[role="tab"][aria-selected="true"]')?.focus({ preventScroll: true });
  });
  document.addEventListener('pointerdown', (event) => {
    if (setupOut && !setupOut.hidden && !setupOut.contains(event.target) && !setupBtn?.contains(event.target)) closeSetup();
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !(findQuery && event.target === setupOut?.querySelector('.pie-setup-find')) && setupOut && !setupOut.hidden) { event.stopImmediatePropagation(); closeSetup(); setupBtn?.focus({ preventScroll: true }); }
  }, true);

  const pinchKeyFor = (target) => {
    if (!target?.closest || target.closest('canvas, .pie-thumbs, .pie-steps, button, a, input, textarea')) return null;
    if (target.closest('.pie-flow-prose')) return 'flowSize';
    if (target.closest('.pie-cabinet')) return 'size';
    return null;
  };
  const fingers = new Map();
  let handPinch = null;
  const spread = () => { const [a, b] = [...fingers.values()]; return Math.hypot(a.x - b.x, a.y - b.y) || 1; };
  cabinetVoyage?.addEventListener('pointerdown', (event) => {
    if (event.pointerType !== 'touch') return;
    fingers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (fingers.size === 2 && !handPinch) {
      const key = pinchKeyFor(event.target);
      if (key) handPinch = { key, d0: spread(), s0: Number(setting(key)) || 1 };
    }
  });
  cabinetVoyage?.addEventListener('pointermove', (event) => {
    if (!fingers.has(event.pointerId)) return;
    fingers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (handPinch && fingers.size === 2) setScaled(handPinch.key, handPinch.s0 * (spread() / handPinch.d0), false);
  });
  const fingerUp = (event) => {
    fingers.delete(event.pointerId);
    if (handPinch && fingers.size < 2) { setScaled(handPinch.key, Number(record.view[handPinch.key]) || 1, true); say(handPinch.key === 'size' ? 'Cabinet resized.' : 'Story words resized.'); handPinch = null; }
  };
  cabinetVoyage?.addEventListener('pointerup', fingerUp);
  cabinetVoyage?.addEventListener('pointercancel', fingerUp);
  cabinetVoyage?.addEventListener('touchmove', (event) => { if (handPinch && event.touches.length >= 2 && event.cancelable) event.preventDefault(); }, { passive: false });
  let safariHand = null;
  cabinetVoyage?.addEventListener('gesturestart', (event) => { const key = pinchKeyFor(event.target); if (!key) return; event.preventDefault(); safariHand = { key, s0: Number(setting(key)) || 1 }; }, { passive: false });
  cabinetVoyage?.addEventListener('gesturechange', (event) => { if (!safariHand) return; event.preventDefault(); setScaled(safariHand.key, safariHand.s0 * (Number(event.scale) || 1), false); }, { passive: false });
  cabinetVoyage?.addEventListener('gestureend', (event) => { if (!safariHand) return; event.preventDefault(); setScaled(safariHand.key, Number(record.view[safariHand.key]) || 1, true); safariHand = null; }, { passive: false });
  cabinetVoyage?.addEventListener('wheel', (event) => {
    if (!event.ctrlKey || event.deltaMode !== 0) return;
    const key = pinchKeyFor(event.target);
    if (!key) return;
    event.preventDefault();
    setScaled(key, (Number(setting(key)) || 1) * (1 - clamp(event.deltaY, -40, 40) * 0.004), true);
  }, { passive: false });

  return {
    cabinetVoyage,
    setupOut,
    screenBox,
    setting,
    filling,
    holdNow,
    syncConductorSwing,
    applySetup,
    paintSetup,
    placeSetup,
    closeSetup,
    /** Open Setup at a section, with a saved game pasted elsewhere waiting in Ledger › Yours. */
    openSetupAt: (id, pasted = '') => {
      if (pasted) pastedSave = pasted;
      activeGroup = id;
      if (setupOut?.hidden) setupBtn?.click(); else paintSetup();
    },
    fitCabinet
  };
}
