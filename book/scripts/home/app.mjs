/**
 * Monument surface progressive enhancement.
 * Static HTML carries the full threshold path; this module adds:
 * - reading climate toggle (theme / depth / lighting)
 * - dynamic field lighting (pointer + scroll)
 * - resume path, service worker, light polish
 */
import { initRoomHost } from '../modules/room-host.mjs';
import {
  bootstrapExperience,
  enhanceLazyImages,
  registerStoryServiceWorker
} from '../modules/experience-core.mjs?v=2026_08_27.A';
import { injectSvgFilters } from '../modules/svg-filters.mjs?v=2026_11_13.B';
import { renderChamberSeals } from '../modules/chamber-seals.mjs?v=2026_11_05.A';
import { TOTAL_CHAPTERS } from '../modules/book-extent.mjs';
import { initHubMenu, initScrollChrome } from '../modules/reading-chrome.mjs?v=2026_08_27.A';
import { initHubTemporalClimate } from '../modules/copy-climate.mjs?v=2026_11_06.D';
import { onScrollFrame } from '../modules/scroll-coordinator.mjs?v=2026_08_27.A';
import { initStorySpark } from '../modules/story-spark.mjs?v=2026_11_09.I';
import {
  initPassAlong,
  initServiceWorkerUpdate,
  initSegmentKeyboard,
  initPointerCraft,
  withViewTransition
} from '../modules/interaction-surface.mjs?v=2026_12_03.A';
import { initProductionFlow } from '../modules/production-flow.mjs?v=2026_08_27.A';
import { beginAgainButton, keptMarks, readingMarks } from '../modules/begin-again.mjs?v=2026_12_25.A';
import { initBindery, nookBinding, coverForBinding } from './bindery.mjs?v=2026_12_25.A';
import { readStory } from '../modules/story-directions.mjs?v=2026_12_25.A';
import { chapterWords } from '../modules/pie-segues.mjs?v=2026_12_25.A';
import { carriesSummary, readCarries, chapterList } from '../modules/pie-carries.mjs?v=2026_12_03.A';
import { loadPalettes, reconcile, readPaletteState, layersOf } from '../modules/collection.mjs?v=2026_12_25.A';
import { CHARACTERS, portraitSVG, hasMet } from '../modules/characters.mjs?v=2026_12_25.A';
import { loadWay, readWay, asideNow } from '../modules/way-through.mjs?v=2026_12_25.A';
import { bindSiteResonance, syncDerivedSparks } from '../modules/intrinsic-rewards.mjs?v=2026_12_25.A';
import { loadLikeness, likenessItem, dressAsset, findSimilar } from '../modules/likeness.mjs?v=2026_12_25.A';

const RESUME_KEY = 'lore.reading.resume-chapter';
const THEME_KEY = 'lore.monument.theme';
const WONDER_KEY = 'lore.monument.wonder';
const LIGHTING_KEY = 'lore.monument.lighting';

// The covers on the binder's pegs (bindery.mjs): paper is rag, night is night cloth.
const THEMES = ['paper', 'glass', 'salt', 'ember', 'slate', 'night'];
const WONDERS = ['quiet', 'rich', 'deep'];
const LIGHTINGS = ['still', 'raking', 'live'];

function readPref(key, allowed, fallback) {
  try {
    const value = window.localStorage.getItem(key) || '';
    return allowed.includes(value) ? value : fallback;
  } catch {
    return fallback;
  }
}

function writePref(key, value) {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    /* ignore quota / private mode */
  }
}

function readResumeChapter() {
  try {
    const value = Number(window.localStorage.getItem(RESUME_KEY) || '0');
    return value >= 1 && value <= TOTAL_CHAPTERS ? value : 0;
  } catch {
    return 0;
  }
}

function markCurrentChapterInIndex() {
  const resume = readResumeChapter();
  if (!resume) {
    return;
  }

  const padded = String(resume).padStart(2, '0');
  const links = document.querySelectorAll('.hub-chapter-list a[href*="/book/chapter/"]');
  links.forEach((link) => {
    if (link.getAttribute('href')?.includes(`/chapter/${padded}`)) {
      link.dataset.resume = 'true';
      link.setAttribute('aria-current', 'true');
    }
  });
}

