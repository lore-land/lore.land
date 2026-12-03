/** The roadside pantry: a keyboard-readable view over the carry's choices. */
export function initPantry({ root, nodeOf, trades, read, eatBoon, tasteBane, trade }) {
  const pantry = nodeOf('details', 'pie-pantry');
  pantry.append(nodeOf('summary', '', 'Pantry · recipes and berries'));
  const status = nodeOf('p', 'pie-pantry-status');
  status.setAttribute('role', 'status');
  pantry.append(status);
  const choice = (label, action) => {
    const button = nodeOf('button', '', label);
    button.type = 'button';
    button.addEventListener('click', () => { status.textContent = action(); });
    pantry.append(button);
  };
  choice('Eat a boonberry in this room · 10% filling', eatBoon);
  choice('Stir in a baneberry pinch · steadies, but draws trouble', tasteBane);
  pantry.append(nodeOf('p', '', 'A place is kept for whoever arrives. Trade flour and filling for a named recipe; the kitchen supplies its special ingredients. Each trade leaves enough for a whole slice.'));
  trades.forEach((item) => choice(`${item.name} · ${Math.round(item.crust * 100)}% flour + ${Math.round(item.filling * 100)}% filling`, () => trade(item)));
  pantry.addEventListener('toggle', () => { if (pantry.open) status.textContent = read(); });
  root.querySelector('.pie-tools')?.after(pantry);
  return pantry;
}
