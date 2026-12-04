// @ts-check
/**
 * pie/render/fauna.mjs — the land's creatures, drawn, and living at the sides of the road.
 *
 * Every creature in the almanac has a body here, and every chapter has the residents the almanac gives it (its home
 * creatures and its echoes) and whoever the passage beside the carry is naming. They keep to the road's edges, the far
 * sky and under the paving, small and pale: nothing here knocks, is thrown at or is kept. A wonder up the lanes is the
 * one to step to; these are its neighbours going about their business.
 *
 * Habits are the almanac's own notes: torch-ants wait while one relights a torch, echo-wrens are heard again a beat
 * late, gate-pigeons sleep through everything, hum-crickets go quiet when someone is near, early-bees wait, geese fly
 * in nines, remainder-moths never close a lap, and the lag-stag is only ever its hoofprints.
 *
 * planFauna() is pure: the same moment gives the same animals. drawFauna() and drawCreature() paint them.
 */

/** @typedef {{ id: string, name?: string, kind?: string, motion?: string, terms?: string[], home?: number, echoes?: number[], made_in?: string }} Wonder */
/** @typedef {{ id: string, motion: string, terms: string[] }} Creature */
/** @typedef {'edge' | 'sky' | 'under'} Band */
/** @typedef {{ id: string, shape: string, x: number, y: number, s: number, a: number, flip: boolean, t: number, band: Band, state: '' | 'startled' | 'hushed' | 'waiting' | 'echo' }} Sprite */
/** @typedef {{ ink: string, paper: string, accent: string, gold: string, hearth: string, berry: string, muted: string, night: string }} Palette */

export const DENSITY = Object.freeze({ none: 0, about: 1, teeming: 2 });

/** Each creature's body, and which of the page's own tones it wears. */
export const BODIES = Object.freeze(/** @type {Record<string, [string, keyof Palette]>} */ ({
  'torch-ants': ['ant', 'hearth'], 'echo-wrens': ['wren', 'hearth'], 'lag-stag': ['prints', 'muted'],
  'rehearsal-moths': ['moth', 'muted'], 'salt-whales': ['whale', 'accent'], 'signal-skinks': ['skink', 'accent'],
  weathercocks: ['rooster', 'muted'], 'hum-crickets': ['cricket', 'accent'], 'pane-snails': ['snail', 'accent'],
  'gate-pigeons': ['pigeon', 'muted'], 'oath-moths': ['moth', 'berry'], remembrancers: ['fish', 'muted'],
  'jazz-geese': ['goose', 'muted'], 'chimney-swifts': ['swift', 'ink'], 'load-beetles': ['beetle', 'hearth'],
  'crown-wasps': ['wasp', 'gold'], 'early-bees': ['bee', 'gold'], 'seam-otters': ['otter', 'hearth'],
  'ink-herons': ['heron', 'berry'], 'shelf-owls': ['owl', 'hearth'], 'hob-deer': ['deer', 'hearth'],
  'page-fox': ['fox', 'muted'], 'remainder-moths': ['moth', 'gold'], 'frill-lichen': ['lichen', 'muted'],
  'cellar-mice': ['mouse', 'muted']
}));

/** @param {Wonder} w @returns {Creature} */
const asCreature = (w) => ({ id: w.id, motion: w.motion || 'stays', terms: w.terms?.length ? w.terms : [w.name || w.id] });

/** Every creature the almanac holds that the book made (lane-made things live only in the almanac). @param {Wonder[]} wonders */
export const herdOf = (wonders) => wonders.filter((w) => w.kind === 'creature' && w.made_in !== 'lanes' && BODIES[w.id]).map(asCreature);

/** A chapter's residents: the creatures at home there first, then its echoes. All of them, not a chosen six. @param {number} n @param {Wonder[]} wonders */
export function residentsOf(n, wonders) {
  const here = wonders.filter((w) => w.kind === 'creature' && w.made_in !== 'lanes' && BODIES[w.id] && (w.home === n || (w.echoes || []).includes(n)));
  return here.sort((a, b) => Number(b.home === n) - Number(a.home === n)).map(asCreature);
}

