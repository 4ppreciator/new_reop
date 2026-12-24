// S5 · 1 November 2001. The noughts of 2001 are two banks: a circle of 38 years and a square of 34, drawn to scale.
// They meet, the 2 falls over, the 1 stays, and 72 years become the beading of a single coin.
import { clamp, seg, ss, eio, eo, ei, lerp, back, mulberry } from '/core/lib.js';
import { loadFonts } from '../dot.js';
import { K, SEC, at } from '../timeline.js';
const W = 1920, H = 930, TAU = Math.PI * 2, T0 = SEC.S5.t0;
const C = { paper: '#f8f3ea', circ: '#d8402c', sq: '#0f7763', gold: '#f3b01c', tint: '#f3d3c2', ink: '#1c2340' };
const R38 = 176, U = Math.PI * R38 * R38 / 38, S34 = Math.sqrt(34 * U), R72 = Math.sqrt(72 * U / Math.PI), CY = 420, CX = { two: 430, c: 786, s: 1136, one: 1478 };   // area = years
const DIG = 520; let tooth = null, cv, g;
const B = n => at('S5', n), GA = Math.PI * (3 - Math.sqrt(5));
const T = { roll: 56.0, sq: [56.12, 56.5], names: [56.62, 56.74], d38: K.run38, d34: K.run34, back: 61.02, hit: K.clash, coin: [61.68, 62.1], banner: [61.92, 62.16], thud: K.thud, num: [62.1, K.one], spin: K.spin, out: K.clear };
const disc = (x, y, r, c) => { if (r > 0) { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); } }, rect = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
const line = (x0, y0, x1, y1, c = C.ink, w = 2) => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'butt'; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); };
const type = (s, x, y, size, o = {}) => { g.font = `${o.w ?? 800} ${size}px ${o.f ?? 'Jost'}`; g.letterSpacing = (o.tr ?? 0) + 'px'; g.textAlign = o.al ?? 'center'; g.textBaseline = 'alphabetic'; g.fillStyle = o.c ?? C.ink; g.fillText(s, x, y); const w = g.measureText(s).width; g.letterSpacing = '0px'; return w; };
const slot = (x, y, w, h, k, f) => { if (k <= 0) return; g.save(); g.beginPath(); g.rect(x, y - h, w, h + h * .16); g.clip(); g.translate(0, (1 - k) * h * 1.12); f(); g.restore(); };   // letters rise out of a slot on their baseline
// where each year's dot lives: in the circle, in the square, then on the rim of the coin
const p38 = i => { const r = R38 * .88 * Math.sqrt((i + .5) / 38), a = i * GA; return [r * Math.cos(a), r * Math.sin(a)]; };
const p34 = i => { const n = 6, d = S34 / 6.55; return [(i % n - 2.5) * d, (Math.floor(i / n) - 2.5) * d]; };
const rim = (i, r) => { const a = -Math.PI / 2 + i / 72 * TAU; return [r * Math.cos(a), r * Math.sin(a)]; };
export async function init() {
  await loadFonts(['Jost', 'NotoKR', 'BlackHan']); cv = document.createElement('canvas'); cv.width = W; cv.height = H; g = cv.getContext('2d', { willReadFrequently: true });
  const r = mulberry(11), N = new Float32Array(W * H); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) N[y * W + x] = (r() - .5) + (Math.sin(x * .013 + y * .0035 + Math.sin(y * .002) * 3) + Math.sin(x * .0021 - y * .011)) * .08; tooth = N;
}
const GRID = [[0, CY, W, CY, 0], [0, CY - R38, W, CY - R38, .05], [0, CY + R38, W, CY + R38, .1], [CX.c, 0, CX.c, H, .14], [CX.s, 0, CX.s, H, .18], [CX.two - 150, 0, CX.two - 150, H, .22], [CX.one + 118, 0, CX.one + 118, H, .26]];
export function draw(ctx, t) {
  g.setTransform(1, 0, 0, 1, 0, 0); rect(0, 0, W, H, C.paper);
  const hit = t - T.hit, shake = hit >= 0 ? 13 * Math.exp(-hit * 9) * Math.cos(hit * 62) : 0, fell = t - T.thud, jolt = fell >= 0 ? 7 * Math.exp(-fell * 13) * Math.cos(fell * 70) : 0, push = 1 + .035 * ss(seg(t, 56.6, 61)) * (1 - ss(seg(t, 61.5, 62.2))) + .03 * ss(seg(t, 62.5, 64.7));
  g.translate(W / 2 + shake, CY + shake * .4 + jolt); g.scale(push, push); g.translate(-W / 2, -CY);
  // construction, drawn before anything lands; folded away once the coin exists
  for (const [x0, y0, x1, y1, d] of GRID) { const a = eo(seg(t, T0 + .04 + d, T0 + .55 + d)), b = ei(seg(t, T.hit + .1 + d * .6, T.hit + .6 + d * .6)); if (a > b) line(lerp(x0, x1, b), lerp(y0, y1, b), lerp(x0, x1, a), lerp(y0, y1, a), 'rgba(28,35,64,.38)', 1.6); }
  const pull = -46 * eio(seg(t, T.back, T.back + .24)), rush = Math.pow(seg(t, T.back + .24, T.hit), 2.2), mx = (CX.c + CX.s) / 2;
  const kr = eio(seg(t, T.roll, T.roll + .5)), cx = lerp(lerp(960, CX.c, kr) + pull, mx - 96, rush), cy = lerp(465, CY, kr);
  const ks = back(seg(t, ...T.sq), 1.1), sx = lerp(lerp(2150, CX.s, ks) - pull, mx + 96, rush);
  // the digits
  const Y1 = CY + R38; if (t < T.thud + .5) {   // the 2 loses its balance, lands flat on its back and slides off
    g.font = `800 ${DIG}px Jost`; g.textAlign = 'center'; const px2 = CX.two - g.measureText('2').actualBoundingBoxLeft, u = seg(t, T.hit, T.thud), th = -Math.PI / 2 * (.05 * Math.sin(u * 9) * (1 - u) + u * u * u) + (fell > 0 ? .10 * Math.abs(Math.sin(fell * 21)) * Math.exp(-fell * 12) : 0);
    g.save(); g.translate(px2 - 620 * eio(seg(t, T.thud - .05, T.thud + .42)), Y1); g.rotate(th); g.translate(-px2, -Y1); slot(CX.two - 200, Y1, 400, 400, eo(seg(t, T.roll, T.roll + .32)), () => type('2', CX.two, Y1, DIG)); g.restore();
  }
  const cq = eio(seg(t, ...T.coin)), px = lerp(mx, 610, cq), flip = Math.max(0, t - T.spin);
  { const k = eo(seg(t, T.sq[1], T.sq[1] + .32)), hop = hit > 0 && hit < .18 ? -46 * Math.sin(hit / .18 * Math.PI) : 0; if (cq <= 0) slot(CX.one - 130, Y1, 300, 400, k, () => type('1', CX.one, Y1 + hop, DIG)); }
  const n1 = Math.floor(38 * seg(t, ...T.d38) + 1e-6), n2 = Math.floor(34 * seg(t, ...T.d34) + 1e-6);
  if (t < T.banner[0] + .3) {   // whose noughts they are; the new coin elbows the labels apart, then they drop out
    const kick = eo(seg(t, T.hit, T.hit + .16)), drop = 640 * Math.pow(seg(t, T.banner[0], T.banner[0] + .28), 2.4);
    [[CX.c, n1, '국민은행', C.circ], [CX.s, n2, '주택은행', C.sq]].forEach(([x0, n, name, col], j) => { const x = x0 + (j ? 1 : -1) * 104 * kick, y = 36 * kick + drop; if (n > 0) type(String(n), x - 24, 722 + y, 112, { c: col, tr: -3 }), type('년', x + 66, 716 + y, 44, { f: 'NotoKR', w: 700 }); slot(x - 200, 800 + y, 400, 62, eo(seg(t, T.names[j], T.names[j] + .3)), () => type(name, x, 800 + y, 56, { f: 'NotoKR', w: 800, tr: 1 })); });
  }
  if (hit < 0) {
    disc(cx, cy, R38, C.circ); if (ks > 0) rect(sx - S34 / 2, CY - S34 / 2, S34, S34, C.sq);
    for (let i = 0; i < n1; i++) { const [x, y] = p38(i), q = i === n1 - 1 ? 1.5 : 1; disc(cx + x, cy + y, 9.2 * q, C.paper); } for (let i = 0; i < n2; i++) { const [x, y] = p34(i), q = i === n2 - 1 ? 1.5 : 1; disc(sx + x, CY + y, 9.2 * q, C.paper); }
    if (n1 < 1) { line(cx - 14, cy, cx + 14, cy, C.paper, 2); line(cx, cy - 14, cx, cy + 14, C.paper, 2); }
  } else {
    // one coin
    const f = t >= T.spin ? Math.cos(flip * (7 + flip * 11.5)) : 1, away = eio(seg(t, T.out - .02, SEC.S5.t1 - .04)), R = lerp(R72 * (1 + .34 * Math.exp(-hit * 8) * Math.cos(hit * 24)), 96, away), X = lerp(px, 960, away), Y = lerp(CY, 420, away), sxx = Math.max(.07, Math.abs(f));
    if (hit < .5) { g.strokeStyle = C.gold; for (let i = 0; i < 24; i++) { const a = i / 24 * TAU + .06, r0 = R72 * 1.15 + 900 * eo(hit * 2), r1 = r0 + 210 * (1 - hit * 2); g.lineWidth = i % 2 ? 5 : 10; g.beginPath(); g.moveTo(X + Math.cos(a) * r0, Y + Math.sin(a) * r0); g.lineTo(X + Math.cos(a) * r1, Y + Math.sin(a) * r1); g.stroke(); } }
    g.save(); g.translate(X, Y); g.scale(sxx, 1); if (sxx < .97) { disc(-9 / sxx * Math.sign(f || 1), 0, R, '#c9860c'); } disc(0, 0, R, C.gold);
    for (let i = 0; i < 72; i++) { const s = i < 38 ? p38(i) : p34(i - 38), q0 = i < 38 ? [s[0] - 96, s[1]] : [s[0] + 96, s[1]], e = rim(i, R * .875), k = eio(clamp((hit - .06 - (i % 12) * .012) / .42, 0, 1)); disc(lerp(q0[0], e[0], k), lerp(q0[1], e[1], k), lerp(9.2, R * .029, k), C.paper); }
    const kk = cq > 0 ? 1 : 0; if (kk) { const fx = lerp(CX.one - lerp(mx, 610, cq), 0, cq); const one = c => type('1', fx, lerp(Y1 - CY, R * .52, cq), lerp(DIG, R * 1.48, cq), { c }); g.save(); if (cq < 1) one(C.ink); g.beginPath(); g.arc(0, 0, R, 0, TAU); g.clip(); one(C.paper); g.restore(); }
    g.restore();
    // what it had become
    const o = ei(seg(t, T.out, T.out + .24)), k = eo(seg(t, T.num[0], T.num[0] + .26)) * (1 - o), n = Math.round(1124 * eo(seg(t, ...T.num))).toLocaleString('en');
    slot(980, 470, 900, 250, k, () => { const w = type(n, 988, 470, 236, { al: 'left', tr: -8, c: C.circ }); type('개 지점', 988 + w + 8, 466, 62, { al: 'left', f: 'NotoKR', w: 800 }); });
    slot(980, 640, 900, 124, eo(seg(t, ...T.banner)) * (1 - o), () => type('국내 최대 은행', 996, 634, 112, { al: 'left', f: 'NotoKR', w: 900, tr: -1 }));
    { const a = eo(seg(t, T.banner[0] + .12, T.banner[0] + .42)), b = ei(seg(t, T.out, T.out + .26)); if (a > b) line(lerp(996, 1800, b), 512, lerp(996, 1800, a), 512, C.ink, 5); }
  }
  g.setTransform(1, 0, 0, 1, 0, 0); const im = g.getImageData(0, 0, W, H), d = im.data; for (let i = 0, p = 0; i < d.length; i += 4, p++) { const n = tooth[p] * (7.5 - (d[i] * .3 + d[i + 1] * .59 + d[i + 2] * .11) / 102); d[i] += n; d[i + 1] += n; d[i + 2] += n * .85; } g.putImageData(im, 0, 0);
  const m = seg(t, 65.2, SEC.S5.t1), cell = m > 0 ? [3, 4, 6, 6][Math.min(3, Math.floor(m * 4))] : 1; if (cell > 1) { const w = Math.ceil(W / cell), h = Math.ceil(H / cell); mos.width = w; mos.height = h; const q = mos.getContext('2d'); q.imageSmoothingEnabled = true; q.drawImage(cv, 0, 0, w, h); ctx.imageSmoothingEnabled = false; ctx.drawImage(mos, 0, 0, w * cell, h * cell); ctx.imageSmoothingEnabled = true; } else ctx.drawImage(cv, 0, 0);
}
const mos = document.createElement('canvas');
