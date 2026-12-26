/**
 * cast-page.mjs — Interactive Cast & Character Ecology Hub (/characters/).
 *
 * Renders every registered character from characters.mjs with live mood preview,
 * want/limit/weight cards, relationship ties across chapters, deeds remembered
 * from Exactly One Pie, and copyable #spw64= portable identity seeds.
 */

import {
  CHARACTERS,
  MODELS,
  MOODS,
  REASONS,
  WEIGHT,
  ECOLOGY_TIES,
  remembers,
  portraitSVG,
  identitySpell
} from '../modules/characters.mjs?v=2026_12_25.A';
import { GUESTS, guestsHere, lastDay } from '../modules/guests.mjs';
import { encodeSpwFragment, projectCrossHostSlot } from '../modules/spw-portable.mjs?v=2026_12_03.A';

const CARRIER_IDS = new Set(['figure', 'porter', 'clerk', 'genie', 'clown', 'washer', ...Object.keys(GUESTS)]);
const pad2 = (n) => String(n).padStart(2, '0');

function readDeeds() {
  try {
    return JSON.parse(window.localStorage.getItem('lore.pie.deeds.v1') || '{}') || {};
  } catch {
    return {};
  }
}

function groupFor(id, c) {
  if (CARRIER_IDS.has(id)) return 'carriers';
  if (c.first && c.first >= 14) return 'book2';
  if (c.first && c.first <= 13) return 'book1';
  return 'lanes';
}

function matchesFilter(id, c, filter) {
  if (filter === 'all') return true;
  if (filter === 'book1') return c.first != null && c.first <= 13;
  if (filter === 'book2') return c.first != null && c.first >= 14;
  if (filter === 'carriers') return CARRIER_IDS.has(id);
  if (filter === 'workers') return ['boof', 'ants', 'porter', 'clerk', 'washer', 'crier', 'glazier', 'lockkeeper', 'clem', 'baker'].includes(id);
  return true;
}

function el(tag, attrs = {}, ...children) {
  const node = document.createElement(tag);
  Object.entries(attrs || {}).forEach(([k, v]) => {
    if (v == null || v === false) return;
    if (k === 'className') node.className = v;
    else if (k === 'dataset') Object.entries(v).forEach(([dk, dv]) => { node.dataset[dk] = String(dv); });
    else node.setAttribute(k, String(v));
  });
  children.forEach((child) => {
    if (child == null || child === false) return;
    node.append(typeof child === 'string' ? document.createTextNode(child) : child);
  });
  return node;
}

function chapterLink(n) {
  return el('a', { href: `/book/chapter/${pad2(n)}/` }, `Ch. ${pad2(n)}`);
}

