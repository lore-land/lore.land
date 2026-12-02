// @ts-check
import test from 'node:test';
import assert from 'node:assert/strict';
import { auditPlayMeasures, computeFolioAsk, BASE_SEEDS_ASK } from './folio-value.mjs';

test('auditPlayMeasures accepts reachable play states and rejects impossible counts', () => {
  const valid = auditPlayMeasures({ carried: 8, satisfied: 24, wonders: 16, held: 1, won_back: 2, foils: 3 });
  assert.equal(valid.reachable, true);
  assert.deepEqual(valid.reasons, []);

  const heldOverCarried = auditPlayMeasures({ carried: 2, held: 5 });
  assert.equal(heldOverCarried.reachable, false);

  const satisfiedWithoutCarry = auditPlayMeasures({ carried: 0, satisfied: 12 });
  assert.equal(satisfiedWithoutCarry.reachable, false);

  const tooManyChapters = auditPlayMeasures({ carried: 40 });
  assert.equal(tooManyChapters.reachable, false);
});

test('computeFolioAsk stays strictly within [-25%, +15%] of the $35 Seeds ask and emits valid Spw', () => {
  const baseline = computeFolioAsk({ id: 'cover-v2', fulfill: 0.85, digital: true, measures: {} });
  assert.equal(baseline.ask, BASE_SEEDS_ASK);
  assert.equal(baseline.deltaPercent, 0);
  assert.match(baseline.spw, /^@folio\[cover-v2\]\{.*%fulfill\[0\.85\].*\*ask\[35\]\s*\}$/);

  // Deep reader stewardship hits the -25% floor ($26 on $35 base) and never drops below it.
  const deepSteward = computeFolioAsk({
    id: 'night-school-tin',
    fulfill: 0.7,
    digital: true,
    measures: { carried: 26, wonders: 80, satisfied: 120, won_back: 5, foils: 15, held: 0 }
  });
  assert.ok(deepSteward.deltaRatio >= -0.25);
  assert.equal(deepSteward.deltaPercent, -25);
  assert.equal(deepSteward.ask, Math.round(35 * 0.75));

  // Scarce physical sheet + chapters held by mimes caps at +15% ($40 on $35 base).
  const maxAsk = computeFolioAsk({
    id: 'kiln-study',
    fulfill: 0.1,
    digital: false,
    measures: { carried: 5, held: 5, satisfied: 0, wonders: 0, won_back: 0, foils: 0 }
  });
  assert.ok(maxAsk.deltaRatio <= 0.15);
  assert.equal(maxAsk.deltaPercent, 15);
  assert.equal(maxAsk.ask, Math.round(35 * 1.15));

  // Unreachable measures zero out play discount rather than trusting spoofed numbers.
  const spoofed = computeFolioAsk({
    id: 'spoof-test',
    fulfill: 0.8,
    digital: true,
    measures: { carried: 0, satisfied: 999, wonders: 500 }
  });
  assert.equal(spoofed.reachable, false);
  assert.equal(spoofed.ask, BASE_SEEDS_ASK);
});
