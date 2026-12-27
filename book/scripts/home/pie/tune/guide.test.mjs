import test from 'node:test';
import assert from 'node:assert/strict';
import { GUIDE, guideSays } from './guide.mjs';
import { PANE_IDS, paneSVG } from '../render/panes.mjs';
import { carryRecap } from './recap.mjs';

test('every guide note has both voices and a pane that draws', () => {
  for (const [id, note] of Object.entries(GUIDE)) {
    assert.ok(note.title && note.plain && note.wry, id);
    assert.notEqual(note.plain, note.wry, `${id}: the two voices are the same`);
    assert.ok(PANE_IDS.includes(note.pane), `${id}: no pane ${note.pane}`);
    const svg = paneSVG(note.pane);
    assert.match(svg, /^<svg[^>]+role="img"/);
    assert.doesNotMatch(svg, /undefined|NaN/, `${id}: the pane has a hole in it`);
  }
});

test('the guide speaks never, once, or once more, in the voice chosen, and remembers', () => {
  assert.equal(guideSays('knock', { mode: 'quiet' }), null);
  assert.equal(guideSays('knock', { mode: 'once', seen: { knock: 1 } }), null);
  assert.ok(guideSays('knock', { mode: 'along', seen: { knock: 1 } }));
  assert.equal(guideSays('knock', { mode: 'along', seen: { knock: 2 } }), null);
  assert.equal(guideSays('knock', { voice: 'wry' }).line, GUIDE.knock.wry);
  assert.equal(guideSays('nothing'), null);
});

test('no pane or note gives a mime a word, and panes keep their ids apart', () => {
  assert.doesNotMatch(paneSVG('mime'), /<text/);
  const a = paneSVG('knock'); const b = paneSVG('knock');
  assert.notEqual(a.match(/id="([^"]+)"/)[1], b.match(/id="([^"]+)"/)[1]);
});

test('a carry recap leads with what stood out, at most three lines, in either voice', () => {
  const counts = { satisfied: 4, tasteMet: 2, perfects: 1, bestCombo: 3, foils: 1, cleared: 6, wasted: 1, recipesMade: ['set_jam'], remembered: 1 };
  const plain = carryRecap(counts, { names: (id) => ({ set_jam: 'Bane-Set Boon Jam' })[id] });
  assert.equal(plain.top.length, 3);
  assert.ok(plain.all.length > 3);
  assert.ok(plain.top.some((l) => l.includes('Bane-Set Boon Jam')));
  const wry = carryRecap(counts, { voice: 'wry' });
  assert.notDeepEqual(wry.all, plain.all);
  assert.deepEqual(carryRecap({}).top, []);
  // How the pies were made, the squares filled and the hands it went through (sim/ways.mjs, sim/handoff.mjs).
  const made = carryRecap({ recipesMade: ['set_jam'], bestPie: 'slow tossed set jam in time', stamps: 2, grid: { made: 9, of: 25 }, passes: 2, cleanPasses: 1, asked: 1 }).all.join(' ');
  assert.match(made, /The best was a slow tossed set jam in time\./);
  assert.match(made, /2 new squares on the grid: 9 of 25\./);
  assert.match(made, /Handed on twice, once level\./);
  assert.match(made, /1 ticket answered exactly as asked\./);
  assert.match(carryRecap({ satisfied: 1 }).top[0], /^1 clown satisfied/);
});