/* The cast, with portraits (characters.mjs): met in colour, not yet met as a silhouette with where to meet them. */
const CAST_IDS = Object.freeze({ boof: 'boof', ants: 'ants', genie: 'genie', bane: 'bane', boon: 'boon', bone: 'bonewap', hat: 'figure' });
/* Launched as the app (installed, or from its icon): the game and the atlas are a tap away, at the top
 * of the front page, each with its own mark. In a browser tab the front page is as it was. */
function featureInApp() {
  const launched = window.matchMedia?.('(display-mode: standalone)').matches || new URLSearchParams(window.location.search).get('source') === 'pwa';
  if (!launched || window.location.pathname !== '/') return;
  const main = document.querySelector('main');
  if (!main || main.querySelector('.app-feature')) return;
  const row = document.createElement('nav');
  row.className = 'app-feature';
  row.setAttribute('aria-label', 'In the app');
  [
    ['/pie/', '/book/pwa/icons/shortcut-pie.png', 'The Pie Game', 'Carry the book, chapter by chapter.'],
    ['/seeds/2026-02-28/', '/book/pwa/icons/shortcut-atlas.png', 'The seed atlas', 'What the book was grown from.']
  ].forEach(([href, icon, title, line]) => {
    const a = document.createElement('a');
    a.href = href;
    a.className = 'app-feature-card';
    const img = Object.assign(document.createElement('img'), { src: icon, alt: '', width: 48, height: 48 });
    const text = document.createElement('span');
    text.append(Object.assign(document.createElement('b'), { textContent: title }), Object.assign(document.createElement('small'), { textContent: line }));
    a.append(img, text);
    row.append(a);
  });
  main.prepend(row);
}

function paintCastPortraits() {
  const cards = document.querySelectorAll('.cast-list .cast-card[data-cast]');
  if (!cards.length) return;
  let met = 0;
  cards.forEach((card) => {
    const id = CAST_IDS[card.dataset.cast];
    const c = CHARACTERS[id];
    const link = card.querySelector('a');
    if (!c || !link || link.querySelector('.cast-portrait')) return;
    const known = hasMet(id) || id === 'boof';
    if (known) met += 1;
    const portrait = document.createElement('span');
    portrait.className = 'cast-portrait lore-portrait';
    portrait.innerHTML = portraitSVG(id, { size: 64, met: known });
    link.prepend(portrait);
    card.classList.toggle('is-unmet', !known);
    if (!known && c.first) {
      const hint = document.createElement('span');
      hint.className = 'cast-hint';
      hint.textContent = `Not met yet: their name first comes up in Chapter ${c.first}, and their card turns when it does.`;
      link.append(hint);
    }
    // Their likeness (likeness.mjs): the portrait in its discovery variant with its seal, and who is like them.
    loadLikeness().then(() => {
      const likeness = `character:${id}`;
      if (!likenessItem(likeness) || card.querySelector('.likeness-find')) return;
      dressAsset(portrait, likeness, { sealSize: 20 });
      card.append(findSimilar(likeness));
    });
  });
  const lede = document.querySelector('.cast-board .hub-section-lede');
  if (lede && !lede.querySelector('.cast-count')) {
    const count = document.createElement('span');
    count.className = 'cast-count';
    count.textContent = ` You have met ${met} of ${cards.length}.`;
    lede.append(count);
  }
}

/* Kept palettes (collection.mjs): a chapter finished into its palette shows it along the foot of its plate. */
async function paintPaletteRibbons() {
  const links = document.querySelectorAll('.hub-chapter-list a[href*="/book/chapter/"]');
  if (!links.length) {
    return;
  }
  const palettes = await loadPalettes();
  await reconcile(palettes, { wonders: false });
  const state = readPaletteState();
  links.forEach((link) => {
    const n = Number(link.getAttribute('href').match(/chapter\/(\d+)/)?.[1]);
    const palette = palettes.find((p) => p.chapter === n);
    const layers = palette ? layersOf(palette.id, state) : [];
    const thumb = link.querySelector('.hub-ch-thumb');
    if (!layers.length || !thumb) {
      return;
    }
    const ribbon = document.createElement('span');
    ribbon.className = `hub-ch-palette is-${layers.length}-of-3`;
    ribbon.title = `${palette.name}: ${layers.join(', ')} kept`;
    ribbon.setAttribute('aria-hidden', 'true');
    ['ground', 'ink', 'accent', 'glow', 'edge'].forEach((key) => {
      const cell = document.createElement('i');
      cell.style.background = palette.colors[key];
      ribbon.append(cell);
    });
    thumb.append(ribbon);
  });
}

