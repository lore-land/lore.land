// @ts-check
import test from 'node:test';
import assert from 'node:assert/strict';
import { KEYS, beginAgain, putBack, readSave, sayRead, takeSave, writeSave, asideNow } from './save-line.mjs';

const memory = (/** @type {Record<string, unknown>} */ seed = {}) => {
  const m = new Map(Object.entries(seed).map(([k, v]) => [k, JSON.stringify(v)]));
  return { getItem: (/** @type {string} */ k) => m.get(k) ?? null, setItem: (/** @type {string} */ k, /** @type {string} */ v) => m.set(k, v), removeItem: (/** @type {string} */ k) => m.delete(k), m };
};
const GAME = {
  [KEYS.record]: { best: 120, runs: 9, waps: 44, bestWaps: 7, perfects: 12, crafts: { poise: 31, garden: 9 }, dares: { 6: 'plaza_kind', 14: 'field_hops' }, met: ['stone', 'gate-pigeons'], cards: ['carrier-porter'], view: { music: 'full' }, causes: { ditch: 3 } },
  [KEYS.almanac]: { 'torch-ants': { first: '2026-11-02', places: [1, 2, 8] }, 'echo-wrens': { first: '2026-11-03', places: [2] } },
  [KEYS.recipes]: { savoury: { chapter: 10, at: '2026-12-01' }, set_jam: { chapter: 4, at: '2026-12-02' } }
};

test('a game goes out as one line and comes back as the same game', () => {
  const ls = memory(GAME);
  const line = writeSave(ls, { release: '2026_12_03.E', at: '2026-12-04', board: '^board{ =music[full] =feel[jazz] }' });
  const read = readSave(line);
  assert.ok(read.ok, line);
  assert.deepEqual(read.unknown, []);
  assert.equal(read.record.best, 120);
  assert.equal(read.record.bestWaps, 7);
  assert.deepEqual(read.record.crafts, { poise: 31, garden: 9 });
  assert.deepEqual(read.record.dares, { 6: 'plaza_kind', 14: 'field_hops' });
  assert.deepEqual(read.record.met, ['stone', 'gate-pigeons']);
  assert.deepEqual(read.almanac?.['torch-ants']?.places, [1, 2, 8]);
  assert.equal(read.recipes?.set_jam?.chapter, 4);
  assert.equal(read.board, '^board{ =music[full] =feel[jazz] }');
  assert.equal(read.at, '2026-12-04');
  assert.match(sayRead(read), /9 carries, best 120 cobbles, 2 wonders kept/);
});

test('the line reads whole with the workbench’s own parser', async () => {
  const seed = await import('../vendor/spw-seed.mjs');
  const line = writeSave(memory(GAME), { release: '2026_12_03.E', at: '2026-12-04', board: '^board{ @hold[desk] =music[full] %pace[1.2] }' });
  const got = seed.parse(line, { lexProfile: 'prose' });
  assert.ok(got.completeness.complete && !got.completeness.proseFallback, JSON.stringify(got.completeness));
});

test('nothing in a line is trusted: counts are held, ids shaped, chapters kept to the book, the rest said', () => {
  const read = readSave('^save{ *carries{ %best[-5] %runs[1e12] %secret[3] } *dares{ ~kept[c40_plaza_kind c6_lanes_aim] } *almanac{ ~kept[torch__ants_1_99 BAD] } *wings{ } }', { total: 26 });
  assert.equal(read.record.best, 0);
  assert.equal(read.record.runs, 1e6);
  assert.deepEqual(read.record.dares, { 6: 'lanes_aim' });
  assert.deepEqual(read.almanac?.['torch-ants']?.places, [1]);
  assert.ok(!('BAD' in (read.almanac || {})));
  assert.ok(read.unknown.some((u) => /secret/.test(u)) && read.unknown.some((u) => /c40/.test(u)) && read.unknown.some((u) => /wings/.test(u)));
  assert.equal(readSave('=tap[go]').ok, false);
});

test('beginning again sets aside first, keeps Setup’s choices, and putting back restores it exactly', () => {
  const ls = memory(GAME);
  const before = ls.getItem(KEYS.record);
  beginAgain(ls, 'practice');
  const after = JSON.parse(/** @type {string} */ (ls.getItem(KEYS.record)));
  assert.ok(!after.crafts && !after.dares && after.best === 120 && after.view.music === 'full');
  assert.match(asideNow(ls).why, /practice/);
  putBack(ls);
  assert.equal(ls.getItem(KEYS.record), before);
  beginAgain(ls, 'game');
  const cleared = JSON.parse(/** @type {string} */ (ls.getItem(KEYS.record)));
  assert.ok(!cleared.best && cleared.runs === 0 && cleared.view.music === 'full');
  assert.equal(ls.getItem(KEYS.almanac), null);
  putBack(ls);
  assert.equal(ls.getItem(KEYS.record), before);
  assert.ok(ls.getItem(KEYS.almanac));
});

