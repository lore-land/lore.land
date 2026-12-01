import test from 'node:test';
import assert from 'node:assert/strict';
import {
  resolveReadIndices,
  serializeReadRooms,
  countReadRooms,
  parseRoomSignatureHash
} from './rooms-state.mjs';

test('resolves legacy numeric room arrays and signature arrays cleanly', () => {
  const labels = ['brass_marker', 'second_place', 'scullery_steam', 'endless_stack'];
  assert.deepEqual([...resolveReadIndices([1, 3], labels)], [1, 3]);
  assert.deepEqual([...resolveReadIndices(['brass_marker', 'scullery_steam'], labels)], [1, 3]);
  assert.deepEqual([...resolveReadIndices([1, 'endless_stack'], labels)], [1, 4]);
});

test('inserting new rooms preserves previously read rooms when keyed by signature', () => {
  const before = ['brass_marker', 'second_place', 'scullery_steam', 'endless_stack'];
  const saved = serializeReadRooms([1, 3], before);
  assert.deepEqual(saved, ['brass_marker', 'scullery_steam']);

  // Insert a new room between second_place and scullery_steam
  const after = ['brass_marker', 'second_place', 'tray_runner', 'scullery_steam', 'endless_stack'];
  assert.deepEqual([...resolveReadIndices(saved, after)], [1, 4]);
});

test('retains unknown labels across editions and counts deduplicated entries', () => {
  const labels = ['brass_marker', 'scullery_steam'];
  const saved = serializeReadRooms([1], labels, ['brass_marker', 'retired_room']);
  assert.deepEqual(saved, ['brass_marker', 'retired_room']);
  assert.equal(countReadRooms(['brass_marker', 'brass_marker', 2]), 2);
});

test('parses #room:<label> signature anchors', () => {
  assert.equal(parseRoomSignatureHash('#room:scullery_steam'), 'scullery_steam');
  assert.equal(parseRoomSignatureHash('#the-brass-place-marker'), null);
});
