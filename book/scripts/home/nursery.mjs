import { guestHere } from '../modules/guests.mjs';

// Each telling keeps one shell and one witness. Personal lettering only
// enters the local print. A guest can change either reading independently.
const keepers = [
  ['Grey', 'Grey wants the knocks to come up the pipe, so he can tell the council the oven is earning its place.',
    'He holds a cup to the pipe. One high note splits in two where the pearl forks. He pads the iron rack with his scarf.',
    'A rasp in the pipe grows louder each time the house heats up. Grey eases the rack away from the braid. Silence. Then two taps.',
    'Grey counts four dark spots to a breath, the same as the street boiler. He turns the steam aside before it fogs the pores.'],
  ['Gremalda', 'Gremalda has brought a pot. The last nest she found kept a garden through a winter.',
    'She lets one root fork beside the pearl. By dawn its two tips have turned away from the tender edge. She moves the pot back a hand’s width.',
    'She wets the rush mat under the egg. A green shoot noses through the lacing. Does she cut her first spring shoot or risk a knot?',
    'She trains a berry cane over the oven. At the first long pause, a berry lights. She leaves it.'],
  ['The mother', '“The first answer is sacred,” says the dragon. She told the little one it could make a sound before the town found a use for it.',
    'She cups the soft edge under a wing. When a new branch appears she asks the mayor to take his measuring string outside.',
    'She loosens one loop with a tooth and waits. By dawn a second loop has loosened from the other side.',
    'She leaves a rest in the lullaby. One light comes back on by itself. The children copy the rest.']
];
const marks = [
  ['Fork', 'Keep the first fork. Draw the next one as a letter that can be read two ways.', '#284961'],
  ['Unwind', 'Keep the braid. Let one strand slip loose and finish a word on the next page.', '#713718'],
  ['Breathe', 'Keep the spiral. Leave a gap for a breath and ask the next artist to place one star.', '#84263a']
];

// The sitter weighs more than the shell. Swapping them is a different reading.
const SHELL_LEAN = ['bone', 'bone', 'boon'];
const KEEPER_LEAN = ['bone', 'boon', 'bane'];
const LEAN_AS = { boon: 'a gift', bane: 'a bill', bone: 'a frame' };

/** A sitting is one shell and one keeper. Lettering never leaves the device.
 * @param {number} shell @param {number} keeper */
export function nestReading(shell, keeper) {
  const witness = keepers[keeper];
  const mark = marks[shell];
  if (!witness || !mark) return null;
  const sitter = KEEPER_LEAN[keeper];
  const material = SHELL_LEAN[shell];
  const genre = sitter === material ? sitter : sitter + ':2,' + material + ':1';
  const href = '/book/chapter/01/?' + (sitter === material ? 'lens=' + sitter : 'genre=' + genre) + '#the-warm-furrow';
  const as = sitter === material
    ? 'Read the furrow as ' + LEAN_AS[sitter] + '.'
    : 'Read the furrow as ' + LEAN_AS[sitter] + ', with ' + LEAN_AS[material] + ' still in it.';
  return { keeper: witness[0], belief: witness[1], care: witness[2 + shell], mark: mark[0], draw: mark[1], genre, href, as };
}

function letterPrint(canvas, sheet, shell, keeper, name) {
  const ctx = canvas.getContext('2d');
  const tile = sheet.naturalWidth / 3;
  ctx.fillStyle = '#fff3db';
  ctx.fillRect(0, 0, 1080, 1280);
  ctx.drawImage(sheet, shell * tile, 0, tile, sheet.naturalHeight, 0, 94, 1080, 1080);
  ctx.fillStyle = ctx.strokeStyle = marks[shell][2];
  ctx.strokeRect(25, 25, 1030, 1230);
  ctx.textAlign = 'center';
  ctx.font = '32px Georgia, serif';
  ctx.fillText('D R A G O N   D A Y     ✦     ' + keepers[keeper][0].toUpperCase(), 540, 82);
  ctx.font = 'italic 70px Georgia, serif';
  ctx.fillText(name, 540, 1220, 950);
  // The same word forks, crosses or pulses on its way up the margin.
  const letters = Array.from(name.toUpperCase());
  for (const side of [-1, 1]) {
    for (let i = 0; i < 20; i++) {
      const y = 918 - i * 38;
      const x = 540 + side * (441 - Math.max(0, i - 12) * 8);
      const spread = shell === 0 ? Math.max(0, i - 13) * 9 : shell === 1 ? Math.sin(i * .65) * 29 : 0;
      ctx.font = (shell === 2 ? [19,26,36,26][i % 4] : 29) + 'px Georgia, serif';
      for (const dx of spread ? [spread, -spread] : [0]) ctx.fillText(letters[i % letters.length], x + dx, y);
    }
  }
  canvas.setAttribute('aria-label', name + ' · ' + marks[shell][0] + ' lettering · ' + keepers[keeper][0]);
}

