/**
 * pie/ui/ledger-io.mjs — Setup › Ledger › Yours: the game as one line of Spw to copy and read back, and beginning
 * again in part. The line and the setting aside are modules/save-line.mjs's; this draws them.
 *
 * Every change here sets the old game aside first, then reloads the page, so the carry in memory cannot write the
 * old record back over the new one; and the page says what happened when it opens again.
 */
import { writeSave, readSave, sayRead, takeSave, beginAgain, putBack, asideNow, SCOPES } from '../../../modules/save-line.mjs';

const NOTE_KEY = 'lore.pie.ledger.said';

/** The note a change left for the page that opens after it, said once. */
export function ledgerNote() {
  try {
    const note = sessionStorage.getItem(NOTE_KEY);
    if (note) sessionStorage.removeItem(NOTE_KEY);
    return note || '';
  } catch { return ''; }
}

/**
 * @param {{ nodeOf: (tag: string, cls?: string, text?: string) => HTMLElement, boardLineNow: () => string,
 *   readBoardLine: (line: string) => { view: Record<string, unknown> }, release: string, total: number,
 *   freeze: () => void, pasted?: () => string }} deps
 */
export function ledgerIO({ nodeOf, boardLineNow, readBoardLine, release, total, freeze, pasted = () => '' }) {
  const ls = window.localStorage;
  const changeThenReload = (note, act) => {
    freeze();
    act();
    try { sessionStorage.setItem(NOTE_KEY, note); } catch { /* the page still reloads */ }
    window.location.reload();
  };
  const button = (cls, text, onClick) => {
    const b = nodeOf('button', cls, text);
    b.type = 'button';
    b.addEventListener('click', onClick);
    return b;
  };
  /* A change that cannot be taken back in one tap asks once: the first tap arms it, the second does it. */
  const twoStep = (text, sure, act) => {
    const b = button('pie-setup-give', text, () => {
      if (b.dataset.armed) { act(); return; }
      b.dataset.armed = '1';
      b.textContent = sure;
      b.setAttribute('aria-pressed', 'true');
      setTimeout(() => { delete b.dataset.armed; b.textContent = text; b.setAttribute('aria-pressed', 'false'); }, 4000);
    });
    b.setAttribute('aria-pressed', 'false');
    return b;
  };

  // ─── Out: the line ───
  const line = writeSave(ls, { release, at: new Date().toISOString().slice(0, 10), board: boardLineNow() });
  const shown = nodeOf('code', 'pie-setup-save-line', line);
  const copy = button('pie-setup-give', 'Copy the line', async () => {
    try { await navigator.clipboard.writeText(line); copy.textContent = 'Copied'; } catch { copy.textContent = 'Select it and copy'; }
    setTimeout(() => { copy.textContent = 'Copy the line'; }, 1600);
  });
  const out = nodeOf('div', 'pie-setup-save');
  out.append(shown, copy);

  // ─── In: read a line, then take it ───
  const field = /** @type {HTMLTextAreaElement} */ (nodeOf('textarea', 'pie-setup-save-field'));
  field.rows = 3;
  field.spellcheck = false;
  field.placeholder = '^save{ … }';
  field.setAttribute('aria-label', 'A saved game to read');
  field.value = pasted();
  const heard = nodeOf('p', 'pie-setup-note');
  heard.setAttribute('role', 'status');
  const take = nodeOf('span', 'pie-setup-save-take');
  const read = () => {
    const got = readSave(field.value, { total });
    heard.textContent = got.ok
      ? `This line holds ${sayRead(got)}${got.at ? `, saved ${got.at}` : ''}.${got.unknown.length ? ` Not taken: ${got.unknown.slice(0, 4).join('; ')}${got.unknown.length > 4 ? '…' : ''}.` : ''} Taking it sets your own game aside first.`
      : 'Nothing in it was a saved game: a line starts ^save{ and ends }.';
    take.replaceChildren(...(got.ok ? [twoStep('Take this game', 'Sure? Take it', () => changeThenReload(
      `Took a saved game: ${sayRead(got)}. Your own is set aside; Setup › Ledger › Yours puts it back.`,
      () => takeSave(ls, got, (board) => readBoardLine(board).view)))] : []));
  };
  const readBtn = button('pie-setup-give', 'Read the line', read);
  if (field.value) read();
  const inBox = nodeOf('div', 'pie-setup-save');
  inBox.append(field, readBtn, take, heard);

  // ─── Begin again, in part ───
  const scopes = nodeOf('div', 'pie-setup-again');
  Object.entries(SCOPES).forEach(([id, s]) => {
    const row = nodeOf('p', 'pie-setup-again-row');
    row.append(twoStep(`Begin ${s.name.toLowerCase()} again`, `Sure? Set ${s.name.toLowerCase()} aside`, () => changeThenReload(
      `${s.name} begun again: ${s.says}, set aside. Setup › Ledger › Yours puts it back.`,
      () => beginAgain(ls, /** @type {keyof typeof SCOPES} */ (id)))), nodeOf('small', '', ` ${s.says}`));
    scopes.append(row);
  });
  const aside = asideNow(ls);
  const back = aside ? (() => {
    const p = nodeOf('p', 'pie-setup-aside');
    let when = 'earlier';
    try { when = new Date(aside.at).toLocaleString(undefined, { day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit' }); } catch { /* earlier */ }
    p.append(`Set aside ${when}: you ${aside.why}. `, twoStep('Put it back', 'Sure? Put it back', () => changeThenReload(
      'Put back what was set aside, exactly as it was.', () => putBack(ls))));
    return p;
  })() : null;

  return [
    nodeOf('p', 'pie-setup-subhead', 'Your game, as a line'),
    nodeOf('p', 'pie-setup-note', 'Everything this browser keeps of the game, as one line of Spw: carries, practice, dares, the almanac, recipes, what you have met, and how the board is set. Copy it to keep, or to carry to another browser. Paste one anywhere on this page, or below, to read it.'),
    out,
    inBox,
    nodeOf('p', 'pie-setup-subhead', 'Begin again'),
    nodeOf('p', 'pie-setup-note', 'Start part of the game over. What is cleared is set aside first, so it can be put back; Setup’s choices always stay. The book’s own fresh copy, for everything you have read, is in the reading nook.'),
    ...(back ? [back] : []),
    scopes
  ];
}
