// @ts-check
/**
 * midnight.mjs — the year turning, seen on whatever page is open when it does.
 *
 * Thirteen lamps stand in a ring. In the last thirteen seconds of the year they are lit, one to a second, and the
 * thirteenth is lit on the stroke: exactly midnight, by the reader's own clock. Then one string goes through all
 * thirteen, five lamps at a time (the same string as the parcel round), the last figure of the year turns over, light
 * comes up the page, and it is gone again in ten seconds. Whoever was only here until the New Year (guests.mjs) goes
 * with the stroke: their cap is on the top lamp until then.
 *
 * Nothing is covered that was being used: it takes no clicks, makes no sound, and beside a carry in progress it keeps
 * to a corner. With less motion asked for, the lamps, the string and the year still change, and nothing moves.
 * ?midnight on any address shows it now. The first version; everything it looks like is here and in midnight.css.
 */
import { guestHere } from './guests.mjs';

export const LAMPS = 13;
/** How long it stays after the stroke, in seconds. */
export const STAYS = 10;

/** The moment the reader's year turns, next. @param {number} now */
export const nextStroke = (now) => new Date(new Date(now).getFullYear() + 1, 0, 1).getTime();

/**
 * What there is to see at a moment: how many lamps are lit, and whether the year has turned.
 * @param {number} now @param {number} stroke
 * @returns {{ phase: 'before' | 'lighting' | 'turned' | 'over', lit: number }}
 */
export function sceneAt(now, stroke) {
  const left = (stroke - now) / 1000;
  if (left > LAMPS) return { phase: 'before', lit: 0 };
  if (left > 0) return { phase: 'lighting', lit: Math.min(LAMPS - 1, Math.floor(LAMPS - left)) };
  return { phase: -left < STAYS ? 'turned' : 'over', lit: LAMPS };
}

const at = (/** @type {number} */ i, r = 74) => { const a = -Math.PI / 2 + (i / LAMPS) * Math.PI * 2; return [100 + Math.cos(a) * r, 100 + Math.sin(a) * r].map((v) => v.toFixed(1)); };

