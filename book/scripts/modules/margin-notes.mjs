// @ts-check
/**
 * margin-notes.mjs — Spw cant note-passing & the six-word hospitality grammar (#spw64=).
 *
 * People learn a notation to pass a note in plain sight, belong to who was there, and hand
 * someone a working recipe without an account or a server log (.spw/surfaces/hospitality.spw).
 *
 * The six hospitality capabilities:
 *   ~intro        arrive at a threshold without a dossier
 *   &cosign       two witnesses backing a line without merging voices
 *   *voucher      one unpriced turn, slice, or seat handed across a table
 *   {room}        bounded scope with declared air
 *   @watch        quiet witness: sitting beside counts without performing
 *   !<door_out>   graceful exit with zero penalty (!plain, keeping what you found)
 *
 * Guardrails:
 *   - Purely client-side (`#spw64=` via `spw-portable.mjs`); zero network calls, works offline.
 *   - Never unlocks `=audience[pg13]` (strips/ignores any `=audience[pg13]` token).
 *   - Refuses canon refusals (`WAPboy`, cardinal compass points, `wages`) and `HELD` names.
 */

import { encodeSpwFragment, decodeSpwFragment } from './spw-portable.mjs';
import { CANON_REFUSALS } from '../../schema/book-types.mjs';

export const MAX_SLIP_LENGTH = 220;
const HELD_WORDS = /\bwap\s*-?\s*boy\b|\bwabo\b|\bdregg\b/i;

export const HOSPITALITY_MOVES = Object.freeze([
  { id: 'intro', spw: '~intro[threshold]{ warm_furrow }', label: '~intro', gloss: 'Arrive at the threshold without a dossier.' },
  { id: 'cosign', spw: '&cosign[bench]{ @boof & @reader }', label: '&cosign', gloss: 'Back a neighbour’s line without taking over their voice.' },
  { id: 'voucher', spw: '*voucher[boneberry]{ %fee[0] }(hearth)<gift>', label: '*voucher', gloss: 'Hand across one unpriced boneberry or seat at the table.' },
  { id: 'room', spw: '.{quiet_room}[lamp]{ !plain[carries] }', label: '{room}', gloss: 'Set a bounded room with calm lamplight and no game lean.' },
  { id: 'watch', spw: '@watch[two_dots]{ %words[0] }', label: '@watch', gloss: 'Keep quiet company beside the work; no speech needed.' },
  { id: 'door_out', spw: '!<door_out>[unclasped]{ *kept }', label: '!<door_out>', gloss: 'Leave the room cleanly at any moment, keeping what you found.' }
]);

/**
 * Validate and sanitize a one-line Spw margin slip before encoding or displaying it.
 * @param {string} raw
 * @returns {{ ok: boolean, spw: string, roles: string[], reason?: string }}
 */
