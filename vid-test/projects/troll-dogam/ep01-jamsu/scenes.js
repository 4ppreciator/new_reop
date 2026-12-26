// 트롤 도감 #01 조별과제 잠수범 — 장면 연출 (시각은 timeline.json의 음성에 맞춤)
import { readFileSync } from 'node:fs';
import { W, H, C, E, F, clamp, lerp, prog, key, step, rnd, mix, ink, oval, rect, line, trace, text, rich, narr, bubble, cam, impulse, measure } from '../engine/kit.js';
import { stick, needle, snorkel } from '../engine/stick.js';
const J = f => JSON.parse(readFileSync(new URL(f, import.meta.url)));
const TL = J('timeline.json'), AMP = J('voice/amps.json'), V = TL.voice;
export const DUR = TL.dur;
const amp = (id, t) => { const i = Math.floor((t - V[id]) * 30), a = AMP[id]; return i < 0 || i >= a.length ? null : a[i]; };
const talk = (t, ids, rest) => { for (const i of ids) { const a = amp(i, t); if (a !== null) return a; } return rest; };
const bg = (ctx, c) => { ctx.fillStyle = c; ctx.fillRect(0, 0, W, H); };
const blink = (t, eye, o = 0) => ((t + o) % 2.7) < .11 ? 'closed' : eye;
const GY = 1400;                       // 바닥 높이
const POS = { curly: 160, glasses: 345, leader: 530, troll: 800 };

// ── 1. 조별과제 결성 (0 ~ 6.6) ─────────────────────────────
function board(ctx, t) {
  rect(ctx, 150, 455, 780, 300, { fill: '#FFF', r: 16, w: 9, seed: 5 });
  text(ctx, '4인 1조 발표 과제', 470, 530, { size: 72, font: F.hand });
  line(ctx, 190, 583, 750, 583, { w: 4, color: C.gray, seed: 6 });
  text(ctx, '자료 조사 :', 200, 660, { size: 64, font: F.hand, align: 'left' });
  const k = prog(t, 4.5, 4.95, E.lin);
  if (k > 0) { ctx.save(); ctx.beginPath(); ctx.rect(470, 600, 250 * k, 120); ctx.clip(); text(ctx, '김잠수', 485, 658, { size: 76, font: F.hand, color: '#EE7B0C', align: 'left' }); ctx.restore(); }
  else line(ctx, 485, 690, 690, 690, { w: 4, color: C.gray, seed: 8 });
  oval(ctx, 830, 645, 74, 60, { w: 7, color: C.red, seed: 9 }); text(ctx, 'D-21', 830, 648, { size: 52, color: C.red });
}
function opening(ctx, t) {              // 앞에서 쑥 올라오는 주황 머리
  bg(ctx, C.paper);
  const y = key(t, [[0, 2190], [1.35, 2150], [1.95, 1800, E.elastic], [2.8, 1800], [2.95, 1870]]);
  const seen = prog(t, 1.75, 2.0);
  line(ctx, -20, 1190, W + 20, 1190, { w: 9, seed: 4 });
  [['curly', 200], ['leader', 540], ['glasses', 880]].forEach(([n, x], i) => {
    const lk = i === 0 ? .8 : i === 2 ? -.8 : 0;
    stick(ctx, n, { x, y: 1190, s: 1.06, headRot: Math.sin(t * 1.4 + i) * .03 + (i - 1) * .05 * (1 - seen), headDy: 5 * (1 - seen),
      face: seen > .4 ? { eye: 'wide', look: [lk, 1], mouth: 'o', brow: .6, browY: 10 } : { eye: blink(t, 'half', i), look: [key(t, [[0, lk], [.7, lk], [.95, -lk]]), .3], mouth: 'flat', brow: .3 } }, t);
  });
  stick(ctx, 'troll', { x: 540, y, s: 2.55, mask: 1, sq: impulse(t, 1.72, .35, -.5), sway: Math.sin(t * 9) * 4, noLegs: true, handL: [-40, 118], handR: [40, 118],
    face: { eye: t < 1.4 ? blink(t, 'wide', 1.3) : 'happy', look: [Math.sin(t * 2.4) * .9, -.5], mouth: 'grin', brow: t < 1.4 ? .2 : null, browY: 8 } }, t);
  narr(ctx, t, -1, 2.93, [[['조별과제엔']], [['꼭 '], ['한 명', '#EE7B0C'], [' 있습니다']]], { y: 400, size: 92 });
}
function crew(ctx, t, faces, y = GY, extra = {}) {
  return Object.fromEntries(['curly', 'glasses', 'leader'].map((n, i) => [n, stick(ctx, n, { x: POS[n], y, s: 1, headRot: Math.sin(t * 1.7 + i * 2) * .025, ...(extra[n] || {}), face: faces(n, i) }, t)]));
}
function pier(ctx) {                    // 물속 단면에서 보이는 나루
  for (const x of [70, 330, 610]) { line(ctx, x, GY + 20, x, GY + 420, { w: 22, color: '#8A6B4A', seed: x }); }
  rect(ctx, -40, GY, 710, 34, { fill: '#C79A6B', w: 8, r: 6, seed: 12 });
  for (let x = 60; x < 640; x += 120) line(ctx, x, GY + 4, x, GY + 30, { w: 5, seed: x });
}
function wave(ctx, y, t, a, x0 = -300, x1 = W + 300) { const p = []; for (let x = x0; x <= x1; x += 45) p.push([x, y + Math.sin(x * .014 + t * 2.4) * a + Math.sin(x * .031 - t * 1.7) * a * .5]); return p; }
const drops = (ctx, t, t0, x, y, n, pw) => { const q = t - t0; if (q < 0 || q > 1) return; for (let i = 0; i < n; i++) { const vx = (rnd(i + 3) - .5) * 620 * pw, vy = -(500 + rnd(i + 40) * 760) * pw, px = x + vx * q, py = y + vy * q + 1500 * q * q; if (py > y + 20) continue; oval(ctx, px, py, 9 + rnd(i) * 11, 12 + rnd(i) * 12, { w: 5, fill: C.water, seed: i, n: 8, amp: 1 }); } };