function buildCard(id, c, mood, deeds) {
  const guest = GUESTS[id];
  const m = MODELS[id] || guest?.model || {};
  const r = REASONS[id] || guest?.reason || {};
  const w = WEIGHT[id] || guest?.weight || {};
  const ties = ECOLOGY_TIES[id] || [];
  const memory = remembers(id, deeds);
  const isCarrier = CARRIER_IDS.has(id);

  const portraitWrap = el('div', { className: 'cast-card-portrait' });
  portraitWrap.innerHTML = portraitSVG(id, { size: 76, met: true, mood });

  const meta = el('p', { className: 'cast-card-meta' },
    c.first ? el('span', { className: 'cast-badge' }, `First in Ch. ${pad2(c.first)}`) : el('span', { className: 'cast-badge' }, guest ? `Here until ${lastDay(id)}` : 'In the lanes'),
    el('span', { className: 'cast-badge' }, `$${c.material}`),
    isCarrier ? el('span', { className: 'cast-badge cast-badge--carrier' }, 'Playable carrier') : null
  );

  const traits = (m.traits || []).length
    ? el('ul', { className: 'cast-traits', 'aria-label': 'Traits' }, ...m.traits.map((t) => el('li', {}, t)))
    : null;

  const dl = el('dl', { className: 'cast-dl' },
    r.want ? el('div', {}, el('dt', {}, 'Wants'), el('dd', {}, r.want)) : null,
    r.limit ? el('div', {}, el('dt', {}, 'Limit'), el('dd', {}, r.limit)) : null,
    w.carries ? el('div', {}, el('dt', {}, 'Carries'), el('dd', {}, w.carries)) : null,
    m.knack ? el('div', {}, el('dt', {}, 'Knack'), el('dd', {}, m.knack)) : null
  );

  const tiesBlock = ties.length
    ? el('div', { className: 'cast-ties' },
      el('p', { className: 'cast-ties-label' }, 'Ecology ties'),
      el('ul', { className: 'cast-ties-list' }, ...ties.map((tie) => {
        const peer = CHARACTERS[tie.to];
        const li = el('li', {},
          el('a', { href: `#char-${tie.to}` }, peer ? peer.name : tie.to),
          ` — ${tie.note} `
        );
        if (Array.isArray(tie.chapters) && tie.chapters.length) {
          tie.chapters.forEach((ch, idx) => {
            if (idx > 0) li.append(document.createTextNode(', '));
            li.append(chapterLink(ch));
          });
        }
        return li;
      }))
    )
    : null;

  const details = el('details', { className: 'cast-card-details' },
    el('summary', {}, 'Weight, craft & Spw identity'),
    w.hands_on ? el('p', {}, el('strong', {}, 'Hands on: '), w.hands_on) : null,
    w.eased ? el('p', {}, el('strong', {}, 'Eased by: '), w.eased) : null,
    r.reason ? el('p', {}, el('strong', {}, 'Maker’s note: '), r.reason) : null,
    el('p', {}, el('code', {}, identitySpell(id)))
  );

  const copyBtn = el('button', { type: 'button', className: 'cast-action' }, 'Copy Spw seed');
  copyBtn.addEventListener('click', async () => {
    const portable = projectCrossHostSlot({
      sigil: '@',
      word: id,
      mode: c.material,
      body: [`.first[chapter_${c.first || 'lanes'}]`, `?want["${r.want || ''}"]`],
      scene: c.first ? `ch${pad2(c.first)}` : 'the_lanes',
      concept: isCarrier ? 'carrier' : 'cast'
    });
    const payload = `${portable}\nhttps://lore.land/characters/${encodeSpwFragment(portable)}`;
    try {
      await navigator.clipboard.writeText(payload);
      copyBtn.textContent = 'Copied seed';
      setTimeout(() => { copyBtn.textContent = 'Copy Spw seed'; }, 1600);
    } catch {
      copyBtn.textContent = portable;
    }
  });

  const actions = el('div', { className: 'cast-card-actions' },
    c.first ? el('a', { className: 'cast-action', href: `/book/chapter/${pad2(c.first)}/` }, `Meet in Ch. ${pad2(c.first)} →`) : null,
    id === 'boof' ? el('a', { className: 'cast-action', href: '/characters/boof.html' }, 'Full dossier →') : null,
    isCarrier ? el('a', { className: 'cast-action', href: `/pie/?carrier=${encodeURIComponent(id)}` }, 'Carry in /pie/ →') : null,
    copyBtn
  );

  return el('article', {
    className: 'cast-card',
    id: `char-${id}`,
    dataset: { character: id, group: groupFor(id, c) }
  },
    el('div', { className: 'cast-card-head' },
      portraitWrap,
      el('div', {}, el('h2', { className: 'cast-card-title' }, c.name), meta)
    ),
    el('p', { className: 'cast-card-line' }, c.line),
    traits,
    dl,
    memory ? el('p', { className: 'cast-remember' }, memory) : null,
    tiesBlock,
    details,
    actions
  );
}

function init() {
  const grid = document.getElementById('cast-grid');
  const countEl = document.getElementById('cast-count');
  if (!grid) return;

  let activeFilter = 'all';
  let activeMood = 'calm';
  const deeds = readDeeds();

  const render = () => {
    const everyone = [...guestsHere().map((id) => [id, GUESTS[id]]), ...Object.entries(CHARACTERS)];
    const entries = everyone.filter(([id, c]) => matchesFilter(id, c, activeFilter));
    grid.replaceChildren(...entries.map(([id, c]) => buildCard(id, c, activeMood, deeds)));
    if (countEl) {
      countEl.textContent = `Showing ${entries.length} of ${everyone.length} cast members`;
    }
  };

  document.querySelectorAll('[data-cast-filter]').forEach((btn) => {
    btn.addEventListener('click', () => {
      activeFilter = btn.dataset.castFilter || 'all';
      document.querySelectorAll('[data-cast-filter]').forEach((b) => {
        b.setAttribute('aria-pressed', String(b === btn));
      });
      render();
    });
  });

  document.querySelectorAll('[data-cast-mood]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const m = btn.dataset.castMood || 'calm';
      if (!MOODS.includes(m)) return;
      activeMood = m;
      document.querySelectorAll('[data-cast-mood]').forEach((b) => {
        b.setAttribute('aria-pressed', String(b === btn));
      });
      render();
    });
  });

  window.addEventListener('lore:new-year', render, { once: true });
  render();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init, { once: true });
} else {
  init();
}
