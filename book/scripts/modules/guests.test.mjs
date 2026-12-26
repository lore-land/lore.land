import test from 'node:test';
import assert from 'node:assert/strict';
import { GUESTS, guestHere, guestsHere, lastDay } from './guests.mjs';
import { CHARACTERS, characterOf, hasMet, portraitSVG } from './characters.mjs';
import { CARRIERS, GUEST_CARRIERS, carrierById, carriersNow, carrierStats } from '../home/pie-world.mjs';

const lastMoment = new Date(2026, 11, 31, 23, 59, 59, 999);
const midnight = new Date(2027, 0, 1, 0, 0, 0, 0);

test('Santa is here until the last moment of the year, and gone on the stroke', () => {
  assert.ok(guestHere('santa', new Date(2026, 11, 25, 9)));
  assert.ok(guestHere('santa', lastMoment));
  assert.equal(guestHere('santa', midnight), false);
  assert.equal(guestHere('santa', new Date(2027, 11, 24)), false, 'next December is the maker’s to say');
  assert.deepEqual(guestsHere(midnight), []);
  assert.equal(lastDay('santa'), '31 December');
  assert.equal(guestHere('nobody'), false);
  assert.equal(guestHere('toString'), false);
});

test('a guest is carried like anyone while here, and by nobody after', () => {
  assert.deepEqual(carriersNow(lastMoment).map((c) => c.id), [...CARRIERS.map((c) => c.id), 'santa']);
  assert.deepEqual(carriersNow(midnight).map((c) => c.id), CARRIERS.map((c) => c.id));
  GUEST_CARRIERS.forEach((c) => {
    assert.ok(GUESTS[c.id] && !CHARACTERS[c.id], `${c.id}: a guest is not of the book`);
    assert.ok(carrierStats(c).every(([, v]) => v > 0 && v <= 1));
  });
  assert.equal(carrierById('nobody').id, 'figure');
});

test('a guest has a portrait in every mood, and is described without being given a line', () => {
  ['calm', 'glad', 'worried', 'surprised', 'thinking'].forEach((mood) => assert.match(portraitSVG('santa', { mood, standalone: true }), /^<svg[\s\S]+<\/svg>$/));
  assert.equal(characterOf('santa').name, 'Santa');
  assert.equal(hasMet('santa'), guestHere('santa'));
  Object.values(GUESTS).forEach((g) => assert.doesNotMatch(JSON.stringify([g.line, g.model, g.reason, g.weight]), /[“”]/));
});