// ── 2. 물속 (수면 = GY) ───────────────────────────────────
const SEA = GY + 760;                  // 바닥
const MSG = [['자료 어디까지 됐어요?', 10.12, 11.35, 285, 0], ['저기요?', 12.05, 12.6, 250, 1], ['살아 계세요?', 13.05, 13.95, 560, 2]];
function chat(ctx, s, x, y, { rot = 0, one = 1, sc = 1, red = 0 } = {}) {
  const w = measure(ctx, s, 46) + 56; ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(sc, sc);
  rect(ctx, -w / 2, -42, w, 84, { fill: red ? '#FFD9D4' : C.yellow, r: 26, w: 7, seed: s.length });
  text(ctx, s, 0, 2, { size: 46 });
  if (one > 0) text(ctx, '1', -w / 2 - 28, 18, { size: 60 * one, color: '#EE7B0C', stroke: '#FFF', sw: 13 }); ctx.restore();
}
function underwater(ctx, t) {
  const g = ctx.createLinearGradient(0, GY, 0, SEA + 500); g.addColorStop(0, '#8FD3F4'); g.addColorStop(.55, '#4FA6DC'); g.addColorStop(1, '#2672B5');
  trace(ctx, [...wave(ctx, GY + 26, t, 7), [W + 360, SEA + 900], [-360, SEA + 900]], { closed: false, amp: 0 }); ctx.closePath(); ctx.fillStyle = g; ctx.fill();
  ink(ctx, wave(ctx, GY + 26, t, 7), { w: 8, amp: 0 });
  for (let i = 0; i < 3; i++) { ctx.save(); ctx.globalAlpha = .13; ctx.fillStyle = '#FFF'; ctx.beginPath(); const x = 560 + i * 190 + Math.sin(t * .6 + i) * 24; ctx.moveTo(x, GY + 40); ctx.lineTo(x + 90, GY + 40); ctx.lineTo(x - 70, SEA); ctx.lineTo(x - 210, SEA); ctx.fill(); ctx.restore(); }
  pier(ctx);
  // 바닥과 휴양지 세트
  trace(ctx, [[-300, SEA + 10], [200, SEA - 8], [520, SEA + 8], [860, SEA - 6], [W + 300, SEA + 6], [W + 600, SEA + 1400], [-600, SEA + 1400]], { closed: false, seed: 14 }); ctx.closePath(); ctx.fillStyle = '#F2DDA4'; ctx.fill(); ink(ctx, [[-300, SEA + 10], [200, SEA - 8], [520, SEA + 8], [860, SEA - 6], [W + 300, SEA + 6]], { w: 8, seed: 14 });
  for (const [x, h] of [[70, 150], [120, 95], [1010, 170]]) ink(ctx, [0, 1, 2, 3, 4].map(i => [x + Math.sin(t * 1.6 + i * .9 + x) * 14 * i / 4, SEA - h * i / 4]), { w: 11, color: '#1F8F6B', seed: x, amp: 1 });
  // 지나가는 물고기
  for (let i = 0; i < 3; i++) { const x = ((t - 9) * (120 + i * 22) + i * 70) % 1500 - 150, y = GY + 330 + i * 52 + Math.sin(t * 3 + i) * 8; oval(ctx, x, y, 24, 14, { w: 5, fill: '#FFF', seed: 60 + i, n: 9 }); ink(ctx, [[x - 24, y], [x - 42, y - 12], [x - 42, y + 12], [x - 24, y]], { w: 5, seed: 64 + i }); ctx.fillStyle = C.ink; ctx.beginPath(); ctx.arc(x + 11, y - 3, 3, 0, 7); ctx.fill(); }
}
function lounge(ctx, t) {
  const bx = 640, by = SEA - 4;
  // 스탠드 + 줄
  line(ctx, 940, by, 940, by - 330, { w: 9, seed: 70 }); ink(ctx, [[880, by - 320], [905, by - 392], [975, by - 392], [1000, by - 320]], { w: 8, fill: C.yellow, closed: false, seed: 71 }); line(ctx, 880, by - 320, 1000, by - 320, { w: 8, seed: 72 });
  const pull = prog(t, 18.95, 19.1), cord = [915, by - 235 + pull * 26]; line(ctx, 915, by - 318, ...cord, { w: 4, seed: 73, amp: .8 }); oval(ctx, ...cord, 8, 8, { w: 4, fill: '#FFF', seed: 74, n: 8, amp: .5 });
  // 접이식 의자
  line(ctx, bx - 125, by - 235, bx + 40, by - 62, { w: 13, color: C.red, seed: 75 }); line(ctx, bx + 40, by - 62, bx + 205, by - 70, { w: 13, color: C.red, seed: 76 }); line(ctx, bx - 40, by - 140, bx + 50, by, { w: 8, seed: 77 }); line(ctx, bx + 130, by - 66, bx - 10, by, { w: 8, seed: 78 }); line(ctx, bx + 190, by - 68, bx + 200, by, { w: 8, seed: 79 });
  const rd = t >= 16.55, saw = t >= 17.25, caught = t >= 17.78, zz = !rd;
  const reach = prog(t, 18.45, 18.85), hold = prog(t, 16.6, 16.95);
  const r = stick(ctx, 'troll', { x: bx + 30, y: by + 34, s: 1.02, lean: -.72 + reach * .3, footL: [128, -96], footR: [134, -72], kneeL: -1, kneeR: -1, mask: 0,
    handL: [-52, 60], handR: [lerp(lerp(66, 98, hold), 232, reach), lerp(lerp(20, 6, hold), -90, reach)], elbR: 1, headRot: .28 + Math.sin(t * 1.3) * .03 + (caught ? -.1 : 0),
    face: caught ? { eye: t > 18.45 ? 'half' : 'tiny', look: [t > 18.45 ? .9 : .2, t > 18.45 ? 0 : -.9], mouth: t > 18.45 ? 'side' : 'stiff', sweat: t > 18.45 ? 0 : 1, brow: .4 } : rd ? { eye: 'wide', look: [.1, saw ? .2 : .8], mouth: saw ? 'o' : 'flat', brow: .4, browY: 6 } : { eye: 'closed', mouth: 'smile' } }, t);
  // 음료
  if (!rd) { const [hx, hy] = r.R; oval(ctx, hx + 4, hy - 14, 26, 24, { w: 7, fill: '#9A6A3C', seed: 81, n: 10 }); line(ctx, hx + 8, hy - 34, hx + 26, hy - 74, { w: 6, color: C.red, seed: 82 }); }
  if (zz && t > 12) for (let i = 0; i < 3; i++) { const q = ((t * .45 + i / 3) % 1); text(ctx, 'Z', r.head[0] + 70 + q * 80, r.head[1] - 70 - q * 130, { size: 34 + q * 40, color: '#FFF', font: F.fat, alpha: Math.sin(q * Math.PI), rot: .15 }); }
  for (let i = 0; i < 4; i++) { const q = (t * .5 + i * .27) % 1, x = r.head[0] + 100 + Math.sin(q * 9 + i) * 14; ctx.save(); ctx.globalAlpha = 1 - q; oval(ctx, x, r.head[1] - 120 - q * 420, 7 + i * 3, 7 + i * 3, { w: 4.5, color: '#FFF', seed: 85 + i, n: 9, amp: .6 }); ctx.restore(); }
  // 가라앉는 메시지
  MSG.forEach(([s, a, b, fx, i]) => {
    if (t < a) return;
    const xa = 590, ya = GY - 470, xw = 800; let x = xa, y = ya, rot = 0, sc = 1.3;
    if (t < b) return chat(ctx, s, xa, ya, { sc: 1.3 * E.back(clamp((t - a) / .18)) });
    const fall = clamp((t - b) / .34);
    if (fall < 1) { x = lerp(xa, xw, fall); y = lerp(ya, GY + 40, fall * fall) - Math.sin(fall * Math.PI) * 40; rot = fall * .25; sc = lerp(1.3, 1, fall); }
    else { const k = clamp((t - b - .34) / 2.25), fy = [SEA - 44, SEA - 128, r.head[1] + 120][i]; sc = 1; x = lerp(xw, i === 2 ? 760 : fx, E.io(k)) + Math.sin(k * 11) * 26 * (1 - k); y = lerp(GY + 40, fy, E.out(k) * .35 + k * .65); rot = Math.sin(k * 9) * .16 * (1 - k) + [.04, -.07, 0][i] * k; }
    drops(ctx, t, b + .32, xw, GY + 22, 9, .6);
    if (i === 2 && t >= 16.6) {          // 집어 들어 읽음 → '1' 사라짐 → 놓아 버림
      const drop = prog(t, 18.4, 18.8, E.in), hx = r.R[0] + 142, hy = r.R[1] - 8;
      if (t < 18.4) { x = lerp(x, hx, hold); y = lerp(y, hy, hold); } else { x = lerp(790, 700, drop); y = lerp(SEA - 170, SEA - 40, drop); rot = .12 * drop; }
      chat(ctx, s, x, y, { rot, one: t >= 17.25 ? 0 : 1 });
      if (t < 18.4 && hold > .5) oval(ctx, r.R[0] + 6, r.R[1], 10, 10, { w: 5, fill: C.ink, seed: 88, n: 8 });
      if (t >= 17.25 && t < 17.75) { const q = (t - 17.25) / .5; for (let n = 0; n < 8; n++) { const an = n / 8 * 6.28, cx = x - 165, cy = y + 20; line(ctx, cx + Math.cos(an) * (20 + q * 40), cy + Math.sin(an) * (20 + q * 40), cx + Math.cos(an) * (36 + q * 66), cy + Math.sin(an) * (36 + q * 66), { w: 8 * (1 - q) + 1, color: '#FFF', seed: n }); } }
    } else chat(ctx, s, x, y, { rot, sc });
  });
}
function pool(ctx, t) {                 // 3주가 흘러가는 D-day
  if (t < V.n3 - .1 || t > 16.5) return; const d = Math.round(key(t, [[14.45, 21], [16.05, 2, E.lin]])), a = clamp((t - 14.3) / .15) * clamp((16.5 - t) / .15), p = t < 16.05 ? 1 + .06 * Math.abs(Math.sin(t * 38)) : 1 + impulse(t, 16.05, .3, .35);
  text(ctx, `D-${d}`, 370, 960, { size: 190, font: F.fat, color: d <= 3 ? C.red : '#FFF', stroke: d <= 3 ? '#FFF' : '#2B7DB8', sw: 22, sc: p, alpha: a });
}
function partOne(ctx, t) {
  if (t < 2.95) return opening(ctx, t);
  bg(ctx, C.paper);
  const wet = t >= 8.3, pan = prog(t, 8.75, 9.75), z = key(t, [[2.95, 1.1], [6.6, 1.1], [7.3, 1.34], [8.0, 1.3], [8.35, 1.0]]), cx = key(t, [[6.6, 540], [7.3, 700], [8.0, 690], [8.35, 540]]), cy = key(t, [[6.6, 1000], [7.3, 1120], [8.0, 1040], [8.35, 960]]) + pan * 640;
  cam(ctx, { x: cx, y: cy, z, t, shake: impulse(t, 8.32, .4, 34) }, () => {
    if (t < 7.1) { ctx.save(); ctx.translate(0, -900 * prog(t, 6.6, 7.0, E.in)); board(ctx, t); ctx.restore(); }
    if (!wet) line(ctx, -200, GY, W + 200, GY, { w: 9, seed: 4 });
    const jump = t >= 8.02;
    if (wet) underwater(ctx, t);
    crew(ctx, t, (n, i) => {
      if (t < 4.0) return { eye: blink(t, 'dot', i), look: [.9, 0], turn: .45, mouth: 'flat', brow: .3, browY: 4 };
      if (t < 6.7) return { eye: 'happy', turn: .4, mouth: n === 'leader' ? talk(t, ['l1'], 'grin') : 'grin', rest: 'smile' };
      if (t < 8.1) return { eye: 'dot', look: [.9, 0], turn: .55, mouth: 'smile', brow: .5, browY: 6 };
      if (t < 10) return { eye: 'wide', look: [.8, 1], turn: .5, mouth: 'o', brow: .8, browY: 12 };
      const tired = clamp((t - 14.4) / 1.6); if (t > 17.3 && t < 17.72) return { eye: 'wide', look: [.7, 1], turn: .5, mouth: 'o', brow: .8, browY: 12 };
      if (t > 17.72) return { eye: 'glare', look: [.9, 1], turn: .5, mouth: n === 'leader' ? talk(t, ['l5'], 'frown') : 'frown', rest: 'frown', vein: n === 'leader' ? 1 : 0, bags: 1 };
      return { eye: tired > .5 ? 'half' : blink(t, 'dot', i), look: [.8, .9], turn: .5, mouth: n === 'leader' ? talk(t, ['l2', 'l3', 'l4'], 'flat') : 'flat', brow: 1, browY: 3, bags: tired > .6 ? 1 : 0, sweat: t > 13 ? .4 : 0 };
    }, GY, Object.fromEntries(['curly', 'glasses', 'leader'].map((n, i) => {
      const cl = t > 4.9 && t < 6.6 ? Math.abs(Math.sin(t * 11 + i)) : 0, hop = t > 17.75 && t < 18.7 ? Math.abs(Math.sin(t * 14 + i)) * 14 : 0, leanW = t > 10 ? .1 : 0;
      return [n, { ...(cl ? { handL: [-14 - cl * 26, 34], handR: [14 + cl * 26, 34], elbL: 1, elbR: -1 } : {}), y: GY - hop, lean: leanW, ...(t > 10 ? { handR: [58, 42 - (n === 'leader' ? 10 : 0)], elbR: -1 } : {}), ...(t > 17.75 && n === 'leader' ? { handR: [110, 40] } : {}) }];
    })));
    if (t > 10 && t < 17.7) for (const n of ['curly', 'glasses', 'leader']) { const x = POS[n] + 84, y = GY - 178; rect(ctx, x - 16, y - 30, 32, 54, { r: 7, w: 6, fill: '#BFE6FA', seed: x }); }
    if (t > 4.95 && t < 6.5) for (let i = 0; i < 6; i++) { const q = clamp((t - 4.95 - i * .06) / .7), an = i / 6 * 6.28 + .4, d = 130 + E.out(q) * 60, x = POS.troll + Math.cos(an) * d, y = GY - 300 + Math.sin(an) * d * .9; if (q > 0 && q < 1) { const r = 22 * Math.sin(q * Math.PI); ctx.fillStyle = C.yellow; ctx.beginPath(); for (let k = 0; k < 8; k++) { const a = k / 8 * 6.28, rr = k % 2 ? r * .35 : r; ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } ctx.fill(); } }
    // 트롤
    if (!wet) {
      const hop = t < 5.1 ? Math.abs(Math.sin((t - 2.95) * 8.5)) * 34 : 0, mk = 1 - prog(t, 7.2, 7.42, E.out), arc = clamp((t - 8.02) / .3);
      const base = { s: 1.12, mask: mk, sway: Math.sin(t * 9) * 3 };
      if (!jump) {
        const cr = key(t, [[7.72, 0], [7.95, 40], [8.02, 40]]);
        const up = t < 5.1 ? { handR: [100 + Math.sin(t * 22) * 9, -84], elbR: 1 } : t < 6.7 ? { handR: [40, 66], handL: [-40, 66], elbL: 1, elbR: -1 } : t < 7.45 ? { handL: [-62, -86], handR: [62, -86], elbL: -1, elbR: 1 } : cr > 2 ? { handL: [-95, 60], handR: [95, 60] } : { handR: [92, 0], elbR: -1 };
        const r = stick(ctx, 'troll', { x: POS.troll, y: GY - hop, ...base, ...up, crouch: cr, sq: cr / 90, face: t < 5.12 ? { eye: 'happy', mouth: talk(t, ['t1'], 'grin'), rest: 'grin' } : { eye: mk < .5 ? 'happy' : blink(t, 'dot'), mouth: 'grin', look: [-.4, 0] } }, t);
        if (t > 7.45 && cr < 2) ink(ctx, [[r.R[0], r.R[1]], [r.R[0] + 2, r.R[1] - 26]], { w: 11, seed: 3 });
      } else { ctx.save(); const x = POS.troll + arc * 20, y = lerp(GY - 230, GY + 120, arc * arc) - Math.sin(arc * Math.PI) * 250; ctx.translate(x, y); ctx.rotate(lerp(.2, 3.0, E.io(clamp(arc * 1.15)))); stick(ctx, 'troll', { x: 0, y: 200, ...base, mask: 0, handL: [-94, -92], handR: [94, -92], elbL: -1, elbR: 1, footL: [-12, 6], footR: [12, 6], face: { eye: 'happy', mouth: 'grin' } }, t); ctx.restore(); }
    } else { drops(ctx, t, 8.3, POS.troll + 20, GY + 20, 34, 1.35); if (t > 9.0) lounge(ctx, t); }
  });
  bubble(ctx, t, 2.98, 3.82, '저요!', 640, 850, [770, 960], { size: 92 });
  bubble(ctx, t, 3.86, 5.12, '자료 조사 할게요!', 560, 850, [765, 960], { size: 82 });
  bubble(ctx, t, V.l1, 6.6, '오, 든든한데요?', 440, 850, [525, 960], { size: 78 });
  narr(ctx, t, V.n2, 7.95, [[['그리고 그는,']]], { y: 420, size: 100 });
  narr(ctx, t, 8.05, 9.12, [[['잠수', '#1C86C6'], ['했습니다']]], { y: 420, size: 116 });
  narr(ctx, t, V.n3, 16.5, [[['무려 '], ['3주', C.red], [' 동안']]], { y: 290, size: 100 });
  if (t > 10) pool(ctx, t);
  bubble(ctx, t, V.l5, 18.75, '읽었잖아요!!', 590, 270, [560, 385], { size: 100, shake: 9, color: C.red });
  // 불 끄기 → 밤
  if (t >= 19.12) { ctx.fillStyle = C.night; ctx.fillRect(0, 0, W, H); const o = t < 19.45 ? 1 : 0; if (o) for (const s of [-1, 1]) { ctx.fillStyle = '#FFF'; ctx.beginPath(); ctx.ellipse(545 + s * 25, 1268, 11, (t > 19.32 ? 2 : 13), 0, 0, 7); ctx.fill(); } }
}

