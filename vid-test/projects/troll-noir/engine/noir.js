// 어둠 속 스틱맨: 뼈대, 조명, 글자, 시간 도구 (모든 회차 공용)
import { createCanvas } from '@napi-rs/canvas';
export const W = 1080, H = 1920, FPS = 30;
export const C = { white: '#F6F3F7', far: '#A9A6B4', line: '#07080B', red: '#FF2E2E', deep: '#8E1015', dim: '#8B8D98' };
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), lerp = (a, b, k) => a + (b - a) * k;
export const E = {
  lin: k => k, io: k => k * k * (3 - 2 * k), in: k => k * k, in3: k => k * k * k, out: k => 1 - (1 - k) ** 3,
  back: k => 1 + 2.6 * (k - 1) ** 3 + 1.6 * (k - 1) ** 2, spring: k => k >= 1 ? 1 : 1 - Math.exp(-6 * k) * Math.cos(11 * k),
};
export const prog = (t, a, b, e = E.io) => e(clamp((t - a) / (b - a)));
/** tw(t, 시작값, [[언제, 몇 초, 값, 이징], ...]) : 움직이고 멈추는 동작을 순서대로 */
export const tw = (t, v, ks) => { for (const [s, d, to, e = E.io] of ks) { if (t <= s) break; v = lerp(v, to, d ? e(clamp((t - s) / d)) : 1); } return v; };
export const rnd = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
export const hit = (t, at, dur = .5) => t < at || t > at + dur ? 0 : (1 - (t - at) / dur) ** 2;
const hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
export const mix = (a, b, k) => { const x = hex(a), y = hex(b); return '#' + x.map((v, i) => Math.round(lerp(v, y[i], clamp(k))).toString(16).padStart(2, '0')).join(''); };

// ── 자세 ─────────────────────────────────────────────
// 각도: 0 = 아래, + = 바라보는 쪽. 무릎은 뒤로(+), 팔꿈치는 앞으로(+) 접힌다. hn/hf = 가까운/먼 손이 짐을 붙드는 정도
const Z = { lean: 0, head: 0, ns: 0, ne: 0, fs: 0, fe: 0, nh: 0, nk: 0, fh: 0, fk: 0, y: 0, hn: 0, hf: 0 };
export const pose = p => ({ ...Z, ...p });
export const mixp = (a, b, k) => { const o = {}; for (const i in Z) o[i] = lerp(a[i], b[i], k); return o; };
export const act = (t, p, ks) => { const f = q => typeof q === 'function' ? q(t) : q; p = f(p); for (const [s, d, q, e = E.io] of ks) { if (t <= s) break; p = mixp(p, f(q), d ? e(clamp((t - s) / d)) : 1); } return p; };
export const P = {
  stand: pose({ lean: 1, head: 3, ns: 3, ne: 9, fs: -7, fe: 9, nh: 5, nk: 3, fh: -7, fk: 2 }),
  slump: pose({ lean: 13, head: 30, ns: -4, ne: 5, fs: -6, fe: 5, nh: 9, nk: 14, fh: -5, fk: 9 }),
  hold: pose({ lean: 1, head: 2, ns: 165, ne: 5, fs: 185, fe: 5, nh: 13, nk: 9, fh: -14, fk: 6, hn: 1, hf: 1 }),
  buckle: pose({ lean: 11, head: 22, ns: 165, ne: 5, fs: 185, fe: 5, nh: 56, nk: 84, fh: 2, fk: 74, hn: 1, hf: 1 }),
  kneel: pose({ lean: 20, head: 26, ns: 30, ne: 30, fs: 10, fe: 20, nh: 86, nk: 90, fh: -4, fk: 84 }),
  knees: pose({ lean: 50, head: 18, ns: 20, ne: -6, fs: 14, fe: -4, nh: 24, nk: 34, fh: 4, fk: 24 }),
  sit: pose({ lean: -16, head: 34, ns: -34, ne: 4, fs: -44, fe: 4, nh: 112, nk: 66, fh: 98, fk: 40 }),
  supine: pose({ lean: -87, head: 0, ns: -92, ne: 18, fs: -140, fe: 30, nh: 92, nk: 6, fh: 112, fk: 62 }),
  prone: pose({ lean: 88, head: -4, ns: 98, ne: -6, fs: 84, fe: 4, nh: -86, nk: 2, fh: -80, fk: 14 }),
  fours: pose({ lean: 70, head: 14, ns: 6, ne: 2, fs: -4, fe: 2, nh: 8, nk: 92, fh: -10, fk: 78 }),
  crouch: pose({ lean: 34, head: -14, ns: -50, ne: 12, fs: -58, fe: 12, nh: 62, nk: 96, fh: 44, fk: 92 }),
  leap: pose({ lean: 26, head: 6, ns: 160, ne: 4, fs: 172, fe: 4, nh: -14, nk: 8, fh: -26, fk: 20 }),
};
export const walk = (ph, a = 24, lean = 4) => { const s = Math.sin(ph), c = Math.cos(ph); return pose({ lean, head: 2, ns: -s * a * .8, ne: 14, fs: s * a * .8, fe: 14, nh: s * a, nk: 6 + 34 * Math.max(0, c), fh: -s * a, fk: 6 + 34 * Math.max(0, -c) }); };

