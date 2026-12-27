// 트롤 #01 조별과제 잠수범. 한 장소, 한 비유: 과제 = 넷이 떠받치는 돌판, 잠수 = 바닥 밑
import { createCanvas } from '@napi-rs/canvas';
import { W, H, C, E, P, act, tw, prog, hit, rnd, clamp, lerp, mix, mixp, pose, walk, figure, eyes, glow, cone, finish, text, title, pill, GLOW } from '../engine/noir.js';
export const DUR = 41.4;
export const B = n => .3 + .6 * n;                       // 100 BPM, 첫 박 = 돌판이 떨어지는 순간
const SX = [-330, -110, 110, 330], HOLD = 478, DOCK = 560, SW = 900, SH = 380;
let M = null;                                            // 음악판이 넘겨주는 박자 정보 (없으면 원래대로)
const T0 = 30, T5 = 35;                                  // 침묵 5초
export const blur = t => (t < .5 || (t > 6.7 && t < 7.4) || (t > 19.6 && t < 20.2) || (t > 32.9 && t < 33.5) || (t > 35.3 && t < 35.9)) ? 5 : 1;

// ── 카메라: 가운데 x, 수면의 화면 높이, 배율 ──
const cam = t => {
  const e = E.io; const k = { x: tw(t, 0, [[2.5, 1, 262, e], [6.7, .8, 20, e], [14.2, 1.2, 0, e], [22.9, 1.2, 20, e], [27.0, .9, 10, e], [29.2, .7, 230, e], [29.92, 0, 0]]),
    y: tw(t, 1300, [[2.5, 1, 1345, e], [6.7, 1.3, 905, e], [14.2, 1.2, 1290, e], [22.9, 1.2, 1300, e], [25, 1.9, 1330, e], [27, .9, 1130, e], [29.2, .7, 1190, e], [29.92, 0, 1330], [30.3, 4.6, 1250, e], [35.0, .4, 1300, e], [36.15, .6, 1230, e]]),
    z: tw(t, 1, [[2.5, 1, 1.24, e], [6.7, 1.3, .84, e], [14.2, 1.2, .98, e], [19.0, 1.2, .93, e], [22.9, 1.2, .98, e], [25, 1.9, 1.08, e], [27, .9, .86, e], [29.2, .7, 1.12, e], [29.92, 0, 1.5], [30.3, 4.6, .66, e], [35.0, .4, .96, e], [36.15, .6, .65, e], [37.6, 3.6, .61, e]]) };
  const s = hit(t, .3, .5) * 26 + hit(t, 7.14, .45) * 22 + hit(t, 17.1, .3) * 9 + hit(t, 20.1, .45) * 18 + hit(t, 33.36, .35) * 16 + hit(t, 35.7, .8) * 44 + hit(t, 39.3, .5) * 16 + (t > T0 && t < T5 ? hit(t, T0 + Math.floor(t - T0), .2) * 5 : 0);
  k.ox = Math.sin(t * 71) * s; k.oy = Math.cos(t * 83) * s; M?.cam(k); return k;
};
// ── 돌판 ──
const slab = t => {
  const y = tw(t, 790, [[-.24, .54, HOLD, E.in], [.3, .1, 386, E.out], [.42, .85, 470, E.io], [6.9, .24, 402, E.in], [7.16, .1, 384, E.out], [7.5, .8, 432, E.io], [8.4, 5.6, 408, E.lin], [14.7, 1.6, 424, E.io], [17.05, .16, 386, E.in], [17.9, .7, 418, E.io], [18.95, .45, 372, E.io], [19.45, .65, DOCK + 26, E.in3], [20.1, .16, DOCK, E.out], [35.4, .3, 420, E.in], [35.7, .12, 318, E.out], [35.85, .5, 342, E.io], [36.6, 2.6, 300, E.lin], [39.3, 1.7, -560, E.in]]);
  const r = tw(t, .018, [[.3, .5, 0, E.spring], [6.9, .28, .088, E.in], [7.5, .8, .02, E.io], [17.05, .18, -.05, E.in], [17.95, .7, 0, E.io], [35.4, .3, -.03, E.in], [35.72, .5, .012, E.spring], [39.3, 1.5, -.13, E.io]]);
  const w = (t > .5 && t < 19.4) || (t > 35.8 && t < 39.3) ? 1 : 0, f = t > 35.8 ? 1.7 : t > 14 ? 1.5 : t > 7 ? 1 : .35;
  return { y: y + (M ? M.lift : 0) + w * f * (Math.sin(t * 9) * 1.3 + Math.sin(t * 31) * .9), r: r + w * f * Math.sin(t * 5.3) * .0016 };
};
const under = (s, x) => [x, -s.y + Math.tan(s.r) * x];
const carry = (s, x, t, i, extra = 0) => { const h = -under(s, x)[1], c = clamp((486 - h) / 118 + extra), q = Math.sin(t * 27 + i * 2) * c * 1.6; const p = mixp(P.hold, P.buckle, c); p.lean += q; p.head += q; return p; };

