/**
 * The roadside pantry: what the carrier has saved, and what it can be turned into.
 *
 * Its summary says what is saved even while it is folded, so it is only opened when there is something to do. Each
 * choice says beside it what it still needs (pie/sim/pantry.mjs pantryNeeds): a choice that cannot be had is marked,
 * not hidden, and a tap on it says why in the status line instead of doing nothing.
 *
 * @param {{ root: Element, nodeOf: (tag: string, cls?: string, text?: string) => HTMLElement,
 *   trades: ReadonlyArray<{ id: string, name: string, crust: number, filling: number }>,
 *   read: () => string,
 *   now: () => { live: boolean, stock: Array<[string, string]>, brief: string,
 *     needs: { eat: string, bane: string, trades: Record<string, string> } },
 *   eatBoon: () => string, tasteBane: () => string, trade: (item: any) => string }} deps
 */
export function initPantry({ root, nodeOf, trades, read, now, eatBoon, tasteBane, trade }) {
  const pantry = /** @type {HTMLDetailsElement} */ (nodeOf('details', 'pie-pantry'));
  const summary = nodeOf('summary', '', 'Pantry');
  const brief = nodeOf('span', 'pie-pantry-brief');
  summary.append(brief);
  pantry.append(summary);

  const stock = nodeOf('dl', 'pie-pantry-stock');
  pantry.append(stock);
  const status = nodeOf('p', 'pie-pantry-status');
  status.setAttribute('role', 'status');

  /** @type {Array<{ button: HTMLElement, why: HTMLElement, need: () => string }>} */
  const rows = [];
  let n = 0;
  const choice = (into, label, need, action) => {
    const row = nodeOf('div', 'pie-pantry-choice');
    const button = nodeOf('button', '', label);
    const why = nodeOf('small', 'pie-pantry-why');
    why.id = `pie-pantry-why-${(n += 1)}`;
    /** @type {HTMLButtonElement} */ (button).type = 'button';
    button.setAttribute('aria-describedby', why.id);
    button.addEventListener('click', () => {
      const missing = need();
      // A choice not yet to be had says why, and spends nothing.
      status.textContent = missing ? missing : `${action()} ${read()}`;
      paint();
    });
    row.append(button, why);
    into.append(row);
    rows.push({ button, why, need });
  };

  const hands = nodeOf('div', 'pie-pantry-group');
  hands.append(nodeOf('p', 'pie-pantry-head', 'From your hands'));
  choice(hands, 'Eat a boonberry in this room · 10% filling', () => now().needs.eat, eatBoon);
  choice(hands, 'Stir in a baneberry pinch · steadies, but draws trouble', () => now().needs.bane, tasteBane);

  const kitchen = nodeOf('div', 'pie-pantry-group');
  kitchen.append(
    nodeOf('p', 'pie-pantry-head', 'Trade at the kitchen'),
    nodeOf('p', 'pie-pantry-note', 'Flour and filling for a named recipe, three slices of it; the kitchen supplies the rest. Each trade leaves enough for a whole slice.')
  );
  trades.forEach((item) => choice(kitchen, `${item.name} · ${Math.round(item.crust * 100)}% flour + ${Math.round(item.filling * 100)}% filling`,
    () => now().needs.trades[item.id] || '', () => trade(item)));

  const inspect = nodeOf('button', 'pie-pantry-inspect', 'Say everything I carry');
  /** @type {HTMLButtonElement} */ (inspect).type = 'button';
  inspect.addEventListener('click', () => { status.textContent = read(); });

  pantry.append(hands, kitchen, inspect, status);

  function paint() {
    const at = now();
    brief.textContent = at.brief ? ` · ${at.brief}` : '';
    stock.replaceChildren(...at.stock.flatMap(([label, value]) => [nodeOf('dt', '', label), nodeOf('dd', '', value)]));
    stock.hidden = !at.live;
    rows.forEach(({ button, why, need }) => {
      const missing = need();
      why.textContent = missing;
      if (missing) button.setAttribute('aria-disabled', 'true');
      else button.removeAttribute('aria-disabled');
    });
  }

  pantry.addEventListener('toggle', () => { if (pantry.open) { status.textContent = read(); paint(); } });
  // The summary keeps count while folded; the choices keep their reasons while open. Cheap: a few reads a second.
  setInterval(() => { if (!document.hidden) paint(); }, 700);
  paint();
  root.querySelector('.pie-tools')?.after(pantry);
  return pantry;
}
