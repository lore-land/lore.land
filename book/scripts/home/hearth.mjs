// One public choice. Opening the page changes nothing. The odd line
// comes after something is on the mantel, when the guest is between
// deciding and judging. A letter is not a work order.

import { guestHere } from '../modules/guests.mjs';
import { portraitSVG } from '../modules/characters.mjs?v=2026_12_25.A';

/** @typedef {{ laid: string, turn: string, wish: string, changed: string, force: string, genre: string, plan?: string, shift?: string, furrow?: string }} Boon */

/** @type {Record<string, Boon>} */
export const BOONS = {
  wrench: {
    laid: 'On the mantel: a wrench.',
    turn: 'Grey hangs it beside his own and goes back to listening.',
    wish: 'May someone learn the sound of your pipes well enough to let you sleep.',
    changed: 'His return pipe takes the first turn.',
    force: 'bone',
    genre: 'bone:2,boon:1',
    plan: 'rnobogbg',
    shift: 'Give Grey the first turn'
  },
  letter: {
    laid: 'On the mantel: a letter, still sealed.',
    turn: 'The raven puts a wing over it and settles. She does not read it.',
    wish: 'May the words come easily when it’s time to say them.',
    changed: 'The bill on the wall still has a blank back.',
    force: 'bane',
    genre: 'bane:2,bone:1'
  },
  crumb: {
    laid: 'On the mantel: one crumb.',
    turn: 'A torch-ant takes it down the table leg. The other lights follow the crumb.',
    wish: 'May the smallest thing you have to give be enough for a feast.',
    changed: 'Gremalda gets two turns before anyone spends a drop upstairs.',
    force: 'boon',
    genre: 'boon:2,bone:1',
    plan: 'mmogozgo',
    shift: 'Send it downstairs',
    furrow: '/book/chapter/01/?genre=boon:2,bone:1#the-warm-furrow'
  }
};

/** @param {string | null} key */
export function boonFor(key) {
  if (!key || !Object.hasOwn(BOONS, key)) return null;
  return BOONS[key];
}

/** Whoever is visiting (modules/guests.mjs) has the settle until they go, and what was left out for them goes too. */
function seatGuest(root) {
  if (!guestHere('santa')) return;
  const seat = document.createElement('div');
  seat.innerHTML = `<p class="hearth-guest">${portraitSVG('santa', { size: 76, mood: 'glad' })}<span>Santa has the settle until the New Year, with his boots off. Nobody has asked him for anything yet. <a href="/pie/?carrier=santa">Hand him a pie</a></span></p>
    <p class="hearth-guest hearth-plate"><span>Somebody left thirteen biscuits out for him, and stayed up on the stairs to see. There are eleven now. One of them is him, and he is saving that one.</span><img src="/book/images/home/santas-plate.webp" width="480" height="480" loading="lazy" decoding="async" alt="Eleven iced biscuits on a glass plate: stars, a tree, some gingerbread people and one small Santa."></p>`;
  root.querySelector('[data-chime]').before(seat);
  window.addEventListener('lore:new-year', () => seat.remove(), { once: true });
}

export function bindHearth(root) {
  seatGuest(root);
  const heading = root.querySelector('h2');
  const welcome = heading.textContent;
  const arrival = root.querySelector('[data-arrival]');
  const gift = root.querySelector('[data-gift]');
  const status = gift.querySelector('[role=status]');
  const bell = root.querySelector('[data-chime]');
  const chime = bell.textContent;
  const link = new URL('/', location.origin);
  link.hash = 'hearth';
  root.querySelector('[data-toast]').hidden = true;
  root.querySelector('.hearth-choices').hidden = false;

  function show(key, focus) {
    const boon = boonFor(key);
    arrival.hidden = Boolean(boon);
    gift.hidden = !boon;
    heading.textContent = boon ? 'Happy New Year.' : welcome;
    status.replaceChildren();
    bell.textContent = boon ? 'Ring it in' : chime;
    if (boon) root.dataset.boon = key;
    else delete root.dataset.boon;
    link.search = '';
    if (boon) {
      link.searchParams.set('boon', key);
      gift.querySelector('[data-laid]').textContent = boon.laid;
      gift.querySelector('[data-turn]').textContent = boon.turn;
      gift.querySelector('[data-wish]').textContent = boon.wish;
      gift.querySelector('[data-changed]').textContent = boon.changed;
      const shift = gift.querySelector('[data-shift]');
      shift.hidden = !boon.plan;
      if (boon.shift) shift.textContent = boon.shift;
      gift.querySelector('[data-bill-side]').hidden = key !== 'letter';
      const furrow = gift.querySelector('[data-furrow]');
      furrow.hidden = !boon.furrow;
      if (boon.furrow) furrow.href = boon.furrow;
    }
    if (focus) heading.focus();
  }
  function setDown(key) {
    show(key, true);
    const here = new URL(location.href);
    if (key) here.searchParams.set('boon', key);
    else here.searchParams.delete('boon');
    here.hash = 'hearth';
    history.replaceState(history.state, '', here);
  }
  for (const button of root.querySelectorAll('[data-offer]')) {
    button.onclick = () => setDown(button.dataset.offer);
  }
  gift.querySelector('[data-again]').onclick = () => setDown(null);
  gift.querySelector('[data-shift]').onclick = () => {
    const here = new URL(location.href);
    const boon = boonFor(here.searchParams.get('boon'));
    if (!boon?.plan) return;
    if (here.searchParams.has('watch')) {
      status.textContent = 'This shift already started.';
      return;
    }
    here.searchParams.set('plan', boon.plan);
    here.hash = 'night-watch';
    history.replaceState(history.state, '', here);
    window.dispatchEvent(new PopStateEvent('popstate'));
    document.querySelector('#night-watch')?.scrollIntoView({ block: 'start' });
  };
  gift.querySelector('[data-give]').onclick = async () => {
    const url = link.href;
    try {
      await navigator.clipboard.writeText(url);
      if (url === link.href) status.textContent = 'Copied. The seat is theirs to change.';
    } catch {
      if (url !== link.href) return;
      const field = Object.assign(document.createElement('input'), { readOnly: true, value: url });
      field.setAttribute('aria-label', 'Link to this boon');
      status.replaceChildren(field);
      field.select();
    }
  };
  const restore = () => show(new URL(location.href).searchParams.get('boon'), false);
  window.addEventListener('popstate', restore);
  restore();

  bell.hidden = !window.AudioContext;
  bell.onclick = async () => {
    if (bell.disabled) return;
    bell.disabled = true;
    let ctx;
    try {
      ctx = new AudioContext();
      await ctx.resume();
      const strike = ctx.currentTime + .015;
      // A low bronze hum and a shorter, slightly inharmonic rim.
      for (const [hz, level, seconds] of [[294,.07,2.8], [588,.045,2], [702,.025,1.3], [1474,.012,.58]]) {
        const tone = ctx.createOscillator();
        const gain = ctx.createGain();
        tone.frequency.value = hz;
        gain.gain.setValueAtTime(0, strike);
        gain.gain.linearRampToValueAtTime(level, strike + .012);
        gain.gain.exponentialRampToValueAtTime(.0001, strike + seconds);
        tone.connect(gain).connect(ctx.destination);
        tone.start(strike);
        tone.stop(strike + seconds);
      }
      await new Promise(resolve => setTimeout(resolve, 2900));
    } catch {
      bell.textContent = 'Bell unavailable';
      return;
    } finally {
      ctx?.close();
    }
    bell.disabled = false;
  };
}
