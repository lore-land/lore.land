import { bindPocket } from './pie/audio/pocket-note.mjs';
import { bindNursery } from './nursery.mjs';
import { bindHearth } from './hearth.mjs';
import { bindWatch } from './watch-board.mjs';
import { readSwitches } from '../modules/reading-switches.mjs?v=2026_12_25.A';
import { MAX_COPIES, ORIGINAL, readCopies, telling, turnPhrase } from './fire-bill.mjs';

const pages = document.querySelector('#starlock');
if (pages && readSwitches().values['fire-utility'] === 'on') {
  bindForms(pages);
  bindNursery(pages.querySelector('#nursery'));
  bindHearth(pages.querySelector('#hearth'));
  bindWatch(document.querySelector('#night-watch'));
  bindPocket(pages.querySelector('#pocket-note'));
}

function bindForms(root) {
  const edit = root.querySelector('.winter-edit');
  const pass = root.querySelector('.winter-pass');
  const feedback = pass.querySelector('[role=status]');
  const buttons = [...edit.querySelectorAll('.winter-line button')];
  const articles = [...root.querySelectorAll('article')];
  const anchors = [...document.querySelectorAll('[data-open]')];
  const url = new URL(location.href);
  const copies = readCopies(url.searchParams.get('bill'));
  let form = articles.find(a => '#' + a.id === location.hash)?.id || 'tale';
  let revision = 0;
  edit.hidden = pass.hidden = false;
  root.querySelector('#notice [data-bill]').hidden = true;

  function print() {
    revision++;
    feedback.replaceChildren();
    const { bill, phrases, lines, bias } = telling(copies.at(-1));
    for (const article of articles) article.hidden = article.id !== form;
    for (const a of anchors) {
      if (a.closest('.winter-forms') && a.dataset.open === form) a.setAttribute('aria-current', 'true');
      else a.removeAttribute('aria-current');
    }
    for (const el of root.querySelectorAll('[data-bill]')) el.textContent = bill;
    for (const [key, line] of Object.entries(lines)) root.querySelector('[data-' + key + ']').textContent = line;
    buttons.forEach((button, i) => {
      button.textContent = phrases[i];
      button.setAttribute('aria-label', phrases[i] + ', change ' + ['payer', 'recipient', 'payment'][i]);
      button.disabled = copies.length >= MAX_COPIES;
    });
    edit.querySelector('[data-count]').textContent = 'Copy ' + copies.length + (copies.length === MAX_COPIES ? ' · full, undo to edit' : '');
    edit.querySelector('[data-undo]').disabled = edit.querySelector('[data-reset]').disabled = copies.length === 1;
    edit.querySelector('details').hidden = copies.length === 1;
    edit.querySelector('ol').replaceChildren(...copies.slice(0, -1).map(code =>
      Object.assign(document.createElement('li'), { textContent: telling(code).bill })));
    const game = pass.querySelector('a');
    game.href = '/pie/?bias=' + bias;
    game.textContent = 'Play The Pie Game with ' + bias.replace('_', ' ') + ' jokes →';
  }

  function save() {
    const here = new URL(location.href);
    if (copies.length === 1) here.searchParams.delete('bill');
    else here.searchParams.set('bill', copies.join('-'));
    history.replaceState(history.state, '', here);
    print();
    feedback.textContent = telling(copies.at(-1)).bill;
  }
  buttons.forEach((button, i) => button.addEventListener('click', () => {
    if (copies.length < MAX_COPIES) copies.push(turnPhrase(copies.at(-1), i));
    save();
  }));
  edit.querySelector('[data-undo]').onclick = () => { copies.pop(); save(); };
  edit.querySelector('[data-reset]').onclick = () => { copies.splice(0, copies.length, ORIGINAL); save(); };
  function reveal(id) {
    form = id;
    print();
    root.scrollIntoView();
  }
  for (const a of anchors) a.addEventListener('click', event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    history.pushState(null, '', '#' + a.dataset.open);
    reveal(a.dataset.open);
    if (!a.closest('.winter-forms')) root.querySelector('.winter-forms [aria-current]').focus({ preventScroll: true });
  });
  window.addEventListener('popstate', () => {
    const here = new URL(location.href);
    copies.splice(0, copies.length, ...readCopies(here.searchParams.get('bill')));
    form = articles.find(a => '#' + a.id === here.hash)?.id || form;
    print();
  });
  pass.querySelector('button').onclick = async () => {
    const link = new URL('/', location.origin);
    link.searchParams.set('bill', copies.join('-'));
    link.hash = form;
    const version = revision;
    try {
      await navigator.clipboard.writeText(link.href);
      if (version === revision) feedback.textContent = copies.length === 1 ? 'Original link copied.' : 'Link copied with all ' + copies.length + ' copies.';
    } catch {
      if (version !== revision) return;
      const field = Object.assign(document.createElement('input'), { readOnly: true, value: link.href });
      field.setAttribute('aria-label', 'Copy this link');
      feedback.replaceChildren(field);
      field.select();
    }
  };
  print();
  if (articles.some(a => '#' + a.id === location.hash)) root.scrollIntoView();
}
