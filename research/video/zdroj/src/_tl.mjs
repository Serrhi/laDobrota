// Scene timing is derived from the voice-over durations (seconds).
import VO from './vo-meta.json' with { type: 'json' };
import CHEESE_SEQ from './cheese-seq.json' with { type: 'json' };

export const FPS = 30;
export const OV = 0.6; // overlap used by the hole-wipe transition

export const wordAt = (id, word, nth = 0) => {
  const hits = VO[id].words.filter((w) => w.w.toLowerCase().replace(/[.,]/g, '') === word.toLowerCase());
  if (!hits[nth]) throw new Error(`word ${word} not found in ${id}`);
  return hits[nth].s;
};

// S5 is voiced from four sentence clips (split at the pauses of s5.mp3)
export const S5_CLIPS = { a: 2.18, b: 2.58, c: 4.14, d: 2.292 };

// --- 3D cheese image sequence (rendered separately with three.js) ---
export const CHEESE_AT = 0.15;   // scene-local second at which frame 0 is shown
const findWedgeEnd = (m) => {
  let best = null;
  const visit = (o, key) => {
    if (o == null) return;
    if (Array.isArray(o)) { if (/wedge/i.test(key || '') && o.length === 2 && o.every((x) => typeof x === 'number')) best = o[1]; else o.forEach((x) => visit(x, key)); return; }
    if (typeof o === 'object') {
      const k = String(key || '') + ' ' + String(o.name || o.id || o.label || '');
      if (/wedge/i.test(k)) { const e = o.end ?? o.to ?? o.last ?? o.endFrame ?? o.end_frame; if (typeof e === 'number') best = e; }
      for (const [kk, v] of Object.entries(o)) visit(v, kk);
    }
  };
  visit(m, '');
  return best;
};
export const CHEESE = { count: CHEESE_SEQ.count, wedgeEnd: CHEESE_SEQ.count ? (findWedgeEnd(CHEESE_SEQ.meta) ?? CHEESE_SEQ.count - 1) : null };
// tagline / VO timing in S2 follows the wedge
const TAG_AT = CHEESE.count ? Math.max(2.0, CHEESE_AT + CHEESE.wedgeEnd / 30 - 0.35) : 3.95;
export const S2T = { tag: TAG_AT, vo: TAG_AT + 0.1 };

const lens = {
  s1: 4.7,
  s2: Math.max(6.9, S2T.vo + 1.49 + 1.4),
  s3: 0.5 + VO.s3.dur + 0.8,
  s4: 1.0 + VO.s4.dur + 0.8,
  s5: 0, // filled below
  s6: 8.0,
};
// quality scene sub-timeline (local seconds)
export const Q = { introVo: 0.35 };
Q.slides = [];
{
  let t = 2.6;
  const parts = [['manchego-dop', 'b', 0.8], ['camembert', 'c', 0.6], ['emental', 'd', 1.4]];
  for (const [id, clip, tail] of parts) {
    const len = 0.35 + S5_CLIPS[clip] + tail;
    Q.slides.push({ id, clip, start: t, vo: t + 0.35, len });
    t += len;
  }
  lens.s5 = t + 0.2;
}

export const S = {};
{
  let t = 0;
  for (const k of ['s1', 's2', 's3', 's4', 's5', 's6']) {
    S[k] = { start: t, len: lens[k] };
    t += lens[k] - OV;
  }
}
export const TOTAL = S.s6.start + S.s6.len;
// voice-over start, in scene-local seconds
export const VO_AT = { s1: 1.3, s2: S2T.vo, s3: 0.5, s4: 1.0, s6: 0.35 };
// s6 is split at its first pause (1.77 s) so the quiz line can stay on screen longer
export const S6_SPLIT = 1.77, S6B_AT = 2.9;
export const s6Word = (w, n = 0) => { const x = wordAt('s6', w, n); return x < S6_SPLIT ? VO_AT.s6 + x : S6B_AT + (x - S6_SPLIT); };
export { VO };