// ── 3. 이틀 밤 (19.6 ~ 26.9) ───────────────────────────────
const FILES = ['발표_최종.ppt', '발표_진짜최종.ppt', '발표_진짜최종_제발.ppt'];
function nights(ctx, t) {
  const dawn = prog(t, 25.95, 26.8), L = mix(C.nightLine, C.ink, dawn);
  bg(ctx, dawn < .5 ? mix(C.night, '#F2A46B', dawn * 2) : mix('#F2A46B', C.paper, dawn * 2 - 1));
  // 창밖: 달-해-달-해
  const cyc = key(t, [[19.7, .15], [23.0, 2.35, E.lin], [25.9, 2.5, E.lin], [26.8, 3.35]]), day = Math.sin(cyc * Math.PI * 1) ** 2;
  const wy = 470, sky = dawn > .01 ? mix('#2B3166', '#FFD28A', dawn) : mix('#2B3166', '#86B7E8', clamp((cyc % 2 > 1 ? Math.sin((cyc % 1) * Math.PI) : 0) * 1.4));
  rect(ctx, 330, wy, 420, 330, { fill: sky, r: 8, w: 9, color: L, seed: 5 }); ctx.save(); ctx.beginPath(); ctx.rect(336, wy + 6, 408, 318); ctx.clip();
  const u = cyc % 1, isSun = Math.floor(cyc) % 2 === 1, sx = 330 + u * 420, sy = wy + 260 - Math.sin(u * Math.PI) * 190;
  oval(ctx, sx, sy, 44, 44, { w: 6, fill: isSun ? '#FFB02E' : '#FFF3B8', seed: 6 }); if (!isSun) { ctx.fillStyle = sky; ctx.beginPath(); ctx.arc(sx + 20, sy - 10, 36, 0, 7); ctx.fill(); }
  ctx.restore(); line(ctx, 540, wy, 540, wy + 330, { w: 7, color: L, seed: 7 }); line(ctx, 330, wy + 165, 750, wy + 165, { w: 7, color: L, seed: 8 });
  // 셋
  const DY = 1350, tired = t > 21.4, dead = t > 23.4;
  const P = { curly: 200, leader: 540, glasses: 880 };
  Object.entries(P).forEach(([n, x], i) => {
    const drop = n === 'curly' ? prog(t, 25.0, 25.2, E.in) : 0, done = t > 25.9, nod = n === 'glasses' && dead ? Math.max(0, Math.sin(t * 2.2)) ** 6 * .28 : 0, bob = Math.sin(t * 13 + i * 2) * 1.8 * (done ? 0 : 1);
    const armsUp = done && n !== 'curly' ? prog(t, 25.92, 26.15, E.back) : 0;
    if (!done) { ctx.save(); ctx.globalAlpha = .16 + .02 * Math.sin(t * 20 + i); const g = ctx.createRadialGradient(x, DY - 120, 20, x, DY - 120, 250); g.addColorStop(0, '#9FD6FF'); g.addColorStop(1, 'rgba(159,214,255,0)'); ctx.fillStyle = g; ctx.fillRect(x - 260, DY - 380, 520, 400); ctx.restore(); }
    const r = stick(ctx, n, { x, y: DY + 150, s: 1.36, noLegs: true, armsFront: false, headDy: drop * 150 + bob, headDx: drop * 22, headRot: drop * 1.35 + nod + (dead ? Math.sin(t * 1.3 + i) * .05 : 0),
      handL: armsUp ? [-60, lerp(80, -112, armsUp)] : [-46, 72], handR: armsUp ? [60, lerp(80, -112, armsUp)] : [46, 72], elbL: armsUp ? 1 : 1, elbR: -1,
      face: drop > .5 ? { eye: 'x', mouth: 'wavy', bags: 1 } : done ? { eye: 'closed', mouth: 'wavy', bags: 1, brow: 1 } : { eye: n === 'glasses' ? 'dot' : dead ? 'half' : tired ? 'half' : blink(t, 'dot', i), glint: n === 'glasses', look: [0, .8], mouth: dead ? 'wavy' : 'flat', bags: tired && n !== 'glasses' ? 1 : 0, brow: dead ? 1 : null, sweat: n === 'leader' && t > 23 ? .7 : 0 } }, t, { line: L, w: 10.5 });
    if (drop >= 1) { const q = clamp((t - 25.25) / 1.5), y = r.head[1] - 60 - q * 330; ctx.save(); ctx.globalAlpha = .9 * clamp(q * 5) * clamp((1 - q) * 3); ink(ctx, [[x + 60, y + 70], [x + 12, y + 30], [x + 10, y - 20], [x + 45, y - 46], [x + 80, y - 20], [x + 82, y + 28]], { fill: '#FFF', closed: true, w: 6, color: '#8FA4C8', seed: 91 }); ctx.fillStyle = C.ink; for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(x + 45 + s * 12, y - 8, 4, 0, 7); ctx.fill(); } ink(ctx, [[x + 38, y + 10], [x + 45, y + 6], [x + 52, y + 10]], { w: 4, seed: 92, amp: .5 }); ctx.restore(); }
  });
  // 책상, 노트북, 쌓이는 컵
  rect(ctx, -30, DY, W + 60, 700, { fill: mix('#23284A', '#EBDCC2', dawn), w: 9, color: L, r: 4, seed: 9 });
  Object.values(P).forEach((x, i) => { if (i === 0 && t > 25.2) { rect(ctx, x - 175, DY - 26, 150, 22, { fill: '#C9CEDD', w: 7, color: L, r: 6, seed: 20 }); return; } rect(ctx, x - 104, DY - 124, 208, 122, { fill: mix('#3A4170', '#C9CEDD', dawn), w: 8, color: L, r: 12, seed: 20 + i }); oval(ctx, x, DY - 64, 13, 13, { w: 5, color: L, seed: 24, n: 9, amp: .6 }); });
  [[345, 0, 20.6], [399, 0, 21.6], [372, 1, 22.6], [682, 0, 21.1], [736, 0, 22.1], [709, 1, 23.3], [712, 2, 24.2], [368, 2, 24.6]].forEach(([x, r, a], i) => { if (t < a) return; const k = E.back(clamp((t - a) / .2)), y = DY - 4 - r * 64; ctx.save(); ctx.translate(x + r * 3, y); ctx.scale(k, k); ink(ctx, [[-22, -62], [22, -62], [16, 0], [-16, 0]], { closed: false, fill: '#FFF', w: 6, seed: i + 30, color: C.ink, amp: .8 }); line(ctx, -22, -62, -16, 0, { w: 6, seed: i }); line(ctx, -26, -62, 26, -62, { w: 9, seed: i + 5 }); rect(ctx, -20, -44, 40, 20, { fill: '#B5793F', color: null, r: 3, amp: .5 }); ctx.restore(); });
  // 저장 창
  FILES.forEach((f, i) => { const a = 23.08 + i * .85; if (t < a || t > 26.0) return; const k = E.back(clamp((t - a) / .18)), y = 555 + i * 92, x = 470 + i * 42, w = 660; ctx.save(); ctx.globalAlpha = clamp((26.0 - t) / .15); ctx.translate(x, y); ctx.scale(k, k); rect(ctx, -w / 2, -78, w, 178, { fill: '#FFF', r: 18, w: 8, seed: 40 + i }); ctx.save(); trace(ctx, [[0, 0]], {}); ctx.restore(); rect(ctx, -w / 2 + 8, -72, w - 16, 48, { fill: ['#BFE6FA', '#FFE59A', '#FFB9B0'][i], color: null, r: 12, amp: 0 }); text(ctx, '다른 이름으로 저장', -w / 2 + 34, -48, { size: 34, align: 'left' }); text(ctx, f, 0, 38, { size: i === 2 ? 58 : 64, color: i === 2 ? C.red : C.ink }); ctx.restore(); });
  narr(ctx, t, V.n4, 21.55, [[['결국 '], ['셋이서', C.yellow]]], { y: 340, size: 92, dark: true });
  narr(ctx, t, 21.62, 23.02, [[['이틀 밤', C.yellow], ['을 새웠습니다']]], { y: 340, size: 86, dark: true });
  narr(ctx, t, 25.92, 27, [[['PPT 완성', C.red], ['…']]], { y: 340, size: 96 });
}

