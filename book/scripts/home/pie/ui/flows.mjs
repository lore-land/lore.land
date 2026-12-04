/**
 * pie/ui/flows.mjs — the flows: the chapter's own words going by on one side, its wonders on the other.
 *
 * Moved out of pie-game.mjs (2026-12-04) without changing what it does. It paints the passage list and the wonders
 * beside it, marks a wonder's words as it is met, missed or kept, keeps the "now" panel (how this chapter will be kept,
 * and how the contest with the mimes stands), moves the words level with the carrier as the carry goes on, and says
 * what a pie says next. Everything it reads from the game comes in through deps: values by value, the game's changing
 * state (run, state, colors, record, lore, the chosen chapter, the creator style) through getters.
 */

/** @param {Record<string, any>} deps */
export function initFlows(deps) {
  const {
    KIND_SIGIL, LEAN_NAMES, PIE_WORDS, PRESENCE_Y, W, announceRoom, carryFor, chapterWords, clamp, describeLean, discoveries, drawSpecimen, hushMark, hushToast, isUnlocked, laneStoryTick, lean, leanRow, leanWord, mawAhead, mimesHold, mix, pad2, pick, powerFor, progress, rankValues, readLoreTies, recordHeardTelling, sfx, showToast, voiceOn, writeRecord,
    getRun, getState, getColors, getRecord, getLore, getChosenStartChapter, getCreatorStyle,
    paintLore
  } = deps;

  /* ─── The flows: the chapter's own words going by on one side, its wonders on the other ─── */
  const flowProse = document.querySelector('[data-pie-flow-list]');
  const flowChapter = document.querySelector('[data-pie-flow-chapter]');
  const flowTitle = document.querySelector('[data-pie-flow-title]');
  const flowWonders = document.querySelector('[data-pie-flow-wonders]');
  const flowKept = document.querySelector('[data-pie-flow-kept]');
  let titleTaps = 0;
  let titleTapTimer = null;
  if (flowTitle) {
    flowTitle.addEventListener('click', () => {
      titleTaps += 1;
      clearTimeout(titleTapTimer);
      titleTapTimer = setTimeout(() => { titleTaps = 0; }, 1200);
      if (titleTaps >= 3) {
        titleTaps = 0;
        sfx('easter_egg', 'pi');
        if (voiceOn()) {
          const said = hushToast('pi');
          (getRun().marks ||= []).push(hushMark('pi', getRun().x, getRun().y - 20));
          showToast(said.title, said.body, 3400, 'flour');
        } else showToast('The 1pi(e) prophecy', '3.141592653589793… sung in key', 3400, 'flour');
      }
    });
  }
  let wondersTaps = 0;
  let wondersTapTimer = null;
  if (flowWonders) {
    flowWonders.addEventListener('click', (e) => {
      if (e.target.closest('.pie-flow-wonder.is-quiet')) {
        wondersTaps += 1;
        clearTimeout(wondersTapTimer);
        wondersTapTimer = setTimeout(() => { wondersTaps = 0; }, 1200);
        if (wondersTaps >= 3) {
          wondersTaps = 0;
          sfx('easter_egg', 'golden');
          if (voiceOn()) {
            const said = hushToast('golden');
            (getRun().marks ||= []).push(hushMark('golden', getRun().x, getRun().y - 20));
            showToast(said.title, said.body, 3400, 'wonder');
          } else showToast('Remainder moths', 'Phi golden spiral round the flame', 3400, 'wonder');
        }
      }
    });
  }
  let flowAt = -1;
  let flowShift = null;
  let flowMeasure = [];
  function renderParaContent(para, leg) {
    para.slotNodes = [];
    if (!para.slots || !para.rawText || !/\{\{([a-z0-9-]+)\}\}/i.test(para.rawText)) {
      return marked(para.text, leg.wonders);
    }
    const parts = para.rawText.split(/\{\{([a-z0-9-]+)\}\}/gi);
    return parts.flatMap((part, idx) => {
      if (idx % 2 === 0) return marked(part, leg.wonders);
      const variants = para.slots[part]?.variants || [];
      if (variants.length <= 1) return marked(variants[0] ?? '', leg.wonders);
      const slotNode = document.createElement('span');
      slotNode.className = 'pie-flow-slot';
      slotNode.title = `Another telling (${variants.length} ways) — turns with the carry’s lean, or tap to turn`;
      slotNode.replaceChildren(...marked(variants[0] ?? '', leg.wonders));
      const recordSlot = { node: slotNode, name: part, variants, index: 0 };
      para.slotNodes.push(recordSlot);
      slotNode.addEventListener('click', (event) => {
        event.stopPropagation();
        recordSlot.index = (recordSlot.index + 1) % variants.length;
        slotNode.replaceChildren(...marked(variants[recordSlot.index] ?? '', leg.wonders));
        slotNode.classList.toggle('is-turned', recordSlot.index > 0);
        recordHeardTelling(leg.n, part, recordSlot.index);
      });
      return [slotNode];
    });
  }
  function paintFlows(leg) {
    flowAt = -1;
    flowShift = null;
    if (flowChapter) {
      flowChapter.textContent = chapterWords(leg.n);
      flowChapter.href = `/book/chapter/${pad2(leg.n)}/`;
    }
    if (flowTitle) flowTitle.textContent = leg.title;
    if (flowProse) {
      let voice = null;
      flowProse.classList.toggle('is-mimed', getState() === 'running' ? mawAhead() : mimesHold(leg.n));
      flowProse.replaceChildren(...leg.paras.map((para) => {
        const li = document.createElement('li');
        li.className = 'pie-flow-para';
        if (para.cue) li.dataset.cue = para.cue;
        if (para.voice && para.voice !== voice) {
          const who = document.createElement('span');
          who.className = 'pie-flow-voice';
          who.textContent = para.voice;
          li.append(who);
        }
        voice = para.voice;
        li.append(...renderParaContent(para, leg));
        return li;
      }));
      flowMeasure = [...flowProse.children].map((li) => ({ top: li.offsetTop, h: li.offsetHeight }));
      if (getState() !== 'running' && flowProse.children[0]) {
        flowProse.children[0].classList.add('is-passing');
        flowAt = 0;
        flowProse.style.transform = 'translateY(16px)';
      }
    }
    if (flowWonders) {
      let known = {};
      try { known = JSON.parse(window.localStorage.getItem('lore.almanac.v1') || '{}') || {}; } catch { known = {}; }
      flowWonders.replaceChildren(...leg.wonders.map((w) => {
        const li = document.createElement('li');
        li.className = `pie-flow-wonder ${known[w.id] ? 'is-known' : 'is-ahead'}`;
        li.dataset.wonder = w.id;
        const sigil = document.createElement('span');
        sigil.className = 'pie-flow-sigil';
        sigil.setAttribute('aria-hidden', 'true');
        sigil.textContent = KIND_SIGIL[w.kind] || '@';
        // A creature waits as itself: drawn in colour once in the almanac, its shape alone while still ahead.
        if (w.kind === 'creature') {
          const art = document.createElement('canvas');
          const ratio = Math.min(window.devicePixelRatio || 1, 2);
          art.width = 40 * ratio;
          art.height = 40 * ratio;
          const c = art.getContext('2d');
          c?.scale(ratio, ratio);
          if (c && drawSpecimen(c, w.id, { x: 20, y: 22, s: 0.95, kept: Boolean(known[w.id]), colors: getColors(), mix })) {
            sigil.textContent = '';
            sigil.classList.add('has-specimen');
            sigil.append(art);
          }
        }
        const name = document.createElement('strong');
        name.textContent = w.name;
        const note = document.createElement('span');
        note.className = 'pie-flow-state';
        note.textContent = known[w.id] ? 'in your almanac' : 'ahead';
        const giftText = (powerFor(w.id) || powerFor(w.kind) || powerFor('creature'))?.says || '';
        const giftSpan = document.createElement('span');
        giftSpan.className = 'pie-flow-gift';
        giftSpan.textContent = giftText;
        li.append(sigil, name, note, giftSpan);
        // The gift's spell says where the book has it (a quoted path, dispatched here as a link).
        const where = (powerFor(w.id))?.refs?.path;
        if (where) {
          const link = document.createElement('a');
          link.className = 'pie-flow-where';
          link.href = `/${where.replace(/(chapter\/\d+)(#|$)/, '$1/$2')}`;
          link.textContent = 'where the book has it →';
          li.append(link);
        }
        li.addEventListener('pointerenter', () => {
          flowProse?.querySelectorAll(`[data-term="${w.id}"]`).forEach((m) => m.classList.add('is-peek'));
        });
        li.addEventListener('pointerleave', () => {
          flowProse?.querySelectorAll(`[data-term="${w.id}"]`).forEach((m) => m.classList.remove('is-peek'));
        });
        return li;
      }));
      if (!leg.wonders.length) {
        const li = document.createElement('li');
        li.className = 'pie-flow-wonder is-quiet';
        li.textContent = 'Nothing is waiting in this chapter. Keep going.';
        flowWonders.append(li);
      }
    }
    paintKept();
    paintNow(leg.n);
  }
  /* A wonder's own words in the passage, marked: they light when it is up the lanes, and stay lit once kept. */
  /* Pie words, so that they can go quiet while the mimes lead. */
  const pieParts = (text) => text.split(new RegExp(PIE_WORDS.source, 'gi')).map((part, i) => {
    if (i % 2 === 0) return part;
    const span = document.createElement('span');
    span.className = 'pie-flow-pie';
    span.textContent = part;
    return span;
  });
  function marked(text, wonders) {
    const terms = wonders.flatMap((w) => w.terms.map((term) => ({ term, id: w.id }))).sort((a, b) => b.term.length - a.term.length);
    if (!terms.length) return pieParts(text);
    const escape = (t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const pattern = new RegExp(`(${terms.map((t) => escape(t.term)).join('|')})`, 'gi');
    return text.split(pattern).flatMap((part, i) => {
      if (i % 2 === 0) return pieParts(part);
      const hit = terms.find((t) => t.term.toLowerCase() === part.toLowerCase());
      const mark = document.createElement('mark');
      mark.className = 'pie-flow-term';
      mark.dataset.term = hit?.id || '';
      mark.textContent = part;
      return mark;
    });
  }
  function paintKept() {
    if (flowKept) flowKept.textContent = getRun()?.kept ? `Kept on this carry: ${getRun().kept}` : 'Steer into a wonder, up the lanes, to keep it.';
  }
  function markWonder(id, how) {
    const li = flowWonders?.querySelector(`[data-wonder="${id}"]`);
    if (!li) return;
    if (how === 'missed' && li.classList.contains('is-kept')) return;
    li.classList.remove('is-ahead', 'is-here', 'is-missed', 'is-known');
    li.classList.add(`is-${how}`);
    const note = li.querySelector('.pie-flow-state');
    if (note) note.textContent = { here: 'here, up the lanes', kept: 'kept', missed: 'went about its business' }[how] || '';
    flowProse?.querySelectorAll(`[data-term="${id}"]`).forEach((mark) => {
      mark.classList.toggle('is-lit', how === 'here');
      mark.classList.toggle('is-kept', how === 'kept');
    });
    if (how === 'kept') paintKept();
  }
  /* The words go by as the carry goes on: the passage now passing sits level with the carrier. */
  /* This chapter, so far: how it will be kept, and how the contest with the mimes stands. */
  const flowNow = document.querySelector('[data-pie-flow-now]');
  let nowKey = '';
  const span = (className, text) => { const node = document.createElement('span'); node.className = className; if (text != null) node.textContent = text; return node; };
  const makeLeanBar = (lean) => {
    const total = (lean.boon || 0) + (lean.bane || 0) + (lean.bone || 0) || 1;
    const bar = span('pie-flow-now-lean');
    bar.setAttribute('aria-hidden', 'true');
    ['boon', 'bane', 'bone'].forEach((id) => {
      const seg = document.createElement('i');
      seg.className = `is-${id}`;
      seg.style.flexGrow = String(Math.round(((lean[id] || 0) / total) * 100));
      bar.append(seg);
    });
    return bar;
  };
  /** Why this chapter leans as it does: the two strongest reasons in each way it has moved. */
  function leanWhyText() {
    const why = getRun()?.leanWhy || {};
    const parts = ['boon', 'bane', 'bone'].map((cat) => {
      const reasons = Object.entries(why)
        .filter(([event]) => leanRow(event)[0] === cat)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 2)
        .map(([event, n]) => `${Math.round(n)} ${leanWord(event)}`);
      return reasons.length ? `${LEAN_NAMES[cat]}: ${reasons.join(', ')}` : null;
    }).filter(Boolean);
    return parts.length ? `Why: ${parts.join(' · ')}.` : 'Nothing has leaned it yet.';
  }
  function paintNow(idleChap = getChosenStartChapter()) {
    if (!flowNow) return;
    if (getState() !== 'running' || !getRun()?.tally) {
      const chap = idleChap || getChosenStartChapter() || 1;
      const saved = carryFor(chap);
      const ties = readLoreTies();
      const key = ['idle', chap, saved?.carried || 0, saved?.maw || '', ties.wonders, ties.sightings, ties.tellings, ties.combine?.expr || ''].join('|');
      if (key === nowKey) return;
      nowKey = key;
      const rows = [span('pie-flow-now-head', `${chapterWords(chap)} · kept in this browser`)];
      if (saved) {
        rows.push(
          span('pie-flow-now-line', `Carried ${saved.carried === 1 ? 'once' : `${saved.carried} times`}: its reading ${describeLean(saved.lean)}.${saved.maw === 'won' ? ' Held by Mimes Against WAP.' : saved.maw === 'back' ? ' Won back from the mimes.' : ''}`),
          makeLeanBar(saved.lean)
        );
      } else {
        rows.push(span('pie-flow-now-line', 'Not carried through yet. Finish this chapter in the lanes and how you carried it will gently lean its reading on the chapter page.'));
      }
      const tieParts = [
        `${ties.wonders} almanac wonder${ties.wonders === 1 ? '' : 's'}`,
        `${ties.sightings}/9 figure strokes`,
        ties.combine ? `charm ${ties.combine.expr} (${ties.combine.note})` : null,
        ties.tellings ? `${ties.tellings} telling${ties.tellings === 1 ? '' : 's'} heard` : null
      ].filter(Boolean);
      rows.push(span('pie-flow-now-ties', `In play from your shelves: ${tieParts.join(' · ')}.`));
      flowNow.replaceChildren(...rows);
      return;
    }
    const t = getRun().tally;
    const ahead = mawAhead();
    const topVal = getRun().values ? rankValues(getRun().values).primary : null;
    const styleNow = getRun().style || getCreatorStyle();
    const key = ['live', t.boon, t.bane, t.bone, t.wap, t.maw, t.mawSeen, ahead, getRun().chapter, getRun().carrier.id, getRun().strokes, topVal?.id, topVal?.score, styleNow?.handle].map((v) => (typeof v === 'number' ? Math.round(v * 2) : v)).join('|');
    if (key === nowKey) return;
    nowKey = key;
    const lean = { boon: 1 + t.boon, bane: 1 + t.bane, bone: 1 + t.bone };
    const bar = makeLeanBar(lean);
    const whoParts = [
      `Under the hat: ${getRun().carrier.name}${getRun().carrier.id === 'figure' && getRun().strokes ? ` (${getRun().strokes}/9 strokes steadying)` : ''}${getRun().carrier.knack ? ` · knack: ${getRun().carrier.knack.name.toLowerCase()}` : ''}`,
      getRun().charm ? `charm ${getRun().charm.expr}` : null,
      topVal && topVal.score > 0 ? `value: ${topVal.def.name.toLowerCase()}` : null,
      styleNow && styleNow.id !== 'house' ? `style @${styleNow.handle}` : null
    ].filter(Boolean);
    const rows = [
      span('pie-flow-now-head', `${chapterWords(getRun().chapter)}, so far`),
      span('pie-flow-now-ties', whoParts.join(' · ')),
      span('pie-flow-now-line', `Its reading ${describeLean(lean)}. (${LEAN_NAMES.boon}: ${Math.round(t.boon)} · ${LEAN_NAMES.bane}: ${Math.round(t.bane)} · ${LEAN_NAMES.bone}: ${Math.round(t.bone)})`),
      bar,
      span('pie-flow-now-why', leanWhyText())
    ];
    if (t.mawSeen) {
      rows.push(span(`pie-flow-now-contest${ahead ? ' is-mimes' : ''}`, `Pie ${Math.round(t.wap)} · Mimes ${Math.round(t.maw)} — ${t.held
        ? (ahead ? 'the mimes hold this chapter; out-do them before it ends to win it back.' : 'ahead of the mimes: finish the chapter like this to win it back.')
        : (ahead ? 'the mimes are ahead: finish like this and they hold the chapter.' : 'the pie is ahead.')}`));
    }
    flowNow.replaceChildren(...rows);
  }
  function tickFlows() {
    if (!flowProse || !getRun()?.leg || !flowMeasure.length) return;
    flowProse.classList.toggle('is-mimed', mawAhead());
    if (getRun().t - getRun().nowAt > 0.4) {
      getRun().nowAt = getRun().t;
      paintNow();
    }
    const n = flowMeasure.length;
    const f = clamp(progress() * n, 0, n - 0.001);
    const i = Math.floor(f);
    if (i !== flowAt) {
      flowProse.children[flowAt]?.classList.remove('is-passing');
      flowProse.children[i]?.classList.add('is-passing');
      flowAt = i;
    }
    laneStoryTick(i, f - i);
    announceRoom();
    const { top, h } = flowMeasure[i];
    // Where the passing line sits (⚙ Setup: high, middle, low), and how the story moves: a passage at a
    // time (each held still while it passes, easier to read) or smoothly with the carry.
    const focus = flowProse.parentElement.clientHeight * (Number(getRecord().view.storyLine) || 0.5);
    const byPassage = (getRecord().view.storyMotion || 'passage') === 'passage';
    flowProse.classList.toggle('is-by-passage', byPassage);
    const shift = Math.round(byPassage ? focus - (top + h / 2) : focus - (top + h - (f - i) * h));
    if (shift !== flowShift) {
      flowShift = shift;
      flowProse.style.transform = `translateY(${shift}px)`;
    }
  }

  /* What a pie says now: a line not yet said, if one is unlocked; else one already known. */
  const speak = (speaker) => {
    if (!getLore()) return null;
    const found = discoveries(getRecord());
    const mine = getLore().lines.filter((line) => line.speaker === speaker && isUnlocked(line, found));
    if (!mine.length) return null;
    const unsaid = mine.find((line) => !getRecord().lore.includes(line.id));
    const line = unsaid || pick(mine);
    if (unsaid) {
      getRecord().lore.push(unsaid.id);
      getRun().newLore = (getRun().newLore || 0) + 1;
      writeRecord(getRecord());
      paintLore();
      getRun().tags.push({ x: W / 2, y: PRESENCE_Y - 44, t: 0, text: '✦ NEW LORE' });
    }
    return { text: line.line, isNew: Boolean(unsaid) };
  };


  return {
    paintFlows, paintNow, tickFlows, speak, leanWhyText, markWonder, marked, pieParts,
    flowProse,
    getFlowMeasure: () => flowMeasure,
    setFlowMeasure: (m) => { flowMeasure = m; }
  };
}
