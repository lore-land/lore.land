// @ts-check
/**
 * audience-gate.mjs — the Household Key and the Late Table (.spw/surfaces/projection.spw, PLAN.E#audience_gate).
 *
 * Care, never commerce:
 *   - Every chapter, margin, and card on Lore.Land has a complete, clean PG trunk (`=audience[pg]`).
 *   - Late-table margin twins (`=audience[pg13]`: rhythm, warmth, and retrospective double meaning — never explicit,
 *     never altering canon events, never naming the withheld protagonist) open ONLY when BOTH:
 *       1. `lateTable === true` (answered the Book One threshold question), AND
 *       2. `household === 'open'` (set at the Binder's bench on the home page, optionally locked with a household word).
 *   - Incoming links (`?spell=`, `?audience=`, `#spw64=`) and Spw fluency can ONLY lower the visit's audience to `pg`,
 *     never raise it.
 */

import { CANON_REFUSALS } from '../../schema/book-types.mjs';

export const AUDIENCE_STORAGE_KEY = 'lore.audience.v1';
export const AUDIENCES = /** @type {const} */ (['pg', 'pg13']);
export const HOUSEHOLD_MODES = /** @type {const} */ (['pg', 'open']);

export const LATE_TABLE_QUESTION = 'What did Boof dig out of the warm furrow on the coldest morning of the year?';
const ACCEPTED_ANSWERS = new Set([
  'egg',
  'an egg',
  'the egg',
  'a warm egg',
  'warm egg',
  'the warm egg',
  'unnamed egg',
  'the unnamed egg'
]);

/**
 * @typedef {'pg' | 'pg13'} AudienceLevel
 * @typedef {'pg' | 'open'} HouseholdMode
 * @typedef {object} StoredAudience
 * @property {AudienceLevel} [level]
 * @property {boolean} [lateTable]
 * @property {HouseholdMode | null} [household]
 * @property {string | null} [lockHash]
 *
 * @typedef {object} ResolvedAudience
 * @property {AudienceLevel} level
 * @property {AudienceLevel} allowed
 * @property {boolean} lateTable
 * @property {HouseholdMode} household
 * @property {boolean} locked
 */

/**
 * Deterministic salted FNV-1a digest so a household steward's lock word is never stored in cleartext.
 * @param {string} word
 * @returns {string}
 */
export function hashHouseholdWord(word) {
  const clean = String(word || '').trim().toLowerCase().replace(/\s+/g, ' ');
  if (!clean) return '';
  const salted = `lore.household.v1:${clean}`;
  let h1 = 0x811c9dc5;
  let h2 = 0x01000193;
  for (let i = 0; i < salted.length; i += 1) {
    const code = salted.charCodeAt(i);
    h1 = Math.imul(h1 ^ code, 0x01000193) >>> 0;
    h2 = Math.imul(h2 ^ ((code << 3) | (code >>> 5)), 0x85ebca6b) >>> 0;
  }
  return `${h1.toString(16).padStart(8, '0')}${h2.toString(16).padStart(8, '0')}`;
}

/**
 * Check the in-world Book One threshold answer ("whoever holds the book answers easily").
 * @param {string} answer
 * @returns {boolean}
 */
