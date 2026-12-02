// @ts-check
/**
 * folio-value.mjs — transparent, formula-only folio pricing & reachability audit
 * (.spw/surfaces/projection.spw#next, PLAN.E#folio_value).
 *
 * Policy:
 *   - Working Seeds ask: $35 (`BASE_SEEDS_ASK`).
 *   - Reader play/stewardship measures (`%carried`, `%satisfied`, `%wonders`, `%held`, `%won_back`, `%foils`)
 *     move the ask strictly within `[-25%, +15%]`, rounded to whole dollars.
 *   - Every original records `%fulfill[p]` in `(0, 1]`: the published probability an original laminated/painted
 *     sheet can be fulfilled as-is (otherwise fulfilled as the maker's hand-interpretation of its inspirational
 *     process, or an archival print).
 *   - `auditPlayMeasures()` checks that a `%` bundle is a reachable site/game state so no crafted spell can
 *     claim impossible counts, and every quote renders as a plain-words breakdown + Spw receipt.
 */

export const BASE_SEEDS_ASK = 35;
export const MIN_DELTA_RATIO = -0.25;
export const MAX_DELTA_RATIO = 0.15;
export const MAX_CHAPTERS = 26;
export const MAX_WONDERS = 98;

/**
 * @typedef {object} PlayMeasures
 * @property {number} [carried]   chapters carried through (0..26)
 * @property {number} [satisfied] clowns satisfied across carries (>= 0)
 * @property {number} [wonders]   almanac wonders kept (0..98)
 * @property {number} [held]      chapters currently held by Mimes Against WAP (0..carried)
 * @property {number} [won_back]  chapters won back from Mimes Against WAP (>= 0)
 * @property {number} [foils]     times Mr. BaneWAP's off switch was thrown (>= 0)
 *
 * @typedef {object} FolioValuation
 * @property {string} id
 * @property {number} baseAsk
 * @property {number} ask
 * @property {number} deltaRatio
 * @property {number} deltaPercent
 * @property {number} fulfill
 * @property {string} fulfillMode
 * @property {boolean} reachable
 * @property {string[]} auditReasons
 * @property {string[]} terms
 * @property {string} spw
 */

/** @param {unknown} v */
const nonNegInt = (v) => (typeof v === 'number' && Number.isInteger(v) && v >= 0 ? v : 0);

/**
 * Verify that reported `%` play/stewardship measures correspond to a reachable state of Lore.Land.
 * @param {PlayMeasures | null | undefined} raw
 * @returns {{ reachable: boolean, clean: Required<PlayMeasures>, reasons: string[] }}
 */
export function auditPlayMeasures(raw) {
  const m = raw && typeof raw === 'object' ? raw : {};
  /** @type {string[]} */
  const reasons = [];
  /** @type {(key: keyof PlayMeasures, val: unknown) => number} */
  const checkInt = (key, val) => {
    if (val == null) return 0;
    const n = Number(val);
    if (!Number.isInteger(n) || n < 0) {
      reasons.push(`%${key} must be a whole non-negative count`);
      return 0;
    }
    return n;
  };

  const carried = checkInt('carried', m.carried);
  const satisfied = checkInt('satisfied', m.satisfied);
  const wonders = checkInt('wonders', m.wonders);
  const held = checkInt('held', m.held);
  const won_back = checkInt('won_back', m.won_back);
  const foils = checkInt('foils', m.foils);

  if (carried > MAX_CHAPTERS) reasons.push(`%carried (${carried}) exceeds the ${MAX_CHAPTERS} chambers in the book`);
  if (wonders > MAX_WONDERS) reasons.push(`%wonders (${wonders}) exceeds the ${MAX_WONDERS} wonders in the almanac`);
  if (held > carried) reasons.push(`%held (${held}) cannot exceed %carried (${carried})`);
  if (carried === 0 && (satisfied > 0 || won_back > 0 || foils > 0)) {
    reasons.push('lane counts (%satisfied, %won_back, %foils) require at least one carried leg (%carried >= 1)');
  }
  if (satisfied > carried * 250) reasons.push(`%satisfied (${satisfied}) exceeds a reachable leg ceiling`);
  if (foils > carried * 60) reasons.push(`%foils (${foils}) exceeds a reachable scheme ceiling`);

  return {
    reachable: reasons.length === 0,
    clean: { carried, satisfied, wonders, held, won_back, foils },
    reasons
  };
}

