import test from 'node:test';
import assert from 'node:assert/strict';

import { VECTOR_PARTS, computeCarrierPose, createStampCache, drawVectorPart, gazeOf } from './vector-parts.mjs';
import { SCENES, CHAPTER_SCENE, SCENE_WHIMSY_DEFAULTS } from '../../pie-world.mjs';
import { ALLOWED, boardLine, readBoardLine } from '../../pie-frame.mjs';
import { HANDLES } from '../tune/scene.mjs';
import { PLACES, placeSVG } from '../../../modules/panel-art.mjs';
import { segueFor } from '../../../modules/pie-segues.mjs';
import { dareFor } from '../sim/crafts.mjs';

test('VECTOR_PARTS defines non-empty SVG path grammar for carriers and presences', () => {
  const keys = Object.keys(VECTOR_PARTS);
  assert.ok(keys.includes('hatCrown'));
  assert.ok(keys.includes('baneCrown'));
  assert.ok(keys.includes('boofTail'));
  assert.ok(keys.includes('clownRuff'));
  assert.ok(keys.includes('washerApron'));
  assert.ok(keys.includes('washerPlate'));
  assert.ok(keys.includes('boonPlateStack'));
  assert.ok(keys.includes('baneJamPot'));
  for (const key of keys) {
    assert.match(VECTOR_PARTS[key].d, /^M\s*-?\d/);
    assert.equal(VECTOR_PARTS[key].origin.length, 2);
  }
});

test('all 10 Book One and Book Two scenes have painted panels, whimsy materials, dares, and segues', () => {
  const ids = SCENES.map((s) => s.id);
  for (const expected of ['scullery', 'belfry', 'canal', 'bakehouse']) {
    assert.ok(ids.includes(expected), `missing Book Two scene ${expected}`);
  }
  assert.equal(CHAPTER_SCENE[16], 'scullery');
  assert.equal(CHAPTER_SCENE[18], 'belfry');
  assert.equal(CHAPTER_SCENE[20], 'canal');
  assert.equal(CHAPTER_SCENE[25], 'bakehouse');

  for (const sc of SCENES) {
    assert.ok(PLACES[sc.id], `panel-art.mjs missing PLACES.${sc.id}`);
    const svg = placeSVG(sc.id, { w: 320, h: 110, plain: true });
    assert.ok(svg.startsWith('<svg') && svg.includes('</svg>'), `placeSVG(${sc.id}) failed`);
    assert.ok(SCENE_WHIMSY_DEFAULTS[sc.id]?.material, `missing SCENE_WHIMSY_DEFAULTS.${sc.id}`);
    assert.ok(segueFor(sc.id, ''), `missing segueFor(${sc.id})`);
    const dare = dareFor(16, sc.id);
    assert.ok(dare?.says.length > 10, `missing dareFor(${sc.id})`);
  }
});

test('computeCarrierPose zeroes secondary motion when reduced or not running', () => {
  const reducedPose = computeCarrierPose({ t: 2.5, running: true, reduced: true, carrierId: 'genie', beatPulse: 1, wobble: 0.8 });
  const idlePose = computeCarrierPose({ t: 2.5, running: false, reduced: false, carrierId: 'porter', beatPulse: 1, wobble: 0.8 });
  for (const pose of [reducedPose, idlePose]) {
    assert.equal(pose.torsoLean, 0);
    assert.equal(pose.bobY, 0);
    assert.equal(pose.hemSwing, 0);
    assert.equal(pose.hatFloatY, 0);
    assert.equal(pose.strideLeft, 0);
    assert.equal(pose.plateCounter, 0);
  }
});

test('computeCarrierPose preserves Figure plain-line stillness while articulating other carriers', () => {
  const fig = computeCarrierPose({ t: 0.7, running: true, carrierId: 'figure', beatPulse: 0.9, wobble: 0.6, tiltDir: 1, moveProgress: 0.5, moveDir: 1 });
  assert.equal(fig.torsoLean, 0);
  assert.equal(fig.bobY, 0);
  assert.equal(fig.plateCounter, 0);
  assert.notEqual(fig.strideLeft, 0);

  const genie = computeCarrierPose({ t: 0.7, running: true, carrierId: 'genie', beatPulse: 0.9, wobble: 0.6, tiltDir: 1, moveProgress: 0.5, moveDir: 1 });
  assert.notEqual(genie.torsoLean, 0);
  assert.notEqual(genie.bobY, 0);
  assert.notEqual(genie.hemSwing, 0);
  assert.notEqual(genie.plateCounter, 0);
});

