// 오지라퍼 (롱폼) — Stick-figure Explainer. Classic script after rig.js; everything is a function of film time T.
// Accent (#EB4A2A) means one thing all film long: the narrator, and whatever the narrator reaches.
let T_NOW = 0;
const DURS = window.VO_DURS, LINES = window.LINES;

// ---------------- timeline from the narration ----------------
const CH_TITLE = { C1: ['01', '밥값을 하자'], C2: ['02', '누군가는 해야 하잖아'], C3: ['03', '고객 앞으로'], C4: ['04', '진정한 은행원은 오지라퍼'], C5: ['05', '가족의 생애까지'] };
const VO = [], CARD = {};
{
  // extra silence after a line (1-based), where the picture needs time to be read
  const GAP = { 4: 3.2, 10: 1.5, 11: .5, 15: .5, 19: .5, 21: .4, 26: .4 };
  let t = 1.0;
  LINES.forEach((l, i) => {
    if (i && l.ch !== LINES[i - 1].ch) { t += .6; CARD[l.ch] = t; t += 4.2; }
    if (i === 3) t += .7;                    // a breath before the title
    if (i === 43) t += 1.0;                  // and before the last line
    VO.push(t); t += DURS[i] + .75 + (GAP[i + 1] || 0);
  });
  window.FILM_DUR = t + 4.5;
}
const DUR = window.FILM_DUR;
const v = (n, d = 0) => VO[n - 1] + d;      // narration line n (1-based)
const vEnd = n => VO[n - 1] + DURS[n - 1];
const SUBS = LINES.map((l, i) => ({ t0: VO[i] - .15, t1: Math.min(VO[i] + DURS[i] + .45, (VO[i + 1] ?? 1e9) - .1), text: l.text }));

// ---------------- small helpers ----------------
const K = (s, x, y, o, tin, tout) => hud(s, x, y, { font: ZH, size: 34, w: 500, ...o }, tin, tout);
const BIG = (s, x, y, tin, tout, size = 84) => hud(s, x, y, { font: ZH, size, w: 700, track: -1 }, tin, tout, 20);
const MUTE = (s, x, y, tin, tout, size = 30) => hud(s, x, y, { font: ZH, size, w: 500, col: C.mute }, tin, tout);
const SMALL = (s, x, y, tin, tout, col = C.mute) => hud(s, x, y, { font: ZH, size: 24, w: 500, col, track: 1 }, tin, tout, 10);
const NUM = (s, x, y, tin, tout, size = 120, col = C.ink) => hud(s, x, y, { font: EN, size, w: 600, col, track: -2 }, tin, tout, 26);
const ev = [];                               // sound events, collected while building
const E = (t, type, o = {}) => ev.push({ t: +t.toFixed(3), type, ...o });
const smooth = (T, keys) => {               // keys [[t, value]…] → eased value
  if (T <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) if (T < keys[i][0]) return lerp(keys[i - 1][1], keys[i][1], eio(seg(T, keys[i - 1][0], keys[i][0])));
  return keys[keys.length - 1][1];
};
const win = (T, a, b, r = .3) => ss(seg(T, a, a + r)) * (1 - ss(seg(T, b - r, b)));

// ---------------- people ----------------
// a person: x (number or keys for walking), gy (feet), S (height), appear, out?, accent?, acts: [{k, a, b, ...}] pose behaviours
function person(o) {
  const e = { gy: 760, S: 300, appear: -10, rot: 0, seed: 1, acts: [], ...o };
  e.xk = Array.isArray(o.x) ? o.x : [[-1e9, o.x]];
  e.X = T => smooth(T, e.xk);
  e.y = e.gy;
  e.col = T => e.mute ? mix(C.mute, C.ink, ss(seg(T, e.mute[0], e.mute[1]))) : C.ink;
  e.fill = T => e.accent != null && T >= e.accent ? C.sig : (e.accent != null && T > e.accent - .3 ? mix(C.paper, C.sig, seg(T, e.accent - .3, e.accent)) : C.paper);
  e.target = T => pose(e, T);
  return e;
}
const UPP = { la: -2.25, lb: -.5, ra: 2.25, rb: .5 };
function pose(e, T) {
  const p = idle(e.seed, T);
  // walking: from the x keys
  const vx = (e.X(T + .02) - e.X(T - .02)) / .04, w = clamp(Math.abs(vx) / 90);
  if (w > .01) { const ph = e.X(T) / 38; p.lfx += .07 * Math.sin(ph) * w; p.rfx -= .07 * Math.sin(ph) * w; p.lfy += .035 * Math.max(0, Math.sin(ph)) * w; p.rfy += .035 * Math.max(0, -Math.sin(ph)) * w;
    p.hy += .01 * Math.abs(Math.cos(ph)) * w; p.la -= .22 * Math.sin(ph) * w; p.ra -= .22 * Math.sin(ph) * w; p.lean += .05 * Math.sign(vx) * w; }
  for (const A of e.acts) {
    const k = win(T, A.a, A.b, A.r ?? .3); if (k <= 0) continue;
    if (A.k === 'up') { p.la = lerp(p.la, UPP.la, k); p.lb = lerp(p.lb, UPP.lb, k); p.ra = lerp(p.ra, UPP.ra, k); p.rb = lerp(p.rb, UPP.rb, k); }
    if (A.k === 'dip') { p.hy += .02 * k; p.la += .1 * k; p.ra -= .1 * k; p.head += .12 * k * (A.d ?? 1); }
    if (A.k === 'sad') { p.hy += .018 * k; p.la = lerp(p.la, -.18, k); p.ra = lerp(p.ra, .18, k); p.lb = lerp(p.lb, .05, k); p.rb = lerp(p.rb, -.05, k); p.head += .22 * k * (A.d ?? 1); p.lean += .03 * k * (A.d ?? 1); }
    if (A.k === 'look') { p.head += .26 * k * A.d; p.lean += .07 * k * A.d; }
    if (A.k === 'away') { p.lean -= .12 * k * A.d; p.hx -= .03 * k * A.d; p.head -= .1 * k * A.d; }
    if (A.k === 'pointR') { p.ra = lerp(p.ra, 2.0, k); p.rb = lerp(p.rb, .05, k); }
    if (A.k === 'reachR') { p.ra = lerp(p.ra, 1.4, k); p.rb = lerp(p.rb, -.15, k); }
    if (A.k === 'reachL') { p.la = lerp(p.la, -1.4, k); p.lb = lerp(p.lb, .15, k); }
    if (A.k === 'wave') { p.ra = lerp(p.ra, 2.4, k); p.rb = lerp(p.rb, .5 + .55 * Math.sin((T - A.a) * 10), k); }
    if (A.k === 'stoop') { p.lean += .09 * k * (A.d ?? 1); p.head += .08 * k; p.hy += .01 * k; }
    if (A.k === 'nod') { p.head += .18 * k * Math.sin((T - A.a) * 9); }
    if (A.k === 'hop') { const h = Math.sin(Math.PI * seg(T, A.a + .15, A.b - .1)); p.hy -= .04 * h; p.lfy += .04 * h; p.rfy += .04 * h; const c = bell(T, A.a - .1, A.a + .2); p.hy += .03 * c; }
  }
  return p;
}
// one group: people + handshakes, its own spring simulation over [t0, t1]
function group(P, Ls, t0, t1) {
  const sim = simulate(P.length, (i, t) => P[i].target(t), t0 - 1.5, t1 + .2);
  P.forEach((e, i) => { e.pose = T => sim.at(T)[i]; });
  return { P, Ls, t0, t1, draw(T, o) { for (const e of P) e.x = e.X(T); return drawGroup(P, Ls, T, o); } };
}
const link = (a, b, c, o = {}) => ({ a, b, c, sag: o.sag ?? (() => .17), ...o });
const liftSag = (t0) => T => lerp(.17, -.2, ss(seg(T, t0, t0 + .45)));
const run = (t0, d = .7, o = {}) => ({ t0, t1: t0 + d, ...o });
function groundLine(x0, x1, y, a = 1) { g.save(); g.globalAlpha = a; g.strokeStyle = C.tint; g.lineWidth = LW; g.lineCap = 'round'; g.beginPath(); g.moveTo(x0, y); g.lineTo(x1, y); g.stroke(); g.restore(); }
function node(x, y, on, a = 1, empty = false) {
  g.save(); g.globalAlpha = a; g.beginPath(); g.arc(x, y, 11, 0, TAU); g.fillStyle = mix(C.tint, C.sig, on); g.fill();
  if (empty) { g.lineWidth = 3; g.strokeStyle = C.mute; g.setLineDash([5, 5]); g.beginPath(); g.arc(x, y, 22, 0, TAU); g.stroke(); }
  g.restore();
}
function pill(s, x, y, a, o = {}) {   // a label in a rounded outline (knowledge, tags); x is the left edge
  if (a <= 0) return; g.save(); g.globalAlpha = a; g.font = `500 ${o.size || 26}px ${ZH}`; const w = g.measureText(s).width + 36, h = (o.size || 26) + 26;
  g.lineWidth = 3; g.strokeStyle = o.col || C.ink; g.fillStyle = C.paper; g.beginPath(); g.roundRect(x, y - h / 2, w, h, h / 2); g.fill(); g.stroke(); g.restore();
  text(s, x + 18, y + (o.size || 26) * .36, { font: ZH, size: o.size || 26, w: 500, col: o.col || C.ink, a });
  return w;
}
function bar(x, y, w, h, a, col = C.ink) { if (a <= 0) return; g.save(); g.globalAlpha = a; g.lineWidth = GUIDE; g.strokeStyle = col; g.fillStyle = C.tint; g.beginPath(); g.rect(x, y - h, w, h); g.fill(); g.stroke(); g.restore(); }
function dot(x, y, r, col, a = 1) { g.save(); g.globalAlpha = a; g.fillStyle = col; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); g.restore(); }
function headTop(e, T) { const j = wJ(e, T); return j ? [j.head[0], j.head[1] - GEO.headR * j.S] : [e.X(T), e.gy - e.S]; }
// a dot travelling along a joined handshake (idea, question)
function along(G, L, u) { const hit = G.find(([l]) => l === L); if (!hit) return null; return alongLink(hit[1], u)[0]; }

