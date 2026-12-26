import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { LAST, PARCELS, STEP, closed, knotsFor, labelled, parcelFor, parcelSrc, readShelf, shelve, tie } from './parcels.mjs';
import { initParcelsRun } from '../sim/parcels-run.mjs';

const empty = () => ({ kept: {}, tied: [] });
const full = () => PARCELS.reduce((s, p) => shelve(s, p.id).shelf, empty());

test('thirteen parcels, each with a picture, words, and a chapter in both books', () => {
  assert.equal(PARCELS.length, 13);
  assert.equal(new Set(PARCELS.map((p) => p.id)).size, 13);
  assert.equal(new Set(PARCELS.map((p) => p.label)).size, 13);
  [...PARCELS, LAST].forEach((p) => {
    assert.ok(existsSync(new URL(`../../../../..${parcelSrc(p.id)}`, import.meta.url)), `${p.id}: no picture`);
    assert.ok(p.alt.length > 40 && p.opened.length > 40, `${p.id}: says too little`);
    assert.doesNotMatch(`${p.name} ${p.label || ''} ${p.opened} ${p.alt}`, /wap\s*boy|wabo|\bhat\b|\bfigure\b|\begg|dregg|gramsby/i, `${p.id}: names something held`);
  });
  for (let n = 1; n <= 13; n += 1) assert.equal(parcelFor(n), parcelFor(n + 13));
});

test('no label is true of its own parcel, and the thirteen labels are one round', () => {
  const seen = [];
  let at = PARCELS[0].id;
  do { seen.push(at); assert.notEqual(labelled(at).id, at); at = labelled(at).id; } while (at !== PARCELS[0].id && seen.length < 20);
  assert.equal(seen.length, 13);
  assert.equal(labelled(PARCELS[0].id), PARCELS[STEP]);
});

test('a label ties only to the parcel it is true of, and only once both are open', () => {
  const from = PARCELS[0].id;
  const to = labelled(from).id;
  assert.equal(tie(empty(), from, to).right, false);
  const some = shelve(shelve(empty(), from).shelf, to).shelf;
  assert.equal(tie(some, from, from).right, false);
  assert.equal(tie(some, to, from).right, false);
  const tied = tie(some, from, to);
  assert.ok(tied.right && !tied.closed);
  assert.deepEqual(tie(tied.shelf, from, to).shelf.tied, [from], 'tying twice ties once');
});

test('thirteen ties close the round, and five make the string hold longer', () => {
  let shelf = full();
  PARCELS.forEach((p, i) => {
    assert.equal(knotsFor(shelf), i >= 5 ? 3 : 2);
    shelf = tie(shelf, p.id, labelled(p.id).id).shelf;
  });
  assert.ok(closed(shelf));
});

test('a shelf is read back from anything, and holds only what could be true', () => {
  [null, 7, 'x', [], { kept: 3, tied: 'jars' }].forEach((bad) => assert.deepEqual(readShelf(bad), empty()));
  const odd = readShelf({ kept: { jars: 2.7, nonsense: 4, stall: -1, leaf: 'many' }, tied: ['jars', 'nonsense', 'leaf'] });
  assert.deepEqual(odd, { kept: { jars: 2 }, tied: [] });
  assert.deepEqual(readShelf(JSON.parse(JSON.stringify(full()))), full());
});

/* A carry stood in for: just what the parcels read and change. */
const carry = ({ parcels = 'carry', carrier = 'porter', chapter = 1 } = {}) => {
  const run = { chapter, carrier: { id: carrier }, x: 180, y: 468, tags: [], things: [], aura: 0.5, filling: 0.5, sliceReady: 0, wobble: 0.6 };
  const record = { parcels: undefined };
  const said = [];
  const game = initParcelsRun({
    getRun: () => run, getRecord: () => record, setting: () => parcels, keep() {}, guide() {}, say: (s) => said.push(s), showToast() {},
    spawnRing() {}, sfx() {}, getColors: () => ({}), clamp: (v, a, b) => Math.max(a, Math.min(b, v)), rand: (a) => a
  });
  const lay = (at) => game.inRow({ at, makeThing: (kind, lane) => ({ kind, lane, y: 0, x: 0 }), lane: () => 3 });
  game.beginLeg();
  return { run, record, said, game, lay };
};

test('a parcel lies in the lanes once a chapter, and only where parcels are on the road', () => {
  const { run, lay } = carry();
  lay(0.05); assert.equal(run.things.length, 0);
  lay(0.5); lay(0.6);
  assert.deepEqual(run.things.map((t) => [t.kind, t.parcel]), [['parcel', 'jars']]);
  const off = carry({ parcels: 'off' });
  off.lay(0.9); assert.equal(off.run.things.length, 0);
});

test('carried to the next doorstep it is opened, kept, and gives', () => {
  const { run, record, game, lay } = carry();
  lay(0.5); game.take(run.things[0]);
  assert.equal(run.parcel.id, 'jars');
  assert.equal(game.arrive('Chapter Two'), 'jars');
  assert.deepEqual(record.parcels.kept, { jars: 1 });
  assert.ok(run.aura > 0.5 && run.filling > 0.5 && run.sliceReady === 1 && run.wobble < 0.6);
  assert.equal(run.parcel, null);
  assert.equal(game.arrive('Chapter Three'), null, 'nothing under the arm, nothing left');
});

test('two knocks and it comes away; nothing comes loose from the sack', () => {
  const { run, record, game, lay } = carry();
  lay(0.5); game.take(run.things[0]);
  assert.equal(game.jolt(), false);
  assert.equal(game.jolt(), true);
  assert.equal(run.parcel, null);
  assert.equal(game.arrive('Chapter Two'), null);
  assert.equal(record.parcels, undefined);
  const santa = carry({ parcels: 'off', carrier: 'santa' });
  santa.lay(0.5); santa.game.take(santa.run.things[0]);
  for (let i = 0; i < 6; i += 1) assert.equal(santa.game.jolt(), false);
  assert.equal(santa.game.arrive('Chapter Two'), 'jars');
});