const ROLE = ['PPT', '대본', '발표', '자료 조사'], NAME = ['이서연', '박준호', '최민지', '김잠수'];
const day = t => t < 7.6 ? 21 : t < 14.7 ? Math.max(2, 21 - Math.floor(prog(t, 7.8, 14.3, E.lin) * 19.99)) : t < 17.1 ? 2 : t < 19.5 ? 1 : 0;
const fill = (t, i) => i < 3 ? tw(t, 0, [[8 + i * .9, 5, .36 + i * .05, E.lin], [14.9 + i * .3, 3.2, 1, E.lin]]) : tw(t, 0, [[18, 1.7, 1, E.lin]]);
const FACE = createCanvas(SW, SH), fc = FACE.getContext('2d');
const rough = (() => { const k = createCanvas(SW, SH), g = k.getContext('2d'); for (let i = 0; i < 520; i++) { g.fillStyle = `rgba(${i % 2 ? '255,255,255' : '0,0,0'},${.03 + rnd(i) * .07})`; g.beginPath(); g.ellipse(rnd(i + .3) * SW, rnd(i + .6) * SH, 1 + rnd(i + .9) * 5, 1 + rnd(i + .2) * 3, 0, 0, 7); g.fill(); } g.strokeStyle = 'rgba(0,0,0,.34)'; g.lineWidth = 3; g.beginPath(); g.moveTo(612, 0); g.lineTo(596, 44); g.lineTo(616, 70); g.moveTo(80, SH); g.lineTo(98, SH - 38); g.lineTo(84, SH - 60); g.stroke(); return k; })();
function face(t) {
  const c = fc, on = prog(t, 20.1, 20.28), F = prog(t, 35.08, 35.14); c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1;
  const g = c.createLinearGradient(0, 0, 0, SH); g.addColorStop(0, '#454B58'); g.addColorStop(1, '#22262F'); c.fillStyle = g; c.fillRect(0, 0, SW, SH); c.drawImage(rough, 0, 0);
  if (on < 1) {
    c.save(); c.globalAlpha = prog(t, .3, .42); text(c, '조별과제', 44, 84, 82, { al: 'left', f: 'P9' }); const d = day(t); text(c, d ? 'D-' + d : 'D-DAY', SW - 44, 86, 84, { al: 'right', f: 'P9', col: C.red, glow: 'rgba(255,46,46,.6)', gb: 18 });
    ROLE.forEach((r, i) => { const x = 450 + SX[i] - 98, y = 168, w = 196, h = 164, k = prog(t, B(1 + i * .5), B(1 + i * .5) + .16, E.back), mine = i === 3, red = mine && t > 4.05, f = fill(t, i); if (k <= 0) return;
      c.save(); c.translate(x + w / 2, y + h / 2); c.scale(k, k); c.translate(-w / 2, -h / 2); c.beginPath(); c.roundRect(0, 0, w, h, 16); c.fillStyle = 'rgba(0,0,0,.34)'; c.fill(); c.save(); c.clip(); c.fillStyle = '#F3F0F5'; c.fillRect(0, h * (1 - f), w, h * f); c.restore();
      const gone = red && t > 7.1 && f < 1, bl = gone ? .55 + .45 * Math.cos(t * 5.2) : 1; c.beginPath(); c.roundRect(0, 0, w, h, 16); c.lineWidth = 6; if (gone) c.setLineDash([18, 14]); c.globalAlpha = bl; c.strokeStyle = red && f < .98 ? C.red : 'rgba(255,255,255,.82)'; c.stroke(); c.setLineDash([]); c.globalAlpha = 1;
      const ly = h / 2 + (red && t < 14.7 ? -20 : 0); text(c, r, w / 2, ly, 46, { col: red ? '#FF6A63' : C.white }); if (f > 0) { c.save(); c.beginPath(); c.rect(0, h * (1 - f), w, h); c.clip(); text(c, r, w / 2, ly, 46, { col: '#15171C' }); c.restore(); } if (red && t < 14.7) text(c, '김잠수', w / 2, h / 2 + 34, 36, { f: 'P6', col: '#FF6A63', a: prog(t, 4.1, 4.4) * bl }); c.restore(); });
    c.restore();
  }
  if (on > 0 && F < 1) {      // 완성 = 발표 화면이 켜진다
    c.save(); c.globalAlpha = on; c.fillStyle = '#F5F3EE'; c.fillRect(0, 0, SW, SH);
    if (t < 27.3) {
      text(c, '협업의 중요성', 450, 118, 116, { f: 'P9', col: '#15171C' }); c.fillStyle = '#15171C'; c.fillRect(60, 208, 780, 5);
      NAME.forEach((n, i) => { const x = 450 + [-300, -100, 100, 300][i], mine = i === 3; if (!mine) return text(c, n, x, 288, 54, { col: '#2C2F37' }); const p = t > 23.7 ? 1 + .1 * Math.max(0, Math.sin((t - 23.7) * 7)) * (t < 24.9 ? 1 : 0) : 1; c.save(); c.translate(x, 288); c.scale(p, p); c.beginPath(); c.roundRect(-92, -44, 184, 88, 14); c.lineWidth = 6; c.setLineDash([15, 11]); c.strokeStyle = C.red; c.stroke(); text(c, '?', 0, 2, 58, { f: 'P9', col: C.red }); c.restore(); });
    } else {
      text(c, '자료 조사', 52, 72, 72, { al: 'left', f: 'P9', col: '#15171C' }); c.beginPath(); c.roundRect(SW - 388, 34, 344, 76, 38); c.fillStyle = C.red; c.fill(); text(c, '담당  김잠수', SW - 216, 74, 46, { col: '#FFF' });
      c.fillStyle = '#15171C'; c.fillRect(60, 340, 780, 5); [70, 118, 92, 168, 132, 196].forEach((h, i) => { const k = prog(t, 27.35 + i * .05, 27.75 + i * .05, E.out); c.fillStyle = i === 3 ? '#3B3F4B' : '#8E919C'; c.fillRect(100 + i * 126, 340 - h * k, 74, h * k); });
    }
    const off = prog(t, 29.85, 29.95); c.globalAlpha = off * .985; c.fillStyle = '#0B0C10'; c.fillRect(0, 0, SW, SH); c.restore();
  }
  if (F > 0) { c.save(); c.globalAlpha = F; const q = c.createLinearGradient(0, 0, 0, SH); q.addColorStop(0, '#2A070A'); q.addColorStop(1, '#150305'); c.fillStyle = q; c.fillRect(0, 0, SW, SH); c.drawImage(rough, 0, 0); c.globalCompositeOperation = 'lighter'; c.globalAlpha = F * .5; c.drawImage(GLOW.red, 450 - 420, 190 - 300, 840, 600); c.globalCompositeOperation = 'source-over'; c.globalAlpha = F; text(c, 'F', 450, 206, 380, { f: 'P9', col: C.red, glow: 'rgba(255,46,46,.95)', gb: 46 }); c.restore(); }
}
function drawSlab(c, s, t) {
  face(t); c.save(); c.translate(0, -s.y); c.rotate(s.r);
  if (t > 18.9 && t < 39.6) { const d = prog(t, 18.9, 19.45, E.out), cut = prog(t, 35.38, 36.1, E.in); for (const x of [-330, 330]) { c.strokeStyle = C.line; c.lineWidth = 16; c.beginPath(); const top = -SH - 1500, bot = lerp(top, -SH + 6, d) - cut * 1500; c.moveTo(x, top - 400); c.lineTo(x + cut * 60 * Math.sign(x), bot); c.stroke(); c.lineWidth = 7; c.strokeStyle = '#70747F'; c.stroke(); if (cut < .02 && d > .95) { c.fillStyle = '#70747F'; c.strokeStyle = C.line; c.lineWidth = 6; c.beginPath(); c.roundRect(x - 26, -SH - 22, 52, 34, 8); c.fill(); c.stroke(); } } }
  c.fillStyle = C.line; c.beginPath(); c.roundRect(-SW / 2 - 9, -SH - 9, SW + 18, SH + 18, 20); c.fill(); c.save(); c.beginPath(); c.roundRect(-SW / 2, -SH, SW, SH, 13); c.clip(); c.drawImage(FACE, -SW / 2, -SH); c.fillStyle = 'rgba(255,255,255,.32)'; c.fillRect(-SW / 2, -SH, SW, 5); c.fillStyle = 'rgba(0,0,0,.3)'; c.fillRect(-SW / 2, -16, SW, 16); c.restore(); c.restore();
}

