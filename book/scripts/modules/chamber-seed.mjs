/**
 * chamber-seed.mjs — Progressive enhancement for `#table` ("At the table: Play in this chapter").
 *
 * Turns each chapter's prerendered tabletop/RPG block into an interactive Story-Seed drawer:
 *   - Roll d6 encounter (highlights the rolled item with aria-live readout)
 *   - Roll living phrase (rolls across the chapter's living slots)
 *   - Cross-link character mentions straight to /characters/#char-<id>
 *   - Direct door into /pie/?chapter=NN&from=...
 *   - Copy portable #spw64= chamber seed for sibling games & tabletop notes
 */

import { encodeSpwFragment, projectCrossHostSlot } from './spw-portable.mjs?v=2026_11_16.B';

const pad2 = (n) => String(n).padStart(2, '0');

const CHARACTER_PATTERNS = Object.freeze([
  ['boof', /\bBoof\b/i],
  ['ants', /\btorch-ants?\b/i],
  ['genie', /\bGenie\b/i],
  ['bane', /\bBaneWAP\b/i],
  ['boon', /\bBoonWAP\b/i],
  ['bonewap', /\bBoneWAP\b/i],
  ['porter', /\bporter\b/i],
  ['clerk', /\bclerk\b/i],
  ['figure', /\bunnamed figure\b|\bfigure in plain lines\b/i],
  ['clown', /\bclown\b/i],
  ['mime', /\bmime\b/i],
  ['washer', /\bwasher-up\b/i],
  ['crier', /\bcrier\b/i],
  ['glazier', /\bglazier\b/i],
  ['lockkeeper', /\blockkeeper\b/i],
  ['clem', /\bClem Furrow\b/i],
  ['baker', /\bhead baker\b|\bbaker\b/i]
]);

/** Build a portable single-line Spw seed for a chapter's tabletop & game state. */
export function buildChamberSeedSpw(chapterData) {
  const n = Number(chapterData?.chapterNumber) || 1;
  const nn = pad2(n);
  const finds = (chapterData?.table?.finds || []).map((f) => `*${f.wonder}`);
  const brace = chapterData?.table?.bracework?.spw ? [chapterData.table.bracework.spw] : [];
  return projectCrossHostSlot({
    sigil: '^',
    word: `chapter_${nn}`,
    mode: chapterData?.mood || 'boon',
    body: [...brace, ...finds],
    scene: `ch${nn}`,
    concept: 'chamber_seed'
  });
}

/** Match a table person's name to a registered character id in /characters/, or null. */
export function matchCastId(name) {
  const raw = String(name || '');
  for (const [id, pattern] of CHARACTER_PATTERNS) {
    if (pattern.test(raw)) return id;
  }
  return null;
}

export function initChamberSeed({ chapterData, announce } = {}) {
  if (typeof document === 'undefined' || !chapterData?.table) return () => {};
  const details = document.getElementById('table');
  const body = details?.querySelector('.chapter-table-body');
  if (!details || !body || details.dataset.seedReady === 'true') return () => {};
  details.dataset.seedReady = 'true';

  const n = Number(chapterData.chapterNumber) || 1;
  const nn = pad2(n);
  const cleanups = [];

  // Cross-link table people to the Cast & Ecology hub (/characters/#char-<id>)
  body.querySelectorAll('.chapter-table-people strong').forEach((strong) => {
    const id = matchCastId(strong.textContent);
    if (!id || strong.querySelector('a')) return;
    const link = document.createElement('a');
    link.href = id === 'boof' ? '/characters/boof.html' : `/characters/#char-${id}`;
    link.className = 'chapter-table-cast-link';
    link.textContent = strong.textContent || '';
    strong.replaceChildren(link);
  });

  // Interactive Story-Seed toolbar
  const toolbar = document.createElement('div');
  toolbar.className = 'chapter-table-tools';
  toolbar.setAttribute('role', 'group');
  toolbar.setAttribute('aria-label', 'Chamber play tools');

  const readout = document.createElement('p');
  readout.className = 'chapter-table-roll-out';
  readout.setAttribute('aria-live', 'polite');

  const diceItems = [...body.querySelectorAll('.chapter-table-dice > li')];
  if (diceItems.length) {
    const rollBtn = document.createElement('button');
    rollBtn.type = 'button';
    rollBtn.className = 'chapter-table-btn';
    rollBtn.textContent = `Roll d${diceItems.length} encounter`;
    const onRoll = () => {
      const idx = Math.floor(Math.random() * diceItems.length);
      diceItems.forEach((li, i) => li.classList.toggle('is-rolled', i === idx));
      const text = diceItems[idx]?.textContent?.trim() || '';
      readout.textContent = `d${diceItems.length} → ${idx + 1}: ${text}`;
      announce?.(`Rolled ${idx + 1}: ${text}`);
    };
    rollBtn.addEventListener('click', onRoll);
    cleanups.push(() => rollBtn.removeEventListener('click', onRoll));
    toolbar.append(rollBtn);
  }

  const slotLists = [...body.querySelectorAll('.chapter-table-slot > ol')];
  if (slotLists.length) {
    const phraseBtn = document.createElement('button');
    phraseBtn.type = 'button';
    phraseBtn.className = 'chapter-table-btn';
    phraseBtn.textContent = 'Roll living phrase';
    const onPhrase = () => {
      const picked = slotLists.map((ol) => {
        const items = [...ol.querySelectorAll('li')];
        const idx = Math.floor(Math.random() * items.length);
        items.forEach((li, i) => li.classList.toggle('is-rolled', i === idx));
        return items[idx]?.textContent?.trim() || '';
      }).filter(Boolean);
      const summary = `Living prompt: ${picked.join(' · ')}`;
      readout.textContent = summary;
      announce?.(summary);
    };
    phraseBtn.addEventListener('click', onPhrase);
    cleanups.push(() => phraseBtn.removeEventListener('click', onPhrase));
    toolbar.append(phraseBtn);
  }

  const pieLink = document.createElement('a');
  pieLink.className = 'chapter-table-btn chapter-table-btn--accent';
  pieLink.href = `/pie/?chapter=${n}&from=${encodeURIComponent(`/book/chapter/${nn}/`)}`;
  pieLink.textContent = `Carry the pie in Ch. ${nn} →`;
  toolbar.append(pieLink);

  const seedBtn = document.createElement('button');
  seedBtn.type = 'button';
  seedBtn.className = 'chapter-table-btn';
  seedBtn.textContent = 'Copy Spw seed';
  const onCopy = async () => {
    const spw = buildChamberSeedSpw(chapterData);
    const url = `https://lore.land/book/chapter/${nn}/${encodeSpwFragment(spw)}`;
    try {
      await navigator.clipboard.writeText(`${spw}\n${url}`);
      seedBtn.textContent = 'Seed copied';
      readout.textContent = `Copied portable chamber seed: ${spw}`;
      setTimeout(() => { seedBtn.textContent = 'Copy Spw seed'; }, 1600);
    } catch {
      readout.textContent = spw;
    }
  };
  seedBtn.addEventListener('click', onCopy);
  cleanups.push(() => seedBtn.removeEventListener('click', onCopy));
  toolbar.append(seedBtn);

  body.prepend(readout);
  body.prepend(toolbar);

  return () => {
    cleanups.forEach((fn) => fn());
    toolbar.remove();
    readout.remove();
    delete details.dataset.seedReady;
  };
}