// =================================================================================
// Scenes. Each: [t0, t1, draw(T)] plus its own camera (default: the frame is the world).
const SC = [];
const scene = (t0, t1, draw, cam) => SC.push({ t0, t1, draw, cam });

// ---------- Prologue (V1–V4): customers let go; the one who comes to mind ----------
{
  const t0 = 0, t1 = CARD.C1 - .2, gy = 780;
  const xs = [760, 940, 1120, 1300, 1480, 1660];
  const bank = person({ x: xs[0], gy, seed: 1, appear: .1 });
  const c1 = person({ x: xs[1], gy, seed: 2, appear: .2 });
  const c2 = person({ x: xs[2], gy, seed: 3, appear: .3 });
  // c3 starts next to c2 and c4 next to it; both let go, walk off right, and come back when the narrator appears
  const c3 = person({ x: [[-1e9, xs[3]], [v(1, 1.0), xs[3]], [v(1, 3.0), 2200], [v(3, .6), 2200], [v(3, 2.8), xs[4]]], gy, seed: 4, appear: .4 });
  const c4 = person({ x: [[-1e9, xs[4]], [v(1, .5), xs[4]], [v(1, 2.5), 2400], [v(3, 1.0), 2400], [v(3, 3.4), xs[5]]], gy, seed: 5, appear: .5 });
  const me = person({ x: xs[3], gy, seed: 6, appear: v(3, 1.1), accent: v(3, 1.1) });
  const P = [bank, c1, c2, c3, c4, me];
  for (const c of [bank, c1, c2, c3, c4]) c.acts.push({ k: 'look', a: v(3, 1.4), b: v(4, 1.0), d: 1 });
  c3.acts.push({ k: 'look', a: v(3, 2.9), b: v(4, 1.0), d: -1 }); c4.acts.push({ k: 'look', a: v(3, 3.5), b: v(4, 1.0), d: -1 });
  const T4 = v(4, 1.2), LIFT = v(4, 3.0);
  const Ls = [
    link(0, 1, .9, { sag: liftSag(LIFT) }), link(1, 2, 1.1, { sag: liftSag(LIFT + .06) }),
    link(2, 3, 1.3, { rel: v(1, .8) }), link(3, 4, 1.5, { rel: v(1, .3) }),
    link(2, 5, T4, { sag: liftSag(LIFT + .12), over: [run(T4 + .5, .6, { rev: true })] }),
    link(5, 3, T4 + .25, { sag: liftSag(LIFT + .18), over: [run(T4 + .5, .6)] }),
    link(3, 4, T4 + .5, { sag: liftSag(LIFT + .24), over: [run(T4 + 1.1, .5)] }),
  ];
  // the run from the narrator continues to the bank end
  Ls[1].over = [run(T4 + 1.1, .5, { rev: true })]; Ls[0].over = [run(T4 + 1.6, .5, { rev: true })];
  const G = group(P, Ls, t0, t1);
  [.1, .2, .3, .4, .5].forEach(t => E(t, 'pop')); E(v(3, 1.1), 'pop_me');
  [.9, 1.1, 1.3, 1.5].forEach(t => E(t, 'clasp')); E(v(1, .3), 'letgo'); E(v(1, .8), 'letgo');
  [T4, T4 + .25, T4 + .5].forEach(t => E(t, 'clasp')); E(T4 + .5, 'run', { d: 2.1 }); E(LIFT, 'lift');
  E(v(4, 1.5), 'title');
  scene(t0, t1, T => {
    groundLine(640, 1800, gy, ss(seg(T, 0, .6)));
    G.draw(T);
    hud('몇 분', 124, 300, { font: ZH, size: 108, w: 700, track: -2 }, v(1, .3), v(3, .6), 26);
    MUTE('비대면으로 금융사를 옮기는 데 걸리는 시간', 128, 362, v(1, .7), v(3, .6));
    BIG('은행원의 경쟁력은?', 124, 480, v(2, .1), v(3, .6), 64);
    BIG('가장 먼저', 124, 300, v(3, 1.4), v(4, -.2), 76); BIG('떠오르는 사람', 124, 392, v(3, 1.7), v(4, -.2), 76);
    MUTE('금융 고민이 생겼을 때', 128, 456, v(3, 1.4), v(4, -.2));
    hud('오지라퍼', 120, 340, { font: ZH, size: 128, w: 700, track: -3 }, v(4, 1.5), t1 - .5, 24);
    MUTE('고객의 맥락을 구체화하고,', 128, 420, v(4, 1.9), t1 - .5); MUTE('고객도 몰랐던 부분까지 챙기는 사람', 128, 462, v(4, 2.1), t1 - .5);
  });
}