// ── 세 사람 ──
const trio = (t, s) => {
  if (t > 29.92) return;
  const X = [tw(t, SX[0], [[7.5, .9, -315, E.io], [20.5, .5, -352, E.io]]), tw(t, SX[1], [[7.6, .7, -40, E.io], [20.5, .5, -112, E.io]]), tw(t, SX[2], [[7.12, .56, 292, E.lin], [20.6, .7, 92, E.io]])];
  const br = Math.sin(t * 3.4) * 2.2, ey = [prog(t, 26.7, 26.82), prog(t, 26.1, 26.22), prog(t, 25.5, 25.62)], st = pose({ ...P.stand, lean: 3, head: 6 }), pant = q => pose({ ...q, lean: q.lean + br, head: q.head - br });
  return [0, 1, 2].map(i => {
    let p = carry(s, X[i], t, i), dir = 1;
    if (t < .32) p = mixp(P.hold, P.buckle, .16);
    if (i === 2 && t > 7.12 && t < 7.7) { const w = walk((t - 7.12) * 17, 40, 14); p = { ...w, ns: 165, fs: 185, ne: 5, fe: 5, hn: .9, hf: .9 }; }
    if (i === 1) { const k = prog(t, 8.05, 8.4) * (1 - prog(t, 13.9, 14.3)); p = { ...p, hn: 1 - k, ns: lerp(p.ns, 34, k), ne: lerp(p.ne, 74, k), head: lerp(p.head, 26, k) }; }
    if (i === 0) p = act(t, p, [[17.02, .22, P.kneel, E.in], [17.8, .75, () => carry(s, X[0], t, 0), E.io]]);
    if (t > 20.1) p = act(t, p, i === 0 ? [[20.25, .5, P.slump, E.io], [20.9, .45, pant(P.sit), E.in], [26.62, .3, pose({ ...P.sit, lean: -4, head: 6, ns: -20, fs: -30 }), E.io]] : i === 1 ? [[20.3, .5, () => pant(P.knees), E.io], [25.95, .35, pose({ ...P.stand, lean: 4, head: 8, ns: -2, ne: 6 }), E.io]] : [[20.2, .5, P.slump, E.io], [21.3, .5, () => pant({ ...P.slump, lean: 17 }), E.io], [25.35, .3, st, E.io]]);
    if (t > 2.9 && t < 6.6) { const nod = i === 2 ? 5.05 : i === 1 ? 5.2 : 5.35; p = { ...p, head: p.head + 16 * (hit(t, nod, .3) + hit(t, nod + .3, .3)) }; }
    const hold = p.hn > .01 || p.hf > .01, phone = i === 1 ? prog(t, 8.1, 8.3) * (1 - prog(t, 13.8, 14)) : 0;
    return { x: X[i], p, dir, eyes: ey[i], gn: hold && under(s, X[i] + 36), gf: hold && under(s, X[i] - 34), hand: phone > .01 ? (c, h) => phoneDraw(c, h, 24, phone) : null };
  });
};
const phoneDraw = (c, h, a, k) => { c.save(); c.translate(...h); c.rotate(a * Math.PI / 180); glow(c, 'cool', 4, -26, 120, 120, .5 * k); c.fillStyle = C.line; c.beginPath(); c.roundRect(-20, -62, 40, 72, 9); c.fill(); c.fillStyle = '#D9E8FF'; c.beginPath(); c.roundRect(-14, -56, 28, 60, 5); c.fill(); c.restore(); };