test('taking a saved game sets this one aside, and only replaces what the line names', () => {
  const ls = memory(GAME);
  const line = '^save{ *crafts{ %aim[90] } }';
  takeSave(ls, readSave(line));
  const now = JSON.parse(/** @type {string} */ (ls.getItem(KEYS.record)));
  assert.deepEqual(now.crafts, { aim: 90 });
  assert.equal(now.best, 120, 'what the line did not name stays');
  assert.ok(ls.getItem(KEYS.almanac));
  putBack(ls);
  assert.deepEqual(JSON.parse(/** @type {string} */ (ls.getItem(KEYS.record))).crafts, { poise: 31, garden: 9 });
});

test('parcels and folios go across in the line, and can be begun again on their own', async () => {
  const { readShelf } = await import('../home/pie/story/parcels.mjs');
  const { readFolios } = await import('./folio-reasons.mjs');
  const made = memory({ [KEYS.record]: { best: 9, runs: 2, parcels: { kept: { jars: 2, evenings: 1 }, tied: ['jars'] }, folios: { 'folio-2026-10-17-03': 'clear', 'folio-2026-09-26-24': 'cloudy' }, folioLast: 'folio-2026-10-17-03' } });
  const line = writeSave(made);
  assert.match(line, /\*parcels\{ ~kept\[jars_2 evenings_1\] ~tied\[jars\] \}/);
  const read = readSave(line);
  assert.deepEqual(read.unknown, []);
  assert.match(sayRead(read), /2 parcels opened, 1 label tied, 2 folios pressed/);
  const other = memory();
  takeSave(other, read);
  const record = JSON.parse(other.getItem(KEYS.record) || '{}');
  assert.deepEqual(readShelf(record.parcels), { kept: { jars: 2, evenings: 1 }, tied: ['jars'] });
  assert.deepEqual(readFolios(record.folios), { 'folio-2026-10-17-03': 'clear', 'folio-2026-09-26-24': 'cloudy' });
  beginAgain(other, 'parcels');
  const left = JSON.parse(other.getItem(KEYS.record) || '{}');
  assert.deepEqual([left.best, left.parcels, left.folios, left.folioLast], [9, undefined, undefined, undefined]);
  putBack(other);
  assert.equal(readShelf(JSON.parse(other.getItem(KEYS.record) || '{}').parcels).tied.length, 1);
});

test('things caught in a way and clothes lent go across in the line, and can be begun again on their own', async () => {
  const { gridOf } = await import('../home/pie/sim/ways.mjs');
  const { readWardrobe } = await import('../home/pie/sim/clothes.mjs');
  const ways = { 'berry:toss': 4, 'flour:time': 1, 'furrow:held': 2 };
  const clothes = { ruff: { worn: 3, home: 1, marks: ['flour', 'bane'] }, strap: { worn: 1, home: 0, marks: [] } };
  const made = memory({ [KEYS.record]: { best: 9, runs: 2, ways, clothes } });
  const line = writeSave(made, { at: '2026-12-26' });
  assert.match(line, /\*ways\{ ~kept\[berry_toss_4 flour_time_1 furrow_held_2\] \}/);
  assert.match(line, /\*clothes\{ ~kept\[ruff_3_1_flour_bane strap_1_0\] \}/);
  const read = readSave(line);
  assert.deepEqual(read.unknown, []);
  assert.match(sayRead(read), /3 things caught in a way, 2 garments lent/);
  const other = memory({ [KEYS.record]: { runs: 1 } });
  takeSave(other, read);
  const record = JSON.parse(other.getItem(KEYS.record) || '{}');
  assert.equal(gridOf(record.ways).made, 3);
  assert.deepEqual(readWardrobe(record.clothes), clothes);
  beginAgain(other, 'ways');
  const left = JSON.parse(other.getItem(KEYS.record) || '{}');
  assert.deepEqual([left.best, left.ways, left.clothes], [9, undefined, undefined]);
  // A line somebody has written in by hand is read for what it can be, and says what it cannot.
  const odd = readSave('^save{ *ways{ ~kept[berry_toss_2 nonsense] } *clothes{ ~kept[ruff_1_0_flour cape] } }');
  assert.deepEqual(odd.record.ways, { 'berry:toss': 2 });
  assert.equal(odd.unknown.length, 2);
});