// chapter card: number + title, top-left, while the stage is still empty
function card(ch, tin, tout) { const [n, s] = CH_TITLE[ch]; NUM(n, 124, 210, tin, tout, 44, C.mute); hud(s, 122, 300, { font: ZH, size: 80, w: 700, track: -2 }, tin + .12, tout, 20); }

// ---------- 1장 밥값을 하자 (V5–V14) ----------
{
  const t0 = CARD.C1 - .2, tA = v(7, -.4);
  // 1a: the family motto
  const me = person({ x: 1300, gy: 800, seed: 7, appear: CARD.C1 + .4, accent: CARD.C1 + .4, acts: [{ k: 'nod', a: v(6, .5), b: v(6, 1.6) }] });
  const GA = group([me], [], t0, tA);
  E(CARD.C1, 'card'); E(CARD.C1 + .4, 'pop_me');
  scene(t0, tA, T => {
    groundLine(1100, 1500, 800, ss(seg(T, CARD.C1, CARD.C1 + .5)));
    GA.draw(T); card('C1', CARD.C1, v(5, -.3));
    hud('‘밥값을 하자’', 122, 360, { font: ZH, size: 96, w: 700, track: -2 }, v(5, .6), tA - .3, 20);
    MUTE('우리 집 가훈', 128, 250, v(5, .2), tA - .3);
    MUTE('주어진 기대에 걸맞게,', 128, 440, v(6, .3), tA - .3); MUTE('맡은 역할을 다하는 책임', 128, 482, v(6, .6), tA - .3);
  });
  // 1b: the numbers that don't match; alone until late; what if I had shared
  const tB = v(12, -.4), gy = 800;
  const me2 = person({ x: 880, gy, seed: 7, appear: tA, accent: tA, acts: [
    { k: 'look', a: v(8, .8), b: v(9, .2), d: 1 }, { k: 'look', a: v(9, .6), b: v(9, 3.2), d: 1 }, { k: 'sad', a: v(9, 4.0), b: v(10, 3.0), d: 1 },
    { k: 'reachL', a: v(11, .2), b: tB } ] });
  const lead = person({ x: 1640, gy, seed: 8, appear: v(9, .6), out: v(10, -.2), S: 300 });
  const boss = person({ x: 1810, gy, seed: 9, appear: v(9, .9), out: v(10, -.2), S: 320 });
  const mates = [0, 1, 2].map(k => person({ x: [[-1e9, 340 + 180 * k], [v(10, .4 + k * .7), 340 + 180 * k], [v(10, 2.6 + k * .7), -300]], gy, seed: 10 + k, appear: tA + .3 + k * .15, out: v(10, 3.4 + k * .6) }));
  const back = [0, 1].map(k => person({ x: 520 + 180 * k, gy, seed: 20 + k, appear: v(11, .2 + k * .2) }));
  mates.forEach(m => m.acts.push({ k: 'look', a: v(8, 1.0), b: v(9, .3), d: 1 }));
  const P = [me2, lead, boss, ...mates, ...back];
  const c1 = v(11, .9), c2 = v(11, 1.15);
  const Ls = [link(6, 7, c1 - .2, { over: [run(c2 + .3, .5)] }), link(7, 0, c2, { over: [run(c2 + .3, .5, { rev: true })] })];
  Ls[0].over = [run(c2 + .8, .5, { rev: true })];
  const GB = group(P, Ls, tA, tB);
  E(tA, 'pop_me'); mates.forEach((m, k) => { E(m.appear, 'pop'); E(v(10, .4 + k * .7), 'walk', { d: 2.2 }); });
  E(v(7, .6), 'bars'); E(v(8, 1.0), 'wrong'); E(v(9, .6), 'pop'); E(v(9, .9), 'pop'); E(v(10, 1.8), 'tick'); E(v(10, 2.2), 'fixed');
  back.forEach(b => E(b.appear, 'pop')); E(c1 - .2, 'clasp'); E(c2, 'clasp'); E(c2 + .3, 'run', { d: 1.0 }); E(c2 + 1.2, 'fixed');
  scene(tA, tB, T => {
    groundLine(200, 1880, gy, 1);
    // the two bars: my number, the other team's check
    const bx = 1120, a = ss(seg(T, v(7, .5), v(7, 1.1))), h0 = 260 * a;
    const fixLate = ss(seg(T, v(10, 1.6), v(10, 2.4))), fixFast = ss(seg(T, c2 + 1.0, c2 + 1.6)), ghost = T >= v(11) ? 1 : 0;
    const diff = ss(seg(T, v(8, .6), v(8, 1.4))) * (ghost ? 1 - fixFast : 1 - fixLate);
    bar(bx, gy - 20, 90, h0 - 70 * diff, a); bar(bx + 250, gy - 20, 90, h0, a);
    SMALL('내가 추출한 수치', bx - 40, gy + 50, v(7, .7), tB - .3); SMALL('타 부서 검증 자료', bx + 200, gy + 50, v(7, .9), tB - .3);
    if (diff > .05) hud('≠', bx + 148, gy - 300, { font: EN, size: 72, w: 600, col: C.sig, a: diff }, v(8, .8), 1e9);
    if (diff <= .05 && a > .5 && (fixLate > .9 || fixFast > .9)) text('=', bx + 148, gy - 300, { font: EN, size: 72, w: 600, col: C.ink, a: Math.max(fixLate, fixFast) });
    GB.draw(T);
    SMALL('팀장님', 1612, gy + 50, v(9, .8), v(10, -.2), C.ink); SMALL('부장님', 1782, gy + 50, v(9, 1.1), v(10, -.2), C.ink);
    K('저축은행 · 대외기관 제출 자료', 124, 170, { size: 30, col: C.mute }, v(7, .2), tB - .3);
    BIG('수치가 맞지 않는다', 124, 260, v(8, .9), v(9, -.3), 64);
    BIG('분석 결과 = 상품', 124, 260, v(9, .2), v(10, -.3), 64); MUTE('내부 고객에게 신뢰를 받고 파는', 128, 316, v(9, .5), v(10, -.3));
    BIG('혼자, 늦은 시간까지', 124, 260, v(10, .1), v(11, -.3), 64); MUTE('기한은 맞췄지만, 비효율적이었다', 128, 316, v(10, 1.8), v(11, -.3));
    BIG('진작 알렸다면?', 124, 260, v(11, .1), tB - .3, 64); MUTE('더 빠르고, 더 정확하게', 128, 316, v(11, 1.0), tB - .3);
    // the time bar for "late": a ground line in grey that keeps growing while the others leave
    const lt = seg(T, v(10, .3), v(10, 1.6)) * (T < v(11) ? 1 : 0);
    if (lt > 0) { g.save(); g.strokeStyle = C.mute; g.lineWidth = 3; g.setLineDash([8, 10]); g.beginPath(); g.moveTo(780, gy + 90); g.lineTo(780 + 700 * lt, gy + 90); g.stroke(); g.restore(); }
  });
  // 1c: lesson one — the ripple of an unshared mistake, then hands that hold it
  const tC = v(13, -.4), gy3 = 780, xs = [260, 470, 680, 890, 1100, 1310, 1520, 1730], src = 2;
  const RIP = v(12, 1.0), STEP = .22;
  const row = xs.map((x, i) => person({ x, gy: gy3, seed: 30 + i, appear: tB + .1 + i * .05, accent: i === src ? tB : null, S: 260,
    acts: i === src ? [{ k: 'dip', a: RIP - .4, b: RIP + .3 }] : [{ k: 'dip', a: RIP + STEP * Math.abs(i - src) - .1, b: RIP + STEP * Math.abs(i - src) + .35 }, { k: 'look', a: RIP + 1.8, b: v(12, 6.0), d: Math.sign(src - i) }] }));
  const SH = v(12, 6.3);
  const Ls3 = [link(1, 2, SH, { over: [run(SH + .3, .5, { rev: true })] }), link(2, 3, SH + .15, { over: [run(SH + .3, .5)] })];
  const GC = group(row, Ls3, tB, tC);
  row.forEach(e => E(e.appear, 'pop')); E(RIP, 'ripple', { d: 1.6 }); E(SH, 'clasp'); E(SH + .15, 'clasp'); E(SH + .3, 'run', { d: .6 });
  scene(tB, tC, T => {
    groundLine(160, 1830, gy3, 1);
    // ripple along the ground, from the source to both ends
    const r = T - RIP;
    if (r > 0 && r < 3) { const head = r * 210 / STEP * .5; g.save(); g.strokeStyle = C.sig; g.lineWidth = LW; g.lineCap = 'round'; g.globalAlpha = 1 - seg(r, 2.2, 3);
      for (const s of [-1, 1]) { const h = clamp(xs[src] + s * head, 160, 1830), tl = clamp(xs[src] + s * Math.max(0, head - 200), 160, 1830); g.beginPath(); g.moveTo(tl, gy3); g.lineTo(h, gy3); g.stroke(); } g.restore(); }
    xs.forEach((x, i) => node(x, gy3, ss(seg(T, RIP + STEP * Math.abs(i - src) * .5 - .05, RIP + STEP * Math.abs(i - src) * .5 + .1)) * (1 - seg(T, RIP + 2.2, RIP + 3))));
    GC.draw(T);
    SMALL('나의 실수', xs[src] - 50, gy3 + 56, RIP - .3, RIP + 2.5, C.sig);
    NUM('교훈 1', 124, 190, tB + .3, tC - .3, 40, C.mute);
    BIG('실수가 조직의 리스크로', 124, 290, tB + .5, tC - .3, 64);
    BIG('번지기 전에, 제때 공유', 124, 372, v(12, 4.0), tC - .3, 64);
    MUTE('책임은 내 몫을 다하는 데서 끝나지 않는다', 128, 436, v(12, 1.2), tC - .3);
  });
  // 1d: lesson two — trust is transparency
  const tD = CARD.C2 - .2;
  const meD = person({ x: 940, gy: 800, seed: 7, appear: tC, accent: tC });
  const cus = person({ x: 1140, gy: 800, seed: 40, appear: tC + .3 });
  const HS = v(14, 2.6);
  const GD = group([meD, cus], [link(0, 1, HS, { over: [run(HS + .3, .6)], sag: liftSag(vEnd(14) + .2) })], tC, tD);
  E(tC, 'pop_me'); E(tC + .3, 'pop'); E(v(14, .4), 'card_pop'); E(HS, 'clasp'); E(HS + .3, 'run', { d: .6 }); E(vEnd(14) + .2, 'lift');
  scene(tC, tD, T => {
    groundLine(780, 1300, 800, 1);
    GD.draw(T);
    NUM('교훈 2', 124, 190, tC + .2, tD - .4, 40, C.mute);
    BIG('신뢰 =', 124, 290, tC + .3, tD - .4, 64);
    const st = ss(seg(T, v(13, 2.0), v(13, 2.6)));
    hud('완벽함', 124, 380, { font: ZH, size: 64, w: 700, col: C.mute }, v(13, 1.0), tD - .4, 20);
    if (st > 0) { g.save(); g.strokeStyle = C.mute; g.lineWidth = 5; g.globalAlpha = 1 - seg(T, tD - .4, tD - .1); g.beginPath(); g.moveTo(118, 358); g.lineTo(118 + 200 * st, 358); g.stroke(); g.restore(); }
    BIG('투명함', 124, 470, v(13, 2.7), tD - .4, 64);
    // the card between them: what goes against the product, shown openly
    const ca = ss(seg(T, v(14, .4), v(14, .9))) * (1 - seg(T, tD - .5, tD - .2));
    if (ca > 0) { g.save(); g.globalAlpha = ca; g.setLineDash([10, 8]); g.lineWidth = GUIDE; g.strokeStyle = C.ink; g.beginPath(); g.roundRect(860, 300, 360, 110, 14); g.stroke(); g.restore();
      text('불리한 정보까지', 890, 368, { font: ZH, size: 36, w: 700, a: ca }); }
    MUTE('중대한 요소를 숨기면 부당권유행위', 128, 556, v(14, 1.4), tD - .4, 26);
    MUTE('= 금융인의 밥값', 128, 600, v(14, 3.4), tD - .4, 30);
  });
}