// ── 트롤 ──
const troll = (t, s) => {
  if (t < 7.2) {
    const x = tw(t, SX[3], [[6.0, .5, 398, E.io]]), up = 1 - prog(t, 5.75, 6.0), k = prog(t, 6.0, 6.2);
    let p = carry(s, x, t, 3); if (t < .32) p = mixp(P.hold, P.buckle, .16); if (t > 6) p = { ...P.stand };
    p = act(t, p, [[3.0, .3, { ...p, hn: 0, ns: 104, ne: 66 }, E.back], [3.35, .14, { ...p, hn: 0, ns: 112, ne: 50 }], [3.55, .14, { ...p, hn: 0, ns: 104, ne: 74 }], [3.75, .14, { ...p, hn: 0, ns: 112, ne: 50 }], [3.95, .14, { ...p, hn: 0, ns: 104, ne: 70 }], [4.7, .35, { ...p, hn: 0, ns: 24, ne: 112, head: 4 }, E.back], [5.6, .2, { ...p, hn: 0, hf: 1, ns: 112, ne: 52, head: 0 }], [6.02, .22, { ...P.stand, ns: -8, fs: 10 }], [6.45, .2, P.crouch, E.out], [6.66, .16, { ...P.leap, lean: 4, ns: 176, fs: 184 }, E.out]]);
    const jump = t > 6.68 ? 120 * ((t - 6.68) / .2) - 90 * ((t - 6.68) / .2) ** 2 : 0;   // 살짝 떠올랐다가 곧장 물속으로
    return { x, y: -jump, p, dir: tw(t, 1, [[2.75, .2, -1], [6.2, .12, 1], [6.34, .1, -1]]), maskUp: up, hold: t < 6.05, k, sink: t > 6.7 };
  }
  if (t < 22.2) {              // 물속: 느긋하게 떠 있음
    const bob = Math.sin(t * 1.7) * 9, a = prog(t, 7.2, 8.3, E.out), look = prog(t, 12.9, 13.2) * (1 - prog(t, 14.05, 14.4)), tap = hit(t, 13.5, .22), nap = prog(t, 14.2, 15);
    let p = mixp(P.leap, pose({ lean: -64, head: 26, ns: 52, ne: 78, fs: 208, fe: -96, nh: 74, nk: 34, fh: 104, fk: 74 }), a); p = mixp(p, pose({ lean: -54, head: 40, ns: 96 + tap * 12, ne: 20 - tap * 8, fs: 208, fe: -96, nh: 74, nk: 30, fh: 100, fk: 78 }), look); p = mixp(p, pose({ lean: -72, head: 4, ns: -30, ne: 30, fs: 208, fe: -96, nh: 78, nk: 22, fh: 100, fk: 60 }), nap);
    if (M) { p.head += M.p * 15; p.nk += M.p * 16; }    // 물속에서 혼자 박자를 탄다
    p.nh += Math.sin(t * 2.1) * 5; p.fh += Math.sin(t * 2.1 + 1.4) * 6; return { free: true, x: lerp(398, 214, prog(t, 7.2, 9.4, E.out)), y: lerp(40, 300, prog(t, 7.0, 8.6, E.out)) + bob, p, dir: tw(t, -1, [[14.1, .3, 1]]), maskUp: 0, phone: (1 - look) * a * (1 - nap) };
  }
  if (t < 29.92) {             // 상쾌하게 등장
    const y = tw(t, 600, [[22.2, .75, -26, E.out], [22.98, .16, 0, E.in]]), x = tw(t, 372, [[23, .3, 384], [28.95, .5, 398]]), cool = pose({ lean: -7, head: 4, ns: -34, ne: 88, fs: 8, fe: 8, nh: 13, nk: 4, fh: -11, fk: 2 }), ask = pose({ ...cool, fs: 158, fe: 14, lean: -4, head: -6 }), chill = pose({ lean: -9, head: -4, ns: 28, ne: 66, fs: 34, fe: 74, nh: 17, nk: 14, fh: -16, fk: 9 });
    const j = hit(t, 25.5, .25) + hit(t, 26.1, .25) + hit(t, 26.7, .25); let p = act(t, { ...P.leap, lean: 1, ns: 176, fs: 186 }, [[22.7, .4, P.stand], [23.1, .22, { ...P.stand, ns: 118, ne: 62 }], [23.42, .28, cool, E.back], [23.66, .26, ask, E.back], [25.35, .4, () => pose({ ...ask, fs: 118, fe: 40, head: 4 })], [26.2, .5, chill, E.back], [28.9, .3, pose({ ...chill, lean: -14, head: 6, ns: 50, ne: 80, fs: 60, fe: 84 }), E.back]]); p = { ...p, lean: p.lean - j * 5, y: j * 7 };
    return { x: x + j * 6, y, p, dir: tw(t, -1, []), maskUp: prog(t, 23.2, 23.42), dot: prog(t, 29.1, 29.35), wet: true };
  }
  // 무대 한가운데 혼자
  const beat = [1, 2, 3, 4].reduce((a, i) => a + hit(t, T0 + i, .3), 0), shiver = Math.sin(t * 44) * clamp((t - 30.5) / 4) * 1.6;
  const stiff = pose({ lean: -2, head: 0, ns: 10, ne: 16, fs: -10, fe: 14, nh: 4, nk: 2, fh: -5, fk: 2 }), shrink = pose({ lean: 9, head: 16, ns: 38, ne: 104, fs: 30, fe: 108, nh: 17, nk: 24, fh: -2, fk: 18 });
  const sl = -under(s, 0)[1], crush = pose({ lean: 26, head: 30, ns: 150, ne: 8, fs: 168, fe: 8, nh: 84, nk: 96, fh: 2, fk: 88, hn: 1, hf: 1 }), cr = clamp((400 - sl) / 76);
  let p = act(t, stiff, [[31, .25, shrink, E.back], [32.3, .2, pose({ ...stiff, ns: 126, ne: 54, fs: 118, fe: 60 })], [32.62, .22, P.crouch, E.out], [32.92, .14, P.leap, E.out], [33.08, .26, P.prone, E.in], [34.05, .4, P.fours], [34.6, .3, pose({ ...P.fours, lean: 58, head: -44 }), E.back], [35.2, .28, pose({ ...P.kneel, lean: 4, head: -26, ns: 158, ne: 8, fs: 176, fe: 8, hn: .6, hf: .6 }), E.back], [35.62, .12, () => mixp(P.buckle, crush, cr), E.lin]]);
  p = { ...p, lean: p.lean + shiver - beat * 5 * (t < 32.3 ? 1 : 0) + (t > 35.7 ? Math.sin(t * 33) * 1.5 : 0) };
  const air = t > 32.95 && t < 33.36 ? Math.sin((t - 32.95) / .41 * Math.PI) * 120 : 0, bounce = t > 33.36 && t < 33.6 ? Math.sin((t - 33.36) / .24 * Math.PI) * 14 : 0, down = tw(t, 0, [[39.3, 1.7, 860, E.in]]);
  return { x: tw(t, 0, [[32.92, .45, 60, E.lin], [34.2, .4, 24], [35.3, .3, 0]]), y: -air - bounce + down, p, dir: tw(t, 1, [[31.45, .1, -1], [31.8, .1, 1], [32.05, .1, -1], [32.35, .1, 1]]), maskUp: tw(t, 1, [[32.42, .16, 0], [34.7, .2, 1]]), dot: t < 30.4 ? 1 - prog(t, 30.1, 30.4) : 0, hold: t > 35.3, sink: t > 39.3, alone: true };
};

