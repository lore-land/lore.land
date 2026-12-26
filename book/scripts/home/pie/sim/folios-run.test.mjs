import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { initFoliosRun } from './folios-run.mjs';

const data = JSON.parse(readFileSync(new URL('../../../../content/world/worktable.json', import.meta.url), 'utf8'));
const LANE_W = 72;
const press = async ({ folios = 'press', mimes = true, kept, x = 180, safe = 2 } = {}) => {
  const run = { chapter: 6, x, y: 468, t: 3, wobble: 0.5, aura: 0.5, things: [], tags: [] };
  const record = { folios: kept };
  const toasts = [];
  const game = initFoliosRun({
    getRun: () => run, getRecord: () => record, setting: () => folios, allowed: () => mimes, keep() {}, guide() {}, say() {},
    showToast: (...a) => toasts.push(a), spawnRing() {}, sfx() {}, getColors: () => ({}), rand: (a) => a, LANES: 5, LANE_W, escapeText: (s) => s, load: async () => data
  });
  game.beginLeg();
  await new Promise((r) => setTimeout(r));
  const took = game.takesRow({ at: 0.6, calm: false, makeThing: (kind, lane) => ({ kind, lane, x: lane * LANE_W + 36, y: 0 }), safe });
  const pane = run.things.find((t) => t.kind === 'mimewall');
  return { run, record, toasts, game, took, pane, mime: run.things.find((t) => t.kind === 'mime') };
};

test('the press takes a row of its own, never the way through, and warmth is a step from it', async () => {
  for (let safe = 0; safe < 5; safe += 1) {
    const { took, pane, mime } = await press({ safe });
    assert.ok(took);
    assert.ok(pane.lane !== safe && mime.lane !== safe && Math.abs(pane.lane - mime.lane) === 1);
    assert.ok(Math.abs(pane.lane - safe) <= 1, `safe ${safe}, pane ${pane.lane}`);
  }
  assert.equal((await press({ folios: 'off' })).took, false);
  assert.equal((await press({ mimes: false })).took, false, 'only where mimes are');
});

test('a warm pie by in the next lane sets the page clear, and says why it is here', async () => {
  const { run, record, toasts, game, pane } = await press();
  game.pass(pane);
  assert.equal(pane.set, undefined, 'not until it comes level');
  pane.y = 480; run.x = pane.x + LANE_W;
  game.pass(pane); game.pass(pane);
  assert.equal(record.folios[pane.folio.id], 'clear');
  assert.equal(record.folioLast, pane.folio.id);
  assert.ok(run.wobble < 0.5 && run.aura > 0.5);
  assert.equal(toasts.length, 1);
  assert.ok(toasts[0][1].startsWith(pane.folio.because));
  assert.ok(toasts[0][6].includes('https://spwashi.com/'), 'the picture comes from where it was made');
});

test('from further off it sets cloudy, and a clear one is never clouded', async () => {
  const far = await press({ safe: 0 });
  far.pane.y = 480; far.run.x = far.pane.x + LANE_W * 3;
  far.game.pass(far.pane);
  assert.equal(far.record.folios[far.pane.folio.id], 'cloudy');
  assert.equal(far.run.wobble, 0.5);
  const all = Object.fromEntries(data.pieces.map((p) => [p.id, 'clear']));
  const again = await press({ kept: all });
  again.pane.y = 480; again.run.x = again.pane.x + LANE_W * 3;
  again.game.pass(again.pane);
  assert.equal(again.record.folios[again.pane.folio.id], 'clear');
});

test('a broken pane presses nothing', async () => {
  const { record, run, game, pane } = await press();
  pane.wapped = true; pane.y = 480; run.x = pane.x + LANE_W;
  game.pass(pane);
  assert.equal(record.folios, undefined);
});
