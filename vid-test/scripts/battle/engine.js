// 청통대제 배틀 렌더러 v2: 아레나 안에서 두 파이터가 물리 시뮬레이션으로 움직이며 충돌한다.
// drawFrame(f) 는 프레임 번호만으로 결정된다(시드 고정 난수, 시뮬레이션은 init 때 미리 계산).
'use strict';
const W = 1080, H = 1920, FPS = 30;
const C = {
  sov: '#3FA9F5', pros: '#FF5A3C', drum: '#1F4FE0', drumHi: '#5C8BFF', gold: '#E2B04A', void: '#05060A',
  judge: '#E8E8E8', good: '#3DDC97', bad: '#FF4D4D',
};
const ACTOR_COLOR = { '검찰': C.pros, '법원': C.judge, '대법원': C.judge, '민주당': C.sov, '국회': C.sov, '이재명': C.gold, '정부': C.gold };
const FONT_D = '"BlackHan"', FONT_B = '"NotoKR"';
// 레이아웃
const ARENA = { x: 60, y: 380, w: 960, h: 840 };
const HUD_Y = 1240;
const R_S = 125, R_P = 100;           // 충돌 반지름
const P_W = 150;                      // 검찰 카드 로고 폭
const DRUM_S = 170, ORBIT = 185;      // 드럼통 크기, 공전 반지름
// 스프라이트 내부 좌표(원본 1254px 기준)
const LENS = [[385, 555], [680, 550]];
const SEAL_SMALL = [470, 135], SEAL_BIG = [880, 183];

let cv, ctx, S, sctx, T1, t1ctx, T2, t2ctx, IMG = {}, M, EV = [], TOTAL = 0, SIM = [], LV = [];