export function inspectMarginSlip(raw) {
  const spw = String(raw || '').replace(/[\r\n]+/g, ' ').trim();
  if (!spw) return { ok: false, spw: '', roles: [], reason: 'Write or choose a short line of Spw first.' };
  if (spw.length > MAX_SLIP_LENGTH) {
    return { ok: false, spw: '', roles: [], reason: `Keep a margin slip to ${MAX_SLIP_LENGTH} characters or fewer.` };
  }
  if (/=audience\s*\[\s*pg13\s*\]/i.test(spw)) {
    return { ok: false, spw: '', roles: [], reason: 'A margin slip cannot raise the audience gate; only the household key does.' };
  }
  if (HELD_WORDS.test(spw)) {
    return { ok: false, spw: '', roles: [], reason: 'The land keeps that name unspelled.' };
  }
  for (const refusal of CANON_REFUSALS) {
    if (refusal.pattern.test(spw)) {
      return { ok: false, spw: '', roles: [], reason: refusal.why };
    }
  }
  // Require at least one Spw operator or balanced bracket pair so arbitrary prose chat isn't disguised as cant.
  const hasSigil = /[~#?!*&@^.%$=]/.test(spw);
  const hasBraces = /(\[[^\]]*\]|\{[^{}]*\}|\([^()]*\)|<[^<>]*>)/.test(spw);
  if (!hasSigil && !hasBraces) {
    return { ok: false, spw: '', roles: [], reason: 'Mark the slip with at least one Spw sigil (~ & * @ ! ?) or bracket pair.' };
  }

  /** @type {string[]} */
  const roles = [];
  if (/~\s*intro\b/.test(spw)) roles.push('intro: threshold welcome');
  if (/&\s*cosign\b/.test(spw)) roles.push('cosign: shared witness');
  if (/\*\s*voucher\b/.test(spw)) roles.push('voucher: unpriced gift');
  if (/\{[^{}]*\}/.test(spw)) roles.push('room: bounded scope');
  if (/@\s*watch\b/.test(spw)) roles.push('watch: quiet company');
  if (/!\s*<\s*door_out\s*>|!\s*door_out\b|!plain\b/.test(spw)) roles.push('door out: clean exit');
  if (!roles.length) {
    if (spw.includes('~')) roles.push('~ potential');
    if (spw.includes('*')) roles.push('* value kept');
    if (spw.includes('#')) roles.push('# margin mark');
    if (spw.includes('%')) roles.push('% measured remainder');
  }
  return { ok: true, spw, roles };
}

/**
 * Build a `#spw64=` URL carrying a validated margin slip on the given chapter/page URL.
 * @param {string} rawSpw
 * @param {string} [baseHref]
 * @returns {{ ok: boolean, url: string, spw: string, roles: string[], reason?: string }}
 */
export function buildMarginSlipUrl(rawSpw, baseHref = 'https://lore.land/book/chapter/01/') {
  const checked = inspectMarginSlip(rawSpw);
  if (!checked.ok) return { ok: false, url: '', spw: '', roles: [], reason: checked.reason };
  const cleanBase = String(baseHref || '').split('#')[0];
  return {
    ok: true,
    url: `${cleanBase}${encodeSpwFragment(checked.spw)}`,
    spw: checked.spw,
    roles: checked.roles
  };
}

/**
 * Read an incoming `#spw64=` margin slip from a URL or hash, validating it against all cant guards.
 * @param {string} [hashOrUrl]
 * @returns {{ spw: string, roles: string[] } | null}
 */
export function readIncomingMarginSlip(hashOrUrl) {
  const decoded = decodeSpwFragment(hashOrUrl);
  if (!decoded) return null;
  const checked = inspectMarginSlip(decoded);
  return checked.ok ? { spw: checked.spw, roles: checked.roles } : null;
}

/** @param {string} tag @param {Record<string, any>} [attrs] @param {...any} kids */
function el(tag, attrs = {}, ...kids) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v == null || v === false) continue;
    if (k === 'className') node.className = v;
    else if (k === 'text') node.textContent = String(v);
    else node.setAttribute(k, v === true ? '' : String(v));
  }
  for (const kid of kids.flat()) {
    if (kid != null && kid !== false) node.append(kid);
  }
  return node;
}

/**
 * Mount the incoming `#spw64=` margin slip banner (if present in `location.hash`) and the
 * colophon "Pass a margin slip" composer on chapter pages.
 * @param {{ chapterData?: { chapterNumber?: number, title?: string }, announce?: (msg: string) => void }} [options]
 * @returns {() => void}
 */
