// @ts-check
/**
 * substrate.test.mjs — what a table declares, something reads. Setup grows by adding a row or a dial to a table, and
 * nothing else complains when the other half is missing: an option with nothing to say about itself, a dial that
 * moves and changes nothing. The known gaps are listed here by name, so the list can only be shortened by wiring
 * one up, and lengthened only on purpose.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { SETUP, SETUP_GROUPS, SETUP_CHAPTERS } from '../../pie-frame.mjs';
import { TUNING_DOMAINS } from '../../../modules/pie-tuning.mjs';
import { HANDLES } from './scene.mjs';
import { LIVE_DIALS } from '../ui/setup-tabs.mjs';

const SCRIPTS = fileURLToPath(new URL('../../../', import.meta.url));
/* Files that declare, list or draw dials: naming one there is not reading it. */
const DECLARES = /(pie-tuning|ui\/setup|ui\/setup-tabs|ui\/workbench)\.mjs$|\.test\.mjs$|^tools\/|^vendor\//;
const sources = readdirSync(SCRIPTS, { recursive: true, encoding: 'utf8' })
  .filter((file) => file.endsWith('.mjs') && !DECLARES.test(file))
  .map((file) => readFileSync(SCRIPTS + file, 'utf8')).join('\n')
  // Setup both lists dials and hands a few to the sound: only a value taken from a domain counts there.
  + '\n' + [...readFileSync(SCRIPTS + 'home/pie/ui/setup.mjs', 'utf8').matchAll(/(?:domainTune\('\w+'\)|charTune)\.(\w+)/g)].map((m) => m[1]).join(' ');
const isRead = (/** @type {string} */ dial) => new RegExp(`\\b${dial}\\b`).test(sources);
const dials = Object.values(TUNING_DOMAINS).flatMap((domain) => Object.keys(domain.dials));

/* Declared on the tuning desk, read by nothing yet. Each is an open piece of design: wire it, or take it off. */
const UNREAD = [
  'voice_presence', 'haze_veil', 'chord_bloom', 'passage_pulse', 'value_echo', 'tension_depth', 'scheme_tempo', 'perspective_warp', 'banner_flourish', 'groove_level'
];

test('every declared dial has a reader, or is on the list of those still waiting', () => {
  assert.deepEqual(dials.filter((dial) => !isRead(dial)).sort(), [...UNREAD].sort());
});

test('Setup shows no dial that nothing reads', () => {
  Object.values(LIVE_DIALS).flat().forEach(([domain, dial]) => {
    assert.ok(dial in (/** @type {Record<string, any>} */ (TUNING_DOMAINS))[domain].dials, `${domain}.${dial} is not declared`);
    assert.ok(isRead(dial), `${domain}.${dial} is shown in Setup and read by nothing`);
  });
});

/* Rows whose options explain themselves, or are explained by their own section, and so keep no teaching lines. */
const UNTAUGHT = [
  'hold', 'fill', 'share', 'size', 'wide', 'pace', 'controlsAt', 'buttonsSwap', 'controlsSize', 'panels', 'cardPace', 'glow', 'motifCues', 'mix', 'panelsAt', 'storyAt', 'storyIn', 'storyMotion', 'storyLine', 'flowSize', 'caption', 'heightsShown', 'focusOnPlay'
];

test('every Setup row says what its options do, or is on the list of those that do not', () => {
  const untaught = SETUP.filter(([key, , options]) => options.some(([value]) => !(/** @type {Record<string, any>} */ (HANDLES))[key]?.[String(value)])).map(([key]) => key);
  assert.deepEqual(untaught.sort(), [...UNTAUGHT].sort());
});

test('every section of Setup belongs to exactly one chapter', () => {
  const placed = SETUP_CHAPTERS.flatMap(([, , , ids]) => ids);
  SETUP_GROUPS.forEach(([id]) => assert.equal(placed.filter((p) => p === id).length, 1, id));
});
