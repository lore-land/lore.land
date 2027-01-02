import test from 'node:test';
import assert from 'node:assert/strict';
import { meeting, workshop } from './meetings.mjs';

const walk = { carrier: { id: 'porter' }, wobble: 0.05 };

test('the same Boof visit can follow bread, answer a tune or make room for a struggling carrier', () => {
  const bread = { ...walk, heelScent: true };
  assert.equal(meeting('boof', bread).id, 'scent');
  assert.equal(meeting('boof', { ...walk, motivation: 'echo' }).id, 'encore');
  for (const danger of [{ teeter: {} }, { wobble: 0.8 }, { heart: 0.17 }]) {
    assert.equal(meeting('boof', { ...bread, ...danger }).id, 'brace');
  }
});

test('slip order, the carrier and a clown’s ticket change what a share means', () => {
  assert.equal(meeting('clerk', walk).id, 'stamp');
  assert.equal(meeting('clerk', { ...walk, motivation: 'receipt' }).id, 'count');
  assert.equal(meeting('bread_neighbor', { ...walk, slip: 'clerk_again' }).id, 'fold');
  assert.equal(meeting('clerk', { ...walk, slip: 'bread_neighbor' }).id, 'fold');
  assert.equal(meeting('clown', walk, { own: true }).id, 'return');
  assert.equal(meeting('clown', walk, { own: true, asked: true }).id, 'ticket');
});

test('different favours reveal successive home scenes, with no grinding a single feat', () => {
  const record = {};
  for (const [stage, chapter] of [5, 10, 15, 19, 23, 26].entries()) {
    const job = workshop(record);
    assert.equal(job.href, '/book/chapter/' + String(chapter).padStart(2, '0') + '/#workings');
    assert.equal(job.next.length, 5 - stage);
    Object.assign(record, [{ shared: 18 }, { remembered: 2 }, { satisfied: 7 }, { crafts: { rhythm: 1 } }, { kept: 1 }][stage]);
  }
});