const plain = (/** @type {string} */ text) => String(text || '').replace(/[’']/g, "'").toLowerCase();
const escape = (/** @type {string} */ text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** The creatures a passage names, by their own terms as whole words (a plural counts). @param {string} text @param {Creature[]} herd */
export function namedBy(text, herd) {
  const line = plain(text);
  if (!line) return [];
  return herd.filter((c) => c.terms.some((term) => new RegExp(`(^|[^a-z])${escape(plain(term))}(e?s)?($|[^a-z])`).test(line)));
}

/* How long one set of residents holds the sides before the next takes a turn. */
export const TURN = 14;

const hash = (/** @type {string} */ id) => { let h = 7; for (let i = 0; i < id.length; i += 1) h = (h * 31 + id.charCodeAt(i)) % 9973; return h; };
const wrap = (/** @type {number} */ v, /** @type {number} */ span) => ((v % span) + span) % span;

/**
 * Who is about, where, and doing what.
 * @param {{ residents: Creature[], named?: Creature[], density: number, t: number, scroll: number, W: number, H: number,
 *   verge?: boolean, carrier?: { x: number, y: number } | null, still?: boolean }} at
 * @returns {Sprite[]}
 */
export function planFauna({ residents, named = [], density, t, scroll, W, H, verge = false, carrier = null, still = false }) {
  if (!density) return [];
  const clock = still ? 0 : t;
  const ground = still ? 0 : scroll;
  const slots = density > 1 ? 8 : 3;
  const turn = residents.length > slots ? Math.floor(clock / TURN) : 0;
  /** Whoever the page names comes out first; the residents take turns in the places left. */
  const out = [...named];
  for (let i = 0; i < residents.length && out.length < Math.max(slots, named.length); i += 1) {
    const next = residents[(i + turn * slots) % residents.length];
    if (!out.some((c) => c.id === next.id)) out.push(next);
  }
  /** @type {Sprite[]} */
  const sprites = [];
  out.forEach((creature, i) => {
    const body = BODIES[creature.id];
    if (!body) return;
    const shape = body[0];
    const h = hash(creature.id);
    const side = i % 2 ? 1 : -1;
    const edge = side < 0 ? (verge ? -15 : 9) : W - (verge ? -15 : 9);
    const flip = side > 0;
    const span = H + 140;
    // Each side's neighbours are set at even stations along it, so a crowd is a procession and not a heap.
    const stations = Math.ceil(out.length / 2);
    const station = Math.floor(i / 2) * (span / stations) + (side > 0 ? span / (stations * 2) : 0);
    const passing = (/** @type {number} */ k, /** @type {number} */ rate = 1) => wrap(station + k * (span / (stations * 2)) + ground * rate, span) - 70;
    const near = (/** @type {number} */ x, /** @type {number} */ y) => Boolean(carrier) && Math.abs(/** @type {{x:number}} */ (carrier).x - x) < 58 && Math.abs(/** @type {{y:number}} */ (carrier).y - 18 - y) < 62;
    /** @param {Partial<Sprite> & { x: number, y: number }} s */
    const add = (s) => sprites.push({ id: creature.id, shape, s: 0.72, a: 0.82, flip, t: clock + (h % 17), band: 'edge', state: '', ...s });
    const copies = density > 1 ? 2 : 1;

    if (shape === 'prints') {
      // A beat late and a step apart: each print presses after the one before. There is no stag.
      for (let k = 0; k < 5; k += 1) {
        const y = passing(0) + k * 15;
        const pressed = still ? 1 : Math.max(0, Math.min(1, wrap(clock, 3.2) - k * 0.45));
        if (pressed > 0) add({ x: edge + (k % 2 ? 3 : -3), y, a: 0.55 * pressed, s: 0.6 });
      }
      return;
    }
    if (shape === 'whale') {
      // Under the paving, vast and slow; the road is its roof.
      add({ x: W * 0.5 + Math.sin(clock * 0.12 + h) * W * 0.22, y: wrap(h + ground * 0.22, H + 300) - 150, s: 3.4, a: 0.13, band: 'under', flip: Math.cos(clock * 0.12 + h) < 0 });
      return;
    }
    if (shape === 'goose') {
      // Nine, in a ragged line, honking in uneven time.
      const along = wrap(clock * 21 + h, W + 220) - 110;
      for (let k = 0; k < 9; k += 1) {
        const arm = k % 2 ? 1 : -1;
        const rank = Math.ceil(k / 2);
        add({ x: along - rank * 11, y: 112 + arm * rank * 6 + Math.sin(clock * 3.1 + k * (k % 3 ? 1.7 : 2.9)) * 2.5, s: 0.42, a: 0.66, band: 'sky', flip: false, t: clock + k * 0.37 });
      }
      return;
    }
    if (shape === 'swift') {
      add({ x: wrap(clock * 78 + h, W + 300) - 150, y: 96 + Math.sin(clock * 2.3 + h) * 26, s: 0.55, band: 'sky', flip: false });
      return;
    }
    if (shape === 'ant') {
      // A lit street along the edge. One has stopped to relight a torch, and the line behind waits.
      const head = passing(0, 0.55);
      const waiting = !still && wrap(clock, 9) > 6;
      for (let k = 0; k < 6; k += 1) {
        add({ x: edge + Math.sin(k * 1.9) * 2, y: head + k * 11 + (waiting ? 0 : Math.sin(clock * 5 + k) * 1.5), s: 0.5, a: 0.85, state: waiting && k === 0 ? 'waiting' : '', t: clock + k });
      }
      return;
    }
    for (let k = 0; k < copies; k += 1) {
      const x = edge;
      if (shape === 'moth') {
        // Laps that never close: each comes round a little past where it began.
        const lap = clock * (1.5 + k * 0.3) + h;
        const r = 7 + wrap(lap * 0.1618, 1) * 5;
        add({ x: x + Math.cos(lap * 1.03) * 5, y: 118 + k * 150 + (h % 130) + Math.sin(lap) * r, s: 0.55 });
        continue;
      }
      if (shape === 'bee' || shape === 'wasp') {
        // Early-bees wait where a flower will be; crown-wasps pace round their paper.
        const calm = shape === 'bee';
        const y = passing(k, 0.35);
        const startled = !calm && near(x, y);
        add({ x: x + Math.sin(clock * (calm ? 7 : 3) + k) * (calm ? 1 : 4), y: y - (startled ? 14 : 0), s: 0.55, state: startled ? 'startled' : calm ? 'waiting' : '' });
        continue;
      }
      if (shape === 'pigeon') {
        // Asleep on a counterweight, riding it up and down. Nothing wakes it.
        add({ x, y: 190 + k * 170 + (h % 90) + Math.sin(clock * 0.7 + k * 2) * 46, state: 'waiting' });
        continue;
      }
      if (shape === 'wren') {
        const y = passing(k);
        const startled = near(x, y);
        const hop = still ? 0 : Math.max(0, Math.sin(clock * 5 + k)) * 4 + (startled ? 16 : 0);
        add({ x, y: y - hop, state: startled ? 'startled' : '' });
        // Said again, a beat late, a little way up the road.
        add({ x, y: y - 22 - (still ? 0 : Math.max(0, Math.sin((clock - 0.55) * 5 + k)) * 4), a: 0.28, s: 0.5, state: 'echo' });
        continue;
      }
      const motion = creature.motion;
      // A roamer ambles a little ahead and behind its station.
      const amble = motion === 'roams' ? Math.sin(clock * 0.8 + h + k) * 14 : 0;
      const wander = motion === 'roams' ? Math.sin(clock * 0.9 + h + k) * (verge ? 7 : 4) : motion === 'swims' ? Math.sin(clock * 2.4 + k) * 1.5 : 0;
      const y = passing(k) + amble;
      const close = near(x, y);
      const hushed = shape === 'cricket' && close;
      const startled = close && (motion === 'roams' || motion === 'flies');
      add({ x: x + wander - (startled ? side * (verge ? -7 : 4) : 0), y: y - (startled ? 9 : 0), a: motion === 'swims' ? 0.55 : 0.85, state: hushed ? 'hushed' : startled ? 'startled' : '' });
    }
  });
  return sprites;
}

/**
 * One creature, about 26 by 20 at size 1, facing left (flip to face right).
 * @param {CanvasRenderingContext2D} ctx
 * @param {string} shape
 * @param {{ x: number, y: number, s?: number, t?: number, flip?: boolean, state?: string, fill: string, line: string, glow: string, light: string }} how
 */
export function drawCreature(ctx, shape, { x, y, s = 1, t = 0, flip = false, state = '', fill, line, glow, light }) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(flip ? -s : s, s);
  ctx.fillStyle = fill;
  ctx.strokeStyle = line;
  ctx.lineWidth = 1.4;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const oval = (/** @type {number} */ cx, /** @type {number} */ cy, /** @type {number} */ rx, /** @type {number} */ ry, /** @type {number} */ turn = 0) => { ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, turn, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); };
  const path = (/** @type {number[]} */ ...p) => { ctx.beginPath(); ctx.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) ctx.lineTo(p[i], p[i + 1]); ctx.stroke(); };
  const shut = (/** @type {number[]} */ ...p) => { ctx.beginPath(); ctx.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) ctx.lineTo(p[i], p[i + 1]); ctx.closePath(); ctx.fill(); ctx.stroke(); };
  const dot = (/** @type {number} */ cx, /** @type {number} */ cy, /** @type {number} */ r, /** @type {string} */ ink = line) => { ctx.save(); ctx.fillStyle = ink; ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill(); ctx.restore(); };
  const shine = (/** @type {number} */ cx, /** @type {number} */ cy, /** @type {number} */ r) => { const g = ctx.createRadialGradient(cx, cy, 0.5, cx, cy, r); g.addColorStop(0, glow); g.addColorStop(1, 'rgba(255, 220, 140, 0)'); ctx.save(); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill(); ctx.restore(); };
  const flap = Math.sin(t * (state === 'startled' ? 26 : 11));
  switch (shape) {
    case 'ant':
      shine(-7, -7, state === 'waiting' ? 9 + flap * 3 : 7);
      [[-4, 0, 2.6], [0, 0, 2.2], [5, 0, 3.4]].forEach(([cx, cy, r]) => oval(cx, cy, r, r * 0.85));
      [-3, 1, 4].forEach((lx) => path(lx, 1, lx - 2, 6));
      path(-5, -1, -7, -7);
      dot(-7, -7.5, 1.6, glow);
      break;
    case 'wren':
      oval(0, 0, 8, 6.5);
      oval(-6, -5, 4.2, 4);
      shut(-10, -5, -14, -4, -10, -3);
      shut(6, -2, 12, -11, 9, 0);
      path(-2, 6, -3, 10); path(3, 6, 3, 10);
      dot(-7, -6, 1);
      path(-1, -1, 5, 2 + flap);
      break;
    case 'moth': {
      const open = 0.55 + Math.abs(flap) * 0.45;
      [-1, 1].forEach((w) => { shut(0, -2, w * 12 * open, -9, w * 13 * open, 0, 0, 1); shut(0, 1, w * 9 * open, 3, w * 6 * open, 9, 0, 4); dot(w * 8 * open, -4, 1.5, light); });
      path(0, -4, 0, 6); path(0, -4, -3, -9); path(0, -4, 3, -9);
      break;
    }
    case 'whale':
      ctx.beginPath(); ctx.moveTo(-14, 1); ctx.bezierCurveTo(-14, -10, 4, -9, 9, -1); ctx.lineTo(15, -6); ctx.lineTo(13, 1); ctx.lineTo(16, 6); ctx.lineTo(8, 3); ctx.bezierCurveTo(2, 10, -14, 9, -14, 1); ctx.fill(); ctx.stroke();
      dot(-9, -2, 0.9);
      break;
    case 'skink':
      oval(-1, 0, 7, 3.2);
      oval(-9, -0.5, 3.4, 2.6);
      ctx.beginPath(); ctx.moveTo(6, 0); ctx.quadraticCurveTo(12, 5 * flap, 15, -4 * flap); ctx.stroke();
      [[-5, -3, -7, -7], [-5, 3, -7, 7], [3, -3, 6, -6], [3, 3, 6, 6]].forEach((p) => path(...p));
      dot(-10, -1.4, 0.8);
      break;
    case 'rooster': {
      // Iron, on its spindle: it votes by turning.
      ctx.save(); ctx.scale(Math.cos(t * 0.7) < 0 ? -1 : 1, 1);
      shut(-5, 2, -6, -7, -2, -4, 4, -2, 11, -11, 10, 1, 4, 5);
      shut(-6, -7, -5, -11, -3, -8);
      path(-7, -6, -10, -5);
      ctx.restore();
      path(0, 5, 0, 12); path(-7, 12, 7, 12);
      break;
    }
    case 'cricket':
      oval(0, 1, 8, 4);
      oval(-8, 0, 3.4, 3.2);
      path(1, -2, 6, -9, 12, 6); path(-3, 4, -5, 9); path(-9, -3, -15, -9);
      if (state !== 'hushed') { ctx.save(); ctx.globalAlpha *= 0.7; [11, 15].forEach((r) => { ctx.beginPath(); ctx.arc(3, -3, r, -1.7, -0.9); ctx.stroke(); }); ctx.restore(); }
      break;
    case 'snail':
      shut(-3, -8, 10, -9, 11, 4, -2, 5);   // a shell of one old pane
      path(0, -5, 7, 1);
      ctx.beginPath(); ctx.moveTo(-12, 7); ctx.quadraticCurveTo(-4, 3, 12, 7); ctx.stroke();
      path(-11, 6, -13, -1); path(-8, 5, -8, -2);
      dot(-13, -1.5, 1.2); dot(-8, -2.5, 1.2);
      break;
    case 'pigeon':
      oval(1, 1, 10, 7.5);
      oval(-6, -4, 4.6, 4.4);
      shut(9, 0, 16, 3, 9, 5);
      path(-9, -5, -6.5, -4.4);   // eyes shut
      path(-1, 8, -1, 11); path(4, 8, 4, 11);
      break;
    case 'fish':
      ctx.beginPath(); ctx.moveTo(-11, 0); ctx.quadraticCurveTo(-2, -8, 7, 0); ctx.quadraticCurveTo(-2, 8, -11, 0); ctx.fill(); ctx.stroke();
      shut(7, 0, 14, -5 + flap, 14, 5 + flap);
      dot(-6, -1, 1);
      break;
    case 'goose':
      oval(2, 0, 8, 4.2);
      path(-4, -1, -11, -4); dot(-12, -4.4, 2.2);
      path(0, -1, 5, -9 * flap - 2, 11, -3 * flap);
      break;
    case 'swift':
      oval(0, 0, 5, 2.4);
      shut(-1, -1, 9, -9 - flap * 2, 3, 0); shut(-1, 1, 9, 9 + flap * 2, 3, 0);
      path(5, 0, 11, -3); path(5, 0, 11, 3);
      break;
    case 'beetle':
      oval(0, 0, 8, 7);
      path(0, -7, 0, 7);
      oval(-9, 0, 3, 3.4);
      [-4, 1, 5].forEach((lx) => { path(lx, -6, lx + 2, -10); path(lx, 6, lx + 2, 10); });
      break;
    case 'wasp':
    case 'bee':
      ctx.save(); ctx.fillStyle = light; ctx.globalAlpha *= 0.7; oval(-1, -7, 3.4, 5.4, -0.5 + flap * 0.25); oval(5, -7, 3.2, 5, 0.5 - flap * 0.25); ctx.restore();
      oval(1, 0, 8, 5.2);
      path(-1, -5, -1, 5); path(4, -4.6, 4, 4.6);
      oval(-8, 0, 3.2, 3.2);
      if (shape === 'wasp') { path(9, 0, 13, 1); shut(-11, -4, -10, -10, -8, -6, -6, -10, -5, -4); }
      break;
    case 'otter':
      ctx.beginPath(); ctx.moveTo(-10, 0); ctx.quadraticCurveTo(0, -8, 8, 0); ctx.quadraticCurveTo(14, 5, 17, -2); ctx.quadraticCurveTo(10, 9, -10, 3); ctx.closePath(); ctx.fill(); ctx.stroke();
      oval(-11, -1, 4.6, 4);
      dot(-13, -2, 0.9); path(-15, 1, -19, 2);
      ctx.save(); ctx.globalAlpha *= 0.6; path(-16, 8, 16, 8); ctx.restore();
      break;
    case 'heron':
      oval(2, -1, 7.5, 5);
      ctx.beginPath(); ctx.moveTo(-3, -3); ctx.bezierCurveTo(-10, -6, 0, -12, -6, -15); ctx.stroke();
      dot(-6.5, -15, 2.4); path(-8, -15, -15, -13);
      path(1, 4, 0, 14); path(5, 3, 7, 14);
      ctx.save(); ctx.globalAlpha *= 0.3; path(-6, 16, 10, 16); ctx.restore();
      break;
    case 'owl':
      oval(0, 0, 8, 10);
      shut(-7, -7, -8, -13, -3, -9); shut(7, -7, 8, -13, 3, -9);
      [-3.4, 3.4].forEach((ex) => { oval(ex, -3, 3, 3); dot(ex, -3, 1.2); });
      path(0, 0, 0, 2.4);
      path(-11, 11, 11, 11);
      break;
    case 'deer':
    case 'fox': {
      const fox = shape === 'fox';
      oval(2, 0, 9, 5);
      oval(-8, -5, 4, 3.6);
      path(-10, -4, -14, -3);
      if (fox) { shut(-10, -7, -10, -13, -6.5, -8); ctx.beginPath(); ctx.moveTo(10, -1); ctx.quadraticCurveTo(21, -9, 17, 4); ctx.quadraticCurveTo(14, 4, 10, 2); ctx.fill(); ctx.stroke(); }
      else { path(-8, -8, -11, -15, -14, -14); path(-11, -15, -8, -17); path(-6, -8, -4, -14, -1, -14); path(11, -2, 13, -5); }
      [-4, 0, 5, 9].forEach((lx, i) => path(lx, 4, lx + (i % 2 ? flap : -flap), 12));
      dot(-9, -5.5, 0.9);
      break;
    }
    case 'lichen':
      for (let i = 0; i < 9; i += 1) { const a = i * 2.4; oval(Math.cos(a) * (3 + (i % 3) * 3), Math.sin(a) * (3 + (i % 3) * 2.4), 3.4, 2.6, a); }
      break;
    case 'mouse':
      oval(0, 1, 8, 5);
      oval(-7, -1, 4, 3.4);
      oval(-6, -5.5, 2.6, 2.6);
      dot(-9, -1.4, 0.9);
      ctx.beginPath(); ctx.moveTo(8, 3); ctx.quadraticCurveTo(15, 8, 12, -3); ctx.stroke();
      ctx.save(); ctx.setLineDash([2, 2]); path(-16, 8, 16, 8); ctx.restore();   // a trailing ribbon
      break;
    case 'prints':
      [-3, 3].forEach((hx) => { ctx.beginPath(); ctx.ellipse(hx, 0, 2.2, 4.6, hx > 0 ? 0.22 : -0.22, 0, Math.PI * 2); ctx.fillStyle = line; ctx.fill(); });
      break;
    default:
      oval(0, 0, 8, 6);
  }
  ctx.restore();
}

