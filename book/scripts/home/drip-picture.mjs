// The named readings are public. A visitor’s own caption goes only into
// the picture they explicitly save. No form post, URL or reading mark.
const readings = {
  pipe: ['Grey counts the drips. The kitten counts the ones that get away.', 'Can Grey reroute the heat before Night fixes the leak?', 'rnobogbg'],
  cat: ['“Cats don’t get a bill.”', 'Green has eight house calls and three drops. Which neighbor can help?', 'gggggggg'],
  keeper: ['“Does anyone know you’re doing this?”', 'The Keeper fell asleep between two drops. Who could cover a second shift?', 'lglngbgo'],
  gold: ['The Keeper of the Drip wore the last drop as an earring.', 'A golden drop remembers the root it came from. Give it back for two turns.', 'mmogozgo']
};

export function bindPicture(panel, propose) {
  const controls = panel.querySelector('.drip-loop');
  const select = controls.querySelector('select');
  const input = controls.querySelector('input');
  const status = controls.querySelector('[role=status]');
  const caption = panel.querySelector('.drip figcaption');
  const art = panel.querySelector('.drip img');
  function refresh() {
    const [line, prompt] = readings[select.value];
    caption.textContent = input.value.trim() || line;
    controls.querySelector('[data-prompt]').textContent = prompt;
    status.textContent = '';
  }
  controls.hidden = false;
  select.onchange = input.oninput = refresh;
  refresh();
  controls.querySelector('[data-order]').onclick = () => {
    if (!propose(readings[select.value][2])) status.textContent = 'Choose “Plan another watch” below to replace the current shift.';
  };
  controls.querySelector('[data-picture]').onclick = async () => {
    const line = caption.textContent;
    const detail = select.options[select.selectedIndex].text;
    try {
      await art.decode();
      const canvas = document.createElement('canvas');
      canvas.width = 1200;
      canvas.height = 980;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#081b32';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(art, 0, 0, 1200, 667);
      ctx.textAlign = 'center';
      ctx.font = 'italic 48px Georgia, serif';
      ctx.fillStyle = '#fff2d8';
      const lines = [''];
      for (const word of line.split(/\s+/)) {
        const next = (lines.at(-1) + ' ' + word).trim();
        if (lines.at(-1) && ctx.measureText(next).width > 1090) lines.push(word);
        else lines[lines.length - 1] = next;
      }
      const spacing = Math.min(60, 218 / lines.length);
      ctx.font = 'italic ' + Math.min(48, spacing * .84) + 'px Georgia, serif';
      lines.forEach((text, i) => ctx.fillText(text, 802 + (i - (lines.length - 1) / 2) * spacing, 1090));
      ctx.fillStyle = '#ffcf80';
      ctx.font = '26px Georgia, serif';
      ctx.fillText(detail + '   ✦   lore.land/#night-watch', 600, 937);
      const a = document.createElement('a');
      a.download = 'grey-on-watch.png';
      a.href = canvas.toDataURL('image/png');
      a.click();
    } catch {
      status.textContent = 'The picture could not be saved. Try again once the illustration loads.';
    }
  };
}