// ---------- 유틸 ----------
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const seg = (u, a, b) => clamp((u - a) / (b - a));
const eo = t => 1 - Math.pow(1 - t, 3), ei = t => t * t * t, eio = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const back = t => { const c = 1.9; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };
function rng(seed) { let a = seed >>> 0; return () => { a += 0x6D2B79F5; let t = a; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const STARS = (() => { const r = rng(7); return Array.from({ length: 260 }, () => [r() * W, r() * H, r() * 1.8 + .3, r()]); })();
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

function font(px, d = true, w = 800) { return d ? `${px}px ${FONT_D}` : `${w} ${px}px ${FONT_B}`; }
function text(c, s, x, y, o = {}) {
  c.save(); c.font = o.font || font(o.size || 40, o.display !== false, o.weight || 800);
  c.textAlign = o.align || 'center'; c.textBaseline = o.base || 'middle'; c.globalAlpha *= (o.alpha ?? 1);
  if (o.shadow) { c.shadowColor = o.shadow; c.shadowBlur = o.blur || 20; }
  if (o.stroke) { c.lineJoin = 'round'; c.lineWidth = o.lw || 10; c.strokeStyle = o.stroke; c.strokeText(s, x, y); }
  c.fillStyle = o.color || '#fff'; c.fillText(s, x, y); c.restore();
}
function rrect(c, x, y, w, h, r) { c.beginPath(); c.roundRect(x, y, w, h, r); }
function drawImg(c, img, cx, cy, w, o = {}) {
  const h = w * img.height / img.width; c.save(); c.globalAlpha *= (o.alpha ?? 1);
  if (o.filter) c.filter = o.filter; c.translate(cx, cy); if (o.rot) c.rotate(o.rot); if (o.sx) c.scale(o.sx, o.sy ?? o.sx);
  c.drawImage(img, -w / 2, -h / 2, w, h); c.restore();
}

// ---------- 타임라인 ----------
const HIT = {
  intro: () => 1.0, attack: e => e.style === 'chain' ? .62 : e.style === 'aides' ? .6 : .55 + (e.n - 1) * .08,
  judge: () => .42, erase: () => .62, classchange: () => .3, glint: () => .7, shield: () => .45,
  stamp: e => e.n === 1 ? .5 : .8, president: () => 1.2, freeze: () => .5, decree: () => 1.0,
  hypernova: () => 2.5, hydrogen: () => .6, wins: () => 0, disclaimer: () => 0,
};
function build(match) {
  M = match; EV = []; let t = 0, sov = 100, pros = 100, title = 0, phase = 1;
  const lit = new Set(), limited = new Set();
  for (const e of match.events) {
    const ev = Object.assign({}, e, { start: t, end: t + e.dur });
    ev.sov0 = sov; ev.pros0 = pros; ev.title0 = title; ev.lit0 = new Set(lit); ev.lim0 = new Set(limited);
    if (e.sov) sov = clamp(sov + e.sov, 0, 100);
    if (e.sovTo != null) sov = e.sovTo;
    if (e.pros) pros = clamp(pros + e.pros, 0, 100);
    if (e.prosTo != null) pros = e.prosTo;
    if (e.title != null) title = e.title;
    if (e.phase) phase = e.phase; ev.phase = phase;
    if (e.lightChip) lit.add(e.lightChip);
    if (e.type === 'president') match.champion.chips.forEach(x => lit.add(x));
    if (e.limitChip) limited.add(e.limitChip);
    if (e.type === 'decree') match.challenger.chips.forEach(x => limited.add(x));
    ev.sov1 = sov; ev.pros1 = pros; ev.title1 = title;
    ev.hit = HIT[e.type] ? HIT[e.type](ev) : .5;
    EV.push(ev); t += e.dur;
  }
  TOTAL = t;
  // 각성(아우라) 단계: PHASE 가 바뀔 때마다 진화, 대통령 취임과 극초신성에서 한 단계씩 더
  const at = ty => EV.find(x => x.type === ty);
  const ph = p => EV.find(x => x.phase === p);
  LV = [[0, 1], [ph(2).start, 2], [ph(3).start, 3], [at('president').start + .2, 4], [at('hypernova').start + 2.5, 5]];
}
function evAt(t) { for (let i = EV.length - 1; i >= 0; i--) if (t >= EV[i].start) return [EV[i], i]; return [EV[0], 0]; }
function auraLv(t) { let l = 1; for (const [s, v] of LV) if (t >= s) l = v; return l; }
function lvStart(t) { let s0 = -9; for (const [s] of LV) if (t >= s) s0 = s; return s0; }

// ---------- 물리 시뮬레이션 ----------
// 이벤트별 움직임 규칙: who=돌진하는 쪽('P' 검찰, 'D' 드럼통 투척), anchor=특정 위치로 끌어당김, freeze=시간 정지
const MOTION = {
  attack: e => ({ who: 'P' }), erase: e => ({ who: 'D' }), stamp: e => ({ who: 'D' }), glint: e => ({ who: 'L' }),
  judge: e => ({ who: 'G' }), shield: e => ({ who: 'W' }), classchange: e => ({ who: 'W' }), intro: e => ({ who: 'I' }),
  president: e => ({ anchorS: [330, 820], anchorP: [880, 820], who: 'W2' }),
  freeze: e => ({ freeze: [.5, 1.7] }),
  decree: e => ({ anchorS: [300, 640], anchorP: [860, 1040], who: 'W3' }),
  hypernova: e => ({ anchorS: [300, 760], anchorP: [800, 780] }),
  hydrogen: e => ({ anchorS: [300, 860] }), wins: e => ({ anchorS: [540, 760] }), disclaimer: e => ({ anchorS: [540, 760] }),
};
function simulate() {
  const N = Math.ceil(TOTAL * FPS) + 2, dt = 1 / FPS, r = rng(11);
  const Sb = { x: 300, y: 820, vx: 170, vy: -150, rot: 0, vr: 0 }, Pb = { x: 800, y: 760, vx: -210, vy: 180, rot: 0, vr: .8 };
  const bounds = (b, R) => {
    const x0 = ARENA.x + R, x1 = ARENA.x + ARENA.w - R, y0 = ARENA.y + R + 10, y1 = ARENA.y + ARENA.h - R;
    if (b.x < x0) { b.x = x0; b.vx = Math.abs(b.vx); b.vr += (r() - .5) * 2; } if (b.x > x1) { b.x = x1; b.vx = -Math.abs(b.vx); b.vr += (r() - .5) * 2; }
    if (b.y < y0) { b.y = y0; b.vy = Math.abs(b.vy); } if (b.y > y1) { b.y = y1; b.vy = -Math.abs(b.vy); }
  };
  const push = (b, from, mag, spin = 0) => { const dx = b.x - from.x, dy = b.y - from.y, d = Math.hypot(dx, dy) || 1; b.vx = dx / d * mag; b.vy = dy / d * mag; b.vr += spin; };
  SIM = []; let dashFrom = null, gavelX = 540;
  for (let f = 0; f < N; f++) {
    const t = f / FPS, [e] = evAt(t), u = t - e.start, mo = (MOTION[e.type] || (() => ({})))(e), prevU = u - dt;
    const crossed = x => prevU < x && u >= x;
    const frozen = mo.freeze && u >= mo.freeze[0] && u < mo.freeze[1];
    for (const [b, R, v0, anc] of [[Sb, R_S, 300, mo.anchorS], [Pb, R_P, 360, mo.anchorP]]) {
      if (frozen) continue;
      const sp = Math.hypot(b.vx, b.vy) || 1;
      if (anc) { b.vx += (anc[0] - b.x) * 9 * dt; b.vy += (anc[1] - b.y) * 9 * dt; b.vx *= .86; b.vy *= .86; }
      else if (sp < v0) { b.vx *= 1.04; b.vy *= 1.04; } else { b.vx *= .965; b.vy *= .965; }
      if (!anc) { b.vx += (540 - b.x) * .9 * dt; b.vy += (800 - b.y) * .9 * dt; }
      b.x += b.vx * dt; b.y += b.vy * dt; b.vr *= .95; b.rot += b.vr * dt; bounds(b, R);
    }
    // 검찰 돌진(공격): 맞기 직전 0.4초 동안 대제에게 직선 돌진
    if (mo.who === 'P') {
      const a = e.hit - .4;
      if (crossed(a) || (u >= a && !dashFrom)) dashFrom = { x: Pb.x, y: Pb.y };
      if (u >= a && u < e.hit && dashFrom) { const k = ei(seg(u, a, e.hit)), dx = Sb.x - dashFrom.x, dy = Sb.y - dashFrom.y, d = Math.hypot(dx, dy) || 1, stop = R_S + R_P - 20;
        Pb.x = lerp(dashFrom.x, Sb.x - dx / d * stop, k); Pb.y = lerp(dashFrom.y, Sb.y - dy / d * stop, k); Pb.vr = 10; }
      if (crossed(e.hit)) { push(Pb, Sb, 1050, -12); push(Sb, Pb, 260); dashFrom = null; }
    } else dashFrom = null;
    // 드럼통 투척: 맞는 순간 검찰이 튕겨 나감
    if (mo.who === 'D') { const hits = e.type === 'stamp' && e.n === 4 ? [.35, .5, .65, .8] : [e.hit];
      hits.forEach((h, i) => { if (crossed(h)) push(Pb, Sb, i === hits.length - 1 ? 1100 : 500, 14); }); }
    if (mo.who === 'L' && crossed(e.hit)) push(Pb, Sb, 800, 8);
    if (mo.who === 'G') { if (crossed(.1)) gavelX = clamp((Sb.x + Pb.x) / 2, 250, 830); if (crossed(e.hit)) { const g = { x: gavelX, y: (Sb.y + Pb.y) / 2 }; push(Sb, g, 650); push(Pb, g, 750, 6); } }
    if ((mo.who === 'W' || mo.who === 'I') && crossed(e.hit)) push(Pb, Sb, 1200, 16);
    if (mo.who === 'W2' && crossed(4.2)) { Pb.vr += 20; }
    if (mo.who === 'W3' && crossed(1.2)) { Pb.vr += 25; }
    // 평상시 충돌: 서로 부딪히면 튕겨 나간다
    const d = dist(Sb, Pb), minD = R_S + R_P - 10;
    if (d < minD && !(mo.who === 'P' && u >= e.hit - .4 && u < e.hit) && !mo.anchorS) {
      const nx = (Pb.x - Sb.x) / (d || 1), ny = (Pb.y - Sb.y) / (d || 1), ov = minD - d;
      Pb.x += nx * ov * .7; Pb.y += ny * ov * .7; Sb.x -= nx * ov * .3; Sb.y -= ny * ov * .3;
      const rel = (Pb.vx - Sb.vx) * nx + (Pb.vy - Sb.vy) * ny;
      if (rel < 0) { Pb.vx -= 1.6 * rel * nx; Pb.vy -= 1.6 * rel * ny; Sb.vx += .4 * rel * nx; Sb.vy += .4 * rel * ny; Pb.vr += 6; }
    }
    SIM.push({ S: { x: Sb.x, y: Sb.y, rot: clamp(Sb.vx / 3000, -.12, .12) }, P: { x: Pb.x, y: Pb.y, rot: Pb.rot }, gx: gavelX, frozen });
  }
}
// 드럼통 위치: 평소엔 대제 주위를 공전, 드럼 스킬 때는 검찰에게 날아갔다 돌아온다
function drumAt(f) {
  const t = f / FPS, s = SIM[f], [e] = evAt(t), u = t - e.start, a = t * 3.1;
  const orbit = { x: s.S.x + Math.cos(a) * ORBIT, y: s.S.y + Math.sin(a) * ORBIT * .55 + 50, rot: Math.sin(t * 5) * .2, front: Math.sin(a) > 0, scale: 1 };
  if (e.type === 'erase' || (e.type === 'stamp' && e.n === 1)) {
    const go = seg(u, e.hit - .38, e.hit), ret = seg(u, e.hit + .25, e.hit + .65), P = s.P;
    if (go > 0 && ret === 0) return { x: lerp(orbit.x, P.x, eio(go)), y: lerp(orbit.y, P.y - 30, eio(go)) - Math.sin(go * Math.PI) * 220, rot: go * 9, front: true, scale: 1 + .5 * Math.sin(go * Math.PI) };
    if (ret > 0 && ret < 1) return { x: lerp(P.x, orbit.x, eio(ret)), y: lerp(P.y - 30, orbit.y, eio(ret)) - Math.sin(ret * Math.PI) * 160, rot: ret * 6, front: true, scale: 1 };
  }
  if (e.type === 'stamp' && e.n === 4 && u > .15 && u < 1.2) {
    const ts = [.35, .5, .65, .8], idx = ts.findIndex(x => u < x), P = s.P;
    if (idx === -1) { const k = seg(u, .8, 1.2); return { x: lerp(P.x, orbit.x, eio(k)), y: lerp(P.y, orbit.y, eio(k)), rot: k * 6, front: true, scale: .8 }; }
    const k = seg(u, idx ? ts[idx - 1] : .15, ts[idx]), off = [[-60, -50], [60, -50], [-60, 50], [60, 50]][idx];
    return { x: P.x + off[0], y: P.y + off[1] - 60 - Math.sin(k * Math.PI) * 160, rot: k * 3, front: true, scale: .75 };
  }
  return orbit;
}

// ---------- 화면 효과 트랙 ----------
const SHAKE = { 1: [3, 12, .18, 0], 2: [8, 18, .28, .2], 3: [16, 24, .42, .5], 4: [30, 30, .65, 1.5], 5: [50, 30, 1.1, 3] };
let FX = [];
function fx(t, kind, lv, dur) { FX.push({ t, kind, lv, dur }); }
function buildFX() {
  FX = [];
  for (const [s, l] of LV) if (s > 0 && l < 4) { fx(s, 'flash', .35, .25); fx(s, 'shake', 2); }
  for (const e of EV) {
    const s = e.start, h = s + e.hit;
    switch (e.type) {
      case 'intro': fx(s + .3, 'shake', 3); fx(s + .3, 'flash', .3, .2); fx(h, 'shake', 2); break;
      case 'attack': fx(h, 'shake', e.n > 1 ? 3 : 2); fx(h, 'flash', .15, .12); break;
      case 'judge': fx(h, 'shake', e.verdict === 'bad' ? 3 : 2); fx(h, 'flash', .25, .2); if (e.verdict === 'bad') fx(h, 'rgb', 6, .35); break;
      case 'erase': fx(h, 'shake', 3); break;
      case 'classchange': fx(s, 'flash', .7, .35); fx(h, 'shake', 3); break;
      case 'glint': fx(s + .25, 'flash', .3, .15); fx(h, 'shake', 2); break;
      case 'shield': fx(h, 'shake', 2); fx(h, 'flash', .2, .15); break;
      case 'stamp': if (e.n === 1) { fx(h, 'shake', 4); fx(h, 'flash', .3, .15); } else[.35, .5, .65, .8].forEach(o => fx(s + o, 'shake', 2)); break;
      case 'president': fx(s + .2, 'flash', 1, .6); fx(s + .2, 'shake', 4); fx(s + .2, 'rgb', 10, .5); fx(s + 1.2, 'shake', 3);
        for (let i = 0; i < 5; i++) fx(s + 2.3 + i * .32, 'shake', 1); fx(s + 4.2, 'shake', 3); fx(s + 4.2, 'rgb', 6, .3); break;
      case 'freeze': fx(h, 'shake', 1); fx(h, 'flash', .25, .2); break;
      case 'decree': fx(s + .9, 'shake', 3); fx(s + .9, 'flash', .4, .2); fx(s + 1.2, 'shake', 4); fx(s + 1.2, 'rgb', 10, .5); break;
      case 'hypernova': [.6, .9, 1.2].forEach(o => fx(s + o, 'shake', 1)); fx(s + 2.5, 'shake', 5); fx(s + 2.5, 'flash', 1, .55);
        fx(s + 2.5, 'rgb', 14, 1.7); fx(s + 2.5, 'neg', 1, 2 / FPS); fx(s + 3.0, 'shake', 4); fx(s + 3.5, 'shake', 4); fx(s + 4.2, 'shake', 2); break;
      case 'hydrogen': fx(s + .6, 'shake', 4); fx(s + .6, 'flash', .7, .4); fx(s + .6, 'rgb', 8, .6); fx(s + .6, 'neg', 1, 2 / FPS); fx(s + 2.35, 'shake', 1); break;
      case 'wins': fx(s, 'flash', .9, .4); fx(s + .1, 'shake', 3); fx(s + .1, 'rgb', 8, .4); break;
    }
  }
}
function fxState(t) {
  let sx = 0, sy = 0, rot = 0, rgb = 0, flash = 0, neg = false;
  for (const f of FX) {
    const d = t - f.t; if (d < 0) continue;
    if (f.kind === 'shake') {
      const [amp, hz, dur, deg] = SHAKE[f.lv]; if (d > dur) continue; const env = Math.pow(1 - d / dur, 2) * amp, ph = f.t * 13.37;
      sx += env * (Math.sin(d * hz * 6.283 + ph) + .5 * Math.sin(d * hz * 10.7 + ph * 2)); sy += env * (Math.cos(d * hz * 5.9 + ph * 1.3) + .5 * Math.sin(d * hz * 9.1 + ph));
      rot += env / amp * deg * Math.sin(d * hz * 4.1 + ph) * Math.PI / 180;
    } else if (f.kind === 'rgb') { if (d < f.dur) rgb = Math.max(rgb, f.lv * (1 - d / f.dur)); }
    else if (f.kind === 'flash') { if (d < f.dur) flash = Math.max(flash, f.lv * Math.pow(1 - d / f.dur, 1.5)); }
    else if (f.kind === 'neg') { if (d < f.dur) neg = true; }
  }
  return { sx, sy, rot, rgb, flash, neg };
}

// ---------- 상태 ----------
function state(f) {
  const t = f / FPS, [e, i] = evAt(t), u = t - e.start, k = eo(seg(u, e.hit, e.hit + .3));
  let sov = lerp(e.sov0, e.sov1, k), pros = lerp(e.pros0, e.pros1, k);
  if (e.type === 'president') { sov = lerp(e.sov0, e.sov1, eio(seg(u, 1.2, 2.2))); pros = lerp(e.pros0, e.pros1, eo(seg(u, 4.2, 4.5))); }
  const pres = EV.find(x => x.type === 'president');
  const sim = SIM[Math.min(f, SIM.length - 1)];
  return {
    f, t, e, i, u, sov, pros, sim, D: drumAt(Math.min(f, SIM.length - 1)), lv: auraLv(t), lvK: t - lvStart(t),
    presK: t < pres.start ? 0 : seg(t - pres.start, 4.2, 4.8), isPres: t >= pres.start + 1.0,
    title: u >= e.hit ? e.title1 : e.title0, lit: u >= e.hit ? (EV[i + 1] ? EV[i + 1].lit0 : new Set(M.champion.chips)) : e.lit0,
    lim: u >= e.hit ? (EV[i + 1] ? EV[i + 1].lim0 : new Set(M.challenger.chips)) : e.lim0,
    prosGone: e.type === 'wins' || e.type === 'disclaimer' || (e.type === 'hypernova' && u > 4.2) || e.type === 'hydrogen',
  };
}

// ---------- 배경 ----------
function drawBG(c, t, st) {
  c.fillStyle = C.void; c.fillRect(0, 0, W, H);
  const k = st.presK;
  if (k > 0) { c.save(); c.globalAlpha = k;
    let g = c.createRadialGradient(540, 800, 50, 540, 800, 1000); g.addColorStop(0, 'rgba(31,79,224,.45)'); g.addColorStop(.5, 'rgba(60,30,140,.22)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = g; c.fillRect(0, 0, W, H); c.restore(); }
  for (const [x, y, r, p] of STARS) { c.globalAlpha = (.25 + .5 * (.5 + .5 * Math.sin(t * 2 + p * 30))) * (.4 + .6 * k); c.fillStyle = '#cfe0ff'; c.fillRect(x, y, r, r); }
  c.globalAlpha = 1;
}
function drawArena(c, st) {
  c.save(); c.strokeStyle = st.sim.frozen ? 'rgba(200,230,255,1)' : 'rgba(255,255,255,.9)'; c.lineWidth = 3; c.strokeRect(ARENA.x, ARENA.y, ARENA.w, ARENA.h); c.restore();
}

// ---------- 아우라(각성 단계) ----------
const LV_COL = { 1: ['63,169,245', '63,169,245'], 2: ['63,169,245', '92,139,255'], 3: ['92,139,255', '155,77,255'], 4: ['226,176,74', '92,139,255'], 5: ['255,244,214', '226,176,74'] };
function sovSize(lv) { return 270 + lv * 16; }
function drawTrail(c, st) {
  const lv = st.lv, [a, b] = LV_COL[lv], n = 6 + lv * 4;
  c.save(); c.lineCap = 'round'; c.lineJoin = 'round';
  for (let pass = 0; pass < 2; pass++) {
    c.beginPath(); let started = false;
    for (let k = n; k >= 0; k--) { const s = SIM[Math.max(0, st.f - k)].S; if (!started) { c.moveTo(s.x, s.y + 20); started = true; } else c.lineTo(s.x, s.y + 20); }
    c.strokeStyle = `rgba(${pass ? b : a},${pass ? .55 : .25})`; c.lineWidth = (pass ? 40 : 90) * (.6 + lv * .15); c.shadowColor = `rgb(${a})`; c.shadowBlur = 30; c.stroke();
  }
  c.restore();
}
function drawAura(c, st, x, y) {
  const lv = st.lv, t = st.t, [a, b] = LV_COL[lv], s = sovSize(lv), r = rng(Math.floor(t * 10) + 3);
  c.save();
  // 바탕 오라: 단계가 오를수록 크고 진해진다
  const R = s * (.55 + lv * .08) * (1 + .04 * Math.sin(t * 9));
  let g = c.createRadialGradient(x, y, s * .2, x, y, R); g.addColorStop(0, `rgba(${b},${.15 + lv * .07})`); g.addColorStop(.6, `rgba(${a},${.08 + lv * .05})`); g.addColorStop(1, `rgba(${a},0)`);
  c.fillStyle = g; c.beginPath(); c.arc(x, y, R, 0, 7); c.fill();
  // Lv2+: 불꽃 혀
  if (lv >= 2) { c.globalCompositeOperation = 'lighter'; for (let i = 0; i < 8 + lv * 3; i++) {
    const ang = i / (8 + lv * 3) * 6.283 + t * 1.5, len = s * (.45 + .15 * Math.sin(t * 11 + i * 2.3)) * (1 + lv * .06);
    c.fillStyle = `rgba(${i % 2 ? a : b},${.12 + lv * .03})`; c.beginPath(); c.moveTo(x + Math.cos(ang - .18) * s * .3, y + Math.sin(ang - .18) * s * .3);
    c.quadraticCurveTo(x + Math.cos(ang) * len * 1.2, y + Math.sin(ang) * len * 1.2 - 30, x + Math.cos(ang + .18) * s * .3, y + Math.sin(ang + .18) * s * .3); c.fill(); }
    c.globalCompositeOperation = 'source-over'; }
  // Lv3+: 번개
  if (lv >= 3) { c.strokeStyle = `rgba(${lv >= 4 ? '255,230,160' : '200,170,255'},.9)`; c.lineWidth = 3; c.shadowColor = `rgb(${b})`; c.shadowBlur = 16;
    for (let i = 0; i < lv - 1; i++) { let ang = r() * 6.283, rr = s * .35; c.beginPath(); c.moveTo(x + Math.cos(ang) * rr, y + Math.sin(ang) * rr);
      for (let k = 0; k < 5; k++) { rr += s * .07; ang += (r() - .5) * .5; c.lineTo(x + Math.cos(ang) * rr, y + Math.sin(ang) * rr); } c.stroke(); } c.shadowBlur = 0; }
  // Lv4+: 빛줄기와 공전 고리
  if (lv >= 4) { c.save(); c.translate(x, y); c.rotate(t * .4); c.globalAlpha = lv === 5 ? .35 : .22; c.fillStyle = `rgb(${a})`;
    for (let i = 0; i < 14; i++) { c.rotate(6.283 / 14); c.beginPath(); c.moveTo(0, 0); c.lineTo(s * (lv === 5 ? 1.6 : 1.15), -22); c.lineTo(s * (lv === 5 ? 1.6 : 1.15), 22); c.closePath(); c.fill(); } c.restore();
    c.lineWidth = 4; for (let i = 0; i < 2; i++) { c.strokeStyle = `rgba(${i ? a : b},.8)`; c.beginPath(); c.ellipse(x, y, s * .68, s * .2, t * (i ? -1.1 : .8) + i, 0, 7); c.stroke(); } }
  // 공전 입자
  const np = lv * 5; for (let i = 0; i < np; i++) { const ang = i / np * 6.283 + t * (1 + i % 3 * .3), rr = s * (.5 + (i % 4) * .06);
    c.fillStyle = `rgba(${i % 2 ? a : b},.9)`; c.beginPath(); c.arc(x + Math.cos(ang) * rr, y + Math.sin(ang) * rr * .8, 2 + lv * .7, 0, 7); c.fill(); }
  // Lv5: 초신성 코로나
  if (lv === 5) { g = c.createRadialGradient(x, y, s * .3, x, y, s * 1.3); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(.5, 'rgba(255,240,200,.18)'); g.addColorStop(1, 'rgba(255,200,80,0)'); c.fillStyle = g; c.beginPath(); c.arc(x, y, s * 1.3, 0, 7); c.fill(); }
  c.restore();
  // 진화 순간: 링 폭발 + 단계 표시
  const k = seg(st.lvK, 0, 1.1); if (st.t > .5 && k < 1) { ring(c, x, y, k, `rgb(${a})`, s * .3, s * 1.6, 18); ring(c, x, y, seg(st.lvK, .1, 1.1), '#fff', s * .2, s * 1.2, 10);
    text(c, `각성 Lv.${lv}`, x, y + s * .62 + 30 * eo(k), { size: 44, color: `rgb(${a})`, stroke: '#000', lw: 8, alpha: 1 - seg(k, .7, 1) }); }
}

// ---------- 파이터 ----------
function drawSov(c, st, o = {}) {
  const s = sovSize(st.lv) * (o.scale || 1), x = o.x ?? st.sim.S.x, y = o.y ?? st.sim.S.y, lv = st.lv;
  if (!o.noAura) drawAura(c, st, x, y);
  let filter = `drop-shadow(0 0 ${8 + lv * 5}px rgba(${LV_COL[lv][0]},.9))`;
  if (o.hitFlash) filter += ` brightness(${1 + o.hitFlash * 1.5})`;
  if (st.sim.frozen) filter += ' grayscale(.7)';
  drawImg(c, IMG.sov, x, y, s, { filter, rot: o.rot ?? st.sim.S.rot, alpha: o.alpha });
  return { x, y, s };
}
function drawDrumAt(c, st, D, o = {}) {
  const s = DRUM_S * (D.scale || 1) * (o.scale || 1) * (1 + st.lv * .04);
  drawImg(c, IMG.drum, D.x, D.y, s, { filter: `drop-shadow(0 0 ${8 + st.lv * 4}px rgba(92,139,255,.9))${st.sim.frozen ? ' grayscale(.7)' : ''}`, rot: D.rot, alpha: o.alpha });
  if (st.isPres) sealGlow(c, { x: D.x, y: D.y, s }, .5 + .2 * Math.sin(st.t * 4));
  return { x: D.x, y: D.y, s };
}
function sealGlow(c, d, k, which = 'both', label = false) {
  if (k <= 0) return;
  for (const [p, nm] of [[SEAL_SMALL, 'H-BOMB'], [SEAL_BIG, 'HYPERNOVA']]) {
    if (which !== 'both' && which !== nm) continue;
    const sx = d.x - d.s / 2 + p[0] / 1254 * d.s, sy = d.y - d.s / 2 + p[1] / 1254 * d.s, r = d.s * (nm === 'HYPERNOVA' ? .05 : .035);
    const g = c.createRadialGradient(sx, sy, 0, sx, sy, r * 6); g.addColorStop(0, `rgba(255,230,150,${k})`); g.addColorStop(1, 'rgba(255,200,80,0)');
    c.fillStyle = g; c.beginPath(); c.arc(sx, sy, r * 6, 0, 7); c.fill();
    if (label) text(c, nm + ' SEAL', sx, sy - r * 7, { size: Math.max(18, d.s * .045), color: C.gold, alpha: k, stroke: '#000', lw: 5 });
  }
}
function drawPros(c, st, o = {}) {
  if (st.prosGone && !o.force) return;
  const x = o.x ?? st.sim.P.x, y = o.y ?? st.sim.P.y, w = P_W * (o.scale || 1), desat = st.presK;
  let filter = desat > 0 ? `grayscale(${.85 * desat}) brightness(${1 - .3 * desat}) ` : '';
  if (o.hitFlash) filter += `brightness(${1 + o.hitFlash * 2}) `;
  if (st.sim.frozen) filter += 'grayscale(.8) ';
  c.save(); c.translate(x, y); c.rotate(o.rot ?? st.sim.P.rot * .35); c.globalAlpha = o.alpha ?? 1;
  c.shadowColor = desat > .5 ? 'rgba(0,0,0,0)' : 'rgba(255,90,60,.8)'; c.shadowBlur = 24;
  rrect(c, -w / 2 - 16, -w * .6 - 16, w + 32, w * 1.21 + 32, 16); c.fillStyle = `rgba(255,255,255,${.95 - .45 * desat})`; c.fill(); c.shadowBlur = 0;
  c.lineWidth = 4; c.strokeStyle = C.pros; c.stroke(); c.restore();
  drawImg(c, IMG.logo, x, y, w, { filter: filter || 'none', rot: o.rot ?? st.sim.P.rot * .35, alpha: o.alpha });
}
function badge(c, x, y, val, kind, o = {}) {
  const r = 44; c.save();
  if (kind === 'sov') { c.fillStyle = o.gold ? C.gold : '#2E8BF0'; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); c.lineWidth = 5; c.strokeStyle = '#fff'; c.stroke(); }
  else { c.fillStyle = 'rgba(0,0,0,.6)'; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); c.lineWidth = 5; c.strokeStyle = o.lock ? C.bad : '#fff'; c.stroke(); }
  text(c, String(Math.round(val)), x, y + 3, { size: 40, stroke: '#000', lw: 7 }); c.restore();
}
function floatNum(c, x, y, s, color, k) { if (k <= 0 || k >= 1) return; text(c, s, x, y - 80 * eo(k), { size: 66, color, stroke: '#000', lw: 9, alpha: 1 - seg(k, .7, 1) }); }
// 공격에 실리는 사건 텍스트: 날짜 + 스킬 + 사건 설명, 공격 주체를 따라다닌다
function attackLabel(c, st, x, y, k, col) {
  const e = st.e; if (!e.date || k <= 0) return;
  const a = clamp(k * 5) * (1 - seg(st.u, e.dur - .2, e.dur)), sc = lerp(1.4, 1, back(clamp(k * 3)));
  const lx = clamp(x, 300, 780), ly = clamp(y, ARENA.y + 95, ARENA.y + ARENA.h - 120);
  c.save(); c.translate(lx, ly); c.scale(sc, sc); c.globalAlpha = a;
  c.font = font(28, false, 900); const chip = `${e.date} · ${e.actor}`, cw = c.measureText(chip).width + 30;
  rrect(c, -cw / 2, -92, cw, 42, 21); c.fillStyle = col; c.fill(); text(c, chip, 0, -70, { display: false, size: 28, weight: 900, color: '#05060A' });
  text(c, e.skill + '!', 0, -14, { size: 62, color: col === C.judge ? '#fff' : col, stroke: '#000', lw: 10 });
  text(c, e.desc, 0, 44, { display: false, size: 32, weight: 900, color: '#fff', stroke: '#000', lw: 7 });
  c.restore();
}

// ---------- 헤더 / HUD ----------
function drawHeader(c, st) {
  c.save(); c.beginPath(); c.arc(270, 235, 82, 0, 7); c.clip(); c.fillStyle = '#0d1630'; c.fill(); drawImg(c, IMG.sov, 270, 255, 230); c.restore();
  c.beginPath(); c.arc(270, 235, 82, 0, 7); c.lineWidth = 5; c.strokeStyle = `rgb(${LV_COL[st.lv][0]})`; c.stroke();
  text(c, 'VS', 540, 240, { size: 92, stroke: '#000', lw: 10 });
  c.save(); c.globalAlpha = st.prosGone ? .35 : 1; rrect(c, 728, 150, 164, 170, 18); c.fillStyle = '#fff'; c.fill(); drawImg(c, IMG.logo, 810, 235, 118, { filter: st.prosGone ? 'grayscale(1)' : 'none' }); c.restore();
  text(c, M.champion.name, 270, 345, { size: 50, color: C.sov, stroke: '#000', lw: 8 });
  text(c, M.challenger.name, 810, 345, { size: 50, color: C.pros, stroke: '#000', lw: 8, alpha: st.prosGone ? .45 : 1 });
  if (st.prosGone) { c.strokeStyle = C.pros; c.lineWidth = 6; c.beginPath(); c.moveTo(735, 347); c.lineTo(885, 347); c.stroke(); }
}
function hpCard(c, x, y, w, h, o) {
  rrect(c, x, y, w, h, 16); c.fillStyle = 'rgba(14,20,38,.95)'; c.fill(); c.lineWidth = 3; c.strokeStyle = o.border; c.stroke();
  text(c, o.name, x + 24, y + 34, { align: 'left', size: 34, color: o.border });
  if (o.sub) text(c, o.sub, x + w - 24, y + 34, { align: 'right', display: false, size: 23, weight: 800, color: o.subCol || 'rgba(255,255,255,.75)' });
  text(c, 'HP', x + 24, y + 82, { align: 'left', display: false, size: 24, weight: 800, color: 'rgba(255,255,255,.7)' });
  text(c, `${Math.round(o.hp)}/100`, x + w - 24, y + 82, { align: 'right', display: false, size: 28, weight: 800 });
  const bw = w - 48, f = o.hp / 100; rrect(c, x + 24, y + 102, bw, 16, 8); c.fillStyle = 'rgba(255,255,255,.12)'; c.fill();
  if (f > 0) { rrect(c, x + 24, y + 102, bw * f, 16, 8); c.fillStyle = o.barCol || (f < .3 ? C.bad : '#3DDC5A'); c.fill(); }
  let cx = x + 24; const cy = y + 132;
  for (const ch of o.chips) {
    c.font = font(20, false, 800); const cw = c.measureText(ch).width + 18; if (cx + cw > x + w - 16) break;
    const on = o.on(ch), dead = o.dead && o.dead(ch);
    rrect(c, cx, cy, cw, 30, 8); c.fillStyle = on ? o.chipOn : 'rgba(255,255,255,.08)'; c.fill();
    text(c, ch, cx + cw / 2, cy + 16, { display: false, size: 20, weight: 800, color: on ? '#05060A' : dead ? 'rgba(255,255,255,.3)' : 'rgba(255,255,255,.75)' });
    if (dead) { c.strokeStyle = C.bad; c.lineWidth = 3; c.beginPath(); c.moveTo(cx + 4, cy + 15); c.lineTo(cx + cw - 4, cy + 15); c.stroke(); }
    cx += cw + 8;
  }
}
function drawHUD(c, st) {
  const y = HUD_Y, h = 176, lc = `rgb(${LV_COL[st.lv][0]})`;
  hpCard(c, 60, y, 470, h, { name: M.champion.name, sub: `${M.champion.titles[st.title]} · 각성 Lv.${st.lv}`, subCol: lc, border: lc,
    hp: st.sov, barCol: st.isPres ? C.gold : null, chips: M.champion.chips, chipOn: st.isPres ? C.gold : C.sov, on: ch => st.lit.has(ch) });
  if (!st.prosGone) hpCard(c, 550, y, 470, h, { name: M.challenger.name, sub: '1948~', border: C.pros, hp: st.pros, chips: M.challenger.chips, chipOn: C.pros, on: () => false, dead: ch => st.lim.has(ch) });
  else { rrect(c, 550, y, 470, h, 16); c.fillStyle = 'rgba(14,20,38,.6)'; c.fill(); c.setLineDash([10, 8]); c.lineWidth = 2; c.strokeStyle = 'rgba(255,255,255,.25)'; c.stroke(); c.setLineDash([]);
    text(c, '검찰청 1948–2026', 785, y + 62, { size: 38, color: 'rgba(255,255,255,.5)' }); text(c, '→ 공소청 · 중수청', 785, y + 116, { display: false, size: 28, weight: 800, color: 'rgba(255,255,255,.45)' }); }
  text(c, '※ 게임식 비유 연출 · 공격/방어는 실제 위법성 판단이 아닙니다', 540, y + h + 34, { display: false, size: 22, weight: 600, color: 'rgba(255,255,255,.45)' });
}

// ---------- 공용 이펙트 ----------
function burst(c, x, y, k, col, n = 14, len = 120, seed = 1) {
  if (k <= 0 || k >= 1) return; const r = rng(seed); c.save(); c.strokeStyle = col; c.lineCap = 'round';
  for (let i = 0; i < n; i++) { const a = r() * 6.283, l = len * (.5 + r() * .7), d0 = l * eo(k) * .3, d1 = l * eo(k);
    c.globalAlpha = 1 - k; c.lineWidth = 7 * (1 - k) + 1; c.beginPath(); c.moveTo(x + Math.cos(a) * d0, y + Math.sin(a) * d0); c.lineTo(x + Math.cos(a) * d1, y + Math.sin(a) * d1); c.stroke(); }
  c.restore();
}
function ring(c, x, y, k, col, r0, r1, lw = 10, sy = 1) {
  if (k <= 0 || k >= 1) return; c.save(); c.globalAlpha = 1 - k; c.lineWidth = lw * (1 - k) + 1; c.strokeStyle = col;
  c.beginPath(); c.ellipse(x, y, lerp(r0, r1, eo(k)), lerp(r0, r1, eo(k)) * sy, 0, 0, 7); c.stroke(); c.restore();
}
function speedLines(c, cx, cy, t, col, n = 80, seed = 3, inner = 220) {
  const r = rng(seed + Math.floor(t * 15)); c.save(); c.strokeStyle = col;
  for (let i = 0; i < n; i++) { const a = r() * 6.283, w = 2 + r() * 10, r0 = inner + r() * 160; c.lineWidth = w; c.globalAlpha = .4 + r() * .6;
    c.beginPath(); c.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0); c.lineTo(cx + Math.cos(a) * 1600, cy + Math.sin(a) * 1600); c.stroke(); }
  c.restore();
}
function rays(c, cx, cy, rot, col, n = 24, alpha = .5) {
  c.save(); c.translate(cx, cy); c.rotate(rot); c.globalAlpha = alpha; c.fillStyle = col;
  for (let i = 0; i < n; i++) { c.rotate(6.283 / n); c.beginPath(); c.moveTo(0, 0); c.lineTo(1800, -70); c.lineTo(1800, 70); c.closePath(); c.fill(); }
  c.restore();
}
function vignette(c, col, a) { const g = c.createRadialGradient(540, 800, 300, 540, 800, 1150); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, col); c.save(); c.globalAlpha = a; c.fillStyle = g; c.fillRect(0, 0, W, H); c.restore(); }
function stampBox(c, x, y, s, col, k, size = 72, rot = -.06) {
  if (k <= 0) return; const sc = lerp(1.8, 1, back(clamp(k * 1.4))); c.save(); c.translate(x, y); c.rotate(rot); c.scale(sc, sc); c.globalAlpha = clamp(k * 3);
  c.font = font(size); const w = c.measureText(s).width + 50, h = size + 36; rrect(c, -w / 2, -h / 2, w, h, 12);
  c.fillStyle = 'rgba(5,6,10,.85)'; c.fill(); c.lineWidth = 7; c.strokeStyle = col; c.stroke(); text(c, s, 0, 4, { size, color: col }); c.restore();
}
function letterbox(c, k, t) {
  if (k <= 0) return; c.save();
  for (const [y0, dir, col] of [[0, 1, '155,77,255'], [H, -1, '54,224,255']]) {
    const hh = 120 * eo(k), y = dir > 0 ? y0 : y0 - hh, g = c.createLinearGradient(0, y, 0, y + hh);
    g.addColorStop(dir > 0 ? 0 : 1, 'rgba(5,6,10,1)'); g.addColorStop(dir > 0 ? 1 : 0, `rgba(${col},0)`); c.fillStyle = g; c.fillRect(0, y, W, hh);
    const ly = dir > 0 ? y + hh - 4 : y + 4; c.shadowColor = `rgb(${col})`; c.shadowBlur = 30; c.fillStyle = `rgba(${col},${.9 + .1 * Math.sin(t * 9)})`; c.fillRect(0, ly - 3, W, 6); c.shadowBlur = 0;
  }
  c.restore();
}
function drawChain(c, cx, cy, t, close, breakK) {
  if (close <= 0) return; const R = lerp(300, 175, eo(close)), n = 22, r = rng(9);
  c.save();
  for (let i = 0; i < n; i++) {
    const a = i / n * 6.283 + t * .6; let x = cx + Math.cos(a) * R, y = cy + Math.sin(a) * R * .8;
    if (breakK > 0) { const d = 260 * eo(breakK) * (.6 + r()); x += Math.cos(a) * d; y += Math.sin(a) * d + 300 * breakK * breakK; }
    c.globalAlpha = 1 - breakK; c.save(); c.translate(x, y); c.rotate(a + (i % 2) * 1.57 + breakK * r() * 6); c.lineWidth = 9; c.strokeStyle = '#c9ced8';
    c.beginPath(); c.ellipse(0, 0, 22, 12, 0, 0, 7); c.stroke(); c.strokeStyle = C.pros; c.lineWidth = 3; c.stroke(); c.restore();
  }
  if (close >= 1 && breakK < 1) { c.globalAlpha = 1 - breakK; c.fillStyle = C.pros; rrect(c, cx - 34, cy + R * .8 - 10, 68, 56, 10); c.fill(); c.lineWidth = 10; c.strokeStyle = C.pros; c.beginPath(); c.arc(cx, cy + R * .8 - 10, 22, Math.PI, 0); c.stroke(); }
  c.restore();
}
// 사슬이 대제에게 계속 감겨 있는지(영장 청구 후 다음 이벤트에서 풀림)
function chainState(st) {
  const e = st.e, u = st.u;
  if (e.type === 'attack' && e.style === 'chain') return [seg(u, e.hit - .35, e.hit), 0];
  const prev = EV[st.i - 1];
  if (prev && prev.type === 'attack' && prev.style === 'chain' && (e.type === 'shield' || e.breakChain)) return [1, seg(u, e.hit, e.hit + .6)];
  return [0, 0];
}

