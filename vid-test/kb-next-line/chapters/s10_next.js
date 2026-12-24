// S10 · the next line. The lights land as ink. The picture was one row of the passbook all along; so was everything before it.
// Below the last picture there is a blank row, and a cursor.
import { clamp, seg, ss, eio, eo, ei, lerp, track, hash } from '/core/lib.js';
import { makePassbook } from '../passbook.js';
import { dots, loadFonts } from '../dot.js';
import { K, SUBS, at } from '../timeline.js';
import { headG } from '../strip.js';
import * as s9 from './s9_firefly.js';
const W = 1920, H = 1080, PW = 320, PH = 180, PITCH = 192, PX = 96;      // a picture row: 320 × 180 pins in a 192-pin line
export const ROWS = [
  ['1963.02.01', '태어난 날', 's1'], ['1970.05.05', '돼지 한 마리', 's2'], ['1988.03.25', '첫 월급', 's3'], ['1995.10.07', '우리 집', 's4'], ['2001.11.01', '두 이름, 하나로', 's5'],
  ['2003.09.01', '휴대폰 속으로', 's6'], ['2008.09.29', '한 단 더 높이', 's7a'], ['2019', '이름 도장', 's7b'], ['2022.03', '저녁 여섯 시', 's7c'], ['2026.11', '손안에', 's9'],
];
const Y0 = ROWS.length * PITCH, CY = Y0 - PITCH / 2;                                        // the first text row starts here
const LINE = 48, RB = Y0 + 2 * LINE, TY = Y0 + 160, TH = 80, FY = [Y0 + 272, Y0 + 296];             // 48-pin lines: closing words, words, blank row; title; fine print
const TITLE = 'KB국민은행', FINE = ['공개 자료로 만든 비공식 소개 영상입니다. 등장인물과 통장 내역은 허구입니다.', 'KB스타뱅킹 월 이용자 1,478만 명은 모바일인덱스의 2026년 11월 추정치입니다.'];
export const SHOW = { fine: true };
let PB = null, live = [], atlas = null, print = null, last = '', LT = 0, D16, D17, DT, DF, TX0 = 0, word = {};
export async function init() {
  await loadFonts(['NeoDGM', 'BlackHan', 'NotoKR', 'Galmuri11']); await s9.init(); PB = makePassbook();
  D16 = dots('맡기신 날들. 찾으신 꿈.', { px: 32, base: 26, h: 32 }); D17 = dots('그리고 남은 건, 당신과 함께 쓸, 다음 한 줄.'); DT = dots(TITLE, { font: 'BlackHan', px: 86, base: 72, h: TH, th: 120 }); DF = FINE.map(s => dots(s, { font: 'Galmuri11', px: 12, base: 12, h: 16 })); TX0 = Math.round(236 - DT.w / 2);
  const w = s => dots(s).w; word = { a16: w('맡기신 날들.') * 2 + 8, a17: w('그리고 남은 건,') + 4, b17: w('그리고 남은 건, 당신과 함께 쓸,') + 4 };
  const rows = []; ROWS.forEach(([d, l], i) => { const y = i * PITCH + PITCH / 2 - 8; rows.push({ x: 0, y, d: dots(d) }, { x: 432, y, d: dots(l) }); });
  rows.push({ x: 0, y: Y0 + 8, d: D16 }, { x: 0, y: Y0 + LINE + 16, d: D17 }, { x: TX0, y: TY, d: DT }); DF.forEach((d, i) => rows.push({ x: Math.round(236 - d.w / 2), y: FY[i], d }));
  PB.setMap(640, Y0 + 352, rows.map(r => ({ ...r, x: Math.max(0, r.x) })));
  // living pictures: assets/live/<id>_NN.jpg, taken from this film's own frames
  const n = await fetch('/@film/assets/live/index.json').then(r => r.ok ? r.json() : {}).catch(() => ({})); const img = s => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = s; });
  live = await Promise.all(ROWS.slice(0, -1).map(([, , id]) => Promise.all(Array.from({ length: n[id] || 0 }, (_, k) => img(`/@film/assets/live/${id}_${String(k).padStart(2, '0')}.jpg`)))));
  atlas = document.createElement('canvas'); atlas.width = 800; atlas.height = (ROWS.length - 1) * 480; print = s9.inkPrint(1.5); PB.setPic2(print);
}
function feed(t) {   // the pictures keep moving on the page
  const k = Math.floor((t - 107) * 12 + 1e-6), key = live.map(L => L.length ? pp(k, L.length) : 0).join(); if (key === last) return; last = key; const g = atlas.getContext('2d'); g.clearRect(0, 0, 800, atlas.height);
  live.forEach((L, i) => { g.save(); g.beginPath(); g.roundRect(0, i * 480 + 15, 800, 450, 10); g.clip(); if (L.length) g.drawImage(L[pp(k + i * 5, L.length)], 0, i * 480 + 15, 800, 450); else { g.fillStyle = '#667'; g.fillRect(0, i * 480, 800, 480); } g.restore(); }); PB.setPic(atlas);
}
const pp = (k, n) => { if (n < 2) return 0; const m = 2 * n - 2, q = ((k % m) + m) % m; return q < n ? q : m - q; };
// ---- camera: [eye x, y, z, at x, y, roll] with y counted from Y0 ----
const F0 = 34, Dp = (PH / 2) / Math.tan(F0 * Math.PI / 360);
const cam = track([
  [107.50, [256, -96, Dp, 256, -96, 0, F0]],
  [107.88, [256, -95, Dp * 1.01, 256, -96, 0, F0]],
  [108.62, [258, 96, 346, 254, -92, 0, 40]],
  [109.70, [256, 400, 505, 250, -318, 0, 45]],
  [111.75, [246, 500, 730, 246, -452, 0, 46]],
  [113.05, [176, 226, 366, 178, 82, 0, 36]],
  [116.45, [176, 200, 350, 178, 88, 0, 35.4]],
  [117.50, [236, 176, 600, 236, 166, 0, F0]],
  [122.50, [236, 174, 586, 236, 166, 0, F0]],
]);
export function view(t) { const c = cam(t), y = Y0; return { eye: [c[0], c[1] + y, c[2]], at: [c[3], c[4] + y, 0], roll: c[5], fov: c[6] }; }
// the five passes that strike the title, a fifth of a beat each; the last one ends on the downbeat of beat 12
export const PASS = Array.from({ length: TH / 16 }, (_, i) => [116.6667 + i / 6, 116.6667 + (i + 1) / 6]);
export function shot(t, jit) {
  const v = view(t); if (jit) { const d = Math.hypot(v.at[0] - v.eye[0], v.at[1] - v.eye[1], v.eye[2]), px = d / (H / 2) * Math.tan(v.fov * Math.PI / 360); v.at[0] += jit[0] * px; v.at[1] += jit[1] * px * d / v.eye[2]; }   // a fraction of a pixel off
  const near = ss(seg(t, 111.75, 113.0)), ttl = ss(seg(t, 116.5, 117.4)), rv = new Array(40).fill(-1), f = Math.floor(t * 24 + 1e-6); feed(t);
  // reveal runs in 16-pin sub-rows: 0-2 the closing words · 4 the last sentence · 10-14 the title · 17, 18 the fine print
  const p16 = t < 109.80 ? seg(t, 108.15, 108.40) * word.a16 : lerp(word.a16, D16.w + 4, seg(t, 109.80, 109.98)), p17 = t < 113.10 ? seg(t, 112.15, 112.40) * word.a17 : t < 114.55 ? lerp(word.a17, word.b17, seg(t, 113.10, 113.36)) : lerp(word.b17, D17.w + 4, seg(t, 114.55, 114.80));
  if (t >= 108.15) rv[0] = rv[1] = rv[2] = p16; if (t >= 112.15) rv[4] = p17;
  const X1 = TX0 + DT.w + 8, r0 = (TY - Y0) / 16; let head = [0, 0, 0, 0];
  PASS.forEach(([a, b], i) => { const u = seg(t, a, b), x = i % 2 ? lerp(X1, TX0 - 6, u) : lerp(TX0 - 6, X1, u); if (t >= b - 1e-6) rv[r0 + i] = 1e3; else if (t >= a) { rv[r0 + i] = i % 2 ? -x : x; head = [x + (i % 2 ? -4 : 4), TY + i * 16 + 8, f % 2 ? .25 : 0, 1]; } });
  const TA = PASS[0][0], TB = PASS[PASS.length - 1][1]; if (t < TA && t > TA - .4) { const u = eio(seg(t, TA - .4, TA)); head = [lerp(700, TX0 - 2, u), TY + 8, 14 * (1 - u), 1]; } if (t >= TB - 1e-6 && t < TB + .45) { const u = ei(seg(t, TB, TB + .45)); head = [X1 + 4 + 460 * u, TY + TH - 8, 12 * u, 1]; }
  if (SHOW.fine) for (const i of [0, 1]) { const u = seg(t, K.fine + i * .45, K.fine + .40 + i * .45), j = Math.floor((FY[i] - Y0) / 16); if (u > 0) { rv[j] = Math.max(rv[j], lerp(0, 640, u)); rv[j + 1] = lerp(0, 640, u); } }
  const wide = ss(seg(t, 107.88, 109.3)) * (1 - near), lamp = 1 - .90 * ss(seg(t, 121.62, 122.42)), R = lerp(lerp(230, 1500, wide), lerp(190, 300, ttl), near), foc = [lerp(256, 190, near), Y0 + lerp(lerp(-96, -170, ss(seg(t, 108.0, 109.6))), lerp(72, 180, ttl), near), 0];
  return PB.render({ eye: v.eye, at: v.at, roll: v.roll, focusAt: foc, fov: v.fov, aper: lerp(lerp(.3, 1.1, wide), lerp(2.2, .4, ttl), near), head, headK: .5, row0: Y0, pitch: 16, ruleK: 12, ruleB: 3, pre: 1, reveal: rv, rules: lerp(0, 1, seg(t, 107.5, 108.4)), pool: [lerp(v.at[0], 236, ttl), v.at[1] + lerp(lerp(0, -340, wide), 0, near), R, .92], page: PAGE,
    picA: 1, picR: [PX, 0, PX + PW, (ROWS.length - 1) * PITCH], picA2: 1, picR2: [PX, CY - PH / 2, PX + PW, CY + PH / 2], keyI: lerp(1.30, 1.20, near) * lamp, amb: [.070, .090, .15].map(v => v * lerp(.42, 1, lamp)), wear: lerp(.16, .04, ttl), guil: lerp(.35, .85, seg(t, 107.6, 108.6)), press: lerp(1, .4, ttl) });
}
// ---- the page lies among the same lights that stood in everybody's hands a moment ago; they come on outwards as the camera rises ----
const PAGE = [-112, -60, 600, Y0 + 900]; let spark = null;
const LIGHTS = Array.from({ length: 5200 }, (_, i) => { const x = 244 + (hash(i * 1.31 + 5) - .5) * 9400, y = Y0 + 900 - hash(i * 2.17 + 9) * 7600, z = -14 - 70 * hash(i * 3.7), h = hash(i * 5.9); return { x, y, z, r: 2.2 + 4.4 * h * h * h, b: .34 + .66 * hash(i * 7.3), f: .7 + 1.9 * hash(i * 9.1), p: hash(i * 4.3) * 6.28, on: 108.35 + Math.hypot(x - 244, (y - Y0 + 500) * .8) / 3300 }; });
function lights(g, t, k) {
  if (t < 108.3 || t > 113.1) return; if (!spark) { spark = document.createElement('canvas'); spark.width = spark.height = 96; const c = spark.getContext('2d'), q = c.createRadialGradient(48, 48, 0, 48, 48, 48); [[0, 'rgba(255,234,172,1)'], [.09, 'rgba(255,208,118,.95)'], [.17, 'rgba(255,178,74,.42)'], [.40, 'rgba(255,152,48,.12)'], [1, 'rgba(255,130,30,0)']].forEach(([o, v]) => q.addColorStop(o, v)); c.fillStyle = q; c.fillRect(0, 0, 96, 96); }
  const v = view(t), o = { eye: v.eye, at: v.at, roll: v.roll, fov: v.fov }, E = v.eye, fl = H / 2 / Math.tan(v.fov * Math.PI / 360), out = 1 - ss(seg(t, 112.5, 113.1)); g.save(); g.globalCompositeOperation = 'lighter';
  for (const L of LIGHTS) {
    const a = ss(seg(t, L.on, L.on + .45)); if (a <= 0) continue; const s = E[2] / (E[2] - L.z), cx = E[0] + s * (L.x - E[0]), cy = E[1] + s * (L.y - E[1]); if (cx > PAGE[0] - 6 && cx < PAGE[2] + 6 && cy > PAGE[1] - 6 && cy < PAGE[3]) continue;   // the page covers it
    const [x, y, d] = PB.project(o, [L.x, L.y, L.z]); if (d < 60) continue; const r = Math.max(5.2, L.r * fl / d * 5.6); if (x < -r || y < -r || x > W + r || y > H + r) continue;
    g.globalAlpha = Math.min(1, k * a * out * L.b * (.80 + .20 * Math.sin(t * L.f + L.p)) * (1 + 1.2 * Math.exp(-Math.max(0, t - L.on) * 5))); g.drawImage(spark, x - r, y - r, r * 2, r * 2); }
  g.restore();
}
let acc = null, lay = null; const layer = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; return c.getContext('2d'); };
const moving = t => (t > 107.9 && t < 109.6) || (t > 111.9 && t < 112.9) || (t > 116.5 && t < 117.5);
const JIT = [[-.4, -.12], [.12, -.4], [.4, .12], [-.12, .4], [0, 0]];      // while the edges of the page and its pictures are in sight, five looks a fraction of a pixel apart make one frame
function page(t) {
  const aa = ss(seg(t, 108.2, 108.5)) * (1 - ss(seg(t, 112.6, 113.1))), mv = moving(t); if (!mv && aa <= 0) return shot(t);
  acc ??= layer(); const n = t > 116.5 ? 9 : 5, open = mv ? .5 / 24 : 0; for (let i = 0; i < n; i++) { acc.globalAlpha = 1 / (i + 1); acc.drawImage(shot(t + i / n * open, aa > 0 ? JIT[i].map(v => v * aa) : null), 0, 0); } return acc.canvas;
}
export const cursorOn = t => t >= K.blank && (((t - K.blank) / (20 / 24)) % 1 < .56 || t >= 121.66);   // one blink a beat; it stays on once the lamp goes down
function cursor(g, t) {   // a gold block, still dots, giving its own light
  if (!cursorOn(t)) return; const v = view(t), o = { eye: v.eye, at: v.at, roll: v.roll, fov: v.fov }, a = PB.project(o, [0, RB + 24]), b = PB.project(o, [1, RB + 24]), s = Math.hypot(b[0] - a[0], b[1] - a[1]), c = PB.project(o, [4.5, RB + 24]), r = s * 50, dim = ss(seg(t, 121.62, 122.42)); g.save();
  g.globalCompositeOperation = 'lighter'; const q = g.createRadialGradient(c[0], c[1], 0, c[0], c[1], r); q.addColorStop(0, `rgba(255,160,40,${.36 + .1 * dim})`); q.addColorStop(.3, `rgba(255,146,30,${.14 + .05 * dim})`); q.addColorStop(1, 'rgba(255,140,30,0)'); g.fillStyle = q; g.fillRect(c[0] - r, c[1] - r, r * 2, r * 2);
  g.globalCompositeOperation = 'source-over'; g.shadowColor = 'rgba(255,150,30,.8)'; g.shadowBlur = 3 * s; g.fillStyle = 'rgb(250,166,26)'; for (let x = 0; x < 9; x++) for (let y = 0; y < 16; y++) { const p = PB.project(o, [x + .5, RB + 16 + y + .5]); g.beginPath(); g.arc(p[0], p[1], s * .60, 0, 7); g.fill(); } g.restore();
}
const BURST = [[109.80, 109.98, () => word.a16, () => D16.w + 4, 24, 1.7], [112.15, 112.40, 0, () => word.a17], [113.10, 113.36, () => word.a17, () => word.b17], [114.55, 114.80, () => word.b17, () => D17.w + 4]], val = x => typeof x === 'function' ? x() : x;
function pen(g, t) {   // the head that has written every line of the strip writes the last one too
  for (const [a, b, x0, x1, row = LINE + 24, size = 1] of BURST) { if (t < a - .22 || t > b + .26) continue; const u = seg(t, a, b), inn = 1 - eo(seg(t, a - .22, a)), out = ei(seg(t, b, b + .26)), v = view(t), o = { eye: v.eye, at: v.at, roll: v.roll, fov: v.fov }, x = lerp(val(x0), val(x1), u) + 9 + 330 * out - 230 * inn * (x0 === 0 ? 1 : 0), p = PB.project(o, [x, Y0 + row]), q = PB.project(o, [x + 1, Y0 + row]), k = Math.hypot(q[0] - p[0], q[1] - p[1]) / 3 * size; g.save(); g.globalAlpha = (1 - out) * (1 - (x0 === 0 ? 0 : inn)); headG(g, p[0], p[1] + (Math.floor(t * 24) % 2 ? .8 : -.8) * k, k); g.restore(); }
}
export function draw(g, t) {
  g.drawImage(page(t), 0, 0); const n = moving(t) ? 5 : 1; for (let i = 0; i < n; i++) lights(g, t + i / n * .5 / 24, 1 / n); cursor(g, t); pen(g, t);
  const u = seg(t, K.land - 1e-3, K.land + .46); if (u < 1) {   // the wave of paper runs out from the child
    lay ??= layer(); const G = s9.glowAt, r = 40 + 1900 * Math.pow(u, 1.5), w = 130 + 160 * u; lay.save(); lay.globalCompositeOperation = 'copy'; lay.drawImage(s9.picture(K.land - 1 / 24), 0, 0); lay.globalCompositeOperation = 'destination-out'; const q = lay.createRadialGradient(G[0], G[1], Math.max(0, r - w), G[0], G[1], r + 8); q.addColorStop(0, 'rgba(0,0,0,1)'); q.addColorStop(1, 'rgba(0,0,0,0)'); lay.fillStyle = q; lay.fillRect(0, 0, W, H); lay.restore(); g.drawImage(lay.canvas, 0, 0);
    g.save(); g.globalCompositeOperation = 'lighter'; const h = g.createRadialGradient(G[0], G[1], Math.max(0, r - w * 1.2), G[0], G[1], r + w); const a = (1 - u) * .9; h.addColorStop(0, 'rgba(255,190,90,0)'); h.addColorStop(.26, `rgba(255,214,140,${a})`); h.addColorStop(.46, `rgba(255,232,180,${a})`); h.addColorStop(.64, `rgba(255,190,90,${a * .45})`); h.addColorStop(1, 'rgba(255,170,70,0)'); g.fillStyle = h; g.fillRect(0, 0, W, H); g.restore(); }
  // dust in the lamp light, as on the first page
  g.save(); g.globalCompositeOperation = 'lighter'; const da = seg(t, 108.4, 110); for (let i = 0; i < 22; i++) { const p = hash(i * 3.1), q = hash(i * 7.7), s = hash(i * 1.9), x = ((p + t * (.006 + .01 * s)) % 1) * 2100 - 90, y = ((q - t * (.012 + .014 * s)) % 1 + 1) % 1 * 1150, r = 3 + s * s * 22, a = Math.max(0, (.045 + .045 * Math.sin(t * 1.3 + i)) * (1 - s * .5)) * da, z = g.createRadialGradient(x, y, r * .2, x, y, r); z.addColorStop(0, `rgba(255,226,176,${a})`); z.addColorStop(.82, `rgba(255,220,165,${a * .7})`); z.addColorStop(1, 'rgba(255,220,165,0)'); g.fillStyle = z; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); } g.restore();
}
export const strip = () => false;