test('drawVectorPart invokes fallback cleanly when Path2D is unavailable in Node', () => {
  let called = false;
  const drew = drawVectorPart(/** @type {any} */ ({}), 'hatCrown', {
    fill: true,
    fallback: () => { called = true; }
  });
  assert.equal(drew, true);
  assert.equal(called, true);
});

test('createStampCache caches surfaces with LRU eviction when OffscreenCanvas exists', () => {
  const OriginalOffscreen = globalThis.OffscreenCanvas;
  try {
    globalThis.OffscreenCanvas = /** @type {any} */ (class MockOffscreen {
      constructor(w, h) { this.width = w; this.height = h; }
      getContext() {
        return { save() {}, scale() {}, restore() {} };
      }
    });
    const cache = createStampCache({ maxEntries: 2 });
    let renders = 0;
    const render = () => { renders += 1; };
    const a1 = cache.getOrRender('medallion:boon', 32, 32, render, 2);
    const a2 = cache.getOrRender('medallion:boon', 32, 32, render, 2);
    assert.equal(a1, a2);
    assert.equal(renders, 1);
    assert.equal(cache.stats().hits, 1);

    cache.getOrRender('medallion:bane', 32, 32, render, 2);
    // Touch boon again so bane becomes least-recently-used.
    cache.getOrRender('medallion:boon', 32, 32, render, 2);
    cache.getOrRender('medallion:bone', 32, 32, render, 2);
    assert.equal(cache.stats().size, 2);
    // Re-requesting bane triggers a miss; boon stays cached.
    cache.getOrRender('medallion:boon', 32, 32, render, 2);
    assert.equal(renders, 3);
    cache.getOrRender('medallion:bane', 32, 32, render, 2);
    assert.equal(renders, 4);
  } finally {
    if (OriginalOffscreen === undefined) delete globalThis.OffscreenCanvas;
    else globalThis.OffscreenCanvas = OriginalOffscreen;
  }
});

test('a carrier looks at the berry as the pie goes, and the figure in plain lines never moves a dot', () => {
  assert.deepEqual(gazeOf({ carrierId: 'porter', rolled: 0.05, wobble: 0.05 }), { x: 0, y: 0 });
  const right = gazeOf({ carrierId: 'porter', rolled: 0.6, wobble: 0.6 });
  const left = gazeOf({ carrierId: 'porter', rolled: -0.6, wobble: 0.6 });
  assert.ok(right.x > 0 && left.x === -right.x && right.y > 0);
  const steep = gazeOf({ carrierId: 'porter', rolled: 1, wobble: 1.2 });
  assert.ok(steep.x > right.x && steep.y > right.y && steep.x <= 2 && steep.y <= 1.5);
  for (const wobble of [0, 0.5, 1]) assert.deepEqual(gazeOf({ carrierId: 'figure', rolled: 1, wobble }), { x: 0, y: 0 });
});

test('boardEdge and boardInk customizability options have teaching lines and round-trip through ^board{}', () => {
  for (const mode of ['plain', 'ruled', 'dressed', 'lush']) {
    assert.ok(ALLOWED.boardEdge.includes(mode), `boardEdge missing ${mode}`);
    assert.ok(HANDLES.boardEdge[mode]?.teach, `HANDLES.boardEdge.${mode} missing teach`);
    const line = boardLine((k) => (k === 'boardEdge' ? mode : undefined));
    const back = readBoardLine(line);
    assert.equal(back.view.boardEdge, mode);
    assert.equal(back.unknown.length, 0);
  }
  for (const ink of ['cover', 'dawn', 'vellum', 'lantern', 'baize', 'ember', 'frost', 'ink']) {
    assert.ok(ALLOWED.boardInk.includes(ink), `boardInk missing ${ink}`);
    assert.ok(HANDLES.boardInk[ink]?.teach, `HANDLES.boardInk.${ink} missing teach`);
    const line = boardLine((k) => (k === 'boardInk' ? ink : undefined));
    const back = readBoardLine(line);
    assert.equal(back.view.boardInk, ink);
    assert.equal(back.unknown.length, 0);
  }
});
