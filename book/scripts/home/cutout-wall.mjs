import { cuts, cutPath, strips, witnesses } from '../modules/chapter-cuts.mjs';

const root = document.querySelector('#cutouts');
const group = root.querySelector('.cut-threads');
const wipe = root.querySelector('.cut-wipe input');
const over = root.querySelector('[data-over]');
const under = root.querySelector('[data-under]');
const next = root.querySelector('[data-next]');
const call = root.querySelector('[data-call]');
const portrait = root.querySelector('[data-witness]');
let strip, index;
const plates = [
  'A cracked egg in a furrow ringed by berries.', 'A dark egg floats in a circular grove.', 'An egg rests on the dunes between two paths.',
  'Keys surround an egg on a windblown table.', 'A book floats above a glowing egg and a fault in the floor.', 'An egg holds court among lanterns.',
  'A purple egg and berries lean against a stone.', 'An egg by a well with a book in the water.', 'Shards of light lead to an egg.',
  'Timber braces meet at a dark egg.', 'An egg sits in an open golden flower.', 'The waters part around an egg at a bridge.',
  'An egg by a ledger faces an oval doorway.', 'A hat hangs above a figure in ink on a green hillside.', 'A drawing in ink on a record sheet.',
  'A curtain divides the table and the wash tub.', 'A form with an ink drawing and boxes for the answers.', 'A bell tower fills with flour.',
  'A glazed pane in a lamplit street.', 'A wooden sluice divides the waters.', 'A lantern and a steaming grate on wet cobbles.',
  'A copper chute curls into a basket.', 'A circle drawn on a school board.', 'A courtyard seen through wooden shutters.',
  'Two glowing ovens in a bakehouse.', 'The long feast table under lanterns.'
];

function lift() {
  const value = Number(wipe.value);
  over.style.clipPath = 'inset(0 0 0 ' + value + '%)';
  under.alt = value ? plates[strip.chapters[index] - 1] : '';
  over.alt = value === 100 ? '' : cuts[strip.chapters[index]][0];
  wipe.setAttribute('aria-valuetext', value === 0 ? 'Cutout' : value === 100 ? 'Original plate' : value + '% original plate');
}

function show(chapter, record = true, called = false) {
  strip = strips.find(s => s.chapters.includes(chapter)) || strips[0];
  index = Math.max(0, strip.chapters.indexOf(chapter));
  const n = strip.chapters[index];
  const nn = String(n).padStart(2, '0');
  const last = index === strip.chapters.length - 1;
  buttons.forEach((button, i) => button.setAttribute('aria-pressed', String(strips[i] === strip)));
  const count = root.querySelector('[data-count]');
  const line = root.querySelector('[data-line]');
  call.textContent = called ? 'Back to cutout' : 'Call a witness';
  portrait.hidden = !called;
  over.hidden = under.hidden = wipe.parentElement.hidden = called;
  if (called) {
    const [name, alt, quote] = witnesses[strip.witness];
    portrait.src = '/book/images/cutouts/' + strip.witness + '.webp';
    portrait.alt = alt;
    count.textContent = 'Witness · ' + name;
    line.textContent = quote;
  } else {
    over.src = cutPath(n);
    under.src = '/book/images/thumbs/' + nn + '.webp';
    lift();
    count.textContent = strip.name + ' · ' + (index + 1) + ' of ' + strip.chapters.length;
    line.textContent = cuts[n][1];
  }
  const read = root.querySelector('[data-read]');
  read.href = '/book/chapter/' + nn + '/';
  read.textContent = 'Read Chapter ' + nn + ' →';
  const source = root.querySelector('[data-source]');
  source.textContent = strip.folio + ' ↗';
  source.href = 'https://spwashi.com/design/folios/' + strip.source;
  next.textContent = last ? 'Start again ↻' : 'Next cutout →';
  if (record) {
    const url = new URL(location.href);
    url.searchParams.set('cut', String(n));
    if (called) url.searchParams.set('witness', '1');
    else url.searchParams.delete('witness');
    url.hash = 'cutouts';
    history.replaceState(history.state, '', url);
  }
}

const buttons = strips.map(s => {
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = s.name;
  button.onclick = () => show(s.chapters[0]);
  group.append(button);
  return button;
});
function step(direction) {
  const chapters = strip.chapters;
  show(chapters[(index + direction + chapters.length) % chapters.length]);
}
group.hidden = next.parentElement.hidden = false;
call.onclick = () => show(strip.chapters[index], true, portrait.hidden);
wipe.oninput = lift;
next.onclick = () => step(1);
root.querySelector('[data-back]').onclick = () => step(-1);
function restore() {
  const params = new URL(location.href).searchParams;
  show(Number(params.get('cut')), false, params.get('witness') === '1');
}
window.addEventListener('popstate', restore);
restore();
