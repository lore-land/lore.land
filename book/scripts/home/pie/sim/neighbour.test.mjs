import test from 'node:test';
import assert from 'node:assert/strict';
import { NEIGHBOUR, knowsYou, loafLift, visitChance, crustFor, shareSlip, slipHint } from './neighbour.mjs';

test('she remembers what was shared, and the road shows it, within bounds', () => {
  assert.equal(knowsYou(0), false);
  assert.equal(knowsYou(1), true);
  assert.equal(loafLift(0), 1);
  assert.ok(loafLift(2) > loafLift(1));
  assert.equal(loafLift(50), loafLift(NEIGHBOUR.most));
  assert.equal(visitChance(0), 0);
  assert.equal(visitChance(3), NEIGHBOUR.visit);
  assert.equal(crustFor(0.2, 'savoury'), 0.2 * NEIGHBOUR.savoury);
  assert.equal(crustFor(0.2, 'sweet'), 0.2);
});

test('either half of the errand can come first and a repeat only deepens the story', () => {
  for (const [first, last] of [['clerk', 'bread_neighbor'], ['bread_neighbor', 'clerk']]) {
    const offer = shareSlip('', first);
    assert.equal(offer.stage, 'offer');
    assert.match(slipHint(offer.state), first === 'clerk' ? /neighbor/ : /clerk/);
    const repeat = shareSlip(offer.state, first);
    assert.equal(repeat.stage, 'again');
    assert.equal(shareSlip(repeat.state, first), null);
    for (const pending of [offer, repeat]) {
      assert.deepEqual(shareSlip(pending.state, last), { state: 'roof', stage: 'answer' });
    }
    assert.equal(shareSlip('roof', first), null);
    assert.equal(shareSlip('spent', first), null);
  }
  assert.ok(visitChance(0, 'clerk_again') > visitChance(1));
  assert.equal(visitChance(0, 'spent'), 0);
});
