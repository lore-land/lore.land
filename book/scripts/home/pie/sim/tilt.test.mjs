import test from 'node:test';
import assert from 'node:assert/strict';
import { createTilt, CAUSES_OF_TILT, FAMILIES, familyOf, heaviest, rolledTo } from './tilt.mjs';

const at = (over = {}) => ({ wobble: 0, tiltDir: 0.4, ...over });

test('a tip is counted by its family, kept under its cap, and never lowers the pie', () => {
  const run = at();
  const heard = [];
  const t = createTilt({ getRun: () => run, onTip: (x) => heard.push(x.cause) });
  t.tip(0.3, 'hurry');
  t.tip(0.5, 'knock');
  assert.ok(Math.abs(run.wobble - 0.8) < 1e-9);
  t.tip(0.9, 'knock');
  assert.equal(run.wobble, 1.2);
  assert.equal(t.tip(0.1, 'bump', { cap: 1 }), 0, 'a smaller cap does not pull it back');
  assert.equal(run.wobble, 1.2);
  assert.ok(Math.abs(run.tips.hurry - 0.3) < 1e-9 && run.tips.knock > 1.3);
  assert.deepEqual(heard, ['hurry', 'knock', 'knock', 'bump']);
  assert.equal(run.tipped.cause, 'knock');
});

test('what is worn eases its own family and nothing else', () => {
  const run = at();
  const t = createTilt({ getRun: () => run, guard: (family) => (family === 'slip' ? 0.3 : 1) });
  t.tip(0.36, 'puddle');
  assert.ok(Math.abs(run.wobble - 0.108) < 1e-9);
  t.tip(0.2, 'throw');
  assert.ok(Math.abs(run.wobble - 0.308) < 1e-9);
});

test('steadying stops at its floor and says so only when it was felt', () => {
  const run = at({ wobble: 0.5 });
  let said = 0;
  const t = createTilt({ getRun: () => run, onSteady: () => { said += 1; } });
  assert.ok(Math.abs(t.steady(0.2, 'catch') - 0.2) < 1e-9);
  t.steady(0.01);
  t.steady(9);
  assert.equal(run.wobble, 0);
  assert.equal(t.steady(1), 0);
  assert.equal(said, 2);
});

test('every cause has a family with something to say about doing better', () => {
  Object.values(CAUSES_OF_TILT).forEach((c) => assert.ok(FAMILIES[c.of].better));
  assert.equal(familyOf('no such cause'), 'step');
});

test('the end card names what did most of it only when something did', () => {
  assert.equal(heaviest({}), null);
  assert.equal(heaviest({ step: 0.2, knock: 0.3 }), null, 'too level a carry to remark on');
  assert.equal(heaviest({ step: 1, knock: 1, hurry: 1, land: 1 }), null, 'nothing stood out');
  const h = heaviest({ step: 0.4, hurry: 1.6, knock: 0.9 });
  assert.equal(h.family, 'hurry');
  assert.ok(h.better && h.share > 0.5 && !h.past);
  // Every carry is mostly plain steps: they are the price of going anywhere, so what can be helped is said instead.
  const mostly = heaviest({ step: 5.1, hurry: 1.4, slip: 1.1, knock: 0.9 });
  assert.equal(mostly.family, 'hurry');
  assert.ok(mostly.past);
  assert.equal(heaviest({ step: 4, knock: 0.2 }).family, 'step', 'unless there was hardly anything else');
});

test('the berry rolls to the low side, further the more it tips, and stops at the lip', () => {
  assert.equal(rolledTo(0, 1), 0);
  assert.ok(rolledTo(0.5, 0.6) > 0 && rolledTo(0.5, -0.6) < 0);
  assert.ok(rolledTo(0.9, 0.6) > rolledTo(0.4, 0.6));
  assert.ok(Math.abs(rolledTo(3, 9)) <= 1);
});