/**
 * Compute the published formula-only folio ask, bounded strictly to `[-25%, +15%]`.
 * If `auditPlayMeasures` finds unreachable counts, play adjustments zero out honestly until valid.
 *
 * @param {{
 *   id: string,
 *   baseAsk?: number,
 *   fulfill?: number,
 *   digital?: boolean,
 *   measures?: PlayMeasures | null
 * }} opts
 * @returns {FolioValuation}
 */
export function computeFolioAsk(opts) {
  const id = String(opts?.id || 'folio').replace(/[^a-z0-9_-]/gi, '_').toLowerCase();
  const baseAsk = typeof opts?.baseAsk === 'number' && opts.baseAsk > 0 ? opts.baseAsk : BASE_SEEDS_ASK;
  const fulfillRaw = typeof opts?.fulfill === 'number' && Number.isFinite(opts.fulfill) ? opts.fulfill : (opts?.digital ? 0.85 : 0.45);
  const fulfill = Math.max(0.05, Math.min(1, Number(fulfillRaw.toFixed(2))));

  const audit = auditPlayMeasures(opts?.measures);
  const m = audit.clean;
  /** @type {string[]} */
  const terms = [];
  let ratio = 0;

  if (audit.reachable) {
    // Reader care & stewardship lower the ask gently toward -25%:
    const carryTerm = -Math.min(0.10, m.carried * 0.008);
    if (carryTerm < 0) {
      ratio += carryTerm;
      terms.push(`${m.carried} carried ch. (${Math.round(carryTerm * 100)}%)`);
    }
    const wonderTerm = -Math.min(0.08, Math.floor(m.wonders / 4) * 0.01);
    if (wonderTerm < 0) {
      ratio += wonderTerm;
      terms.push(`${m.wonders} kept wonders (${Math.round(wonderTerm * 100)}%)`);
    }
    const careTerm = -Math.min(0.07, Math.floor(m.satisfied / 8) * 0.01 + m.won_back * 0.015 + Math.floor(m.foils / 3) * 0.01);
    if (careTerm < 0) {
      ratio += careTerm;
      terms.push(`lane care & foils (${Math.round(careTerm * 100)}%)`);
    }
    // Chapters currently held by Mimes Against WAP add a small dry-yard tariff (+2% each, up to +10%):
    const mawTerm = Math.min(0.10, m.held * 0.02);
    if (mawTerm > 0) {
      ratio += mawTerm;
      terms.push(`${m.held} mime-held ch. (+${Math.round(mawTerm * 100)}%)`);
    }
  } else {
    terms.push('unreachable play spell ignored (0%)');
  }

  // Scarce physical laminated originals (`fulfill < 0.5` and non-digital) carry up to +10% studio bench allowance:
  if (opts?.digital === false && fulfill < 0.5) {
    const benchTerm = Math.min(0.10, Number(((0.5 - fulfill) * 0.25).toFixed(3)));
    if (benchTerm > 0) {
      ratio += benchTerm;
      terms.push(`hand-laminated bench scarcity (+${Math.round(benchTerm * 100)}%)`);
    }
  }

  const clamped = Math.max(MIN_DELTA_RATIO, Math.min(MAX_DELTA_RATIO, ratio));
  const deltaPercent = Math.round(clamped * 100);
  const ask = Math.round(baseAsk * (1 + clamped));
  const fulfillMode = fulfill >= 0.75
    ? 'archival edition or original sheet'
    : fulfill >= 0.4
      ? 'seasoned original as-is when on the wall, else maker hand-interpretation'
      : 'rare bench original; usually fulfilled as maker hand-interpretation or print';

  const sign = deltaPercent > 0 ? `+${deltaPercent}%` : `${deltaPercent}%`;
  const spw = `@folio[${id}]{ $tier[seeds] %base[${baseAsk}] %fulfill[${fulfill}] %carried[${m.carried}] %wonders[${m.wonders}] %satisfied[${m.satisfied}] %held[${m.held}] =delta[${sign}] *ask[${ask}] }`;

  return {
    id,
    baseAsk,
    ask,
    deltaRatio: clamped,
    deltaPercent,
    fulfill,
    fulfillMode,
    reachable: audit.reachable,
    auditReasons: audit.reasons,
    terms: terms.length ? terms : ['working Seeds ask (0%)'],
    spw
  };
}
