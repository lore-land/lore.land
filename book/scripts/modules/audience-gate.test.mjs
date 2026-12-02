// @ts-check
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  resolveAudienceState,
  mutateHouseholdKey,
  checkLateTableAnswer,
  checkLateTwin,
  hashHouseholdWord
} from './audience-gate.mjs';

test('default audience state is strictly PG and links cannot elevate it', () => {
  const initial = resolveAudienceState(null, null);
  assert.equal(initial.level, 'pg');
  assert.equal(initial.allowed, 'pg');
  assert.equal(initial.household, 'pg');
  assert.equal(initial.lateTable, false);

  // Even if a crafted session/link tries to pass pg13, resolveAudienceState ignores elevation.
  const spoofed = resolveAudienceState(null, { level: 'pg13' });
  assert.equal(spoofed.level, 'pg');
  assert.equal(spoofed.allowed, 'pg');
});

test('late table requires BOTH Book One answer and open household key, and visit pg lowers cleanly', () => {
  assert.equal(checkLateTableAnswer('an egg.'), true);
  assert.equal(checkLateTableAnswer('The Warm Egg!'), true);
  assert.equal(checkLateTableAnswer('a turnip'), false);

  const step1 = mutateHouseholdKey({}, { type: 'answer_late_table', answer: 'an egg' });
  assert.equal(step1.ok, true);
  // Still PG because household has not opened the bench yet.
  assert.equal(resolveAudienceState(step1.state).level, 'pg');

  const step2 = mutateHouseholdKey(step1.state, { type: 'open_household' });
  assert.equal(step2.ok, true);
  const open = resolveAudienceState(step2.state);
  assert.equal(open.allowed, 'pg13');
  assert.equal(open.level, 'pg13');

  // A shared link with ?audience=pg lowers the visit without erasing stored state.
  const lowered = resolveAudienceState(step2.state, { level: 'pg' });
  assert.equal(lowered.level, 'pg');
  assert.equal(lowered.allowed, 'pg13');
});

test('household lock word protects raising audience while always permitting immediate drop to PG', () => {
  const locked = mutateHouseholdKey({ household: 'pg' }, { type: 'set_lock', word: 'hearthstone' });
  assert.equal(locked.ok, true);
  assert.ok(locked.state.lockHash);
  assert.notEqual(locked.state.lockHash, 'hearthstone');
  assert.equal(locked.state.lockHash, hashHouseholdWord('  Hearthstone '));

  const denied = mutateHouseholdKey(locked.state, { type: 'open_household', word: 'wrong' });
  assert.equal(denied.ok, false);
  assert.equal(resolveAudienceState(denied.state).allowed, 'pg');

  const opened = mutateHouseholdKey(
    { ...locked.state, lateTable: true },
    { type: 'open_household', word: 'hearthstone' }
  );
  assert.equal(opened.ok, true);
  assert.equal(resolveAudienceState(opened.state).level, 'pg13');

  // Any reader at the shared table can drop back to PG immediately without needing the password.
  const dropped = mutateHouseholdKey(opened.state, { type: 'set_pg' });
  assert.equal(dropped.ok, true);
  assert.equal(resolveAudienceState(dropped.state).level, 'pg');
  assert.equal(resolveAudienceState(dropped.state).locked, true);
});

test('checkLateTwin enforces PG twin, deliberate latch label, and canon refusals', () => {
  assert.deepEqual(checkLateTwin({
    id: 'gravy-davis',
    note: 'At the night school they say old Gravy Davis spilled so many pies the floor learned to swing.',
    late: {
      notice: 'reread',
      door: 'Turn the warm saucer over',
      text: 'At the late bench they say an infinite spill is never mopped dry — you keep the gravy warm and play in the pocket.'
    }
  }), []);

  const missingPg = checkLateTwin({
    id: 'bad-1',
    note: '',
    late: { door: 'Step in', text: 'A long enough late twin line.' }
  });
  assert.equal(missingPg.length, 1);

  const namedRefusal = checkLateTwin({
    id: 'bad-2',
    note: 'Clean PG note.',
    late: { door: 'Open the slip', text: 'WAPboy was standing northward.' }
  });
  assert.equal(namedRefusal.length, 2);
});
