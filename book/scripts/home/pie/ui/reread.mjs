// @ts-check
/** @typedef {{ chapter:number, title:string, text:string, href?:string }} Entry */

/** Keep the two streams separate so a run of asides cannot displace prose.
 * @param {Entry[]} entries @param {Entry} item */
export function rememberLine(entries, item) {
  const last = entries.at(-1);
  if (!item.text || (last?.chapter === item.chapter && last.title === item.title && last.text === item.text)) return;
  entries.push(item);
  if (entries.length > 12) entries.shift();
}

/** @param {Entry[]} passages @param {Entry[]} events @param {boolean} preferEvents */
export function reread(passages, events, preferEvents) {
  if (!events.length && !passages.length) return null;
  const panel = document.createElement('section');
  panel.className = 'pie-reread';
  panel.setAttribute('aria-label', 'Read back through this carry');
  const tools = document.createElement('div');
  const page = document.createElement('div');
  page.setAttribute('aria-live', 'polite');
  page.setAttribute('aria-atomic', 'true');
  const heading = document.createElement('strong');
  const words = document.createElement('p');
  const link = document.createElement('a');
  link.textContent = 'Read in the book ↗';
  link.target = '_blank';
  link.rel = 'noopener';
  page.append(heading, words);
  panel.append(tools, page, link);
  let list = (preferEvents && events.length) || !passages.length ? events : passages;
  const positions = new Map([[events, events.length - 1], [passages, passages.length - 1]]);
  /** @param {string} label @param {() => void} action */
  function button(label, action) {
    const control = document.createElement('button');
    control.type = 'button';
    control.textContent = label;
    control.addEventListener('click', action);
    tools.append(control);
    return control;
  }
  const prose = button('Passages', () => show(passages));
  const notes = button('Events', () => show(events));
  const older = button('←', () => show(list, -1));
  const newer = button('→', () => show(list, 1));
  older.setAttribute('aria-label', 'Previous entry');
  newer.setAttribute('aria-label', 'Next entry');
  prose.disabled = !passages.length;
  notes.disabled = !events.length;
  /** @param {Entry[]} entries @param {number} [step] */
  function show(entries, step = 0) {
    list = entries;
    const index = (positions.get(list) ?? 0) + step;
    positions.set(list, index);
    const item = list[index];
    prose.setAttribute('aria-pressed', String(list === passages));
    notes.setAttribute('aria-pressed', String(list === events));
    older.disabled = !index;
    newer.disabled = index === list.length - 1;
    heading.textContent = `Ch. ${item.chapter} · ${item.title} · ${index + 1}/${list.length}`;
    words.textContent = item.text;
    link.hidden = !item.href;
    if (item.href) link.href = item.href;
    else link.removeAttribute('href');
  }
  show(list);
  return panel;
}