/** @param {number} year the year that is going @param {boolean} capped */
function picture(year, capped) {
  const string = Array.from({ length: LAMPS }, (_, i) => { const [x1, y1] = at(i); const [x2, y2] = at((i + 5) % LAMPS); return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" pathLength="1" style="--i:${i}"/>`; }).join('');
  const lamps = Array.from({ length: LAMPS }, (_, i) => { const [x, y] = at((i + 1) % LAMPS); return `<g class="midnight-lamp" data-lamp="${i}"><circle class="midnight-glow" cx="${x}" cy="${y}" r="17"/><circle class="midnight-wick" cx="${x}" cy="${y}" r="5.4"/></g>`; }).join('');
  const embers = Array.from({ length: LAMPS }, (_, i) => `<i style="--i:${i}; --x:${((i * 5) % LAMPS) / LAMPS}"></i>`).join('');
  const [from, to] = [String(year), String(year + 1)];
  const digits = [...to].map((d, i) => (d === from[i] ? `<span>${d}</span>` : `<span class="midnight-turn"><b>${from[i]}</b><b>${d}</b></span>`)).join('');
  const cap = capped ? '<g class="midnight-cap"><path d="M91 21 Q93 6 104 7 Q113 8 114 17 Q109 13 109 21Z" fill="#a8352c"/><path d="M89 21.5 h22" stroke="#fbf8f0" stroke-width="4.4" stroke-linecap="round"/><circle cx="114" cy="18.5" r="3" fill="#fbf8f0"/></g>' : '';
  return `<div class="midnight-sky"></div><div class="midnight-embers">${embers}</div>
    <div class="midnight-ring"><svg viewBox="0 0 200 200"><defs><radialGradient id="midnight-light"><stop offset="0" stop-color="#ffd98a" stop-opacity="0.95"/><stop offset="0.4" stop-color="#f6b24a" stop-opacity="0.5"/><stop offset="1" stop-color="#f6b24a" stop-opacity="0"/></radialGradient></defs><circle class="midnight-road" cx="100" cy="100" r="74"/><g class="midnight-string">${string}</g>${lamps}${cap}</svg><p class="midnight-year">${digits}</p></div>`;
}

const STYLE = '/book/styles/components/midnight.css';
/** @type {number} */ let due = 0;

/** Set it all going once on a page. A no-op where there is no page. */
export function keepMidnight() {
  if (typeof document === 'undefined' || due) return;
  const shown = /[?&]midnight\b/.test(window.location.search);
  const stroke = shown ? Date.now() + (LAMPS + 1.5) * 1000 : nextStroke(Date.now());
  due = stroke;
  /** @type {HTMLElement | null} */ let box = null;
  /** @type {HTMLElement | null} */ let said = null;
  let turnedAt = 0;
  let rung = false;

  const open = () => {
    if (box) return;
    const css = document.createElement('link');
    css.rel = 'stylesheet';
    css.href = STYLE;
    document.head.append(css);
    box = document.createElement('div');
    box.className = 'midnight';
    box.setAttribute('aria-hidden', 'true');
    box.innerHTML = picture(new Date(stroke - (shown ? 0 : 1)).getFullYear(), guestHere('santa', Math.min(Date.now(), stroke - 1)));
    // On a page that is playing, or in a game that fills the screen, it stands aside.
    box.classList.toggle('is-aside', Boolean(document.querySelector('[data-pie-voyage], .pie-voyage')));
    said = document.createElement('p');
    said.className = 'midnight-said';
    said.setAttribute('role', 'status');
    // On the root, not the body: the body carries perspective (reset.css), which would hold a fixed box to the page.
    (document.fullscreenElement || document.documentElement).append(box, said);
  };
  /** The stroke itself, once: whoever had to go goes, wherever on the page they were. */
  const ring = () => {
    if (rung) return;
    rung = true;
    if (!shown) window.dispatchEvent(new CustomEvent('lore:new-year'));
  };
  const look = () => {
    const now = Date.now();
    const { phase, lit } = sceneAt(now, stroke);
    if (phase === 'before') return wait();
    if (phase === 'over' && !turnedAt) { ring(); return undefined; }   // nobody was looking; the page is only put right
    open();
    if (!box || !said) return undefined;
    box.dataset.lit = String(lit);
    box.style.setProperty('--lit', String(lit));   // the night comes in as they are lit
    box.querySelectorAll('.midnight-lamp').forEach((lamp, i) => lamp.classList.toggle('is-lit', i < lit));
    if (phase !== 'lighting' && !turnedAt) {
      turnedAt = now;
      box.classList.add('is-turned');
      said.textContent = `Happy New Year. It is ${new Date(stroke + 1000).getFullYear() + (shown ? 1 : 0)}.`;
      ring();
    }
    if (turnedAt && now - turnedAt > (STAYS - 1.6) * 1000) box.classList.add('is-going');
    if (turnedAt && now - turnedAt > STAYS * 1000) { box.remove(); said.remove(); return undefined; }
    // On the frame before the stroke, the next look is at the stroke, not after it.
    const left = stroke - Date.now();
    if (left > 0 && left < 1000) setTimeout(look, left);
    else if (document.hidden) setTimeout(look, 250);
    else requestAnimationFrame(() => setTimeout(look, 60));
    return undefined;
  };
  /** @type {ReturnType<typeof setTimeout> | undefined} */ let timer;
  const wait = () => {
    clearTimeout(timer);
    // In hops, so that a laptop shut for the evening is not a late timer.
    timer = setTimeout(look, Math.min(600000, Math.max(0, stroke - Date.now() - LAMPS * 1000)));
  };
  document.addEventListener('visibilitychange', () => { if (!document.hidden && !turnedAt && !box) wait(); });
  wait();
}
