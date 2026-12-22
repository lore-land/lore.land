import { cuts, cutPath } from '../modules/chapter-cuts.mjs';

const controls = document.querySelector('.cut-controls [role=group]');
const chapters = [...document.querySelectorAll('.hub-chapter-list a')].map(link => {
  const nn = link.querySelector('.hub-ch-num').textContent;
  const img = link.querySelector('.hub-ch-thumb img');
  const log = link.querySelector('.hub-ch-log');
  return { nn, img, log, summary: log.textContent };
});
const buttons = controls.querySelectorAll('button');
controls.hidden = false;
buttons.forEach(button => {
  button.onclick = () => {
    const mode = button.dataset.coat;
    for (const b of buttons) b.setAttribute('aria-pressed', String(b === button));
    for (const { nn, img, log, summary } of chapters) {
      const n = Number(nn);
      if (!cuts[n]) continue;
      const [alt, joke] = cuts[n];
      const old = mode === 'plates';
      const path = old ? '/book/images/thumbs/' + nn + '.webp' : cutPath(n);
      if (img.getAttribute('src') !== path) img.src = path;
      img.alt = old ? '' : alt;
      log.textContent = mode === 'jokes' ? joke : summary;
    }
  };
});