/**
 * @param {CanvasRenderingContext2D} ctx
 * @param {Sprite[]} sprites
 * @param {{ colors: Palette, mix: (a: string, b: string, t: number) => string }} paint
 */
export function drawFauna(ctx, sprites, { colors, mix }) {
  sprites.forEach((sprite) => {
    const tone = colors[BODIES[sprite.id]?.[1] || 'muted'];
    ctx.save();
    ctx.globalAlpha *= sprite.a * (sprite.state === 'hushed' ? 0.55 : 1);
    drawCreature(ctx, sprite.shape, {
      x: sprite.x, y: sprite.y, s: sprite.s, t: sprite.t, flip: sprite.flip, state: sprite.state,
      fill: mix(tone, colors.paper, 0.42), line: mix(tone, colors.ink, 0.35), glow: mix(colors.gold, 'rgb(255, 244, 214)', 0.35), light: mix(colors.paper, 'rgb(255, 255, 255)', 0.5)
    });
    ctx.restore();
  });
}

/**
 * A creature as a specimen on a card: drawn large, standing on a short ground line, in the page's own colours once
 * kept; before that, only its shape in the ground's shadow, a clue to look for. False if the almanac has no body for it.
 * @param {CanvasRenderingContext2D} ctx
 * @param {string} id
 * @param {{ x: number, y: number, s?: number, t?: number, kept: boolean, colors: Palette, mix: (a: string, b: string, t: number) => string }} how
 */
