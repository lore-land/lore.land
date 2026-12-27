import test from 'node:test';
import assert from 'node:assert/strict';
import { PASS, passAt, passed, whereTheyWait, whoWaits } from './handoff.mjs';

const seeded = (seed = 7) => () => { seed = (seed * 48271) % 2147483647; return seed / 2147483647; };

test('the plate is always in someone’s hands, and for a while in both', () => {
  const holds = new Set();
  for (let u = 0; u <= 1; u += 0.02) {
    const p = passAt(u, 1, 100);
    holds.add(p.hold);
    if (p.hold !== 'next') assert.ok(p.first.arm && p.first.alpha === 1, `at ${u} the first still holds it`);
    if (p.hold !== 'first') assert.ok(p.next.arm && p.next.alpha === 1, `at ${u} the next has it`);
    assert.ok(p.hat >= 0 && p.hat <= 1);
  }
  assert.deepEqual([...holds], ['first', 'both', 'next']);
});

test('the next comes from their side and ends where the pie is; the first goes the other way; nobody jumps', () => {
  for (const side of [-1, 1]) {
    const start = passAt(0, side, 100); const end = passAt(1, side, 100);
    assert.equal(Math.sign(start.next.dx), side);
    assert.ok(Math.abs(end.next.dx) < 1e-9);
    assert.equal(Math.sign(end.first.dx), -side);
    assert.ok(end.first.alpha < 1e-9);
    let was = start;
    for (let u = 0.01; u <= 1.0001; u += 0.01) {
      const now = passAt(u, side, 100);
      assert.ok(Math.abs(now.first.dx - was.first.dx) < 9 && Math.abs(now.next.dx - was.next.dx) < 9, `a jump at ${u.toFixed(2)}`);
      was = now;
    }
  }
});

test('with motion reduced nobody walks', () => {
  const xs = new Set();
  for (let u = 0; u <= 1; u += 0.05) xs.add(passAt(u, 1, 100, true).first.dx);
  assert.equal(xs.size, 1);
});

test('a level pass settles the pie, a tipping one halves it, and neither makes it worse', () => {
  assert.deepEqual(passed(0.1), { clean: true, wobble: 0, slice: 1 });
  assert.equal(passed(0.8).wobble, 0.4);
  assert.equal(passed(0.8).clean, false);
  assert.equal(passed(PASS.level).clean, true);
});

test('two different people wait, never the one carrying, in lanes a step away on each side', () => {
  const all = ['figure', 'porter', 'clerk', 'genie'].map((id) => ({ id, weight: 1 }));
  const rand = seeded(5);
  for (let i = 0; i < 60; i += 1) {
    const who = whoWaits(all, 'porter', ['clerk'], rand).map((c) => c.id);
    assert.equal(new Set(who).size, 2);
    assert.ok(!who.includes('porter'));
    const lane = i % 5;
    const lanes = whereTheyWait(lane, 5, 2, rand);
    assert.equal(lanes.length, 2);
    assert.ok(!lanes.includes(lane));
    assert.ok(lanes.every((l) => Math.abs(l - lane) <= 2));
  }
});
