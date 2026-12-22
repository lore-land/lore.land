// @ts-check
/** Both decks filter the rendered cards, so face-down text, portraits and
 * discovery rules stay with the host. Repainting a deck keeps its filter.
 * @param {HTMLElement} grid @param {string} label */
export function frameDeck(grid, label) {
  const old = grid.previousElementSibling;
  const previous = old?.matches('[data-deck-filter]') ? old : null;
  const filters = document.createElement('div');
  filters.dataset.deckFilter = '';
  filters.dataset.frame = 'nook';
  filters.setAttribute('role', 'group');
  filters.setAttribute('aria-label', label);
  const cards = [...grid.children];
  grid.dataset.shelfGrid = '';
  const values = [['all', 'All cards'], ['turned', 'Turned'], ['hidden', 'Still to meet']];
  const status = document.createElement('span');
  status.setAttribute('role', 'status');
  /** @param {string} value */
  function filter(value) {
    filters.dataset.show = value;
    for (const b of filters.querySelectorAll('button')) b.setAttribute('aria-pressed', String(b.value === value));
    let shown = 0;
    for (const card of cards) {
      const visible = value === 'all' || card.getAttribute('data-face') === value;
      card.toggleAttribute('hidden', !visible);
      if (visible) shown++;
    }
    status.textContent = shown ? shown + (shown === 1 ? ' card' : ' cards') : value === 'turned' ? 'Meet someone in a chapter or the lanes.' : 'Every card has turned.';
  }
  for (const [value, text] of values) {
    const button = document.createElement('button');
    button.type = 'button';
    button.value = value;
    button.textContent = text;
    button.onclick = () => filter(value);
    filters.append(button);
  }
  filters.append(status);
  filter(previous?.getAttribute('data-show') || 'all');
  if (previous) previous.replaceWith(filters);
  else grid.before(filters);
}