// ── 4. 발표 당일 (26.9 ~ 34.4) ─────────────────────────────
const LINE = { curly: 150, glasses: 325, leader: 500, troll: 790 };
function slide(ctx, t, chart) {
  rect(ctx, 130, 440, 820, 420, { fill: '#FFF', r: 10, w: 10, seed: 5 });
  if (!chart) { text(ctx, '협업의 중요성', 540, 610, { size: 112 }); line(ctx, 250, 690, 830, 690, { w: 7, color: '#EE7B0C', seed: 6 }); text(ctx, '4조 발표', 540, 762, { size: 62, font: F.hand }); }
  else {
    text(ctx, '3. 자료 조사 결과', 180, 500, { size: 58, align: 'left' }); line(ctx, 200, 800, 880, 800, { w: 6, seed: 7 }); line(ctx, 200, 800, 200, 560, { w: 6, seed: 8 });
    [90, 150, 70, 190, 120, 215].forEach((h, i) => rect(ctx, 240 + i * 105, 800 - h, 56, h, { fill: ['#BFE6FA', '#FFE59A'][i % 2], w: 6, r: 4, seed: 30 + i })); ink(ctx, [[262, 730], [370, 640], [475, 700], [580, 600], [690, 660], [800, 560]], { w: 7, color: C.red, seed: 40 });
  }
}
const trio = (ctx, t, f, P = LINE, y = GY, ex = () => ({}), o) => Object.fromEntries(['curly', 'glasses', 'leader'].map((n, i) => [n, stick(ctx, n, { x: P[n], y, s: .98, lean: Math.sin(t * 1.1 + i * 2) * .035, headRot: Math.sin(t * .9 + i) * .05, ...ex(n, i), face: f(n, i) }, t, o)]));
function stage(ctx, t) {
  bg(ctx, C.paper);
  const push = prog(t, 32.0, 33.0), open = prog(t, 29.02, 29.14, E.out);
  cam(ctx, { x: lerp(540, 560, push), y: lerp(960, 1130, push), z: lerp(1, 1.24, push), t, shake: impulse(t, 29.12, .35, 26) }, () => {
    slide(ctx, t, false); line(ctx, -300, GY, W + 300, GY, { w: 9, seed: 4 });
    // 문
    const dx = 900, dy = GY - 480; rect(ctx, dx, dy, 230, 480, { fill: open > .3 ? '#FFF2C4' : '#D9C3A0', w: 9, r: 4, seed: 11 });
    if (open < .3) oval(ctx, dx + 34, dy + 260, 10, 10, { w: 6, fill: C.yellow, seed: 12, n: 8 }); else { ctx.save(); ctx.globalAlpha = .45 * clamp((31.2 - t) * 2); ctx.fillStyle = '#FFE58A'; ctx.beginPath(); ctx.moveTo(dx, dy); ctx.lineTo(dx, GY); ctx.lineTo(dx - 380, GY + 190); ctx.lineTo(dx - 180, dy + 40); ctx.fill(); ctx.restore(); }
    const tn = i => prog(t, [32.75, 32.45, 32.15][i], [33.05, 32.8, 32.55][i], E.io);
    const T = trio(ctx, t, (n, i) => {
      if (t < 29.1) return { eye: n === 'glasses' ? 'dot' : 'half', look: [0, .6], mouth: 'flat', bags: 1, brow: 1 };
      if (t < 32.1) return { eye: 'half', look: [.9, 0], turn: .15, mouth: 'flat', bags: 1, brow: t < 30.4 ? .4 : null };
      const k = tn(i); return { eye: k > .55 ? 'glare' : 'half', look: [lerp(0, 1, k), 0], turn: lerp(.1, .95, k), mouth: k > .7 ? 'frown' : 'flat', bags: 1, vein: n === 'leader' && t > 33.5 ? E.back(clamp((t - 33.5) / .2)) : 0 };
    }, LINE, GY, (n, i) => t > 32 ? { lean: 0, headRot: 0 } : {});
    if (t >= 29.1) {
      const x = key(t, [[29.1, 1010], [29.6, 1000], [30.55, LINE.troll]]), wk = t > 29.6 && t < 30.55, ph = t * 10, cold = t > 31.75, sting = [33.21, 33.51, 33.81].filter(a => t >= a).length;
      oval(ctx, x, GY + 14, 70 * prog(t, 29.6, 31), 13, { w: 5, fill: C.water, seed: 50 });
      const r = stick(ctx, 'troll', { x: x + (sting ? Math.sin(t * 60) * impulse(t, [0, 33.21, 33.51, 33.81][sting], .3, 14) : 0), y: GY - (wk ? Math.abs(Math.sin(ph)) * 16 : 0), s: 1.04, mask: 1, sq: impulse(t, 29.12, .3, -.3),
        handR: cold ? [lerp(100, 44, prog(t, 33.2, 33.9)), lerp(-84, 100, prog(t, 33.2, 33.9))] : [100 + Math.sin(t * 17) * 12, -84], elbR: t < 33.5 ? 1 : -1, handL: [-46, 98], footL: wk ? [-24 + Math.sin(ph) * 34, -Math.max(0, Math.cos(ph)) * 22] : undefined, footR: wk ? [24 - Math.sin(ph) * 34, -Math.max(0, -Math.cos(ph)) * 22] : undefined,
        face: sting ? { eye: 'tiny', look: [-1, 0], turn: -.3, mouth: 'stiff', sweat: 1, brow: 1, browY: 4 } : cold ? { eye: t > 32.5 ? 'dot' : 'happy', look: [-1, 0], turn: -.25, mouth: 'grin', brow: t > 32.5 ? .6 : null, sweat: t > 32.7 ? .4 : 0 } : { eye: 'happy', turn: -.3, mouth: talk(t, ['t2', 't3'], 'grin'), rest: 'grin', blush: 1 } }, t);
      for (let i = 0; i < 4; i++) { const q = (t * 1.3 + i * .25) % 1; if (t < 32) { ctx.save(); ctx.globalAlpha = 1 - q; oval(ctx, x + [-80, 70, -50, 92][i], GY - 330 + q * 300, 6, 9, { w: 4, fill: C.water, seed: i, n: 7, amp: .5 }); ctx.restore(); } }
      [['leader', 33.05, [-66, -20]], ['glasses', 33.35, [-62, 22]], ['curly', 33.65, [-56, 46]]].forEach(([n, a, o], i) => { const h = T[n].head; needle(ctx, t, a, [h[0] + 60, h[1]], [r.head[0] + o[0], r.head[1] + o[1]], { len: 105, sd: i }); if (t > a + .16) text(ctx, '따끔', r.head[0] + [-150, -186, -150][i], r.head[1] + [-120, 150, 215][i], { size: 66, font: F.hand, color: C.red, stroke: '#FFF', sw: 12, rot: -.1 + i * .1, sc: E.back(clamp((t - a - .16) / .18)) }); });
    }
  });
  if (t > 32) { ctx.save(); const g = ctx.createRadialGradient(620, 1150, 300, 620, 1150, 1150); g.addColorStop(0, 'rgba(150,20,20,0)'); g.addColorStop(1, 'rgba(150,20,20,.5)'); ctx.globalAlpha = prog(t, 32.0, 33.2); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); ctx.restore(); }
  narr(ctx, t, V.n5, 29.0, [[['그리고 '], ['발표 당일', '#EE7B0C']]], { y: 335, size: 88 });
  bubble(ctx, t, V.t2, 30.45, '안녕하세요!', 650, 905, [860, 985], { size: 70 });
  bubble(ctx, t, V.t3, 32.05, '제 이름 넣었죠?', 560, 900, [735, 985], { size: 84 });
}

