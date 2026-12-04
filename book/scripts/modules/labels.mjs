// @ts-check
/**
 * labels.mjs — the chrome's words, plain or the land's own (.spw/runtime/labels.spw).
 *
 * An element with data-chrome-label="<id>" (not data-label, which the Spw chips already use for their own expressions) renders its plain words as the page always has. When the reader's switch
 * "The land's own words" is on (html[data-switch-land-words="on"], reading-switches.mjs), it says the land words
 * from the seed; when the switch goes off, the plain words come back exactly as they were rendered. Elements added
 * later (the aside, the resume offer) are caught as they arrive. If the seed cannot be read, nothing changes.
 */

import { onSurface } from './spw-live.mjs?v=2026_12_03.A';

export const LABELS_URL = '/.spw/runtime/labels.spw?v=2026_12_04.I';

/**
 * Read the seed's !labels lines: one label to a line, `*id{ … plain: "…" land: "…" }`.
 * @param {string} text
 * @returns {Map<string, { plain: string, land: string, frame: string, spw: string }>}
 */
export function readLabels(text) {
  /** @type {Map<string, { plain: string, land: string, frame: string, spw: string }>} */
  const out = new Map();
  for (const line of String(text || '').split('\n')) {
    const m = /^\s*\*([a-z][a-z0-9_]*)\{(.*)\}\s*$/.exec(line);
    if (!m) continue;
    /** @type {Record<string, string>} */
    const fields = {};
    for (const f of m[2].matchAll(/\.?([a-z_]+):\s*"([^"]*)"/g)) fields[f[1]] = f[2];
    if (fields.plain && fields.land) out.set(m[1], { plain: fields.plain, land: fields.land, frame: fields.frame || '', spw: fields.spw || '' });
  }
  return out;
}

/** @type {Promise<Map<string, { plain: string, land: string, frame: string, spw: string }>> | null} */
let table = null;
const load = () => {
  table ||= fetch(LABELS_URL).then((res) => (res.ok ? res.text() : '')).then(readLabels).catch(() => new Map());
  return table;
};
const landOn = () => document.documentElement.getAttribute('data-switch-land-words') === 'on';

/**
 * Say every labelled element under root in the register the reader chose.
 * @param {ParentNode} [root]
 */
export async function applyLabels(root = document) {
  const map = await load();
  if (!map.size) return;
  const land = landOn();
  root.querySelectorAll('[data-chrome-label]').forEach((node) => {
    const el = /** @type {HTMLElement} */ (node);
    const entry = map.get(el.dataset.chromeLabel || '');
    if (!entry) return;
    if (el.dataset.labelPlain == null) el.dataset.labelPlain = el.textContent || entry.plain;
    const words = land ? entry.land : el.dataset.labelPlain;
    if (el.textContent !== words) el.textContent = words;
    if (el.dataset.labelAria != null || el.hasAttribute('aria-label')) {
      if (el.dataset.labelAria == null) el.dataset.labelAria = el.getAttribute('aria-label') || '';
      el.setAttribute('aria-label', land ? entry.land : el.dataset.labelAria);
    }
    el.dataset.labelSpw = entry.spw;
  });
}

// npm run dev: a saved labels.spw re-says every label in place (spw-live.mjs); the deployed site never hears it.
onSurface(LABELS_URL, 'the chrome labels', (text) => {
  const next = readLabels(text);
  if (!next.size) return false;
  table = Promise.resolve(next);
  applyLabels();
  return true;
});

/** Start: say the labels now, again when the switch turns, and for labelled elements that arrive later. */
export function initLabels() {
  applyLabels();
  const html = document.documentElement;
  const onSwitch = new MutationObserver(() => applyLabels());
  onSwitch.observe(html, { attributes: true, attributeFilter: ['data-switch-land-words'] });
  let queued = false;
  const arrivals = new MutationObserver((records) => {
    if (queued) return;
    const labelled = records.some((r) => [...r.addedNodes].some((n) => n.nodeType === 1 && (/** @type {Element} */ (n).matches('[data-chrome-label]') || /** @type {Element} */ (n).querySelector('[data-chrome-label]'))));
    if (!labelled) return;
    queued = true;
    requestAnimationFrame(() => { queued = false; applyLabels(); });
  });
  if (document.body) arrivals.observe(document.body, { childList: true, subtree: true });
  return () => { onSwitch.disconnect(); arrivals.disconnect(); };
}
