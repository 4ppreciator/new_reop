// S6 · 2003, a 16-bit side-scroller. The passbook has legs, the castle is a flip phone, and the reward is a new skill.
import { loadFonts, dots } from '../dot.js';
import { W, H, C, T as NONE, FB, LUT, bayer, bayer8, hash, mosaic, sprFromRows } from '../engines/pixel/px.js';
import { K, SEC, at } from '../timeline.js';
const T0 = SEC.S6.t0, T1 = SEC.S6.t1, B = n => at('S6', n), GY = 138, PX = 262, VIS = 155;
const cl = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, sg = (t, a, b) => cl((t - a) / (b - a)), eo = u => 1 - (1 - u) * (1 - u), eio = u => u < .5 ? 2 * u * u : 1 - 2 * (1 - u) * (1 - u), R = Math.round;
let fb, lo, lg, img, u32;
const txt = (s, x, y, c, sh = null, o = {}) => { const D = dots(s, { font: o.f ?? 'Galmuri11', px: o.f ? (o.px ?? 10) : 12, base: 13, h: 17, th: 110 }); y -= 3; const n = o.n ?? 1e9; for (let i = 0; i < D.n; i++) { if (D.x[i] > n) continue; const X = x + D.x[i] * (o.k ?? 1), Y = y + D.y[i] * (o.k ?? 1); for (let a = 0; a < (o.k ?? 1); a++) for (let b = 0; b < (o.k ?? 1); b++) { if (sh !== null) fb.px(X + a + 1, Y + b + 1, sh); } } for (let i = 0; i < D.n; i++) { if (D.x[i] > n) continue; const X = x + D.x[i] * (o.k ?? 1), Y = y + D.y[i] * (o.k ?? 1); for (let a = 0; a < (o.k ?? 1); a++) for (let b = 0; b < (o.k ?? 1); b++) fb.px(X + a, Y + b, c); } return D.w; };
const tw = (s, o = {}) => dots(s, { font: o.f ?? 'Galmuri11', px: o.f ? (o.px ?? 10) : 12, base: 13, h: 17, th: 110 }).w;
function win(x, y, w, h) {
  fb.rect(x + 2, y, w - 4, h, C.ink); fb.rect(x, y + 2, w, h - 4, C.ink); fb.rect(x + 1, y + 1, w - 2, h - 2, C.ink); fb.rect(x + 2, y + 1, w - 4, h - 2, C.white); fb.rect(x + 1, y + 2, w - 2, h - 4, C.white); fb.rect(x + 2, y + 2, w - 4, h - 4, C.silver);
  fb.gradV(x + 3, y + 3, w - 6, h - 6, [C.navy, C.night, C.night]); fb.hline(x + 3, x + w - 4, y + 3, C.navy);
}
// ---- the hero: gold cover, white label, a brown rule, two eyes and a pair of legs. x = centre, y = feet
function hero(x, y, o = {}) {
  x = R(x); y = R(y); const f = o.f ?? 0, run = o.pose === 'run', air = o.pose === 'air', arms = o.arms ?? 0, sq = o.sq ?? 0, bob = run ? [0, 1, 0, 1][f] : o.bob ?? 0;
  const w = 19 + sq, h = 22 - sq, bx = x - (w >> 1), by = y - 6 - h - bob + (o.sink ?? 0);
  const leg = (dx, len, kick) => { for (let i = 0; i < len; i++) { const X = x + dx + R(kick * i / Math.max(1, len - 1)); fb.rect(X - 1, y - 6 + i, 3, 1, C.ink); fb.px(X, y - 6 + i, C.dbrown); } const X = x + dx + kick; fb.rect(X - 1, y - 6 + len - 1, 5, 2, C.ink); fb.rect(X, y - 6 + len - 1, 3, 1, C.red); };
  if (run) { const k = [[-4, 5, -4, 3, 4, 5], [-4, 6, -1, 3, 5, 1], [-4, 4, 4, 3, 5, -4], [-4, 6, 2, 3, 5, -1]][f]; leg(k[0], k[1], k[2]); leg(k[3], k[4], k[5]); } else if (air) { leg(-4, 5, -3); leg(3, 4, 4); } else { leg(-4, 5, 0); leg(3, 5, 0); }
  const lean = run ? 1 : 0; for (let j = 0; j < h; j++) { const s = lean && j < h * .5 ? 1 : 0; fb.rect(bx + s, by + j, w, 1, C.ink); if (j && j < h - 1) { fb.rect(bx + s + 1, by + j, w - 2, 1, C.amber); fb.px(bx + s + 1, by + j, C.yellow); fb.px(bx + s + 2, by + j, j === 1 ? C.yellow : C.amber); fb.rect(bx + s + w - 4, by + j, 2, 1, j % 2 ? C.sand : C.white); fb.px(bx + s + w - 2, by + j, C.orange); fb.px(bx + s + w - 5, by + j, C.orange); } if (j === 1) fb.rect(bx + s + 2, by + j, w - 7, 1, C.yellow); if (j === h - 2) fb.rect(bx + s + 1, by + j, w - 5, 1, C.orange); }
  const s = lean; fb.rect(bx + s + 3, by + 3, w - 9, 5, C.white); fb.rect(bx + s + 5, by + 5, w - 13, 1, C.brown); fb.hline(bx + 2, bx + w - 6, by + h - 5, C.brown);
  const ey = by + 11, blink = o.blink; for (const k of [4, 9]) { if (o.happy) { fb.px(bx + k, ey + 1, C.ink); fb.px(bx + k + 1, ey, C.ink); fb.px(bx + k + 2, ey + 1, C.ink); } else if (blink) fb.rect(bx + k, ey + 1, 2, 1, C.ink); else { fb.rect(bx + k + 1, ey, 2, 3, C.ink); fb.px(bx + k + 1, ey, C.white); } } fb.px(bx + 3, ey + 3, C.pink); fb.px(bx + w - 7, ey + 3, C.pink); if (o.happy) { fb.rect(bx + 7, ey + 3, 2, 1, C.crimson); }
  const ax = [bx - 1, bx + w], ay = by + 13; if (arms) { for (const k of [0, 1]) { const d = k ? 1 : -1; for (let i = 0; i < 7; i++) fb.rect(ax[k] + (k ? 0 : -1) + (i < 4 ? d : 0), ay - i * 2, 2, 2, C.ink); fb.rect(ax[k] - 1 + d, ay - 15, 3, 3, C.ink); fb.px(ax[k] + d, ay - 14, C.white); } } else { const q = run ? [2, 0, -2, 0][f] : 0; fb.rect(ax[0] - 2, ay + q, 3, 3, C.ink); fb.px(ax[0] - 1, ay + 1 + q, C.white); fb.rect(ax[1], ay - q, 3, 3, C.ink); fb.px(ax[1] + 1, ay + 1 - q, C.white); }
  return [bx, by, w, h];
}
function coin(x, y, fr, big = false) { x = R(x); y = R(y); const r = big ? 16 : 5, w = [1, .72, .2, .72][((fr % 4) + 4) % 4]; for (let j = -r; j <= r; j++) { const hw = Math.sqrt(Math.max(0, r * r + r * .8 - j * j)) * w; for (let i = -Math.ceil(hw); i <= hw; i++) { const e = Math.abs(i) > hw - (big ? 1.6 : 1), u = i / (w * r), v = j / r, d = Math.hypot(u, v); let c = e || Math.abs(j) === r ? (big ? C.orange : C.rust) : d > .8 ? C.amber : d > .64 && big ? ((R(Math.atan2(v, u) * 8) & 1) ? C.white : C.amber) : u + v < -.5 ? C.yellow : C.amber; if (w > .5) { const a = Math.abs(u); if (big ? (a < .12 && v > -.46 && v < .46) || (v > -.46 && v < -.24 && u < 0 && u > -.3) : (Math.abs(i) < 1 && Math.abs(j) < 3)) c = C.white; } fb.px(x + i, y + j, c); } } }
const spark = (x, y, f, c = C.white) => { x = R(x); y = R(y); const n = [1, 2, 3, 2, 0][Math.min(4, Math.max(0, f))]; if (!n && f) return; for (let i = -n; i <= n; i++) { fb.px(x + i, y, c); fb.px(x, y + i, c); } };
// ---- outside
const CLOUD = [[40, 26, 1.2], [150, 40, .8], [246, 20, 1], [330, 34, .7], [420, 24, 1.1]];
function outside(cam, t) {
  fb.gradV(0, 0, W, 110, [C.navy, C.blue, C.blue, C.cyan, C.white]); fb.rect(0, 110, W, 70, C.white);
  for (const [x, y, s] of CLOUD) { const X = R(x - cam * .15 + Math.floor(t * 4)); for (const [dx, dy, r] of [[0, 0, 9], [11, -4, 11], [24, 0, 10], [35, 3, 6], [-10, 4, 6]]) { fb.disc(X + dx * s, y + dy * s + 2, r * s, C.silver); } for (const [dx, dy, r] of [[0, 0, 9], [11, -4, 11], [24, 0, 10], [35, 3, 6], [-10, 4, 6]]) fb.disc(X + dx * s, y + dy * s, r * s - 1, C.white); }
  for (let x = 0; x < W; x++) { const a = x + R(cam * .35), h = 92 + 12 * Math.sin(a * .021) + 7 * Math.sin(a * .053 + 1); for (let y = R(h); y < 150; y++) fb.px(x, y, bayer(a, y) < (y - h) / 40 ? C.lime : C.green); const b = x + R(cam * .6), k = 114 + 7 * Math.sin(b * .033 + 2) + 4 * Math.sin(b * .09); for (let y = R(k); y < 150; y++) fb.px(x, y, y < k + 2 ? C.lime : bayer(b, y) < .3 ? C.green : C.dgreen); }
  for (let i = -1; i < 12; i++) { const wx = i * 46 + 18, X = R(wx - (cam * .6)); for (let r = 0; r < 3; r++) { fb.disc(X, 116 - r * 5, 8 - r * 2, C.dgreen); fb.disc(X - 1, 115 - r * 5, 6 - r * 2, C.green); } }
  const c = R(cam); for (let x = 0; x < W; x++) { const a = x + c; for (let y = GY; y < H; y++) { const g = y < GY + 5 + ((hash(a >> 1, 3) * 3) | 0); fb.px(x, y, y === GY ? C.lime : g ? C.green : ((a >> 3) + ((y - GY) >> 3)) % 2 ? C.brown : C.dbrown); if (!g && y > GY + 6 && hash(a >> 1, y >> 1) < .06) fb.px(x, y, C.tan); } }
  // a road sign with the year
  { const X = 186 - c; fb.rect(X + 14, 112, 3, 27, C.ink); fb.rect(X + 15, 112, 1, 26, C.brown); fb.rect(X - 4, 96, 40, 17, C.ink); fb.rect(X - 3, 97, 38, 15, C.brown); fb.rect(X - 3, 97, 38, 1, C.tan); txt('2003', X - 3 + ((38 - tw('2003')) >> 1), 98, C.white, C.dbrown); }
}
// ---- the castle
const KEYS = [[PX + 14, 122], [PX + 41, 106], [PX + 68, 90]];
function phone(cam, t, open) {
  const X = R(PX - cam), w = 88; const rr = (x, y, ww, h, c, k = 2) => { fb.rect(x + k, y, ww - 2 * k, h, c); fb.rect(x + 1, y + 1, ww - 2, h - 2, c); fb.rect(x, y + k, ww, h - 2 * k, c); };
  fb.rect(X + 74, -6, 5, 20, C.ink); fb.rect(X + 75, -6, 3, 20, C.steel); fb.rect(X + 75, -6, 1, 20, C.white); const fl = Math.floor(t * 8) % 4; for (let i = 0; i < 16; i++) { const y = -1 + R(Math.sin(i * .6 - fl * 1.57) * 1.4); fb.rect(X + 73 - i, y, 1, 9, C.amber); fb.px(X + 73 - i, y + 9, C.orange); fb.px(X + 73 - i, y - 1, C.ink); }
  rr(X, 8, w, 66, C.ink); rr(X + 1, 9, w - 2, 64, C.steel); rr(X + 2, 10, w - 5, 61, C.silver); fb.rect(X + 3, 10, w - 8, 1, C.white); rr(X + 8, 15, w - 16, 50, C.ink); fb.rect(X + 40, 11, 8, 2, C.slate);
  // the screen is the gate
  const sx = X + 10, sy = 17, sw = w - 20, sh = 46; fb.gradV(sx, sy, sw, sh, [C.navy, C.blue, C.cyan]); for (let i = 0; i < 4; i++) fb.rect(sx + 3 + i * 3, sy + 7 - i * 2, 2, 1 + i * 2, C.white); fb.rect(sx + sw - 13, sy + 2, 10, 5, C.white); fb.rect(sx + sw - 12, sy + 3, 8, 3, C.lime); fb.rect(sx + sw - 3, sy + 3, 1, 3, C.white);
  { const cx = sx + sw / 2, cy = sy + 26, n = Math.floor(t * 12); for (let r = 4; r < 40; r += 6) { const q = (r + n * 2) % 40; for (let a = 0; a < 64; a++) { const A = a / 64 * 6.283, x = R(cx + Math.cos(A) * q), y = R(cy + Math.sin(A) * q * .72); if (x > sx && x < sx + sw - 1 && y > sy + 9 && y < sy + sh - 1) fb.px(x, y, q < 14 * open ? C.white : bayer(x, y) < .5 ? C.white : C.cyan); } } if (open) for (let y = sy + 9; y < sy + sh; y++) for (let x = sx; x < sx + sw; x++) if (bayer(x, y) < open * 1.3 - Math.hypot(x - cx, (y - cy) * 1.4) / 46) fb.px(x, y, C.white); }
  rr(X + 5, 72, w - 10, 8, C.ink); rr(X + 6, 73, w - 12, 6, C.slate); fb.rect(X + 8, 74, w - 16, 1, C.steel);
  rr(X, 78, w, 62, C.ink); rr(X + 1, 79, w - 2, 61, C.steel); rr(X + 2, 80, w - 5, 60, C.silver); fb.rect(X + 3, 80, w - 8, 1, C.white);
  for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) { const kx = X + 5 + c * 27, ky = 84 + r * 14; const step = KEYS.some(([a, b]) => Math.abs(a - cam - (kx + 10)) < 6 && Math.abs(b - ky) < 9); rr(kx, ky, 23, 10, C.ink); rr(kx + 1, ky + 1, 21, 8, step ? C.amber : C.white); fb.rect(kx + 2, ky + 8, 19, 1, step ? C.orange : C.steel); const s = '123456789*0#'[r * 3 + c]; { const D = dots(s, { font: 'Galmuri9', px: 10, base: 13, h: 17, th: 110 }); let m = 99, z = 0; for (let i = 0; i < D.n; i++) { m = Math.min(m, D.y[i]); z = Math.max(z, D.y[i]); } for (let i = 0; i < D.n; i++) if (D.y[i] - m < 7) fb.px(kx + 9 + D.x[i], ky + 1 + D.y[i] - m, C.dslate); } }
}
// ---- inside: the bank, the house, and the money that no longer queues
const ICON = { bank: ['......k......', '....kkwkk....', '..kkwwwwwkk..', 'kkwwwwwwwwwkk', 'kkkkkkkkkkkkk', '.kwkkwkkwkkw.', '.kwkkwkkwkkw.', '.kwkkwkkwkkw.', '.kwkkwkkwkkw.', 'kkkkkkkkkkkkk', 'kwwwwwwwwwwwk', 'kkkkkkkkkkkkk'], home: ['......k......', '.....krk.....', '....krrrk....', '...krrrrrk...', '..krrrrrrrk..', '.krrrrrrrrrk.', 'kkkwwwwwwwkkk', '..kwwkkkwwk..', '..kwwkykwwk..', '..kwwkykwwk..', '..kwwkykwwk..', '..kkkkkkkkk..'] };
let SPR = {};
function inside(t) {
  const fr = Math.floor(t * 12); fb.gradV(0, 0, W, 180, [C.night, C.night, C.navy, C.blue]);
  for (let y = 0; y < 180; y += 10) for (let x = ((y / 10) % 2) * 5; x < W; x += 10) fb.px(x, y, C.dslate);
  for (let i = 0; i < 26; i++) { const x = hash(i, 7) * 340, y = 18 + hash(i, 9) * 120, v = (x + t * (40 + 60 * hash(i, 4))) % 340 - 10; fb.hline(v, v + 4 + 8 * hash(i, 2), y, C.blue); }
  for (let i = 0; i < 4; i++) fb.rect(6 + i * 4, 146 - i * 3, 3, 3 + i * 3, i <= Math.floor((t - K.inside) * 8) ? C.lime : C.slate);
  // floor: the chip
  const cx = 160, fy = 124; fb.rect(cx - 74, fy, 148, 13, C.ink); fb.rect(cx - 73, fy + 1, 146, 11, C.teal); fb.rect(cx - 73, fy + 1, 146, 2, C.green); for (let i = -6; i <= 6; i++) { fb.rect(cx + i * 11 - 2, fy + 12, 5, 6, C.ink); fb.rect(cx + i * 11 - 1, fy + 12, 3, 5, C.amber); } for (let i = -5; i <= 5; i++) fb.rect(cx + i * 13 - 3, fy + 5, 7, 4, C.dgreen);
  const y0 = R(100 + 2 * Math.sin(Math.floor(t * 8) / 8 * 3)), a = sg(t, B(12) - .1, B(12) + .25); const L = [R(-30 + 66 * eo(a)), y0], Q = [R(350 - 66 * eo(a)), y0];
  for (const [p, k] of [[L, 'bank'], [Q, 'home']]) { const s = SPR[k]; for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w; x++) { const c = s.d[y * s.w + x]; if (c !== NONE) fb.rect(p[0] - s.w + x * 2, p[1] - s.h + y * 2, 2, 2, c); } }
  return { L, Q, fy };
}
const PEOPLE = 6;
export async function init() { await loadFonts(['Galmuri11', 'Galmuri9']); fb = new FB(); lo = document.createElement('canvas'); lo.width = W; lo.height = H; lg = lo.getContext('2d'); img = lg.createImageData(W, H); u32 = new Uint32Array(img.data.buffer); const m = { k: C.ink, w: C.white, r: C.red, y: C.yellow }; SPR = { bank: sprFromRows(ICON.bank, m), home: sprFromRows(ICON.home, m) }; }
export function draw(g, t) {
  const f8 = Math.floor(t * 10), blink = Math.floor(t * 12) % 31 < 2; fb.clear(C.ink);
  if (t < K.inside - 1e-6) {
    const cam = 116 * eio(sg(t, B(.6), B(4))) + 0, op = sg(t, B(6), B(8)); outside(cam, t); phone(cam, t, op);
    const hop = (t0, t1, a, b, h) => { const u = sg(t, t0, t1); return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u - h * 4 * u * (1 - u)]; };
    const G = [PX - 16, GY + 1], S = [PX + 44, 58]; let p, o = {};
    if (t < B(3.6)) { p = [-14 + (G[0] + 14) * (t < B(1) ? .47 * sg(t, T0 - .25, B(1)) : .47 + .53 * sg(t, B(1), B(3.6))), GY + 1]; o = { pose: 'run', f: f8 % 4 }; }
    else if (t < B(4)) { p = G; o = { sq: 3, sink: 3 }; }
    else if (t < B(5)) { p = hop(B(4), B(4.72), G, KEYS[0], 16); o = t < B(4.72) ? { pose: 'air' } : { sq: 2, sink: 2 }; }
    else if (t < B(6)) { p = hop(B(5), B(5.72), KEYS[0], KEYS[1], 16); o = t < B(5.72) ? { pose: 'air' } : { sq: 2, sink: 2 }; }
    else if (t < B(7)) { p = hop(B(6), B(6.72), KEYS[1], KEYS[2], 16); o = t < B(6.72) ? { pose: 'air' } : { sq: 3, sink: 3 }; }
    else { p = hop(B(7), B(8) - .02, KEYS[2], S, 9); o = { pose: 'air', arms: 1 }; }
    const c0 = t - T0, got = t >= B(1); if (!got) { const u = sg(t, T0 + .06, B(1)), hx = p[0] - cam; coin(160 + (hx - 160) * u, 70 + (GY - 34 - 70) * u * u, Math.floor(c0 * 14) , u < .5); }
    if (t < B(7.86)) hero(p[0] - cam, p[1], { ...o, blink }); if (got && t < B(1) + .4) { const k = Math.floor((t - B(1)) * 14); for (const [dx, dy] of [[-16, -34], [14, -40], [18, -14], [-12, -8], [0, -48]]) spark(p[0] - cam + dx * (1 + k * .12), p[1] + dy * (1 + k * .05), k, C.yellow); }
    if (t > B(7.7)) { const k = R(5 + (t - B(7.7)) * 240); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (bayer8(x, y) < 1.6 - Math.hypot(x - (S[0] - cam), y - 42) / k) fb.px(x, y, C.white); }
  } else {
    const d = t - K.inside, { L, Q, fy } = inside(t), learned = t >= K.learned - 1e-6, dl = t - K.learned, bnc = learned && t > B(10.2) ? (Math.floor((t - T0) / SEC.S6.spb * 2) % 2) : 0, land = sg(t, K.inside, K.learned - .06);
    if (learned) { const n = 14, sp = Math.floor(t * 12) * .05; for (let y = 0; y < 124; y++) for (let x = 60; x < 260; x++) { const X = x - 160, Y = y - 74, r = Math.hypot(X, Y); if (r > 96 || r < 8) continue; const a = ((Math.atan2(Y, X) + sp) / 6.2832 * n % 1 + 1) % 1; if (a < .5 && bayer(x, y) < (1 - r / 96) * .9 * (t < B(12) ? 1 : .45)) fb.px(x, y, r < 34 ? C.cyan : C.blue); } }
    const y = learned ? fy - bnc * 2 : -20 + (fy + 20) * land * land; hero(160, y, learned ? { arms: 1, happy: Math.floor(dl * 2) % 4 !== 3, bob: 0 } : { pose: 'air' });
    if (learned) { const cy = fy - 53 - bnc * 2; fb.rect(153, cy - 5, 15, 13, C.ink); fb.rect(154, cy - 4, 13, 11, C.amber); fb.rect(154, cy - 4, 13, 1, C.yellow); fb.rect(159, cy - 4, 1, 11, C.rust); fb.rect(154, cy + 1, 13, 1, C.rust); fb.rect(163, cy - 4, 1, 11, C.rust); const k = Math.floor(t * 8); for (let i = 0; i < 5; i++) spark(160 + 26 * Math.cos(i * 1.257 + .4), cy + 1 + 15 * Math.sin(i * 1.257 + .4), (k + i * 2) % 6, C.white); }
    // the queue that is no longer needed
    if (t >= B(11.4)) { const q0 = eo(sg(t, B(11.4), B(12))), left = Math.max(0, PEOPLE - Math.floor(Math.max(0, t - B(13)) / (SEC.S6.spb * .5) + (t >= B(13) ? 1 : 0))); for (let i = 0; i < PEOPLE; i++) { const X = R(20 + i * 12 - 90 * (1 - q0)), Y = 148, cc = [C.rose, C.slate, C.teal, C.clay, C.plum, C.dgreen][i]; const gone = i >= left; if (gone) { const kk = Math.floor((t - B(13) - (PEOPLE - 1 - i) * SEC.S6.spb * .5) * 12); if (kk >= 0 && kk < 4) spark(X, Y - 9, kk + 1, C.white); continue; } fb.rect(X - 4, Y - 11, 8, 11, C.ink); fb.rect(X - 3, Y - 10, 6, 9, cc); fb.disc(X, Y - 14, 4, C.ink); fb.disc(X, Y - 14, 2, C.skin); fb.rect(X - 3, Y - 18, 6, 2, C.umber); } }
    // money jumps the gap
    if (t >= B(12.5)) for (let i = 0; i < 5; i++) { const per = SEC.S6.spb * 2, u = (((t - B(12.5)) / per + i / 5) % 1 + 1) % 1; if (t - B(12.5) < u * per * .2) continue; coin(L[0] + 20 + (Q[0] - L[0] - 40) * u, 92 - 58 * 4 * u * (1 - u) * .9, Math.floor(t * 12) + i); }
    if (learned) { const s = '모바일뱅킹을 배웠다!', w = tw(s) + 26, k = eo(sg(dl, 0, .16)), Y = R(-22 + 30 * k); win(R(160 - w / 2), Y, w, 23); txt(s, R(160 - w / 2) + 13, Y + 5, C.white, C.ink, { n: dl * 460 }); }
    if (t >= B(12) - .12) { const k = eo(sg(t, B(12) - .12, B(12) + .12)), X = R(322 - 92 * k); win(X, 36, 86, 41); txt('속도', X + 9, 42, C.white, C.ink); const v = eo(sg(t, B(12) + .1, B(13))); fb.rect(X + 38, 45, 38, 7, C.ink); fb.rect(X + 39, 46, 36, 5, C.dslate); fb.rect(X + 39, 46, R(36 * v), 5, C.lime); fb.rect(X + 39, 46, R(36 * v), 1, C.white); if (t >= B(13) - .05) { const n = Math.max(0, PEOPLE - Math.floor(Math.max(0, t - B(13)) / (SEC.S6.spb * .5) + (t >= B(13) ? 1 : 0))); txt('줄서기', X + 9, 57, C.white, C.ink); txt(String(n), X + 62, 57, n ? C.white : C.yellow, C.ink); } }
    // four blocks fall for the next cut
    [[C.amber, C.yellow, C.orange], [C.red, C.pink, C.crimson], [C.blue, C.cyan, C.navy], [C.white, C.white, C.silver]].forEach(([c, hi, lo2], i) => { const tl = T1 - .60 + i * .15, u = sg(t, tl - .2, tl); if (u <= 0) return; const w = 60, h = 18, Y = R(-30 + (118 - i * 18 + 30) * u * u); fb.rect(160 - w / 2, Y, w, h, C.ink); fb.rect(161 - w / 2, Y + 1, w - 2, h - 2, c); fb.rect(161 - w / 2, Y + 1, w - 2, 2, hi); fb.rect(161 - w / 2, Y + h - 4, w - 2, 3, lo2); for (let k = 0; k < 4; k++) { fb.rect(160 - w / 2 + 6 + k * 13, Y - 3, 9, 4, C.ink); fb.rect(161 - w / 2 + 6 + k * 13, Y - 2, 7, 3, c); fb.rect(161 - w / 2 + 6 + k * 13, Y - 2, 7, 1, hi); } });
    if (d < .22) { for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (bayer8(x, y) > d / .22) fb.px(x, y, C.white); }
  }
  for (let i = 0; i < fb.d.length; i++) u32[i] = LUT.full[fb.d[i]];
  const ein = (t - T0) / .34; if (ein < 1) { const P = (255 << 24) | (0xea << 16) | (0xf3 << 8) | 0xf8; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const c = fb.d[y * W + x]; if (Math.hypot(x - 160, y - 70) < 18 && ein < .55) continue; if (bayer8(x, y) > ein * 1.15 - .1) u32[y * W + x] = P; } }
  lg.putImageData(img, 0, 0); g.imageSmoothingEnabled = false; g.drawImage(lo, 0, 0, W * 6, H * 6); g.imageSmoothingEnabled = true;
}
