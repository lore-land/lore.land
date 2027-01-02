import test from 'node:test';
import assert from 'node:assert/strict';
import { beginExchange, exchangePose, foleyPlan, kineticPlan } from './kinetic.mjs';
import { boardLine, readBoardLine } from '../../pie-frame.mjs';
import { handleVector } from '../tune/scene.mjs';

const still = { speed: 110, turn: 0, wobble: 0, jumping: false, combo: 0 };
const leap = { speed: 280, turn: -1, wobble: 0.8, jumping: true, combo: 6 };

test('turns answer on their side, jumps lift the air and risk thins the beat', () => {
  const parts = motion => Object.fromEntries(kineticPlan(0, motion, {}).map(p => [p.voice, p]));
  const a = parts(still);
  const b = parts(leap);
  assert.equal(a.refraction, undefined);
  assert.ok(b.refraction.pan < 0);
  assert.ok(b.suspension.gain > a.suspension.gain);
  assert.ok(b.lattice.gain < a.lattice.gain);
  assert.ok(b.viscosity.cutoff > a.viscosity.cutoff);
  assert.deepEqual(kineticPlan(0, leap, { kineticResponse: 0 }), kineticPlan(0, still, { kineticResponse: 0 }));
});

test('the phrase wraps at eight bars and the mixer respects mute during solo', () => {
  assert.deepEqual(kineticPlan(128, leap, {}), kineticPlan(0, leap, {}));
  const view = { kineticSolo: 'refraction' };
  assert.equal(kineticPlan(28, still, view).length, 1);
  assert.deepEqual(kineticPlan(28, still, { ...view, refraction: 0 }), []);
});

test('kinetic mix travels on the board line without changing shelf odds', () => {
  const mix = { kineticSolo: 'lattice', kineticFollow: 'freeze', kineticResponse: 0.5, lattice: 0.25, viscosity: 0, kineticBand: 1 };
  const view = { music: 'kinetic', ...mix };
  assert.deepEqual(readBoardLine(boardLine(key => view[key])).view, view);
  assert.deepEqual(handleVector(mix), handleVector({}));
});

test('Boof calls from the left on the next unscheduled beat and the carrier answers', () => {
  const exchange = beginExchange('boof', 4, -70);
  assert.equal(exchange.start, 8);
  assert.equal(exchangePose(7.99, exchange, {}), undefined);
  assert.equal(exchangePose(10, exchange, {}).bound, 1);
  assert.equal(exchangePose(14, exchange, {}).bob, -3);
  assert.equal(exchangePose(24, exchange, {}), undefined);
  const plan = k => kineticPlan(k, { ...still, exchange }, {});
  assert.ok(plan(8).find(p => p.voice === 'refraction').pan < 0);
  assert.ok(!plan(12).some(p => p.voice === 'refraction'));
  assert.deepEqual(plan(24), kineticPlan(24, still, {}));
});

test('a clerk stamps, bread swells, and Even and Freeze suppress both gestures and accents', () => {
  const clerk = beginExchange('clerk', -1, 1);
  const bread = beginExchange('bread_neighbor', -1, 1);
  const voice = (k, exchange, id) => kineticPlan(k, { ...still, exchange }, {}).find(p => p.voice === id);
  assert.ok(voice(0, clerk, 'lattice').length < voice(0, bread, 'lattice').length);
  assert.ok(voice(4, bread, 'suspension').gain > voice(0, bread, 'suspension').gain);
  assert.equal(exchangePose(6, bread, { kineticResponse: 0.5 }).bob, 1.5);
  for (const view of [{ kineticResponse: 0 }, { kineticFollow: 'freeze' }]) {
    assert.equal(exchangePose(6, bread, view), undefined);
    assert.deepEqual(kineticPlan(0, { ...still, exchange: clerk }, view), kineticPlan(0, still, view));
  }
});

test('road percussion answers from across the board and leaves solos and frozen mixes clear', () => {
  const exchange = beginExchange('boof', 1, 1);
  const walk = { ...still, exchange };
  assert.equal(foleyPlan(4, walk, {})[0].event, 'step-field');
  assert.ok(foleyPlan(4, walk, {})[0].pan > 0 && foleyPlan(8, walk, {})[0].pan < 0);
  for (const view of [{ kineticSolo: 'lattice' }, { kineticResponse: 0 }, { kineticFoley: 0 }, { kineticFollow: 'freeze' }]) {
    assert.deepEqual(foleyPlan(4, walk, view), []);
  }
  assert.deepEqual(foleyPlan(20, walk, {}), []);
  const brace = beginExchange('boof', 1, 1, 'brace');
  assert.ok(exchangePose(6, brace, {}).bound < exchangePose(6, exchange, {}).bound);
  assert.deepEqual(foleyPlan(4, { ...still, exchange: brace }, {}), []);
  assert.equal(foleyPlan(16, { ...still, exchange: brace }, {})[0].event, 'land');
  const fold = beginExchange('clerk', 1, 1, 'fold');
  assert.equal(foleyPlan(4, { ...still, exchange: fold }, {})[0].event, 'flour');
});