// ---------- 2장 누군가는 해야 하잖아 (V15–V22) ----------
{
  const t0 = CARD.C2 - .2, t1 = CARD.C3 - .2, gy = 800;
  const xs = [620, 800, 980, 1160], meX0 = 1560;
  const m = xs.map((x, i) => person({ x, gy, seed: 50 + i, appear: CARD.C2 + .5 + i * .12 }));
  const cam = m[3]; cam.out = v(16, 1.6);
  const LEAN = v(17, .3), GO = v(19, .2), ARR = GO + 2.0;
  const me = person({ x: [[-1e9, meX0], [GO, meX0], [ARR, xs[3]]], gy, seed: 7, appear: CARD.C2 + 1.0, accent: CARD.C2 + 1.0,
    acts: [{ k: 'sad', a: v(17, .4), b: v(18, .5), d: -1 }, { k: 'look', a: v(18, .5), b: GO, d: 1 }, { k: 'up', a: vEnd(21) - 1.0, b: t1 - .2 }] });
  m.forEach((p, i) => { if (i < 3) { p.acts.push({ k: 'away', a: LEAN, b: v(18, .6), d: i === 2 ? 1 : .5 }, { k: 'look', a: v(18, .6), b: GO + 1.0, d: 1 }); } });
  cam.acts.push({ k: 'dip', a: v(16, .4), b: v(16, 1.2) });
  const P = [...m, me];
  const LIFT = vEnd(21) - .6;
  const Ls = [link(0, 1, CARD.C2 + 1.0, { sag: liftSag(LIFT + .12) }), link(1, 2, CARD.C2 + 1.1, { sag: liftSag(LIFT + .06) }), link(2, 3, CARD.C2 + 1.2, { rel: v(16, .5) }),
    link(2, 4, ARR + .2, { sag: liftSag(LIFT), over: [run(ARR + .5, .5, { rev: true }), run(v(19, 3.0), .4)] })];
  const G = group(P, Ls, t0, t1);
  m.forEach(p => E(p.appear, 'pop')); E(CARD.C2 + 1.0, 'pop_me'); [1.0, 1.1, 1.2].forEach(d => E(CARD.C2 + d, 'clasp')); E(CARD.C2, 'card');
  E(v(16, .5), 'letgo'); E(v(16, 1.6), 'leave'); E(GO, 'walk', { d: 2.0 }); E(ARR + .2, 'clasp'); E(ARR + .5, 'run', { d: .5 }); E(LIFT, 'lift');
  // ideas run in from each teammate to me (V20), questions run out from me and back (V21)
  const IDEA = [0, 1, 2].map(k => v(20, .5 + k * .8)), ASK = [0, 1, 2, 3, 4, 5].map(k => v(21, .3 + k * .55));
  IDEA.forEach(t => E(t, 'idea')); ASK.forEach(t => E(t, 'ask'));
  scene(t0, t1, T => {
    groundLine(500, 1700, gy, ss(seg(T, CARD.C2 + .3, CARD.C2 + .8)));
    node(xs[3], gy, 0, win(T, v(16, 1.8), ARR + .2, .3), true);
    const { G: GG } = G.draw(T);
    // ideas: a dot that travels from a teammate along the joined arms to me
    IDEA.forEach((t, k) => { const u = seg(T, t, t + 1.4); if (u <= 0 || u >= 1) return;
      const path = [Ls[0], Ls[1], Ls[3]].slice(k), f = u * path.length, i = Math.min(path.length - 1, Math.floor(f)), p = along(GG, path[i], f - i);
      if (p) dot(p[0], p[1] - 26, 10, C.sig); });
    ASK.forEach((t, k) => { const u = seg(T, t, t + .5); if (u <= 0 || u >= 1) return; const L = [Ls[3], Ls[1], Ls[0]][k % 3], p = along(GG, L, k % 2 ? u : 1 - u); if (p) dot(p[0], p[1] - 26, 8, C.ink); });
    card('C2', CARD.C2, v(15, -.3));
    BIG('팀 브이로그 프로젝트', 124, 260, v(15, .2), v(16, -.3), 64); MUTE('조직문화 · 대외홍보 · 회사 공식 유튜브', 128, 318, v(15, .3), v(16, -.3));
    BIG('촬영 담당의 공백', 124, 260, v(16, .3), v(17, -.3), 64); MUTE('개인 사정으로 빠지게 된 팀원', 128, 318, v(16, .7), v(17, -.3));
    K('입사 초기', 124, 250, { size: 44, w: 700 }, v(17, .3), v(18, -.3)); K('카메라 앞에 서 본 적 없음', 124, 318, { size: 44, w: 700 }, v(17, 1.8), v(18, -.3)); K('공식 채널이라는 부담', 124, 386, { size: 44, w: 700 }, v(17, 4.5), v(18, -.3));
    BIG('“누군가는 해야 하잖아”', 124, 270, v(18, .3), GO + 1.6, 64);
    BIG('먼저, 제가 맡겠습니다', 124, 270, GO + .1, v(20, -.3), 64);
    BIG('아이디어와 구성이 모였다', 124, 270, v(20, .2), v(21, -.3), 64);
    BIG('업무를 묻고, 대본을 쓰고', 124, 270, v(21, .2), v(22, -.3), 64); MUTE('영상을 무사히 완성', 128, 328, v(21, 2.0), v(22, -.3));
    BIG('먼저 내려놓으면', 124, 250, v(22, .2), t1 - .3, 64); BIG('협력이 따라온다', 124, 336, v(22, .9), t1 - .3, 64); MUTE('조직을 위한 선택이 나의 성장으로', 128, 400, v(22, 2.0), t1 - .3);
  });
}

