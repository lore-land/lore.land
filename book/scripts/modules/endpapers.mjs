// @ts-check
/**
 * endpapers.mjs — what a copy is lined with: a strip of one of the land's materials down each edge of the page.
 *
 * Chosen in the binder's sentence on the home page (home/bindery.mjs) and kept with the reader's room (lore.nook.v1
 * `lining`, beside the binding), so the chapters are lined with it too. Unlined unless somebody chose otherwise. The
 * strips take no clicks and no room: the page keeps the width it had, and nothing on it moves.
 *
 * The materials are the ones the lanes are laid with (grounds.mjs).
 */
import { GROUNDS, groundSrc, isGround } from './grounds.mjs';

const NOOK_KEY = 'lore.nook.v1';
export const PLAIN = 'plain';

/** The phrases, in the order they turn. */
export const LININGS = Object.freeze([
  { value: PLAIN, words: 'nothing at all', says: 'She leaves the boards bare. You can see how it was made that way.' },
  ...Object.entries(GROUNDS).map(([value, ground]) => ({ value, words: ground.words, says: ground.says }))
]);

/** The lining kept with this copy. @returns {string} */
export function readLining() {
  try {
    const { lining } = JSON.parse(window.localStorage.getItem(NOOK_KEY) || '{}') || {};
    return isGround(lining) ? lining : PLAIN;
  } catch {
    return PLAIN;
  }
}

/** Keep a lining with the rest of the room. @param {string} lining */
export function keepLining(lining) {
  try {
    const nook = JSON.parse(window.localStorage.getItem(NOOK_KEY) || '{}') || {};
    window.localStorage.setItem(NOOK_KEY, JSON.stringify({ ...nook, lining: isGround(lining) ? lining : PLAIN }));
  } catch { /* lined for this visit only */ }
}

/** Line the page. @param {string} lining */
export function line(lining) {
  const old = document.querySelector('.endpapers');
  if (!isGround(lining)) { old?.remove(); return; }
  const papers = /** @type {HTMLElement} */ (old || document.createElement('div'));
  papers.className = 'endpapers';
  papers.setAttribute('aria-hidden', 'true');
  papers.dataset.lining = lining;
  papers.style.setProperty('--endpaper', `url("${groundSrc(lining)}")`);
  if (!document.querySelector('link[data-endpapers]')) {
    const css = document.createElement('link');
    css.rel = 'stylesheet';
    css.href = '/book/styles/components/endpapers.css';
    css.dataset.endpapers = '';
    document.head.append(css);
  }
  // On the root, not the body, which carries perspective (reset.css) and would hold a fixed strip to the page.
  if (!old) document.documentElement.append(papers);
}