function enhancePrimaryCta() {
  const resume = readResumeChapter();
  if (resume <= 1) {
    return;
  }

  const primary = document.querySelector('.hub-hero .hub-cta-primary');
  if (!primary) {
    return;
  }

  const padded = String(resume).padStart(2, '0');
  const sub = document.createElement('span');
  sub.className = 'hub-cta-sub';
  sub.textContent = `Chapter ${padded}`;
  primary.href = `/book/chapter/${padded}/`;
  primary.replaceChildren(document.createTextNode('Continue reading'), sub);
  primary.setAttribute('aria-label', `Continue reading at chapter ${padded}`);
}

/* Begin again (begin-again.mjs): beside Continue reading, once there is anything to begin again from. */
function addBeginAgain() {
  const actions = document.querySelector('.hub-hero .hub-actions');
  if (!actions) {
    return;
  }
  const marks = readingMarks();
  const kept = keptMarks();
  if (!marks.chapters && !kept) {
    return;
  }
  const row = document.createElement('p');
  row.className = 'hub-again';
  row.append(beginAgainButton(kept && !marks.chapters ? '❦ Put back your marks' : '↺ Begin again'));
  actions.insertAdjacentElement('afterend', row);
  window.addEventListener('lore:marks-restored', () => window.location.reload(), { once: true });
}

function applyClimate({ theme, wonder, lighting }) {
  const root = document.documentElement;
  root.dataset.theme = theme;
  root.dataset.wonder = wonder;
  root.dataset.lighting = lighting;
  document.body.dataset.theme = theme;
  document.body.dataset.wonder = wonder;
  document.body.dataset.lighting = lighting;
  // The browser chrome (and an installed app's title bar) takes the cover's paper, as a chapter's nook does.
  // The token, not the body's colour: that one is mid-transition when a cover changes.
  const paper = getComputedStyle(document.body).getPropertyValue('--hub-paper').trim();
  if (paper) {
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', paper);
  }

  // Depth defaults for static lighting modes
  if (lighting === 'still') {
    root.style.setProperty('--light-x', '48');
    root.style.setProperty('--light-y', '12');
    root.style.setProperty('--light-strength', wonder === 'deep' ? '0.72' : wonder === 'quiet' ? '0.38' : '0.55');
  } else if (lighting === 'raking') {
    root.style.setProperty('--light-x', '78');
    root.style.setProperty('--light-y', '8');
    root.style.setProperty('--light-strength', wonder === 'deep' ? '0.82' : wonder === 'quiet' ? '0.48' : '0.66');
  }
}