// ---------- 3장 고객 앞으로 (V23–V30) ----------
{
  const t0 = CARD.C3 - .2, tCrowd = v(30, -.5), gy = 820;
  const WALK0 = v(24, .2), WALK1 = v(24, 3.4);
  const cx = [1700, 1880, 2060];
  const me = person({ x: [[-1e9, 920], [WALK0, 920], [WALK1, 1520]], gy, seed: 7, appear: CARD.C3 + .5, accent: CARD.C3 + .5,
    acts: [{ k: 'look', a: v(28, .3), b: v(28, 3.4), d: -1 }, { k: 'pointR', a: v(29, .8), b: v(29, 4.0) }, { k: 'pointR', a: v(29, 4.6), b: v(29, 8.0) }] });
  const cs = cx.map((x, i) => person({ x, gy, seed: 60 + i, appear: CARD.C3 + 1.0 + i * .15, mute: [WALK0 + .5 + i * .3, WALK0 + 1.4 + i * .3] }));
  const col = person({ x: 1340, gy, seed: 70, appear: v(28, 1.0), out: v(28, 5.4) });
  const P = [me, ...cs, col];
  const C1 = v(27, .8), R1 = v(28, .2), CC = v(28, 1.8), RC = v(28, 3.6), C2 = v(28, 4.0);
  const Ls = [link(0, 1, C1, { rel: R1, over: [run(C1 + .2, .5)] }), link(4, 0, CC, { rel: RC, over: [run(CC + .3, .5, { rev: true })] }), link(0, 1, C2, { over: [run(C2 + .2, .5)] }),
    link(1, 2, v(29, 1.6), { over: [run(v(29, 2.0), .5)] }), link(2, 3, v(29, 5.0), { over: [run(v(29, 5.4), .5)] })];
  const G = group(P, Ls, t0, tCrowd);
  E(CARD.C3, 'card'); E(CARD.C3 + .5, 'pop_me'); cs.forEach(c => E(c.appear, 'pop')); E(WALK0, 'walk', { d: 3.2 });
  [C1, CC, C2, v(29, 1.6), v(29, 5.0)].forEach(t => E(t, 'clasp')); E(R1, 'letgo'); E(RC, 'letgo'); E(col.appear, 'pop');
  for (let k = 0; k < 5; k++) E(v(27, 1.0 + k * .8), 'tally', { k });
  const camX = T => smooth(T, [[WALK0, 960], [WALK1 + .6, 1460]]);
  scene(t0, tCrowd, T => {
    groundLine(300, 2300, gy, ss(seg(T, CARD.C3 + .2, CARD.C3 + .8)));
    // data bars: results only
    const ba = ss(seg(T, CARD.C3 + .6, CARD.C3 + 1.2));
    [150, 230, 190, 300, 260].forEach((h, k) => bar(420 + k * 70, gy - 10, 44, h * ba, ba, C.mute));
    G.draw(T);
    cs.forEach((c, i) => { const a = win(T, CARD.C3 + 1.2 + i * .15, WALK0 + 1.4 + i * .3); if (a > 0) text('?', c.X(T) - 12, gy - 360, { font: EN, size: 52, w: 600, col: C.mute, a }); });
    SMALL('결과', 420, gy + 50, CARD.C3 + 1.0, WALK1);
    SMALL('동료에게 확인', 1290, gy + 50, v(28, 1.6), v(28, 5.0), C.ink);
    // tags over the two customers in V29
    if (T > v(29)) { const a1 = win(T, v(29, .6), tCrowd - .2), a2 = win(T, v(29, 3.4), tCrowd - .2);
      pill('동전 교환 요일이 아닐 때 → 타행 일정', 1500, 300, a1, { size: 28 }); pill('영업 마감 후 → 모바일 번호표 · 6시 점포', 1500, 390, a2, { size: 28 });
    }
  }, T => ({ x: camX(T), y: 540, z: 1 }));
  // screen-space text for this chapter (independent of the pan)
  SC[SC.length - 1].hud = T => {
    card('C3', CARD.C3, v(23, -.3));
    BIG('데이터는 결과만 보여 준다', 124, 230, v(23, .2), v(24, -.3), 60); MUTE('그 배경과 고민은 보이지 않는다', 128, 288, v(23, 1.8), v(24, -.3));
    MUTE('여수신을 넘어 투자 · 절세 · 은퇴까지', 128, 220, v(24, .3), v(25, -.3)); BIG('국민은행 스마트매니저', 124, 300, v(24, 2.4), v(25, -.3), 60);
    MUTE('후선 업무: 틀려도 다시 확인할 수 있다', 128, 220, v(25, .3), v(26, -.3)); BIG('고객 앞: 잘못된 안내 = 불편', 124, 296, v(25, 3.4), v(26, -.3), 56);
    BIG('먼저 다가가되,', 124, 230, v(26, .2), v(27, -.3), 60); BIG('정확성은 타협하지 않는다', 124, 312, v(26, .8), v(27, -.3), 60);
    MUTE('웃으며 먼저 용무를 여쭙기', 128, 220, v(27, .2), v(28, -.3)); MUTE('도울 수 있는 일', 128, 290, v(27, 1.0), v(28, -.3));
    { const a = ss(seg(T, v(27, 1.0), v(27, 1.4))) * (1 - seg(T, v(28, -.3), v(28, 0))); for (let k = 0; k < 5; k++) { const on = ss(seg(T, v(27, 1.0 + k * .8), v(27, 1.2 + k * .8))); g.save(); g.globalAlpha = a; g.beginPath(); g.arc(142 + k * 44, 336, 13, 0, TAU); g.fillStyle = mix(C.tint, C.ink, on); g.fill(); g.restore(); } }
    BIG('모르면, 아는 척하지 않는다', 124, 230, v(28, .2), v(29, -.3), 56); MUTE('양해를 구하고 → 정확한 방법을 확인', 128, 290, v(28, 1.6), v(29, -.3));
    BIG('끝까지, 다른 길을', 124, 230, v(29, .2), tCrowd - .3, 56);
  };
  // the crowd: 150 a day, 15 sorted before the counter
  const t1 = CARD.C4 - .2, cols = 15, rows = 10;
  const crowd = [], rng = mulberry(5), pick = new Set();
  while (pick.size < 15) pick.add(Math.floor(rng() * 150));
  const order = [...pick];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { const i = r * cols + c; crowd.push({ x: 780 + c * 74 + (r % 2) * 22, y: 300 + r * 64, i, ph: rng() * 6, acc: order.indexOf(i) }); }
  E(tCrowd + .2, 'crowd'); order.forEach((_, k) => E(v(30, 2.6 + k * .2), 'mark', { k }));
  scene(tCrowd, t1, T => {
    const dim = ss(seg(T, v(30, 2.4), v(30, 3.2)));
    for (const q of crowd) {
      const a = ss(seg(T, tCrowd + .1 + q.i * .006, tCrowd + .4 + q.i * .006)); if (a <= 0) continue;
      const on = q.acc >= 0 ? ss(seg(T, v(30, 2.6 + q.acc * .2), v(30, 2.8 + q.acc * .2))) : 0;
      g.save(); g.translate(q.x, q.y); figure({ x: 0, gy: 0, S: 60 * a, col: q.acc >= 0 ? C.ink : mix(C.ink, C.mute, dim), fill: on > .5 ? C.sig : C.paper, lws: .4, lwk: 1 }, idle(q.ph, T)); g.restore();
    }
    NUM('150', 120, 380, tCrowd + .3, t1 - .3, 150); MUTE('하루 평균 내점 고객', 128, 440, tCrowd + .6, t1 - .3);
    hud('10% 이상', 120, 600, { font: ZH, size: 72, w: 700, col: C.sig }, v(30, 3.2), t1 - .3, 20); MUTE('창구에 가기 전에 해결', 128, 660, v(30, 3.6), t1 - .3);
  });
}