// ── 5. 교수님 (34.4 ~ 40.2) ────────────────────────────────
function profDesk(ctx, t) {
  bg(ctx, C.paper);
  const p2 = t >= V.p2, up = prog(t, 36.35, 36.6, E.back);
  const r = stick(ctx, 'prof', { x: 540, y: 1690, s: 2.05, noLegs: true, headRot: p2 ? -.04 : Math.sin(t * 7) * (t < 35.6 ? .035 : 0), handL: [-62, 70], handR: p2 ? [lerp(60, 92, up), lerp(70, -58, up)] : [58, 72], elbR: p2 ? 1 : -1,
    face: { eye: t < 36.2 ? 'happy' : 'dot', mouth: talk(t, ['p1', 'p2'], 'smile'), rest: 'smile', glint: p2, look: [.4, 0], turn: p2 ? .25 : 0 } }, t, { hands: (c, a, b) => { if (p2) { rect(c, b[0] - 7, b[1] - 44, 15, 58, { r: 5, w: 5, fill: '#444A5E', seed: 3 }); oval(c, b[0], b[1] - 48, 5, 5, { w: 3, fill: C.red, color: C.red, n: 7 }); } } });
  rect(ctx, -30, 1440, W + 60, 600, { fill: '#EBDCC2', w: 10, r: 4, seed: 9 }); rect(ctx, 380, 1475, 320, 104, { fill: '#FFF', w: 8, r: 10, seed: 10 }); text(ctx, '교 수', 540, 1530, { size: 64 });
  bubble(ctx, t, V.p1, 36.2, '음, 좋네요.', 540, 560, [540, 790], { size: 88 });
  bubble(ctx, t, V.p2, 37.9, '그럼 이 부분은…', 540, 560, [540, 790], { size: 84 });
}
const TARGET = [0, 0];
function pointed(ctx, t) {
  bg(ctx, C.paper); const z = key(t, [[37.9, 1], [38.5, 1], [39.3, 1.16]]), zk = (z - 1) / .16;
  cam(ctx, { x: lerp(540, 610, zk), y: lerp(930, 868, zk), z, t }, () => {
    slide(ctx, t, true); line(ctx, -300, GY, W + 300, GY, { w: 9, seed: 4 });
    const lit = t > 38.72;
    trio(ctx, t, (n) => ({ eye: 'glare', look: [1, 0], turn: .9, mouth: n === 'leader' && lit ? 'side' : 'flat', bags: 1, brow: null }), LINE, GY, () => ({ lean: 0 }));
    const r = stick(ctx, 'troll', { x: LINE.troll, y: GY, s: 1.04, mask: 1, handL: [-40, 104], handR: [40, 104], face: { eye: lit ? 'tiny' : 'dot', look: lit ? [0, -1] : [-.6, -1], turn: lit ? 0 : -.3, mouth: 'stiff', sweat: 1, brow: 1, browY: lit ? 8 : 0 } }, t);
    [[-66, -20], [-62, 22], [-56, 46]].forEach((o, i) => needle(ctx, 9, 0, [r.head[0] - 300, r.head[1] + (i - 1) * 40], [r.head[0] + o[0], r.head[1] + o[1]], { len: 105, sd: i }));
    const d = key(t, [[37.9, [580, 600]], [38.05, [580, 600]], [38.25, [690, 660]], [38.72, [r.head[0], r.head[1] - 20]]]), j = lit ? 2.5 : 1; const x = d[0] + Math.sin(t * 31) * j, y = d[1] + Math.cos(t * 27) * j;
    ctx.save(); ctx.globalAlpha = .35; ctx.fillStyle = C.red; ctx.beginPath(); ctx.arc(x, y, 25, 0, 7); ctx.fill(); ctx.globalAlpha = 1; ctx.beginPath(); ctx.arc(x, y, 11, 0, 7); ctx.fill(); ctx.restore();
  });
  // 말하는 사람은 화면 밖 → 말풍선 옆에 작은 교수 얼굴
  const k = E.back(clamp((t - 37.92) / .2)); ctx.save(); ctx.translate(178, 318); ctx.scale(k, k); oval(ctx, 0, 0, 88, 88, { fill: '#FFF', w: 8, seed: 15 }); ctx.save(); ctx.beginPath(); ctx.arc(0, 0, 84, 0, 7); ctx.clip(); stick(ctx, 'prof', { x: 0, y: 252, s: .84, noLegs: true, face: { glint: 1, mouth: talk(t, ['p2'], 'smile'), rest: 'smile' } }, t); ctx.restore(); ctx.restore();
  bubble(ctx, t, 37.95, 39.6, ['본인이', '설명해 보세요'], 590, 318, [282, 330], { size: 76 });
}
function closeup(ctx, t) {
  const s = impulse(t, 39.42, .3, 26); bg(ctx, C.paper);
  cam(ctx, { t, shake: s, z: 1 + (t - 39.4) * .05 }, () => {
    for (let i = 0; i < 26; i++) { const a = i / 26 * 6.28 + rnd(i) * .1, r0 = 560 + rnd(i + 5) * 90; line(ctx, 540 + Math.cos(a) * r0, 1010 + Math.sin(a) * r0 * 1.2, 540 + Math.cos(a) * 1500, 1010 + Math.sin(a) * 1700, { w: 9, color: '#D9D2C2', seed: i }); }
    const r = stick(ctx, 'troll', { x: 540, y: 2160, s: 3.6, mask: 1, noLegs: true, handL: [-50, 112], handR: [lerp(50, -4, prog(t, 39.55, 39.75)), lerp(110, 46, prog(t, 39.55, 39.75))], elbR: -1, face: { eye: 'tiny', look: [0, -1], mouth: talk(t, ['t4'], 'wavy'), rest: 'wavy', sweat: 1, brow: 1, browY: 8 } }, t, { w: 9 });
    ctx.save(); ctx.globalAlpha = .35; ctx.fillStyle = C.red; ctx.beginPath(); ctx.arc(r.head[0], r.head[1] - 88, 40, 0, 7); ctx.fill(); ctx.globalAlpha = 1; ctx.beginPath(); ctx.arc(r.head[0], r.head[1] - 88, 18, 0, 7); ctx.fill(); ctx.restore();
  });
  bubble(ctx, t, V.t4, 40.25, '저요…?', 540, 440, [540, 640], { size: 100, seed: 3 });
}

