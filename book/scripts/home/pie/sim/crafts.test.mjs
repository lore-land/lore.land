// @ts-check
import test from 'node:test';
import assert from 'node:assert/strict';
import { readGameSource } from '../game-sources.mjs';
import { CRAFTS, DRILLS, RUNGS, dareFor, dareStanding, craftOfEvent, perksOf, rungOf, standingOf, STEADY_COBBLES } from './crafts.mjs';
import { CHARACTERS } from '../../../modules/characters.mjs';
import { CHAPTER_SCENE } from '../../pie-world.mjs';

test('every craft is taught by someone the book has, and counts an event the lanes already raise', () => {
  const game = readGameSource();
  CRAFTS.forEach((craft) => {
    assert.ok(CHARACTERS[craft.teacher], `${craft.id}: ${craft.teacher} is not in the registry`);
    assert.ok(game.includes(`'${craft.event}'`), `${craft.id}: the game never raises ${craft.event}`);
    assert.equal(craftOfEvent(craft.event), craft.id);
    assert.equal(craft.perks.length, 2);
  });
});

test('rungs climb in order, and a standing knows how far to the next', () => {
  assert.equal(rungOf(0), 0);
  assert.equal(rungOf(RUNGS[1]), 1);
  assert.equal(rungOf(RUNGS[3] + 50), 3);
  const s = standingOf(RUNGS[1] + 1);
  assert.equal(s.rung, 1);
  assert.ok(s.share > 0 && s.share < 1);
  assert.equal(standingOf(999).next, null);
});

test('practice lends nothing until the second rung, and nothing at all when growth is off', () => {
  const plain = perksOf({});
  assert.deepEqual(perksOf({ aim: RUNGS[1] }), plain);
  assert.ok(perksOf({ aim: RUNGS[2] }).goldWindow > plain.goldWindow);
  assert.ok(perksOf({ aim: RUNGS[3] }).goldWindow > perksOf({ aim: RUNGS[2] }).goldWindow);
  assert.deepEqual(perksOf({ aim: 999, poise: 999 }, { grows: false }), plain);
  assert.ok(perksOf({ poise: 999 }).poiseNeed < 1);
});

test('every drill but none bends the road toward its craft', () => {
  Object.entries(DRILLS).forEach(([id, drill]) => {
    if (id === 'none') return;
    assert.ok(Object.keys(drill.more).length > 0 || drill.garden, id);
  });
});

test('every chapter asks a dare from its own place, always the same one', () => {
  for (let n = 1; n <= 26; n += 1) {
    const scene = CHAPTER_SCENE[/** @type {keyof typeof CHAPTER_SCENE} */ (n)];
    const dare = dareFor(n, scene);
    assert.ok(dare.says.length > 10 && dare.says.length < 90, `${n}: ${dare.says}`);
    assert.deepEqual(dareFor(n, scene), dare);
  }
});

test('a dare is kept by counting, and a steady dare is missed by a single knock', () => {
  const count = { id: 'x', craft: /** @type {const} */ ('aim'), need: 3, counts: 'perfect', says: '' };
  assert.equal(dareStanding(count, { perfect: 2 }).state, 'open');
  assert.equal(dareStanding(count, { perfect: 3 }).state, 'kept');
  const steady = { id: 'y', craft: /** @type {const} */ ('poise'), need: 0, counts: 'knocked', says: '', fails: 'knocked' };
  assert.equal(dareStanding(steady, {}, { cobbles: STEADY_COBBLES - 1 }).state, 'open');
  assert.equal(dareStanding(steady, {}, { cobbles: STEADY_COBBLES }).state, 'kept');
  assert.equal(dareStanding(steady, { knocked: 1 }, { cobbles: 90 }).state, 'missed');
});

test('Footwork softens hurried steps only while practice grows', () => {
  assert.equal(perksOf({ footwork: 29 }).rushFactor, 1);
  assert.equal(perksOf({ footwork: 30 }).rushFactor, 0.85);
  assert.equal(perksOf({ footwork: 90 }).rushFactor, 0.7);
  assert.equal(perksOf({ footwork: 90 }, { grows: false }).rushFactor, 1);
});
