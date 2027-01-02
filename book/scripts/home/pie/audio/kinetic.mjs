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
// Four beats of dynamics. Positive bows dip toward the partner, negative ones spring up.
// Each row is [drum level, bass level, glass attack, air swell, carrier bow, Boof's bound].
const exchanges = {
  boof: [
    [1.2, 1, 0.12, 0, 0, 1], [0.6, 0.8, 0, 0.08, -1, 0],
    [1.1, 1, 0.09, 0, 0, 0.7], [0.85, 1.15, 0, 0.04, -0.55, 0]
  ],
  bread_neighbor: [
    [0.4, 0.65, 0, 0.05, 0.6, 0], [0.55, 0.85, 0, 0.14, 1, 0],
    [0.7, 1.05, 0.08, 0.09, -0.45, 0], [0.95, 1, 0, 0.03, -0.2, 0]
  ],
  clown: [
    [0.65, 1.1, 0, 0, 0.35, 0], [1.25, 1.1, 0.13, 0.04, -1, 0],
    [0.45, 0.55, 0, 0, 0, 0], [1.15, 1, 0.07, 0.03, -0.6, 0]
  ],
  clerk: [
    [1.35, 0.8, 0.1, 0, 1, 0], [0.25, 0.45, 0, 0, 0, 0],
    [1.2, 1, 0.1, 0, 0.75, 0], [1, 1, 0.06, 0, 0.4, 0]
  ]
};
/** @typedef {{who:keyof typeof exchanges, start:number, side:number, intent:string}} Exchange */
/** @typedef {{speed:number, wobble:number, jumping:boolean, turn:number, combo:number, exchange?:Exchange}} Motion */

/** Start on the first beat the audio scheduler has not already sent.
 * @param {Exchange['who']} who @param {number} said @param {number} side @param {string} [intent] */
export function beginExchange(who, said, side, intent = '') {
  return { who, intent, start: (Math.floor(said / 4) + 1) * 4, side: Math.sign(side) };
}

/** @param {number} k @param {Exchange | undefined} exchange @param {Mix} view */
function exchangeBeat(k, exchange, view) {
  if (!exchange || view.kineticFollow === 'freeze' || view.kineticResponse === 0) return;
  const step = Math.floor((k - exchange.start) / 4);
  const row = exchanges[exchange.who][step];
  if (!row) return;
  // Keep the paws near the ground when the carrier needs help. A slip
  // folded into a roof takes the neighbour's longer breath, even for a clerk.
  if (exchange.intent === 'brace') return [0.48, 0.7, 0, 0.08, row[4] * 0.3, row[5] * 0.25];
  return exchange.intent === 'fold' ? exchanges.bread_neighbor[step] : row;
}

/** Use the sounding position for the rig, never the audio look-ahead.
 * @param {number} pos @param {Exchange | undefined} exchange @param {Mix} view */
export function exchangePose(pos, exchange, view) {
  const row = exchangeBeat(pos, exchange, view);
  if (!row || !exchange) return;
  const phase = (pos % 4) / 4;
  const arc = Math.sin(Math.PI * phase) * (view.kineticResponse ?? 1);
  const bow = row[4] * (exchange.who === 'clerk' && exchange.intent !== 'fold' ? arc * (1 - phase) * 2 : arc);
  return { bob: bow * 3, lean: bow * exchange.side * 0.065, bound: row[5] * arc };
}
/** @typedef {Partial<Record<Voice,number>> & {kineticSolo?:string, kineticResponse?:number, kineticBand?:number, kineticFoley?:number, kineticFollow?:string}} Mix */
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
  const row = exchangeBeat(k, motion.exchange, view);
  if (row) {
    gains.lattice *= 1 + (row[0] - 1) * response;
    gains.viscosity *= 1 + (row[1] - 1) * response;
    gains.refraction = Math.max(gains.refraction, row[2] * response * space);
    gains.suspension += row[3] * response;
  }
  return voices.flatMap(voice => {
    if (solo !== 'all' && solo !== voice) return [];
    const gain = gains[voice] * (view[voice] ?? 1);
    if (!gain) return [];
    const air = voice === 'suspension';
    const beatIndex = air ? (beat % 16) : beat % 32;
    const partner = row && row[2] ? (motion.exchange?.side ?? 0) * response : 0;
    const pan = voice === 'refraction' ? (turn || partner) * 0.65 : 0;
    const cutoff = voice === 'viscosity' ? 350 + 2100 * momentum : air ? 1400 + 4200 * lift : 14000;
    const clipped = row && motion.exchange?.who === 'clerk' && motion.exchange.intent !== 'fold' && (voice === 'lattice' || voice === 'refraction');
    const sustain = voice === 'refraction' ? 0.45 + 0.45 * unit(motion.combo / 6) * response : 1;
    const length = clipped ? sustain + (0.28 - sustain) * response : sustain;
    return [{ voice, gain, pan, cutoff, length, offset: takes[voice].start + beatIndex * 0.6 }];
  });
}

