// S4 · 1995, a floor plan. Drawn in drafting order, three rooms on three beats; the walls stand up; the balance reaches nothing; then somebody switches on a light that is not on the drawing.
import { clamp, seg, ss, eio, eo, ei, lerp, back } from '/core/lib.js';
import * as D from '../engines/blueprint/draw.js';
import { makePaper } from '../engines/blueprint/paper.js';
import { loadFonts } from '../dot.js';
import { K, SEC, at } from '../timeline.js';
const { S, line, knock, fillV, hatch, circ, rect, text, dim, arrow, balloon, LW, TAU, camMatrix } = D;
const T0 = SEC.S4.t0, OX = 1080, OY = 520, WH = 168, SHEET = [3200, 2000];
const X = x => OX + x, Y = y => OY + y;
// ---- the house, 100 units = 1 m. Walls are rectangles with their openings already cut out
const W2 = 11, W1 = 7, walls = [];
const hw = (y, x0, x1, h, gaps = []) => { let a = x0; for (const [p, q] of [...gaps, [x1, x1]]) { if (p > a) walls.push([a, y - h, p, y + h]); a = q; } };
const vw = (x, y0, y1, h, gaps = []) => { let a = y0; for (const [p, q] of [...gaps, [y1, y1]]) { if (p > a) walls.push([x - h, a, x + h, p]); a = q; } };
hw(11, 0, 1040, W2, [[100, 262], [480, 574], [866, 940]]); hw(769, 0, 1040, W2, [[70, 296], [410, 650], [770, 980]]);
vw(11, 22, 758, W2); vw(1029, 22, 758, W2);
vw(360, 22, 758, W1, [[206, 298], [384, 476]]); hw(336, 22, 353, W1); vw(700, 22, 758, W1, [[120, 204], [428, 520]]); hw(236, 707, 1018, W1); hw(326, 707, 1018, W1);
const WIN = [[100, 262, 11], [866, 940, 11], [70, 296, 769], [410, 650, 769], [770, 980, 769]];
const DOORS = [[367, 206, 92, 0, 1, 1], [353, 476, 92, 0, -1, -1], [693, 120, 84, 0, -1, 1], [707, 520, 92, 0, 1, -1], [480, 22, 94, 1, 1, 1]];   // hinge x,y · width · 0 wall is vertical · swing sx,sy
const ROOMS = [['방 1', '안방', 186, 560], ['방 2', '아이 방', 186, 176], ['방 3', '언젠가, 서재', 862, 560]];
const LAMP = [530, 540];
let paper, out, vis = null, segs = [];

// what the lamp can see from the living room floor: rays to every corner, cut by every wall
function visibility([lx, ly], big = 2400) {
  segs = []; for (const [a, b, c, d] of walls) segs.push([a, b, c, b], [c, b, c, d], [c, d, a, d], [a, d, a, b]); segs.push([-big, -big, big, -big], [big, -big, big, big], [big, big, -big, big], [-big, big, -big, -big], [480, 14, 574, 14]);
  const A = []; for (const [a, b, c, d] of segs) for (const [x, y] of [[a, b], [c, d]]) { const q = Math.atan2(y - ly, x - lx); A.push(q - 1e-4, q, q + 1e-4); } A.sort((p, q) => p - q);
  return A.map(a => { const dx = Math.cos(a), dy = Math.sin(a); let best = 1e9; for (const [x1, y1, x2, y2] of segs) { const ex = x2 - x1, ey = y2 - y1, det = dx * ey - dy * ex; if (Math.abs(det) < 1e-9) continue; const t = ((x1 - lx) * ey - (y1 - ly) * ex) / det, u = ((x1 - lx) * dy - (y1 - ly) * dx) / det; if (t > 0 && u >= -1e-6 && u <= 1 + 1e-6 && t < best) best = t; } return [lx + dx * best, ly + dy * best]; });
}
const P = pts => pts.map(([x, y]) => [X(x), Y(y)]);
const box = (x0, y0, x1, y1) => P(rect(x0, y0, x1, y1));
const CAMS = [   // t, x, y, zoom, rot
  [41.5, 1500, 820, .80, 0], [43.9, 1560, 880, 1.02, 0], [45.9, 1600, 905, .97, 0], [47.6, 1606, 896, .93, -.052], [48.6, 1606, 900, .98, -.05], [49.6, 1700, 900, 1.08, -.045], [52.1, 1800, 892, 1.2, -.03], [53.3, 2020, 1106, 1.0, -.012], [53.7, 2024, 1110, 1.0, -.012], [55.45, 2470, 1330, 1.44, 0], [55.6, 2470, 1330, 1.44, 0]];
