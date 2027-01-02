// @ts-check
// First transients measured on the decoded takes. Lattice's 200 BPM is double time.
// Keep 32 beats at 100 BPM, reading a fresh region on each conductor beat.
const takes = {
  lattice: { url: new URL('../../../../audio/kinetic/lattice.mp3', import.meta.url), start: 0.035 },
  viscosity: { url: new URL('../../../../audio/kinetic/viscosity.mp3', import.meta.url), start: 0.14 },
  refraction: { url: new URL('../../../../audio/kinetic/refraction.mp3', import.meta.url), start: 0.075 },
  suspension: { url: new URL('../../../../audio/kinetic/suspension.mp3', import.meta.url), start: 1.2 }
};
/** @typedef {keyof typeof takes} Voice */
/** @typedef {{speed:number, wobble:number, jumping:boolean, turn:number, combo:number}} Motion */
/** @typedef {Partial<Record<Voice,number>> & {kineticSolo?:string, kineticResponse?:number, kineticBand?:number}} Mix */
const voices = /** @type {Voice[]} */ (Object.keys(takes));
/** @param {number} x */
const unit = x => Math.min(1, Math.max(0, x));

/** @param {number} k sixteenth @param {Motion} motion @param {Mix} view */
export function kineticPlan(k, motion, view) {
  const beat = Math.floor(k / 4);
  const response = view.kineticResponse ?? 1;
  const momentum = unit((motion.speed - 100) / 220) * response;
  const risk = unit(motion.wobble) * response;
  const turn = motion.turn * response;
  const lift = motion.jumping ? response : 0;
  const solo = view.kineticSolo || 'all';
  const space = 1 - 0.65 * risk;
  const gains = {
    lattice: (beat % 4 ? 0.085 : 0.12) * space,
    viscosity: (0.075 + momentum * 0.12) * (1 - lift * 0.7),
    refraction: (turn ? 0.13 : beat % 8 === 7 ? 0.075 : 0) * space,
    suspension: 0.14 + lift * 0.4 + risk * 0.25
  };
  return voices.flatMap(voice => {
    if (solo !== 'all' && solo !== voice) return [];
    const gain = gains[voice] * (view[voice] ?? 1);
    if (!gain) return [];
    const air = voice === 'suspension';
    const beatIndex = air ? (beat % 16) : beat % 32;
    const pan = voice === 'refraction' ? turn * 0.65 : 0;
    const cutoff = voice === 'viscosity' ? 350 + 2100 * momentum : air ? 1400 + 4200 * lift : 14000;
    const length = voice === 'refraction' ? 0.45 + 0.45 * unit(motion.combo / 6) * response : 1;
    return [{ voice, gain, pan, cutoff, length, offset: takes[voice].start + beatIndex * 0.6 }];
  });
}

/** @param {BaseAudioContext} ctx @param {AudioNode} output */
export function createKinetic(ctx, output) {
  /** @type {Map<Voice, AudioBuffer>} */
  const buffers = new Map();
  /** @type {Set<AudioBufferSourceNode>} */
  const playing = new Set();
  let active = false;
  let airborne = false;
  /** @type {Promise<void> | undefined} */
  let loading;
  /** @type {Motion | undefined} */
  let held;
  /** @type {number | undefined} */
  let lane;
  let turn = 0;

  /** Load only on request. A failed voice can be retried on resume. */
  function prepare() {
    if (loading || buffers.size === voices.length) return loading;
    loading = Promise.all(voices.map(async voice => {
      if (buffers.has(voice)) return;
      try {
        const response = await fetch(takes[voice].url);
        if (!response.ok) return;
        buffers.set(voice, await ctx.decodeAudioData(await response.arrayBuffer()));
      } catch { /* The other voices can still play. */ }
    })).then(() => { loading = undefined; });
    return loading;
  }

  /** @param {boolean} on */
  function sync(on) {
    if (active === on) return;
    active = on;
    for (const node of playing) node.stop();
    if (!on) {
      airborne = false;
      lane = undefined;
      turn = 0;
      return;
    }
    void prepare();
  }

  /** @param {{k:number,in:number}[]} ahead @param {Omit<Motion, 'turn'> & {lane:number}} motion
   * @param {Mix & {kineticFollow?:string}} view @param {number} bpm @param {number} root */
  function pulse(ahead, motion, view, bpm, root) {
    if (!active) return;
    if (lane !== undefined && lane !== motion.lane) turn = Math.sign(motion.lane - lane);
    lane = motion.lane;
    airborne ||= motion.jumping;
    const beat = 60 / Math.max(30, bpm);
    for (const h of ahead) {
      if (h.k % 4) continue;
      if (!held || view.kineticFollow !== 'freeze') held = { ...motion, jumping: airborne, turn };
      schedule(h.k, held, view, beat, ctx.currentTime + h.in + 0.005, root);
      turn = 0;
      airborne = false;
    }
  }

  /** @param {number} k @param {Motion} motion @param {Mix} view @param {number} beat @param {number} t @param {number} root */
  function schedule(k, motion, view, beat, t, root) {
    for (const part of kineticPlan(k, motion, view)) {
      const buffer = buffers.get(part.voice);
      if (!buffer) continue;
      const node = ctx.createBufferSource();
      node.buffer = buffer;
      // Transpose pitched gestures to the nearest chapter tonic independently
      // of the lane speed. Only the percussion stretches with the clock.
      const octaves = Math.log2(root / 293.66);
      const pitched = part.voice === 'viscosity' || part.voice === 'refraction';
      const air = part.voice === 'suspension';
      const rate = air ? 1 : pitched ? 2 ** (octaves - Math.round(octaves)) : 0.6 / beat;
      node.playbackRate.value = rate;
      const filter = ctx.createBiquadFilter();
      filter.frequency.value = part.cutoff;
      const pan = ctx.createStereoPanner();
      pan.pan.value = part.pan;
      const env = ctx.createGain();
      const duration = Math.min(beat * part.length, pitched ? 0.6 / rate : beat);
      const fade = Math.min(duration / 4, air ? 0.08 : 0.008);
      const end = t + duration + (air ? fade : 0);
      env.gain.setValueAtTime(0, t);
      env.gain.linearRampToValueAtTime(part.gain, t + fade);
      env.gain.setValueAtTime(part.gain, end - fade);
      env.gain.linearRampToValueAtTime(0, end);
      node.connect(filter).connect(pan).connect(env).connect(output);
      playing.add(node);
      node.onended = () => {
        playing.delete(node);
        node.disconnect();
        filter.disconnect();
        pan.disconnect();
        env.disconnect();
      };
      node.start(t, part.offset, (end - t) * rate);
    }
  }

  /** Audition a fixed two-bar walk without changing the player's held motion.
   * @param {Mix} view @param {number} bpm @param {number} root @param {AbortSignal} signal */
  async function preview(view, bpm, root, signal) {
    await prepare();
    if (active || signal.aborted) return;
    const beat = 60 / bpm;
    const start = ctx.currentTime + 0.015;
    for (let i = 0; i < 8; i++) {
      const motion = { speed: 130 + i * 25, wobble: i === 5 ? 0.8 : 0, jumping: i === 4, turn: i === 2 ? 1 : i === 6 ? -1 : 0, combo: i };
      schedule(i * 4, motion, view, beat, start + i * beat, root);
    }
    signal.addEventListener('abort', () => {
      if (!active) for (const node of playing) node.stop();
    }, { once: true });
    return voices.filter(voice => !buffers.has(voice));
  }
  return { prepare, sync, pulse, preview };
}
