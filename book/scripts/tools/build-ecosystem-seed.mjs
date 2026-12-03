#!/usr/bin/env node
// @ts-check
/**
 * build-ecosystem-seed.mjs — generate the public versioned Game Ecosystem Seed manifest.
 *
 * Unifies lore.land's canon into `book/content/world/ecosystem-seed.json`
 * (`schema: "lore.land/ecosystem-seed/1"`) so Exactly One Pie, tabletop players,
 * sibling Spw hosts, and future games can build directly on the same world data.
 *
 *   npm run spw:ecosystem-seed
 */

import { readFile, readdir, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  CHARACTERS, MODELS, REASONS, WEIGHT, ECOLOGY_TIES, identitySpell
} from '../modules/characters.mjs';
import { KINDS, KIND_ORDER } from '../modules/kinds.mjs';
import { CARRIERS, SCENES, CHAPTER_SCENE } from '../home/pie-world.mjs';
import { listChapterRules } from '../home/pie/story/chapter-rules.mjs';
import { RECIPES, listRecipes } from '../home/pie/sim/recipes.mjs';
import { SEGUES } from '../modules/pie-segues.mjs';
import { encodeSpwFragment, projectCrossHostSlot } from '../modules/spw-portable.mjs';
import { CANON_REFUSALS, canonicalText } from '../../schema/book-types.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../../..');
const pad2 = (/** @type {number} */ n) => String(n).padStart(2, '0');

/** @param {string} rel */
const readJSON = async (rel) => JSON.parse(await readFile(resolve(ROOT, rel), 'utf8'));

const [serial, almanac, tropes] = await Promise.all([
  readJSON('book/content/serial.json'),
  readJSON('book/content/world/almanac.json'),
  readJSON('book/content/world/tropes.json')
]);

const chapterFiles = (await readdir(resolve(ROOT, 'book/content/chapters')))
  .filter((f) => /^\d{2}\.json$/.test(f))
  .sort();

const chaptersRaw = await Promise.all(
  chapterFiles.map((f) => readJSON(`book/content/chapters/${f}`))
);

const rulesByChapter = new Map(listChapterRules().map((r) => [r.chapter, r]));
const carrierById = new Map(CARRIERS.map((c) => [c.id, c]));