/** While Santa is about (modules/guests.mjs) the egg has a hat, one picture to an account and in their order. */
function dressNest(root) {
  if (!guestHere('santa')) return;
  const hats = document.createElement('figure');
  hats.className = 'nest-hats';
  hats.dataset.frame = 'plate';
  hats.innerHTML = [
    'A shell of overlapping mussel pearl in a red hat with a long white fringe.',
    'A shell of small gold husks in a tall red hat that has begun to fall over.',
    'A shell lit red and amber from inside, in a red hat. It is standing on two thin legs.'
  ].map((alt, i) => `<img src="/book/images/home/egg-hat-${i + 1}.webp" width="480" height="664" loading="lazy" decoding="async" alt="${alt}">`).join('')
    + '<figcaption>Until the New Year the egg has a hat. All three accounts agree about the hat. Only the children’s gives it legs.</figcaption>';
  root.querySelector('.nest-accounts').after(hats);
  window.addEventListener('lore:new-year', () => hats.remove(), { once: true });
}

export function bindNursery(root) {
  dressNest(root);
  const shells = [...root.querySelectorAll('.nest-plates button')];
  const accounts = [...root.querySelectorAll('.nest-accounts section')];
  const voices = [...root.querySelectorAll('.nest-voices button')];
  const sheet = root.querySelector('.nest-plates img');
  const details = root.querySelector('details');
  const canvas = root.querySelector('canvas');
  const input = root.querySelector('input');
  const save = root.querySelector('[data-print]');
  const pass = root.querySelector('[data-nest-link]');
  const frame = root.querySelector('.nest-plates');
  const triptych = sheet.alt;
  const status = details.querySelector('[role=status]');
  const feedback = root.querySelector('.nest-care > [role=status]');
  let shell = /** @type {number | null} */ (null);
  let keeper = /** @type {number | null} */ (null);
  function draw() {
    canvas.hidden = save.disabled = true;
    if (!details.open) return;
    if (shell === null || keeper === null) {
      status.textContent = 'Choose a shell and someone to sit with it.';
      return;
    }
    if (!sheet.complete || !sheet.naturalWidth) {
      status.textContent = sheet.complete ? 'The illustration could not be loaded.' : 'Preparing the print…';
      return;
    }
    status.textContent = '';
    letterPrint(canvas, sheet, shell, keeper, input.value.trim() || marks[shell][0]);
    canvas.hidden = save.disabled = false;
  }
  function show(update) {
    const reading = shell !== null && keeper !== null ? nestReading(shell, keeper) : null;
    sheet.alt = shell === null ? triptych : ['Pearl branches on a chalk shell.', 'A golden egg laced with sweetgrass.', 'A spiral of golden pores on a berry-red shell.'][shell];
    if (shell === null) frame.removeAttribute('data-shell');
    else {
      frame.dataset.shell = String(shell);
      frame.style.setProperty('--shell', String(shell));
    }
    shells.forEach((b, i) => b.setAttribute('aria-pressed', String(i === shell)));
    voices.forEach((b, i) => b.setAttribute('aria-pressed', String(i === keeper)));
    accounts.forEach((a, i) => { a.hidden = shell !== null && i !== shell; });
    root.querySelector('[data-belief]').textContent = keeper === null ? '' : keepers[keeper][1];
    root.querySelector('[data-care]').textContent = reading ? reading.care : '';
    root.querySelector('[data-draw]').textContent = shell === null ? '' : marks[shell][1];
    if (shell !== null) input.placeholder = marks[shell][0];
    pass.hidden = !reading;
    const furrow = root.querySelector('[data-furrow]');
    furrow.hidden = !reading;
    if (reading) {
      furrow.href = reading.href;
      furrow.textContent = reading.as;
    }
    feedback.replaceChildren();
    draw();
    if (update && reading) {
      const here = new URL(location.href);
      here.searchParams.set('nest', '' + shell + keeper);
      here.hash = 'nursery';
      history.replaceState(history.state, '', here);
    }
  }
  function restore() {
    const raw = new URL(location.href).searchParams.get('nest');
    if (/^[012]{2}$/.test(raw || '')) {
      shell = Number(raw[0]);
      keeper = Number(raw[1]);
    } else {
      shell = keeper = null;
    }
    show(false);
  }
  shells.forEach((b, i) => { b.onclick = () => { shell = i; show(true); }; });
  voices.forEach((b, i) => { b.onclick = () => { keeper = i; show(true); }; });
  shells[0].parentElement.hidden = root.querySelector('.nest-care').hidden = false;
  window.addEventListener('popstate', restore);
  input.oninput = draw;
  details.ontoggle = draw;
  sheet.addEventListener('load', draw);
  sheet.addEventListener('error', draw);
  save.onclick = () => {
    const a = document.createElement('a');
    a.download = 'dragon-day-' + shell + keeper + '.png';
    a.href = canvas.toDataURL('image/png');
    a.click();
  };
  root.querySelector('[data-nest-link]').onclick = async () => {
    const url = new URL('/?nest=' + shell + keeper + '#nursery', location.origin).href;
    try {
      await navigator.clipboard.writeText(url);
      feedback.textContent = 'Copied. Your lettering stays here.';
    } catch {
      const field = Object.assign(document.createElement('input'), { readOnly: true, value: url });
      field.setAttribute('aria-label', 'Link to this telling');
      feedback.replaceChildren(field);
      field.select();
    }
  };
  restore();
}
