import { S, Q, VO_AT, S6B_AT, S5_CLIPS, TOTAL, VO, S2T, CHEESE } from './src/_tl.mjs';
const rows = [];
const add = (name, scene, at, dur) => rows.push({ name, start: +(S[scene].start + at).toFixed(2), end: +(S[scene].start + at + dur).toFixed(2), sceneEnd: +(S[scene].start + S[scene].len).toFixed(2) });
add('s1', 's1', VO_AT.s1, VO.s1.dur); add('s2', 's2', VO_AT.s2, VO.s2.dur); add('s3', 's3', VO_AT.s3, VO.s3.dur); add('s4', 's4', VO_AT.s4, VO.s4.dur);
add('s5a', 's5', Q.introVo, S5_CLIPS.a); for (const s of Q.slides) add('s5' + s.clip, 's5', s.vo, S5_CLIPS[s.clip]);
add('s6a', 's6', VO_AT.s6, 1.77); add('s6b', 's6', S6B_AT, VO.s6.dur - 1.77);
console.table(rows.map((r) => ({ ...r, ok: r.end <= r.sceneEnd - 0.3 })));
for (let i = 1; i < rows.length; i++) if (rows[i].start < rows[i - 1].end) console.log('OVERLAP', rows[i - 1].name, rows[i].name);
console.log('scenes', Object.fromEntries(Object.entries(S).map(([k, v]) => [k, [+v.start.toFixed(2), +(v.start + v.len).toFixed(2)]])), 'total', TOTAL.toFixed(2), 'S2T', S2T, 'cheese', CHEESE, 'slides', Q.slides.map((s) => [s.id, +s.start.toFixed(2), +s.len.toFixed(2)]));