const chapters = chaptersRaw.map((ch) => {
  const n = Number(ch.chapterNumber);
  const nn = pad2(n);
  const sections = Array.isArray(ch.sections) ? ch.sections : [];
  const rooms = sections
    .filter((/** @type {any} */ s) => s?.room?.spw)
    .map((/** @type {any} */ s, /** @type {number} */ idx) => ({
      index: idx + 1,
      title: s.title || null,
      type: s.type,
      spw: s.room.spw,
      air: s.room.air || '',
      status: s.status || 'set'
    }));

  const proseWords = sections
    .flatMap((/** @type {any} */ s) => (Array.isArray(s.content) ? s.content : []))
    .filter((/** @type {any} */ item) => item?.type === 'paragraph')
    .map((/** @type {any} */ item) => canonicalText(item))
    .join(' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;

  const segue = SEGUES.find((s) => s.chapter === n) || null;
  const rule = rulesByChapter.get(n) || null;
  const homeWonders = (almanac.wonders || []).filter((/** @type {any} */ w) => w.home === n).map((/** @type {any} */ w) => w.id);
  const seedSpw = projectCrossHostSlot({
    sigil: '^',
    word: `chapter_${nn}`,
    mode: ch.mood || 'boon',
    body: [
      ...(ch.table?.bracework?.spw ? [ch.table.bracework.spw] : []),
      ...homeWonders.slice(0, 3).map((/** @type {string} */ id) => `*${id}`)
    ],
    scene: `ch${nn}`,
    concept: 'chamber_seed'
  });

  return {
    number: n,
    book: n <= 13 ? 1 : 2,
    title: ch.title,
    inWhich: ch.inWhich || '',
    epigraph: ch.epigraph || '',
    mood: ch.mood || '',
    period: ch.period || '',
    wordCount: proseWords,
    href: `/book/chapter/${nn}/`,
    pieScene: CHAPTER_SCENE[/** @type {keyof typeof CHAPTER_SCENE} */ (n)] || 'lanes',
    pieDoor: segue ? `/pie/?scene=${segue.scene}&chapter=${n}` : `/pie/?chapter=${n}`,
    chapterRule: rule ? { id: rule.id, name: rule.name, spw: rule.spw, says: rule.says } : null,
    homeWonders,
    rooms,
    table: ch.table || null,
    portable: {
      spw: seedSpw,
      fragment: encodeSpwFragment(seedSpw)
    }
  };
});

const cast = Object.entries(CHARACTERS).map(([id, c]) => {
  const m = MODELS[/** @type {keyof typeof MODELS} */ (id)] || {};
  const r = REASONS[/** @type {keyof typeof REASONS} */ (id)] || {};
  const w = WEIGHT[/** @type {keyof typeof WEIGHT} */ (id)] || {};
  const ties = ECOLOGY_TIES[/** @type {keyof typeof ECOLOGY_TIES} */ (id)] || [];
  const carrier = carrierById.get(id) || null;
  const portableSpw = projectCrossHostSlot({
    sigil: '@',
    word: id,
    mode: c.material,
    body: [`.first[chapter_${c.first || 'lanes'}]`],
    scene: c.first ? `ch${pad2(c.first)}` : 'the_lanes',
    concept: carrier ? 'carrier' : 'cast'
  });
  return {
    id,
    name: c.name,
    firstChapter: c.first,
    href: c.href,
    material: c.material,
    line: c.line,
    traits: 'traits' in m ? m.traits : [],
    temperament: 'temperament' in m ? m.temperament : '',
    want: 'want' in r ? r.want : '',
    limit: 'limit' in r ? r.limit : '',
    weight: w,
    ties,
    playableCarrier: carrier
      ? {
          step: carrier.step,
          wobble: carrier.wobble,
          hurried: carrier.hurried,
          settle: carrier.settle,
          knack: carrier.knack || null,
          playHref: `/pie/?carrier=${encodeURIComponent(id)}`
        }
      : null,
    spell: identitySpell(id),
    portable: {
      spw: portableSpw,
      fragment: encodeSpwFragment(portableSpw)
    }
  };
});

const seed = {
  schema: 'lore.land/ecosystem-seed/1',
  note: 'Generated by book/scripts/tools/build-ecosystem-seed.mjs — do not edit by hand.',
  site: 'https://lore.land/',
  contract: '/.spw/surfaces/ecosystem-seed.spw',
  summary: {
    books: (serial.books || []).length,
    chapters: chapters.length,
    totalWords: chapters.reduce((sum, c) => sum + c.wordCount, 0),
    cast: cast.length,
    playableCarriers: CARRIERS.length,
    wonders: (almanac.wonders || []).length,
    chapterRules: listChapterRules().length,
    recipes: listRecipes().length,
    tropes: (tropes.tropes || []).length
  },
  books: serial.books || [],
  kinds: KIND_ORDER.map((id) => {
    const k = KINDS[/** @type {keyof typeof KINDS} */ (id)];
    return {
      id,
      sigil: k.sigil,
      shelf: k.shelf,
      lanes: k.lanes
    };
  }),
  scenes: SCENES.map((s) => ({
    id: s.id,
    card: s.card,
    tint: s.tint,
    rain: s.rain,
    kinds: s.kinds,
    presence: 'presence' in s ? s.presence : null
  })),
  recipes: listRecipes().map((id) => {
    const r = RECIPES[id];
    return {
      id: r.id,
      name: r.name,
      short: r.short,
      formula: r.formula,
      summary: r.summary,
      firstChapter: r.chapter || null,
      chapterEffect: r.chapterEffect || null
    };
  }),
  chapterRules: listChapterRules(),
  cast,
  wonders: (almanac.wonders || []).map((/** @type {any} */ w) => ({
    id: w.id,
    name: w.name,
    kind: w.kind,
    region: w.region,
    home: w.home,
    echoes: w.echoes || [],
    note: w.note,
    hint: w.hint,
    motion: w.motion || null,
    provenance: w.provenance || null,
    residue: w.residue || null,
    craft: w.craft || null,
    href: `/almanac/#wonder-${w.id}`
  })),
  tropes: (tropes.tropes || []).map((/** @type {any} */ t) => ({
    id: t.id,
    name: t.name,
    sigil: t.sigil,
    statement: t.statement,
    chambers: t.faces?.story?.chambers || [],
    lanesKinds: t.faces?.lanes?.kinds || []
  })),
  chapters
};

const jsonText = `${JSON.stringify(seed, null, 2)}\n`;
for (const refusal of CANON_REFUSALS) {
  const hit = jsonText.match(refusal.pattern);
  if (hit) {
    throw new Error(`ecosystem-seed.json tripped canon refusal "${hit[0]}": ${refusal.why}`);
  }
}

await writeFile(resolve(ROOT, 'book/content/world/ecosystem-seed.json'), jsonText);
console.log(
  `[spw:ecosystem-seed] ${seed.summary.chapters} chapters · ${seed.summary.cast} cast · ${seed.summary.wonders} wonders · ${seed.summary.chapterRules} chapter rules → book/content/world/ecosystem-seed.json`
);
