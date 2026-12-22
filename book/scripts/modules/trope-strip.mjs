/**
 * trope-strip.mjs — the tropes a chapter tells, each as far as this reader has come with it (the trope-reveal trial).
 *
 * At the chapter's end, beside the wonders, a quiet row: one chip per trope the chapter tells (tropes.json
 * faces.story.chambers), labelled by the stage reached (trope-reveal.mjs: seed, hint, named, turned, paid). A chip
 * opens to the stage's words, a line on what would deepen it, and its Spw, which shows in Structure mode. Reaching
 * the chapter's end counts as reading its tropes (noteCrossing read), once a chapter a day. Off, nothing is added.
 */
import { readSwitches } from './reading-switches.mjs?v=2026_12_04.I';
import { STAGES, revealStage, stageSpw, tropeSignals, noteCrossing, loadRhymes, chambersOf } from './trope-reveal.mjs?v=2026_11_13.B';
import { tropeEmblemSVG } from './panel-art.mjs?v=2026_12_04.I';
import { leanScores } from './valence-lens.mjs?v=2026_09_27.A';
import { renderSpell } from './spw-spell.mjs?v=2026_12_04.I';
import { tropeCut } from './chapter-cuts.mjs';

const TROPES_URL = '/book/content/world/tropes.json';
const STAGE_SIGIL = Object.freeze({ seed: '~', hint: '?', named: '#', turned: '&', paid: '^' });
/* How a chip is labelled at each stage: the seed is only the prop, the hint asks, the name names, the turn crosses. */
const LABEL = Object.freeze({
  seed: (t) => t.prop || t.name,
  hint: (t) => `${t.prop || t.name}?`,
  named: (t) => t.name,
  turned: (t) => `${t.name} ⇄`,
  paid: (t) => `${t.name} ✓`
});

const el = (tag, attrs = {}, ...kids) => {
  const node = document.createElement(tag);
  Object.entries(attrs).forEach(([k, v]) => { if (k === 'className') node.className = v; else if (k === 'text') node.textContent = v; else node.setAttribute(k, String(v)); });
  kids.flat().forEach((kid) => kid != null && node.append(kid));
  return node;
};

const on = () => { try { return readSwitches().values?.['trope-reveal'] === 'on'; } catch { return false; } };

