// @ts-check
/**
 * A chapter's pulse, nearest note, and four movements, written as a note.
 * A player or a generator may borrow it. The fit is a coincidence.
 * The sixteenth-note grid is not in the note.
 */
import { LEVEL_CELLS, PULSES, ROOTS, SHELF_ENTRY } from './harmony.mjs';

const NAMES = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];
const HOLD = Object.freeze({
  boon: 'Boon keeps a step up, the bright one.',
  bane: 'Bane keeps a semitone, just off the chord.',
  bone: 'Bone keeps a fifth.',
  bonk: 'Bonk keeps bane’s semitone, and knocks once.',
  honk: 'Honk keeps boon’s step, and answers late.'
});
const COLOUR = Object.freeze({
  marimba: 'a marimba',
  kalimba: 'a kalimba',
  vibes: 'a vibraphone',
  celesta: 'a celesta',
  musicBox: 'a music box',
  honk: 'a horn'
});

/** @param {number} hz */
export function pitchName(hz) {
  const n = Number(hz);
  if (!Number.isFinite(n) || n <= 0) return 'D';
  const midi = Math.round(12 * Math.log2(n / 440) + 69);
  return NAMES[((midi % 12) + 12) % 12];
}

/** @param {import('./harmony.mjs').LevelCell | null | undefined} cell */
function cellLine(cell) {
  if (!cell) return '';
  if (cell.harmony === 'swing_only') return 'The cell swings.';
  if (cell.comp === 'charleston') return 'The cell leans into a Charleston.';
  if (cell.bridge === 'backdoor') return 'The bridge comes in by a flat seventh.';
  if (cell.rising === 'pedal') return 'The rise holds one bass note.';
  if (cell.turnaround === 'withhold') return 'The last chord waits.';
  if (cell.turnaround === 'single') return 'The end is one note to a bar.';
  if (cell.turnaround === 'tries') return 'The end tries three times, then the root.';
  if (cell.guide === 'anticipate') return 'The line arrives a little early.';
  if (cell.rising === 'complement') return 'A softer line sits a third away.';
  return '';
}

/**
 * @param {{ chapter?: number, shelf?: string, lines?: string[] | string }} [opts]
 */
export function pocketNote({ chapter = 1, shelf = 'bone', lines = [] } = {}) {
  const ch = Math.min(26, Math.max(1, Math.floor(Number(chapter) || 1)));
  const force = Object.hasOwn(SHELF_ENTRY, shelf) ? shelf : 'bone';
  const cell = LEVEL_CELLS[ch];
  const brought = (Array.isArray(lines) ? lines : String(lines).split('\n')).map(line => line.trim()).filter(Boolean).slice(0, 8);
  const beats = PULSES[ch - 1];
  const near = pitchName(ROOTS[ch - 1]);
  const parts = [
    `Chapter ${String(ch).padStart(2, '0')}. About ${beats} beats in a minute, near ${near}.`,
    HOLD[force],
    `The chapter’s own colour is ${COLOUR[cell?.leadVoice || 'vibes'] || 'a vibraphone'}.`,
    'Opening, then rising, then a bridge, then the turn.',
    cellLine(cell),
    brought.length ? `Brought in, and not part of the tune:\n${brought.join('\n')}` : 'Nothing brought in to sing.'
  ].filter(Boolean);
  return {
    summary: `Near ${near} · ${beats} beats. ${HOLD[force]}`,
    note: parts.join('\n'),
    aside: 'The numbers were for the lanes. A track may borrow them. It does not owe the bar its shape.'
  };
}

/** @param {HTMLElement | null} root */
export function bindPocket(root) {
  if (!root) return;
  const chapter = root.querySelector('[data-chapter]');
  const shelf = root.querySelector('[data-shelf]');
  const note = root.querySelector('[data-note]');
  const summary = root.querySelector('[data-summary]');
  const aside = root.querySelector('[data-aside]');
  const status = root.querySelector('[role=status]');
  const replace = root.querySelector('[data-replace]');
  let written = '';
  const planNow = () => pocketNote({ chapter: Number(chapter.value), shelf: shelf.value });
  const write = () => {
    const plan = planNow();
    summary.textContent = plan.summary;
    aside.textContent = plan.aside;
    note.value = written = plan.note;
    replace.hidden = true;
    status.textContent = '';
  };
  const menusChanged = () => {
    const plan = planNow();
    summary.textContent = plan.summary;
    if (note.value === written) write();
    else {
      replace.hidden = false;
      status.textContent = 'Your edit stays. Replace the note to use this choice.';
    }
  };
  chapter.onchange = shelf.onchange = menusChanged;
  note.oninput = () => {
    const edited = note.value !== written;
    replace.hidden = !edited;
    if (!edited) status.textContent = '';
  };
  replace.onclick = write;
  root.querySelector('[data-copy]').onclick = async () => {
    try {
      await navigator.clipboard.writeText(note.value);
      status.textContent = 'Note copied.';
    } catch {
      status.textContent = 'Select the note and copy it yourself.';
    }
  };
  const numbered = [...chapter.options].map(option => option.value);
  fetch('/book/content/catalog.json').then(res => res.json()).then(data => {
    const chosen = chapter.value;
    const options = (data.chapters || []).filter(row => row?.number && row.title);
    if (options.length !== 26) return;
    chapter.replaceChildren(...options.map(row => new Option(`${String(row.number).padStart(2, '0')}  ${row.title}`, String(row.number))));
    chapter.value = numbered.includes(chosen) ? chosen : '1';
  }).catch(() => { /* the numbered menu stands */ });
  write();
}
