// @ts-check
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { HOUR_AT, HOUR_KEYS, HOUR_MODES, hourFor, hourModeOf, hourName, hourOfClock, hourOfLight, hourWash } from './hour.mjs';

test('a light line names its hour by the first hour word in it', () => {
  assert.equal(hourOfLight('first grey dawn over a frost-white field; the only warm light a seam in a berry')?.word, 'dawn');
  // Dusk with lanterns in it is dusk: the earliest word decides.
  assert.equal(hourOfLight('deep blue dusk; every lantern along the winding alleys glows')?.word, 'dusk');
  assert.equal(hourOfLight('the glare of a hundred lanterns falls away')?.word, 'twilight');
  assert.equal(hourOfLight('hard honest noon on the open square')?.at, HOUR_AT.noon);
  assert.equal(hourOfLight('faint gold light filtered through damp spiderwebs'), null);
  assert.equal(hourOfLight(''), null);
});

test('a storm is weather over an hour, and an hour of its own when the line names no other', () => {
  const split = hourOfLight('crosswind storm-light, gold seams in the grain');
  assert.equal(split?.storm, true);
  const dusk = hourOfLight('dusk settling; storm clouds parting to reveal a single bright star');
  assert.deepEqual([dusk?.word, dusk?.storm], ['dusk', true]);
});

test('every light line in the book reads as an hour or as none, and most name one', () => {
  const dir = new URL('../../../../content/chapters/', import.meta.url);
  let lines = 0;
  let named = 0;
  readdirSync(dir).filter((f) => /^\d\d\.json$/.test(f)).forEach((file) => {
    const chapter = JSON.parse(readFileSync(new URL(file, dir), 'utf8'));
    (chapter.sections || []).forEach((/** @type {{ scene?: { light?: string } }} */ section) => {
      if (!section.scene?.light) return;
      lines += 1;
      const read = hourOfLight(section.scene.light);
      if (read) { named += 1; assert.ok(read.at >= 0 && read.at <= 1, `${file}: ${section.scene.light}`); }
    });
  });
  assert.ok(lines > 40, `only ${lines} light lines found`);
  assert.ok(named / lines > 0.8, `only ${named} of ${lines} light lines name an hour`);
});

test('the hour comes from where Setup says, and a place alone has none', () => {
  assert.equal(hourFor('place', { progress: 0.5 }), null);
  assert.equal(hourFor('night')?.at, 1);
  const opening = hourFor('arc', { progress: 0 });
  assert.ok(opening && opening.at < 0.05);
  assert.equal(hourFor('arc', { progress: 1 })?.at, 1);
  // By the passage: the sketch's hour, else the last one that stood, else none yet.
  assert.equal(hourFor('passage', { light: { at: 0.7, storm: false, word: 'dusk' } })?.at, 0.7);
  assert.equal(hourFor('passage', { light: null, last: 0.36 })?.at, 0.36);
  assert.equal(hourFor('passage', { light: null, last: null }), null);
  // The clock is asked for without a Date. That is an omitted argument, not a throw.
  const noon = hourFor('clock', { now: new Date(2026, 11, 2, 12, 0) });
  assert.equal(hourName(noon?.at ?? -1), 'noon');
  const unnamed = hourFor('clock');
  assert.ok(unnamed && unnamed.at >= 0 && unnamed.at <= 1);
});

test('a stored choice that the sheet does not offer is the place’s own light', () => {
  assert.equal(hourModeOf('passage'), 'passage');
  assert.equal(hourModeOf('morning'), 'place');
  assert.equal(hourModeOf('twilight'), 'place');
  assert.equal(hourModeOf('day'), 'place');
  assert.equal(hourModeOf(null), 'place');
  assert.equal(hourFor(hourModeOf('morning')), null);
  HOUR_MODES.forEach((mode) => assert.equal(hourModeOf(mode), mode));
});

test('the reader\'s clock maps onto the day, and stays inside it', () => {
  for (let h = 0; h < 24; h += 0.5) {
    const at = hourOfClock(new Date(2026, 11, 2, Math.floor(h), (h % 1) * 60));
    assert.ok(at >= 0 && at <= 1, `hour ${h} gave ${at}`);
  }
  assert.equal(hourName(hourOfClock(new Date(2026, 11, 2, 12, 0))), 'noon');
  assert.equal(hourName(hourOfClock(new Date(2026, 11, 2, 2, 0))), 'night');
  assert.equal(hourName(hourOfClock(new Date(2026, 11, 2, 18, 0))), 'dusk');
});

test('the wash is shallow at the foot, lights its lamps by evening, and trades the sun for a moon', () => {
  for (let at = 0; at <= 1.0001; at += 0.05) {
    const wash = hourWash(at);
    const foot = wash.bottom.reduce((sum, [, w]) => sum + w, 0);
    const head = wash.top.reduce((sum, [, w]) => sum + w, 0);
    assert.ok(foot <= 0.3, `the foot leans ${foot} at ${at}: the carrier stands there`);
    assert.ok(head <= 0.5, `the top leans ${head} at ${at}`);
    assert.ok(wash.disc.y >= 0 && wash.disc.y <= 1 && wash.disc.x >= 0 && wash.disc.x <= 1);
  }
  assert.equal(hourWash(HOUR_AT.noon).lamps, 0);
  assert.equal(hourWash(1).lamps, 1);
  assert.ok(hourWash(HOUR_AT.noon).disc.sun === 1 && hourWash(HOUR_AT.noon).disc.moon === 0);
  assert.ok(hourWash(1).disc.sun === 0 && hourWash(1).disc.moon === 1);
  assert.ok(hourWash(HOUR_AT.noon).disc.y < hourWash(HOUR_AT.dawn).disc.y, 'the sun stands higher at noon than at dawn');
  assert.equal(HOUR_KEYS[HOUR_KEYS.length - 1].at, 1);
});

test('weather that names no hour holds the hour, a lamp is not midnight, and a likeness is not weather', () => {
  const squall = hourOfLight('crosswind storm-light, gold seams in the grain');
  assert.deepEqual([squall?.at, squall?.storm], [null, true]);
  assert.deepEqual(hourFor('passage', { light: squall, last: HOUR_AT.dawn }), { at: HOUR_AT.dawn, storm: true });
  assert.equal(hourFor('passage', { light: squall, last: null }), null);
  assert.equal(hourOfLight('lamplight on paper; gold rift')?.at, HOUR_AT.twilight);
  assert.equal(hourOfLight('night shelves; gold through the cracked shell-door')?.at, HOUR_AT.night);
  assert.equal(hourOfLight('gold lines of load-light running the wood grain like lightning frozen in amber'), null);
});