// ── 어둠 속의 눈 ──
const CROWD = []; for (let r = 0; r < 9; r++) { const s = .92 * .86 ** r, y = -175 - r * 118 * (.96 ** r), n = 7 + r * 2; for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * 236 * s * (1 + r * .04) + (rnd(r * 31 + i) - .5) * 34 + (r % 2 ? 60 * s : 0); CROWD.push({ x, y, s, r, w: 1 + Math.floor(rnd(r * 7.7 + i * 3.1) * 3.2 + r * .22), d: rnd(r + i * 1.7) * .6 }); } } CROWD.reverse();
function crowd(c, t) {
  if (t < T0 - .1) return; const vis = prog(t, 30.4, 34.6) * .9 + hit(t, 35.7, .7) * .6, end = prog(t, 39.8, 40.9);
  for (const q0 of CROWD) { const q = M ? { ...q0, y: q0.y - M.hop(q0) } : q0, o = T0 + clamp(q.w, 1, 4) + q.d * .9, k = prog(t, o, o + .12) * (1 - prog(t, 39.7 + q.d * 1.6, 39.85 + q.d * 1.6)), lum = vis * (1 - q.r * .07) * (1 - end); if (lum > .02) { const b = mix('#07080B', '#3A3D49', lum); c.fillStyle = '#050609'; c.beginPath(); c.arc(q.x, q.y, 53 * q.s, 0, 7); c.roundRect(q.x - 45 * q.s, q.y + 48 * q.s, 90 * q.s, 330, 34 * q.s); c.fill(); c.fillStyle = b; c.beginPath(); c.arc(q.x, q.y, 46 * q.s, 0, 7); c.roundRect(q.x - 38 * q.s, q.y + 55 * q.s, 76 * q.s, 330, 30 * q.s); c.fill(); }
    if (k > .01) { const bl = Math.sin(t * .9 + q.d * 40) > .985 ? .1 : 1; eyes(c, q.x - Math.sign(q.x) * 10 * q.s, q.y, q.x < 0 ? 1 : -1, k * bl, q.s * (1 + .5 * hit(t, 35.7, .5)), .9); } }
}
function needles(c, t, tr) {     // 시선이 붉은 바늘이 되어 꽂힌다
  if (t < 31 || t > 35.2) return; const tx = tr.head[0], ty = tr.head[1] + 40; c.save(); c.globalCompositeOperation = 'lighter'; c.lineCap = 'round';
  CROWD.forEach((q, i) => { const o = T0 + clamp(q.w, 1, 4) + q.d * .9; if (t < o + .1 || q.r > 6) return; const d = Math.hypot(tx - q.x, ty - q.y), ux = (tx - q.x) / d, uy = (ty - q.y) / d, end = d - 46, k = prog(t, o + .1, o + .3, E.in), n = Math.floor((t - o) / .9), re = clamp(((t - o) % .9) / .2), hd = lerp(70, end, n ? re * re : k), fade = n && re >= 1 ? 1 - clamp((((t - o) % .9) - .2) / .55) : 1;
    c.globalAlpha = .1; c.strokeStyle = C.red; c.lineWidth = 2; c.beginPath(); c.moveTo(q.x + ux * 40, q.y + uy * 40); c.lineTo(q.x + ux * end * k, q.y + uy * end * k); c.stroke();
    c.globalAlpha = .9 * fade; c.lineWidth = 5; c.strokeStyle = '#FF5A4C'; c.beginPath(); c.moveTo(q.x + ux * Math.max(40, hd - 90), q.y + uy * Math.max(40, hd - 90)); c.lineTo(q.x + ux * hd, q.y + uy * hd); c.stroke(); });
  c.restore();
}
const ink = createCanvas(W, H), ic = ink.getContext('2d');

