/**
 * Screen sharing for one tab. Only the host chooses an answer. The room can
 * be a chat, a classroom or a sofa. No viewer state or chat service needed.
 */
const KEY = 'lore.room.host';
let game;
export function registerRoomGame(adapter) { game = adapter; }

const node = (tag, text, className) => {
  const el = document.createElement(tag);
  if (text) el.textContent = text;
  if (className) el.className = className;
  return el;
};
function button(text, act) {
  const b = node('button', text);
  b.type = 'button';
  b.addEventListener('click', act);
  return b;
}

function passages() {
  return [...document.querySelectorAll('#chapter-content > .room > p')].filter(p =>
    !p.matches('.section-marks, .read-time, [aria-hidden=true]') && p.getClientRects().length && p.textContent.trim());
}
function words(p) {
  const copy = p.cloneNode(true);
  copy.querySelectorAll('button, [hidden], [aria-hidden=true], .sr-only, [inert]').forEach(el => el.remove());
  return copy.textContent.replace(/\s+/g, ' ').trim();
}

export function initRoomHost() {
  if (document.querySelector('.room-launch')) return;
  const start = document.querySelector('[data-room-start]');
  const launch = button('Ask the room', open);
  launch.className = 'room-launch';
  launch.title = 'Ask the room (Alt + Shift + A)';
  launch.setAttribute('aria-haspopup', 'dialog');
  const panel = node('dialog', '', 'room-host');
  panel.setAttribute('aria-labelledby', 'room-question');
  const chapter = document.body.dataset.chapter;
  let active = false;
  let resumeAfter = false;
  let actions = [];
  let paging;
  let current;
  let custom;
  let sheet;
  const params = new URL(location.href);
  const readNow = params.searchParams.get('host') === 'read';
  try { active = sessionStorage.getItem(KEY) === 'on'; } catch { /* works on this page */ }
  function enable(on) {
    active = on;
    try {
      if (on) sessionStorage.setItem(KEY, 'on');
      else sessionStorage.removeItem(KEY);
    } catch { /* private browsing */ }
    if (on && !sheet) {
      sheet = node('link');
      sheet.rel = 'stylesheet';
      sheet.href = new URL('../../styles/room-host.css', import.meta.url).href;
      document.head.append(sheet);
    }
    launch.hidden = !on;
  }
  function mount() {
    // Body has perspective, so a fixed button inside it scrolls away.
    const target = document.fullscreenElement || document.documentElement;
    if (!panel.open) {
      target.append(launch);
      (document.fullscreenElement || document.body).append(panel);
    }
  }
  mount();
  document.addEventListener('fullscreenchange', mount);
  if (start) {
    start.hidden = false;
    start.addEventListener('click', open);
  }
  if (readNow || ['', '1'].includes(params.searchParams.get('host'))) {
    active = true;
    params.searchParams.delete('host');
    history.replaceState(history.state, '', params);
  }
  enable(active);
  window.addEventListener('pageshow', e => {
    if (!e.persisted) return;
    try { enable(sessionStorage.getItem(KEY) === 'on'); } catch { /* retain this page's setting */ }
    if (panel.open) close();
  });
  if (readNow && chapter) requestAnimationFrame(open);
  function close() {
    launch.hidden = !active;
    panel.close();
    if (active) launch.focus({ preventScroll: true });
    if (resumeAfter && game?.state() === 'paused') game.resume();
    resumeAfter = false;
    if (!active) start?.focus({ preventScroll: true });
  }
  panel.addEventListener('cancel', event => { event.preventDefault(); close(); });

  function frame(kicker, title) {
    actions = [];
    paging = null;
    const head = node('header');
    const exit = button(resumeAfter ? 'Resume game' : 'Close', close);
    head.append(node('span', kicker), exit);
    const h = node('h2', title);
    h.id = 'room-question';
    h.tabIndex = -1;
    const body = node('div', '', 'room-content');
    const foot = node('footer');
    panel.replaceChildren(head, h, body, foot);
    panel.scrollTop = 0;
    if (!panel.open) panel.showModal();
    h.focus({ preventScroll: true });
    return { body, foot };
  }

  function open() {
    if (panel.open) return;
    enable(true);
    launch.hidden = true;
    resumeAfter = game?.state() === 'running';
    if (resumeAfter) game.pause();
    const lines = passages();
    current = lines.find(p => p.getBoundingClientRect().bottom >= innerHeight * 0.24) || lines.at(-1);
    if (chapter && current && !custom) read(current);
    else ask();
  }

  function read(p) {
    current = p;
    const lines = passages();
    const i = lines.indexOf(p);
    if (i < 0) return ask();
    const room = p.parentElement;
    const label = room.dataset.voiceKicker || room.querySelector(':scope > h2')?.textContent || 'Read aloud';
    const { body, foot } = frame(`Lore.Land · Chapter ${chapter} · ${i + 1} / ${lines.length}`, label);
    body.append(node('p', words(p), 'room-prose'));
    const previous = button('← Previous', () => read(lines[i - 1]));
    previous.disabled = !i;
    const next = lines[i + 1];
    const nextChapter = document.querySelector('.chapter-navigation .next');
    const turn = () => {
      const url = new URL(nextChapter.href);
      url.searchParams.set('host', 'read');
      location.assign(url);
    };
    const forward = button(next ? 'Next →' : 'Next chapter →', next ? () => read(next) : turn);
    forward.disabled = !next && !nextChapter;
    paging = { ArrowLeft: previous, ArrowRight: forward };
    foot.append(previous, forward, button('Ask the room', ask), button('End host mode', stop));
    p.scrollIntoView({ block: 'center', behavior: 'instant' });
  }

  function stop() { enable(false); custom = null; close(); }
  function routes() {
    const go = (label, detail, href) => ({ label, detail, act: () => { close(); location.assign(href); } });
    const map = go('Follow Boof’s map', 'See what keeps the field alive', '/#boofs-map');
    const book = go('Read aloud', 'Boof finds a warm furrow in the frost', '/book/chapter/01/?host=read');
    const play = go('Carry the pie', 'Help steer one pie through the story', '/pie/');
    const cast = go('Meet Boof', 'Follow the working dog by her nose', '/characters/boof.html');
    if (game?.state() === 'paused') {
      const gift = (label, detail, name) => ({ label, detail, act() {
        game.send(name);
        close();
      } });
      return ['What should we send up the lanes?', [
        gift('A dolphin', 'Catch a ride with the pie', 'dolphin'),
        gift('A donut', 'Pass through it for a boost', 'donut'),
        gift('A hand heart', 'Steady the pie and forgive the next knock', 'hand heart')
      ]];
    }
    if (game && ['title', 'over'].includes(game.state())) {
      const carrier = (label, detail, id) => {
        const url = new URL(location.href);
        url.searchParams.set('carrier', id);
        return go(label, detail, url.href);
      };
      return ['Who should carry the pie?', [
        carrier('The porter', 'Steady under a knock', 'porter'),
        carrier('The Genie', 'Glide between lanes', 'genie'),
        carrier('A clown', 'Invite a little more drama', 'clown')
      ]];
    }
    if (chapter && current) {
      const lines = passages();
      const next = lines[lines.indexOf(current) + 1];
      const onward = document.querySelector('.chapter-navigation .next');
      return ['What should we do next?', [
        next ? { label: 'Read on', detail: 'One more passage', act: () => read(next) }
          : go('Turn the page', 'Open the next chapter', onward?.href || '/'),
        go('Play this chapter', 'Carry the pie through these lanes', '/pie/?chapter=' + Number(chapter)),
        map
      ]];
    }
    const field = document.getElementById('boofs-map');
    const bounds = field?.getBoundingClientRect();
    // A host can reopen the poll before the long home page finishes
    // scrolling to the map. Prefer its real trails as soon as they exist.
    if (field && (location.hash === '#boofs-map' ||
      (bounds.top < innerHeight * 0.65 && bounds.bottom > innerHeight * 0.35))) {
      const paths = [...field.querySelectorAll('.boof-map-walk')].slice(0, 3);
      if (paths.length) {
        const walks = paths.map(path => ({
          label: path.textContent.replace(/^→\s*/, ''),
          detail: path.closest('li')?.querySelector('.boof-map-says')?.textContent,
          act() {
            close();
            path.click();
            field.querySelector('.boof-map-note-name')?.scrollIntoView({ block: 'center' });
          }
        }));
        if (walks.length === 1) walks.push(book, play);
        return ['Which trail should we follow?', walks];
      }
    }
    if (location.hash === '#boofs-map') return ['Which trail should we follow?', [
      cast, go('Taste a boonberry', 'Walk the commons', '/world/boonberry-commons.html'),
      go('Visit the city', 'Explore civic magic', '/world/civic-magic.html')
    ]];
    if (start) return ['Where should we go next?', [book, play, map]];
    const local = [...document.querySelectorAll('main a.route-rail-card')].filter(a =>
      a.origin === location.origin && a.pathname !== location.pathname && a.querySelector('.route-rail-title'));
    const choices = local.slice(0, 3).map(a => go(a.querySelector('.route-rail-title').textContent, a.querySelector('.route-rail-kicker')?.textContent, a.href));
    return ['Where should we go next?', choices.length >= 2 ? choices : [book, play, map]];
  }

  function ask() {
    const [question, options] = custom || routes();
    const { body, foot } = frame('Lore.Land · Call out a number or type it in chat', question);
    const grid = node('div', '', 'room-options');
    options.forEach(({ label, detail, act }, index) => {
      const choose = () => {
        const result = frame('The room chose ' + (index + 1), label);
        if (detail) result.body.append(node('p', detail, 'room-prose'));
        result.foot.append(button('Change choice', ask), button(act ? 'Go ahead →' : 'Done', act || close));
      };
      actions.push(choose);
      const pick = button('', choose);
      const copy = node('span');
      copy.append(node('strong', label));
      if (detail) copy.append(node('small', detail));
      pick.append(node('b', String(index + 1)), copy);
      grid.append(pick);
    });
    body.append(grid);
    const copy = button('Copy question', async () => {
      const text = [question, ...options.map((o, i) => `${i + 1}. ${o.label}`)].join('\n');
      try { await navigator.clipboard.writeText(text); copy.textContent = 'Copied'; }
      catch {
        const field = node('textarea');
        field.readOnly = true;
        field.value = text;
        field.setAttribute('aria-label', 'Copy this question');
        copy.replaceWith(field);
        field.select();
      }
    });
    foot.append(copy, button('Write a question', edit));
    if (custom) foot.append(button('Page choices', () => { custom = null; ask(); }));
    if (current) foot.append(button('Back to reading', () => read(current)));
    foot.append(button('End host mode', stop));
  }

  function edit() {
    const { body, foot } = frame('Host · Visible on your screen', 'Ask your own question');
    const form = node('form');
    const fields = ['Question', 'Choice 1', 'Choice 2', 'Choice 3 (optional)'].map((name, i) => {
      const label = node('label', name);
      const input = node('input');
      input.maxLength = i ? 64 : 120;
      input.autocomplete = 'off';
      input.required = i < 3;
      input.pattern = '.*\\S.*';
      input.value = (i ? custom?.[1][i - 1]?.label : custom?.[0]) || '';
      label.append(input);
      form.append(label);
      return input;
    });
    form.append(node('button', 'Show choices'));
    form.addEventListener('submit', event => {
      event.preventDefault();
      const [question, ...labels] = fields.map(f => f.value.trim());
      custom = [question, labels.filter(Boolean).map(label => ({ label }))];
      ask();
    });
    body.append(form);
    foot.append(button('Cancel', ask));
    fields[0].focus();
  }

  window.addEventListener('keydown', e => {
    if (!panel.open) {
      if (e.altKey && e.shiftKey && e.code === 'KeyA' && !e.repeat && !document.querySelector('dialog[open]')) {
        e.preventDefault();
        open();
      }
      return;
    }
    // Keep the game's steering and the reader's chapter shortcuts asleep.
    e.stopPropagation();
    if (e.target.matches?.('input, textarea') || e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
    if (paging?.[e.key]) {
      e.preventDefault();
      paging[e.key].click();
    }
    const pick = actions[Number(e.key) - 1];
    if (pick) { e.preventDefault(); pick(); }
  }, true);
}
