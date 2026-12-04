import test from 'node:test';
import assert from 'node:assert/strict';
import { fallOf, GROUND } from './ground.mjs';

test('a fall into a hole or a ditch tips further and shortens the edge, for anyone not sure-footed', () => {
  for (const kind of ['hole', 'ditch']) {
    const f = fallOf(kind);
    assert.equal(f.ground, true);
    assert.equal(f.sure, '');
    assert.equal(f.tilt, GROUND.tilt);
    assert.ok(f.edge < 1 && f.seconds > 0);
  }
  assert.deepEqual(fallOf('stone'), { ground: false, sure: '', tilt: 1, edge: 1, seconds: 0 });
});

test('only a meal, a pinch, a heavy crust or practised footwork keeps the carrier on their feet', () => {
  assert.equal(fallOf('hole', { fed: 2 }).sure, 'fed');
  assert.equal(fallOf('ditch', { steadied: 1 }).sure, 'steadied');
  assert.equal(fallOf('ditch', { recipe: 'savoury' }).sure, 'heavy');
  assert.equal(fallOf('hole', { footworkRung: 2 }).sure, 'footwork');
  assert.equal(fallOf('hole', { footworkRung: 1, recipe: 'warm' }).sure, '');
  assert.equal(fallOf('hole', { fed: 1 }).tilt, 1);
});
