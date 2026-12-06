import test from 'node:test';
import assert from 'node:assert/strict';
import { EMERGENCE_STAGES, OLD_KINDS, stageForPoints, advanceEmergence } from './evolution.mjs';

test('stageForPoints advances monotonically one stage at a time without skipping', () => {
  assert.equal(EMERGENCE_STAGES.length, 3);
  // Even with huge points, a dormant creature enters nucleation first (never skips lattice).
  const first = stageForPoints(20, { currentStage: -1, kind: 'moth_sprout' });
  assert.equal(first.stage, 'nucleation');
  assert.equal(first.lean, 'boon');
  assert.equal(first.advanced, true);

  const second = stageForPoints(20, { currentStage: first.index, kind: 'moth_sprout' });
  assert.equal(second.stage, 'lattice');
  assert.equal(second.lean, 'bone');
  assert.equal(second.advanced, true);

  const third = stageForPoints(20, { currentStage: second.index, kind: 'moth_sprout' });
  assert.equal(third.stage, 'propagation');
  assert.equal(third.lean, 'honk');
  assert.equal(third.advanced, true);

  // Stays at propagation after cap.
  const fourth = stageForPoints(99, { currentStage: third.index, kind: 'moth_sprout' });
  assert.equal(fourth.stage, 'propagation');
  assert.equal(fourth.advanced, false);
});

test('old kinds (ants, bees, crows, ravens, beavers) never evolve', () => {
  for (const kind of OLD_KINDS) {
    const res = stageForPoints(100, { currentStage: -1, kind });
    assert.equal(res.evolves, false, `${kind} stays an old kind`);
    assert.equal(res.stage, 'old_kind');
  }
});

test('passing the same phrase three times reaches lattice through nucleation', () => {
  const ledger = {};
  const p1 = advanceEmergence(ledger, { id: 'warm_furrow', kind: 'fern', addPoints: 1 });
  assert.equal(p1.stage, 'nucleation');
  const p2 = advanceEmergence(ledger, { id: 'warm_furrow', kind: 'fern', addPoints: 1 });
  assert.equal(p2.stage, 'nucleation');
  assert.equal(p2.advanced, false);
  const p3 = advanceEmergence(ledger, { id: 'warm_furrow', kind: 'fern', addPoints: 1 });
  assert.equal(p3.stage, 'lattice');
  assert.equal(p3.advanced, true);
});