export function initTropeStrip({ chapterData, root = document } = {}) {
  if (!on()) return () => {};
  const n = Number(chapterData?.chapterNumber);
  if (!Number.isFinite(n)) return () => {};
  const colophon = root.querySelector?.('.chapter-colophon') || document.querySelector('.chapter-colophon');
  if (!colophon) return () => {};
  let tropes = [];
  let row = null;
  let open = '';
  let observer = null;

  const paint = () => {
    if (!tropes.length) { row?.remove(); row = null; return; }
    row = row || el('nav', { className: 'chapter-trope-row', 'aria-label': 'Tropes told in this chapter', 'data-component': 'chapter-tropes' });
    const chips = tropes.map((t) => {
      const shown = revealStage(t, tropeSignals(t.id, { trope: t, lean: leanScores(`${t.statement} ${t.faces?.story?.says || ''}`) }));
      const chip = el('button', { type: 'button', className: 'chapter-trope-chip', 'data-stage': shown.stage, 'aria-expanded': String(open === t.id), title: shown.deepen });
      const art = el('span', { className: 'chapter-trope-emblem', 'aria-hidden': 'true' });
      art.innerHTML = tropeEmblemSVG(t.id, { size: 22, sigil: t.sigil, label: '', stage: shown.stage });
      chip.append(art, el('span', { text: LABEL[shown.stage](t) }));
      chip.addEventListener('click', () => { open = open === t.id ? '' : t.id; paint(); });
      return { chip, shown, t };
    });
    const detail = chips.find((c) => c.t.id === open);
    let detailNode = null;
    if (detail) {
      const allSpw = stageSpw(detail.t);
      const ladder = el('div', { className: 'chapter-trope-ladder', 'aria-label': 'Trope syntax progression' },
        ...STAGES.map((st, idx) => {
          const reachedStage = idx <= detail.shown.index;
          return el('span', {
            className: `chapter-trope-step${reachedStage ? ' is-reached' : ' is-veiled'}${idx === detail.shown.index ? ' is-current' : ''}`,
            title: reachedStage ? `${st}: ${allSpw[st]}` : `${st}: still ahead`
          }, `${STAGE_SIGIL[st] || '*'} ${reachedStage ? st : '?'}`);
        }));
      const spwWrap = el('div', { className: 'chapter-trope-spw' });
      const spellEl = renderSpell(detail.shown.spw, {
        cast: false,
        play: true,
        copy: `lore.land/trope#${detail.t.id}`,
        layout: 'line',
        label: `${detail.t.name} (${detail.shown.stage}), as Spw`
      });
      spellEl.classList.add('is-compact');
      spwWrap.append(spellEl);
      const trailChambers = chambersOf(detail.t).released;
      const trailNode = trailChambers.length > 1
        ? el('p', { className: 'chapter-trope-trail' },
          el('span', { className: 'chapter-trope-trail-label', text: 'Turns across: ' }),
          ...trailChambers.flatMap((ch, idx) => {
            const nn = String(ch).padStart(2, '0');
            const sep = idx > 0 ? document.createTextNode(' · ') : null;
            const item = ch === n
              ? el('strong', { text: `Ch. ${nn}` })
              : el('a', { href: `/book/chapter/${nn}/`, text: `Ch. ${nn}` });
            return sep ? [sep, item] : [item];
          }),
          document.createTextNode(' · '),
          el('a', { href: `/pie/?chapter=${n}`, text: 'Meet in /pie/ →' }))
        : null;
      const trackNode = detail.shown.index >= 2 && Array.isArray(detail.t.track) && detail.t.track.length
        ? el('ol', { className: 'chapter-trope-track', 'aria-label': 'Story and lanes track' },
          ...detail.t.track.map((st) => el('li', { 'data-strand': st.in },
            el('span', { className: 'chapter-trope-strand', text: st.in === 'lanes' ? 'Lanes' : 'Story' }),
            document.createTextNode(` ${st.beat}`))))
        : null;
      detailNode = el('div', { className: 'chapter-trope-detail', 'data-stage': detail.shown.stage },
        el('p', { className: 'chapter-trope-words', text: detail.shown.words }),
        detail.shown.index >= 2 ? tropeCut(detail.t.id) : null,
        ladder,
        trailNode,
        trackNode,
        el('p', { className: 'chapter-trope-deepen', text: detail.shown.deepen }),
        spwWrap);
    }
    row.replaceChildren(el('span', { className: 'chapter-threads-label', text: 'Tropes here' }), ...chips.map((c) => c.chip),
      ...(detailNode ? [detailNode] : []));
    if (!row.isConnected) {
      const after = colophon.querySelector('.chapter-wonder-row');
      if (after) after.after(row); else colophon.prepend(row);
    }
  };

  // Reaching the chapter's end reads its tropes, once a chapter a day (a reload is not a second reading).
  const reached = () => {
    const key = `lore.tropes.read.${n}.${new Date().toISOString().slice(0, 10)}`;
    try { if (window.sessionStorage.getItem(key)) return; window.sessionStorage.setItem(key, '1'); } catch { /* counted for this view */ }
    tropes.forEach((t) => noteCrossing(t.id, 'read'));
    paint();
  };

  const onTrope = () => paint();
  window.addEventListener('lore:trope', onTrope);
  Promise.all([fetch(TROPES_URL).then((r) => (r.ok ? r.json() : null)).catch(() => null), loadRhymes()]).then(([data]) => {
    tropes = (data?.tropes || []).filter((t) => chambersOf(t).released.includes(n));
    paint();
    const end = document.querySelector('.chapter-end-mark') || colophon;
    if ('IntersectionObserver' in window && end) {
      observer = new IntersectionObserver((entries) => { if (entries.some((e) => e.isIntersecting)) { observer?.disconnect(); reached(); } });
      observer.observe(end);
    }
  });
  return () => { observer?.disconnect(); window.removeEventListener('lore:trope', onTrope); row?.remove(); };
}