export function draw(c, t, music = null) {
  M = music;
  const K = cam(t), s = slab(t), sy = K.y + K.oy, X = x => 540 + (x - K.x) * K.z + K.ox, Y = y => sy + y * K.z, world = g => g.setTransform(K.z, 0, 0, K.z, 540 - K.x * K.z + K.ox, sy), scr = g => g.setTransform(1, 0, 0, 1, 0, 0);
  const alone = t >= 29.92, night = tw(t, 0, [[14.5, .6, 1], [15.9, .5, .25], [16.6, .5, 1], [18.3, .5, .25], [18.8, .4, .8], [20.1, .15, 0]]), wet = tw(t, 0, [[6.75, .15, 1], [22.9, .8, 0], [39.25, .1, 1]]), lit = prog(t, 20.1, 20.25) * (1 - prog(t, 29.82, 29.95)), blackout = prog(t, 29.82, 29.92) * (1 - prog(t, 30.02, 30.06));
  // 배경: 창문과 안개
  scr(c); c.fillStyle = '#060709'; c.fillRect(0, 0, W, H);
  const day3 = t > 7.6 && t < 14.4 ? .5 + .5 * Math.sin((t - 7.6) * 6.2) : .8, win = alone ? 0 : lerp(day3 * .8, .1, night) * (1 - lit * .35);
  { const px = K.x * .55, z = lerp(1, K.z, .7); for (let i = -2; i <= 2; i++) { const x = 540 + (i * 390 - px) * z, w = 200 * z, y0 = sy - 1240 * z, h = 900 * z; const g = c.createLinearGradient(0, y0, 0, y0 + h); g.addColorStop(0, `rgba(96,112,146,${.5 * win + .03})`); g.addColorStop(1, `rgba(52,62,86,${.2 * win + .01})`); c.fillStyle = g; c.fillRect(x - w / 2, y0, w, h); c.fillStyle = '#060709'; c.fillRect(x - 5 * z, y0, 10 * z, h); for (const k of [.32, .64]) c.fillRect(x - w / 2, y0 + h * k, w, 9 * z); } }
  glow(c, 'cool', 540, sy - 260, 900, 620, alone ? .03 : .1 + .1 * win); glow(c, 'black', 540, sy, 1000, 300, .5);
  if (night > .3) for (const [a, b] of [[14.8, 16.3], [16.9, 18.7]]) if (t > a && t < b) { const k = (t - a) / (b - a), x = X(lerp(-560, 560, k)); cone(c, x, -40, sy, 300, .36 * Math.sin(k * Math.PI)); }
  world(c); crowd(c, t);
  // 조명
  scr(c); const spot = alone ? prog(t, 30.03, 30.07) * (1 - prog(t, 39.6, 40.8)) : (1 - night * .75) * (1 - lit * .5) * .72; const tr = troll(t, s), sx = alone ? X(tr.x * .5) : X(t < 7 ? 60 : 0);
  cone(c, sx, -60, sy + 6, (alone ? 235 : 600) * K.z, spot * (alone ? .5 : .24), alone ? 'narrow' : 'wide'); M?.light(c, sy, K);
  // 바닥
  const fg = c.createLinearGradient(0, sy, 0, H); const dry = ['#0E1015', '#050608'], sea = ['#122036', '#04070D']; fg.addColorStop(0, mix(dry[0], sea[0], wet)); fg.addColorStop(1, mix(dry[1], sea[1], wet)); c.fillStyle = fg; c.fillRect(0, sy, W, H - sy + 2);
  c.save(); c.beginPath(); c.rect(0, sy, W, H); c.clip(); glow(c, alone ? 'warm' : 'white', sx, sy, (alone ? 300 : 620) * K.z, (alone ? 62 : 96) * K.z, spot * .5 * (1 - wet * .6)); if (lit) glow(c, 'warm', X(0), sy, 720 * K.z, 210 * K.z, .34 * lit);
  if (wet) for (let i = 0; i < 5; i++) { const x = X(-420 + i * 230 + Math.sin(t * .5 + i) * 40); cone(c, x, sy, H + 500, 150, .075 * wet, 'narrow'); } c.restore();
  if (lit) { glow(c, 'warm', X(0), Y(-s.y - SH / 2), 1000 * K.z, 720 * K.z, .5 * lit + .5 * hit(t, 20.1, .5)); }
  if (t > 35.05) glow(c, 'red', X(0), Y(-s.y - SH / 2), 1050 * K.z, 760 * K.z, (.42 + .4 * hit(t, 35.08, .5) + .5 * hit(t, 35.7, .6)) * (1 - prog(t, 39.6, 40.6)));
  // 인물 층 (물 위)
  scr(ic); ic.clearRect(0, 0, W, H); world(ic); ic.save(); ic.beginPath(); ic.rect(-4000, -4000, 8000, 4000 + (tr.sink || t > 39.25 || tr.y > 1 ? 0 : 60)); ic.clip();
  const T3 = trio(t, s); let hd = null; const tf = () => { hd = figure(ic, { x: tr.x, y: tr.y, p: tr.p, dir: tr.dir, mask: true, maskUp: tr.maskUp, halo: C.red, haloA: alone ? .8 : .7, free: tr.free, gn: tr.hold && under(s, tr.x + 36 * (tr.dir < 0 ? -1 : 1)), gf: tr.hold && under(s, tr.x - 34 * (tr.dir < 0 ? -1 : 1)) }); };
  if (alone) { drawSlab(ic, s, t); if (M) M.top(ic, s, badge); else if (t > 36.2) aplus(ic, t); tf(); }
  else { drawSlab(ic, s, t); if (!tr.free) tf(); T3.forEach(q => figure(ic, { ...q, y: 0, eyes: q.eyes })); }
  ic.restore();
  // 바닥에 비친 모습
  scr(c); const ra = lerp(.3, .1, wet); const ry = Math.round(sy); for (let d = 4; d < 560; d += 3) { const a = ra * (1 - d / 560) ** 1.5; if (a < .008 || sy + d > H) break; c.globalAlpha = a; c.drawImage(ink, 0, Math.max(0, ry - d - 3), W, 3, Math.sin(d * .06 + t * 2.2) * (1 + d * .018) * (1 + wet * 2), ry + d, W, 3); } c.globalAlpha = 1; c.drawImage(ink, 0, 0);
  // 물속
  world(c); if (wet > .02) { c.save(); c.beginPath(); c.rect(-4000, 0, 8000, 6000); c.clip();
    if (alone && t > 39.3) { c.globalAlpha = .55 * (1 - prog(t, 40.1, 41)); drawSlab(c, s, t); figure(c, { x: tr.x, y: tr.y, p: tr.p, dir: tr.dir, mask: true, maskUp: tr.maskUp, col: '#93A6C4', far: '#5D6E8C', gn: under(s, 36), gf: under(s, -34) }); c.globalAlpha = 1; }
    else if (!alone && (tr.free || tr.y > 1 || tr.sink)) { const dm = tr.free ? lerp(1, .62, night) : 1; if (tr.phone > .05) glow(c, 'cool', tr.x - 60, tr.y - 90, 330, 300, .4 * tr.phone); hd = figure(c, { x: tr.x, y: tr.y, p: tr.p, dir: tr.dir, mask: true, maskUp: tr.maskUp, free: tr.free, col: mix('#1B2740', '#DDE7F6', dm), far: mix('#141D30', '#8094B4', dm), halo: C.red, haloA: .5, hand: tr.phone > .05 ? (g, h) => phoneDraw(g, h, -28, tr.phone) : null }); }
    messages(c, t); bubbles(c, t, tr, hd); c.restore(); }
  // 수면
  ripples(c, t); scr(c); c.save(); c.globalAlpha = lerp(.34, .75, wet); c.strokeStyle = wet > .5 ? '#BFD6F5' : '#8D919C'; c.lineWidth = lerp(2, 4, wet); c.beginPath(); for (let x = 0; x <= W; x += 12) c.lineTo(x, sy + Math.sin(x * .018 + t * 2.6) * 3.4 * wet + Math.sin(x * .041 - t * 3.3) * 1.8 * wet); c.stroke(); c.restore();
  world(c); splash(c, t); dust(c, t); M?.fx(c, s); if (alone && hd) needles(c, t, hd);
  if (tr.wet) for (let i = 0; i < 9; i++) { const u = ((t * 1.5 + rnd(i)) % 1); if (t > 22.6 && t < 27) { c.globalAlpha = (1 - u) * .8 * (1 - prog(t, 25, 27)); c.fillStyle = '#BFD6F5'; c.beginPath(); c.ellipse(tr.x + (rnd(i + 5) - .5) * 130, tr.y - 380 * rnd(i + 8) + u * u * 260, 4, 7, 0, 0, 7); c.fill(); } } c.globalAlpha = 1;
  // 대사
  const sp = (a, b, str, x, y, tail, size = 50) => { if (t > a && t < b) pill(c, str, x, y, { k: prog(t, a, a + .16, E.back) * 1, a: 1 - prog(t, b - .15, b), tail, size }); };
  sp(3.3, 5.6, '자료 조사\n할게요!', 516, -366, null, 56);
  sp(23.75, 25.2, '제 이름 넣었죠?', 96, -497, [172, 1], 56);
  // 교수: 앞쪽 실루엣과 빨간 점
  scr(c); if (t > 27.2 && t < 29.95) prof(c, t, X, Y, s, hd);
  if (alone && t < 30.45 && hd) laser(c, X(tr.x) - 4, Y(-292), 1 - prog(t, 30.2, 30.45));
  if (t > 35.05) glow(c, 'red', 540, 960, 1100, 1300, .5 * hit(t, 35.7, .4) + .16 * hit(t, 35.08, .4)); if (hit(t, 20.1, .3)) { c.globalAlpha = .55 * hit(t, 20.1, .3); c.fillStyle = '#FFF'; c.fillRect(0, 0, W, H); c.globalAlpha = 1; }
  finish(c, t); if (blackout > 0) { c.globalAlpha = blackout; c.fillStyle = '#000'; c.fillRect(0, 0, W, H); c.globalAlpha = 1; }
  // 위쪽 문장
  title(c, t, -1, 2.7, [[['조별과제엔']], [['꼭 '], ['한 명', C.red], [' 있다.']]], { y: 258, size: 104 });
  title(c, t, 7.3, 9.9, [[['그리고 3주간 '], ['잠수.', C.red]]], { y: 1400, size: 88 });
  title(c, t, 14.9, 18.7, [[['남은 셋이서, ']], [['이틀 '], ['밤샘.', C.red]]], { y: 258, size: 100 });
  title(c, t, 20.7, 22.7, [[['발표 당일.']]], { y: 262, size: 100 });
  if (t >= T0 + .1 && t < T5) { const n = Math.floor(t - T0) + 1, k = hit(t, T0 + n - 1, .3); text(c, '침묵', 540, 236, 52, { f: 'P6', col: C.dim, a: prog(t, 30.1, 30.4) }); c.save(); c.translate(540, 338); c.scale(1 + k * .22, 1 + k * .22); text(c, n + '초', 0, 0, 122, { f: 'P9', col: n > 3 ? C.red : C.white, glow: n > 3 ? 'rgba(255,46,46,.6)' : 'rgba(0,0,0,.4)' }); c.restore(); }
  title(c, t, 37.5, 42, [[['잠수는']], [['언젠가 '], ['숨이 찬다.', C.red]]], { y: 250, size: 110, step: .3 });
  if (t > 40.9) { c.globalAlpha = prog(t, 40.95, 41.35); c.fillStyle = '#000'; c.fillRect(0, 0, W, H); c.globalAlpha = 1; }
}
function aplus(c, t) {          // 짐을 나눠 든 셋은 A+
  const go = clamp((t - 37.9) / 2.2); [-764, -640, -516].forEach((x, i) => { const a = prog(t, 36.25, 36.6) * (1 - prog(t, 39.2, 40)), k = prog(t, 36.6 + i * .3, 36.78 + i * .3, E.back), xx = x - go * 420, p = go > 0 ? walk(t * 8.4 + i, 24, 4) : { ...P.stand, head: 4 + 10 * hit(t, 36.65 + i * .3, .3) }; c.save(); c.globalAlpha = a; figure(c, { x: xx, y: 0, p, dir: go > 0 ? tw(t, 1, [[37.8, .12, -1]]) : 1 }); if (k > 0) { glow(c, 'white', xx, -548, 130, 110, .5 * k); badge(c, xx, -548, k); } c.restore(); });
}
const badge = (c, x, y, k) => { c.translate(x, y); c.scale(k, k); c.fillStyle = C.line; c.beginPath(); c.roundRect(-58, -46, 116, 92, 18); c.fill(); c.fillStyle = C.white; c.beginPath(); c.roundRect(-51, -39, 102, 78, 13); c.fill(); text(c, 'A+', 0, 3, 60, { f: 'P9', col: '#14161B' }); };
const MSG = [['자료 어디까지 됐어요?', 8.7, 566, -120, -.06], ['저기요…?', 10.5, 452, -190, .07], ['살아 계세요?', 12.0, 168, -42, 0]];
function messages(c, t) { for (const [i, [str, a, y1, x1, r]] of MSG.entries()) { if (t < a + .5 || t > 23) continue; const k = clamp((t - a - .5) / (i === 2 ? 1.0 : 3.1)), out = i === 2 ? prog(t, 14.05, 15.3, E.in) : 0; pill(c, str, lerp(40, x1, E.io(k)) - out * 150 + Math.sin(k * 8) * 24 * (1 - k), lerp(-10, y1, i === 2 ? E.out(k) : lerp(k, E.out(k), .5)) + Math.sin(t * 1.6 + i) * 5 + out * 330, { size: 56, rot: Math.sin(k * 7) * .1 * (1 - k) + r * k + out * .3, one: i === 2 ? 1 - prog(t, 13.52, 13.64) : 1, a: lerp(1, .32, prog(t, 14.4, 15.4)) * (1 - prog(t, 21.6, 22.4)) }); } }
function bubbles(c, t, tr, hd) { c.strokeStyle = 'rgba(205,225,250,.7)'; const go = t > 39.3; for (let i = 0; i < (go ? 46 : t > 14.6 && t < 22 ? 0 : 12); i++) { const per = go ? 1.5 : 2.6, u = ((t / per + rnd(i)) % 1), bx = go ? (rnd(i + 3) - .5) * 860 : (hd ? hd.head[0] : tr.x) + Math.sin(u * 9 + i) * 16, by = go ? 620 * (1 - u) * rnd(i + 4) + 10 : lerp((hd ? hd.head[1] : tr.y) - 50, 6, u); if (go ? t < 39.5 + rnd(i) * .5 : t < 7.3 || by < 0) continue; c.globalAlpha = Math.sin(u * Math.PI) * .8 * (go ? 1 - prog(t, 40.6, 41.2) : 1); c.lineWidth = 3; c.beginPath(); c.arc(bx, by, 3 + rnd(i + 7) * 9 + u * 4, 0, 7); c.stroke(); } if (!go && t < 7.75 && t > 6.9) for (let i = 0; i < 40; i++) { const u = clamp((t - 6.92 - rnd(i) * .2) / .6); if (u <= 0 || u >= 1) continue; c.globalAlpha = (1 - u) * .8; c.beginPath(); c.arc(398 + (rnd(i + 1) - .5) * 190 * (.4 + u), 20 + rnd(i + 2) * 330 * E.out(u), 3 + rnd(i + 3) * 12, 0, 7); c.stroke(); } c.globalAlpha = 1;
  if (!go && t > 14.9 && t < 22) for (let i = 0; i < 3; i++) { const u = ((t * .42 + i / 3) % 1); text(c, 'Z', (hd ? hd.head[0] : 0) - 34 - u * 70 + Math.sin(u * 8) * 8, (hd ? hd.head[1] : 0) - 60 - u * 150, 30 + u * 34, { f: 'P9', col: '#CFE0F8', a: Math.sin(u * Math.PI) * .85 }); } }