function initDynamicLighting(state) {
  const root = document.documentElement;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let frame = 0;
  let lastGlow = -1;
  let pointerBound = false;

  const setLight = (x, y, strength) => {
    root.style.setProperty('--light-x', String(Math.round(x * 10) / 10));
    root.style.setProperty('--light-y', String(Math.round(y * 10) / 10));
    root.style.setProperty('--light-strength', String(Math.round(strength * 100) / 100));
  };

  const onPointer = (event) => {
    if (state.lighting !== 'live' || reduced) {
      return;
    }
    const x = (event.clientX / Math.max(window.innerWidth, 1)) * 100;
    const y = (event.clientY / Math.max(window.innerHeight, 1)) * 100;
    const depth = state.wonder === 'deep' ? 0.88 : state.wonder === 'quiet' ? 0.5 : 0.7;
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => setLight(x, y, depth));
  };

  const bindPointer = () => {
    if (pointerBound || reduced) {
      return;
    }
    window.addEventListener('pointermove', onPointer, { passive: true });
    pointerBound = true;
  };

  const unbindPointer = () => {
    if (!pointerBound) {
      return;
    }
    window.removeEventListener('pointermove', onPointer);
    pointerBound = false;
  };

  if (state.lighting === 'live') {
    bindPointer();
  }

  const unsubScroll = onScrollFrame((snap) => {
    const progress = snap.progress;
    if (Math.abs(progress - lastGlow) >= 0.01) {
      lastGlow = progress;
      root.style.setProperty('--scroll-glow', String(Math.round(progress * 100) / 100));
    }

    if (state.lighting === 'raking' && !reduced) {
      const x = 72 + progress * 18;
      const y = 6 + progress * 22;
      const strength = (state.wonder === 'deep' ? 0.78 : 0.58) + progress * 0.12;
      setLight(x, y, strength);
    } else if (state.lighting === 'live' && !reduced) {
      const currentY = Number(root.style.getPropertyValue('--light-y') || '20');
      setLight(
        Number(root.style.getPropertyValue('--light-x') || '50'),
        Math.min(88, currentY * 0.85 + (12 + progress * 40) * 0.15),
        Number(root.style.getPropertyValue('--light-strength') || '0.6')
      );
    }
  });

  // Expose binder so climate toggle can attach pointer only when live.
  state._bindLivePointer = bindPointer;
  state._unbindLivePointer = unbindPointer;

  return () => {
    unsubScroll();
    unbindPointer();
    cancelAnimationFrame(frame);
  };
}

/*
 * Boof's trail — marks stay marked.
 * On wide viewports the left margin is common land: as the reader descends,
 * paw prints settle where they walked. A berry sprig waits at the bottom.
 * Progressive polish only; the trail never intercepts pointer events.
 */
const PAW_SVG = [
  '<svg viewBox="0 0 24 24" aria-hidden="true"><g fill="currentColor">',
  '<ellipse cx="12" cy="15.6" rx="5" ry="4.2"/>',
  '<ellipse cx="5.6" cy="9.8" rx="2.1" ry="2.9" transform="rotate(-18 5.6 9.8)"/>',
  '<ellipse cx="9.9" cy="7" rx="2.1" ry="3" transform="rotate(-6 9.9 7)"/>',
  '<ellipse cx="14.3" cy="7" rx="2.1" ry="3" transform="rotate(6 14.3 7)"/>',
  '<ellipse cx="18.6" cy="9.8" rx="2.1" ry="2.9" transform="rotate(18 18.6 9.8)"/>',
  '</g></svg>'
].join('');

const SPRIG_SVG = [
  '<svg viewBox="0 0 24 24" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round">',
  '<path d="M12 21 C 11 15, 12 9, 14 4"/>',
  '<path d="M13.4 8 C 15.5 7, 17 5.4, 17.6 3.4"/>',
  '</g><g fill="currentColor">',
  '<circle cx="9.2" cy="12.4" r="2.5"/><circle cx="14.6" cy="14.8" r="2.1"/><circle cx="10.8" cy="17.6" r="1.8"/>',
  '</g></svg>'
].join('');