// ── 6. 5초 침묵 (40.25 ~ 45.9) ─────────────────────────────
const EYES = (() => {                  // [등장 시각, x, y, 크기, 종류]
  const e = [[40.55, 175, 1010, 1.5, 'leader'], [40.75, 150, 1215, 1.35, 'g'], [40.95, 185, 1400, 1.3, 'c']];
  [[41.5, 900, 1000, 1.1], [41.6, 930, 1190, 1.2], [41.7, 895, 1380, 1.15], [41.8, 310, 850, .95], [41.9, 770, 850, .95]].forEach(a => e.push([...a, 'e']));
  e.push([42.5, 540, 640, 1.9, 'prof']);
  for (let i = 0; i < 9; i++) e.push([43.5 + i * .055, [130, 330, 750, 945, 120, 960, 240, 840, 540][i], [820, 700, 700, 820, 610, 620, 500, 505, 480][i], .78, 'e']);
  for (let i = 0; i < 14; i++) e.push([44.5 + i * .04, 90 + rnd(i + 7) * 900, i < 8 ? 1560 + rnd(i + 20) * 280 : 540 + rnd(i + 30) * 330, .55, 'e']);
  return e;
})();
const PRICK = (() => { const p = [[-9, -66, -20, Math.PI], [-9, -62, 22, Math.PI * .95], [-9, -56, 46, Math.PI * .88]]; const T = [41.66, 41.74, 41.86, 42.66, 42.78, 42.9, 43.66, 43.74, 43.82, 43.9, 43.98, 44.62, 44.66, 44.72, 44.78, 44.84, 44.9, 44.96, 45.02]; T.forEach((a, i) => { const an = [0, .35, -.3, 2.75, 3.5, .62, -.62, 3.85, 2.5, .15, 3.3, -.95, 4.05, .85, 2.25, -.15, 3.05, -.45, .5][i]; p.push([a, Math.cos(an) * 68, Math.sin(an) * 66, an]); }); return p; })();
const quills = (ctx, t, r, k = 1, len = 92) => PRICK.forEach(([a, ox, oy, an], i) => { if (t < a) return; const to = [r.head[0] + ox * k, r.head[1] + oy * k]; needle(ctx, t, a, [to[0] + Math.cos(an) * 520, to[1] + Math.sin(an) * 520], to, { len: len * k, w: 8 * k, sd: i }); });
function silence(ctx, t) {
  bg(ctx, '#0D0E16'); const q = t - 40.4, cx = 540, gy = 1480;
  ctx.save(); const g = ctx.createLinearGradient(0, 300, 0, gy); g.addColorStop(0, 'rgba(255,248,225,.02)'); g.addColorStop(1, 'rgba(255,248,225,.26)'); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(cx - 50, 200); ctx.lineTo(cx + 50, 200); ctx.lineTo(cx + 270, gy); ctx.lineTo(cx - 270, gy); ctx.fill(); ctx.fillStyle = '#FBF3DD'; ctx.beginPath(); ctx.ellipse(cx, gy, 270, 52, 0, 0, 7); ctx.fill(); ctx.restore();
  // 눈들
  EYES.forEach(([a, x, y, s, kind], i) => {
    if (t < a) return; const k = E.back(clamp((t - a) / .16)), dx = cx - x, dy = 1090 - y, d = Math.hypot(dx, dy) || 1, lx = dx / d, ly = dy / d; ctx.save(); ctx.translate(x, y); ctx.scale(s, s * k * ((t + i * .37) % 3.1 < .09 ? .1 : 1));
    if (kind === 'prof') { for (const e of [-1, 1]) { ctx.fillStyle = '#F4FAFF'; ctx.beginPath(); ctx.arc(e * 30, 0, 23, 0, 7); ctx.fill(); line(ctx, e * 30 - 9, 8, e * 30 + 8, -11, { w: 5, color: '#9BB7D4', seed: 3 }); } line(ctx, -7, -2, 7, -2, { w: 6, color: '#F4FAFF', seed: 4 }); }
    else for (const e of [-1, 1]) { const yl = -9 + e * -6 * -1 * -1, l = e < 0 ? -15 : -2, r = e < 0 ? -2 : -15; ctx.beginPath(); ctx.moveTo(e * 24 - 18, l); ctx.lineTo(e * 24 + 18, r); ctx.quadraticCurveTo(e * 24 + 18, 14, e * 24, 14); ctx.quadraticCurveTo(e * 24 - 18, 14, e * 24 - 18, l); ctx.closePath(); ctx.fillStyle = '#FFF'; ctx.fill(); ctx.save(); ctx.clip(); ctx.fillStyle = C.red; ctx.beginPath(); ctx.arc(e * 24 + lx * 9, 2 + ly * 6, 6.5, 0, 7); ctx.fill(); ctx.restore(); }
    ctx.restore();
  });
  const pale = prog(t, 41.6, 44.6, E.lin), shr = prog(t, 41, 45.2, E.lin), hit = PRICK.reduce((m, p) => Math.max(m, impulse(t, p[0] + .14, .2, 7)), 0), uh = t > 43.05 && t < 43.55;
  const r = stick(ctx, 'troll', { x: cx + (rnd(Math.floor(t * 30)) - .5) * (hit + shr * 4), y: gy, s: 1.42, mask: 1, crouch: shr * 26, handL: [lerp(-36, -20, shr), 92], handR: [lerp(36, 20, shr), 92], elbL: 1, elbR: -1, footL: [-14, 0], footR: [14, 0], headDy: shr * 10,
    face: { eye: 'tiny', look: [step(t, [[0, 0], [41, -1], [41.8, 1], [42.55, 0], [43.7, -1], [44.1, 1], [44.6, 0]]), step(t, [[0, 0], [42.55, -1], [43.1, .2], [44.6, 0]])], mouth: uh ? 'o' : t > 44.4 ? 'wavy' : 'stiff', sweat: 1, brow: 1, browY: 6, gloom: prog(t, 42.4, 44) } }, t, { head: mix(C.troll, C.pale, pale) });
  quills(ctx, t, r, 1.42, 82);
  bubble(ctx, t, 43.05, 43.6, '어…', 745, 900, [625, 1010], { size: 60 });
  // 초 세기
  const n = Math.min(5, Math.floor(q) + 1); if (q >= 0 && t < 45.4) text(ctx, `${n}초`, 540, 345, { size: 118, color: '#FFF', sc: 1 + impulse(q % 1, 0, .22, .28), alpha: .95 });
  if (t >= V.p3) text(ctx, '…F.', 540, 760, { size: 130, color: '#FFF', sc: E.back(clamp((t - V.p3) / .15)) });
}

