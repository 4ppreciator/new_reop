// S2 · 1970, wax crayon. A boy, a piggy bank, three coins; a door that is too small; a passbook held up to the sun.
import { clamp, seg, ss, eio, eo, ei, lerp, hash } from '/core/lib.js';
import { makeComp } from '../engines/crayon/gl.js';
import { layer, clear, line, fill, dab, ellipse, handCircle, smooth, xf, text, CAM, BOIL } from '../engines/crayon/crayon.js';
import { group, clearGroup, part, tube, curve } from '../engines/crayon/rig.js';
import { K, SEC, at } from '../timeline.js';
const C = { ink: '#33294f', red: '#d8473a', pink: '#f08d9c', rose: '#e4607a', peach: '#f7cfa9', brown: '#74492f', hair: '#3a2b36', ochre: '#e6b566', gold: '#f3b62b', green: '#6cab52', leaf: '#3f8450', sky: '#7cb6e0', blue: '#3d6db3', white: '#fbfaf4', grey: '#9aa3b2' };
const GY = 800, T0 = SEC.S2.t0;
let cv, comp, BF, BL, A, FX;
export async function init() { cv = document.createElement('canvas'); cv.width = 1920; cv.height = 1080; comp = makeComp(cv); BF = layer(); BL = layer(); A = group(); FX = layer(); }
const cam = (x, y, s) => { CAM.x = x; CAM.s = s; CAM.y = y + 75 / s; };   // y = world height at the centre of the picture area
const spiral = (x, y, r, a0, n = 2.1, k = 1) => { const o = []; for (let i = 0; i <= 40; i++) { const u = i / 40, a = a0 + u * n * 6.283; o.push([x + Math.cos(a) * r * (1 - u * .82) * k, y + Math.sin(a) * r * (1 - u * .82)]); } return o; };