const D = Math.PI / 180, L = { r: 46, torso: 136, ua: 76, fa: 74, th: 104, sh: 103, foot: 30 }, WD = { arm: 30, leg: 37, torso: 50 };
const at = (o, a, l) => [o[0] + Math.sin(a * D) * l, o[1] + Math.cos(a * D) * l];
function ik(s, h, bend) { let dx = h[0] - s[0], dy = h[1] - s[1], d = Math.hypot(dx, dy), m = L.ua + L.fa - 1; if (d > m) { dx *= m / d; dy *= m / d; d = m; h = [s[0] + dx, s[1] + dy]; } const a = Math.acos(clamp((L.ua ** 2 + d * d - L.fa ** 2) / (2 * L.ua * d), -1, 1)), b = Math.atan2(dx, dy) + a * bend; return [[s[0] + Math.sin(b) * L.ua, s[1] + Math.cos(b) * L.ua], h]; }
/** 관절 좌표 (지역 좌표, 바닥 = 0). free면 골반이 원점 */
export function joints(p, o = {}) {
  const hip = [0, 0], sh = [Math.sin(p.lean * D) * L.torso, -Math.cos(p.lean * D) * L.torso], na = p.lean + p.head;
  const head = [sh[0] + Math.sin(na * D) * (L.r + 12), sh[1] - Math.cos(na * D) * (L.r + 12)], ar = [lerp(sh[0], hip[0], .06), lerp(sh[1], hip[1], .06)];
  const kn = at(hip, p.nh, L.th), kf = at(hip, p.fh, L.th), an = at(kn, p.nh - p.nk, L.sh), af = at(kf, p.fh - p.fk, L.sh);
  const en = at(ar, p.ns, L.ua), ef = at(ar, p.fs, L.ua), wn = at(en, p.ns + p.ne, L.fa), wf = at(ef, p.fs + p.fe, L.fa);
  const J = { hip, sh, ar, head, kn, kf, an, af, en, ef, wn, wf, na };
  const low = o.free ? 0 : Math.max(an[1] + 19, af[1] + 19, kn[1] + 18, kf[1] + 18, hip[1] + 25, head[1] + L.r, wn[1] + 14, wf[1] + 14, sh[1] + 24);
  if (!o.free) for (const k in J) if (Array.isArray(J[k])) J[k] = [J[k][0], J[k][1] - low - p.y];
  J.ground = o.free ? 1e4 : -p.y;
  const g = (h, e, w, tg, b) => { if (w <= .001 || !tg) return [e, h]; const r = ik(J.ar, [lerp(h[0], tg[0], w), lerp(h[1], tg[1], w)], b); return w > .98 ? r : [[lerp(e[0], r[0][0], w), lerp(e[1], r[0][1], w)], [lerp(h[0], r[1][0], w), lerp(h[1], r[1][1], w)]]; };
  [J.en, J.wn] = g(J.wn, J.en, p.hn, o.gn, -1); [J.ef, J.wf] = g(J.wf, J.ef, p.hf, o.gf, 1);
  return J;
}
const seg = (c, pts) => { c.beginPath(); c.moveTo(...pts[0]); for (let i = 1; i < pts.length; i++) c.lineTo(...pts[i]); };
const stroke = (c, pts, w, col) => { seg(c, pts); c.lineWidth = w; c.strokeStyle = col; c.stroke(); };
const foot = (J, k, a) => { const f = clamp(1 - (J.ground - 19 - a[1]) / 46), dx = a[0] - k[0], dy = a[1] - k[1], d = Math.hypot(dx, dy) || 1; let u = [lerp(dy / d, 1, f), lerp(-dx / d, 0, f)]; const m = Math.hypot(...u) || 1; return [a[0] + u[0] / m * L.foot, a[1] + u[1] / m * L.foot]; };

