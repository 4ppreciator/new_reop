// node tools/timeline.mjs → music/timeline.json, cues.json (subtitles for the .srt)
import fs from 'fs'; import { build } from '../js/timeline.js'; import { hold } from '../js/subs.js';
const P = new URL('..', import.meta.url).pathname, J = f => fs.existsSync(P + f) ? JSON.parse(fs.readFileSync(P + f)) : null;
const lines = J('lines.json').lines, meta = J('voices/meta.json') || {}, TL = build(lines, meta);
fs.writeFileSync(P + 'music/timeline.json', JSON.stringify({ dur: TL.dur, scenes: TL.scenes.map(s => ({ name: s.name, t0: s.t0, len: s.len, m: s.m, L: Object.fromEntries(Object.entries(s.L).map(([k, l]) => [k, { t: l.t, e: l.e, who: l.who }])) })) }, null, 1));
const cues = []; for (const s of TL.scenes) for (const c of hold(s)) cues.push({ t0: +(s.t0 + c.a).toFixed(3), t1: +(s.t0 + c.b).toFixed(3), text: c.text });
fs.writeFileSync(P + 'cues.json', JSON.stringify(cues, null, 0));
let voiced = 0; for (const s of TL.scenes) { const v = Object.values(s.L).reduce((a, l) => a + l.e - l.t, 0); voiced += v; console.log(s.name.padEnd(7), s.t0.toFixed(2).padStart(7), 'len', s.len.toFixed(2).padStart(6), 'bars', (s.len / (40 / 24)).toFixed(1).padStart(5), 'voice', v.toFixed(1)); }
console.log('total', TL.dur.toFixed(2), 's  voice', voiced.toFixed(1), 's  cut takes', Object.keys(meta).length, '/', lines.length);
