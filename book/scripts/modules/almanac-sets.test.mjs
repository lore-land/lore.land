// @ts-check
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { allSets, setAfterKeep, setOf, setStanding } from './almanac-sets.mjs';

const wonders = JSON.parse(readFileSync(new URL('../../content/world/almanac.json', import.meta.url), 'utf8')).wonders;

test('a chapter’s set is every wonder at home there or echoing there', () => {
  const two = setOf(2, wonders).map((w) => w.id);
  assert.ok(two.includes('echo-wrens') && two.includes('torch-ants'));
  assert.equal(allSets(26, wonders).length, 26);
  assert.ok(allSets(26, wonders).every((s) => s.need >= 1), 'every chapter has something to find');
});

test('a set counts what was kept there, not anywhere', () => {
  const elsewhere = { 'torch-ants': { places: [1] } };
  assert.ok(!setStanding(2, wonders, elsewhere).kept.includes('torch-ants'));
  assert.ok(setStanding(1, wonders, elsewhere).kept.includes('torch-ants'));
});

test('the last one kept there completes it, once', () => {
  const ids = setOf(3, wonders).map((w) => w.id);
  /** @type {Record<string, { places: number[] }>} */
  const kept = Object.fromEntries(ids.map((id) => [id, { places: [3] }]));
  const last = ids[ids.length - 1];
  assert.equal(setAfterKeep(last, 3, wonders, kept, true).completed, true);
  assert.equal(setAfterKeep(last, 3, wonders, kept, false).completed, false, 'kept there before: not new, not a completion');
  delete kept[ids[0]];
  if (ids.length > 1) assert.equal(setAfterKeep(last, 3, wonders, kept, true).completed, false);
});