const RIP = [[398, 6.3, .5], [398, 6.9, 1.4], [398, 7.05, 1], [40, 9.2, .5], [40, 11.0, .5], [40, 12.5, .5], [372, 21.8, .5], [372, 22.25, 1.3], [372, 22.45, .9], [372, 23, .5], [70, 33.36, .8], [0, 39.45, 2.2], [0, 39.7, 1.8], [0, 40.1, 1.5]];
function ripples(c, t) { c.save(); for (const [x, a, s] of RIP) { const u = (t - a) / (1.1 + s * .4); if (u <= 0 || u >= 1) continue; const r = (30 + 330 * E.out(u)) * s; c.globalAlpha = (1 - u) ** 1.5 * .8; c.strokeStyle = '#CFE0F8'; c.lineWidth = 5 * (1 - u) + 1; c.beginPath(); c.ellipse(x, 0, r, r * .12, 0, 0, 7); c.stroke(); } c.restore(); }
function splash(c, t) { for (const [x, a, n, p] of [[398, 6.9, 34, 1], [40, 9.2, 8, .35], [40, 11.0, 8, .35], [40, 12.5, 8, .35], [372, 22.25, 26, .75], [0, 39.45, 80, 1.5]]) { const q = t - a; if (q <= 0 || q > 1.3) continue; for (let i = 0; i < n; i++) { const vx = (rnd(i + a) - .5) * 620 * p * (n > 60 ? 2 : 1), vy = -(320 + rnd(i * 2 + a) * 720) * p, xx = x + (n > 60 ? (rnd(i + 2) - .5) * 860 : (rnd(i + 2) - .5) * 60) + vx * q, yy = vy * q + 1150 * q * q; if (yy > 0) continue; c.globalAlpha = .9 * (1 - q / 1.3); c.fillStyle = '#CFE0F8'; c.beginPath(); c.ellipse(xx, yy, 4 + rnd(i) * 7 * p, 5 + rnd(i + 1) * 10 * p, Math.atan2(vx, 900), 0, 7); c.fill(); } } c.globalAlpha = 1; }
function dust(c, t) { for (const [a, x0, x1, n, up] of [[.3, -450, 450, 60, 1], [7.14, -450, 450, 40, 1], [17.1, -450, 0, 18, .7], [20.1, -450, 450, 40, 1], [33.36, -140, 260, 26, .5], [35.7, -470, 470, 90, 1.3]]) { const q = t - a; if (q <= 0 || q > 1.2) continue; for (let i = 0; i < n; i++) { const h = -slab(a + .01).y, x = lerp(x0, x1, rnd(i + a)), v = (rnd(i * 3 + a) - .5) * 260, floor = a === 33.36, yy = floor ? -rnd(i) * 60 * q * 3 : h + rnd(i + 4) * 20 + q * q * 760 * (.6 + rnd(i) * .6); if (yy > 0) continue; c.globalAlpha = (.75 - q * .6) * (floor ? .5 : 1); c.fillStyle = t > 35 && !floor ? '#C98A86' : '#A3A6B0'; const z = 2 + rnd(i + 9) * 7 * up; c.fillRect(x + v * q, yy, z, z); } } c.globalAlpha = 1;
  c.fillStyle = '#C8D2E6'; for (let i = 0; i < 34; i++) { const x = ((rnd(i) * 1500 + t * (6 + rnd(i + 2) * 14)) % 1500) - 750, y = -80 - rnd(i + 3) * 1300 + Math.sin(t * .6 + i) * 24; c.globalAlpha = .1 + .16 * rnd(i + 5); c.beginPath(); c.arc(x, y, 1.5 + rnd(i + 6) * 2.4, 0, 7); c.fill(); } c.globalAlpha = 1; }
