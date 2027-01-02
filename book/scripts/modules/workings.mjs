// @ts-check
// The reader can unfold one layer at a time. Only a deliberate change to the
// preference travels. Following a link or peeking at a single joint stays local.
/** @param {HTMLDetailsElement | null} outer */
export function bindWorkings(outer) {
  const inner = outer?.querySelector('details');
  if (!outer || !inner) return;
  const key = 'lore.workings.v1';
  const label = document.createElement('label');
  label.className = 'workings-depth';
  const select = document.createElement('select');
  for (const [value, name] of [['story', 'Story only'], ['how', 'How it works'], ['table', 'Table test']]) {
    select.add(new Option(name, value));
  }
  label.append('Detail on other pages ', select);
  outer.append(label);
  try { select.value = localStorage.getItem(key) || 'story'; } catch { /* One visit. */ }
  const reveal = () => {
    if (location.hash === '#workings') outer.open = true;
  };
  outer.open = select.value === 'how' || select.value === 'table';
  inner.open = select.value === 'table';
  reveal();
  window.addEventListener('hashchange', reveal);
  select.addEventListener('change', () => {
    inner.open = select.value === 'table';
    try { localStorage.setItem(key, select.value); } catch { /* One visit. */ }
    if (select.value === 'story') {
      outer.open = false;
      outer.querySelector('summary')?.focus({ preventScroll: true });
    }
  });
  return () => window.removeEventListener('hashchange', reveal);
}

// The keepsakes, section tools and inventory above a chapter turn arrive
// after native fragment scrolling. Let the first user input take over.
/** @param {HTMLElement | null} root */
export function followInitialTurn(root) {
  const hash = location.hash;
  if (!root || !['#another-turn', '#workings'].includes(hash)) return;
  const target = root.querySelector(hash);
  if (!target) return;
  const input = new AbortController();
  const observer = new ResizeObserver(() => {
    if (location.hash !== hash) return stop();
    target.scrollIntoView({ block: 'start', behavior: 'instant' });
  });
  const stop = () => {
    observer.disconnect();
    input.abort();
    clearTimeout(timer);
  };
  const timer = setTimeout(stop, 4000);
  for (const type of ['pointerdown', 'keydown', 'wheel', 'touchstart', 'pagehide']) {
    window.addEventListener(type, stop, { signal: input.signal, passive: true, capture: true });
  }
  observer.observe(root);
  return stop;
}
