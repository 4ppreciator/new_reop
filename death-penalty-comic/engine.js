// 서명하시겠습니까 (comic history cut) · engine: paper, type, puppets, paper props, the printed map.
// Adapted from the Lemo-Opuscar Comic History Cartoon demo (CC BY-NC 4.0): rig (FK + two-bone IK), paper patches, bubbles, tags.
export const W = 1920, H = 1080;
export const C = {
  paper: '#F1E8D2', ink: '#2B2219', pro: '#6E8FCF', con: '#A0739F', proP: '#5876B8', conP: '#87588A',
  sea: '#A6CCD3', red: '#C8463A', brass: '#D9B158', caption: '#F5E9C4', table: '#7B6A57', grey: '#C6CAD0',
  sand: '#E2B85A', sage: '#B9B48A', brick: '#D9705F', ochre: '#D99A5B', state: '#3A3532',
};
export const FONT = { bub: 'Jua', cap: '"Gowun Dodum"', name: '"Nanum Myeongjo"', num: '"Old Standard TT"' };

// ---------------------------------------------------------------- maths
export const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), lerp = (a, b, u) => a + (b - a) * u;
export const EASE = {
  lin: u => u, io: u => u < .5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2, o: u => 1 - Math.pow(1 - u, 3), i: u => u * u * u,
  back: u => { const c = 1.7; return 1 + (c + 1) * Math.pow(u - 1, 3) + c * Math.pow(u - 1, 2); },
  el: u => u >= 1 ? 1 : 1 - Math.exp(-5.5 * u) * Math.cos(u * Math.PI * 3.1),
};
export function K(t, keys) {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) {
    const [t1, v1, e] = keys[i];
    if (t <= t1) {
      const [t0, v0] = keys[i - 1], u = EASE[e || 'io'](clamp((t - t0) / Math.max(t1 - t0, 1e-6), 0, 1));
      return Array.isArray(v0) ? v0.map((a, j) => lerp(a, v1[j], u)) : lerp(v0, v1, u);
    }
  }
  return keys[keys.length - 1][1];
}
export const wob = (t, t0, amp, f = 5, d = 7) => t < t0 ? 0 : amp * Math.exp(-(t - t0) * d) * Math.sin(2 * Math.PI * f * (t - t0));
export const popIn = (t, t0, d = 0.17) => t < t0 ? 0 : t - t0 < d ? EASE.el((t - t0) / d) : 1;
export function hash(n) { n = (n ^ 61) ^ (n >>> 16); n = (n + (n << 3)) | 0; n ^= n >>> 4; n = Math.imul(n, 0x27d4eb2d); n ^= n >>> 15; return (n >>> 0) / 4294967296; }
export function rng(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
export const D2R = Math.PI / 180;
export const twos = t => Math.floor(t * 12 + 1e-6) / 12;
export function canvas(w, h) { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; }
export const len = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
export const angOf = (a, b) => Math.atan2(b[1] - a[1], b[0] - a[0]);
export function shake(t, t0, amp, f = 15, d = 11) {
  if (t < t0) return [0, 0, 0];
  const u = t - t0, e = Math.exp(-u * d);
  return [-amp * .45 * e * Math.sin(2 * Math.PI * (f - 4) * u + 1), amp * e * Math.sin(2 * Math.PI * f * u), amp * .022 * e * Math.sin(2 * Math.PI * 9 * u)];
}

// ---------------------------------------------------------------- paper
export function makePaper(w, h, seed) {
  const c = canvas(w, h), g = c.getContext('2d'), r = rng(seed);
  g.fillStyle = '#808080'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 900 * w * h / (W * H); i++) {
    const x = r() * w, y = r() * h, rad = 20 + r() * 150, v = r() < .5 ? 0 : 255;
    const gr = g.createRadialGradient(x, y, 0, x, y, rad);
    gr.addColorStop(0, `rgba(${v},${v},${v},${0.03 + r() * 0.03})`); gr.addColorStop(1, `rgba(${v},${v},${v},0)`);
    g.fillStyle = gr; g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
  for (let i = 0; i < 6000 * w * h / (W * H); i++) {
    const x = r() * w, y = r() * h, a = r() * Math.PI * 2, l = 4 + r() * 20, v = r() < .55 ? 40 : 230;
    g.strokeStyle = `rgba(${v},${v},${v},${0.04 + r() * 0.07})`; g.lineWidth = 0.6 + r() * 0.9;
    g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a + 1) * l * .5, y + Math.sin(a + 1) * l * .5, x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
  }
  const d = g.getImageData(0, 0, w, h), p = d.data;
  for (let i = 0; i < p.length; i += 4) { const n = (r() - .5) * 22; p[i] += n; p[i + 1] += n; p[i + 2] += n; }
  g.putImageData(d, 0, 0);
  return c;
}
export const TEX = {};
export function overlayPaper(g, a = .55, x = 0, y = 0, w = W, h = H) {
  g.save(); g.globalCompositeOperation = 'overlay'; g.globalAlpha = a; g.drawImage(TEX.paper, x, y, w, h); g.restore();
}