// ── 7. 혼자 F (45.93 ~ 48.95) ──────────────────────────────
function stampF(ctx, x, y, s, rot = -.12, a = 1) { ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s, s); ctx.globalAlpha *= a; oval(ctx, 0, 0, 150, 150, { w: 16, color: C.red, seed: 5, n: 18 }); text(ctx, 'F', 4, 10, { size: 250, font: F.fat, color: C.red }); ctx.restore(); }
function slam(ctx, t) {
  bg(ctx, C.paper); const k = clamp((t - 45.87) / .08);
  cam(ctx, { t, shake: impulse(t, 45.95, .5, 60) }, () => {
    const sq = t < 45.95 ? 0 : key(t, [[45.95, 1.1], [46.35, .25, E.elastic], [47, .25]]);
    const r = stick(ctx, 'troll', { x: 540, y: 1720, s: 2.1, mask: 1, sq, crouch: t < 45.95 ? 20 : 44, handL: [-30, 90], handR: [30, 90], face: { eye: t < 45.95 ? 'tiny' : 'x', mouth: t < 45.95 ? 'stiff' : 'wavy', gloom: 1 } }, t, { head: C.pale });
    quills(ctx, 99, r, 2.1, 78);
    stampF(ctx, 540, r.head[1] - 40, lerp(5, 2.05, k), -.14, lerp(.5, 1, k));
  });
  if (t < 45.99) { ctx.fillStyle = 'rgba(255,255,255,.75)'; ctx.fillRect(0, 0, W, H); }
}
function results(ctx, t) {
  bg(ctx, C.paper); line(ctx, -40, GY, W + 40, GY, { w: 9, seed: 4 });
  const P = { curly: 165, glasses: 385, leader: 605, troll: 875 }, at = { curly: 47.0, glasses: 47.2, leader: 47.4, troll: 47.85 };
  text(ctx, '최종 성적', 540, 700, { size: 128 }); line(ctx, 280, 785, 800, 785, { w: 7, color: '#EE7B0C', seed: 6 });
  const card = (x, s, c, a, k) => { if (t < a) return; const z = E.back(clamp((t - a) / .18)); ctx.save(); ctx.translate(x, GY - 185); ctx.scale(z * k, z * k); ctx.rotate(c === C.red ? -.06 : .02); rect(ctx, -78, -70, 156, 140, { fill: '#FFF', w: 8, r: 8, seed: x }); text(ctx, s, 0, 6, { size: c === C.red ? 124 : 92, color: c, font: F.fat }); ctx.restore(); };
  trio(ctx, t, (n) => ({ eye: t > 48.0 ? 'glare' : n === 'glasses' ? 'dot' : 'half', look: [t > 48.0 ? 1 : 0, 0], turn: prog(t, 47.95, 48.15) * .9, mouth: t > 48.0 ? 'side' : 'flat', bags: 1, glint: n === 'glasses' && t < 48.0 }), P, GY, n => ({ s: 1.05, lean: 0, ...(t > at[n] ? { handL: [-64, 38], handR: [64, 38] } : {}) }));
  Object.entries(P).forEach(([n, x]) => n !== 'troll' && card(x, 'A+', '#1D8A4E', at[n], 1));
  const r = stick(ctx, 'troll', { x: P.troll, y: GY, s: 1.05, mask: 1, crouch: 12, headRot: .08, ...(t > at.troll ? { handL: [-58, 42], handR: [58, 42] } : {}), face: { eye: 'dot', look: [0, .6], mouth: 'wavy', gloom: 1, brow: 1 } }, t, { head: C.pale });
  quills(ctx, 99, r, 1.05, 74); card(P.troll, 'F', C.red, at.troll, 1.08);
}

