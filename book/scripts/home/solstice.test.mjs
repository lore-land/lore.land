// @ts-check
import test from 'node:test';
import assert from 'node:assert/strict';
import { ORIGINAL, readCopies, telling, turnPhrase } from './fire-bill.mjs';
import { watchAt, TURN_MS, SAMPLE, CHALLENGE, clause, pipeReading, readWatch } from './night-watch.mjs';
import { BOONS, boonFor } from './hearth.mjs';
import { nestReading } from './nursery.mjs';
import { balanceCue } from './pie/audio/balance.mjs';
import { catchPlan } from './pie/sim/heart.mjs';

test('a bill changes one phrase per copy and a reader can recover all 27 readings', () => {
  const bills = new Set();
  for (let i = 0; i < 27; i++) {
    let code = ORIGINAL;
    const copies = [code];
    [...i.toString(3).padStart(3, '0')].forEach((digit, slot) => {
      for (let n = 0; n < Number(digit); n++) copies.push(code = turnPhrase(code, slot));
    });
    assert.deepEqual(readCopies(copies.join('-')), copies);
    const { bill, lines } = telling(code);
    assert.ok(lines.hearsay.includes(bill));
    bills.add(bill);
  }
  assert.equal(bills.size, 27);
  for (const bad of ['000-000', '000-220', '000-<>', '100', '000-003', '000' + '-001-000'.repeat(33)]) {
    assert.deepEqual(readCopies(bad), [ORIGINAL]);
  }
});

test('a watch catches up once from its orders, even across a closed tab', () => {
  const watch = readWatch(SAMPLE + '.1800000000000');
  assert.ok(watch);
  assert.equal(readWatch('glommbgo.1.extra'), null);
  assert.equal(readWatch('glommBgo.1800000000000'), null);
  const dawn = watchAt(watch, watch.start + 8 * TURN_MS);
  assert.ok(dawn.sustained);
  assert.deepEqual(watchAt(watch, watch.start + 900000), dawn);
  assert.deepEqual(watchAt(watch, watch.start + 3 * TURN_MS - 1).receipts, dawn.receipts.slice(0, 2));
  assert.equal(watchAt(watch, watch.start - 1).receipts.length, 0);
  assert.equal(dawn.next, null);
});

test('closing the leak before connecting the return costs a breath, even with a full tank', () => {
  const run = (/** @type {string} */ plan) => watchAt({ plan, start: 0 }, 8 * TURN_MS);
  assert.equal(run('rnoobgbo').state.below, 4);
  assert.equal(run('norbobgo').state.below, 3);
  assert.equal(run('llggnggg').receipts[3].after.blocked, true);
  assert.equal(run('llggnggg').receipts[4].after.blocked, false);
  assert.equal(run('mmgggggg').receipts[1].after.drops, 6);
  assert.equal(run('mgmggggg').receipts[2].after.drops, 0);
  assert.equal(run('zggggggg').receipts[1].after.drops, 3);
  assert.equal(run('bbgggggg').receipts[1].after.drops, 4);
  assert.equal(run('gggggggg').state.drops, 0);
});

test('a mantel, a sitting and a shift are forces you can replay', () => {
  const genre = (raw) => [...String(raw).matchAll(/(boon|bane|bone):(\d+)/g)].map(hit => hit[1] + ':' + hit[2]);
  assert.equal(boonFor('nope'), null);
  assert.equal(boonFor('letter')?.plan, undefined);
  for (const boon of Object.values(BOONS)) {
    assert.ok(genre(boon.genre).length);
    if (boon.plan) assert.ok(watchAt({ plan: boon.plan, start: 0 }, 8 * TURN_MS).sustained);
  }
  // The crumb is a gift. The first two moves are still Gremalda connecting.
  assert.equal(BOONS.crumb.force, 'boon');
  assert.deepEqual(clause(BOONS.crumb.plan).slice(0, 2).map(word => word.verb), ['connect', 'connect']);
  assert.equal(clause(BOONS.wrench.plan)[0].force, 'bone');
  const chalk = nestReading(0, 0);
  const gift = nestReading(0, 1);
  const swapped = nestReading(2, 0);
  assert.equal(chalk.genre, 'bone');
  assert.notEqual(gift.genre, swapped.genre);
  assert.equal(gift.href.includes('genre=boon:2,bone:1'), true);
  assert.equal(swapped.href.includes('genre=bone:2,boon:1'), true);
  const cares = new Set();
  for (let shell = 0; shell < 3; shell++) for (let keeper = 0; keeper < 3; keeper++) cares.add(nestReading(shell, keeper).care);
  assert.equal(cares.size, 9);
  assert.equal(nestReading(3, 0), null);
  const before = clause(CHALLENGE).map(word => word.verb).join(' ');
  const after = clause('rnobogbg').map(word => word.verb).join(' ');
  assert.notEqual(before, after);
  assert.equal(before.split(' ').filter((word, i) => word !== after.split(' ')[i]).length, 1);
});

test('only a reachable catch has a side and the last chance is distinct in mono', () => {
  const cue = (/** @type {number} */ lane, /** @type {number} */ tiltDir, teeter = false) =>
    balanceCue(.9, catchPlan({ lane, tiltDir, wobble: .9, teeter }, 5).dir, teeter);
  assert.equal(cue(0, -1).pan, 0);
  assert.equal(cue(4, 1).beats, 0);
  assert.equal(cue(2, 1).notes.length, 0);
  assert.equal(balanceCue(0, 1, false).gain, 0);
  for (const dir of [-1, 1]) {
    const { pan, notes } = cue(2, dir, true);
    assert.equal(Math.sign(pan), dir);
    assert.equal(Math.sign(notes[1] - notes[0]), dir);
  }
  assert.deepEqual(cue(2, 1, true).notes, [7, 9]);
  assert.deepEqual(cue(2, -1, true).notes, [7, 6]);
});

test('tracing the pipes respects the clock, a blockage and the return path', () => {
  const trace = (plan, index, elapsed = 8) => pipeReading(watchAt({ plan, start: 0 }, elapsed * TURN_MS), index);
  assert.match(trace(CHALLENGE, 1, 1).path, /still ahead/);
  assert.match(trace(CHALLENGE, 1).path, /saucer only/);
  assert.match(trace('rnobogbg', 1).path, /return pipe/);
  assert.match(trace('llobogbg', 1).path, /Blocked/);
});
