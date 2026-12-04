// @ts-check
/**
 * pie/game-sources.mjs — the files the game's own code lives in, for the tests and checks that read it as text
 * (an event the heart answers is raised somewhere; a moment is met somewhere; no challenge dial is read around
 * challenge.mjs). Node only: the browser never imports this file.
 *
 * pie-game.mjs is the composition root. The closure modules were moved out of it on 2026-12-04 without changing
 * behaviour, and the run modules (garden, practice) were already separate. A new module that raises events or meets
 * moments belongs in this list.
 */
import { readFileSync } from 'node:fs';

/** Paths relative to book/scripts/home/. */
export const GAME_SOURCES = Object.freeze([
  'pie-game.mjs',
  'pie/ui/flows.mjs',
  'pie/sim/rows-run.mjs',
  'pie/sim/recipes-run.mjs',
  'pie/sim/stepping.mjs',
  'pie/sim/berries-run.mjs',
  'pie/sim/garden-run.mjs',
  'pie/sim/practice-run.mjs'
]);

/** The game's code as one text, for checks that ask whether something is said anywhere in it. */
export function readGameSource() {
  return GAME_SOURCES.map((path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8')).join('\n');
}