// ---------- 이벤트별 연출 ----------
const E = {};
const S_ = st => st.sim.S, P_ = st => st.sim.P;
E.intro = {
  under(c, st, u) { const S = S_(st); ring(c, S.x, S.y + 120, seg(u, .3, .9), C.drumHi, 40, 520, 14, .3); burst(c, S.x, S.y + 100, seg(u, .3, .75), '#9cc0ff', 18, 220, 4); ring(c, S.x, S.y, seg(u, 1.0, 1.6), C.sov, 60, 500, 12); },
  over(c, st, u) {
    const out = seg(u, 2.0, 2.4);
    text(c, '청통대제  VS  검찰청', 540, 470, { size: 74, stroke: '#000', lw: 10, alpha: 1 - out });
    text(c, '턴제 전투 연대기  2018 → 2026', 540, 545, { display: false, size: 34, weight: 900, color: C.gold, stroke: '#000', lw: 6, alpha: 1 - out });
    const P = P_(st); if (u > 1.0) text(c, '위압감 -3', P.x, P.y - 160 - 40 * eo(seg(u, 1.0, 1.8)), { size: 44, color: C.pros, stroke: '#000', lw: 7, alpha: 1 - seg(u, 1.6, 2.0) });
  },
  sovHit: () => 0, prosHit: (st, u) => 1 - seg(u, 1.0, 1.3),
};
E.attack = {
  under(c, st, u) {
    const e = st.e, S = S_(st), P = P_(st);
    // 돌진 잔상
    if (u > e.hit - .4 && u < e.hit) { for (let k = 1; k <= 5; k++) { const p = SIM[Math.max(0, st.f - k * 2)].P; c.save(); c.globalAlpha = .18 * (6 - k) / 5; c.fillStyle = C.pros; rrect(c, p.x - 95, p.y - 110, 190, 220, 16); c.fill(); c.restore(); } }
    if (e.style === 'doc' || e.style === 'probe') for (let i = 0; i < e.n; i++) {   // 기소장 다발이 함께 날아든다
      const k = seg(u, e.hit - .4 + i * .06, e.hit + i * .06); if (k > 0 && k < 1) {
        const p0 = SIM[Math.max(0, st.f - Math.round((u - (e.hit - .4)) * FPS))].P, x = lerp(p0.x, S.x + (i - 1) * 40, eio(k)), y = lerp(p0.y - 60 + i * 40, S.y + (i - 1) * 50, k) - Math.sin(k * Math.PI) * 140;
        c.save(); c.translate(x, y); c.rotate(-k * 7 + i); rrect(c, -36, -46, 72, 92, 6); c.fillStyle = '#f4f4f4'; c.fill(); c.fillStyle = C.pros; c.fillRect(-36, -46, 72, 18);
        text(c, e.style === 'probe' ? '수사' : '기소', 0, 8, { display: false, size: 22, weight: 900, color: '#222' }); c.restore(); }
      burst(c, S.x + (i - 1) * 40, S.y + (i - 1) * 50, seg(u, e.hit + i * .06, e.hit + .35 + i * .06), '#ffd2c8', 14, 170, 10 + i);
    }
    if (e.style === 'probe' && u > .1 && u < e.hit + .3) { const a = 1 - seg(u, e.hit, e.hit + .3); c.save(); c.globalAlpha = .3 * a; c.fillStyle = C.pros;
      c.beginPath(); c.moveTo(P.x, P.y); c.lineTo(S.x - 30, S.y - 160); c.lineTo(S.x + 30, S.y + 160); c.closePath(); c.fill(); c.restore();
      const mx = S.x + Math.sin(u * 12) * 60, my = S.y + Math.cos(u * 9) * 50; c.save(); c.globalAlpha = a; c.lineWidth = 12; c.strokeStyle = C.pros; c.beginPath(); c.arc(mx, my, 60, 0, 7); c.stroke(); c.beginPath(); c.moveTo(mx + 42, my + 42); c.lineTo(mx + 100, my + 100); c.stroke(); c.restore(); }
    if (e.style === 'aides') for (let i = 0; i < 2; i++) {   // 측근 두 명이 끌려간다
      const ang = st.t * 4 + i * Math.PI, pull = eio(seg(u, e.hit, e.hit + .5)), ox = S.x + Math.cos(ang) * 150, oy = S.y + Math.sin(ang) * 110;
      const ax = lerp(ox, P.x + (i ? 60 : -60), pull), ay = lerp(oy, P.y + 90, pull);
      c.save(); c.globalAlpha = 1 - seg(u, e.hit + .5, e.hit + .8); c.fillStyle = '#6b7a99'; c.beginPath(); c.arc(ax, ay, 34, 0, 7); c.fill(); c.lineWidth = 4; c.strokeStyle = '#fff'; c.stroke();
      text(c, e.aides[i], ax, ay + 54, { display: false, size: 24, weight: 900, stroke: '#000', lw: 5 });
      if (u > e.hit - .3) { c.strokeStyle = C.pros; c.lineWidth = 7; c.setLineDash([16, 10]); c.beginPath(); c.moveTo(P.x, P.y); c.lineTo(ax, ay); c.stroke(); } c.restore(); }
  },
  over(c, st, u) { const e = st.e, S = S_(st), P = P_(st); attackLabel(c, st, P.x, P.y - 180, seg(u, .02, .2), C.pros); floatNum(c, S.x - 100, S.y - 150, String(e.sov), C.bad, seg(u, e.hit, e.hit + .8)); },
  sovHit: (st, u) => 1 - seg(u, st.e.hit, st.e.hit + .25),
};
E.judge = {
  over(c, st, u) {
    const e = st.e, good = e.verdict === 'good', col = good ? C.good : C.bad, gx = st.sim.gx, gy = (S_(st).y + P_(st).y) / 2;
    const dk = seg(u, .1, e.hit), y = lerp(ARENA.y - 200, gy - 60, ei(dk));
    // 하늘에서 내려오는 의사봉 (어느 진영의 공격도 아닌 중립 판정)
    c.save(); c.translate(gx, y); c.rotate(u < e.hit ? -.5 + .5 * dk : 0); c.globalAlpha = 1 - seg(u, 1.0, e.dur);
    c.fillStyle = '#c8a46a'; c.fillRect(-14, -10, 28, 170); c.fillStyle = '#efe0bd'; rrect(c, -90, -70, 180, 80, 14); c.fill(); c.lineWidth = 4; c.strokeStyle = '#7b5a2b'; c.stroke(); c.restore();
    ring(c, gx, gy, seg(u, e.hit, e.hit + .5), '#fff', 20, 420, 14, .4); burst(c, gx, gy, seg(u, e.hit, e.hit + .4), '#fff', 16, 200, 31);
    attackLabel(c, st, gx, ARENA.y + 200, seg(u, .02, .2), C.judge);
    stampBox(c, gx, gy + 120, '판정', col, seg(u, e.hit, e.hit + .25), 40, -.08);
    floatNum(c, S_(st).x - 100, S_(st).y - 150, (e.sov > 0 ? '+' : '') + e.sov, e.sov > 0 ? C.good : C.bad, seg(u, e.hit, e.hit + .9));
    if (!good) { vignette(c, 'rgba(255,0,0,1)', .55 * (.6 + .4 * Math.sin(u * 20)) * seg(u, e.hit, e.hit + .2)); }
  },
  sovHit: (st, u) => st.e.verdict === 'bad' ? 1 - seg(u, st.e.hit, st.e.hit + .3) : 0,
};
E.erase = {
  under(c, st, u) { const e = st.e, P = P_(st), D = st.D; if (u > e.hit - .38 && u < e.hit) { c.save(); c.globalAlpha = .5; c.strokeStyle = C.drumHi; c.lineWidth = 50; c.lineCap = 'round'; c.beginPath(); c.moveTo(S_(st).x, S_(st).y); c.lineTo(D.x, D.y); c.stroke(); c.restore(); }
    ring(c, P.x, P.y, seg(u, e.hit, e.hit + .6), C.drumHi, 60, 420, 22); burst(c, P.x, P.y, seg(u, e.hit, e.hit + .4), '#cfe0ff', 18, 220, 41);
    if (u > e.hit) stampBox(c, P.x, P.y + 160, '수사권 제한', C.sov, seg(u, e.hit, e.hit + .3), 40, .05); },
  over(c, st, u) { const S = S_(st); attackLabel(c, st, S.x, S.y - 210, seg(u, .02, .2), C.sov); floatNum(c, P_(st).x, P_(st).y - 150, String(st.e.pros), C.sov, seg(u, st.e.hit, st.e.hit + .8)); },
  prosHit: (st, u) => 1 - seg(u, st.e.hit, st.e.hit + .3),
};
E.classchange = {
  under(c, st, u) { const S = S_(st); ring(c, S.x, S.y, seg(u, .3, 1.0), C.gold, 80, 520, 16); ring(c, S.x, S.y, seg(u, .4, 1.1), '#fff', 60, 380, 10); },
  over(c, st, u) { const S = S_(st); attackLabel(c, st, S.x, S.y - 220, seg(u, .02, .2), C.gold); text(c, 'CLASS CHANGE', 540, ARENA.y + ARENA.h - 70, { size: 64, color: C.gold, stroke: '#000', lw: 9, alpha: seg(u, .3, .45) * (1 - seg(u, 1.6, 2)) }); },
};
E.glint = {
  under(c, st, u) {
    const S = S_(st), P = P_(st), s = sovSize(st.lv), k = seg(u, .15, .55);
    for (const p of LENS) { const x = S.x - s / 2 + p[0] / 1254 * s, y = S.y - s / 2 + p[1] / 1254 * s; if (k > 0 && k < 1) { const a = Math.sin(k * Math.PI);
      c.save(); c.globalAlpha = a; c.fillStyle = '#fff'; c.shadowColor = '#bfe0ff'; c.shadowBlur = 40; c.beginPath(); c.ellipse(x, y, 150 * a, 8, 0, 0, 7); c.fill(); c.beginPath(); c.ellipse(x, y, 8, 100 * a, 0, 0, 7); c.fill(); c.restore(); } }
    const bk = seg(u, .5, st.e.hit); if (bk > 0 && u < st.e.hit + .3) { c.save(); c.globalAlpha = .6 * (1 - seg(u, st.e.hit, st.e.hit + .3)); c.strokeStyle = '#dff0ff'; c.lineWidth = 16; c.shadowColor = C.sov; c.shadowBlur = 30; c.beginPath(); c.moveTo(S.x, S.y - 40); c.lineTo(lerp(S.x, P.x, bk), lerp(S.y - 40, P.y, bk)); c.stroke(); c.restore(); }
    const r = seg(u, st.e.hit, st.e.hit + .4);   // 16명 실루엣 공개
    for (let i = 0; i < 16; i++) { const a = clamp(r * 16 - i) * (1 - seg(u, 1.15, 1.4)); if (a <= 0) continue; const ang = i / 16 * 6.283, gx = P.x + Math.cos(ang) * 190, gy = P.y + Math.sin(ang) * 160;
      c.save(); c.globalAlpha = a; c.fillStyle = '#e8edf7'; c.beginPath(); c.arc(gx, gy - 12, 14, 0, 7); c.fill(); rrect(c, gx - 20, gy + 4, 40, 28, 12); c.fill(); c.restore(); }
  },
  over(c, st, u) { const S = S_(st); attackLabel(c, st, S.x, S.y - 210, seg(u, .02, .2), C.sov); floatNum(c, P_(st).x, P_(st).y - 150, String(st.e.pros), C.sov, seg(u, st.e.hit, st.e.hit + .8)); },
  prosHit: (st, u) => 1 - seg(u, st.e.hit, st.e.hit + .25),
};
E.shield = {
  under(c, st, u) {
    const S = S_(st), k = eo(seg(u, .1, .45)), a = 1 - seg(u, 1.0, 1.4), rx = 220 * k, hh = 320 * k;
    if (k > 0) { c.save(); c.globalAlpha = a * .9; const g = c.createLinearGradient(S.x - rx, 0, S.x + rx, 0); g.addColorStop(0, 'rgba(31,79,224,.55)'); g.addColorStop(.5, 'rgba(92,139,255,.15)'); g.addColorStop(1, 'rgba(31,79,224,.55)');
      c.fillStyle = g; c.fillRect(S.x - rx, S.y - hh / 2, rx * 2, hh); c.strokeStyle = '#9cc0ff'; c.lineWidth = 5;
      for (const yy of [-hh / 2, -hh / 6, hh / 6, hh / 2]) { c.beginPath(); c.ellipse(S.x, S.y + yy, rx, rx * .22, 0, 0, 7); c.stroke(); } c.restore(); }
    ring(c, S.x, S.y, seg(u, st.e.hit, st.e.hit + .6), '#9cc0ff', 100, 520, 16);
  },
  over(c, st, u) { const S = S_(st); attackLabel(c, st, S.x, S.y - 220, seg(u, .02, .2), C.sov); floatNum(c, S.x - 100, S.y - 150, '+' + st.e.sov, C.good, seg(u, st.e.hit, st.e.hit + .9)); },
};
E.stamp = {
  under(c, st, u) {
    const e = st.e, P = P_(st);
    if (e.n === 1) { ring(c, P.x, P.y, seg(u, e.hit, e.hit + .6), C.gold, 60, 420, 18, .5); burst(c, P.x, P.y, seg(u, e.hit, e.hit + .4), C.gold, 20, 260, 40); stampBox(c, P.x, P.y + 40, e.stampText, C.gold, seg(u, e.hit, e.hit + .3), 80, -.12); }
    else [.35, .5, .65, .8].forEach((h, i) => { ring(c, P.x, P.y, seg(u, h, h + .45), C.gold, 30, 220, 10, .5); stampBox(c, P.x + [-60, 60, -60, 60][i], P.y + [-50, -50, 50, 50][i], e.stampText, C.gold, seg(u, h, h + .2), 30, -.1 + i * .07); });
  },
  over(c, st, u) { const S = S_(st); attackLabel(c, st, S.x, S.y - 220, seg(u, .02, .2), C.sov); floatNum(c, P_(st).x, P_(st).y - 160, String(st.e.pros), C.gold, seg(u, st.e.hit, st.e.hit + .8)); },
  prosHit: (st, u) => st.e.n === 1 ? 1 - seg(u, st.e.hit, st.e.hit + .3) : (u > .35 && u < .95 ? .6 : 0),
};
E.president = {
  under(c, st, u) {
    const S = S_(st), P = P_(st), k = seg(u, .2, 1.2);
    if (u > .2) { rays(c, S.x, S.y, st.t * .25, 'rgba(92,139,255,1)', 18, .12 * k); rays(c, S.x, S.y, -st.t * .18, 'rgba(226,176,74,1)', 12, .08 * k); }
    ring(c, S.x, S.y, seg(u, .2, 1.0), '#fff', 60, 800, 22); ring(c, S.x, S.y, seg(u, 1.2, 1.9), C.gold, 80, 600, 16);
    const lk = seg(u, 4.2, 4.5);   // 락온
    if (lk > 0) { c.save(); c.globalAlpha = lk; c.strokeStyle = C.bad; c.lineWidth = 8; const R = lerp(240, 160, eo(lk));
      c.beginPath(); c.arc(P.x, P.y, R, 0, 7); c.stroke(); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + u; c.beginPath(); c.moveTo(P.x + Math.cos(a) * (R - 30), P.y + Math.sin(a) * (R - 30)); c.lineTo(P.x + Math.cos(a) * (R + 40), P.y + Math.sin(a) * (R + 40)); c.stroke(); } c.restore(); }
  },
  over(c, st, u) {
    if (u < .2) { c.save(); c.globalAlpha = .7 * seg(u, 0, .15); c.fillStyle = '#000'; c.fillRect(0, 0, W, H); c.restore(); }
    const S = S_(st), bo = seg(u, 2.0, 2.3);
    if (u > .3 && u < 2.3) { text(c, 'CLASS CHANGE', 540 + (1 - eo(seg(u, .3, .55))) * 700, ARENA.y + 90, { size: 100, color: C.gold, stroke: '#000', lw: 12, alpha: 1 - bo, shadow: C.gold, blur: 30 }); }
    attackLabel(c, st, 540, ARENA.y + ARENA.h - 120, seg(u, .4, .6) * (1 - seg(u, 2.0, 2.3)), C.gold);
    floatNum(c, S.x - 110, S.y - 170, '+' + (st.e.sovTo - st.e.sov0), C.gold, seg(u, 1.4, 2.4));
    if (u > 2.2) {   // 새 권한 해금
      const pk = seg(u, 2.2, 2.4), out = seg(u, 4.0, 4.3), x = 560, y0 = 450;
      c.save(); c.globalAlpha = pk * (1 - out); rrect(c, x, y0, 440, 420, 18); c.fillStyle = 'rgba(8,12,28,.9)'; c.fill(); c.lineWidth = 4; c.strokeStyle = C.gold; c.stroke(); c.restore();
      text(c, '새 권한 해금', x + 220, y0 + 48, { size: 40, color: C.gold, alpha: pk * (1 - out) });
      st.e.powers.forEach((p, i) => { const a = seg(u, 2.3 + i * .32, 2.45 + i * .32) * (1 - out); if (a <= 0) return;
        text(c, '✓', x + 36, y0 + 112 + i * 64, { display: false, size: 32, weight: 900, color: C.good, alpha: a });
        text(c, p, x + 66 + (1 - a) * 40, y0 + 112 + i * 64, { align: 'left', display: false, size: 30, weight: 800, alpha: a }); });
    }
    const P = P_(st); if (u > 4.2) text(c, '위압감 ' + st.e.pros, P.x, P.y - 200 - 50 * eo(seg(u, 4.2, 4.9)), { size: 46, color: C.bad, stroke: '#000', lw: 7, alpha: 1 - seg(u, 4.7, 5.0) });
  },
  sovHit: (st, u) => 1 - seg(u, .2, .5),
};
E.freeze = {
  over(c, st, u) {
    const fk = st.sim.frozen ? 1 : 0;
    if (fk) { c.save(); c.globalAlpha = .25; c.fillStyle = '#9fd0ff'; c.fillRect(ARENA.x, ARENA.y, ARENA.w, ARENA.h); c.restore(); }
    for (let i = 0; i < 5; i++) {   // 형사재판 5개가 차례로 멈춘다
      const x = 160 + i * 190, y = ARENA.y + ARENA.h - 150, a = seg(u, .05 + i * .06, .25 + i * .06) * (1 - seg(u, 1.6, 1.9)), fz = seg(u, .5 + i * .1, .7 + i * .1);
      if (a <= 0) continue; c.save(); c.globalAlpha = a; rrect(c, x - 70, y - 80, 140, 160, 14); c.fillStyle = fz > 0 ? `rgba(${lerp(40, 170, fz)},${lerp(48, 210, fz)},${lerp(70, 235, fz)},.92)` : '#2a3350'; c.fill();
      c.strokeStyle = '#fff'; c.lineWidth = 3; c.stroke(); text(c, '재판', x, y - 35, { display: false, size: 26, weight: 900, color: fz > .5 ? '#123' : '#fff' }); text(c, String(i + 1), x, y + 15, { size: 52, color: fz > .5 ? '#123' : '#fff' }); c.restore();
      if (fz > 0) stampBox(c, x, y + 85, '중단', C.judge, fz * (1 - seg(u, 1.6, 1.9)), 30, -.1);
    }
    attackLabel(c, st, 540, ARENA.y + 200, seg(u, .02, .2), C.judge);
    text(c, st.e.note, 540, ARENA.y + 330, { display: false, size: 32, weight: 900, color: C.gold, stroke: '#000', lw: 6, alpha: seg(u, 1.0, 1.2) * (1 - seg(u, 1.7, 1.9)) });
  },
};
E.decree = {
  over(c, st, u) {
    const k = eo(seg(u, .15, .6)), w = 820 * k, x = 540, y = 760;
    if (k > 0) { c.save(); c.globalAlpha = 1 - seg(u, 2.4, 2.8); c.fillStyle = 'rgba(14,26,70,.93)'; rrect(c, x - w / 2, y - 170, w, 340, 10); c.fill(); c.lineWidth = 6; c.strokeStyle = C.gold; c.stroke();
      c.fillStyle = C.gold; rrect(c, x - w / 2 - 22, y - 190, 30, 380, 14); c.fill(); rrect(c, x + w / 2 - 8, y - 190, 30, 380, 14); c.fill(); c.restore();
      text(c, `칙령 · ${st.e.date} · ${st.e.actor}`, x, y - 110, { size: 36, color: C.gold, alpha: seg(u, .5, .7) * (1 - seg(u, 2.4, 2.8)) });
      const sk = seg(u, .9, 1.1); if (sk > 0) { const sc = lerp(2.2, 1, back(sk)); c.save(); c.translate(x, y); c.scale(sc, sc); text(c, st.e.decree, 0, 0, { size: 110, color: '#fff', stroke: '#000', lw: 10, shadow: C.drumHi, blur: 30, alpha: clamp(sk * 3) * (1 - seg(u, 2.4, 2.8)) }); c.restore(); }
      text(c, st.e.desc, x, y + 100, { display: false, size: 32, weight: 900, color: '#fff', alpha: seg(u, 1.1, 1.3) * (1 - seg(u, 2.4, 2.8)) });
      for (let i = 0; i < 5; i++) { const ek = seg(u, 1.3 + i * .18, 2.2 + i * .18); if (ek > 0 && ek < 1) { c.save(); c.translate(x, y); c.scale(1 + ek * 3, 1 + ek * 3); text(c, st.e.decree, 0, 0, { size: 110, color: C.drumHi, alpha: (1 - ek) * .5 }); c.restore(); } } }
    const P = P_(st); floatNum(c, P.x, P.y - 150, String(st.e.pros), C.drumHi, seg(u, 1.0, 1.8));
  },
  prosHit: (st, u) => 1 - seg(u, 1.0, 1.4),
};
E.hypernova = {
  takeover: u => u < 4.2,
  full(c, st, u) {
    const t = st.t, f = Math.floor(u * FPS);
    if (u < 2.5) {   // 드럼통 클로즈업 → 봉인 3단 해제 → 별의 탄생과 수축
      const zk = eio(seg(u, 0, .6)), s = lerp(DRUM_S, 820, zk), dx = lerp(st.D.x, 540, zk), dy = lerp(st.D.y, 1000, zk), dark = seg(u, 1.2, 1.4);
      c.fillStyle = C.void; c.fillRect(0, 0, W, H); rays(c, 540, 950, t * .2, 'rgba(31,79,224,1)', 16, .15 * (1 - dark));
      drawImg(c, IMG.drum, dx, dy, s, { filter: 'drop-shadow(0 0 30px rgba(92,139,255,.9))' }); const d = { x: dx, y: dy, s };
      sealGlow(c, d, seg(u, .4, .6) * (1 - seg(u, 1.4, 1.6)), 'HYPERNOVA', true);
      const sx = d.x - d.s / 2 + SEAL_BIG[0] / 1254 * d.s, sy = d.y - d.s / 2 + SEAL_BIG[1] / 1254 * d.s, clicks = (u > .6) + (u > .9) + (u > 1.2);
      if (u > .5 && u < 1.4) { c.save(); c.translate(sx, sy); c.rotate(clicks * .8); c.strokeStyle = '#fff'; c.lineWidth = 6; for (let i = 0; i < 4; i++) { c.rotate(1.57); c.beginPath(); c.moveTo(18, 0); c.lineTo(48, 0); c.stroke(); } c.restore(); }
      if (u > .6 && u < 1.3) text(c, ['', '딸', '딸깍', '딸깍 딱'][clicks], 540, 560, { size: 90, color: C.gold, stroke: '#000', lw: 10 });
      if (dark > 0) { c.fillStyle = `rgba(0,0,0,${.75 * dark})`; c.fillRect(0, 0, W, H); }
      const rk = seg(u, 1.4, 2.2), ck = seg(u, 2.2, 2.5);
      if (rk > 0) { const r = lerp(20, 190, eo(rk)) * lerp(1, .16, ei(ck)), cx = lerp(sx, 540, eo(rk)), cy = lerp(sy, 760, eo(rk));
        const g = c.createRadialGradient(cx, cy, 0, cx, cy, r * 2.4); g.addColorStop(0, '#fff'); g.addColorStop(.35, ck > 0 ? '#6fa0ff' : '#fff6d8'); g.addColorStop(1, 'rgba(92,139,255,0)');
        c.fillStyle = g; c.beginPath(); c.arc(cx, cy, r * 2.4, 0, 7); c.fill(); if (ck > 0) speedLines(c, cx, cy, t, 'rgba(180,210,255,.7)', 60, 8, lerp(500, 60, ck)); }
      text(c, 'HYPERNOVA UNCORK', 540, 470, { size: 70, color: '#fff', stroke: C.drum, lw: 10, alpha: seg(u, 1.4, 1.6) });
      text(c, `${st.e.date} · ${st.e.actor} · ${st.e.skill}`, 540, 1180, { size: 44, color: C.gold, stroke: '#000', lw: 8, alpha: seg(u, .2, .4) * (1 - seg(u, 1.2, 1.4)) });
      return;
    }
    const cut = Math.floor((f - 75) / 3) % 5, cx = 540, cy = 760;   // 폭발 몽타주: 3프레임마다 하드컷
    if (cut === 0) { c.fillStyle = '#000'; c.fillRect(0, 0, W, H); speedLines(c, cx, cy, t, '#fff', 110, 11, 120); }
    else if (cut === 1) { c.fillStyle = C.drum; c.fillRect(0, 0, W, H); rays(c, cx, cy, t * 2, C.gold, 20, .7); }
    else if (cut === 2) { c.fillStyle = '#fff'; c.fillRect(0, 0, W, H); for (let i = 0; i < 9; i++) { c.strokeStyle = i % 2 ? C.drum : '#0b1020'; c.lineWidth = 40; c.beginPath(); c.arc(cx, cy, 40 + i * 120 + (u * 400 % 120), 0, 7); c.stroke(); } }
    else if (cut === 3) { c.fillStyle = '#05060A'; c.fillRect(0, 0, W, H); const g = c.createLinearGradient(cx - 160, 0, cx + 160, 0); g.addColorStop(0, 'rgba(92,139,255,0)'); g.addColorStop(.5, '#fff'); g.addColorStop(1, 'rgba(92,139,255,0)'); c.fillStyle = g; c.fillRect(cx - 160, 0, 320, H);
      c.strokeStyle = '#9cc0ff'; c.lineWidth = 12; for (let i = 0; i < 4; i++) { c.beginPath(); c.ellipse(cx, cy, 200 + i * 160 + u * 300 % 160, (200 + i * 160) * .25, 0, 0, 7); c.stroke(); } }
    else { c.fillStyle = C.drum; c.fillRect(0, 0, W, H); drawImg(c, IMG.bars, cx, cy, 560, { filter: 'brightness(0) invert(1)', alpha: .9 }); speedLines(c, cx, cy, t, 'rgba(255,255,255,.6)', 50, 12, 330); }
    const jk = seg(u, 2.5, 3.4); c.save(); c.globalAlpha = .85 * (1 - seg(u, 3.6, 4.2)); c.fillStyle = '#fff'; c.fillRect(cx - 30 - 30 * jk, 0, 60 + 60 * jk, H); c.restore();
    const ak = seg(u, 3.0, 3.1) * (1 - seg(u, 4.0, 4.2));
    text(c, '검찰청 폐지!', cx, cy - 200, { size: 96, color: '#fff', stroke: '#000', lw: 12, alpha: ak });
    text(c, '0', cx, cy, { size: 260, color: C.bad, stroke: '#fff', lw: 14, alpha: ak });
    text(c, `${st.e.date} · ${st.e.desc}`, cx, cy + 190, { display: false, size: 38, weight: 900, color: '#fff', stroke: '#000', lw: 8, alpha: ak });
  },
  under(c, st, u) {
    if (u < 4.2) return;   // 여파: 로고가 공소청 / 중수청으로 갈라짐
    const k = eo(seg(u, 4.3, 5.0)), w = 300, ih = w * IMG.bars.height / IMG.bars.width, x = 790, y = 820;
    for (const [a, b, dir, nm, sub] of [[0, .4, -1, '공소청', '기소·공소유지'], [.4, 1, 1, '중수청', '중대범죄 수사']]) {
      const sx = a * IMG.bars.width, sw = (b - a) * IMG.bars.width, ox = dir * 60 * k;
      c.save(); c.filter = 'grayscale(.6) brightness(.9)'; c.translate(x + ox + (a + b - 1) * w / 2, y); c.rotate(dir * .08 * k); c.drawImage(IMG.bars, sx, 0, sw, IMG.bars.height, -(b - a) * w / 2, -ih / 2, (b - a) * w, ih); c.restore();
      text(c, nm, x + ox + (a + b - 1) * w / 2, y + ih / 2 + 60, { size: 44, color: '#fff', stroke: '#000', lw: 7, alpha: k });
      text(c, sub, x + ox + (a + b - 1) * w / 2, y + ih / 2 + 105, { display: false, size: 24, weight: 800, color: 'rgba(255,255,255,.85)', alpha: k });
    }
    c.save(); c.globalAlpha = seg(u, 4.5, 4.8) * .8; c.fillStyle = '#000'; c.fillRect(ARENA.x + 2, 425, ARENA.w - 4, 140); c.restore();
    text(c, '검찰청  1948 – 2026', 540, 470, { size: 60, color: '#fff', stroke: '#000', lw: 8, alpha: seg(u, 4.5, 4.8) });
    text(c, '78년 · 조직 폐지', 540, 535, { size: 40, color: C.bad, stroke: '#000', lw: 6, alpha: seg(u, 4.6, 4.9) });
    text(c, st.e.note, 540, ARENA.y + ARENA.h - 50, { display: false, size: 28, weight: 900, color: C.gold, stroke: '#000', lw: 5, alpha: seg(u, 5.0, 5.2) });
  },
};
E.hydrogen = {
  under(c, st, u) {
    const D = st.D, s = DRUM_S * (1 + st.lv * .04), sx = D.x - s / 2 + SEAL_SMALL[0] / 1254 * s, sy = D.y - s / 2 + SEAL_SMALL[1] / 1254 * s;
    const ck = seg(u, .1, .55), bk = seg(u, 2.1, 2.35), cy = bk > 0 ? lerp(sy - 300, sy, ei(bk)) : sy - Math.sin(ck * Math.PI / 2) * 300;   // 마개가 튕겨 올라갔다 돌아옴
    c.save(); c.translate(sx, cy); c.scale(Math.cos(u * 30), 1); c.fillStyle = C.gold; c.beginPath(); c.arc(0, 0, 16, 0, 7); c.fill(); c.restore();
    const pk = seg(u, .55, 1.0), a = 1 - seg(u, 2.2, 2.8), top = 560;
    if (pk > 0) { c.save(); c.globalAlpha = a; const bw = lerp(20, 120, eo(pk)), g = c.createLinearGradient(sx - bw, 0, sx + bw, 0); g.addColorStop(0, 'rgba(92,139,255,0)'); g.addColorStop(.5, '#e8f0ff'); g.addColorStop(1, 'rgba(92,139,255,0)');
      c.fillStyle = g; const yy = lerp(sy, top, eo(pk)); c.fillRect(sx - bw, yy, bw * 2, sy - yy); c.restore();
      const mk = eo(seg(u, .7, 1.6)), r = rng(77); c.save(); c.globalAlpha = a;
      for (let i = 0; i < 40; i++) { const px = sx + (r() - .5) * 560 * mk, py = top + (r() - .5) * 200 * mk, pr = (40 + r() * 70) * mk;
        const g2 = c.createRadialGradient(px, py, 0, px, py, pr); g2.addColorStop(0, i % 3 ? '#cfe0ff' : '#fff'); g2.addColorStop(1, 'rgba(31,79,224,0)'); c.fillStyle = g2; c.beginPath(); c.arc(px, py, pr, 0, 7); c.fill(); }
      c.strokeStyle = `rgba(255,255,255,${.6 * mk})`; c.lineWidth = 6; c.beginPath(); c.ellipse(sx, top - 80, 280 * mk, 50 * mk, 0, 0, 7); c.stroke(); c.beginPath(); c.ellipse(sx, top + 80, 280 * mk, 50 * mk, 0, 0, 7); c.stroke(); c.restore(); }
  },
  over(c, st, u) { attackLabel(c, st, 600, ARENA.y + ARENA.h - 230, seg(u, .7, .9), C.gold); text(c, st.e.note, 600, ARENA.y + ARENA.h - 60, { display: false, size: 28, weight: 900, color: C.gold, stroke: '#000', lw: 5, alpha: seg(u, 1.2, 1.4) }); },
};
E.wins = {
  takeover: u => u < 1.5,
  full(c, st, u) {
    const f = Math.floor(u * FPS), cut = Math.floor(f / 5) % 4, t = st.t;
    if (cut === 0) { c.fillStyle = C.drum; c.fillRect(0, 0, W, H); rays(c, 540, 760, t, C.gold, 22, .6); }
    else if (cut === 1) { c.fillStyle = '#000'; c.fillRect(0, 0, W, H); speedLines(c, 540, 760, t, '#fff', 100, 21, 200); }
    else if (cut === 2) { c.fillStyle = '#fff'; c.fillRect(0, 0, W, H); speedLines(c, 540, 760, t, C.drum, 90, 22, 260); }
    else { drawBG(c, t, st); rays(c, 540, 760, -t, 'rgba(92,139,255,1)', 16, .4); }
    drawSov(c, st, { x: 540, y: 640, scale: 1.3, rot: 0 });
  },
  over(c, st, u) {
    const k = seg(u, .05, .2), sc = lerp(1.7, 1, back(k));
    c.save(); c.translate(540, 900); c.scale(sc, sc);
    text(c, M.champion.name, 0, 0, { size: 120, color: C.sov, stroke: '#fff', lw: 14, alpha: clamp(k * 3) }); text(c, M.champion.name, 0, 0, { size: 120, color: C.sov, stroke: '#000', lw: 5, alpha: clamp(k * 3) });
    text(c, 'WINS!', 0, 130, { size: 150, color: '#fff', stroke: '#000', lw: 14, alpha: clamp(k * 3) }); c.restore();
  },
};
E.disclaimer = {
  over(c, st, u) {
    const k = seg(u, 0, .3); c.save(); c.globalAlpha = k; rrect(c, 60, 430, 960, 680, 24); c.fillStyle = 'rgba(8,10,20,.94)'; c.fill(); c.lineWidth = 3; c.strokeStyle = 'rgba(255,255,255,.4)'; c.stroke(); c.restore();
    text(c, '알립니다', 540, 500, { size: 54, color: C.gold, alpha: k });
    st.e.lines.forEach((l, i) => text(c, '·  ' + l, 100, 600 + i * 76, { align: 'left', display: false, size: 27, weight: 700, color: 'rgba(255,255,255,.9)', alpha: seg(u, .2 + i * .08, .4 + i * .08) }));
    text(c, '실제 사건 연표(사용자 제공)를 게임 형식으로 압축한 풍자 영상', 540, 1070, { display: false, size: 24, weight: 700, color: 'rgba(255,255,255,.55)', alpha: k });
  },
};

