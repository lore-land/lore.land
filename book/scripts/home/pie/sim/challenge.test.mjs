// @ts-check
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { challengeOf, presetOf, PRESETS, DIALS } from './challenge.mjs';
import { gradeOf, phraseAfter, TIMING } from './timing.mjs';
import { SETUP } from '../../pie-frame.mjs';

test('at the book’s own settings every number is what the lanes used before', () => {
  const c = challengeOf({}, { heart: 0.5 });
  assert.deepEqual(c.road, { mult: 1, add: 0, most: 3 });
  assert.equal(c.clowns, 1);
  assert.equal(c.knock, 1);
  assert.equal(c.pace, 1);
  assert.equal(c.motive, 'carry');
  assert.equal(presetOf({}), 'written');
  assert.ok(c.edge.holds && c.edge.cool === 9);
  // The old inline numbers: road gentle 0.7, busy 1.25 + 0.08; clowns few 0.45, many 1.9.
  assert.deepEqual(challengeOf({ road: 'busy' }).road, { mult: 1.25, add: 0.08, most: 3 });
  assert.equal(challengeOf({ road: 'gentle' }).road.most, 2);
  assert.equal(challengeOf({ clowns: 'few' }).clowns, 0.45);
  assert.equal(challengeOf({ road: 'gentle' }, { drillBusy: 0.8 }).road.mult, 0.7 * 0.8);
});

test('the presets run from easy to hard, and each is found again from its own dials', () => {
  const ease = (id) => { const c = challengeOf(PRESETS[id].view); return c.road.mult * c.clowns * c.knock * c.pace / c.settle / (c.edge.holds ? c.edge.time : 0.01); };
  const order = ['walk', 'written', 'day', 'rush'].map(ease);
  order.slice(1).forEach((v, i) => assert.ok(v > order[i], `${i} → ${i + 1}`));
  Object.keys(PRESETS).forEach((id) => assert.equal(presetOf(PRESETS[id].view), id));
  assert.equal(presetOf({ ...PRESETS.walk.view, knocks: 1 }), null);
  assert.equal(challengeOf(PRESETS.walk.view).motive, 'song');
  assert.equal(challengeOf(PRESETS.rush.view).edge.holds, false);
});

test('every dial and every preset value is a choice Setup offers', () => {
  Object.entries(DIALS).forEach(([key, def]) => {
    const row = SETUP.find(([k]) => k === key);
    assert.ok(row, `${key} is a Setup row`);
    assert.equal(row[3], def, `${key}'s default`);
    Object.values(PRESETS).forEach((p) => assert.ok(row[2].some(([v]) => v === p.view[key]), `${key}=${p.view[key]}`));
  });
});

test('a move is on the beat, on the and, or loose; eight make a phrase, played if five are in time', () => {
  assert.equal(gradeOf({ inPocket: true, step: 4 }), 'on');
  assert.equal(gradeOf({ inPocket: true, step: 14 }), 'and');
  assert.equal(gradeOf({ inPocket: true, freshHit: false, step: 4 }), 'loose');
  assert.equal(gradeOf({ inPocket: true, freshHit: true, step: 4 }), 'on');
  assert.equal(gradeOf({ inPocket: true, step: 5 }), 'loose');
  assert.equal(gradeOf({ inPocket: false, step: 0 }), 'loose');
  assert.equal(gradeOf(null), 'loose');
  let p = { moves: /** @type {import('./timing.mjs').Grade[]} */ ([]), closed: false, played: false, inTime: 0 };
  const seq = /** @type {const} */ (['on', 'on', 'loose', 'and', 'on', 'loose', 'on', 'loose']);
  seq.forEach((g) => { p = phraseAfter(p.moves, g); });
  assert.ok(p.closed && p.played && p.inTime === TIMING.played);
  assert.deepEqual(p.moves, []);
  const short = /** @type {const} */ (['on', 'loose', 'loose', 'and', 'on', 'loose', 'on', 'loose']);
  short.forEach((g) => { p = phraseAfter(p.moves, g); });
  assert.ok(p.closed && !p.played && p.inTime === 4);
});

test('the lanes read the challenge from here, not from numbers of their own', () => {
  const game = readFileSync(new URL('../../pie-game.mjs', import.meta.url), 'utf8');
  assert.ok(!/roadIs === 'gentle' \? 0\.7/.test(game), 'road numbers still inline');
  assert.ok(!/\{ few: 0\.45, many: 1\.9 \}/.test(game), 'clown numbers still inline');
  assert.ok(!/\broadIs\b|setting\('(road|clowns|knocks|edge|settling|motive)'\)/.test(game), 'a challenge dial read around challenge.mjs');
  assert.match(game, /challengeOf\(/);
});
