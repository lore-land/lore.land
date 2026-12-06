// @ts-check
/**
 * pie/sim/hard-way.mjs — a chapter's authored hard way: maneuver verbs played in time with its hidden rhythm.
 *
 * Verbs: `<` step left, `>` step right, `^` hop, `*` throw, `~` climb, `.` held rest.
 * Finding a chapter's way unlocks that chapter's hard-way pace curve (+2 tension, capped at 9).
 * Pure: the game passes maneuvers and timing; this module tracks progress and near-misses.
 */

export const WAY_STORE_KEY = 'lore.pie.ways.v1';

/** @typedef {'<' | '>' | '^' | '*' | '~' | '.'} WayVerb */
export const WAY_VERBS = Object.freeze(/** @type {const} */ (['<', '>', '^', '*', '~', '.']));

/**
 * Map a carrier maneuver to its hard-way verb sigil.
 * @param {string} action
 * @param {{ dir?: number }} [opts]
 * @returns {WayVerb | null}
 */
export function verbOfManeuver(action, { dir = 0 } = {}) {
  switch (action) {
    case 'left': return '<';
    case 'right': return '>';
    case 'step': return dir < 0 ? '<' : dir > 0 ? '>' : null;
    case 'hop': return '^';
    case 'throw': return '*';
    case 'climb': return '~';
    case 'rest': return '.';
    default: return null;
  }
}

/**
 * Raise a chapter's `~pace` curve by +2 (capped at 9) when taken the hard way.
 * @param {readonly number[] | null | undefined} pace
 * @returns {number[]}
 */
export function hardWayPaceCurve(pace) {
  if (!Array.isArray(pace) || !pace.length) return [5, 6, 7, 8, 9];
  return pace.map((v) => Math.min(9, Math.max(0, (Number(v) || 0) + 2)));
}

/**
 * Create a per-room tracker for a chapter's authored `~way` verb sequence.
 * A move on the expected verb in time advances the cursor; the right verb played loose
 * leaves a near-miss label (`~way: k of n`) so the player hears how close they came.
 * @param {readonly string[] | null | undefined} wayVerbs
 */
export function createWayTracker(wayVerbs) {
  const verbs = Array.isArray(wayVerbs) ? wayVerbs.filter((v) => WAY_VERBS.includes(/** @type {WayVerb} */ (v))) : [];
  let cursor = 0;
  let found = false;
  return {
    total: verbs.length,
    verbs: Object.freeze([...verbs]),
    reset() { cursor = 0; },
    status() { return { progress: cursor, total: verbs.length, found, next: verbs[cursor] ?? null }; },
    /**
     * Record a verb attempt on a rhythm hit.
     * @param {string | null} verb
     * @param {{ inTime?: boolean }} [opts]
     */
    record(verb, { inTime = true } = {}) {
      if (!verbs.length || !verb) {
        return { matched: false, nearMiss: false, progress: cursor, total: verbs.length, completed: false, label: '' };
      }
      const expected = verbs[cursor];
      if (verb !== expected) {
        const restart = verb === verbs[0] && inTime ? 1 : 0;
        cursor = restart;
        return { matched: restart > 0, nearMiss: false, progress: cursor, total: verbs.length, completed: false, label: '' };
      }
      if (!inTime) {
        const near = cursor + 1;
        cursor = 0;
        return { matched: false, nearMiss: true, progress: near, total: verbs.length, completed: false, label: `~way: ${near} of ${verbs.length}` };
      }
      cursor += 1;
      if (cursor >= verbs.length) {
        const firstTime = !found;
        found = true;
        cursor = 0;
        return { matched: true, nearMiss: false, progress: verbs.length, total: verbs.length, completed: firstTime, label: `~way: ${verbs.length} of ${verbs.length}` };
      }
      return { matched: true, nearMiss: false, progress: cursor, total: verbs.length, completed: false, label: '' };
    }
  };
}

/** Read found chapter ways from storage (host-neutral if localStorage is absent). @returns {Record<string, { found: string }>} */
export function readFoundWays() {
  try {
    return JSON.parse(globalThis.localStorage?.getItem(WAY_STORE_KEY) || '{}') || {};
  } catch {
    return {};
  }
}

/** Persist a newly found chapter way. Returns true when newly kept. @param {number} chapter */
export function keepFoundWay(chapter) {
  const key = String(Math.max(1, Math.floor(Number(chapter) || 1)));
  try {
    const all = readFoundWays();
    if (all[key]) return false;
    all[key] = { found: new Date().toISOString().slice(0, 10) };
    globalThis.localStorage?.setItem(WAY_STORE_KEY, JSON.stringify(all));
    return true;
  } catch {
    return false;
  }
}
