/**
 * pie/render/grounds.mjs — the road laid with a material (Setup › The board › Ground).
 *
 * A tile (modules/grounds.mjs) is a picture, and a picture under a game is trouble: dark ones swallow the ink, busy
 * ones hide a stone. So a tile is never painted as it is. Once, when it arrives, it is turned to relief: its own
 * brightness taken out, its light and dark brought to the same small swing whichever tile it is, and a little of its
 * colour left in. Laid over the place's own light, middle grey is nothing at all, so the road keeps the board's
 * palette and hour, and on a dark board the relief lifts instead of sinking.
 *
 * That is hard-light, and blending a scaled picture over the whole road that way took two thirds of the frame rate
 * where there is no graphics card to do it. Over any one grey, hard-light is only white or black at some opacity, so
 * the relief is kept as that (toVeil), set once into a strip at the screen's own scale, and copied down the road.
 *
 * Nothing is fetched until a road is laid with it, and until it has come the road is as drawn. It scrolls with the
 * ground; it never moves by itself.
 */
import { groundSrc } from '../../../modules/grounds.mjs';

const SIDE = 384;          // the relief's own size, in pixels
const LAID = 220;          // how wide one tile lies on the road, in the world's units (the road is 360)
const SWING = 0.03;        // how far light and dark part, at strength 1
const LIMIT = 0.11;        // and how far any one speck may go
const COLOUR = 0.12;       // how much of the material's own colour stays

/** Turn a tile's pixels to relief, in place: mean at middle grey, an even swing. Exported for its test. */
export function toRelief(data, strength = 1) {
  const n = data.length / 4;
  let sum = 0;
  let sq = 0;
  for (let i = 0; i < data.length; i += 4) {
    const l = (data[i] * 0.299 + data[i + 1] * 0.587 + data[i + 2] * 0.114) / 255;
    sum += l;
    sq += l * l;
  }
  const mean = sum / n;
  const spread = Math.sqrt(Math.max(1e-6, sq / n - mean * mean));
  const k = (SWING * strength) / spread;
  const limit = LIMIT * Math.min(1.25, strength);
  const hold = (v) => Math.max(-limit, Math.min(limit, v));
  for (let i = 0; i < data.length; i += 4) {
    const r = data[i] / 255;
    const g = data[i + 1] / 255;
    const b = data[i + 2] / 255;
    const l = r * 0.299 + g * 0.587 + b * 0.114;
    const lift = hold((l - mean) * k);
    const tint = COLOUR * strength;
    data[i] = 255 * (0.5 + lift + hold((r - l) * tint));
    data[i + 1] = 255 * (0.5 + lift + hold((g - l) * tint));
    data[i + 2] = 255 * (0.5 + lift + hold((b - l) * tint));
    data[i + 3] = 255;
  }
  return data;
}

/**
 * Turn relief to a veil, in place: a pixel that hard-light would lift becomes light at a little opacity, one it would
 * sink becomes dark, and middle grey is clear. Exactly hard-light for grey, on any paper; within a hair of it for colour.
 */
export function toVeil(data) {
  for (let i = 0; i < data.length; i += 4) {
    const r = data[i] / 127.5 - 1;
    const g = data[i + 1] / 127.5 - 1;
    const b = data[i + 2] / 127.5 - 1;
    const a = Math.max(Math.abs(r), Math.abs(g), Math.abs(b));
    if (a < 0.004) { data[i + 3] = 0; continue; }
    data[i] = 127.5 * (1 + r / a);
    data[i + 1] = 127.5 * (1 + g / a);
    data[i + 2] = 127.5 * (1 + b / a);
    data[i + 3] = 255 * Math.min(1, a);
  }
  return data;
}

const STRIPS = 3;          // strips kept: this place's, the next one's, and one over

export function createGrounds({ load = null } = {}) {
  /** id → the picture, or null while it is on its way or if it never came */
  const pictures = new Map();
  /** id at a strength → one tile, as a veil */
  const veils = new Map();
  /** a veil at a size on the screen → the whole road's worth of it, and one tile over to scroll by */
  const strips = new Map();
  const fetchPicture = load || ((src) => new Promise((resolve, reject) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  }));
  const ask = (id) => {
    if (pictures.has(id)) return pictures.get(id);
    pictures.set(id, null);
    fetchPicture(groundSrc(id)).then((img) => pictures.set(id, img)).catch(() => { /* the road stays as drawn */ });
    return null;
  };
  const veilOf = (id, strength) => {
    const key = `${id}:${strength}`;
    if (veils.has(key)) return veils.get(key);
    const img = ask(id);
    if (!img) return null;
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = SIDE;
    const c = canvas.getContext('2d', { willReadFrequently: true });
    c.drawImage(img, 0, 0, SIDE, SIDE);
    try {
      const pixels = c.getImageData(0, 0, SIDE, SIDE);
      toVeil(toRelief(pixels.data, strength));
      c.putImageData(pixels, 0, 0);
    } catch { veils.set(key, null); return null; }
    veils.set(key, canvas);
    return canvas;
  };
  const stripOf = (id, strength, w, h, scale) => {
    const key = `${id}:${strength}:${Math.round(w)}:${Math.round(h)}:${scale.toFixed(3)}`;
    const kept = strips.get(key);
    if (kept) return kept;
    const veil = veilOf(id, strength);
    if (!veil) return null;
    const side = Math.max(1, Math.round(LAID * scale));      // whole pixels, so a copy lands on the grid
    const canvas = document.createElement('canvas');
    canvas.width = Math.ceil(w * scale);
    canvas.height = Math.ceil(h * scale) + side;
    const c = canvas.getContext('2d');
    c.imageSmoothingQuality = 'high';
    for (let y = 0; y < canvas.height; y += side) for (let x = 0; x < canvas.width; x += side) c.drawImage(veil, x, y, side, side);
    const strip = { canvas, side };
    if (strips.size >= STRIPS) strips.delete(strips.keys().next().value);
    strips.set(key, strip);
    return strip;
  };
  return {
    /** Fetch a ground before it is needed (the next chapter's, as this one ends). */
    ready: (id) => { ask(id); },
    has: (id) => Boolean(pictures.get(id)),
    /**
     * Lay it on the road. Returns whether anything was laid.
     * @param {CanvasRenderingContext2D} ctx
     */
    lay(ctx, id, { x = 0, y, w, h, scroll = 0, alpha = 1, strength = 1 }) {
      if (alpha <= 0.01 || !groundSrc(id)) return false;
      const m = ctx.getTransform();
      const scale = Math.min(3, Math.hypot(m.a, m.b) || 1);
      const strip = stripOf(id, strength, w, h, scale);
      if (!strip) return false;
      const down = ((scroll % LAID) + LAID) % LAID;
      const from = strip.side - Math.min(strip.side, Math.round(down * scale));
      const [pw, ph] = [Math.min(strip.canvas.width, Math.round(w * scale)), Math.round(h * scale)];
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(strip.canvas, 0, from, pw, ph, x, y, w, h);
      ctx.restore();
      return true;
    }
  };
}