// ---------- 프레임 ----------
function drawScene(c, f) {
  const st = state(f), e = st.e, u = st.u, R = E[e.type] || {};
  drawBG(c, st.t, st);
  if (R.takeover && R.takeover(u)) R.full(c, st, u);
  else {
    drawArena(c, st);
    const S = S_(st), P = P_(st), ph = R.prosHit ? R.prosHit(st, u) : 0, sh = R.sovHit ? R.sovHit(st, u) : 0;
    drawTrail(c, st);
    if (!st.D.front) drawDrumAt(c, st, st.D);
    drawPros(c, st, { hitFlash: ph > 0 && ph < 1 ? ph : 0 });
    drawSov(c, st, { hitFlash: sh > 0 && sh < 1 ? sh : 0 });
    const [cl, br] = chainState(st); drawChain(c, S.x, S.y, st.t, cl, br);
    if (st.D.front) drawDrumAt(c, st, st.D);
    if (R.under) R.under(c, st, u);
    if (!st.prosGone) badge(c, P.x, P.y - 145, st.pros, 'pros', { lock: st.isPres });
    if (!(e.type === 'wins' || e.type === 'disclaimer')) badge(c, S.x - sovSize(st.lv) * .38, S.y - sovSize(st.lv) * .36, st.sov, 'sov', { gold: st.isPres });
  }
  drawHeader(c, st); drawHUD(c, st);
  if (R.over) R.over(c, st, u);
  const pres = EV.find(x => x.type === 'president'), dis = EV.find(x => x.type === 'disclaimer');
  letterbox(c, st.t < dis.start ? seg(st.t - pres.start, .3, .55) : 1 - seg(st.t - dis.start, 0, .4), st.t);
}
function drawFrame(f) {
  const t = f / FPS, fs = fxState(t);
  sctx.setTransform(1, 0, 0, 1, 0, 0); sctx.globalAlpha = 1; sctx.globalCompositeOperation = 'source-over'; sctx.filter = 'none';
  drawScene(sctx, f);
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = 'source-over'; ctx.fillStyle = C.void; ctx.fillRect(0, 0, W, H);
  ctx.translate(W / 2 + fs.sx, H / 2 + fs.sy); ctx.rotate(fs.rot); const z = 1 + (Math.abs(fs.sx) + Math.abs(fs.sy)) / 900; ctx.scale(z, z); ctx.translate(-W / 2, -H / 2);
  if (fs.rgb > .5) {
    for (const [cc, col] of [[t1ctx, '#f00'], [t2ctx, '#0ff']]) { cc.globalCompositeOperation = 'source-over'; cc.drawImage(S, 0, 0); cc.globalCompositeOperation = 'multiply'; cc.fillStyle = col; cc.fillRect(0, 0, W, H); }
    ctx.drawImage(T1, -fs.rgb, 0); ctx.globalCompositeOperation = 'lighter'; ctx.drawImage(T2, fs.rgb, 0); ctx.globalCompositeOperation = 'source-over';
  } else ctx.drawImage(S, 0, 0);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  if (fs.neg) { ctx.globalCompositeOperation = 'difference'; ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, H); ctx.globalCompositeOperation = 'source-over'; }
  if (fs.flash > 0) { ctx.fillStyle = `rgba(255,255,255,${clamp(fs.flash)})`; ctx.fillRect(0, 0, W, H); }
}