// ── 8. 도감 카드 (48.95 ~ 끝) ──────────────────────────────
function dogam(ctx, t) {
  bg(ctx, C.troll); ctx.save(); ctx.globalAlpha = .16; ctx.fillStyle = '#FFF'; for (let y = 0; y < 26; y++) for (let x = 0; x < 15; x++) { ctx.beginPath(); ctx.arc(x * 78 + (y % 2) * 39 + (t * 14) % 78 - 39, y * 78 - (t * 14) % 78, 9, 0, 7); ctx.fill(); } ctx.restore();
  const k = E.back(clamp((t - 48.95) / .3)), out = t > 56.4;
  ctx.save(); ctx.translate(540, 850 + (1 - k) * 1300); ctx.rotate(lerp(.2, -.018, k)); ctx.translate(-540, -850);
  rect(ctx, 122, 262, 836, 1150, { fill: 'rgba(120,56,0,.35)', color: null, r: 40, amp: 0 }); rect(ctx, 105, 240, 870, 1150, { fill: '#FFFDF6', r: 40, w: 11, seed: 5 });
  ctx.save(); ctx.beginPath(); ctx.roundRect(108, 243, 864, 1144, 37); ctx.clip(); ctx.fillStyle = C.ink; ctx.fillRect(100, 236, 880, 118); ctx.restore(); text(ctx, '트롤 도감', 160, 302, { size: 64, color: '#FFF', align: 'left' }); text(ctx, 'No.01', 920, 302, { size: 60, color: C.troll, align: 'right' });
  // 초상: 물속
  const X = 165, Y = 390, PW = 750, PH = 440; ctx.save(); ctx.beginPath(); ctx.roundRect(X, Y, PW, PH, 22); ctx.clip(); ctx.fillStyle = '#CDEBFA'; ctx.fillRect(X, Y, PW, PH); const wv = wave(ctx, Y + 150, t, 8, X - 200, X + PW + 200); trace(ctx, [...wv, [X + PW + 300, Y + PH + 500], [X - 300, Y + PH + 500]], { amp: 0 }); ctx.closePath(); ctx.fillStyle = C.water; ctx.fill();
  const dive = prog(t, 56.35, 56.75, E.in); const r = stick(ctx, 'troll', { x: 540, y: Y + 560 + Math.sin(t * 2) * 6 + dive * 560 - impulse(t, 56.15, .3, 30), s: 1.35, noLegs: true, mask: t > 55.9 ? 1 - prog(t, 55.9, 56.05) : 1, handR: t > 50.7 && t < 55.9 ? [106 + Math.sin(t * 9) * 8, -56] : [50, 90], elbR: t > 50.7 && t < 55.9 ? 1 : -1, handL: [-50, 90], face: t > 55.9 ? { eye: 'happy', mouth: 'grin' } : { eye: blink(t, 'dot'), look: [Math.sin(t * 1.4) * .8, 0], mouth: 'stiff', sweat: .6, brow: .8 } }, t); quills(ctx, 99, r, 1.35, 64);
  ctx.save(); ctx.globalAlpha = .55; trace(ctx, [...wave(ctx, Y + 330, t + 1, 8, X - 200, X + PW + 200), [X + PW + 300, Y + PH + 500], [X - 300, Y + PH + 500]], { amp: 0 }); ctx.closePath(); ctx.fillStyle = '#3B93CC'; ctx.fill(); ctx.restore(); drops(ctx, t, 56.45, 540, Y + 330, 16, .75);
  ctx.restore(); rect(ctx, X, Y, PW, PH, { r: 22, w: 9, seed: 7 });
  if (t > 49.5 && !out) stampF(ctx, 838, 480, .52 * lerp(2.4, 1, prog(t, 49.5, 49.62, E.in)), .16);
  text(ctx, '조별과제 잠수범', 540, 910, { size: 98 });
  const row = (i, a, l, v, c = C.ink) => { if (t < a) return; const q = E.back(clamp((t - a) / .2)), y = 1022 + i * 86; ctx.save(); ctx.globalAlpha = clamp((t - a) / .1); ctx.translate((1 - q) * 40, 0); rect(ctx, 165, y - 30, 178, 60, { fill: '#FFE3C2', color: null, r: 16, amp: 0 }); text(ctx, l, 254, y + 2, { size: 42 }); text(ctx, v, 372, y + 2, { size: 52, align: 'left', color: c }); ctx.restore(); };
  row(0, 50.3, '서식지', '단톡방 깊은 곳'); row(1, 50.75, '울음소리', '“제 이름 넣었죠?”'); row(2, 52.0, '천적', '교수님의 질문', C.red); row(3, 53.3, '위험도', '★★★★★', '#EE7B0C');
  if (t > 52.95) { const n = Math.ceil(clamp((t - 52.95) / .3) * 9); ink(ctx, Array.from({ length: Math.max(2, n) }, (_, i) => { const a = -2.6 + i / 8 * 6.5; return [528 + Math.cos(a) * 172, 1195 + Math.sin(a) * 42]; }), { w: 7, color: C.red, seed: 9 }); }
  ctx.restore();
  // 마지막 질문
  if (t > V.n8 - .05) { const q = E.back(clamp((t - V.n8 + .05) / .25)); ['curly', 'leader', 'glasses'].forEach((n, i) => stick(ctx, n, { x: 200 + i * 340, y: lerp(2300, 2020, q) + Math.sin(t * 2 + i) * 4, s: 1.25, noLegs: true, face: { eye: 'glare', look: [0, -1], mouth: 'flat', bags: 1 } }, t));
    ctx.save(); ctx.translate(540, 1476); ctx.scale(q, q); rich(ctx, [['여러분 조에도 '], ['있었죠?', C.red]], 0, 0, { size: 88, stroke: '#FFF', sw: 26 }); ctx.restore(); }
}

export function draw(ctx, t) {
  if (t < 19.6) partOne(ctx, t); else if (t < 26.95) nights(ctx, t); else if (t < 34.4) stage(ctx, t);
  else if (t < 37.9) profDesk(ctx, t); else if (t < 39.42) pointed(ctx, t); else if (t < 40.3) closeup(ctx, t);
  else if (t < 45.87) silence(ctx, t); else if (t < 46.8) slam(ctx, t); else if (t < 48.95) results(ctx, t); else dogam(ctx, t);
}
