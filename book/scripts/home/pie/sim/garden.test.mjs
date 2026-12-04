// @ts-check
import test from 'node:test';
import assert from 'node:assert/strict';
import { GARDEN, beeStep, beeTarget, dusting, growthOf, nextPlanting, pollinates, ripensInto } from './garden.mjs';

test('a sprout grows as the road brings it down, and ripens by what was done to it', () => {
  assert.equal(growthOf(468 - GARDEN.plantAhead, 468), 0);
  assert.equal(growthOf(468 - GARDEN.ripensAt, 468), 1);
  assert.ok(growthOf(468 - 240, 468) > 0 && growthOf(468 - 240, 468) < 1);
  assert.equal(ripensInto({ x: 0, y: 0, pollinated: true }), 'berry');
  assert.equal(ripensInto({ x: 0, y: 0 }), 'baneberry');
});

test('only a dusted carrier pollinates, and only what it passes close to and has not yet passed', () => {
  const at = { x: 180, y: 468, dusted: 3, laneW: 72 };
  assert.ok(pollinates({ x: 200, y: 400 }, at));
  assert.ok(!pollinates({ x: 200, y: 400 }, { ...at, dusted: 0 }));
  assert.ok(!pollinates({ x: 340, y: 400 }, at), 'two lanes over is too far');
  assert.ok(!pollinates({ x: 180, y: 250 }, at), 'too far up the road');
  assert.ok(!pollinates({ x: 180, y: 520 }, at), 'already behind');
  assert.ok(!pollinates({ x: 180, y: 420, pollinated: true }, at));
});

test('bees want jazz: they come in greater numbers and the dusting lasts, and practice lends a second', () => {
  assert.ok(dusting({ jazz: true }).bees > dusting().bees);
  assert.ok(dusting({ jazz: true }).seconds > dusting().seconds);
  assert.equal(dusting({ rung: 3 }).seconds, dusting().seconds + 2);
});

test('bees share the work: each goes for a different sprout, reaches it, and pollinates it', () => {
  const sprouts = [{ x: 100, y: 200 }, { x: 260, y: 220 }];
  const a = { x: 180, y: 420, target: null, t: 0 };
  const b = { x: 180, y: 420, target: null, t: 0 };
  a.target = beeTarget(a, sprouts, [a, b]);
  b.target = beeTarget(b, sprouts, [a, b]);
  assert.notEqual(a.target, b.target);
  const done = [];
  for (let i = 0; i < 200 && done.length < 2; i += 1) {
    [a, b].forEach((bee) => { const got = beeStep(bee, 1 / 30, { sprouts, bees: [a, b], home: { x: 180, y: 468 } }); if (got) done.push(got); });
  }
  assert.equal(done.length, 2);
  assert.ok(sprouts.every((s) => s.pollinated));
});

test('plantings come sooner in a drill and in the field, and never instantly', () => {
  assert.ok(nextPlanting(0.5, { drill: true }) < nextPlanting(0.5));
  assert.ok(nextPlanting(0.5, { scene: 'field' }) < nextPlanting(0.5, { scene: 'court' }));
  assert.ok(nextPlanting(0) >= 3);
});