// ---------- 4장 진정한 은행원은 오지라퍼 (V31–V38) ----------
{
  const t0 = CARD.C4 - .2, tR = v(38, -.4), gy = 820;
  // customers: two lost, one routine; the narrator steps in
  const X = { A: 900, me: 1080, B: 1260, C: 1440, D: 1620, Ee: 1800 };
  const cA = person({ x: X.A, gy, seed: 80, appear: CARD.C4 + .4, acts: [{ k: 'sad', a: v(31, .4), b: v(33, .6), d: 1 }, { k: 'up', a: v(33, 2.4), b: v(33, 3.6) }] });
  const cB = person({ x: X.B, gy, seed: 81, appear: CARD.C4 + .55, acts: [{ k: 'sad', a: v(31, .6), b: v(33, 4.6), d: -1 }, { k: 'up', a: v(33, 6.6), b: v(33, 7.8) }] });
  const cC = person({ x: X.C, gy, seed: 82, appear: v(34, -.2), acts: [{ k: 'up', a: v(34, 2.6), b: v(34, 4.4) }] });
  const cD = person({ x: X.D, gy, seed: 83, appear: v(36, .3) }), cE = person({ x: X.Ee, gy, seed: 84, appear: v(36, .6) });
  const teller = person({ x: 560, gy, seed: 85, appear: v(36, .4), acts: [{ k: 'sad', a: v(36, .5), b: v(36, 2.4), d: 1 }, { k: 'up', a: v(36, 3.6), b: v(36, 5.0) }] });
  const me = person({ x: [[-1e9, 700], [v(32, .2), 700], [v(32, 2.4), X.me]], gy, seed: 7, appear: v(32, .1), accent: v(32, .1), acts: [{ k: 'wave', a: v(34, .6), b: v(34, 2.2) }] });
  const P = [cA, me, cB, cC, cD, cE, teller];
  const cAm = v(33, 1.2), mB = v(33, 5.2), BC = v(34, 1.6), CD = v(36, 1.1), DE = v(36, 1.4);
  const Ls = [link(0, 1, cAm, { over: [run(cAm + .3, .5, { rev: true })] }), link(1, 2, mB, { over: [run(mB + .3, .5)] }), link(2, 3, BC, { over: [run(BC + .3, .5)] }),
    link(3, 4, CD, { over: [run(CD + .3, .4)] }), link(4, 5, DE, { over: [run(DE + .5, .4)] })];
  const G = group(P, Ls, t0, tR);
  E(CARD.C4, 'card'); [cA, cB].forEach(c => E(c.appear, 'pop')); E(v(32, .1), 'pop_me'); E(v(32, .2), 'walk', { d: 2.2 });
  [cAm, mB, BC, CD, DE].forEach(t => E(t, 'clasp')); [cAm, mB, BC, CD].forEach(t => E(t + .3, 'run', { d: .5 }));
  E(v(33, 2.4), 'lift'); E(v(33, 6.6), 'lift'); E(v(34, 2.6), 'lift'); E(cC.appear, 'pop'); E(cD.appear, 'pop'); E(cE.appear, 'pop'); E(teller.appear, 'pop');
  [v(35, .6), v(35, 2.4), v(37, .8)].forEach(t => E(t, 'know'));
  scene(t0, tR, T => {
    groundLine(440, 1900, gy, ss(seg(T, CARD.C4 + .2, CARD.C4 + .7)));
    G.draw(T);
    const tq = win(T, CARD.C4 + .6, v(33, .8));
    if (tq > 0) for (const c of [cA, cB]) text('?', c.X(T) - 12, gy - 360, { font: EN, size: 52, w: 600, col: C.mute, a: tq });
    // tags over the customers
    pill('페이웰 → 자동납부 계좌 변경 이벤트', 700, 330, win(T, v(33, .5), v(34, .2)), { size: 24 });
    pill('공적연금 → 현금성 혜택', 1120, 250, win(T, v(33, 4.4), v(34, .2)), { size: 24 });
    pill('지난 방문을 기억한 안부', 1300, 330, win(T, v(34, .9), v(35, .2)), { size: 24 });
    SMALL('창구', 534, gy + 50, v(36, .6), tR - .3);
    // what was learned: pills along the top
    const kn = [['정부 지원금', v(35, .6), 760], ['모두의 카드', v(35, 2.4), 1010], ['스타런 · 연금왕 찐천재', v(37, .8), 1260]];
    for (const [s, t, x] of kn) pill(s, x, 170, ss(seg(T, t, t + .4)) * (1 - seg(T, tR - .4, tR - .1)), { size: 26, col: C.ink });
  });
  SC[SC.length - 1].hud = T => {
    card('C4', CARD.C4, v(31, -.3));
    BIG('익숙한 방식만 쓰거나,', 124, 250, v(31, .2), v(32, -.3), 52); BIG('무엇을 해야 할지 모르는 고객', 124, 322, v(31, 2.0), v(32, -.3), 52);
    BIG('요청한 업무 너머,', 124, 250, v(32, .2), v(33, -.3), 60); BIG('한 번 더', 124, 336, v(32, 1.6), v(33, -.3), 60);
    MUTE('아는 것이 늘수록', 128, 286, v(36, .2), tR - .3); BIG('해결하는 문제 ↑', 124, 360, v(36, .8), tR - .3, 52); BIG('창구의 부담 ↓', 124, 432, v(36, 3.4), tR - .3, 52);
    MUTE('앞으로 만날 고객을 위해', 128, 520, v(37, 2.0), tR - .3);
  };
  // the ring: interest → study → expertise → solved, hand in hand, the accent going round
  const t1 = CARD.C5 - .2, N = 10, R = 190, cx = 1260, cy = 520, S = 125;
  const ring = [];
  for (let i = 0; i < N; i++) { const th = -Math.PI / 2 + i / N * TAU; ring.push(person({ x: cx + Math.cos(th) * R, gy: cy + Math.sin(th) * R, rot: th + Math.PI / 2, S, seed: 90 + i, appear: tR + .1 + i * .06, accent: i === 0 ? tR : null })); }
  ring.forEach(e => { e.rot = Math.atan2(e.gy - cy, e.X(0) - cx) + Math.PI / 2; });
  const RL = [];
  for (let i = 0; i < N; i++) { const c = tR + .8 + i * .07, j = (i + 1) % N, o = []; for (let k = 0; k < 5; k++) { const t = tR + 1.8 + k * 1.1 + i * .11; o.push(run(t, .11, { f0: t + .9, f1: t + 1.2 })); } RL.push(link(i, j, c, { over: o })); }
  const GR = group(ring, RL, tR, t1);
  ring.forEach(e => E(e.appear, 'pop')); RL.forEach(L => E(L.c, 'clasp_soft')); for (let k = 0; k < 5; k++) E(tR + 1.8 + k * 1.1, 'loop', { d: 1.1 });
  const LAB = [['관심', 0], ['공부', 1], ['전문성', 2], ['해결', 3]];
  scene(tR, t1, T => {
    GR.draw(T);
    LAB.forEach(([s, k]) => { const th = -Math.PI / 2 + k * TAU / 4 + Math.PI / 4, r = R + S + 90; const a = ss(seg(T, tR + 1.0 + k * .3, tR + 1.4 + k * .3)) * (1 - seg(T, t1 - .4, t1 - .1));
      text(s, cx + Math.cos(th) * r, cy + Math.sin(th) * r + 14, { font: ZH, size: 40, w: 700, a, align: 'center' }); });
    if (T < t1) { g.save(); g.strokeStyle = C.mute; g.lineWidth = 3; g.globalAlpha = ss(seg(T, tR + 1.2, tR + 1.8)) * (1 - seg(T, t1 - .4, t1 - .1)); g.beginPath(); g.arc(cx, cy, R - 70, -Math.PI / 2 + .35, -Math.PI / 2 + TAU - .35); g.stroke();
      const e = -Math.PI / 2 - .35; arrowHead(cx + Math.cos(e) * (R - 70), cy + Math.sin(e) * (R - 70), e + Math.PI / 2, 16, C.mute, 3); g.restore(); }
    BIG('선순환', 124, 300, tR + .4, t1 - .3, 80); MUTE('관심을 가질수록 공부할 이유가 생기고,', 128, 372, v(38, .6), t1 - .3); MUTE('그만큼 전문성도 커진다', 128, 414, v(38, 2.4), t1 - .3);
  });
}