// ---------- 초기화 / 내보내기 ----------
async function init(match, assets, fonts) {
  cv = document.getElementById('c'); cv.width = W; cv.height = H; ctx = cv.getContext('2d');
  const mk = () => { const x = document.createElement('canvas'); x.width = W; x.height = H; return x; };
  S = mk(); sctx = S.getContext('2d'); T1 = mk(); t1ctx = T1.getContext('2d'); T2 = mk(); t2ctx = T2.getContext('2d');
  const load = src => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; });
  for (const [k, v] of Object.entries(assets)) IMG[k] = await load(v);
  for (const [fam, src] of [['BlackHan', fonts.display], ['NotoKR', fonts.body]]) { const ff = new FontFace(fam, `url("${src}")`); await ff.load(); document.fonts.add(ff); }
  await document.fonts.ready; build(match); simulate(); buildFX();
  return { total: TOTAL, frames: Math.ceil(TOTAL * FPS) };
}
function frameJPEG(f, q = .93) { drawFrame(f); return cv.toDataURL('image/jpeg', q); }
function cues() { return { events: EV.map(e => ({ type: e.type, start: e.start, dur: e.dur, hit: e.hit, n: e.n || 1, style: e.style || '', verdict: e.verdict || '' })), levels: LV.slice(1).map(([s, l]) => ({ t: s, lv: l })) }; }
window.BATTLE = { init, drawFrame, frameJPEG, cues };