/** 스틱맨 한 명. o = {x, y, s, dir, p, col, far, halo, haloA, eyes, mask, maskUp, hand, free, gn, gf(세계 좌표 손 목표)} */
export function figure(c, o) {
  const { x = 0, y = 0, s = 1, p, free = false, col = C.white, far = C.far, line = C.line, lw = 7 } = o, dir = Math.abs(o.dir ?? 1) < .12 ? .12 : (o.dir ?? 1);
  const loc = g => g && [(g[0] - x) / (s * dir), (g[1] - y) / s], J = joints(p, { free, gn: loc(o.gn), gf: loc(o.gf) });
  c.save(); c.translate(x, y); c.scale(s * dir, s); if (o.rot) c.rotate(o.rot); c.lineCap = 'round'; c.lineJoin = 'round'; if (o.alpha != null) c.globalAlpha *= o.alpha;
  const fn = foot(J, J.kn, J.an), ff = foot(J, J.kf, J.af), legN = [J.hip, J.kn, J.an, fn], legF = [J.hip, J.kf, J.af, ff], armN = [J.ar, J.en, J.wn], armF = [J.ar, J.ef, J.wf], tor = [J.hip, J.sh];
  const disc = (q, r, f) => { c.beginPath(); c.arc(q[0], q[1], r, 0, 7); c.fillStyle = f; c.fill(); };
  if (o.halo) { const A = c.globalAlpha; for (const [w, a] of [[34, .07], [22, .11], [12, .2]]) { c.globalAlpha = A * a * (o.haloA ?? 1); for (const [q, b] of [[legF, WD.leg], [armF, WD.arm], [legN, WD.leg], [tor, WD.torso], [armN, WD.arm]]) stroke(c, q, b + w + lw, o.halo); disc(J.head, L.r + w / 2 + lw / 2, o.halo); } c.globalAlpha = A; }
  let lit = col; if (!o.flat) { lit = c.createLinearGradient(0, J.head[1] - L.r, 0, free ? 220 : 0); lit.addColorStop(0, col); lit.addColorStop(1, mix(col, '#6E6C7A', .34)); }
  const g2 = lw * 2;
  stroke(c, armF, WD.arm + g2, line); stroke(c, armF, WD.arm, far); if (o.handF) o.handF(c, J.wf, J);
  stroke(c, legF, WD.leg + g2, line); stroke(c, legF, WD.leg, far);
  stroke(c, legN, WD.leg + g2, line); stroke(c, tor, WD.torso + g2, line); stroke(c, legN, WD.leg, lit); stroke(c, tor, WD.torso, lit);
  stroke(c, [J.sh, [lerp(J.sh[0], J.head[0], .5), lerp(J.sh[1], J.head[1], .5)]], 22, lit);
  disc(J.head, L.r + lw, line); disc(J.head, L.r, lit);
  if (o.mask) mask(c, J, o.maskUp || 0);
  if (o.eyes > .01) eyes(c, J.head[0] + 15, J.head[1] - 2, 1, o.eyes);
  if (o.hand) o.hand(c, J.wn, J);
  stroke(c, armN, WD.arm + g2, line); stroke(c, armN, WD.arm, lit);
  c.restore(); return { head: [x + J.head[0] * s * dir, y + J.head[1] * s], wn: [x + J.wn[0] * s * dir, y + J.wn[1] * s], wf: [x + J.wf[0] * s * dir, y + J.wf[1] * s] };
}
function mask(c, J, up) {      // 빨간 물안경 + 스노클: 화면에서 유일하게 색을 가진 물건
  const r = L.r; c.save(); c.translate(...J.head); c.rotate(J.na * D - up * 46 * D);
  c.save(); c.beginPath(); c.arc(0, 0, r, 0, 7); c.clip(); c.fillStyle = C.red; c.fillRect(-r, -13, 2 * r, 15); c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(-r, -1, 2 * r, 4); c.restore();
  const tube = [[r * .86, r * .74], [r * .2, r * 1.02], [-r * .3, r * .5], [-r * .34, -r * 1.55]];
  const tp = () => { c.beginPath(); c.moveTo(...tube[0]); c.bezierCurveTo(...tube[1], tube[2][0], tube[2][1] + 14, ...tube[2]); c.lineTo(...tube[3]); };
  if (up < .99) c.globalAlpha *= 1; tp(); c.lineWidth = 24; c.strokeStyle = C.line; c.stroke(); tp(); c.lineWidth = 12; c.strokeStyle = C.red; c.stroke(); stroke(c, [tube[3], [tube[3][0], tube[3][1] + 14]], 12, '#FFF');
  c.beginPath(); c.roundRect(r * .22, -25, r * .98, 40, 13); c.lineWidth = 14; c.strokeStyle = C.line; c.stroke(); c.fillStyle = '#14202B'; c.fill(); c.lineWidth = 8; c.strokeStyle = C.red; c.stroke();
  stroke(c, [[r * .5, -10], [r * .66, -16]], 6, 'rgba(255,255,255,.85)'); c.restore();
}
/** 붉은 실눈 두 개. look: 바라보는 방향, k: 뜬 정도 */
export function eyes(c, x, y, look, k, s = 1, glow = 1) {
  c.save(); c.translate(x, y); c.scale(s * (look < 0 ? -1 : 1), s); const A = c.globalAlpha;
  if (glow) { c.globalAlpha = A * .55 * k * glow; c.drawImage(GLOW.red, -62, -46, 124, 92); c.globalAlpha = A; }
  c.fillStyle = C.red; for (const m of [-1, 1]) { c.beginPath(); [[29, -12], [5, 1], [8, 8], [25, 5]].forEach(([u, v], i) => c[i ? 'lineTo' : 'moveTo'](2 + m * u, v * k)); c.closePath(); c.fill(); }
  c.fillStyle = '#FFC9C0'; for (const m of [-1, 1]) { c.beginPath(); c.ellipse(2 + m * 16, .5 * k, 4.5, 2.6 * k, m * -.4, 0, 7); c.fill(); } c.restore();
}
// ── 빛 ────────────────────────────────────────────────
const dot = (rgb, n = 256) => { const k = createCanvas(n, n), g = k.getContext('2d'), q = g.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2); for (let i = 0; i <= 10; i++) q.addColorStop(i / 10, `rgba(${rgb},${((1 - i / 10) ** 2.1).toFixed(3)})`); g.fillStyle = q; g.fillRect(0, 0, n, n); return k; };
export const GLOW = { white: dot('255,255,255'), cool: dot('150,185,235'), red: dot('255,40,40'), warm: dot('255,238,214'), black: dot('0,0,0') };
export const glow = (c, k, x, y, rx, ry, a) => { if (a <= .003) return; c.save(); c.globalAlpha *= a; c.globalCompositeOperation = k === 'black' ? 'source-over' : 'lighter'; c.drawImage(GLOW[k], x - rx, y - ry, rx * 2, ry * 2); c.restore(); };
/** 위에서 내려오는 빛기둥 (가장자리가 부드럽게 풀린다) */
const beam = r => { const n = 300, m = 400, k = createCanvas(n, m), g = k.getContext('2d'), d = g.createImageData(n, m); for (let y = 0; y < m; y++) { const v = y / m, w = (r + (1 - r) * v) * .78; for (let x = 0; x < n; x++) { const u = Math.abs(x / n * 2 - 1) / w, e = clamp((1.28 - u) / .5), a = e * e * (3 - 2 * e) * (1 - .62 * v) * (.72 + .28 * (1 - Math.min(1, u))) + (rnd(x * 1.3 + y * 7.1) - .5) * .012; d.data.set([255, 255, 255, clamp(a) * 255], (y * n + x) * 4); } } g.putImageData(d, 0, 0); return k; };
const BEAM = { narrow: beam(.2), wide: beam(.42) };
export function cone(c, x, top, bot, w1, a, kind = 'wide') { if (a <= .003) return; c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha *= a; const w = w1 / .78; c.drawImage(BEAM[kind], x - w, top, w * 2, bot - top); c.restore(); }
const noise = (() => { const k = createCanvas(270, 480), g = k.getContext('2d'), d = g.createImageData(270, 480); for (let i = 0; i < 270 * 480; i++) { const v = Math.floor(rnd(i * .37) * 255); d.data.set([v, v, v, 255], i * 4); } g.putImageData(d, 0, 0); return k; })();
const vig = (() => { const k = createCanvas(W, H), g = k.getContext('2d'), q = g.createRadialGradient(W / 2, H * .47, 420, W / 2, H * .47, 1180); q.addColorStop(0, 'rgba(0,0,0,0)'); q.addColorStop(1, 'rgba(0,0,0,.82)'); g.fillStyle = q; g.fillRect(0, 0, W, H); return k; })();
export const finish = (c, t) => { c.drawImage(vig, 0, 0); c.save(); c.globalAlpha = .022; c.globalCompositeOperation = 'overlay'; const n = Math.floor(t * 30); c.drawImage(noise, -rnd(n) * 200, -rnd(n + 9) * 200, W + 400, H + 400); c.restore(); };
// ── 글자 ──────────────────────────────────────────────
export function text(c, s, x, y, size, o = {}) { c.save(); c.globalAlpha *= o.a ?? 1; c.font = `${size}px ${o.f || 'P8'}`; c.textAlign = o.al || 'center'; c.textBaseline = 'middle'; if (o.ls) c.letterSpacing = o.ls + 'px'; if (o.glow) { c.shadowColor = o.glow; c.shadowBlur = o.gb || 26; } c.fillStyle = o.col || C.white; c.fillText(s, x, y); c.restore(); }
/** 위쪽 두 줄 문장. 줄 = [[글, 색], ...], 단어가 차례로 떠오른다 */
export function title(c, t, a, b, lines, { y = 300, size = 96, gap = 1.26, step = .16 } = {}) {
  if (t < a || t > b) return; const out = 1 - prog(t, b - .25, b); let n = 0;
  c.save(); glow(c, 'black', W / 2, y + size * .6, 620, 230, .55 * out);
  lines.forEach((ln, i) => { c.font = `${size}px P9`; const ws = ln.map(([s]) => c.measureText(s).width), tot = ws.reduce((p, q) => p + q, 0); let x = W / 2 - tot / 2;
    ln.forEach(([s, col], j) => { const k = prog(t, a + n * step, a + n * step + .3, E.out); n++; text(c, s, x, y + i * size * gap + (1 - k) * 18, size, { al: 'left', f: 'P9', col: col || C.white, a: k * out, glow: col ? 'rgba(255,46,46,.55)' : 'rgba(0,0,0,.6)', gb: col ? 30 : 12 }); x += ws[j]; }); });
  c.restore();
}
/** 흰 알약 대사. one = 안 읽음 숫자 */
export function pill(c, s, x, y, o = {}) {
  const { size = 46, k = 1, tail, one = 0, rot = 0, col = '#111318', bg = '#F6F4F7', a = 1 } = o; if (k <= 0 || a <= 0) return;
  const ls = s.split('\n'); c.save(); c.translate(x, y); c.rotate(rot); c.scale(k, k); c.globalAlpha *= a; c.font = `${size}px P8`; const w = Math.max(...ls.map(q => c.measureText(q).width)) + size * 1.15, h = ls.length * size * 1.24 + size * .62;
  c.beginPath(); c.roundRect(-w / 2, -h / 2, w, h, Math.min(h / 2, size * .85)); if (tail) { const [tx, ty] = tail, sg = Math.sign(ty) || 1; c.moveTo(clamp(tx, -w / 2 + 40, w / 2 - 70) - 14, sg * (h / 2 - 3)); c.lineTo(tx, sg * (h / 2 + 34)); c.lineTo(clamp(tx, -w / 2 + 40, w / 2 - 70) + 26, sg * (h / 2 - 3)); }
  c.fillStyle = bg; c.shadowColor = 'rgba(0,0,0,.55)'; c.shadowBlur = 18; c.shadowOffsetY = 6; c.fill(); c.shadowColor = 'transparent';
  ls.forEach((q, i) => text(c, q, 0, (i - (ls.length - 1) / 2) * size * 1.24 + 2, size, { col })); if (one > .02) text(c, '1', -w / 2 - size * .55, size * .2, size * 1.1 * one, { col: C.red, f: 'P9', glow: 'rgba(255,46,46,.7)', gb: 14 }); c.restore();
}