// ---------- 5장 가족의 생애까지 (V39–V44) and the ending ----------
{
  const t0 = CARD.C5 - .2, t1 = DUR, gy = 800;
  const PULL0 = v(42, .2), PULL1 = v(42, 3.6);
  const parent = person({ x: 880, gy, seed: 100, appear: v(39, 1.0), S: 285, acts: [{ k: 'stoop', a: v(39, 1.0), b: 1e9, d: 1 }] });
  const cust = person({ x: 1060, gy, seed: 101, appear: CARD.C5 + .5 });
  const child = person({ x: 1200, gy, seed: 102, appear: v(39, 1.4), S: 175 });
  const me = person({ x: 1380, gy, seed: 7, appear: v(41, .3), accent: v(41, .3) });
  // other families around, seen when the camera pulls back
  const others = [];
  // final framing: zoom ZF, the family at screen (1180, 620); other families placed by where they land on screen (clear of the text, above the subtitles)
  const ZF = .45, CX = 1130 - (1180 - 960) / ZF, CY = 800 - (620 - 540) / ZF;
  const spots = [[880, 330], [1460, 330], [1770, 610], [1600, 890], [1010, 890], [480, 890]].map(([x, y]) => [CX + (x - 960) / ZF, CY + (y - 540) / ZF]);
  spots.forEach(([x, y], k) => { [[-170, 285, 1], [0, 300, 0], [140, 175, 0]].forEach(([dx, s, st], j) => others.push(person({ x: x + dx, gy: y, S: s, seed: 120 + k * 3 + j, appear: PULL0 + .4 + k * .25 + j * .05, acts: st ? [{ k: 'stoop', a: 0, b: 1e9 }] : [] }))); });
  const P = [parent, cust, child, me, ...others];
  // finally everyone turns to the narrator
  const TURN = v(44, .3);
  P.forEach((e, i) => { if (e !== me) e.acts.push({ k: 'look', a: TURN + Math.hypot(e.X(0) - 1380, e.gy - gy) / 3000, b: 1e9, d: Math.sign(1380 - e.X(0)) || 1 }); });
  me.acts.push({ k: 'up', a: TURN + 1.4, b: t1 + 1 });
  const PC = v(39, 2.2), CC = v(39, 2.6), MC = v(41, 1.2);
  const Ls = [link(0, 1, PC, { over: [] }), link(1, 2, CC, { over: [] }), link(2, 3, MC, { over: [run(MC + .3, .4, { rev: true })] })];
  Ls[1].over = [run(MC + .7, .4, { rev: true })]; Ls[0].over = [run(MC + 1.1, .4, { rev: true })];
  for (let k = 0; k < spots.length; k++) { const b = 4 + k * 3, c = PULL0 + 1.0 + k * .25; Ls.push(link(b, b + 1, c), link(b + 1, b + 2, c + .1)); }
  const G = group(P, Ls, t0, t1);
  E(CARD.C5, 'card'); E(cust.appear, 'pop'); E(parent.appear, 'pop'); E(child.appear, 'pop_small'); E(PC, 'clasp'); E(CC, 'clasp'); E(v(41, .3), 'pop_me'); E(MC, 'clasp'); E(MC + .3, 'run', { d: 1.2 });
  E(PULL0, 'pull', { d: PULL1 - PULL0 }); E(TURN, 'turn'); E(TURN + 1.4, 'lift'); E(vEnd(44) + .4, 'end');
  const cam = T => { const u = eio(seg(T, PULL0, PULL1)), z = lerpZ(1, ZF, u); return { x: lerp(960, CX, u), y: lerp(540, CY, u), z }; };
  scene(t0, t1, T => {
    groundLine(700, 1560, gy, ss(seg(T, CARD.C5 + .2, CARD.C5 + .7)));
    for (const [x, y] of spots) groundLine(x - 260, x + 230, y, ss(seg(T, PULL0 + .2, PULL0 + 1.0)));
    G.draw(T);
    const la = win(T, v(40, .3), PULL0 + .3);
    if (la > 0) { text('청약 · 금통장', 1120, gy + 60, { font: ZH, size: 28, w: 700, a: la }); text('가장 많은 선택지', 1120, gy + 100, { font: ZH, size: 22, w: 500, col: C.mute, a: la });
      text('요양 · 돌봄', 800, gy + 60, { font: ZH, size: 28, w: 700, a: la }); text('은행 최초', 800, gy + 100, { font: ZH, size: 22, w: 500, col: C.mute, a: la }); }
    SMALL('자녀', 1170, gy - 210, v(39, 1.8), v(40, .2), C.ink); SMALL('부모님', 840, gy - 330, v(39, 1.4), v(40, .2), C.ink);
  }, cam);
  SC[SC.length - 1].hud = T => {
    card('C5', CARD.C5, v(39, -.3));
    BIG('패밀리뱅킹', 124, 250, v(39, .2), v(40, -.3), 64); MUTE('개인금융의 범위를 가족으로', 128, 308, v(39, .8), v(40, -.3));
    BIG('현재의 거래를 넘어', 124, 250, v(41, .2), v(42, -.3), 60); BIG('가족의 생애를 함께', 124, 332, v(41, 1.8), v(42, -.3), 60);
    BIG('든든한 지원군', 124, 250, v(42, .4), v(43, -.3), 64); MUTE('고객 스스로도 몰랐던 문제까지', 128, 308, v(42, 1.2), v(43, -.3));
    BIG('만날수록 더 공부하고,', 124, 250, v(43, .2), v(44, -.4), 60); BIG('더 많이 해결하는 선순환', 124, 332, v(43, 1.6), v(44, -.4), 60);
    BIG('가장 먼저', 124, 230, v(44, .4), 1e9, 76); BIG('떠오르는 행원', 124, 322, v(44, .8), 1e9, 76);
    MUTE('국민은행의 평생고객을 늘리겠습니다', 128, 386, v(44, 3.2), 1e9);
    hud('오지라퍼', 124, 520, { font: ZH, size: 44, w: 700, col: C.sig }, vEnd(44) + .4, 1e9, 14);
  };
}

