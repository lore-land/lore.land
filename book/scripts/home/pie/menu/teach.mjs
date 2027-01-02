// @ts-check
/**
 * pie/menu/teach.mjs — what Setup says about a choice.
 *
 * The drawer in pie-game.mjs paints this. The sentences live with the handles
 * (pie/tune/scene.mjs) so a shelf lean and its lesson cannot drift apart.
 * The play loop does not grow a second table.
 */
import { HANDLES, SHELVES, SHELF_GENRE, handleOf, sceneVector } from '../tune/scene.mjs';

/** @param {string} key @param {unknown} value @returns {string} */
export function teachLine(key, value) {
  return handleOf(key, value)?.teach || '';
}

/** @param {string} key @param {unknown} value @returns {string} */
export function nudgeLine(key, value) {
  return handleOf(key, value)?.nudge || '';
}

/**
 * The hands, as the touch rows currently have them.
 * @param {Record<string, unknown>} [view]
 * @returns {string}
 */
export function handsLine(view = {}) {
  return ['tap', 'doubleTap', 'swipeUp'].map((key) => handleOf(key, view[key])?.teach).filter(Boolean).join(' ');
}

/**
 * Where the explicit handles sit on the genre matrix.
 * Ties stay even: an untouched board does not pretend to have leaned.
 * @param {Record<string, unknown>} [view]
 * @param {Record<string, unknown>} [genre]
 * @returns {string}
 */
export function leanSentence(view = {}, genre = {}) {
  const v = sceneVector(view, genre);
  const best = Math.max(...SHELVES.map((shelf) => v[shelf]));
  const tops = SHELVES.filter((shelf) => v[shelf] === best);
  if (tops.length !== 1) {
    return 'The handles sit even on the five shelves, beside the genre dial. A carry is what tips a room.';
  }
  const shelf = tops[0];
  return `These handles lean ${shelf}, ${SHELF_GENRE[shelf]}, on the same shelves as the genre dial. A shelf that stays warm sets someone moving, and they will misread why.`;
}

/** The joke a choice unlocks, if it has one. @param {string} key @param {unknown} value */
export function jokeOf(key, value) {
  const handle = handleOf(key, value);
  if (!handle?.joke) return null;
  return { id: handle.joke, shelf: handle.shelf, teach: handle.teach, nudge: handle.nudge || '' };
}

/** Short in-world epigraph for each Setup tab so every settings group explains its role in the story. */
export const SECTION_NARRATIVE = Object.freeze({
  layouts: 'Choose your seat at the table: how wide the road runs, and where the book sits beside the carry.',
  story: 'Decide how the chapter walks with you — beside the lanes, painted onto the cobbles, or whispered overhead.',
  reading: 'Set the page the book’s words are on: the face, the air between lines, how long a caption waits for you.',
  board: 'Paint the road and choose its hour. Left to the book, the light comes from the passage you are carrying through.',
  cast: 'Nobody has said who carries it. Here is everyone the hat may settle on, and how crowded they will find the road.',
  tropes: 'One track winds through the story and the lanes. These are its crossings, as far as you have come along it.',
  trials: 'Things still being tried in the lanes. Each is yours to turn on, and says what it changes before you do.',
  kept: 'What you have caught and how, square by square, and whose clothes you have carried the pie in.',
  yours: 'Every choice here that is yours and not the book’s, each with its own way back.',
  practice: 'Everyone in the book is good at something. Practise beside them: each craft is theirs, each chapter dares you one thing.',
  music: 'Choose a score or try a preset. Your channel volumes stay put.',
  screen: 'Frame the glass for this window so nothing crowds the carrier or hides an incoming sill.',
  controls: 'Place the keys where your hands rest naturally; poise is easier when the reach is honest.',
  touch: 'Each tap and flick answers a different habit on the road: step, hop, or send a slice ahead.',
  cards: 'Keep the company close or quiet — cast portraits and almanac notes wait until you ask for them.',
  tuning: 'Adjust the grain of the physics and contrast without breaking canon; every dial stays on your device.',
  guide: 'How the five views trade width, height, timing, and prose — a map of the bench before you carry.'
});

const SHELF_CONSEQUENCE = Object.freeze({
  boon: 'warmth & open hospitality — the bakehouse leans generous, and neighbours offer more than asked.',
  bane: 'salt & sharp edges — Mr. BaneWAP’s dry ledger keeps the crust honest.',
  bone: 'craft & plain weight — the road tests balance and rewards quiet persistence.',
  bonk: 'bright knock & rhythm — glass, bells, and timing chime louder across the plaza.',
  honk: 'street brass & timing — Boof and the hallway players catch the swing before the pie does.'
});

/**
 * Translate the active settings board into a concise in-world narrative summary.
 * @param {{ view?: Record<string, unknown>, chapter?: number, layoutLabel?: string, genre?: Record<string, unknown>, lastKey?: string, lastValue?: unknown }} [opts]
 * @returns {{ headline: string, detail: string }}
 */
export function narrativeBoardSummary({ view = {}, chapter = 1, layoutLabel = '', genre = {}, lastKey = '', lastValue } = {}) {
  const v = sceneVector(view, genre);
  const best = Math.max(...SHELVES.map((shelf) => v[shelf]));
  const tops = SHELVES.filter((shelf) => v[shelf] === best);
  const seat = layoutLabel ? `${layoutLabel} seat` : 'Open bench';
  const voice = view.music === 'kinetic' ? 'Kinetic Grammar'
    : view.music === 'songs' ? 'Songs'
    : view.music === 'quiet' || view.music === 'off'
    ? 'silent room'
    : view.feel === 'jazz'
      ? (view.swing === 'deep' ? 'deep-pocket brass' : 'swung jazz')
      : 'folk-scored cadence';
  const headline = `Ch. ${chapter} · ${seat} · ${voice}`;
  const lastLesson = lastKey ? teachLine(lastKey, lastValue) : '';
  if (lastLesson) return { headline, detail: lastLesson };
  if (tops.length !== 1) {
    return {
      headline,
      detail: 'All five shelves sit even — your choices in the lanes will decide who speaks first.'
    };
  }
  const shelf = tops[0];
  return {
    headline,
    detail: `Leans ${shelf} (${SHELF_GENRE[shelf]}): ${SHELF_CONSEQUENCE[shelf]}`
  };
}

export { HANDLES };