// ---------------------------------------------------------------- type (numbers in Old Standard lining figures)
const NUM_RE = /\d+(?:[.,·–]\d+)*%?/g;
function numFont(base) {
  const m = base.match(/(\d+(?:\.\d+)?)px\s+(.+)$/); if (!m) return base;
  const bold = /Jua|800|bold/.test(base);
  return `${bold ? '700 ' : ''}${Math.round(+m[1] * 0.95)}px ${FONT.num}`;
}
function runs(text) { const out = []; let i = 0; for (const m of text.matchAll(NUM_RE)) { if (m.index > i) out.push([text.slice(i, m.index), 0]); out.push([m[0], 1]); i = m.index + m[0].length; } if (i < text.length) out.push([text.slice(i), 0]); return out; }
export function measure(g, text, base) { const nf = numFont(base); let w = 0; for (const [t, n] of runs(text)) { g.font = n ? nf : base; w += g.measureText(t).width; } g.font = base; return w; }
export function text(g, s, x, y, base, align = 'left') {
  const nf = numFont(base), w = measure(g, s, base), a0 = g.textAlign;
  let cx = align === 'center' ? x - w / 2 : align === 'right' ? x - w : x;
  g.textAlign = 'left';
  for (const [t, n] of runs(s)) { g.font = n ? nf : base; g.fillText(t, cx, y); cx += g.measureText(t).width; }
  g.font = base; g.textAlign = a0; return w;
}
export function spaced(g, s, x, y, sp, align = 'center') {
  const ch = [...s], w = ch.map(c => g.measureText(c).width), tot = w.reduce((a, b) => a + b, 0) + sp * (ch.length - 1);
  let cx = align === 'center' ? x - tot / 2 : align === 'right' ? x - tot : x; const a0 = g.textAlign; g.textAlign = 'left';
  ch.forEach((c, i) => { g.fillText(c, cx, y); cx += w[i] + sp; }); g.textAlign = a0;
  return tot;
}
export const SH = (g, on, k = 1) => { if (on) { g.shadowColor = 'rgba(30,20,10,.38)'; g.shadowBlur = 10 * k; g.shadowOffsetX = 5 * k; g.shadowOffsetY = 8 * k; } else { g.shadowColor = 'transparent'; g.shadowBlur = 0; g.shadowOffsetX = 0; g.shadowOffsetY = 0; } };
// height is shadow: lift 0 = glued, 1 = held up
export function lift(g, h, z = 1) {
  g.shadowColor = `rgba(30,20,10,${0.45 - 0.15 * h})`; g.shadowBlur = (3 + 30 * h) * z; g.shadowOffsetX = (3 + 30 * h) * z; g.shadowOffsetY = (4 + 42 * h) * z;
}