function initBoofTrail() {
  const wide = window.matchMedia('(min-width: 72rem)');
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  let trail = null;
  let marks = [];
  let rebuildTimer = 0;

  const buildTrail = () => {
    if (trail) {
      trail.remove();
      trail = null;
    }
    marks = [];
    if (!wide.matches) {
      return;
    }

    const docHeight = document.documentElement.scrollHeight;
    if (docHeight < 1400) {
      return;
    }

    trail = document.createElement('div');
    trail.className = 'boof-trail';
    trail.setAttribute('aria-hidden', 'true');

    const start = 340;
    const end = docHeight - 260;
    const step = 148;
    let stride = 0;
    for (let y = start; y < end; y += step + (stride % 3) * 9) {
      const paw = document.createElement('span');
      paw.className = 'boof-paw';
      const wander = Math.sin(y / 420) * 16;
      const gait = stride % 2 === 0 ? -8 : 8;
      const heading = Math.cos(y / 420) * 22;
      paw.style.top = `${y}px`;
      paw.style.setProperty('--paw-x', `${Math.round(22 + wander + gait)}px`);
      paw.style.setProperty('--paw-rot', `${Math.round(heading + gait * 1.4)}deg`);
      paw.innerHTML = PAW_SVG;
      trail.appendChild(paw);
      marks.push({ element: paw, y });
      stride += 1;
    }

    const sprig = document.createElement('span');
    sprig.className = 'boof-paw boof-sprig';
    sprig.style.top = `${end}px`;
    sprig.style.setProperty('--paw-x', '18px');
    sprig.style.setProperty('--paw-rot', '0deg');
    sprig.innerHTML = SPRIG_SVG;
    trail.appendChild(sprig);
    marks.push({ element: sprig, y: end });

    document.body.appendChild(trail);
    placeMarks();
  };

  const placeMarks = () => {
    if (!marks.length) {
      return;
    }
    const reach = window.scrollY + window.innerHeight * 0.72;
    marks.forEach((mark) => {
      if (reduced.matches || mark.y <= reach) {
        mark.element.classList.add('is-placed');
      }
    });
  };

  const scheduleRebuild = () => {
    window.clearTimeout(rebuildTimer);
    rebuildTimer = window.setTimeout(buildTrail, 220);
  };

  window.addEventListener('scroll', placeMarks, { passive: true });
  window.addEventListener('resize', scheduleRebuild, { passive: true });
  wide.addEventListener?.('change', scheduleRebuild);

  // Fonts and lazy media shift the document height after load settles.
  window.addEventListener('load', scheduleRebuild, { once: true });
  buildTrail();

  return () => {
    window.removeEventListener('scroll', placeMarks);
    window.removeEventListener('resize', scheduleRebuild);
    wide.removeEventListener?.('change', scheduleRebuild);
    window.clearTimeout(rebuildTimer);
    if (trail) {
      trail.remove();
    }
  };
}

function initScenePresence() {
  const body = document.body;
  const sections = [...document.querySelectorAll('.hub-main > section[id]')];
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let frame = 0;

  body.dataset.presence = 'awake';
  body.dataset.motion = reduced ? 'reduced' : 'available';

  const compass = document.createElement('div');
  compass.className = 'reading-compass';
  compass.setAttribute('aria-hidden', 'true');
  compass.innerHTML = [
    '<svg viewBox="0 0 28 176" role="presentation">',
    '<circle cx="14" cy="10" r="4"/>',
    '<path class="reading-compass-bed" d="M14 19V157"/>',
    '<path class="reading-compass-current" pathLength="1" d="M14 19V157"/>',
    '<path class="reading-compass-seed" d="M14 166c-7-8-7-14 0-18 7 4 7 10 0 18Zm0-3c-1-7 2-12 9-14 1 7-2 12-9 14Z"/>',
    '</svg>'
  ].join('');
  body.appendChild(compass);

  const onScroll = () => {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => {
      const max = Math.max(document.documentElement.scrollHeight - window.innerHeight, 1);
      body.style.setProperty('--page-progress', String(Math.min(1, Math.max(0, window.scrollY / max))));
    });
  };

  const observer = 'IntersectionObserver' in window
    ? new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) {
            return;
          }
          entry.target.dataset.sceneVisible = 'true';
          body.dataset.currentScene = entry.target.id;
        });
      }, { rootMargin: '-28% 0px -58% 0px', threshold: 0 })
    : null;

  sections.forEach((section) => observer?.observe(section));
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  return () => {
    observer?.disconnect();
    window.removeEventListener('scroll', onScroll);
    cancelAnimationFrame(frame);
    compass.remove();
  };
}