export function checkLateTableAnswer(answer) {
  const norm = String(answer || '')
    .trim()
    .toLowerCase()
    .replace(/[.!?,;:'"“”‘’]+/g, '')
    .replace(/\s+/g, ' ');
  return ACCEPTED_ANSWERS.has(norm);
}

/**
 * Pure audience resolver: computes `allowed` and active `level` from stored household state and any visit downgrade.
 * A visit override (`visitLevel`) can ONLY lower `level` to `'pg'`, never raise it above `allowed`.
 * @param {StoredAudience | null | undefined} stored
 * @param {{ level?: string | null } | null | undefined} [visit]
 * @returns {ResolvedAudience}
 */
export function resolveAudienceState(stored, visit = null) {
  const s = stored && typeof stored === 'object' ? stored : {};
  /** @type {HouseholdMode} */
  const household = s.household === 'open' ? 'open' : 'pg';
  const lateTable = Boolean(s.lateTable);
  /** @type {AudienceLevel} */
  const allowed = lateTable && household === 'open' ? 'pg13' : 'pg';
  const visitLevel = visit?.level === 'pg' ? 'pg' : null;
  /** @type {AudienceLevel} */
  const wanted = visitLevel || (s.level === 'pg13' ? 'pg13' : 'pg');
  /** @type {AudienceLevel} */
  const level = AUDIENCES.indexOf(wanted) <= AUDIENCES.indexOf(allowed) ? wanted : allowed;
  return {
    level,
    allowed,
    lateTable,
    household,
    locked: Boolean(s.lockHash)
  };
}

/**
 * Apply a household or late-table transition at the Binder's bench.
 * When locked with a household word, changing `household` or clearing the lock requires the matching `word`.
 *
 * @param {StoredAudience | null | undefined} current
 * @param {{
 *   type: 'set_pg' | 'open_household' | 'answer_late_table' | 'set_level' | 'set_lock' | 'clear_lock',
 *   word?: string,
 *   answer?: string,
 *   level?: AudienceLevel
 * }} action
 * @returns {{ ok: boolean, state: StoredAudience, reason: string }}
 */
export function mutateHouseholdKey(current, action) {
  const prev = current && typeof current === 'object' ? { ...current } : {};
  const lockHash = prev.lockHash || null;
  const wordHash = action.word ? hashHouseholdWord(action.word) : '';
  const authorized = !lockHash || (wordHash !== '' && wordHash === lockHash);

  switch (action.type) {
    case 'set_pg': {
      // Lowering to PG for shared/family reading is ALWAYS allowed immediately; if locked, the lock stays on PG.
      return {
        ok: true,
        state: {
          ...prev,
          household: 'pg',
          level: 'pg'
        },
        reason: 'Kept on the shared PG trunk for reading aloud.'
      };
    }
    case 'open_household': {
      if (!authorized) {
        return { ok: false, state: prev, reason: 'Enter the household word to open the late-table latch.' };
      }
      const nextLate = Boolean(prev.lateTable);
      return {
        ok: true,
        state: {
          ...prev,
          household: 'open',
          level: nextLate ? 'pg13' : 'pg'
        },
        reason: nextLate
          ? 'The household key is open, and the late-table margin doors may be stepped through.'
          : 'The household key allows the late table once the Book One question is answered.'
      };
    }
    case 'answer_late_table': {
      if (!checkLateTableAnswer(action.answer || '')) {
        return {
          ok: false,
          state: prev,
          reason: 'That is not what Boof dug from the warm furrow in Chapter One.'
        };
      }
      const open = prev.household === 'open';
      return {
        ok: true,
        state: {
          ...prev,
          lateTable: true,
          level: open ? 'pg13' : 'pg'
        },
        reason: open
          ? 'The late table recognizes your copy. Marked margin doors now offer their second step.'
          : 'The late table recognizes your copy; open the household key whenever adults have the bench.'
      };
    }
    case 'set_level': {
      const target = action.level === 'pg13' ? 'pg13' : 'pg';
      if (target === 'pg13' && (!prev.lateTable || prev.household !== 'open')) {
        return {
          ok: false,
          state: prev,
          reason: 'Both the household key and the Book One question are needed before opening late-table notes.'
        };
      }
      return {
        ok: true,
        state: { ...prev, level: target },
        reason: target === 'pg13' ? 'Late-table margin doors are offered.' : 'Reading on the shared PG trunk.'
      };
    }
    case 'set_lock': {
      if (!authorized) {
        return { ok: false, state: prev, reason: 'Enter the current household word before replacing it.' };
      }
      const nextHash = hashHouseholdWord(action.word || '');
      if (!nextHash || String(action.word || '').trim().length < 3) {
        return { ok: false, state: prev, reason: 'Choose a household word of at least three letters.' };
      }
      return {
        ok: true,
        state: {
          ...prev,
          household: prev.household === 'open' ? 'open' : 'pg',
          lockHash: nextHash
        },
        reason: 'Locked with your household word. Only someone with that word can raise this copy above PG.'
      };
    }
    case 'clear_lock': {
      if (!authorized) {
        return { ok: false, state: prev, reason: 'That word does not match the household lock.' };
      }
      const next = { ...prev };
      delete next.lockHash;
      return {
        ok: true,
        state: next,
        reason: 'Household lock cleared on this browser.'
      };
    }
    default:
      return { ok: false, state: prev, reason: 'Unknown household key action.' };
  }
}

/**
 * Validate a reference entry that carries an optional `late` (`=audience[pg13]`) twin.
 * Used by `book-check.mjs` so every adult-leaning margin note is guaranteed a clean PG twin,
 * a deliberate two-step door label, and zero canon violations.
 *
 * @param {{ id?: string, note?: string, late?: { notice?: string, door?: string, text?: string } }} entry
 * @returns {string[]}
 */
export function checkLateTwin(entry) {
  /** @type {string[]} */
  const problems = [];
  if (!entry || !entry.late) return problems;
  const id = entry.id || '?';
  if (typeof entry.note !== 'string' || !entry.note.trim()) {
    problems.push(`ref ${id}: a =audience[pg13] late twin requires a non-empty canonical PG note`);
  }
  const { door, text, notice } = entry.late;
  if (typeof door !== 'string' || door.trim().length < 4) {
    problems.push(`ref ${id}: late.door must name a deliberate step-through latch`);
  }
  if (typeof text !== 'string' || text.trim().length < 12) {
    problems.push(`ref ${id}: late.text must provide the late-table margin reading`);
  }
  if (notice != null && !['reread', 'kept', 'late'].includes(notice)) {
    problems.push(`ref ${id}: late.notice must be reread | kept | late`);
  }
  const combined = `${door || ''} ${text || ''}`;
  for (const refusal of CANON_REFUSALS) {
    const match = combined.match(refusal.pattern);
    if (match) problems.push(`ref ${id} late: "${match[0]}" — ${refusal.why}`);
  }
  return problems;
}
