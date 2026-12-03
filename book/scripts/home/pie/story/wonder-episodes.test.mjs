import test from 'node:test';
import assert from 'node:assert/strict';
import { WONDER_EPISODES, wonderEpisodeFor } from './wonder-episodes.mjs';

test('three chapter turns offer complete optional Boof exchanges', () => {
  assert.deepEqual(WONDER_EPISODES.map(({ chapter }) => chapter), [1, 14, 26]);
  for (const episode of WONDER_EPISODES) {
    assert.equal(wonderEpisodeFor(episode.chapter), episode);
    assert.ok(episode.title);
    assert.ok(episode.opening.length > 10);
    assert.ok(episode.continuation.length > 10);
  }
});

test('chapters without a wonder episode leave the ordinary carry unchanged', () => {
  assert.equal(wonderEpisodeFor(0), null);
  assert.equal(wonderEpisodeFor(2), null);
  assert.equal(wonderEpisodeFor(27), null);
});