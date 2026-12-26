import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { FOOTING, LEVEL, footingOf, kindness } from './footing.mjs';
import { challengeOf } from './challenge.mjs';
import { GROUNDS, PLACE_GROUND, groundFor, groundSrc } from '../../../modules/grounds.mjs';
import { SCENES } from '../../pie-world.mjs';

const EASIER = { settle: 1, ready: 1, jostle: -1, knock: -1 };
const changed = (f) => Object.keys(LEVEL).filter((k) => f[k] !== 1);

test('every ground has a tile, a footing and words that say what the footing does', () => {
  assert.deepEqual(Object.keys(FOOTING), Object.keys(GROUNDS));
  const SAID = {
    settle: [/settles quicker/, /settles slower/], ready: [/ready sooner/, /take longer/],
    jostle: [/tip it more|tip the pie more/, /tip the pie less/], knock: [/land harder/, /land softer/]
  };
  Object.entries(GROUNDS).forEach(([id, g]) => {
    assert.ok(existsSync(new URL(`../../../../..${groundSrc(id)}`, import.meta.url)), `${id}: no tile`);
    changed(FOOTING[id]).forEach((k) => assert.match(g.foot, SAID[k][FOOTING[id][k] > 1 ? 0 : 1], `${id}: ${k} is not said`));
  });
});

test('a ground gives one thing and takes one thing, and none is the easy one', () => {
  const pairs = new Set();
  Object.entries(FOOTING).forEach(([id, f]) => {
    const moved = changed(f);
    assert.equal(moved.length, 2, `${id} changes ${moved}`);
    const gives = moved.filter((k) => (f[k] - 1) * EASIER[k] > 0);
    assert.equal(gives.length, 1, `${id} gives ${gives}`);
    pairs.add(`${gives[0]}/${moved.find((k) => k !== gives[0])}`);
    assert.ok(Math.abs(kindness(f) - 1) <= 0.05, `${id} comes to ${kindness(f).toFixed(3)}`);
  });
  assert.equal(pairs.size, Object.keys(FOOTING).length, 'two grounds make the same trade');
});

test('looks only leaves every number alone; felt reaches the challenge', () => {
  const now = challengeOf({}, {});
  assert.deepEqual(challengeOf({}, { footing: footingOf(false, 'loam') }), now);
  const loam = challengeOf({}, { footing: footingOf(true, 'loam') });
  assert.ok(loam.knock < now.knock && loam.settle < now.settle);
  assert.equal(loam.jostle, now.jostle);
  assert.equal(loam.ready, 1);
  assert.equal(footingOf(true, 'nowhere'), LEVEL);
});

test('every place in the lanes is laid with something, and a chosen ground outranks the place', () => {
  SCENES.forEach((s) => assert.ok(GROUNDS[PLACE_GROUND[s.id]], `${s.id} is laid with nothing`));
  assert.equal(groundFor('place', 'canal'), 'scale');
  assert.equal(groundFor('drawn', 'canal'), 'scale');
  assert.equal(groundFor('resin', 'canal'), 'resin');
});
