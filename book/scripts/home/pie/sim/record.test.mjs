import test from 'node:test';
import assert from 'node:assert/strict';
import { readRecord } from './record.mjs';

test('a returning player keeps the bread neighbor they met under the old key', () => {
  const oldWindow = globalThis.window;
  globalThis.window = { localStorage: { getItem: () => JSON.stringify({ runs: 1, met: ['subject', 'bread_neighbor'], cards: ['subject'], causes: { subject: 2 } }) } };
  try {
    const record = readRecord({ TEXTURES: {}, ALLOWED: {} });
    assert.deepEqual(record.met, ['bread_neighbor']);
    assert.deepEqual(record.cards, ['bread_neighbor']);
    assert.equal(record.causes.bread_neighbor, 2);
  } finally {
    globalThis.window = oldWindow;
  }
});
