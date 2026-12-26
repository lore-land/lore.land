import test from 'node:test';
import assert from 'node:assert/strict';
import { toRelief, toVeil } from './grounds.mjs';

/* A tile stands in for the picture: `low` to `high` across, a colour cast, 32 × 32. */
const tile = (low, high, cast = [1, 1, 1]) => {
  const px = new Uint8ClampedArray(32 * 32 * 4);
  for (let i = 0; i < 32 * 32; i += 1) {
    const v = low + (high - low) * ((i % 32) / 31);
    px.set([v * cast[0], v * cast[1], v * cast[2], 255], i * 4);
  }
  return px;
};
const light = (px) => {
  const l = [];
  for (let i = 0; i < px.length; i += 4) l.push(px[i] * 0.299 + px[i + 1] * 0.587 + px[i + 2] * 0.114);
  const mean = l.reduce((a, b) => a + b, 0) / l.length;
  return { mean, spread: Math.sqrt(l.reduce((a, b) => a + (b - mean) ** 2, 0) / l.length), low: Math.min(...l), high: Math.max(...l) };
};

test('any tile comes to middle grey with the same small swing, so none of them can swallow the road', () => {
  const night = light(toRelief(tile(4, 40)));
  const plaster = light(toRelief(tile(225, 250)));
  const lattice = light(toRelief(tile(10, 250, [1, 0.7, 0.3])));
  [night, plaster, lattice].forEach((t) => {
    assert.ok(Math.abs(t.mean - 127.5) < 3, `mean ${t.mean}`);
    assert.ok(Math.abs(t.spread - night.spread) < 2, `spread ${t.spread} against ${night.spread}`);
    assert.ok(t.low > 50 && t.high < 205, `${t.low} to ${t.high}`);
  });
});

test('strength widens the swing, and a flat tile is nothing at all', () => {
  assert.ok(light(toRelief(tile(10, 200), 1.5)).spread > light(toRelief(tile(10, 200), 0.6)).spread * 2);
  const flat = light(toRelief(tile(90, 90)));
  assert.ok(Math.abs(flat.mean - 127.5) < 2 && flat.spread < 1);
});

test('a little of the colour stays', () => {
  const px = toRelief(tile(60, 200, [1, 0.6, 0.2]));
  assert.ok(px[60 * 4] > px[60 * 4 + 2] + 10);
});

test('a veil over any paper is what hard-light would have made of the relief', () => {
  const hard = (paper, v) => (v <= 0.5 ? 2 * paper * v : 1 - 2 * (1 - paper) * (1 - v));
  for (const v of [0.39, 0.45, 0.5, 0.54, 0.61]) {
    const px = Uint8ClampedArray.from([v * 255, v * 255, v * 255, 255]);
    const laid = px[0] / 255;
    toVeil(px);
    for (const paper of [0.08, 0.35, 0.7, 0.96]) {
      const a = px[3] / 255;
      assert.ok(Math.abs(paper * (1 - a) + (px[0] / 255) * a - hard(paper, laid)) < 0.006, `${v} on ${paper}`);
    }
  }
});