// Let familiar materials cross the stereo field in the gaps between
// gestures. These borrow timbres from the road, never the warning channel.
/** @param {number} k @param {Motion} motion @param {Mix} view */
export function foleyPlan(k, motion, view) {
  const e = motion.exchange;
  const level = (view.kineticFoley ?? 0.5) * (view.kineticResponse ?? 1);
  if (!e || !level || (view.kineticSolo && view.kineticSolo !== 'all') || !exchangeBeat(k, e, view)) return [];
  const i = Math.floor((k - e.start) / 4);
  const gain = level * (1 - 0.8 * unit(motion.wobble));
  const side = e.side * 0.55;
  /** @param {string} event @param {number} at @param {number} rate @param {number} pan @param {number} strength */
  const tap = (event, at, rate, pan, strength) => ({ event, at, rate, pan, gain: gain * strength });
  if (e.intent === 'brace') return i === 3 ? [tap('land', 0, 0.76, 0, 0.07)] : [];
  if (e.intent === 'fold' || e.intent === 'scent' || e.who === 'bread_neighbor') {
    if (i === 0) return [tap('flour', 0.25, 0.72, side, 0.105)];
    return i === 2 ? [tap('step-field', 0, 0.86, -side, 0.08)] : [];
  }
  if (e.who === 'boof') {
    if (i === 0 || i === 2) return [tap('step-field', 0, 1.25, side, 0.11)];
    return [tap('beaver', 0, i === 1 ? 1.08 : 0.81, -side, 0.09)];
  }
  if (e.who === 'clerk') return i === 0 || i === 2 ? [tap('step-city', 0, 1.15, side, 0.13),
    tap('step-city', 0.25, 0.82, 0, 0.065)] : [];
  if (i === 1) return [tap('beaver', 0, 1.3, side, 0.11)];
  return i === 3 ? [tap('land', 0, 1.2, -side, 0.085)] : [];
}

/** @typedef {{buf:AudioBuffer,gain:number,shape?:{type:BiquadFilterType,freq:number,q?:number}|null}} Sample */
/** @param {BaseAudioContext} ctx @param {AudioNode} output @param {(event:string) => Sample|null} [pickSample] */
export function createKinetic(ctx, output, pickSample = () => null) {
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
   * @param {Mix} view @param {number} bpm @param {number} root */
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
    for (const tap of foleyPlan(k, motion, view)) {
      const sample = pickSample(tap.event);
      if (!sample) continue;
      play(sample.buf, t + tap.at * beat, 0, tap.rate, tap.pan, tap.gain * sample.gain,
        Math.min(sample.buf.duration / tap.rate, beat * (1 - tap.at)), 0.008, sample.shape);
    }
    for (const part of kineticPlan(k, motion, view)) {
      const buffer = buffers.get(part.voice);
      if (!buffer) continue;
      // Transpose pitched gestures to the nearest chapter tonic independently
      // of the lane speed. Only the percussion stretches with the clock.
      const octaves = Math.log2(root / 293.66);
      const pitched = part.voice === 'viscosity' || part.voice === 'refraction';
      const air = part.voice === 'suspension';
      const rate = air ? 1 : pitched ? 2 ** (octaves - Math.round(octaves)) : 0.6 / beat;
      const duration = Math.min(beat * part.length, pitched ? 0.6 / rate : beat);
      const fade = Math.min(duration / 4, air ? 0.08 : 0.008);
      play(buffer, t, part.offset, rate, part.pan, part.gain, duration + (air ? fade : 0), fade,
        { type: 'lowpass', freq: part.cutoff });
    }
  }

  /** @param {AudioBuffer} buffer @param {number} t @param {number} offset @param {number} rate
   * @param {number} side @param {number} gain @param {number} duration @param {number} fade
   * @param {Sample['shape']} shape */
  function play(buffer, t, offset, rate, side, gain, duration, fade, shape) {
    const node = ctx.createBufferSource();
    node.buffer = buffer;
    node.playbackRate.value = rate;
    const filter = ctx.createBiquadFilter();
    filter.type = shape?.type || 'lowpass';
    filter.frequency.value = shape?.freq ?? 16000;
    filter.Q.value = shape?.q ?? 1;
    const pan = ctx.createStereoPanner();
    pan.pan.value = side;
    const env = ctx.createGain();
    const end = t + duration;
    const edge = Math.min(fade, duration / 4);
    env.gain.setValueAtTime(0, t);
    env.gain.linearRampToValueAtTime(gain, t + edge);
    env.gain.setValueAtTime(gain, end - edge);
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
    node.start(t, offset, duration * rate);
  }

  /** Audition a fixed two-bar walk without changing the player's held motion.
   * @param {Mix} view @param {number} bpm @param {number} root @param {AbortSignal} signal
   * @param {{who:Exchange['who'], intent?:string}} [scene] */
  async function preview(view, bpm, root, signal, scene) {
    await prepare();
    if (active || signal.aborted) return;
    const beat = 60 / bpm;
    const start = ctx.currentTime + 0.015;
    const visit = beginExchange(scene?.who || 'boof', -1, -1, scene?.intent);
    const gift = beginExchange('bread_neighbor', 15, 1);
    for (let i = 0; i < (scene ? 4 : 8); i++) {
      const motion = scene
        ? { exchange: visit, speed: 145, wobble: scene.intent === 'brace' ? 0.7 : 0, jumping: false, turn: 0, combo: 0 }
        : { exchange: i < 4 ? visit : gift, speed: 130 + i * 25, wobble: i === 5 ? 0.8 : 0, jumping: i === 4, turn: i === 2 ? 1 : i === 6 ? -1 : 0, combo: i };
      schedule(i * 4, motion, view, beat, start + i * beat, root);
    }
    signal.addEventListener('abort', () => {
      if (!active) for (const node of playing) node.stop();
    }, { once: true });
    return voices.filter(voice => !buffers.has(voice));
  }
  return { prepare, sync, pulse, preview };
}
