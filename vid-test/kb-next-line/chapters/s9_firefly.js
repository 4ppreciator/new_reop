// S9 · 2026. The last full stop gets up and becomes a light; three lights are an ellipsis; the ellipsis is three phones in a crowd
// with no end; the crowd's lights fly together into the newborn of 1963, now sixty-three, holding a newborn.
import { mulberry, clamp, seg, ss, eio, eo, ei, lerp, hash } from '/core/lib.js';
import { makePoints } from '../engines/firefly/points.js';
import { makePeople, CW, CH } from '../engines/firefly/people.js';
import { figure, path, paintCloth, FW, FH, GLOW } from '../figures.js';
import { loadFonts, dots } from '../dot.js';
import { lastDot, subAt } from '../strip.js';
import { K, SUBS, at } from '../timeline.js';
const W = 1920, H = 1080, F = 1500, Z0 = 9.8, ZW = 44, T0 = K.ember;
const GOLD = [1.0, .60, .17], PALE = [.60, .78, .50], TEAL = [.20, .50, .42], WARM = [1.0, .80, .50], CREAM = [1.0, .92, .74];
let GP, PP, N = 0, A, B, per = [], bins = [], nT = 0;
// particle tables
let pi_, lx, ly, kd, br, ph, dl, tx, ty, tb, tr, tg_, tbB, ts;
const EMBER0 = lastDot();
// ---- camera ----
export function cam(t) {
  const u = seg(t, K.pull, K.wide26 + .1), s = 1 - Math.pow(1 - ss(u * .92 + .0) * .999, 1.75), Z = Z0 * Math.pow(ZW / Z0, s) + Math.max(0, t - K.wide26) * .75, h = lerp(1.2, 3.75, ss(seg(t, K.pull, K.wide26 + .3))) + Math.max(0, t - K.wide26) * .05;
  return { Z, h, hy: lerp(505, 432, ss(seg(t, K.pull, K.wide26))) };
}
const FIG = { s: 2, x: -34, y: -58 };                       // figure space → screen
const G0 = [GLOW[0] * FIG.s + FIG.x, GLOW[1] * FIG.s + FIG.y];
let ready = null; export const init = () => ready ??= setup();
async function setup() {
  await loadFonts(['BlackHan', 'NeoDGM', 'NotoKR']); GP = makePoints(W, H); PP = makePeople(); GP.atlas(PP.canvas);
  const R = mulberry(2026);
  // ---- who is there ----
  const put = (X, z, type, o = {}) => per.push({ X, z, type, sc: o.sc ?? .94 + .1 * R(), on: o.on ?? K.pull + .05 + .55 * R() * R() + .10 * R(), ph: R() * 6.28, w: ZW + z, trio: o.trio ?? -1, flip: o.flip ?? (R() < .5 ? -1 : 1) });
  const E3 = [8, 0, 3]; [-1, 0, 1].forEach((k, i) => { const T = PP.types[E3[i]]; put(k * .72 - T.phone[0], 0, E3[i], { sc: 1.2 / T.phone[1], trio: i, on: K.dots[i], flip: 1 }); });
  let z = -35.2, row = 0; const pick = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 0, 1, 7, 8]; while (z < 190) { const w = ZW + z, hw = w * .66 + 1.4, dx = 1.62 + .013 * w; for (let X = -hw + (row % 2) * dx * .5; X < hw; X += dx * (.80 + .40 * R())) { const zz = z + (R() - .5) * .9; if (Math.abs(X) < 1.5 && zz > -9 && zz < 2.2) continue; put(X, zz, pick[Math.floor(R() * 16)]); } z += 2.1 + .055 * Math.max(0, w - 9); row++; }
  for (let i = 0; i < 2600; i++) { const w = 90 + 420 * Math.pow(R(), 1.6); put((R() * 2 - 1) * w * .68, w - ZW, pick[Math.floor(R() * 16)], { on: K.pull + .4 + .9 * R() }); per[per.length - 1].far = true; }
  per.sort((a, b) => b.z - a.z);
  // ---- the figure, as targets by class: 0 cloth · 1 skin, hair, shirt · 2 child ----
  const SC = 2, c = document.createElement('canvas'); c.width = FW * SC; c.height = FH * SC; const g = c.getContext('2d', { willReadFrequently: true }); g.scale(SC, SC); g.fillStyle = '#000'; g.fillRect(0, 0, FW, FH); g.lineCap = g.lineJoin = 'round';
  const child = /^(wrap|hood|baby|shade|bEye|bNose|bMouth)/; for (const o of figure('gramps').ops) { path(g, o.p); const col = child.test(o.n) ? '#0000ff' : /hair/.test(o.n) ? '#ff0000' : '#00ff00'; if (o.k === 'fill') { g.closePath(); g.fillStyle = o.v === 'cloth' || !o.v ? '#000' : col; g.fill(); } else { if (o.closed) g.closePath(); g.lineWidth = o.w * (/^(crow|fold|temple|cheek|glass|jaw|earK|faceK|nail|fK|palmK|shade)/.test(o.n) ? .66 : /^(b[ENMH]|babyH)/.test(o.n) ? 1.12 : .9); g.strokeStyle = o.v ? col : '#000'; g.stroke(); } }
  const D = g.getImageData(0, 0, c.width, c.height).data, c2 = document.createElement('canvas'); c2.width = FW; c2.height = FH; const g2 = c2.getContext('2d', { willReadFrequently: true }); paintCloth(g2, 'gramps'); const Dc = g2.getImageData(0, 0, FW, FH).data;
  const tgt = [[], [], []]; const grid = (s, fn) => { for (let y = s / 2; y < H; y += s) for (let x = s / 2 + (Math.round(y / s) % 2) * s * .5; x < W; x += s) { const X = x + (R() - .5) * s * .62, Y = y + (R() - .5) * s * .62, u = (X - FIG.x) / FIG.s, v = (Y - FIG.y) / FIG.s; if (u >= 0 && v >= 0 && u < FW && v < FH) fn(X, Y, u, v); } };
  grid(3.95, (X, Y, u, v) => { const k = ((v * SC | 0) * c.width + (u * SC | 0)) * 4, d = Math.hypot(u - GLOW[0], (v - GLOW[1]) * 1.15); if (D[k + 2] > 140) tgt[2].push([X, Y, .30 + .62 * Math.exp(-d * d / 9000) + .20 * R(), d]); else if (D[k + 1] > 140) tgt[1].push([X, Y, (.24 + 1.0 / (1 + Math.pow(d / 150, 2))) * (.75 + .5 * R()), 0, d]); else if (D[k] > 140) tgt[1].push([X, Y, (.20 + .50 / (1 + Math.pow(d / 190, 2))) * (.45 + 1.1 * R()), 1, d]); });
  grid(6.6, (X, Y, u, v) => { const k = ((v * SC | 0) * c.width + (u * SC | 0)) * 4; if (D[k] + D[k + 1] + D[k + 2] > 60) return; const q = Dc[((v | 0) * FW + (u | 0)) * 4] / 255; if (q > .02 && R() < Math.pow(q, .8) * 1.25) tgt[0].push([X, Y, (.10 + .85 * q * q) * (.6 + .8 * R()), 0]); });
  tgt.forEach(L => { for (let k = L.length - 1; k > 0; k--) { const j = Math.floor(R() * (k + 1)); [L[k], L[j]] = [L[j], L[k]]; } });
  // ---- the number, in the sky ----
  const ct = document.createElement('canvas'); ct.width = W; ct.height = 420; const gt = ct.getContext('2d', { willReadFrequently: true }); gt.font = '214px BlackHan'; gt.textAlign = 'center'; gt.textBaseline = 'alphabetic'; gt.fillStyle = '#fff'; gt.letterSpacing = '4px'; gt.fillText('1,478만 명', 962, 268); const Dt = gt.getImageData(0, 0, W, 420).data, txt = []; for (let y = 0; y < 420; y += 4.9) for (let x = (Math.round(y / 4.9) % 2) * 2.45; x < W; x += 4.9) { const X = x + (R() - .5) * 1.7, Y = y + (R() - .5) * 1.7; if (Dt[((Y | 0) * W + (X | 0)) * 4 + 3] > 140) txt.push([X, Y]); }
  // ---- count and allocate ----
  const rec = []; per.forEach((p, i) => { const T = PP.types[p.type], h = 1.7 * F / p.w, n1 = Math.round(clamp(h * .50, 2, 150)), n2 = Math.round(clamp(h * .30, 1, 85)); p.i0 = rec.length; if (!p.far) for (const e of T.edge.slice(0, p.trio >= 0 ? 90 : n1)) rec.push([i, e[0], e[1], 0, .5 + .7 * R()]); if (!p.far) for (const e of T.fill.slice(0, p.trio >= 0 ? 50 : n2)) rec.push([i, e[0], e[1], 1, .25 + 1.1 * e[2]]); rec.push([i, T.phone[0], T.phone[1], 2, 1]); p.i1 = rec.length; });
  nT = rec.length; const near = per.map((p, i) => i).filter(i => per[i].w > 9 && per[i].w < 120); txt.forEach(q => { const i = near[Math.floor(R() * near.length)], T = PP.types[per[i].type]; rec.push([i, T.phone[0], T.phone[1], 3, 1, q]); });
  N = rec.length; const f = () => new Float32Array(N); pi_ = new Int32Array(N); [lx, ly, br, ph, dl, tx, ty, tb, tr, tg_, tbB, ts] = Array.from({ length: 12 }, f); kd = new Uint8Array(N); A = Array.from({ length: 7 }, f); B = Array.from({ length: 7 }, f);
  const nxt = [0, 0, 0], take = k => nxt[k] < tgt[k].length ? tgt[k][nxt[k]++] : null, order = rec.map((_, i) => i); for (let k = N - 1; k > 0; k--) { const j = Math.floor(R() * (k + 1)); [order[k], order[j]] = [order[j], order[k]]; }
  rec.forEach((q, i) => { pi_[i] = q[0]; lx[i] = q[1] * per[q[0]].flip; ly[i] = q[2]; kd[i] = q[3]; br[i] = q[4]; ph[i] = R() * 6.283; });
  // own colour first: phones and the number → the child; lit faces → face, hands, hair; outlines → cloth. What is left over goes out
  const want = [[0, 1], [1, 2], [2, 1], [2, 1]], pass = (i, k) => { const q = take(k); if (!q) return false; const skin = k === 1 && !q[3], col = k === 2 ? [lerp(GOLD[0], CREAM[0], .35), lerp(GOLD[1], CREAM[1], .42 * Math.exp(-q[3] / 90) + .10), lerp(GOLD[2], CREAM[2], .30 * Math.exp(-q[3] / 90))] : k === 1 ? (skin ? [1, lerp(.74, .60, Math.exp(-q[4] / 190)), lerp(.46, .20, Math.exp(-q[4] / 190))] : [.80, .88, 1.0]) : TEAL; tx[i] = q[0]; ty[i] = q[1]; tb[i] = q[2]; tr[i] = col[0]; tg_[i] = col[1]; tbB[i] = col[2]; ts[i] = k === 0 ? 1.15 : k === 2 ? 1.5 : 1.35; return true; };
  for (const i of order) { dl[i] = R(); if (!pass(i, want[kd[i]][0])) if (!pass(i, want[kd[i]][1])) tb[i] = 0; }
  for (const i of order) if (tb[i] === 0) { const k = nxt[1] < tgt[1].length ? 1 : nxt[2] < tgt[2].length ? 2 : 0; if (!pass(i, k)) { const far = R() < .013; tx[i] = R() * W; ty[i] = R() * H * .92; tb[i] = far ? .06 + .26 * R() * R() : 0; tr[i] = GOLD[0]; tg_[i] = GOLD[1] * 1.1; tbB[i] = GOLD[2]; ts[i] = 1.1 + 5 * R() * R(); } }
  // depth bins, far → near, so that a person hides whoever stands behind
  let cur = null; per.forEach((p, i) => { const hide = p.w < 95, k = hide ? Math.floor((95 - p.w) / (2.1 + .055 * Math.max(0, p.w - 9))) : -1; if (!cur || cur.k !== k) { cur = { k, a: i, b: i + 1, hide }; bins.push(cur); } else cur.b = i + 1; });
  window.__ff = { N, nT, people: per.length, tgt: tgt.map(q => q.length), left: tgt.map((q, k) => q.length - nxt[k]) }; console.log('fireflies', N, 'people', per.length, 'targets', tgt.map(q => q.length).join('/'), 'bins', bins.length);
}
// everything's place at time t, into O = [x, y, sigma, energy, r, g, b]
const PS = { x: null };
function place(t, O) {
  const C = cam(t), [ox, oy, os, oe, or, og, ob] = O; PS.x ??= [0, 1, 2, 3].map(() => new Float32Array(per.length)); const [sx, sy, ps, pv] = PS.x;
  for (let i = 0; i < per.length; i++) { const p = per[i], Z = C.Z + p.z; if (Z < 3) { pv[i] = 0; continue; } const s = F / Z; sx[i] = 960 + p.X * s; sy[i] = C.hy + C.h * s; ps[i] = s * p.sc; pv[i] = seg(Z, 3.4, 7.5); }
  const body = ss(seg(t, K.pull + .10, K.pull + 1.15)), gA = seg(t, 101.45, 103.25), push = 1 + .011 * Math.max(0, t - K.hold26), zf = clamp(C.Z, 6, 19), swell = 1 + .30 * Math.exp(-Math.pow((t - at('S9', 14) - .35) / .5, 2)) + .42 * Math.exp(-Math.pow((t - at('S9', 16) - .35) / .55, 2));
  const e0 = ss(seg(t, T0 + .10, 94.86));       // the ember's climb
  for (let i = 0; i < N; i++) {
    const p = per[pi_[i]], k = pi_[i], kind = kd[i], s = ps[k], Z = F / (s / p.sc), v = pv[k]; let x = sx[k] + lx[i] * s, y = sy[k] - ly[i] * s, blur = 62 * (Z < zf ? 1 / Z - 1 / zf : .22 * (1 / zf - 1 / Z)), sg, e, r, g, b;
    const d = Math.hypot(sx[k] - 850, (sy[k] - 560) * 1.6), rip = t - K.flash - d / 2300, gold = ss(seg(rip, -.04, .10)), fl = rip > -.3 && rip < .5 ? 2.4 * Math.exp(-Math.pow(rip / .085, 2)) : 0, haze = lerp(1, .10, Math.pow(seg(Z, 34, 420), .55)), onP = ss(seg(t, p.on, p.on + .22));
    const tw = 1 + .20 * Math.sin(t * (1.6 + 1.3 * Math.sin(ph[i])) + ph[i] * 7), isE = p.trio === 0, gg = isE ? 1 : gold;
    if (kind === 0) { sg = 1.02 + .002 * s; e = .36 * br[i] * body * haze * tw * (1 + fl * .5) * Math.min(1, .45 + s / 90); r = TEAL[0]; g = TEAL[1]; b = TEAL[2]; if (br[i] > 1.12) e *= 1.7; }
    else if (kind === 1) { sg = 1.05 + .0026 * s; e = .62 * br[i] * body * haze * tw * onP * (1 + fl + .5 * gold); r = lerp(PALE[0], GOLD[0], gg); g = lerp(PALE[1], GOLD[1], gg); b = lerp(PALE[2], GOLD[2], gg); }
    else { sg = Math.max(1.12, .036 * s); const pop = p.trio >= 0 ? 1 + 1.6 * Math.exp(-Math.max(0, t - p.on) * 7) * (t >= p.on ? 1 : 0) : 1; e = 1.45 * onP * tw * haze * pop * (1 + fl * 1.3 + .55 * gold) * (kind === 3 ? 0 : 1); r = lerp(PALE[0], GOLD[0], gg); g = lerp(PALE[1], GOLD[1], gg); b = lerp(PALE[2], GOLD[2], gg); }
    e *= v; if (blur > .3) { const s2 = Math.hypot(sg, blur * .62); e *= Math.pow(sg / s2, 1.45); sg = s2; }
    if (kind === 3) {   // sparks that leave the hands and spell the number
      const [qx, qy] = TX(i), u = seg(t, 96.62 + .42 * dl[i], 97.30 + .42 * dl[i]), q = eo(u), a = seg(t, 96.6 + .42 * dl[i], 96.75 + .42 * dl[i]); x = lerp(x, qx, q) + Math.sin(u * 3.1416) * 90 * Math.sin(ph[i]); y = lerp(y, qy, q) - Math.sin(u * 3.1416) * 60 * dl[i]; const land = t - 97.30 - .42 * dl[i]; e = a * (land > 0 ? .95 + 1.3 * Math.exp(-land * 7) + .10 * Math.sin(t * 2 + ph[i]) + .9 * fl0(t) : .9); sg = lerp(1.2, 1.55, q); r = 1; g = .86; b = .54; const gf = ss(seg(t, K.flash, K.flash + .25)); g = lerp(g, .72, gf); b = lerp(b, .30, gf); }
    if (p.trio === 0 && kind === 2 && t < 94.95) { const X1 = x, Y1 = y; x = lerp(EMBER0.x, X1, e0) + Math.sin(e0 * 3.1416) * -120; y = lerp(EMBER0.y, Y1, Math.pow(e0, .82)) + Math.sin(t * 1.7) * 7 * (1 - e0) * seg(t, T0, T0 + .3); sg = lerp(2.4, sg, e0); e = lerp(1.9, 1.3, e0) * (1 + .16 * Math.sin(t * 4.2)); r = GOLD[0]; g = GOLD[1]; b = GOLD[2]; }
    if (gA > 0) {   // the crowd becomes one person
      const w0 = 101.48 + .78 * dl[i] * (kind >= 2 ? .8 : 1), u = seg(t, w0, w0 + .92), q = u * u * u * (u * (u * 6 - 15) + 10); if (u > 0) { const cx = G0[0] + 90, cy = G0[1] - 60, X1 = (tx[i] - G0[0]) * push + G0[0], Y1 = (ty[i] - G0[1]) * push + G0[1], th = Math.sin(3.1416 * q) * (.55 + .5 * dl[i]), ca = Math.cos(th), sa = Math.sin(th), vx = lerp(x, X1, q) - cx, vy = lerp(y, Y1, q) - cy, ex = 1 + .30 * Math.sin(3.1416 * u) * (dl[i] - .25); x = cx + (vx * ca - vy * sa) * ex; y = cy + (vx * sa + vy * ca) * ex;
        const land = t - w0 - .92, tg = tb[i] * (1 + .15 * Math.sin(t * (1.1 + .8 * Math.sin(ph[i])) + ph[i] * 5)) * (land > 0 ? 1 + .8 * Math.exp(-land * 5) : 1) * (ts[i] === 1.5 ? swell : 1 + (swell - 1) * .35), mid = Math.sin(3.1416 * u); let s1 = ts[i]; if (tb[i] > 0 && ts[i] > 1.52 && land > -1) { x += 26 * Math.sin(t * .5 + ph[i]) + 12 * Math.sin(t * 1.1 + ph[i] * 3); y += 18 * Math.cos(t * .43 + ph[i] * 2); }
        const e1 = lerp(e, tg, q), sB = lerp(sg, s1, q) + 3.4 * mid * dl[i] * dl[i]; e = e1 * Math.pow(lerp(sg, s1, q) / sB, 1.3) + .10 * mid; sg = sB; r = lerp(r, tr[i], q); g = lerp(g, tg_[i], q); b = lerp(b, tbB[i], q); } }
    ox[i] = x; oy[i] = y; os[i] = sg; oe[i] = e; or[i] = r; og[i] = g; ob[i] = b;
  }
  return C;
}
const fl0 = t => Math.exp(-Math.pow((t - K.flash - .10) / .16, 2));
let TXY = null; const TX = i => { TXY ??= buildText(); return TXY[i - nT]; };
function buildText() { const ct = document.createElement('canvas'); ct.width = W; ct.height = 420; const gt = ct.getContext('2d', { willReadFrequently: true }); gt.font = '214px BlackHan'; gt.textAlign = 'center'; gt.textBaseline = 'alphabetic'; gt.fillStyle = '#fff'; gt.letterSpacing = '4px'; gt.fillText('1,478만 명', 962, 268); const D = gt.getImageData(0, 0, W, 420).data, R = mulberry(77), o = []; for (let y = 0; y < 420; y += 4.9) for (let x = (Math.round(y / 4.9) % 2) * 2.45; x < W; x += 4.9) if (D[((y | 0) * W + (x | 0)) * 4 + 3] > 140) o.push([x + (R() - .5) * 1.6, y + (R() - .5) * 1.6]); while (o.length < N - nT) o.push(o[Math.floor(R() * o.length)]); return o; }
let buf = new Float32Array(7 * 400000), mbuf = null;
export function picture(t) {
  const SH = .5 / 24, fast = (t > K.pull - .02 && t < K.wide26 + .1) || (t > 101.45 && t < 103.3) || t < 95; const C = place(t, A); if (fast) place(t - SH, B);
  GP.begin(); mbuf ??= new Float32Array(9 * per.length); const [ax, ay, as, ae, ar, ag, ab] = A, [bx, by] = B;
  const emit = (i0, i1) => { let n = 0; for (let i = i0; i < i1; i++) { let e = ae[i]; if (e < .004) continue; const s = as[i], x = ax[i], y = ay[i]; if (x < -90 || y < -90 || x > W + 90 || y > H + 90) continue; let m = 1; if (fast) { const d = Math.hypot(x - bx[i], y - by[i]); m = clamp(Math.ceil(d / (s * 1.7)), 1, 14); } if (n + m > 390000) { GP.points(buf, n); n = 0; } for (let j = 0; j < m; j++) { const u = m > 1 ? j / (m - 1) : 0, o = n * 7; buf[o] = lerp(x, bx[i], u); buf[o + 1] = lerp(y, by[i], u); buf[o + 2] = s; buf[o + 3] = m > 1 ? e / Math.pow(m, .82) : e; buf[o + 4] = ar[i]; buf[o + 5] = ag[i]; buf[o + 6] = ab[i]; n++; } } GP.points(buf, n); };
  const mask = ss(seg(t, K.pull + .05, K.pull + .5)) * (1 - ss(seg(t, 101.42, 101.75)));
  if (t < 103.4) for (const q of bins) {
    if (q.hide && mask > .01) { let n = 0; for (let k = q.a; k < q.b; k++) { const p = per[k], Z = C.Z + p.z; if (Z < 5) continue; const s = F / Z * p.sc, x = 960 + p.X * F / Z, y = C.hy + C.h * F / Z, hw = CW / 2 * s, o = n * 9, uv = PP.types[p.type].uv; if (x + hw < 0 || x - hw > W || y - CH * s > H) continue; mbuf[o] = x - hw * p.flip; mbuf[o + 1] = y + PP.foot * s - CH * s; mbuf[o + 2] = x + hw * p.flip; mbuf[o + 3] = y + PP.foot * s; mbuf[o + 4] = uv[0]; mbuf[o + 5] = uv[1]; mbuf[o + 6] = uv[2]; mbuf[o + 7] = uv[3]; mbuf[o + 8] = mask * .95 * seg(Z, 5, 9); n++; } GP.masks(mbuf, n); }
    emit(per[q.a].i0, per[q.b - 1].i1);
  } else emit(0, nT);
  emit(nT, N); const wide = ss(seg(t, 96, 97.2)) * (1 - ss(seg(t, 101.5, 102.6))), fin = ss(seg(t, 102, 103)); GP.end(t, { bg: seg(t, T0, T0 + .9), expo: 1.75, bloom: lerp(.55, .40, wide), floor: [lerp(900, 850, wide), lerp(1080, 985, wide), Math.max(wide * .90, fin * .55, .0)] }); return GP.canvas;
}
// the narrator's words, still dots, now lit from inside
export function litWords(g, text, x, y, s, a, o = {}) { const D = dots(text), x0 = o.center ? x - D.w * s / 2 : x; g.save(); g.globalCompositeOperation = 'lighter'; const c = o.c || [255, 206, 128]; g.fillStyle = `rgba(${c[0]},${c[1]},${c[2]},${a})`; g.shadowColor = `rgba(255,150,50,${.8 * a})`; g.shadowBlur = o.glow ?? 0; for (let i = 0; i < D.n; i++) { if (o.reveal !== undefined && D.x[i] > o.reveal * D.w) break; g.beginPath(); g.arc(x0 + (D.x[i] + .5) * s, y + (D.y[i] + .5) * s, s * .58, 0, 7); g.fill(); } g.restore(); return D.w * s; }
export function draw(g, t) {
  g.drawImage(picture(t), 0, 0);
  const hot = 1 - ss(seg(t, T0, T0 + 1.5)); if (hot > 0) { const e0 = ss(seg(t, T0 + .10, 94.86)), x = lerp(EMBER0.x, 906, e0) + Math.sin(e0 * 3.1416) * -120, y = lerp(EMBER0.y, 505, Math.pow(e0, .82)) + Math.sin(t * 1.7) * 7 * (1 - e0) * seg(t, T0, T0 + .3), r = 60, q = g.createRadialGradient(x, y, 0, x, y, r); g.save(); g.globalCompositeOperation = 'lighter'; q.addColorStop(0, `rgba(255,150,40,${.45 * hot})`); q.addColorStop(.3, `rgba(255,132,34,${.19 * hot})`); q.addColorStop(1, 'rgba(255,120,30,0)'); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); g.restore(); }
  const cap = ss(seg(t, 97.25, 97.55)) * (1 - ss(seg(t, 101.5, 101.8))); if (cap > 0) litWords(g, 'KB스타뱅킹 한 달 이용자', 960, 322, 2, cap * .92, { center: true, c: [214, 226, 198] });
  const i = subAt(t), s = SUBS[i]; if (s && t >= s.t0 && t < s.t1 && s.id !== 'L13') { const D = dots(s.text), a = 1 - ss(seg(t, s.t1 - .16, s.t1)), rv = seg(t, s.t0, s.t0 + .34 * clamp(D.w * 3 / 900, .55, 1.15)); litWords(g, s.text, 960, 968, 3, a, { center: true, reveal: rv }); }
}
// the same dots as ink on paper (1920 × 1080, transparent ground): tinted dots where there was light, dark dots along the drawn lines
export function inkPrint(SC = 1) {
  const c = document.createElement('canvas'); c.width = W * SC; c.height = H * SC; const g = c.getContext('2d'); g.scale(SC, SC); place(K.land, A); const [ax, ay, as, ae] = A;
  for (let i = 0; i < N; i++) { if (tb[i] <= 0 || ts[i] > 1.52) continue; if (Math.abs(ts[i] - 1.1) < .02) continue; const k = ts[i] < 1.2 ? 0 : ts[i] === 1.5 ? 2 : tbB[i] === 1 ? 3 : 1, a = clamp(ae[i] * (k === 0 ? 3.0 : k === 3 ? 1.5 : .95), k === 0 ? .30 : .2, .95); g.fillStyle = [`rgba(30,104,92,${a})`, `rgba(186,104,62,${a})`, `rgba(222,150,20,${Math.min(1, a + .15)})`, `rgba(120,130,158,${a})`][k]; g.beginPath(); g.arc(ax[i], ay[i], k === 0 ? 1.75 : 1.95, 0, 7); g.fill(); }
  // the lines
  const S2 = 2, m = document.createElement('canvas'); m.width = FW * S2; m.height = FH * S2; const q = m.getContext('2d', { willReadFrequently: true }); q.scale(S2, S2); q.fillStyle = '#000'; q.fillRect(0, 0, FW, FH); q.lineCap = q.lineJoin = 'round';
  for (const o of figure('gramps').ops) { path(q, o.p); if (o.k === 'fill') { q.closePath(); q.fillStyle = '#000'; q.fill(); } else { if (o.closed) q.closePath(); q.lineWidth = Math.max(2.2, o.w * .8); q.strokeStyle = o.v ? '#000' : '#fff'; q.stroke(); } }
  const D = q.getImageData(0, 0, m.width, m.height).data, R = mulberry(63), push = 1 + .011 * (K.land - K.hold26), s = 3.3; g.fillStyle = 'rgba(22,24,66,.93)';
  for (let y = 0; y < H; y += s) for (let x = (Math.round(y / s) % 2) * s * .5; x < W; x += s) { const X = x + (R() - .5) * 1.1, Y = y + (R() - .5) * 1.1, u = ((X - G0[0]) / push + G0[0] - FIG.x) / FIG.s, v = ((Y - G0[1]) / push + G0[1] - FIG.y) / FIG.s; if (u < 0 || v < 0 || u >= FW || v >= FH) continue; if (D[((v * S2 | 0) * m.width + (u * S2 | 0)) * 4] > 150) { g.beginPath(); g.arc(X, Y, 1.75, 0, 7); g.fill(); } }
  return c;
}
export const glowAt = G0;
export const strip = () => false;