function initArtifactCircuit() {
  const cabinet = document.querySelector('.artifact-cabinet');
  if (!cabinet) {
    return null;
  }

  const signal = cabinet.querySelector('[data-artifact-signal]');
  const cards = [...cabinet.querySelectorAll('.artifact-card[data-artifact]')];
  const messages = {
    seal: 'A claim holds after the perfect surface breaks.',
    berry: 'The berry notices. Attention becomes relation.',
    ledger: 'Repair enters the record beside delivery.',
    soil: 'The invisible reserve keeps a future possible.',
    glass: 'Shared light finds a dependable return.'
  };
  let berryTimer = 0;

  const activate = (artifact) => {
    cabinet.dataset.activeArtifact = artifact;
    document.body.dataset.activeArtifact = artifact;
    if (signal) {
      signal.textContent = messages[artifact] || 'Five objects wait for consequence.';
    }
    if (artifact === 'berry') {
      window.clearTimeout(berryTimer);
      cabinet.dataset.berryAwake = 'true';
    }
  };

  const settle = () => {
    delete cabinet.dataset.activeArtifact;
    delete document.body.dataset.activeArtifact;
    if (signal) {
      signal.textContent = 'Five objects wait for consequence.';
    }
    window.clearTimeout(berryTimer);
    berryTimer = window.setTimeout(() => {
      delete cabinet.dataset.berryAwake;
    }, 900);
  };

  cards.forEach((card) => {
    const artifact = card.dataset.artifact;
    card.addEventListener('pointerenter', () => activate(artifact));
    card.addEventListener('focusin', () => activate(artifact));
  });
  cabinet.addEventListener('pointerleave', settle);
  cabinet.addEventListener('focusout', (event) => {
    if (!cabinet.contains(event.relatedTarget)) {
      settle();
    }
  });

  const observer = 'IntersectionObserver' in window
    ? new IntersectionObserver((entries, observed) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          cabinet.dataset.circuitDrawn = 'true';
          observed.disconnect();
        }
      }, { rootMargin: '0px 0px -18% 0px', threshold: 0.18 })
    : null;
  observer?.observe(cabinet);
  if (!observer) {
    cabinet.dataset.circuitDrawn = 'true';
  }

  return () => {
    observer?.disconnect();
    window.clearTimeout(berryTimer);
    delete document.body.dataset.activeArtifact;
  };
}

/* The Pie Game, between stones: a door from where the reader stopped, and their own furthest carry. */
function initCarryBand() {
  const band = document.getElementById('carry');
  if (!band) return;
  const resume = readResumeChapter();
  const doors = band.querySelector('.carry-doors');
  if (doors && resume > 1 && resume !== 14) {
    const li = document.createElement('li');
    const a = document.createElement('a');
    a.className = 'is-yours';
    a.href = `/pie/?chapter=${resume}&from=${encodeURIComponent('/#carry')}`;
    a.textContent = `Carry it from ${chapterWords(resume)}, where you stopped`;
    li.append(a);
    doors.prepend(li);
  }
  const out = band.querySelector('[data-carry-record]');
  if (!out) return;
  let record = null;
  try { record = JSON.parse(window.localStorage.getItem('lore.pie.v1') || 'null'); } catch { record = null; }
  if (!record || !Number(record.runs)) return;
  const sum = carriesSummary(readCarries());
  const reached = Number(record.reached) >= 1 && Number(record.reached) <= TOTAL_CHAPTERS ? `, as far as ${chapterWords(Number(record.reached))}` : '';
  const waps = Number(record.waps) ? ` Clowns given WAP: ${record.waps}${Number(record.satisfied) ? `, ${record.satisfied} satisfied` : ''}.` : '';
  const chapters = sum.carried ? ` Chapters carried through: ${sum.carried}.${sum.held.length ? ` Mimes Against WAP hold ${sum.held.length === 1 ? 'Chapter' : 'Chapters'} ${chapterList(sum.held)} (harder to wonder about pie there until won back).` : ''}` : '';
  out.textContent = `Your furthest carry: ${Number(record.best) || 0} cobbles${reached}.${waps}${chapters} Exactly one pie spilled each time; the hat has not fallen.`;
}