// ---------------------------------------------------------------- part images and the rig
export const IMG = {}; export let IDX = null;
export function setIndex(i) { IDX = i; }
export function put(g, sheet, id, pv, at, rotRad, s, flip = false) {
  const m = IDX[sheet].parts[id], im = IMG[`${sheet}_${id}`], up = IDX[sheet].scale;
  g.save(); g.translate(at[0], at[1]); g.rotate(rotRad); g.scale(s / up * (flip ? -1 : 1), s / up);
  g.drawImage(im, -(pv[0] * up - m.x), -(pv[1] * up - m.y));
  g.restore();
}
function follow(pv, q, at, rotRad, s) {
  const dx = (q[0] - pv[0]) * s, dy = (q[1] - pv[1]) * s, c = Math.cos(rotRad), sn = Math.sin(rotRad);
  return [at[0] + dx * c - dy * sn, at[1] + dx * sn + dy * c];
}
function ik(S, Tg, L1, L2, bend) {
  const d = clamp(len(S, Tg), Math.abs(L1 - L2) + 1, L1 + L2 - 0.5), a = angOf(S, Tg);
  const th = a + bend * Math.acos(clamp((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1));
  const E = [S[0] + L1 * Math.cos(th), S[1] + L1 * Math.sin(th)], Hh = [S[0] + d * Math.cos(a), S[1] + d * Math.sin(a)];
  return { E, H: Hh, ua: th, fa: angOf(E, Hh) };
}
// sheet px (1x). heads: [part, chinX, chinY]; acc: hat or scarf, anchored on the head top (hat) or the neck (scarf)
export const RIG = {
  pro: {
    torso: 4, neck: [583, 380], sh: { L: [500, 415.6], R: [675.8, 415.6] }, hip: { L: [491, 682.3], R: [679, 682.7] },
    uarm: { L: { id: 5, p: [335, 419.5], e: [270, 541.1] }, R: { id: 6, p: [840.3, 423.2], e: [906.7, 542.6] } },
    farm: { L: { id: 8, p: [257.3, 612.4], h: [251, 772] }, R: { id: 9, p: [916.7, 613], h: [913, 772] } },
    leg: { L: { id: 10, p: [483.1, 754.3], f: [455, 1010] }, R: { id: 11, p: [689.6, 755.4], f: [712, 1010] } },
    heads: { n: [3, 186.8, 316.8], angry: [1, 544.6, 316.7], fluster: [2, 902.4, 317], think: [0, 1260.7, 316.6] }, headH: 303,
    hat: { id: 7, p: [1189, 628], at: 0.33 },
  },
  con: {
    torso: 4, neck: [584, 374], sh: { L: [500.5, 413.1], R: [674.9, 413.3] }, hip: { L: [488.5, 683.2], R: [690.4, 683.8] },
    uarm: { L: { id: 5, p: [335.3, 416.1], e: [270, 538.4] }, R: { id: 6, p: [840.6, 419.7], e: [907.7, 540.1] } },
    farm: { L: { id: 8, p: [258.4, 608.5], h: [252, 772] }, R: { id: 9, p: [918.4, 610], h: [914, 772] } },
    leg: { L: { id: 10, p: [483.4, 751.2], f: [455, 1010] }, R: { id: 11, p: [689.2, 750.6], f: [712, 1010] } },
    heads: { n: [3, 188.4, 314.8], angry: [0, 544, 314.9], fluster: [1, 901.8, 314.9], think: [2, 1259.4, 317.1] }, headH: 302,
    scarf: { id: 7, p: [1177, 482] },
  },
  state: {
    torso: 4, neck: [577, 345], sh: { L: [503.9, 403.1], R: [655.8, 403.6] }, hip: { L: [494.1, 803.1], R: [666.2, 803.3] },
    uarm: { L: { id: 5, p: [355.9, 388.5], e: [288.2, 507] }, R: { id: 6, p: [798.9, 388.7], e: [866.3, 507.5] } },
    farm: { L: { id: 8, p: [280.1, 569.3], h: [276, 752] }, R: { id: 9, p: [876, 569.5], h: [880, 752] } },
    leg: { L: { id: 10, p: [483.6, 852.2], f: [470, 1050] }, R: { id: 11, p: [675.2, 852.4], f: [690, 1050] } },
    heads: { n: [1, 188.7, 297.8], troubled: [2, 543.9, 297.8], nervous: [0, 900.6, 297.8], closed: [3, 1256.7, 298.1] }, headH: 286,
    hat: { id: 7, p: [1166, 706], at: 0.22 },
  },
  citizen: {
    torso: 2, neck: [565, 350], sh: { L: [471, 407.5], R: [652.5, 407.5] }, hip: { L: [467.5, 622.5], R: [643.5, 622.5] },
    uarm: { L: { id: 3, p: [343.5, 358.5], e: [292.5, 488] }, R: { id: 4, p: [771, 358.5], e: [815, 488] } },
    farm: { L: { id: 6, p: [289, 536], h: [232, 672] }, R: { id: 7, p: [819, 536], h: [860, 688] } },
    leg: { L: { id: 9, p: [468.5, 685], f: [440, 975] }, R: { id: 8, p: [642.5, 684], f: [680, 975] } },
    heads: { n: [0, 561.3, 296.2], wow: [1, 1203.8, 301.2], worried: [5, 1202.7, 627.1], resolve: [10, 1203, 953] }, headH: 288,
  },
};
// props from sheet-props: [part, grip point (sheet px), natural angle of the "up" axis]
export const PROP = {
  gavel: { id: 0, grip: [1580, 330] }, pen: { id: 1, grip: [1075, 175] }, scissorsA: { id: 2, grip: [239, 193.6] }, stamp: { id: 3, grip: [728, 120] },
  scissorsB: { id: 4, grip: [421.8, 210.6] }, bubbleA: { id: 5, grip: [1004, 560] }, pinPlum: { id: 6, grip: [345, 565] }, pinCream: { id: 7, grip: [223, 565] },
  pinNavy: { id: 8, grip: [465, 565] }, bubbleB: { id: 9, grip: [1440, 570] }, magnifier: { id: 10, grip: [600, 880] }, lantern: { id: 11, grip: [153, 562] },
  brush: { id: 12, grip: [432, 660] }, cloudA: { id: 13, grip: [1054, 810] }, cloudB: { id: 14, grip: [1321, 815] },
};
export function prop(g, name, at, rot = 0, s = .5, o = {}) {
  const P = PROP[name];
  g.save(); if (o.h != null) lift(g, o.h, o.z || 1);
  put(g, 'props', P.id, o.pv || P.grip, at, rot, s, o.flip);
  g.restore();
}
// a pose: { at:[x,y] (neck), s, rot, head, headRot, pop, leg:{L,R} (deg, 90 = straight down), hand:{L,R} (world), bend:{L,R}, hat:[dx,dy,rot], hold:{R:{name,rot,s}} }
export function drawPuppet(g, key, pose) {
  const R = RIG[key], s = pose.s, tr = (pose.rot || 0) * D2R, at = pose.at;
  const Tf = q => follow(R.neck, q, at, tr, s);
  for (const side of ['L', 'R']) { const Lg = R.leg[side], hp = Tf(R.hip[side]); put(g, key, Lg.id, Lg.p, hp, pose.leg[side] * D2R - angOf(Lg.p, Lg.f), s); }
  const arms = {};
  for (const side of ['L', 'R']) {
    const U = R.uarm[side], F = R.farm[side], S = Tf(R.sh[side]);
    arms[side] = { U, F, S, sol: ik(S, pose.hand[side], len(U.p, U.e) * s, len(F.p, F.h) * s, pose.bend[side]) };
  }
  for (const side of ['L', 'R']) { const a = arms[side]; put(g, key, a.U.id, a.U.p, a.S, a.sol.ua - angOf(a.U.p, a.U.e), s); }
  put(g, key, R.torso, R.neck, at, tr, s);
  if (R.scarf) put(g, key, R.scarf.id, R.scarf.p, Tf([R.neck[0], R.neck[1] + 6]), tr, s);
  const hd = R.heads[pose.head] || R.heads.n, hr = tr + (pose.headRot || 0) * D2R, hs = s * (pose.pop || 1);
  put(g, key, hd[0], [hd[1], hd[2]], at, hr, hs);
  if (R.hat && !pose.noHat) {
    const top = follow([hd[1], hd[2]], [hd[1], hd[2] - R.headH * (1 - R.hat.at)], at, hr, hs), hh = pose.hat || [0, 0, 0];
    put(g, key, R.hat.id, R.hat.p, [top[0] + hh[0], top[1] + hh[1]], hr + (hh[2] || 0) * D2R, hs);
  }
  for (const side of ['L', 'R']) {
    const a = arms[side];
    put(g, key, a.F.id, a.F.p, a.sol.E, a.sol.fa - angOf(a.F.p, a.F.h), s);
    const hold = pose.hold && pose.hold[side];
    if (hold) prop(g, hold.name, a.sol.H, a.sol.fa - Math.PI / 2 + (hold.rot || 0) * D2R, s * (hold.s || 1));
  }
  return { hand: { L: arms.L.sol.H, R: arms.R.sol.H }, head: at, top: follow([hd[1], hd[2]], [hd[1], hd[2] - R.headH], at, hr, hs) };
}
// rest geometry, in sheet px relative to the neck (used by the act system)
export function restHands(key) {
  const R = RIG[key], out = {};
  for (const side of ['L', 'R']) {
    const U = R.uarm[side], F = R.farm[side], L = len(U.p, U.e) + len(F.p, F.h), S = R.sh[side];
    out[side] = [S[0] - R.neck[0] + (side === 'L' ? -1 : 1) * L * 0.2, S[1] - R.neck[1] + L * 0.95];
  }
  return out;
}

// ---------------------------------------------------------------- paper widgets
export function cardPath(g, path, fill, w = 7) { g.lineJoin = 'round'; g.lineWidth = w; g.strokeStyle = C.paper; g.stroke(path); g.fillStyle = fill; g.fill(path); }
export function puff(g, x, y, k) {
  if (k <= 0.001) return;
  g.save(); g.translate(x, y); g.scale(k, k);
  const b = new Path2D(); [[-18, 4, 16], [0, -8, 20], [20, 2, 15], [4, 10, 15]].forEach(([cx, cy, r]) => { b.moveTo(cx + r, cy); b.arc(cx, cy, r, 0, Math.PI * 2); });
  g.shadowColor = 'rgba(30,20,10,.35)'; g.shadowBlur = 6; g.shadowOffsetX = 3; g.shadowOffsetY = 5;
  g.fillStyle = '#FBF6EA'; g.fill(b); g.restore();
}
// speech balloon: short Korean line in Jua; spiky = a shout. tail: world point near the mouth
export function bubble(g, lines, x, y, tail, k, spiky, size = 54) {
  if (k <= 0.001) return;
  lines = Array.isArray(lines) ? lines : [lines];
  g.save();
  const f = `${size}px ${FONT.bub}`;
  const tw = Math.max(...lines.map(l => measure(g, l, f)));
  const lh = size * 1.18, w = tw + size * 1.4, h = lh * lines.length + size * 0.95;
  g.translate(x, y); g.rotate(-1.5 * D2R); g.scale(k, k);
  const b = new Path2D(), tx = (tail[0] - x) / k, ty = (tail[1] - y) / k;
  if (spiky) {
    const n = 18, r = rng(3);
    for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2, rr = (i % 2 ? 1.0 : 1.16) + (r() - .5) * .04; const px = Math.cos(a) * w * .56 * rr, py = Math.sin(a) * h * .66 * rr; i ? b.lineTo(px, py) : b.moveTo(px, py); }
    b.closePath();
    const base = Math.atan2(ty, tx), bx = Math.cos(base) * w * .45, by = Math.sin(base) * h * .5;
    const wd = new Path2D(); wd.moveTo(bx - 18 * Math.sin(base), by + 18 * Math.cos(base)); wd.lineTo(tx, ty); wd.lineTo(bx + 18 * Math.sin(base), by - 18 * Math.cos(base)); wd.closePath(); b.addPath(wd);
  } else {
    const rr = Math.min(50, h / 2), side = tx > 0 ? 1 : -1, tx0 = side > 0 ? Math.min(w / 2 - 110, 40) : Math.max(-w / 2 + 40, -110), tx1 = tx0 + 64;
    b.moveTo(-w / 2 + rr, -h / 2); b.lineTo(w / 2 - rr, -h / 2); b.quadraticCurveTo(w / 2, -h / 2, w / 2, 0); b.quadraticCurveTo(w / 2, h / 2, w / 2 - rr, h / 2);
    if (ty > 0) { b.lineTo(tx1, h / 2); b.lineTo(tx, ty); b.lineTo(tx0, h / 2); }
    b.lineTo(-w / 2 + rr, h / 2); b.quadraticCurveTo(-w / 2, h / 2, -w / 2, 0); b.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + rr, -h / 2); b.closePath();
  }
  g.shadowColor = 'rgba(30,20,10,.38)'; g.shadowBlur = 12; g.shadowOffsetX = 6; g.shadowOffsetY = 9;
  g.fillStyle = '#FBF6EA'; g.fill(b); g.shadowColor = 'transparent';
  g.lineWidth = 4; g.strokeStyle = C.ink; g.lineJoin = 'round'; g.stroke(b);
  g.fillStyle = C.ink; g.textBaseline = 'middle';
  lines.forEach((l, i) => text(g, l, 0, (i - (lines.length - 1) / 2) * lh + 3, f, 'center'));
  g.restore();
}
// a printed slip with tape: text in the engraved serif
export function slip(g, s, x, y, rot, k, o = {}) {
  if (k <= 0.001) return;
  const size = o.size || 34, f = `800 ${size}px ${FONT.name}`;
  const lines = Array.isArray(s) ? s : [s];
  const w = Math.max(...lines.map(l => measure(g, l, f))) + size * 1.4, lh = size * 1.35, h = lh * lines.length + size * .7;
  g.save(); g.translate(x, y); g.rotate(rot * D2R); g.scale(k, k);
  lift(g, o.h || 0); g.fillStyle = o.bg || '#F3EAD6'; g.fillRect(-w / 2, -h / 2, w, h); SH(g, false);
  if (o.frame !== false) { g.strokeStyle = o.ink || C.ink; g.lineWidth = 2; g.strokeRect(-w / 2 + 7, -h / 2 + 7, w - 14, h - 14); }
  g.fillStyle = o.ink || C.ink; g.textBaseline = 'middle';
  lines.forEach((l, i) => text(g, l, 0, (i - (lines.length - 1) / 2) * lh + 2, f, 'center'));
  if (o.tape !== false) { g.fillStyle = 'rgba(222,205,165,.92)'; [[-w / 2 - 6, -h / 2 - 4, -12], [w / 2 - 34, -h / 2 - 6, 10]].forEach(([tx, ty, ta]) => { g.save(); g.translate(tx + 20, ty + 10); g.rotate(ta * D2R); g.fillRect(-22, -11, 44, 22); g.restore(); }); }
  g.restore();
  return [w * k, h * k];
}
// a year / figure tag pasted at a panel corner
export function tag(g, big, line, x, y, k, o = {}) {
  if (k <= 0.001) return;
  const bf = `700 ${o.size || 62}px ${FONT.num}`, lf = `800 26px ${FONT.name}`;
  g.save();
  const bw = measure(g, big, bf), lw = line ? measure(g, line, lf) : 0, w = Math.max(220, lw + 56, bw + 58), h = line ? 136 : 104;
  g.translate(x, lerp(y - 200, y, EASE.back(k))); g.rotate(lerp(-9, o.rot ?? -1.4, EASE.o(k)) * D2R);
  g.shadowColor = 'rgba(30,20,10,.32)'; g.shadowBlur = 8; g.shadowOffsetX = 3; g.shadowOffsetY = 5;
  g.fillStyle = '#F3EAD6'; g.fillRect(0, 0, w, h); SH(g, false);
  g.strokeStyle = C.ink; g.lineWidth = 2; g.strokeRect(9, 9, w - 18, h - 18); g.lineWidth = 1; g.strokeRect(14, 14, w - 28, h - 28);
  g.fillStyle = o.color || C.ink; g.textBaseline = 'alphabetic';
  text(g, big, 28, 80, bf);
  g.strokeStyle = 'rgba(43,34,25,.55)'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(30, 90); g.lineTo(28 + bw, 90); g.stroke();
  if (line) { g.fillStyle = '#5A4A3A'; text(g, line, 30, 118, lf); }
  g.restore();
}
// ink impact ticks around a slap
export function ticks(g, t, t0, c, sc = 1) {
  const u = (twos(t) - t0) / 0.25; if (u < 0 || u > 1) return;
  const r = rng(5);
  g.save(); g.strokeStyle = C.ink; g.lineCap = 'round'; g.lineWidth = 6;
  for (let i = 0; i < 9; i++) {
    const a = -Math.PI * 0.95 + i / 8 * Math.PI * 1.9 + (r() - .5) * .2, l = 34 * (1 - u * .5), ex = 150 * sc * (1 + u * .35), ey = 120 * sc * (1 + u * .35);
    g.beginPath(); g.moveTo(c[0] + Math.cos(a) * ex, c[1] + Math.sin(a) * ey); g.lineTo(c[0] + Math.cos(a) * (ex + l), c[1] + Math.sin(a) * (ey + l)); g.stroke();
  }
  g.restore();
}
export function flecks(g, t, t0, c, cols, n = 14, sc = 1) {
  const tt = t - t0; if (tt < 0 || tt > 0.75) return;
  const r = rng(19 + Math.round(t0 * 10));
  for (let i = 0; i < n; i++) {
    const a = r() * Math.PI * 2, v = (260 + r() * 320) * sc, spin = (r() - .5) * 18, sz = (7 + r() * 9) * sc, col = cols[Math.floor(r() * cols.length)];
    const x = c[0] + Math.cos(a) * (95 * sc + v * tt), y = c[1] + Math.sin(a) * (110 * sc + v * tt) + 700 * tt * tt;
    const k = 1 - clamp((tt - 0.5) / 0.25, 0, 1);
    g.save(); g.translate(x, y); g.rotate(spin * tt); g.scale(k, k);
    g.fillStyle = col; g.shadowColor = 'rgba(30,20,10,.35)'; g.shadowBlur = 3; g.shadowOffsetX = 2; g.shadowOffsetY = 3;
    g.beginPath(); g.moveTo(-sz, -sz * .4); g.lineTo(sz * .8, -sz * .6); g.lineTo(sz * .2, sz * .7); g.closePath(); g.fill(); g.restore();
  }
}
// a red rubber-stamp impression (rough ink), cached per text
const STAMPS = {};
export function stampMark(g, s, x, y, rot, k, o = {}) {
  if (k <= 0.001) return;
  const col = o.color || '#B8322A', size = o.size || 60, key = s + col + size;
  if (!STAMPS[key]) {
    const f = `800 ${size}px ${FONT.name}`, tmp = canvas(10, 10).getContext('2d'); const tw = measure(tmp, s, f);
    const w = tw + size * 1.1, h = size * 1.75, sc = canvas(w + 20, h + 20), q = sc.getContext('2d');
    q.translate(10, 10); q.strokeStyle = col; q.lineWidth = 6; q.strokeRect(5, 5, w - 10, h - 10); q.lineWidth = 2; q.strokeRect(13, 13, w - 26, h - 26);
    q.fillStyle = col; q.textBaseline = 'middle'; text(q, s, w / 2, h / 2 + 3, f, 'center');
    q.setTransform(1, 0, 0, 1, 0, 0); q.globalCompositeOperation = 'destination-out'; const r = rng(77 + s.length);
    for (let i = 0; i < (w * h) / 40; i++) { q.fillStyle = `rgba(0,0,0,${.3 + r() * .7})`; q.fillRect(r() * sc.width, r() * sc.height, 1 + r() * 3, 1 + r() * 2); }
    STAMPS[key] = sc;
  }
  const sc = STAMPS[key];
  g.save(); g.translate(x, y); g.rotate(rot * D2R); g.scale(k, k); g.globalAlpha = .92; g.drawImage(sc, -sc.width / 2, -sc.height / 2); g.restore();
}
// the order document (집행 명령서): printed form with a blank signature line
export function orderDoc(g, x, y, s, rot, o = {}) {
  const w = 520, h = 680;
  g.save(); g.translate(x, y); g.rotate(rot * D2R); g.scale(s, s);
  lift(g, o.h || 0); g.fillStyle = '#FBF6EA'; g.fillRect(-w / 2, -h / 2, w, h); SH(g, false);
  g.save(); g.beginPath(); g.rect(-w / 2, -h / 2, w, h); g.clip(); g.globalCompositeOperation = 'multiply'; g.globalAlpha = .22; g.drawImage(TEX.paper, -w / 2 - 300, -h / 2 - 200); g.restore();
  g.strokeStyle = C.ink; g.lineWidth = 2.5; g.strokeRect(-w / 2 + 18, -h / 2 + 18, w - 36, h - 36); g.lineWidth = 1; g.strokeRect(-w / 2 + 25, -h / 2 + 25, w - 50, h - 50);
  g.fillStyle = C.ink; g.textBaseline = 'middle'; g.font = `800 46px ${FONT.name}`; spaced(g, '집행 명령서', 0, -h / 2 + 92, 10);
  g.strokeStyle = 'rgba(43,34,25,.6)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(-w / 2 + 60, -h / 2 + 135); g.lineTo(w / 2 - 60, -h / 2 + 135); g.stroke();
  const r = rng(5);
  for (let i = 0; i < 9; i++) { const yy = -h / 2 + 180 + i * 34, ww = (i === 8 ? .45 : .8 + r() * .15) * (w - 120); g.fillStyle = 'rgba(43,34,25,.55)'; g.fillRect(-w / 2 + 60, yy, ww, 9); }
  g.fillStyle = 'rgba(43,34,25,.4)'; g.font = `800 20px ${FONT.name}`; g.textAlign = 'center'; g.fillText('※ 영상을 위한 가상의 서류입니다', 0, h / 2 - 150);
  // the signature line
  g.fillStyle = C.ink; g.font = `800 30px ${FONT.name}`; g.textAlign = 'left'; g.fillText('서명', -w / 2 + 64, h / 2 - 86);
  const sx0 = -w / 2 + 150, sx1 = w / 2 - 60, sy = h / 2 - 76;
  if (o.glow) { g.fillStyle = `rgba(200,70,58,${.22 * o.glow})`; g.fillRect(sx0 - 10, sy - 50, sx1 - sx0 + 20, 64); }
  g.strokeStyle = o.glow ? `rgb(${Math.round(lerp(43, 200, o.glow))},${Math.round(lerp(34, 70, o.glow))},${Math.round(lerp(25, 58, o.glow))})` : C.ink; g.lineWidth = 3; g.beginPath(); g.moveTo(sx0, sy); g.lineTo(sx1, sy); g.stroke();
  g.restore();
  // signature line in world coords (for the pen to aim at)
  const c = Math.cos(rot * D2R), sn = Math.sin(rot * D2R), P = (px, py) => [x + (px * c - py * sn) * s, y + (px * sn + py * c) * s];
  return { sig: [P(sx0, sy), P(sx1, sy)] };
}
export function vignette(g, a = .22) {
  g.setTransform(1, 0, 0, 1, 0, 0);
  const v = g.createRadialGradient(W * .5, H * .46, H * .38, W * .5, H * .5, H * 1.05);
  v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, `rgba(40,25,10,${a})`);
  g.fillStyle = v; g.fillRect(0, 0, W, H);
}
// scissors from the prop sheet: two halves about the pivot, open in radians
export function scissors(g, at, ang, open, s = .5) {
  g.save(); lift(g, .5);
  put(g, 'props', PROP.scissorsA.id, PROP.scissorsA.grip, at, ang - .55 + open / 2, s);
  put(g, 'props', PROP.scissorsB.id, PROP.scissorsB.grip, at, ang + .35 - open / 2, s);
  g.restore();
}