function camera(t) {
  let i = 0; while (i < CAMS.length - 2 && t >= CAMS[i + 1][0]) i++; const a = CAMS[i], b = CAMS[i + 1], u = eio(clamp((t - a[0]) / (b[0] - a[0]), 0, 1)), m = k => lerp(a[k], b[k], u);
  const d = t - K.stamp, bump = d >= 0 && d < .4 ? Math.exp(-d * 11) * Math.cos(d * 70) : 0;
  D.setCam({ x: m(1), y: m(2) + bump * 13, z: m(3) * (1 + (d >= 0 ? .018 * Math.exp(-d * 9) : 0)), r: m(4) + bump * .003 });
}
const STAMP = [2470, 1330], SR = 118;
function furniture(u, h) {   // h: how far things have stood up (0–1)
  const it = [];
  const ob = (x0, y0, x1, y1, z, f) => it.push([x0, y0, x1, y1, z, f]);
  ob(40, 566, 250, 744, 44, d => { line(box(52, 578, 116, 646), { w: LW.thin, closed: true, d }); line(box(52, 662, 116, 732), { w: LW.thin, closed: true, d }); line(P([[134, 566], [134, 744]]), { w: LW.thin, d }); });   // bed
  ob(286, 500, 346, 744, 120, d => { line(P([[286, 622], [346, 622]]), { w: LW.thin, d }); });   // wardrobe
  ob(28, 30, 92, 130, 60, d => { line(box(40, 44, 80, 84), { w: LW.thin, closed: true, d }); });   // child's desk
  ob(250, 30, 346, 170, 36, d => { line(box(262, 40, 334, 74), { w: LW.thin, closed: true, d }); });   // child's bed
  ob(374, 34, 430, 196, 66, d => { line(box(384, 60, 420, 108), { w: LW.thin, closed: true, d }); line(circ(X(402), Y(136), 11, 20), { w: LW.thin, d }); line(circ(X(402), Y(170), 11, 20), { w: LW.thin, d }); });   // sink and hob
  ob(464, 262, 574, 336, 58, () => {}); ob(374, 596, 432, 740, 40, d => { line(P([[388, 596], [388, 740]]), { w: LW.thin, d }); line(P([[388, 668], [432, 668]]), { w: LW.thin, d }); });   // table, sofa
  ob(660, 588, 692, 716, 50, () => {}); ob(936, 346, 1012, 640, 130, d => { for (const y of [404, 462, 520, 578]) line(P([[936, y], [1012, y]]), { w: LW.thin, d }); });   // television, bookshelves
  ob(930, 32, 1012, 200, 34, d => line(P([[944, 48], [998, 48], [998, 184], [944, 184]]), { w: LW.thin, closed: true, d }));   // bath
  it.sort((a, b) => a[1] - b[1]);
  it.forEach(([x0, y0, x1, y1, z, f], i) => { const q = clamp(u * 1.9 - i * .09, 0, 1); if (q > 0) D.solid(box(x0, y0, x1, y1), { th: z * h, w: LW.det, u: q }); if (q >= 1) f(z * h); });
  for (const [x, y] of [[480, 236], [534, 236], [480, 362], [534, 362]]) line(circ(X(x), Y(y), 14, 24), { w: LW.det, u: clamp(u * 1.8 - .5, 0, 1) });
}
const shoe = (x, y, s, m, d = 0) => [[-7, 0], [-8, -12], [-6, -26], [0, -31], [7, -26], [8.5, -12], [7, 0], [0, 3], [-7, 0]].map(([a, b]) => [X(x + a * s * m), Y(y - b * s)]);
function shoes(u) { [[500, 36, 1.14], [543, 38, .94], [577, 44, .58]].forEach(([x, y, s], i) => { const q = clamp(u * 3 - i, 0, 1); for (const k of [-1, 1]) { const p = shoe(x + k * 10 * s, y, s, k); if (q > 0) { knock(p); line(p, { w: LW.det, u: q }); line([[p[1][0], p[1][1]], [p[5][0], p[5][1]]], { w: LW.thin, u: q }); } } }); }
function floorLight(a) {   // painted in house coordinates; the walls then take it away again
  const g = D.li; g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.beginPath(); vis.forEach(([x, y], i) => { const p = S(X(x), Y(y)); i ? g.lineTo(...p) : g.moveTo(...p); }); g.closePath(); g.clip();
  const c = S(X(LAMP[0]), Y(LAMP[1])), R = 900 * D.cam.z, q = g.createRadialGradient(c[0], c[1], 0, c[0], c[1], R); q.addColorStop(0, `rgba(255,0,0,${a})`); q.addColorStop(.22, `rgba(255,0,0,${a * .78})`); q.addColorStop(.55, `rgba(255,0,0,${a * .34})`); q.addColorStop(1, 'rgba(255,0,0,0)'); g.fillStyle = q; g.fillRect(0, 0, 1920, 930); g.restore();
}
function wallsUp(h, a, cut) {
  const g = D.g, l = D.li, ks = Math.hypot(D.cam.z) * D.proj.k * WH * h, N = Math.max(1, Math.min(60, Math.ceil(ks / 1.3))), R = walls.map(([x0, y0, x1, y1]) => box(x0, y0, x1, y1));
  const P2 = (ctx, pts, d) => { ctx.beginPath(); pts.forEach(([x, y], i) => { const p = S(x, y, d); i ? ctx.lineTo(...p) : ctx.moveTo(...p); }); ctx.closePath(); };
  for (const c of [g, l]) c.setTransform(1, 0, 0, 1, 0, 0);
  g.strokeStyle = '#fff'; g.lineJoin = 'miter'; g.lineWidth = D.lw(LW.out) * 1.5; for (let i = 0; i <= N; i++) for (const p of R) { P2(g, p, WH * h * i / N); g.stroke(); }
  g.fillStyle = '#000'; l.fillStyle = `rgb(${a * 20 | 0},0,0)`; for (let i = 0; i <= N; i++) for (const p of R) { P2(g, p, WH * h * i / N); g.fill(); l.fill(...[(() => { P2(l, p, WH * h * i / N); return 'nonzero'; })()]); }
  if (h > .02) { // the two faces we can see: west (x0) and south (y1), hatched, and lit when the lamp is on their side
    const faces = []; for (const [x0, y0, x1, y1] of walls) { faces.push([[x0, y0], [x0, y1], 'w', x0]); faces.push([[x0, y1], [x1, y1], 's', y1]); } faces.sort((p, q) => (p[0][1] + p[1][1]) - (q[0][1] + q[1][1]));
    for (const [A, B, k, v] of faces) { const q = [S(X(A[0]), Y(A[1])), S(X(B[0]), Y(B[1])), S(X(B[0]), Y(B[1]), WH * h), S(X(A[0]), Y(A[1]), WH * h)]; const lit = k === 'w' ? LAMP[0] < v : LAMP[1] > v;
      g.fillStyle = '#000'; g.beginPath(); q.forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); g.closePath(); g.fill(); l.beginPath(); q.forEach((p, i) => i ? l.lineTo(...p) : l.moveTo(...p)); l.closePath(); l.fillStyle = `rgb(${a * 16 | 0},0,0)`; l.fill();
      if (lit && a > 0) { const c = S(X(LAMP[0]), Y(LAMP[1]), WH * .5), mid = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2], see = near(mid, k === 'w' ? [-3, 0] : [0, 3]); if (see) { const r = 620 * D.cam.z, w = l.createRadialGradient(c[0], c[1], 0, c[0], c[1], r); w.addColorStop(0, `rgba(255,0,0,${a * .9})`); w.addColorStop(.5, `rgba(255,0,0,${a * .42})`); w.addColorStop(1, 'rgba(255,0,0,0)'); l.fillStyle = w; l.fill(); } }
      g.strokeStyle = `rgba(255,255,255,${.85})`; g.lineWidth = D.lw(LW.thin); g.beginPath(); q.forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); g.closePath(); g.stroke(); } }
  // the cut plane: a clean union, poché in white
  g.strokeStyle = '#fff'; g.lineWidth = D.lw(LW.out) * 1.7; for (const p of R) { P2(g, p, WH * h); g.stroke(); } g.fillStyle = `rgb(${cut * 225 | 0},${cut * 225 | 0},${cut * 225 | 0})`; for (const p of R) { P2(g, p, WH * h); g.fill(); } l.fillStyle = `rgb(${a * 78 | 0},0,0)`; for (const p of R) { P2(l, p, WH * h); l.fill(); }
}
function near([x, y], [nx, ny]) { x += nx; y += ny; const dx = x - LAMP[0], dy = y - LAMP[1]; for (const [x1, y1, x2, y2] of segs) { const ex = x2 - x1, ey = y2 - y1, det = dx * ey - dy * ex; if (Math.abs(det) < 1e-9) continue; const t = ((x1 - LAMP[0]) * ey - (y1 - LAMP[1]) * ex) / det, u = ((x1 - LAMP[0]) * dy - (y1 - LAMP[1]) * dx) / det; if (t > .001 && t < .985 && u >= 0 && u <= 1) return false; } return true; }
export async function init() { await loadFonts(['GowunDodum', 'BlackHan', 'NanumBrush']); out = document.createElement('canvas'); out.width = 1920; out.height = 930; paper = makePaper(out, 1920, 930); vis = visibility(LAMP); }