// ---- the boy: seven, bowl cut, striped shirt, white rubber shoes ----
function boy(G, o) {
  const s = o.s ?? 1.5, T = p => xf(p, { x: o.x, y: o.y, s, r: o.r ?? 0, sx: o.flip ? -1 : 1 }), d = o.d ?? 1, dl = seg(d, 0, .6), df = seg(d, .35, 1), sd = o.seed ?? 100; if (d <= 0) return; G.knock = dl > .5;
  const lo = (n, e = {}) => ({ col: C.ink, w: 8, p: .95, seed: sd + n, draw: dl, ...e }), fo = (col, n, e = {}) => ({ col, p: .82, gap: 8.5, w: 12, seed: sd + 50 + n, draw: df, over: 5, ...e });
  const feet = o.feet ?? [[-20, -8], [20, -8]], hands = o.hands ?? [[-62, -96], [62, -96]], hip = o.hip ?? [0, -92], L = o.look ?? [0, 0];
  feet.forEach((f, i) => { const k = i ? 1 : -1, h = [hip[0] + k * 17, hip[1] + 8], kn = o.knees ? o.knees[i] : [(h[0] + f[0]) / 2 + k * 2, (h[1] + f[1]) / 2]; part(G, T(tube(curve([h, kn, f]), 23, 20)), fo(C.peach, i), lo(i)); part(G, T(xf(ellipse(0, 0, 21, 11, 20), { x: f[0] + (o.toe ?? k * 5), y: f[1] + 2, r: (o.fr ?? [0, 0])[i] })), fo(C.white, 4 + i), lo(4 + i)); });
  const B = p => T(xf(p, { x: hip[0], y: hip[1] + 92, r: o.bend ?? 0, oy: -92 }));
  part(G, B([[-39, -120], [39, -120], [47, -64], [8, -60], [0, -82], [-8, -60], [-47, -64]]), fo(C.blue, 8, { ang: 1.4 }), lo(8));
  const arm = (i, front) => { const k = i ? 1 : -1, h = hands[i], a = [k * 36, -160], m = o.elbows?.[i] ?? [(a[0] + h[0]) / 2 + k * 8, (a[1] + h[1]) / 2 + 8]; part(G, B(tube(curve([a, m, h]), 21, 17)), fo(C.peach, 10 + i), lo(10 + i)); part(G, B(ellipse(h[0], h[1], 14, 13, 18)), fo(C.peach, 12 + i), lo(12 + i)); part(G, B(tube([a, [lerp(a[0], m[0], .55), lerp(a[1], m[1], .55)]], 29, 27)), fo(C.white, 14 + i), lo(14 + i)); void front; };
  if (!o.armsFront) [0, 1].forEach(i => arm(i));
  part(G, B(smooth([[-30, -178], [30, -178], [44, -160], [43, -112], [-43, -112], [-44, -160]], 4)), fo(C.white, 16, { p: .6 }), lo(16));
  for (let i = 0; i < 3; i++) fill(G.f, B([[-43, -160 + i * 18], [43, -160 + i * 18], [43, -152 + i * 18], [-43, -152 + i * 18]]), fo(C.red, 20 + i, { gap: 6, w: 9, ang: .1, over: 0 }));
  if (o.armsFront) [0, 1].forEach(i => arm(i));
  const Hd = p => B(xf(p, { x: (o.head ?? [0, 0])[0], y: -236 + (o.head ?? [0, 0])[1], r: o.tilt ?? 0 }));
  if (o.back) { part(G, Hd(smooth([[-66, 16], [-70, -30], [-46, -66], [0, -78], [46, -66], [70, -30], [66, 16], [34, 30], [0, 33], [-34, 30]], 5)), fo(C.hair, 30, { ang: 1.35, gap: 7 }), lo(30)); return; }
  [-1, 1].forEach((k, i) => part(G, Hd(ellipse(k * 61 - L[0] * 6, 6, 12, 14, 18)), fo(C.peach, 24 + i), lo(24 + i)));
  part(G, Hd(ellipse(0, 0, 62, 57, 40)), fo(C.peach, 26, { p: .7, gap: 10, w: 13 }), lo(26));
  part(G, Hd(smooth([[-67, 2], [-72, -34], [-46, -68], [0, -80], [46, -68], [72, -34], [67, 2], [57, -4], [55, -19], [20, -16], [-20, -16], [-55, -19], [-57, -4]], 4)), fo(C.hair, 30, { ang: 1.35, gap: 7, w: 11 }), lo(30));
  if (df < .5) return;
  const ex = L[0] * 13, ey = 5 + L[1] * 9, E = o.eyes ?? 'dot', M = o.mouth ?? 'smile', lf = (p, n, e = {}) => line(G.l, Hd(p), lo(n, { draw: 1, ...e }));
  for (const k of [-1, 1]) {
    const x = k * 21 + ex;
    if (E === 'dot') dab(G.f, ...Hd([[x, ey]])[0], 7.5 * s, { col: C.ink, p: 1, seed: sd + 60 + k, gap: 3.4 });
    else if (E === 'wide') { part(G, Hd(ellipse(x, ey - 2, 14, 16, 22)), fo(C.white, 62 + k), lo(62 + k, { w: 6 })); dab(G.f, ...Hd([[x + L[0] * 4, ey - 2 + L[1] * 5]])[0], 6 * s, { col: C.ink, p: 1, seed: sd + 60 + k, gap: 3.4 }); }
    else if (E === 'happy') lf([[x - 11, ey + 4], [x - 5, ey - 5], [x + 5, ey - 5], [x + 11, ey + 4]], 64 + k, { w: 7 });
    else lf([[x - k * -10, ey - 7], [x + k * -8 + k * 2, ey], [x - k * -10, ey + 7]], 64 + k, { w: 7 });
    dab(G.f, ...Hd([[k * 38 + ex * .6, 24]])[0], 10 * s, { col: C.pink, p: .75, seed: sd + 66 + k, gap: 5 });
  }
  const mx = ex * .9, my = 27 + L[1] * 5;
  if (M === 'smile') lf([[mx - 14, my - 2], [mx, my + 6], [mx + 14, my - 3]], 70, { w: 6.5 });
  if (M === 'o') part(G, Hd(ellipse(mx, my + 5, 10, 13, 18)), fo(C.red, 71), lo(71, { w: 6 }));
  if (M === 'grin') part(G, Hd(smooth([[mx - 20, my - 5], [mx + 20, my - 5], [mx + 12, my + 13], [mx, my + 18], [mx - 12, my + 13]], 4)), fo(C.red, 72, { gap: 6 }), lo(72, { w: 6 }));
  if (M === 'grit') lf([[mx - 16, my + 4], [mx - 8, my - 1], [mx, my + 5], [mx + 8, my - 1], [mx + 16, my + 4]], 73, { w: 6.5 });
}
// ---- the red-pink plastic piggy bank ----
function pig(G, o) {
  const d = o.d ?? 1, dl = seg(d, 0, .6), df = seg(d, .4, 1), S = o.s, T = p => xf(xf(p, { sx: o.kx ?? 1, sy: o.ky ?? 1 }), { x: o.x, y: o.y - (o.r ? 100 * (S - 1) : 0), s: S, r: o.r ?? 0, oy: o.r ? -100 : 0 }), sd = 400, big = Math.sqrt(S); if (d <= 0) return; G.knock = dl > .5;
  const lo = (n, e = {}) => ({ col: C.ink, w: 8.5, p: .95, seed: sd + n, draw: dl, ...e }), fo = (n, e = {}) => ({ col: C.pink, p: .86, gap: 10, w: 14, seed: sd + 50 + n, draw: df, over: 6, ...e });
  const walk = o.walk ?? 0;
  [[-52, 1], [74, -1], [-22, -1], [42, 1]].forEach(([x, k], i) => { const y = Math.max(0, Math.sin(walk + (k > 0 ? 0 : Math.PI))) * -12; part(G, T([[x - 15, -46], [x + 15, -46], [x + 14, y], [x - 14, y]]), fo(i, { col: i < 2 ? C.rose : C.pink }), lo(i)); });
  line(G.l, T([[-104, -112], ...spiral(-124, -118, 17, .4 + (o.tail ?? 0), 1.7)]), lo(6, { w: 7.5 }));
  part(G, T(smooth([[-110, -100], [-96, -150], [-52, -184], [4, -190], [60, -180], [102, -146], [114, -98], [100, -52], [54, -26], [-10, -20], [-66, -30], [-102, -60]], 6)), fo(10, { cross: S > 1.2, crossP: .45 }), lo(10, { w: 9.5 }));
  part(G, T(smooth([[34, -172], [30, -206], [64, -188], [62, -168]], 4)), fo(12, { col: C.rose }), lo(12)); part(G, T(smooth([[84, -160], [106, -190], [116, -156], [104, -142]], 4)), fo(13, { col: C.rose }), lo(13));
  fill(G.f, T(ellipse(-52, -148, 30, 9, 18, 0, 6.283, -.5)), { col: C.white, p: .9, gap: 6, w: 8, seed: sd + 71, draw: df, over: 0 });
  line(G.l, T([[-24, -188], [18, -190]]), lo(15, { w: 9 * Math.min(1.7, big), taper: .1 }));
  if (df < .5) return;
  const f = (p, n, e = {}) => line(G.l, T(p), lo(n, { draw: 1, ...e }));
  if (o.eyes === 'squeeze') { f([[36, -130], [52, -122], [37, -113]], 20); f([[112, -130], [98, -122], [111, -113]], 21); }
  else for (const x of [46, 100]) dab(G.f, ...T([[x, -123]])[0], 7.5 * S, { col: C.ink, p: 1, seed: sd + 22 + x, gap: 3.6 });
  part(G, T(ellipse(75, -98, 23, 17, 24)), fo(24, { col: C.rose }), lo(24)); for (const x of [67, 83]) dab(G.f, ...T([[x, -98]])[0], 4.2 * S, { col: C.ink, p: 1, seed: sd + 25 + x, gap: 3 });
  f([[58, -72], [75, -64], [92, -73]], 28, { w: 7 }); dab(G.f, ...T([[30, -98]])[0], 11 * S, { col: C.rose, p: .7, seed: sd + 30, gap: 6 }); 
}
const coin = (L, x, y, r, a = 0) => { const k = Math.max(.2, Math.abs(Math.cos(a))); fill(L, ellipse(x, y, r * k, r, 26), { col: C.gold, p: .98, gap: 5, w: 8, seed: 7, cross: true }); line(L, ellipse(x, y, r * k, r, 30), { col: C.ink, w: 6.5, seed: 8, closed: true }); if (k > .5) line(L, ellipse(x, y, r * .62 * k, r * .62, 24), { col: C.brown, w: 4, seed: 9, closed: true }); };
const burst = (L, x, y, r0, r1, n, col, seed, a0 = 0, a1 = 6.283) => { for (let i = 0; i < n; i++) { const a = a0 + (i + .5) / n * (a1 - a0) + (hash(seed + i) - .5) * .2, k = .8 + .4 * hash(seed + i * 3); line(L, [[x + Math.cos(a) * r0, y + Math.sin(a) * r0], [x + Math.cos(a) * r1 * k, y + Math.sin(a) * r1 * k]], { col, w: 9, seed: seed + i, p: .95 }); } };
const cloud = (L, x, y, s, seed) => line(L, smooth([[-90, 20], [-104, -8], [-70, -34], [-34, -30], [-10, -62], [38, -54], [52, -24], [92, -22], [104, 8], [80, 26], [0, 28]].map(([a, b]) => [x + a * s, y + b * s]), 6), { col: C.sky, w: 8, p: .85, seed, closed: true, boil: .5 });
const sun = (F, L, x, y, r, seed = 900, d = 1) => { fill(F, ellipse(x, y, r, r, 40), { col: C.gold, p: .95, gap: 9, w: 13, seed, cross: true, over: 4, draw: d }); line(L, handCircle(x, y, r, 3), { col: C.red, w: 8, seed: seed + 1, draw: d }); for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283 + .1; line(L, [[x + Math.cos(a) * r * 1.18, y + Math.sin(a) * r * 1.18], [x + Math.cos(a) * r * (1.5 + .16 * (i % 2)), y + Math.sin(a) * r * (1.5 + .16 * (i % 2))]], { col: C.red, w: 8, seed: seed + 5 + i, draw: d }); } };
const flower = (x, y, col, seed) => { line(BL, [[x, y], [x + 3, y - 40]], { col: C.leaf, w: 6, seed, boil: .5 }); for (let k = 0; k < 5; k++) { const a = k / 5 * 6.283; dab(BF, x + 3 + Math.cos(a) * 13, y - 46 + Math.sin(a) * 13, 10, { col, p: .9, seed: seed + k, boil: 0 }); } dab(BF, x + 3, y - 46, 8, { col: C.gold, p: 1, seed: seed + 9, boil: 0 }); };
function ground(x0, x1, d, gy = GY) {
  const top = []; for (let x = x0; x <= x1; x += 70) top.push([x, gy + 7 * Math.sin(x * .011) + 7 * hash(x)]);
  fill(BF, [...top, [x1, gy + 260], [x0, gy + 260]], { col: C.green, p: .72, gap: 13, w: 15, ang: 1.2, seed: 11, draw: seg(d, .25, 1), boil: 0, over: 10 }); line(BL, top, { col: C.leaf, w: 8, seed: 12, draw: seg(d, 0, .5), boil: .6 });
}