export function initMarginNotes(options = {}) {
  if (typeof document === 'undefined' || typeof window === 'undefined') return () => {};
  const main = document.getElementById('chapter-content') || document.querySelector('main.chapter');
  if (!main) return () => {};

  /** @type {HTMLElement[]} */
  const mounted = [];

  const renderIncoming = () => {
    const existing = main.querySelector('.margin-slip-incoming');
    if (existing) existing.remove();
    const slip = readIncomingMarginSlip(window.location.hash);
    if (!slip) return;
    const decodedBox = el('p', { className: 'margin-slip-gloss', hidden: true, text: `Read in the cant — ${slip.roles.join(' · ')}.` });
    const turnBtn = el('button', { type: 'button', className: 'margin-slip-turn', 'aria-expanded': 'false', text: 'Read the marks' });
    turnBtn.addEventListener('click', () => {
      const open = decodedBox.hidden;
      decodedBox.hidden = !open;
      turnBtn.setAttribute('aria-expanded', String(open));
      turnBtn.textContent = open ? 'Fold the marks' : 'Read the marks';
    });
    const clearBtn = el('button', { type: 'button', className: 'margin-slip-clear', text: 'Put slip away' });
    clearBtn.addEventListener('click', () => {
      try { history.replaceState(null, '', window.location.pathname + window.location.search); } catch { /* fine */ }
      banner.remove();
    });
    const banner = el('aside', { className: 'margin-slip-incoming', 'aria-label': 'A margin slip passed in Spw' },
      el('p', { className: 'margin-slip-kicker', text: 'Passed in the margin · Spw slip' }),
      el('code', { className: 'margin-slip-code', text: slip.spw }),
      el('div', { className: 'margin-slip-actions' }, turnBtn, clearBtn),
      decodedBox
    );
    const head = main.querySelector('.chapter-head');
    if (head) head.insertAdjacentElement('afterend', banner);
    else main.prepend(banner);
    mounted.push(banner);
  };

  renderIncoming();
  const onHash = () => renderIncoming();
  window.addEventListener('hashchange', onHash);

  const colophon = main.querySelector('.chapter-colophon') || document.querySelector('.chapter-colophon');
  if (colophon) {
    const input = /** @type {HTMLInputElement} */ (el('input', {
      type: 'text',
      className: 'margin-slip-input',
      maxLength: String(MAX_SLIP_LENGTH),
      value: HOSPITALITY_MOVES[2].spw,
      'aria-label': 'One line of Spw to pass in the margin'
    }));
    const status = el('p', { className: 'margin-slip-status', role: 'status', text: HOSPITALITY_MOVES[2].gloss });
    const chips = el('div', { className: 'margin-slip-chips', role: 'group', 'aria-label': 'Six hospitality moves' },
      ...HOSPITALITY_MOVES.map((move) => {
        const btn = el('button', { type: 'button', className: 'margin-slip-chip', text: move.label, title: move.gloss });
        btn.addEventListener('click', () => {
          input.value = move.spw;
          status.textContent = `${move.label} — ${move.gloss}`;
        });
        return btn;
      })
    );
    const copyBtn = el('button', { type: 'button', className: 'margin-slip-copy', text: 'Copy slip link' });
    copyBtn.addEventListener('click', async () => {
      const built = buildMarginSlipUrl(input.value, window.location.href);
      if (!built.ok) {
        status.textContent = built.reason || 'Could not read that slip.';
        return;
      }
      try {
        await navigator.clipboard.writeText(built.url);
        status.textContent = `Copied (${built.roles.join(' · ')}). Stays in the #spw64= fragment — never sent to a server, and never raises the audience gate.`;
        options.announce?.('Margin slip link copied.');
      } catch {
        status.textContent = built.url;
      }
    });
    const drawer = el('details', { className: 'margin-slip-drawer' },
      el('summary', { text: 'Pass a margin slip in Spw' }),
      el('div', { className: 'margin-slip-body' },
        el('p', { className: 'margin-slip-lede', text: 'Leave one line of the book’s notation in a link for someone else to unfold — an arrival, a cosign, a boneberry voucher, a quiet watch, or a clean door out. Works offline on any kept chapter.' }),
        chips,
        el('div', { className: 'margin-slip-row' }, input, copyBtn),
        status
      )
    );
    colophon.append(drawer);
    mounted.push(drawer);
  }

  return () => {
    window.removeEventListener('hashchange', onHash);
    mounted.forEach((n) => n.remove());
  };
}