function initMonumentEntrance() {
  if (!document.body || document.body.dataset.surface !== 'monument') {
    return;
  }

  const { announce, destroy: destroyBootstrap } = bootstrapExperience();
  initRoomHost();
  let destroySwUpdate = null;
  registerStoryServiceWorker({
    swPath: '/sw.js',
    scope: '/',
    onRegistered: (registration) => {
      destroySwUpdate = initServiceWorkerUpdate(registration, { announce });
    }
  });
  injectSvgFilters(document);
  enhanceLazyImages({ root: document });
  initStorySpark();
  // The contents, once a reader has set a chapter aside (way-through.mjs): dimmed and said, and still a link.
  const way = readWay();
  if (way.source !== 'off') loadWay().then((data) => {
    if (!data) return;
    asideNow(way, data).forEach((n) => document.querySelector(`.hub-chapter-list a[href="/book/chapter/${String(n).padStart(2, '0')}/"]`)?.closest('li')?.classList.add('is-aside'));
  });
  initCarryBand();
  markCurrentChapterInIndex();
  paintPaletteRibbons();
  paintCastPortraits();
  featureInApp();
  enhancePrimaryCta();
  addBeginAgain();
  renderChamberSeals(document);
  const destroyTrail = initBoofTrail();
  const destroyPresence = initScenePresence();
  const destroyArtifactCircuit = initArtifactCircuit();

  const state = {
    // A link's ?binding= binds the visit (story-directions.mjs); else the cover chosen here,
    // else one chosen in a chapter's nook.
    theme: coverForBinding(readStory().binding)?.theme
      || readPref(THEME_KEY, THEMES, coverForBinding(nookBinding())?.theme || document.documentElement.dataset.theme || 'paper'),
    wonder: readPref(WONDER_KEY, WONDERS, document.documentElement.dataset.wonder || 'rich'),
    lighting: readPref(LIGHTING_KEY, LIGHTINGS, document.documentElement.dataset.lighting || 'raking')
  };

  applyClimate(state);
  const destroyLighting = initDynamicLighting(state);
  // The look is a scene, not a setting: the binder at the folio house (bindery.mjs).
  const destroyBindery = initBindery({
    state,
    announce,
    choose: (name, value) => {
      state[name] = value;
      writePref({ theme: THEME_KEY, wonder: WONDER_KEY, lighting: LIGHTING_KEY }[name], value);
      if (name === 'lighting') {
        if (value === 'live') {
          state._bindLivePointer?.();
        } else {
          state._unbindLivePointer?.();
        }
      }
      withViewTransition(() => applyClimate(state));
    }
  });
  const destroyMenu = initHubMenu({ announce });
  const destroyScrollChrome = initScrollChrome({ mode: 'hub' });
  const destroyTemporal = initHubTemporalClimate();
  const destroySegmentKeys = initSegmentKeyboard(document);
  const destroyPointerCraft = initPointerCraft(document);
  const destroyProduction = initProductionFlow({
    surface: document.getElementById('production-flow')?.dataset.flowSurface || 'home',
    announce
  });
  const destroyPassAlong = initPassAlong({
    title: 'Lore.Land — An Independent Serial',
    text: 'A dog digs a warm egg out of a frozen field. Book Two begins on a Thursday nobody kept.',
    url: typeof location !== 'undefined' ? `${location.origin}/` : 'https://lore.land/',
    mount: document.querySelector('.hub-hero .hub-actions'),
    label: typeof navigator.share === 'function' ? 'Share' : 'Copy link',
    announce
  });
  syncDerivedSparks();
  const destroyResonance = bindSiteResonance({ root: document, context: 'home' });

  window.__loreCleanup = () => {
    destroyResonance?.();
    destroyBootstrap();
    if (destroyLighting) {
      destroyLighting();
    }
    destroyBindery();
    if (destroyMenu) {
      destroyMenu();
    }
    if (destroyScrollChrome) {
      destroyScrollChrome();
    }
    if (destroyTemporal) {
      destroyTemporal();
    }
    if (destroyTrail) {
      destroyTrail();
    }
    if (destroyPresence) {
      destroyPresence();
    }
    if (destroyArtifactCircuit) {
      destroyArtifactCircuit();
    }
    if (destroySegmentKeys) {
      destroySegmentKeys();
    }
    if (destroyPointerCraft) {
      destroyPointerCraft();
    }
    if (destroyProduction) {
      destroyProduction();
    }
    if (destroyPassAlong) {
      destroyPassAlong();
    }
    if (destroySwUpdate) {
      destroySwUpdate();
    }
  };
}

document.addEventListener('DOMContentLoaded', initMonumentEntrance);

// The turn of the year (modules/midnight.mjs): fetched only in the last week of one, or when ?midnight asks to see it.
if (new Date(new Date().getFullYear() + 1, 0, 1).getTime() - Date.now() < 7 * 86400000 || /[?&]midnight\b/.test(window.location.search)) {
  import('../modules/midnight.mjs').then((m) => m.keepMidnight()).catch(() => { /* the year turns regardless */ });
}
