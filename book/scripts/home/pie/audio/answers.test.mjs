import test from 'node:test';
import assert from 'node:assert/strict';
import { DEGREE_OF, FIVE, PLAYS, STRUCK, catchNotes, leanOf, ornamented, passNotes, playsOf, recipeNotes, rollTicks, semiOf, struckOf, wayNotes } from './answers.mjs';
import { INGREDIENTS, SEQUENCES } from '../sim/sequences.mjs';
import { WAYS } from '../sim/ways.mjs';
import { ELEMENTS } from '../sim/elements.mjs';

test('every thing in the bowl has a note of its own', () => {
  const degs = Object.keys(INGREDIENTS).map((what) => DEGREE_OF[what]);
  assert.ok(degs.every((d) => Number.isInteger(d) && d >= 0 && d < 5));
  assert.equal(new Set(degs).size, 5);
});

test('every recipe is a different tune, and its tune is its order', () => {
  const tunes = Object.entries(SEQUENCES).map(([, order]) => recipeNotes(order).notes.map((n) => n.deg).join(' '));
  assert.equal(new Set(tunes).size, tunes.length);
  assert.deepEqual(recipeNotes(SEQUENCES.set_jam).notes.map((n) => semiOf(n.deg)), [7, 7, 9]);      // sol sol la
  assert.deepEqual(recipeNotes(SEQUENCES.blistered).notes.map((n) => semiOf(n.deg)), [7, 7, 4]);    // sol sol mi
  assert.deepEqual(recipeNotes(SEQUENCES.tempered).notes.map((n) => semiOf(n.deg)), [0, 0, 7]);     // do do sol
});

test('a recipe’s chord comes in after its last note has begun', () => {
  Object.values(SEQUENCES).forEach((order) => {
    const { notes, lands } = recipeNotes(order);
    assert.equal(lands, order.length);
    assert.ok(notes.filter((n) => n.at < lands).length >= order.length);
  });
});

test('each way changes a note, and no two change it alike', () => {
  const plain = JSON.stringify(catchNotes('berry'));
  const heard = Object.keys(WAYS).map((w) => JSON.stringify(catchNotes('berry', [w])));
  heard.forEach((h) => assert.notEqual(h, plain));
  assert.equal(new Set(heard).size, heard.length);
});

test('two ways are both put on, in the same order whichever was taken up first', () => {
  const a = catchNotes('flour', ['toss', 'turn']);
  assert.deepEqual(a, catchNotes('flour', ['turn', 'toss']));
  assert.ok(a.some((n) => n.deg === 1) && a.some((n) => n.deg === 5));
  // All five at once is still a phrase and not a rattle.
  const all = catchNotes('flour', Object.keys(WAYS));
  assert.ok(all.length <= 8);
  assert.ok(all.every((n) => n.at >= 0 && n.dur > 0 && n.vol > 0 && n.vol <= 1.01));
});

test('no notes, no ornaments', () => { assert.deepEqual(ornamented([], ['turn', 'slow']), []); });

test('a way taken up is heard as itself, quieter than a catch', () => {
  Object.keys(WAYS).forEach((w) => assert.ok(Math.max(...wayNotes(w).map((n) => n.vol)) <= 0.5));
});

test('the scale: five steps, then the octave, in each key', () => {
  Object.keys(FIVE).forEach((mode) => {
    assert.equal(semiOf(5, mode), 12);
    assert.equal(semiOf(-5, mode), -12);
    assert.equal(semiOf(0, mode), 0);
  });
});

test('a pass has both on the one note, together when it is clean', () => {
  const clean = passNotes('porter', 'clown');
  assert.equal(clean.both[0].deg, clean.both[1].deg);
  assert.equal(clean.both[0].at, clean.both[1].at);
  assert.ok(passNotes('porter', 'clown', false).both[1].at > 2);
  assert.ok(clean.first.every((n) => n.at < 2) && clean.next.every((n) => n.at > 2));
  Object.keys(PLAYS).forEach((who) => assert.ok(passNotes(who, 'figure').first.length === 2 && playsOf(who).length === 2));
  assert.deepEqual(playsOf('nobody'), PLAYS.figure);
});

test('the berry rolls to the side the pie leans to, brighter nearer the lip', () => {
  const small = rollTicks(0, 0.1, 1);
  const far = rollTicks(0.3, 0.9, 1);
  assert.ok(small.ticks.length < far.ticks.length && far.ticks.length <= 4);
  assert.ok(far.ticks.every((t) => t.side > 0) && rollTicks(0.3, 0.9, -1).ticks.every((t) => t.side < 0));
  assert.ok(far.ticks.at(-1).f > small.ticks.at(-1).f);
  assert.ok(rollTicks(0.5, 0.04, 1).rest && !rollTicks(0.5, 0.3, 1).rest && !rollTicks(0, 0.05, 1).rest);
});

test('level, the music is whole; at the edge it is to one side and close', () => {
  assert.deepEqual(leanOf(0, 0), { pan: 0, cutoff: 15000 });
  assert.equal(leanOf(0.15, 1).cutoff, 15000);
  const edge = leanOf(1, 1);
  assert.ok(edge.pan > 0.4 && edge.cutoff < 2000);
  assert.ok(leanOf(1, -1).pan < -0.4);
  let was = Infinity;
  for (let w = 0; w <= 1; w += 0.05) { const { cutoff } = leanOf(w, 1); assert.ok(cutoff <= was); was = cutoff; }
});

test('everything on the road that can be struck has a sound for what it is made of', () => {
  Object.entries(ELEMENTS).forEach(([kind, { made }]) => assert.ok(Object.hasOwn(STRUCK, made), `${kind} is made of ${made}`));
  assert.deepEqual(struckOf('nothing we know'), STRUCK.stone);
  assert.ok(STRUCK.hush.thud < 0.5 && !STRUCK.hush.ring && !STRUCK.hush.puff);
});
