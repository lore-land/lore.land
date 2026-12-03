import test from 'node:test';
import assert from 'node:assert/strict';
import { antBerryGift } from './pie-ants.mjs';

test('a berry delivered home renews light only when torch-ants are known', () => {
  assert.equal(antBerryGift(), null);
  assert.equal(antBerryGift(['echo-wrens']), null);
  assert.equal(antBerryGift(['constructor']), null);
  const gift = antBerryGift(['echo-wrens', 'torch-ants']);
  assert.equal(gift.light, 3);
  assert.match(gift.says, /torch-ants you met/);
});
