import test from 'node:test';
import assert from 'node:assert/strict';
import { kineticPlan } from './kinetic.mjs';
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
