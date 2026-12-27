// @ts-check
/** Each stem has matched dry, room and rhythmic delay paths. A level change
 * reaches sustained voices and new attacks together. Existing tails decay. */
export const STEMS = /** @type {const} */ (['score', 'effects', 'signals', 'ambience']);
/** @typedef {typeof STEMS[number]} Stem */
/** @typedef {Record<Stem, number> & {master:number, focus:string}} Levels */

/** @param {BaseAudioContext} ctx @param {{input:AudioNode, air:AudioNode, song:AudioNode, master:GainNode, score?:AudioNode}} sinks @param {Levels} levels
 * score: where the music goes on its way to the input, when something is done to it alone. */
export function createMixer(ctx, sinks, levels) {
  /** @param {AudioNode} sink @param {number} level */
  function path(sink, level) {
    const trim = ctx.createGain();
    const focus = ctx.createGain();
    trim.gain.value = level;
    trim.connect(focus).connect(sink);
    return { trim, focus };
  }
  /** @param {Stem} stem */
  function strip(stem) {
    const dry = path(stem === 'score' ? sinks.score || sinks.input : sinks.input, levels[stem]);
    const room = path(sinks.air, levels[stem]);
    const delay = path(sinks.song, levels[stem]);
    return { input: dry.trim, air: room.trim, song: delay.trim, paths: [dry, room, delay] };
  }
  const channels = { score: strip('score'), effects: strip('effects'), signals: strip('signals'), ambience: strip('ambience') };
  sinks.master.gain.value = 0.85 * levels.master;
  /** @param {AudioParam} gain @param {number} value */
  function glide(gain, value) {
    const t = ctx.currentTime;
    if (gain.cancelAndHoldAtTime) gain.cancelAndHoldAtTime(t);
    else {
      const current = gain.value;
      gain.cancelScheduledValues(t);
      gain.setValueAtTime(current, t);
    }
    gain.linearRampToValueAtTime(value, t + 0.025);
  }
  function update() {
    glide(sinks.master.gain, 0.85 * levels.master);
    for (const stem of STEMS) {
      for (const { trim, focus } of channels[stem].paths) {
        glide(trim.gain, levels[stem]);
        if (levels.focus === 'steady' || !levels.signals) glide(focus.gain, 1);
      }
    }
  }
  // Restart the release on a second warning without multiplying attenuation.
  function signal() {
    if (levels.focus === 'steady' || !levels.signals) return;
    for (const stem of /** @type {const} */ (['score', 'ambience', 'effects'])) {
      const depth = levels.focus === 'strong' ? 0.38 : 0.68;
      for (const { focus } of channels[stem].paths) {
        glide(focus.gain, stem === 'effects' ? Math.sqrt(depth) : depth);
        focus.gain.setTargetAtTime(1, ctx.currentTime + 0.22, 0.13);
      }
    }
  }
  return { channels, update, signal };
}