export function draw(ctx, t) {
  D.clear(); D.NIBS.length = 0; camera(t);
  const up = eio(seg(t, K.walls, K.walls + 1.5)), h = up + .035 * Math.sin(seg(t, K.walls + 1.5, K.walls + 2) * TAU) * (1 - seg(t, K.walls + 1.5, K.walls + 2)); D.proj.k = .62; D.proj.a = Math.PI / 4;
  const on = t >= K.lamp ? 1 - .55 * Math.exp(-(t - K.lamp) * 26) * (Math.cos((t - K.lamp) * 95) > 0 ? 1 : .2) : 0, eve = 1 - ss(seg(t, 47.7, 49.3)) + ss(seg(t, 52.2, 53.35)), A = on * lerp(1, .55, ss(seg(t, 52.2, 53.4)));
  const u = (b, n = 1) => eio(seg(t, at('S4', b), at('S4', b + n)));
  // sheet frame
  line(rect(60, 60, SHEET[0] - 60, SHEET[1] - 60), { w: LW.det, closed: true }); line(rect(78, 78, SHEET[0] - 78, SHEET[1] - 78), { w: LW.hair, closed: true });
  // 1 · axes, with their bubbles
  const ax = [11, 360, 700, 1029], ay = [11, 336, 769];
  ax.forEach((x, i) => { const q = eo(seg(t, T0 - .2 + i * .07, T0 + .5 + i * .07)); line(P([[x, -150], [x, 930]]), { w: LW.hair, dash: 'center', u: q, v: .8 }); balloon([X(x), Y(-150)], [X(x), Y(-186)], i + 1, { u: q, r: 24 }); });
  ay.forEach((y, i) => { const q = eo(seg(t, T0 + .1 + i * .07, T0 + .8 + i * .07)); line(P([[-150, y], [1190, y]]), { w: LW.hair, dash: 'center', u: q, v: .8 }); balloon([X(-150), Y(y)], [X(-186), Y(y)], '가나다'[i], { u: q, r: 24 }); });
  // 4 · floor: boards in the living room, tiles in the bath
  { const q = u(7.2, 1.6); if (q > 0) { for (let i = 0; i < 15; i++) line(P([[368, 236 + i * 36], [692, 236 + i * 36]]), { w: LW.hair, v: .34, u: clamp(q * 2 - i * .06, 0, 1), nib: false }); hatch(box(708, 23, 1017, 228), { sp: 24, ang: 0, u: q, v: .4 }); hatch(box(708, 23, 1017, 228), { sp: 24, ang: Math.PI / 2, u: q, v: .4 }); } }
  if (A > 0) floorLight(A);
  // 3 · doors and windows
  DOORS.forEach(([x, y, r, k, sx, sy], i) => { const q = eo(seg(t, at('S4', 3.4) + i * .08, at('S4', 4.4) + i * .08)); if (k) { line(P([[x, y], [x, y + r]]), { w: LW.det, u: q }); line(circ(X(x), Y(y), r, 24, Math.PI / 2, 0), { w: LW.thin, u: q }); } else { line(P([[x, y], [x + sx * r, y]]), { w: LW.det, u: q }); line(circ(X(x), Y(y), r, 24, sx > 0 ? 0 : Math.PI, sy > 0 ? Math.PI / 2 : sx > 0 ? -Math.PI / 2 : Math.PI * 1.5), { w: LW.thin, u: q }); } });
  // 2 · walls, drafted
  const wq = [...walls.keys()].map(i => { const outer = i < 14; return eio(seg(t, at('S4', outer ? .7 : 2.2) + (outer ? i : i - 14) * .055, at('S4', outer ? 1.9 : 3.2) + (outer ? i : i - 14) * .055)); });
  const drafted = wq.every(q => q >= 1);
  furniture(u(8, 2.2), h);
  if (t >= K.lamp + .35) shoes(eo(seg(t, K.lamp + .45, K.lamp + 1.75)));
  // rooms land on beats
  ROOMS.forEach(([n, sub, x, y], i) => { const d = t - K.rooms[i]; if (d < 0) return; const z = 1 + .5 * Math.exp(-d * 16), fade = 1 - .55 * ss(seg(t, 46, 47.4)); void fade; text(n, X(x), Y(y), { size: 74 * z, align: 'center', nib: false, font: 'BlackHan' }); text(sub, X(x), Y(y + 40), { size: 27, align: 'center', u: eo(seg(d, .12, .5)), nib: d < .5 }); line(rect(X(x - 84), Y(y - 78), X(x + 84), Y(y + 58)), { w: LW.thin, closed: true, u: eo(seg(d, 0, .34)), v: .9 }); });
  if (drafted) wallsUp(h, A, ss(seg(t, 45.4, 46.2))); else walls.forEach(([a, b, c, d], i) => line(box(a, b, c, d), { w: LW.out, closed: true, u: wq[i] }));
  WIN.forEach(([a, b, y], i) => { const q = eo(seg(t, at('S4', 3.2) + i * .08, at('S4', 4.2) + i * .08)); for (const z of h > .02 ? [0, WH * h] : [0]) for (const k of [-W2, -3, 3, W2]) line(P([[a, y + k], [b, y + k]]), { w: Math.abs(k) > 5 ? LW.det : LW.thin, u: q, d: z, nib: false }); if (h > .02) for (const x of [a, (a + b) / 2, b]) { const p = S(X(x), Y(y + W2)), r = S(X(x), Y(y + W2), WH * h); D.g.lineWidth = D.lw(LW.thin); D.g.strokeStyle = '#fff'; D.g.beginPath(); D.g.moveTo(...p); D.g.lineTo(...r); D.g.stroke(); } });
  // 5 · dimensions
  { const q = u(8.4, 1.6), m = n => (n / 1000).toLocaleString('en', { minimumFractionDigits: 3 }).replace('.', ','); dim(P([[0, 0]])[0], P([[360, 0]])[0], -84, m(3600), { u: q, size: 25 }); dim(P([[360, 0]])[0], P([[700, 0]])[0], -84, m(3400), { u: q, size: 25 }); dim(P([[700, 0]])[0], P([[1040, 0]])[0], -84, m(3400), { u: q, size: 25 }); dim(P([[0, 780]])[0], P([[1040, 780]])[0], 120, m(10400), { u: q, size: 27 }); dim(P([[1040, 0]])[0], P([[1040, 780]])[0], -110, m(7800), { u: q, size: 27 }); }
  // title block
  { const x = 2230, y = 1520, w = 850, hh = 380, q = u(9, 3); line(rect(x, y, x + w, y + hh), { w: LW.out, closed: true, u: q, nib: false }); [['공 사 명', '우리 집'], ['건 축 주', '김 국 민'], ['축    척', '1 : 100'], ['일    자', '1995. 10. 7.']].forEach(([a, b], i) => { const yy = y + i * 95; if (i) line([[x, yy], [x + w, yy]], { w: LW.thin, u: q, nib: false }); if (q >= 1) { text(a, x + 34, yy + 60, { size: 30, v: .8 }); text(b, x + 250, yy + 64, { size: 46 }); } }); line([[x + 214, y], [x + 214, y + hh]], { w: LW.thin, u: q, nib: false });
    line(rect(2290, 1160, 2650, 1500), { w: LW.thin, closed: true, u: q, nib: false }); if (q >= 1) text('확 인', 2470, 1204, { size: 28, align: 'center', v: .75 }); }
  // the lamp: first a symbol, then the only real thing on the sheet
  const [lx, ly] = [X(LAMP[0]), Y(LAMP[1])]; { const q = u(9, 1.5), z = WH * .62 * h; if (q > 0 && on < .02) { line(circ(lx, ly, 25, 40), { w: LW.det, u: q, d: z }); line([[lx - 25, ly], [lx + 25, ly]], { w: LW.thin, u: q, d: z, nib: false }); line([[lx, ly - 25], [lx, ly + 25]], { w: LW.thin, u: q, d: z, nib: false }); }
    if (on > 0) { const c = S(lx, ly, z), l = D.li, r = 27 * D.cam.z; l.setTransform(1, 0, 0, 1, 0, 0); l.globalCompositeOperation = 'lighter'; let g = l.createRadialGradient(c[0], c[1], 0, c[0], c[1], 210 * D.cam.z); g.addColorStop(0, `rgba(190,120,0,${A})`); g.addColorStop(.25, `rgba(110,46,0,${A})`); g.addColorStop(1, 'rgba(0,0,0,0)'); l.fillStyle = g; l.fillRect(0, 0, 1920, 930); g = l.createRadialGradient(c[0] - r * .25, c[1] - r * .3, 0, c[0], c[1], r); g.addColorStop(0, `rgba(255,255,0,${A})`); g.addColorStop(.75, `rgba(255,225,0,${A})`); g.addColorStop(1, `rgba(255,150,0,${A})`); l.fillStyle = g; l.beginPath(); l.arc(c[0], c[1], r, 0, TAU); l.fill(); l.globalCompositeOperation = 'source-over'; D.fxShadow(circ(lx + 34, ly + 26, 24, 30), .3 * on, 8); } }
  // a note, in the draughtsman's hand
  { const q = seg(t, 50.2, 50.95), z = WH * .62; if (q > 0) { const a = S(lx, ly, z), b = [X(1132), Y(330)]; D.g.setTransform(1, 0, 0, 1, 0, 0); const e = S(...b), k = eo(clamp(q * 2, 0, 1)); D.g.strokeStyle = '#fff'; D.g.lineWidth = D.lw(LW.thin); D.g.beginPath(); D.g.moveTo(a[0] + 34, a[1] - 10); D.g.lineTo(lerp(a[0] + 34, e[0] - 14, k), lerp(a[1] - 10, e[1] - 10, k)); D.g.stroke(); text('이 불은 도면에 없음', b[0], b[1], { size: 40, u: eo(clamp(q * 1.6 - .5, 0, 1)) }); } }
  if (t < K.mute) D.nibs(.9); D.NIBS.length = 0;
  // the stamp
  if (t >= K.stamp - 1e-6) { const d = t - K.stamp, z = 1 + .22 * Math.exp(-d * 40), f = D.f; f.save(); camMatrix(f, STAMP[0], STAMP[1], -.09); f.scale(z, z); f.globalCompositeOperation = 'lighter'; f.strokeStyle = f.fillStyle = 'rgb(0,0,255)'; f.lineWidth = 9; f.beginPath(); f.arc(0, 0, SR, 0, TAU); f.stroke(); f.lineWidth = 3; f.beginPath(); f.arc(0, 0, SR - 14, 0, TAU); f.stroke(); f.textAlign = 'center'; f.textBaseline = 'middle'; f.font = '92px BlackHan'; f.fillText('입주', 0, 4); f.font = '24px BlackHan'; f.fillText('1995', 0, -68); f.fillText('10 · 7', 0, 70); f.restore(); }
  paper(D.inkC, D.fxC, D.ovC, { sheet: SHEET, cam: { ...D.cam }, seed: 3, dim: clamp(eve, 0, 1) }, D.liC); ctx.drawImage(out, 0, 0);
}