// ---------------- subtitles: bottom-left, a 4 px accent bar, no box; long lines wrap to two ----------------
function wrap(s, max) {
  g.save(); g.font = `500 36px ${ZH}`; if (g.measureText(s).width <= max) { g.restore(); return [s]; }
  const words = s.split(' '); let best = null;
  for (let k = 1; k < words.length; k++) { const a = words.slice(0, k).join(' '), b = words.slice(k).join(' '), w = Math.max(g.measureText(a).width, g.measureText(b).width); if (!best || w < best[0]) best = [w, a, b]; }
  g.restore(); return [best[1], best[2]];
}
function drawSubs(T) {
  const s = SUBS.find(s => T >= s.t0 && T < s.t1); if (!s) return;
  const a = ss(seg(T, s.t0, s.t0 + .12)) * (1 - ss(seg(T, s.t1 - .12, s.t1)));
  const lines = s.lines ??= wrap(s.text, 1500), keep = TXT; TXT = null;
  const y0 = lines.length === 2 ? 974 : 1006;
  g.save(); g.fillStyle = C.sig; g.globalAlpha = a; g.fillRect(124, y0 - 34, 4, lines.length === 2 ? 88 : 44); g.restore();
  lines.forEach((l, i) => text(l, 146, y0 + i * 46, { size: 36, w: 500, font: ZH, col: C.ink, a }));
  TXT = keep;
}

// ---------------- render ----------------
function render(T) {
  T_NOW = T; paper();
  const sc = SC.find(s => T >= s.t0 && T < s.t1) || SC[SC.length - 1];
  const cam = sc.cam ? sc.cam(T) : { x: 960, y: 540, z: 1 };
  g.save(); g.setTransform(cam.z, 0, 0, cam.z, W / 2 - cam.x * cam.z, H / 2 - cam.y * cam.z);
  sc.draw(T);
  g.restore();
  if (sc.hud) sc.hud(T);
  if (!new URLSearchParams(location.search).has('nosub')) drawSubs(T);
}
window.DUR = DUR;
window.SHOTS = SC.map(s => [s.t0, s.t1]);
window.SUBS = SUBS; window.VOT = VO;
window.render = render;
window.EV = [{ t: 0, type: 'timeline', VO, DURS, CARD, DUR, SC: SC.map(s => [s.t0, s.t1]) }, ...LINES.map((l, i) => ({ t: VO[i], type: 'vo', id: l.id, dur: DURS[i] })), ...ev].sort((a, b) => a.t - b.t);
window.TEXTS = t => { TXT = []; render(t); const o = TXT; TXT = null; return o.filter(o => o.x1 > 0 && o.x0 < W && o.y1 > 0 && o.y0 < H); };
