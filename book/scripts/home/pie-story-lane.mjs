/**
 * pie-story-lane.mjs — the story in the lanes: captions, road words, found lines, and story-to-character cues.
 * Extracted from pie-game.mjs so story pacing, road typography, and character reactions live in one readable place.
 */
import { raised } from './pie/sim/record.mjs';
import { CAPTION, captionsOf, captionSeconds, barQuantizeSeconds, skipAhead } from './pie-pacing.mjs?v=2026_12_04.I';

/**
 * Initialize the story-in-the-lanes controller.
 * @param {object} deps
 */
export function initStoryLane({
  getCtx, W, H, record, setting, getPanelPlan, reduced, getColors, mix, getFlowProse,
  getRun, getState, getGlassFoot, getTempo, airborne, inLaneOf, lean, onStoryKeep,
  showToast, sfx, say, reactionsOn, react, meanwhile
}) {
  const laneStory = { para: -1, sentences: [], terms: new Set(), at: -1, shownAt: 0, capQ: [], cap: '', capAt: 0, capHeld: 0, stepT: 0, shown: 0, skipped: 0, roadQ: [] };

  // The passage as captions (pie-pacing.mjs captionsOf): its sentences, a long one in clauses, a long clause turned
  // at a joining word, so a line is a glance; a name with a stop in it (Boon.land) and a title (Mr.) stay whole.
  const storyInMode = () => {
    const v = record.view.storyIn;
    if (v === 'off' || v === 'caption' || v === 'road' || v === 'both') return v;
    const panelPlan = getPanelPlan();
    // Arranged for the screen: in the lanes as a caption only where the strip has folded away for it.
    if (panelPlan) return panelPlan.forms.strip === 'lanes' ? 'caption' : 'off';
    return window.matchMedia('(min-width: 62rem)').matches ? 'off' : 'caption';
  };

  function laneStoryTick(i, frac) {
    const run = getRun();
    const flowProse = getFlowProse();
    if (!run || !flowProse) return;
    const mode = storyInMode();
    const changedMode = mode !== laneStory.mode;
    if (changedMode) {
      laneStory.mode = mode;
      laneStory.capQ = [];
      laneStory.cap = '';
      laneStory.roadQ = [];
      laneStory.at = -1;
      if (mode !== 'road' && mode !== 'both') run.roadWords = [];
    }
    if (i !== laneStory.para) {
      // What was left of the last passage is still offered: the carry moved on before its end was reached.
      if (!changedMode && laneStory.para >= 0 && ['caption', 'both'].includes(mode)) for (let k = laneStory.at + 1; k < laneStory.sentences.length; k += 1) laneStory.capQ.push(laneStory.sentences[k]);
      const el = flowProse.children[i];
      laneStory.para = i;
      // The paragraph's words without its voice's name (the strip shows who speaks beside them; a caption would run
      // the name into the first word).
      const words = el ? el.cloneNode(true) : null;
      words?.querySelectorAll('.pie-flow-voice').forEach((n) => n.remove());
      // Keep the entire opening sentence, even when it spans several captions.
      let opening = true;
      laneStory.sentences = captionsOf((words?.textContent || '').replace(/\s+/g, ' ').trim()).map((line, k) => {
        if (k && line.opens) opening = false;
        return { ...line, leads: opening, voice: run.leg?.paras[i]?.voice || '' };
      });
      laneStory.terms = new Set([...(el?.querySelectorAll('.pie-flow-term') || [])].map((m) => m.textContent.toLowerCase()));
      laneStory.at = -1;
      // The story passing on the page cues the cast: BoonWAP / BaneWAP passages fire story reactions, and
      // named characters glance in once per carry when their passage passes.
      if (reactionsOn()) {
        const cue = el?.dataset?.cue;
        if (cue === 'boon' || cue === 'bane') react(`story:${cue}`);
        else {
          const text = (words?.textContent || '').toLowerCase();
          const STORY_WHO = [['boof', /\bboof\b/], ['genie', /\bgenie\b/], ['bonewap', /\bbonewap\b/], ['porter', /\bporter\b/], ['clerk', /\bclerk\b/], ['ants', /\btorch-ants?\b/], ['clown', /\bclowns?\b/], ['mime', /\bmimes?\b/]];
          const hit = STORY_WHO.find(([who, re]) => re.test(text) && !run.storyReacted?.[who]);
          if (hit) { (run.storyReacted ||= {})[hit[0]] = true; meanwhile(hit[0], 'thinking', ''); }
        }
      }
    }
    const list = laneStory.sentences;
    if (!list.length) return;
    // Which sentence the carry is at: by how far through the passage it is, weighted by sentence length.
    const total = list.reduce((sum, x) => sum + x.text.length, 0);
    let acc = 0;
    let at = list.length - 1;
    for (let k = 0; k < list.length; k += 1) { acc += list[k].text.length; if (acc / total > frac) { at = k; break; } }
    if (at !== laneStory.at) {
      // Every piece between the last one offered and this one is offered, in order: the carry can pass several in a
      // frame, and only falling behind (skipAhead, at a sentence's start) lets any go.
      const from = !changedMode && at > laneStory.at ? laneStory.at + 1 : at;
      laneStory.at = at;
      if (mode === 'caption' || mode === 'both') for (let k = from; k <= at; k += 1) laneStory.capQ.push(list[k]);
      if (mode === 'road' || mode === 'both') {
        // A phrase a row: short enough to read in one look as it comes down.
        let row = '';
        list[at].text.split(/\s+/).forEach((word) => {
          if (row && row.length + word.length > 38) { laneStory.roadQ.push({ text: row, terms: laneStory.terms, sentence: list[at].text }); row = word; } else row = row ? `${row} ${word}` : word;
        });
        if (row) laneStory.roadQ.push({ text: row, terms: laneStory.terms, sentence: list[at].text });
      }
    }
  }

  /* Its words on the cobbles: packed into rows across the lanes, read top to bottom, coming down. */
  function paveSentence(text, terms = laneStory.terms, sentence = text) {
    const run = getRun();
    if (!run) return;
    const ctx = getCtx();
    run.roadWords = run.roadWords || [];
    const words = text.split(/\s+/).filter(Boolean);
    ctx.save();
    ctx.font = '600 13px Georgia, serif';
    let row = 0;
    let x = 14;
    const rows = [[]];
    words.forEach((word) => {
      const w = ctx.measureText(word).width;
      if (x + w > W - 14 && rows[row].length) { row += 1; rows[row] = []; x = 14; }
      rows[row].push({ word, w, x: x + w / 2 });
      x += w + 9;
    });
    ctx.restore();
    // Above whatever is already on the road; its rows read top to bottom, a little apart, as a line does.
    const top = -16;
    rows.forEach((line, r) => {
      const width = line.reduce((sum, item) => sum + item.w, 0) + (line.length - 1) * 9;
      const shift = (W - width) / 2 - 14;   // each row centred across the lanes
      line.forEach((item) => {
        const clean = item.word.replace(/[^\p{L}\p{N}'’-]/gu, '').toLowerCase();
        const glow = [...terms].some((term) => term.split(/\s+/).includes(clean));
        run.roadWords.push({ word: item.word, w: item.w, x: item.x + shift, y: top - (rows.length - 1 - r) * 34, glow, read: false, sentence });
      });
    });
    if (run.roadWords.length > 90) run.roadWords.splice(0, run.roadWords.length - 90);
  }

  /* Each frame: the caption turns when it has been read; the road lays its next phrase when the last
   * one has come onto the screen. */
  function laneStoryStep() {
    const run = getRun();
    if (!run) return;
    const L = laneStory;
    // The story waits for the road: while something is about to hit, or the pie is rattled, the caption is not
    // counted as read (a few seconds at most, CAPTION.waitsForRoad), so a line is not lost to the dodge it came with.
    const busy = run.hurtT > 0 || run.wobble > 0.62 || run.things.some((th) => th.fatal && !th.wapped && th.y < run.y && run.y - th.y < 150 && inLaneOf(th));
    const since = Math.max(0, run.t - L.stepT);
    L.stepT = run.t;
    if (busy && L.cap && L.capHeld < CAPTION.waitsForRoad) L.capHeld += Math.min(since, 0.1);
    // ⚙ Setup › How it reads › Caption time: a reader's own pace, quantized upward onto the chapter's bar line
    // so captions land on a downbeat without ever cutting a reader's hold short.
    const rawNeed = L.cap ? captionSeconds(L.cap) * (Number(setting('captionHold')) || 1) + L.capHeld : 0;
    const tempo = typeof getTempo === 'function' ? getTempo() : 0;
    const need = L.cap && tempo > 0 ? barQuantizeSeconds(rawNeed, tempo) : rawNeed;
    if (L.capQ.length && (!L.cap || run.t - L.capAt >= need)) {
      // Skim optional prose without dropping the opening sentence of a queued passage.
      const skip = skipAhead(L.capQ);
      if (skip) L.capQ.splice(0, skip);
      L.skipped += skip;
      L.shown += 1;
      const next = L.capQ.shift();
      L.cap = next.text;
      L.capVoice = next.voice;
      L.capAt = run.t;
      L.capHeld = 0;
      L.shownAt = run.t;
    }
    if (L.roadQ.length) {
      const highest = run.roadWords?.length ? Math.min(...run.roadWords.map((w) => w.y)) : Infinity;
      if (highest >= 84) {   // a phrase every ~100 px: five or so on the road at once, the lanes still clear
        // The road is a stream of glimpses (the carry outruns it); it keeps up by dropping the oldest.
        if (L.roadQ.length > 4) L.roadQ.splice(0, L.roadQ.length - 2);
        const next = L.roadQ.shift();
        paveSentence(next.text, next.terms, next.sentence);
      }
    }
  }

  /* The road's words can be had more ways than one: any word walked over is trodden (it dims, the way
   * a read line does); a glowing word underfoot is read; a hop that lands on a word marks it; a slice
   * that comes down on a word, at the end of its flight, feeds it; and in ? Ask a tap on a word says the
   * sentence it came from. Read, marked or fed, a word is kept, in order, and every fifth kept word
   * makes a found line: said in the caption, steadying the pie, and kept for the end of the carry. */
  const wordUnder = (x, y, slack = 12) => getRun()?.roadWords?.find((rw) => Math.abs(rw.y - y) < 14 && Math.abs(rw.x - x) < rw.w / 2 + slack) || null;

  function keepWord(rw, how) {
    const run = getRun();
    if (!run || !rw || rw.kept) return;
    rw.kept = how;
    const clean = rw.word.replace(/[^\p{L}\p{N}'’-]/gu, '');
    if (!clean) return;
    const atomWord = clean.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '') || 'word';
    const howSigil = how === 'marked' ? '#' : how === 'fed' ? '*' : '.';
    run.found = run.found || [];
    run.found.push(clean.toLowerCase());
    run.foundAtoms = run.foundAtoms || [];
    run.foundAtoms.push(`${howSigil}${atomWord}`);
    if (how === 'marked') sfx('story_mark', 0, rw.x, rw.y);
    else if (how === 'fed') sfx('story_feed', 0, rw.x, rw.y);
    try { onStoryKeep?.({ word: clean, how, foundCount: run.found.length }); } catch { /* optional */ }
    run.tags.push({ x: rw.x, y: rw.y - 18, t: 0, text: `${{ read: '. READ', marked: '# MARKED', fed: '* FED' }[how] || 'KEPT'}: ${clean.toUpperCase()}` });
    if (run.found.length % 5 === 0) {
      const line = run.found.slice(-5).join(' ');
      const atoms = (run.foundAtoms || []).slice(-5).join(' ');
      const sayingSpw = `#saying[c${run.chapter || 1}]{ ${atoms} }`;
      run.foundLines = run.foundLines || [];
      run.foundLines.push(line);
      run.foundSpells = run.foundSpells || [];
      run.foundSpells.push(sayingSpw);
      showToast('A found line · #saying', `«${line}» — ${sayingSpw}`, 3800, 'wonder', 2);
      sfx('wonder', { kind: 'saying', id: atomWord, found: true }, rw.x, rw.y);
      try { onStoryKeep?.({ word: clean, how, foundLine: line, foundSpell: sayingSpw, foundCount: run.found.length }); } catch { /* optional */ }
      run.aura = Math.min(1, run.aura + 0.05);
      run.wobble = Math.max(0, run.wobble - 0.08);
    }
  }

  function tellWord(rw) {
    const clean = rw.word.replace(/[^\p{L}\p{N}'’ -]/gu, '');
    rw.asked = true;
    sfx('story_ask', 0, rw.x, rw.y);
    try { onStoryKeep?.({ word: clean, how: 'asked' }); } catch { /* optional */ }
    showToast(`“${clean}”`, rw.sentence ? `On the road from: ${rw.sentence}` : 'A word of the passage, on the road.', 4200, '');
    say(`${clean}. From the passage: ${rw.sentence || clean}`);
  }

  function roadWordsStep(dt) {
    const run = getRun();
    if (!run?.roadWords?.length) return;
    const grounded = !airborne();
    run.roadWords.forEach((rw) => {
      rw.y += run.speed * dt;
      if (!grounded || Math.abs(rw.y - (run.y + 10)) >= 13 || Math.abs(rw.x - run.x) >= rw.w / 2 + 12) return;
      if (!rw.trod) {
        rw.trod = true;
        run.roadStep = ((run.roadStep || 0) + 1) % 5;
        if (!rw.glow) sfx('story_word', { deg: run.roadStep }, rw.x, rw.y);
      }
      // A glowing word underfoot, on the ground (not in a hop), is read.
      if (rw.glow && !rw.read) {
        rw.read = true;
        lean('read');
        run.aura = Math.min(1, run.aura + 0.03);
        sfx('catch', 0, rw.x);
        keepWord(rw, 'read');
      }
    });
    run.roadWords = run.roadWords.filter((rw) => rw.y < H + 24);
  }

  /* Painted on the road, under everything that comes down it. */
  const drawRoadWords = () => {
    const run = getRun();
    if (!run?.roadWords?.length) return;
    const ctx = getCtx();
    const colors = getColors();
    const halo = raised(colors, 0.45);
    ctx.save();
    ctx.font = '600 13.5px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    run.roadWords.forEach((rw) => {
      if (rw.y < -20) return;
      const live = rw.glow && !rw.read;
      ctx.shadowBlur = 0;
      if (live) {
        ctx.shadowColor = 'rgba(242, 193, 78, 0.9)';
        ctx.shadowBlur = 10;
        ctx.fillStyle = mix(colors.gold, colors.ink, 0.35);
        ctx.globalAlpha = 1;
      } else if (rw.kept) {
        // Kept: read in gold, marked in a box of ink, fed with a berry's stain beside it.
        ctx.fillStyle = rw.kept === 'fed' ? mix(colors.berry, colors.ink, 0.2) : mix(colors.gold, colors.ink, 0.3);
        ctx.globalAlpha = 0.96;
      } else {
        ctx.fillStyle = colors.ink;
        ctx.globalAlpha = rw.trod ? 0.36 : 0.74;
      }
      ctx.strokeStyle = halo;
      ctx.lineWidth = live ? 3.4 : 2.8;
      ctx.strokeText(rw.word, rw.x, rw.y);
      ctx.fillText(rw.word, rw.x, rw.y);
      ctx.shadowBlur = 0;
      if (live) ctx.fillRect(rw.x - rw.w / 2, rw.y + 8, rw.w, 1.5);
      if (rw.kept === 'marked') {
        ctx.strokeStyle = colors.ink;
        ctx.lineWidth = 1.2;
        ctx.strokeRect(rw.x - rw.w / 2 - 3, rw.y - 9, rw.w + 6, 18);
      } else if (rw.kept === 'fed') {
        ctx.fillStyle = colors.berry;
        ctx.beginPath();
        ctx.arc(rw.x + rw.w / 2 + 5, rw.y - 6, 3, 0, Math.PI * 2);
        ctx.fill();
      }
      if (rw.asked) {
        ctx.globalAlpha = 0.6;
        ctx.setLineDash([2, 2]);
        ctx.strokeStyle = colors.ink;
        ctx.beginPath();
        ctx.moveTo(rw.x - rw.w / 2, rw.y + 9);
        ctx.lineTo(rw.x + rw.w / 2, rw.y + 9);
        ctx.stroke();
        ctx.setLineDash([]);
      }
    });
    ctx.restore();
  };

  /* The subtitle: the sentence the carry is at, at the top of the screen under the HUD. */
  const drawLaneCaption = () => {
    const run = getRun();
    const mode = storyInMode();
    if (!run || getState() !== 'running' || (mode !== 'caption' && mode !== 'both') || !laneStory.cap) return;
    const text = laneStory.capVoice ? `${laneStory.capVoice} · ${laneStory.cap}` : laneStory.cap;
    if (!text) return;
    const ctx = getCtx();
    const colors = getColors();
    ctx.save();
    const size = Number(setting('captionSize')) || 1;
    const face = setting('flowFace') === 'book' ? 'Georgia, serif' : 'system-ui, -apple-system, "Segoe UI", sans-serif';
    ctx.font = `500 ${(14.5 * size).toFixed(1)}px ${face}`;
    if (setting('flowFace') === 'spaced') { try { ctx.letterSpacing = '0.4px'; ctx.wordSpacing = '1.6px'; } catch { /* an older canvas */ } }
    const maxW = W - 38;
    const lines = [];
    let line = '';
    text.split(/\s+/).forEach((word) => {
      const next = line ? `${line} ${word}` : word;
      if (ctx.measureText(next).width > maxW && line) { lines.push(line); line = word; } else line = next;
    });
    if (line) lines.push(line);
    const shown = lines;
    const age = run.t - laneStory.shownAt;
    const y0 = Math.max(92, getGlassFoot() + 6);
    const lineH = 19.5 * size;
    const h = shown.length * lineH + 14;
    ctx.globalAlpha = reduced?.matches ? 1 : Math.min(1, age / 0.22);
    ctx.shadowColor = 'rgba(18, 16, 22, 0.14)';
    ctx.shadowBlur = 10;
    ctx.shadowOffsetY = 2;
    ctx.fillStyle = raised(colors, 0.38).replace('rgb(', 'rgba(').replace(')', ', 0.94)');
    ctx.strokeStyle = mix(colors.ink, colors.paper, 0.62);
    ctx.lineWidth = 1.1;
    ctx.beginPath(); ctx.roundRect(10, y0, W - 20, h, 7); ctx.fill(); ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;
    ctx.fillStyle = colors.gold;
    ctx.fillRect(10, y0 + 5, 3.5, h - 10);
    ctx.fillStyle = colors.ink;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    shown.forEach((l, k) => ctx.fillText(l, 21, y0 + 7 + k * lineH));
    ctx.restore();
  };

  return {
    laneStory,
    storyInMode,
    laneStoryTick,
    laneStoryStep,
    paveSentence,
    wordUnder,
    keepWord,
    tellWord,
    roadWordsStep,
    drawRoadWords,
    drawLaneCaption
  };
}
