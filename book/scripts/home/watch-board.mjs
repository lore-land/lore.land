import { bindWorkings } from '../modules/workings.mjs';
import { CREW, CHALLENGE, TURN_MS, clause, readWatch, validPlan, watchAt, pipeReading } from './night-watch.mjs';
import { bindPicture } from './drip-picture.mjs';

const keys = Object.keys(CREW);

function portrait(key) {
  const tile = keys.indexOf(key);
  const face = document.createElement('span');
  face.className = 'watch-face';
  face.style.backgroundPosition = (tile % 4 * 100 / 3) + '% ' + (tile < 4 ? 0 : 100) + '%';
  return face;
}

function outcome(result) {
  if (result.sustained) return 'The hooded figure takes the bowl. For once, the Keeper sits down.';
  const missed = result.receipts.find(r => r.turn % 2 === 0 && r.before.below === r.after.below);
  if (missed) return 'Turn ' + missed.turn + (missed.after.blocked
    ? ' · A round little inspector is blocking the pipe. Who can get them out?'
    : ' · Sealing the leak left the cellar cold. Can you give the steam another way down?');
  if (result.state.homes < 5) return 'There are still cold kitchens upstairs. Green and Golden make house calls.';
  return 'The saucer is empty. Can you save a drop for morning?';
}

export function bindWatch(panel) {
  bindWorkings(panel.querySelector('#workings'));
  const tools = panel.querySelector('[data-watch]');
  const orders = tools.querySelector('.watch-orders');
  const status = tools.querySelector('[role=status]');
  const ledger = tools.querySelector('ol');
  const share = tools.querySelector('input');
  const start = tools.querySelector('[data-start]');
  const retry = tools.querySelector('[data-retry]');
  const crew = tools.querySelector('.watch-crew');
  const score = tools.querySelector('.watch-score');
  const totals = ['Homes', 'Cellar breaths', 'Drops left'].map(label => {
    const stat = document.createElement('span');
    const amount = document.createElement('strong');
    stat.append(amount, label);
    score.append(stat);
    return amount;
  });
  let timer, running, plan;
  let turn = 0;
  panel.querySelector('[data-paper-watch]').hidden = true;
  tools.hidden = false;

  const shifts = Array.from({length: 8}, (_, i) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.onclick = () => { turn = i; paint(); };
    orders.append(button);
    return button;
  });
  const staff = keys.map(key => {
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.worker = key;
    const [name, , text] = CREW[key];
    button.title = name + ' · ' + text;
    button.setAttribute('aria-label', name);
    button.setAttribute('aria-description', text);
    button.append(portrait(key), name.replace('The ', '').replace(' Gwobbles', ''));
    button.onclick = () => {
      plan = plan.slice(0, turn) + key + plan.slice(turn + 1);
      save(null);
    };
    crew.append(button);
    return button;
  });

  function paint() {
    clearTimeout(timer);
    const result = watchAt(running || { plan, start: 0 }, running ? Date.now() : TURN_MS * 8);
    const { homes, below, drops } = result.state;
    const heading = !running ? 'At dawn' : result.complete ? 'Dawn' : 'Turn ' + result.receipts.length + ' of 8';
    status.textContent = heading + ' · ' + (result.complete ? outcome(result) :
      result.receipts.at(-1)?.effect || 'The saucer holds three drops. First shift in 30 seconds.');
    [homes + ' / 5', below + ' / 4', drops].forEach((n, i) => {
      totals[i].textContent = n;
      totals[i].parentElement.classList.toggle('met', [homes >= 5, below === 4, drops >= 1][i]);
    });
    shifts.forEach((button, i) => {
      const name = CREW[plan[i]][0];
      button.replaceChildren(String(i + 1), portrait(plan[i]));
      button.setAttribute('aria-label', 'Turn ' + (i + 1) + ', ' + name + (i % 2 ? ', dragon breath' : ''));
      button.setAttribute('aria-pressed', String(turn === i));
    });
    staff.forEach((button, i) => button.setAttribute('aria-pressed', String(plan[turn] === keys[i])));
    const words = clause(plan) || [];
    const sentence = tools.querySelector('[data-clause]');
    sentence.replaceChildren(...words.flatMap((word, i) => {
      const el = document.createElement(i === turn ? 'strong' : 'span');
      el.textContent = word.verb;
      el.title = word.force;
      return i ? [' · ', el] : [el];
    }));
    const [name, action, story] = CREW[plan[turn]];
    tools.querySelector('[data-selected]').textContent = 'Turn ' + (turn + 1) + ' · ' + name +
      (turn % 2 ? ' · dragon breath' : '') + (running ? '' : ' · Pick a replacement');
    tools.querySelector('[data-worker-note]').textContent = action + ' · ' + story;
    const trace = pipeReading(result, turn);
    tools.querySelector('[data-pipe-path]').textContent = trace.path;
    tools.querySelector('[data-pipe-fork]').textContent = trace.fork;
    ledger.replaceChildren(...result.receipts.map(({worker, effect, before, after}) => {
      const row = document.createElement('li');
      const who = document.createElement('strong');
      who.textContent = worker;
      row.append(who, ' · ' + effect + ' (' + before.drops + ' → ' + after.drops + ' drops)');
      return row;
    }));
    if (running && result.next) timer = setTimeout(paint, Math.min(TURN_MS, Math.max(10, result.next - Date.now())));
  }

  function load(watch, initial) {
    running = watch;
    plan = watch?.plan || initial || CHALLENGE;
    crew.hidden = retry.hidden = Boolean(watch);
    tools.querySelector('[data-challenge]').hidden = Boolean(watch) || plan !== CHALLENGE;
    start.textContent = watch ? 'Plan another watch' : 'Start this watch';
    tools.querySelector('[data-link-name]').textContent = watch ? 'Return to this watch' : 'Share this schedule';
    const link = new URL('/', location.origin);
    link.searchParams.set(watch ? 'watch' : 'plan', watch ? plan + '.' + watch.start : plan);
    link.hash = 'night-watch';
    share.value = link.href;
    if (watch || initial) panel.querySelector('[data-schedule]').open = true;
    paint();
  }
  function save(watch) {
    const here = new URL(location.href);
    here.searchParams.delete(watch ? 'plan' : 'watch');
    here.searchParams.set(watch ? 'watch' : 'plan', watch ? plan + '.' + watch.start : plan);
    here.hash = 'night-watch';
    history.replaceState(history.state, '', here);
    load(watch, plan);
  }
  start.onclick = () => save(running ? null : { plan, start: Date.now() });
  retry.onclick = () => { turn = 0; plan = CHALLENGE; save(null); };
  share.onclick = () => share.select();
  bindPicture(panel, initial => {
    if (running) return false;
    plan = initial;
    turn = 0;
    save(null);
    orders.scrollIntoView({ block: 'center' });
    shifts[0].focus({ preventScroll: true });
    return true;
  });
  function restore() {
    const params = new URL(location.href).searchParams;
    const initial = params.get('plan') || '';
    load(readWatch(params.get('watch')), validPlan(initial) ? initial : null);
  }
  restore();
  window.addEventListener('popstate', restore);
  document.addEventListener('visibilitychange', () => {
    if (running && !document.hidden) paint();
  });
}
