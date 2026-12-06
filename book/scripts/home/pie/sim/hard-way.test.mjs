import test from 'node:test';
import assert from 'node:assert/strict';
import { WAY_VERBS, verbOfManeuver, hardWayPaceCurve, createWayTracker } from './hard-way.mjs';

test('verbOfManeuver maps game actions to hard-way verb sigils', () => {
  assert.equal(verbOfManeuver('step', { dir: -1 }), '<');
  assert.equal(verbOfManeuver('step', { dir: 1 }), '>');
  assert.equal(verbOfManeuver('hop'), '^');
  assert.equal(verbOfManeuver('throw'), '*');
  assert.equal(verbOfManeuver('climb'), '~');
  assert.equal(verbOfManeuver('rest'), '.');
  assert.equal(verbOfManeuver('unknown'), null);
  assert.equal(WAY_VERBS.length, 6);
});

test('createWayTracker advances on in-time verbs, reports near-misses, and completes once', () => {
  const tracker = createWayTracker(['>', '.', '>', '.']);
  assert.equal(tracker.total, 4);
  assert.equal(tracker.record('>', { inTime: true }).progress, 1);
  assert.equal(tracker.record('.', { inTime: true }).progress, 2);
  // Right verb, loose timing -> near-miss label and reset.
  const loose = tracker.record('>', { inTime: false });
  assert.equal(loose.nearMiss, true);
  assert.equal(loose.label, '~way: 3 of 4');
  assert.equal(tracker.status().progress, 0);

  // Full in-time pass completes the way.
  assert.equal(tracker.record('>', { inTime: true }).matched, true);
  assert.equal(tracker.record('.', { inTime: true }).matched, true);
  assert.equal(tracker.record('>', { inTime: true }).matched, true);
  const done = tracker.record('.', { inTime: true });
  assert.equal(done.completed, true);
  assert.equal(done.label, '~way: 4 of 4');
  assert.equal(tracker.status().found, true);
});

test('hardWayPaceCurve raises tension by +2 capped at 9', () => {
  assert.deepEqual(hardWayPaceCurve([2, 6, 4, 8, 9]), [4, 8, 6, 9, 9]);
  assert.deepEqual(hardWayPaceCurve(null), [5, 6, 7, 8, 9]);
});