export function drawSpecimen(ctx, id, { x, y, s = 2, t = 1.3, kept, colors, mix }) {
  const body = BODIES[id];
  if (!body) return false;
  const [shape, tone] = body;
  const sky = ['goose', 'swift', 'moth', 'bee', 'wasp'].includes(shape);
  const under = shape === 'whale' || shape === 'fish';
  ctx.save();
  // Its ground: a short line, a shadow under it, or water for those that swim.
  ctx.strokeStyle = mix(colors.ink, colors.paper, 0.7);
  ctx.lineWidth = 1;
  if (under) {
    ctx.setLineDash([3, 4]);
    [-6, 6].forEach((dy) => { ctx.beginPath(); ctx.moveTo(x - 16 * s, y + dy - 10 * s); ctx.lineTo(x + 16 * s, y + dy - 10 * s); ctx.stroke(); });
    ctx.setLineDash([]);
  } else {
    ctx.fillStyle = mix(colors.ink, colors.paper, kept ? 0.86 : 0.9);
    ctx.beginPath(); ctx.ellipse(x, y + 11 * s + (sky ? 6 * s : 0), 13 * s, 2.4 * s, 0, 0, Math.PI * 2); ctx.fill();
  }
  const ink = colors[tone];
  const paint = kept
    ? { fill: mix(ink, colors.paper, 0.3), line: mix(ink, colors.ink, 0.55), glow: mix(colors.gold, 'rgb(255, 244, 214)', 0.35), light: mix(colors.paper, 'rgb(255, 255, 255)', 0.5) }
    : { fill: mix(colors.ink, colors.paper, 0.72), line: mix(colors.ink, colors.paper, 0.62), glow: 'rgba(0, 0, 0, 0)', light: mix(colors.ink, colors.paper, 0.78) };
  drawCreature(ctx, shape, { x, y: y - (sky ? 4 * s : 0), s: shape === 'whale' ? s * 0.9 : s, t, ...paint });
  ctx.restore();
  return true;
}

/** Whether the almanac draws this creature. @param {string} id */
export const hasSpecimen = (id) => Boolean(BODIES[id]);
