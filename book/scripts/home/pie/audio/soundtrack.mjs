// @ts-check

const tracks = [
  { id: 'furrow', url: new URL('../../../../audio/songs/furrow-swing.mp3', import.meta.url) },
  { id: 'ninth', url: new URL('../../../../audio/songs/a-warm-place-for-the-ninth.mp3', import.meta.url) },
  { id: 'thursday', url: new URL('../../../../audio/songs/the-field-keeps-thursday.mp3', import.meta.url) }
];

/** A single listening session can span many carries. Only the current song is decoded.
 * @param {AudioContext} ctx
 * @param {ReturnType<typeof import('./mixer.mjs').createMixer>['channels']['score']} score
 */
export function createSoundtrack(ctx, score) {
  // Both arrangements share the score fader and duck together for lane warnings.
  const recorded = score.input;
  const live = [score.input, score.air, score.song].map(destination => {
    const gain = ctx.createGain();
    gain.connect(destination);
    return gain;
  });
  [score.input, score.air, score.song] = live;

  /** @param {number} level */
  function fadeLive(level) {
    for (const node of live) node.gain.setTargetAtTime(level, ctx.currentTime, 0.065);
  }

  let liveLevel = 1;
  let choice = '';
  let index = 0;
  let playing = false;
  let offset = 0;
  let started = 0;
  /** @type {AbortController | null} */
  let request = null;
  /** @type {AudioBuffer | null} */
  let buffer = null;
  /** @type {{node: AudioBufferSourceNode, volume: GainNode} | null} */
  let source = null;

  function play() {
    if (!playing || !buffer || source) return;
    const node = ctx.createBufferSource();
    node.buffer = buffer;
    node.loop = choice !== 'all';
    const volume = ctx.createGain();
    volume.gain.value = 0;
    node.connect(volume).connect(recorded);
    node.onended = () => {
      node.disconnect();
      volume.disconnect();
      if (source?.node !== node) return;
      source = null;
      buffer = null;
      offset = 0;
      index = (index + 1) % tracks.length;
      void load();
    };
    started = ctx.currentTime;
    node.start(started, offset);
    source = { node, volume };
    volume.gain.setTargetAtTime(0.24, started, 0.08);
    fadeLive(0);
  }

  async function load() {
    const controller = new AbortController();
    request = controller;
    const limit = choice === 'all' ? tracks.length : 1;
    // Leave room for a normal pause between songs before fading the band back in.
    const fallback = setTimeout(() => {
      if (request === controller) fadeLive(liveLevel);
    }, 2000);
    try {
      for (let attempt = 0; attempt < limit; attempt++) {
        try {
          const response = await fetch(tracks[index].url, { signal: controller.signal });
          if (!response.ok) throw new Error('Song unavailable');
          const decoded = await ctx.decodeAudioData(await response.arrayBuffer());
          if (controller.signal.aborted) return;
          buffer = decoded;
          play();
          return;
        } catch {
          if (controller.signal.aborted) return;
          if (choice === 'all') index = (index + 1) % tracks.length;
        }
      }
      fadeLive(liveLevel);
    } finally {
      clearTimeout(fallback);
      if (request === controller) request = null;
    }
  }

  /** @param {string} next @param {boolean} active */
  return function sync(next, active, level = 1) {
    if (choice === next && playing === active && liveLevel === level) return;
    liveLevel = level;
    playing = active;
    if (source) {
      const now = ctx.currentTime;
      const { node, volume } = source;
      offset = buffer ? (offset + now - started) % buffer.duration : 0;
      volume.gain.setTargetAtTime(0, now, 0.015);
      node.stop(now + 0.08);
      source = null;
      fadeLive(liveLevel);
    }
    if (choice !== next) {
      request?.abort();
      request = null;
      choice = next;
      index = Math.max(0, tracks.findIndex(track => track.id === next));
      offset = 0;
      buffer = null;
    }
    if (!playing || !choice) {
      fadeLive(liveLevel);
      return;
    }
    if (buffer) play();
    else if (!request) void load();
  };
}