// ---- shot A: three coins ----
const SZ = [.85, 1.45, 2.2, 3.25];
function shotA(t, t2) {
  let i = -1; K.coins.forEach((c, j) => { if (t2 >= c - 1e-6) i = j; });
  const n = i >= 0 ? Math.round((t2 - K.coins[i]) * 12) : 99, a = SZ[Math.max(0, i)], b = SZ[i + 1], pop = [[lerp(a, b, .15), 1.16, .82], [b, .93, 1.13], [b, 1.05, .95], [b, .99, 1.01]][n] ?? [b, 1, 1], s = i < 0 ? SZ[0] : pop[0];
  const run = seg(t, 29.55, K.s2b), go = ei(run) * 900 + run * 380, go2 = (() => { const r = seg(t2, 29.55, K.s2b); return ei(r) * 900 + r * 380; })(), pushing = t2 >= 29.55;
  const px = 960 + (s - .85) * 105 + go2, zs = [1.10, 1.04, .95, .82], e = i < 0 ? 0 : eo(seg(t, K.coins[i], K.coins[i] + .5)), z = i < 0 ? 1.13 - .03 * seg(t, T0, K.coins[0]) : lerp(zs[i], zs[i + 1], e), xs = [820, 850, 900, 985], cx = (i < 0 ? 820 : lerp(xs[i], xs[i + 1], e)) + go * .97;
  cam(cx, GY - (802 - 465) / z, z);
  ground(-400, 3400, seg(t2, T0 - .1, T0 + 1.2)); const dd = seg(t2, T0 + .5, T0 + 1.5);
  if (dd > 0) { sun(BF, BL, 1520, 210, 78, 900, dd); cloud(BL, 1130, 190, 1, 60); cloud(BL, 230, 150, 1.25, 61); [[330, C.red], [410, C.gold], [1420, C.rose], [1560, C.white], [2000, C.red]].forEach(([x, c], k) => flower(x, GY + 26 + (k % 2) * 16, c, 70 + k * 12)); }
  // poplars along the new road, passed at a run
  for (let k = 0; k < 6; k++) { const x = 1900 + k * 260, h = 430 + 60 * hash(k); if (Math.abs(x - CAM.x) > 1300 || !pushing) continue; fill(BF, ellipse(x, GY - h * .58, 52, h * .46, 26), { col: C.leaf, p: .7, gap: 11, w: 13, ang: 1.3, seed: 120 + k, boil: 0 }); line(BL, [[x, GY], [x, GY - h * .2]], { col: C.brown, w: 13, seed: 130 + k, boil: .4 }); line(BL, ellipse(x, GY - h * .58, 52, h * .46, 26), { col: C.ink, w: 7, seed: 140 + k, boil: .5, closed: true }); }
  const wig = pushing ? Math.sin(t2 * 26) * .035 : 0, P = { x: px, y: GY + 6 + (pushing ? -Math.abs(Math.sin(t2 * 26)) * 10 : 0), s, kx: pop[1], ky: pop[2], d: seg(t2, K.pig - .5, K.pig + .35), r: wig, walk: pushing ? t2 * 26 : 0, tail: Math.floor(t2 * 6) * .5, eyes: n < 2 ? 'squeeze' : 'dot' };
  // the boy
  const next = K.coins.find(c => c > t2 + 1e-6), k = next ? next - t2 : 9, j = next ? K.coins.indexOf(next) : 3; let o = { x: 610, y: GY + 4, s: 1.5, d: seg(t2, T0 + .15, T0 + 1.55), look: [.9, .5] };
  if (t2 > K.pig - .3) o = { ...o, look: [1, .7], mouth: t2 < K.pig + .5 ? 'smile' : 'grin' };
  if (i >= 0) o = { ...o, look: [1, [.4, 0, -.5][i]], mouth: 'grin', eyes: n < 4 ? 'wide' : 'dot' };
  if (next && k <= .75 && t2 > 26.7) { const up = k > .36; o = { ...o, hands: [[-60, -110], up ? [64, -214] : [98, -176]], elbows: [undefined, up ? [66, -170] : [70, -186]], look: [1, [.3, -.2, -.8][j]], mouth: up ? 'smile' : 'grin', eyes: 'dot' }; if (j === 1 && k < .55) { o.y -= 14; o.r = .05; } if (j === 2 && k < .55) { o.y -= [0, 60, 96, 84, 40][clamp(Math.round((.5 - k) * 12), 0, 4)]; o.feet = [[-34, -24], [30, -30]]; } if (up) o.coin = 1; }
  if (i === 2 && !pushing) o = { ...o, x: 545, hip: [0, -30], bend: -.2, feet: [[52, -12], [66, -6]], knees: [[34, -46], [40, -34]], toe: 8, hands: [[-58, -112], [44, -118]], look: [1, -1], eyes: 'wide', mouth: 'o' };
  if (pushing) { const c = t2 * 26; o = { ...o, x: px - 108 * s - 88 + 22, r: .30, bend: .1, feet: [[-46 + Math.sin(c) * 34, -10 - Math.max(0, Math.cos(c)) * 22], [-46 - Math.sin(c) * 34, -10 - Math.max(0, -Math.cos(c)) * 22]], hands: [[84, -170], [86, -128]], elbows: [[60, -178], [62, -120]], armsFront: true, look: [1, .1], eyes: 'squeeze', mouth: 'grit' }; }
  pig(A, P); boy(A, o);
  if (o.coin) { const h = xf([[64, -230]], { x: o.x, y: o.y, s: 1.5, r: o.r ?? 0 })[0]; coin(FX, h[0] + 6, h[1] - 16, 25); }
  K.coins.forEach((c, m) => { const u = seg(t2, c - .34, c); if (u > 0 && t2 < c - 1e-6) { const x0 = 610 + 98 * 1.5, y0 = GY - 190 * 1.5 - [0, 14, 90][m], x1 = 960 + (SZ[m] - .85) * 105, y1 = GY - 190 * SZ[m]; coin(FX, lerp(x0, x1, u), lerp(y0, y1, u) - Math.sin(u * Math.PI) * 120, 25, t2 * 21); } if (t2 >= c - 1e-6 && t2 < c + .24) burst(FX, 960 + (SZ[m + 1] - .85) * 105, GY - 200 * SZ[m + 1], 26, 74 + 30 * m, 7, C.gold, 300 + m * 20 + Math.round((t2 - c) * 12), -2.7, -.45); });
  if (pushing) for (let m = 0; m < 5; m++) line(FX, [[o.x - 170 - 60 * hash(m + t2), GY - 60 - m * 62], [o.x - 330 - 120 * hash(m * 3 + t2), GY - 56 - m * 62]], { col: C.sky, w: 8, seed: 500 + m });
}
// ---- shot B: too small a door ----
const HX = 0;
function bank(b, lit, open) {
  const D = p => p.map(([x, y]) => { const v = clamp(-y / 560); return [HX + x * (1 + b * Math.sin(Math.PI * Math.min(1, v * 1.15)) * .16), y * (1 + b * .055)]; });
  const f = (p, col, n, e = {}) => fill(BF, D(p), { col, p: .84, gap: 11, w: 14, seed: 600 + n, boil: 0, ...e }), l = (p, n, e = {}) => line(BL, D(p), { col: C.ink, w: 9, seed: 700 + n, boil: .7, ...e }), sub = (p, k = 14) => { const o = []; p.forEach((a, i) => { if (!i) return o.push(a); const q = p[i - 1]; for (let j = 1; j <= k; j++) o.push([lerp(q[0], a[0], j / k), lerp(q[1], a[1], j / k)]); }); return o; };
  const wall = sub([[-430, 0], [-430, -470], [430, -470], [430, 0]]); f(wall, C.ochre, 1, { cross: true, crossP: .5, ang: -.5 });
  const roof = sub([[-480, -470], [0, -652], [480, -470], [-480, -470]]); f(roof, C.red, 2, { ang: .5, cross: true, crossP: .4 });
  const sign = sub([[-236, -452], [236, -452], [236, -340], [-236, -340], [-236, -452]]); f(sign, C.white, 3, { p: .95, cross: true });
  l(wall, 1); l(roof, 2); l(sign, 3, { w: 7 });
  for (const k of [-1, 1]) for (const y of [-300, -120]) { const x = k * 300, w = sub([[x - 62, y - 62], [x + 62, y - 62], [x + 62, y + 62], [x - 62, y + 62], [x - 62, y - 62]], 6); f(w, lit ? C.gold : C.sky, 10 + k + y / 50, { p: lit ? .98 : .7, cross: lit }); l(w, 14 + k + y / 60, { w: 7 }); l([[x, y - 62], [x, y + 62]], 20 + k + y / 60, { w: 5 }); l([[x - 62, y], [x + 62, y]], 26 + k + y / 60, { w: 5 }); }
  const door = sub([[-128, 0], [-128, -210], [-84, -268], [0, -290], [84, -268], [128, -210], [128, 0]], 5); f(door, lit ? C.gold : C.brown, 30, { p: .95, cross: true, ang: 1.4 }); l(door, 30, { w: 10 });
  if (open) for (const k of [-1, 1]) { const q = sub([[k * 128, 0], [k * 128, -216], [k * 196, -196], [k * 196, 26], [k * 128, 0]], 5); f(q, C.leaf, 34 + k, { p: .9, ang: 1.5 }); l(q, 34 + k); }
  l([[-150, 6], [-560, 8]], 40); l([[150, 6], [560, 8]], 41);
  return D;
}
const BX = -640;   // where he ends up, with the sun behind him
const box = (x0, y0, x1, y1, n = 6) => { const c = [[x0, y0], [x1, y0], [x1, y1], [x0, y1], [x0, y0]], o = [c[0]]; for (let i = 1; i < 5; i++) for (let j = 1; j <= n; j++) o.push([lerp(c[i - 1][0], c[i][0], j / n), lerp(c[i - 1][1], c[i][1], j / n)]); return o; };
const passbook = (G, x, y, s, r, sd = 800) => {
  const T = p => xf(p, { x, y, s, r }); part(G, T(box(-68, -46, 68, 46)), { col: C.gold, p: .96, gap: 7, w: 11, seed: sd, cross: true, over: 3 }, { col: C.ink, w: 8.5, seed: sd + 1 });
  part(G, T(box(-46, -30, 46, 8)), { col: C.white, p: .98, gap: 6, w: 10, seed: sd + 2, cross: true, over: 1 }, { col: C.ink, w: 6, seed: sd + 3 }); line(G.l, T([[-60, 25], [60, 25]]), { col: C.brown, w: 7, seed: sd + 4 });
  if (!r) text(G.l, '통장', (x - CAM.x) * CAM.s + 960, (y - 1 - CAM.y) * CAM.s + 540, { font: 'Gaegu', weight: 700, size: 34 * CAM.s, col: C.ink, seed: 9, stroke: 1.2 * CAM.s, track: 8 * CAM.s });
};
function shotB(t, t2) {
  const pushT = [K.s2b + .02, K.push2, K.pop - .30], n1 = Math.round((t2 - K.push2) * 12), n0 = Math.round((t2 - K.s2b) * 12), np = Math.round((t2 - K.pop) * 12), inn = np >= 0;
  const b = inn ? [1.5, -.5, .8, -.25, .3, .1][np] ?? 0 : n1 >= 0 ? [.75, .5, .62, .55, .85, .7, .95, .8, 1.05][Math.min(n1, 8)] : [.5, .2, .34, .28][Math.min(n0, 3)] ?? .28; void pushT;
  // camera: locked for the gag, then in on what he was given
  const u = eio(seg(t, K.book - .10, SEC.S2.t1 - .04)), z = Math.exp(lerp(Math.log(1.02), Math.log(3.15), u)), hx = BX, hy = -470; cam(lerp(-70, hx, Math.min(1, u * 1.15)), lerp(-338, hy, Math.min(1, u * 1.15)), z);
  const shake = n0 < 3 && !inn ? [10, -7, 3][n0] ?? 0 : np >= 0 && np < 4 ? [-14, 9, -5, 2][np] : 0; CAM.y += shake / z;
  ground(-1500, 1400, 1, 4); sun(BF, BL, BX, -500, 92, 900); cloud(BL, -950, -640, 1.05, 60); cloud(BL, 640, -640, 1.1, 61); [[-900, C.red], [-800, C.gold], [650, C.rose], [760, C.red]].forEach(([x, c], k) => flower(x, 44 + (k % 2) * 16, c, 70 + k * 12));
  const lit = np >= 1, D = bank(b, lit, !inn || np < 1);
  { const [[sx0, sy0]] = D([[0, -366]]); text(FX, '국민은행', (sx0 - CAM.x) * CAM.s + 960, (sy0 - CAM.y) * CAM.s + 540, { font: 'Gaegu', weight: 700, size: 116 * z, col: C.ink, seed: 5, stroke: 3 * z, track: 6 * z }); }
  if (!inn) {
    const q = 1 + b * .10, cy = -152; for (const k of [-1, 1]) part(A, xf(smooth([[-24, -26], [24, -26], [26, 22], [0, 30], [-26, 22]], 4), { x: HX + k * 74, y: 6 + (n0 % 4 < 2 ? k * 6 : -k * 6) }), { col: C.rose, p: .9, gap: 9, w: 12, seed: 420 + k }, { col: C.ink, w: 8.5, seed: 422 + k });
    part(A, xf(smooth([[-168, 10], [-150, -84], [-84, -140], [0, -156], [84, -140], [150, -84], [168, 10], [142, 92], [74, 138], [0, 146], [-74, 138], [-142, 92]], 6), { x: HX, y: cy, sx: q, sy: 2 - q }), { col: C.pink, p: .88, gap: 11, w: 15, seed: 430, cross: true, crossP: .5 }, { col: C.ink, w: 10, seed: 431 });
    for (const k of [-1, 1]) dab(A.f, HX + k * 92, cy + 34, 26, { col: C.rose, p: .7, seed: 440 + k, gap: 8 }); fill(A.f, ellipse(HX - 74, cy - 82, 34, 11, 18, 0, 6.283, -.5), { col: C.white, p: .9, gap: 6, w: 9, seed: 445, over: 0 });
    line(A.l, spiral(HX, cy - 6, 40, t2 * 19, 2.0), { col: C.ink, w: 10.5, seed: 446, p: 1 });
    const heave = n1 >= 0 ? (n1 % 4 < 2 ? 1 : .55) : n0 % 4 < 2 ? .7 : .35, slip = Math.sin(t2 * 30) * 18;
    boy(A, { x: HX - 268 - 18 * (1 - heave), y: 10, s: 1.12, r: .26 + .14 * heave, bend: .08, feet: [[-62 + slip, -8], [-22 - slip, -8]], hands: [[88, -168], [90, -126]], elbows: [[58, -182], [60, -112]], armsFront: true, look: [1, 0], eyes: 'squeeze', mouth: 'grit' });
    for (let m = 0; m < 3; m++) { const a = -2.6 + m * .5, x = HX - 262, y = -250; line(FX, [[x + Math.cos(a) * 76, y + Math.sin(a) * 76], [x + Math.cos(a) * (104 + 12 * (n0 % 2)), y + Math.sin(a) * (104 + 12 * (n0 % 2))]], { col: C.sky, w: 9, seed: 520 + m }); }
  } else {
    if (np < 5) burst(FX, HX, -150, 190 + np * 40, 300 + np * 70, 13, C.gold, 560 + np, -Math.PI, 0);
    const fly = seg(t2, K.pop + .20, K.book - .01), caught = t2 >= K.book - 1e-6;
    // he was thrown flat, he is up again with both arms in the air: two drawings, nothing between them
    if (np < 3) boy(A, { x: HX - 300, y: 8, s: 1.12, hip: [0, -30], bend: -.3, feet: [[56, -34], [74, -14]], knees: [[36, -52], [44, -34]], toe: 8, hands: [[-60, -128], [56, -170]], look: [.8, -.4], eyes: 'wide', mouth: 'o' });
    else boy(A, { x: BX, y: 8 - (caught ? 0 : 10), s: 1.12, hands: [[-60, -346], [60, -346]], elbows: [[-74, -238], [74, -238]], look: [0, -1], eyes: caught ? 'happy' : 'wide', mouth: caught ? 'grin' : 'o', feet: caught ? [[-22, -8], [22, -8]] : [[-34, -20], [30, -16]] });
    const bx = caught ? BX : lerp(HX, BX, fly), by = caught ? -404 : lerp(-150, -404, fly) - Math.sin(fly * Math.PI) * 210; if (np >= 1) passbook(A, bx, by, 1, caught ? 0 : t2 * 13);
    if (caught) for (const k of [-1, 1]) { const h = [BX + k * 66, -386]; part(A, xf(smooth([[-15, -16], [13, -15], [17, 8], [2, 20], [-15, 14]], 4), { x: h[0], y: h[1], sx: k }), { col: C.peach, p: .85, gap: 7, w: 11, seed: 460 + k }, { col: C.ink, w: 8, seed: 462 + k }); part(A, tube([[h[0] - k * 4, h[1] - 2], [h[0] - k * 24, h[1] - 8]], 13, 12), { col: C.peach, p: .85, gap: 7, w: 11, seed: 464 + k }, { col: C.ink, w: 7.5, seed: 466 + k }); }
  }
}
export function draw(g, t) {
  const t2 = Math.floor(t * 12 + 1e-6) / 12; BOIL.step = Math.round(t2 * 12); BOIL.amp = 1;
  for (const L of [BF, BL, FX]) clear(L); clearGroup(A);
  const B = t >= K.s2b - 1e-6; B ? shotB(t, t2) : shotA(t, t2);
  comp.paperCam(CAM.x, CAM.y, Math.max(.6, CAM.s)); comp.begin(); comp.crayon(BF.c); comp.crayon(BL.c); comp.group(A); comp.crayon(FX.c); comp.finish({ vig: .12, emb: .55 });
  g.drawImage(cv, 0, 0);
}