const laser = (c, x, y, k) => { glow(c, 'red', x, y, 70, 70, k); c.save(); c.globalAlpha = k; c.fillStyle = '#FF3A30'; c.beginPath(); c.arc(x, y, 11, 0, 7); c.fill(); c.fillStyle = '#FFE2DC'; c.beginPath(); c.arc(x, y, 5, 0, 7); c.fill(); c.restore(); };
function prof(c, t, X, Y, s, hd) {
  const k = prog(t, 27.25, 27.8, E.out), px = 210, py = lerp(2200, 1610, k) + Math.sin(t * 2) * 3, hx = 540, hy = lerp(2300, 1640, prog(t, 27.6, 28.0, E.out)); const a = prog(t, 27.95, 28.1), m = prog(t, 29.1, 29.35, E.io), ang = t * 7;
  const dx = lerp(X(66) + Math.cos(ang) * 74, hd ? hd.head[0] * 1 : 0, 0), dy = Y(-s.y - 130) + Math.sin(ang) * 46, tx = X(384), ty = Y(-292), lx = lerp(dx, tx, m), ly = lerp(dy, ty, m);
  c.save(); if (a > 0) { c.globalCompositeOperation = 'lighter'; const g = c.createLinearGradient(hx, hy, lx, ly); g.addColorStop(0, `rgba(255,46,46,${.55 * a})`); g.addColorStop(1, `rgba(255,46,46,${.16 * a})`); c.strokeStyle = g; c.lineWidth = 5; c.beginPath(); c.moveTo(hx + 26, hy - 52); c.lineTo(lx, ly); c.stroke(); c.globalCompositeOperation = 'source-over'; laser(c, lx, ly, a); }
  c.lineCap = 'round'; c.lineJoin = 'round'; const body = (w, col) => { c.strokeStyle = col; c.fillStyle = col; c.lineWidth = 92 + w; c.beginPath(); c.moveTo(px + 60, py + 250); c.lineTo(hx - 130, hy + 170); c.lineTo(hx, hy); c.stroke(); c.beginPath(); c.arc(px, py, 132 + w / 2, 0, 7); c.fill(); c.beginPath(); c.roundRect(px - 150 - w / 2, py + 150 - w / 2, 300 + w, 700, 120); c.fill(); };
  body(12, '#C4CADB'); body(0, '#2E333F'); c.strokeStyle = '#A9B0C4'; c.lineWidth = 7; c.beginPath(); c.arc(px + 112, py - 8, 34, -1.9, 1.9); c.stroke(); c.beginPath(); c.moveTo(px + 84, py - 24); c.lineTo(px - 40, py - 34); c.stroke();
  c.save(); c.translate(hx, hy); c.rotate(.42); c.fillStyle = '#A9B0C4'; c.beginPath(); c.roundRect(-13, -66, 26, 84, 10); c.fill(); c.fillStyle = C.red; c.beginPath(); c.arc(0, -64, 9, 0, 7); c.fill(); c.restore(); c.restore();
  const q = prog(t, 28.0, 28.16, E.back); if (q > 0) pill(c, '이 부분은\n본인이 설명해 보세요.', 640, 1370, { k: q, size: 58, tail: [-262, 1], a: 1 - prog(t, 29.7, 29.85) });
}
