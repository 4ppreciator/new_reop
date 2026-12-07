// 청통대제 배틀 렌더러 v3: 미니멀 토큰 배틀 + 카메라 연출.
// 원형 토큰 두 개가 정사각 아레나에서 물리 시뮬레이션으로 움직이고, 탄막·빔으로 싸운다.
// 카메라(추적, 펀치 줌, 하이퍼 줌, 팬)는 시뮬레이션 뒤에 프레임마다 미리 계산한다. 모든 값은 프레임 번호의 함수.
'use strict';
const W = 1080, H = 1920, FPS = 30;
const C = { sov: '#4DB2FF', pros: '#FF5A3C', drum: '#1F4FE0', drumHi: '#5C8BFF', gold: '#F2C14E', void: '#05060A', judge: '#EDEDED', good: '#3DDC97', bad: '#FF4D4D', pink: '#FF4FD8' };
const FONT_D = '"BlackHan"', FONT_B = '"NotoKR"';
const A = { x: 60, y: 420, w: 960, h: 960 }, ACX = A.x + A.w / 2, ACY = A.y + A.h / 2;
const R_S = 95, R_P = 62;
const FACE = { cx: 530, cy: 640, r: 420 };            // 대제 이미지에서 얼굴 원 영역(1254px 기준)
const SEAL_SMALL = [470, 135], SEAL_BIG = [880, 183];

let cv, ctx, S, sctx, T1, t1ctx, T2, t2ctx, IMG = {}, M, EV = [], TOTAL = 0, SIM = [], CAM = [], LV = [];

// ---------- 유틸 ----------
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const seg = (u, a, b) => clamp((u - a) / (b - a));
const eo = t => 1 - Math.pow(1 - t, 3), ei = t => t * t * t, eio = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const back = t => { const c = 1.9; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };
function rng(seed) { let a = seed >>> 0; return () => { a += 0x6D2B79F5; let t = a; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
function font(px, d = true, w = 800) { return d ? `${px}px ${FONT_D}` : `${w} ${px}px ${FONT_B}`; }
function text(c, s, x, y, o = {}) {
  c.save(); c.font = o.font || font(o.size || 40, o.display !== false, o.weight || 800);
  c.textAlign = o.align || 'center'; c.textBaseline = 'middle'; c.globalAlpha *= (o.alpha ?? 1);
  if (o.shadow) { c.shadowColor = o.shadow; c.shadowBlur = o.blur || 20; }
  if (o.stroke) { c.lineJoin = 'round'; c.lineWidth = o.lw || 10; c.strokeStyle = o.stroke; c.strokeText(s, x, y); }
  c.fillStyle = o.color || '#fff'; c.fillText(s, x, y); c.restore();
}
function rrect(c, x, y, w, h, r) { c.beginPath(); c.roundRect(x, y, w, h, r); }
function drawImg(c, img, cx, cy, w, o = {}) {
  const h = w * img.height / img.width; c.save(); c.globalAlpha *= (o.alpha ?? 1);
  if (o.filter) c.filter = o.filter; c.translate(cx, cy); if (o.rot) c.rotate(o.rot); c.drawImage(img, -w / 2, -h / 2, w, h); c.restore();
}
function ring(c, x, y, k, col, r0, r1, lw = 10) {
  if (k <= 0 || k >= 1) return; c.save(); c.globalAlpha *= 1 - k; c.lineWidth = lw * (1 - k) + 1; c.strokeStyle = col;
  c.beginPath(); c.arc(x, y, lerp(r0, r1, eo(k)), 0, 7); c.stroke(); c.restore();
}
function burst(c, x, y, k, col, n = 14, len = 120, seed = 1) {
  if (k <= 0 || k >= 1) return; const r = rng(seed); c.save(); c.strokeStyle = col; c.lineCap = 'round';
  for (let i = 0; i < n; i++) { const a = r() * 6.283, l = len * (.5 + r() * .7); c.globalAlpha = 1 - k; c.lineWidth = 6 * (1 - k) + 1;
    c.beginPath(); c.moveTo(x + Math.cos(a) * l * eo(k) * .3, y + Math.sin(a) * l * eo(k) * .3); c.lineTo(x + Math.cos(a) * l * eo(k), y + Math.sin(a) * l * eo(k)); c.stroke(); }
  c.restore();
}
function speedLines(c, cx, cy, t, col, n = 80, seed = 3, inner = 220) {
  const r = rng(seed + Math.floor(t * 15)); c.save(); c.strokeStyle = col;
  for (let i = 0; i < n; i++) { const a = r() * 6.283, r0 = inner + r() * 160; c.lineWidth = 2 + r() * 8; c.globalAlpha = .4 + r() * .6;
    c.beginPath(); c.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0); c.lineTo(cx + Math.cos(a) * 1800, cy + Math.sin(a) * 1800); c.stroke(); }
  c.restore();
}

// ---------- 타임라인 ----------
const HIT = {
  intro: () => 2.6, attack: e => e.style === 'chain' ? .62 : .6, judge: () => .45, erase: () => .6, classchange: () => .35, glint: () => .6,
  shield: () => .45, stamp: e => e.n === 1 ? .55 : .9, president: () => .8, freeze: () => .45, decree: () => .9, hypernova: () => 2.4, hydrogen: () => .6, wins: () => 0, disclaimer: () => 0,
};
function build(match) {
  M = match; EV = []; let t = 0, sov = 100, pros = 100, title = 0, phase = 1, lim = 0;
  for (const e of match.events) {
    const ev = Object.assign({}, e, { start: t, end: t + e.dur });
    ev.sov0 = sov; ev.pros0 = pros; ev.title0 = title; ev.lim0 = lim;
    if (e.sov) sov = clamp(sov + e.sov, 0, 100); if (e.sovTo != null) sov = e.sovTo;
    if (e.pros) pros = clamp(pros + e.pros, 0, 100); if (e.prosTo != null) pros = e.prosTo;
    if (e.title != null) title = e.title; if (e.phase) phase = e.phase; ev.phase = phase;
    if (e.limitChip) lim = 1; if (e.type === 'decree') lim = 2;
    ev.sov1 = sov; ev.pros1 = pros; ev.title1 = title; ev.lim1 = lim; ev.hit = HIT[e.type](ev);
    EV.push(ev); t += e.dur;
  }
  TOTAL = t;
  const ph = p => EV.find(x => x.phase === p), at = ty => EV.find(x => x.type === ty);
  LV = [[0, 1], [ph(2).start, 2], [ph(3).start, 3], [at('president').start + .2, 4], [at('hypernova').start + 2.0, 5]];
}
function evAt(t) { for (let i = EV.length - 1; i >= 0; i--) if (t >= EV[i].start) return [EV[i], i]; return [EV[0], 0]; }
function auraLv(t) { let l = 1; for (const [s, v] of LV) if (t >= s) l = v; return l; }
function lvStart(t) { let s0 = -9; for (const [s] of LV) if (t >= s) s0 = s; return s0; }
const ofType = ty => EV.find(x => x.type === ty);

// ---------- 물리 시뮬레이션 ----------
const MOTION = {
  attack: e => ({ who: e.style === 'chain' ? 'P' : 'V' }), erase: () => ({ who: 'B' }), stamp: () => ({ who: 'D' }), glint: () => ({ who: 'B' }),
  judge: () => ({ who: 'G' }), shield: () => ({ who: 'W' }), classchange: () => ({ who: 'W' }), intro: () => ({ who: 'I', hold: [0, 2.4] }),
  president: () => ({ anchorS: [380, 900], anchorP: [860, 760] }), freeze: () => ({ freeze: [.45, 1.25] }),
  decree: () => ({ anchorS: [330, 980], anchorP: [820, 760] }), hypernova: () => ({ anchorS: [270, 1060], anchorP: [800, 700] }),
  hydrogen: () => ({ anchorS: [540, 1150] }), wins: () => ({ anchorS: [540, 900] }), disclaimer: () => ({ anchorS: [540, 900] }),
};
function simulate() {
  const N = Math.ceil(TOTAL * FPS) + 2, dt = 1 / FPS;
  const Sb = { x: 300, y: 1000, vx: 190, vy: -160 }, Pb = { x: 800, y: 760, vx: -240, vy: 200 };
  const bounds = (b, R) => { const x0 = A.x + R, x1 = A.x + A.w - R, y0 = A.y + R, y1 = A.y + A.h - R;
    if (b.x < x0) { b.x = x0; b.vx = Math.abs(b.vx); } if (b.x > x1) { b.x = x1; b.vx = -Math.abs(b.vx); }
    if (b.y < y0) { b.y = y0; b.vy = Math.abs(b.vy); } if (b.y > y1) { b.y = y1; b.vy = -Math.abs(b.vy); } };
  const push = (b, from, mag) => { const dx = b.x - from.x, dy = b.y - from.y, d = Math.hypot(dx, dy) || 1; b.vx = dx / d * mag; b.vy = dy / d * mag; };
  SIM = []; let dashFrom = null, gx = ACX;
  for (let f = 0; f < N; f++) {
    const t = f / FPS, [e] = evAt(t), u = t - e.start, mo = MOTION[e.type](e), crossed = x => u - dt < x && u >= x;
    const frozen = (mo.freeze && u >= mo.freeze[0] && u < mo.freeze[1]) || (mo.hold && u < mo.hold[1]);
    for (const [b, R, v0, anc] of [[Sb, R_S, 300, mo.anchorS], [Pb, R_P, 380, mo.anchorP]]) {
      if (frozen) continue; const sp = Math.hypot(b.vx, b.vy) || 1;
      if (anc) { b.vx += (anc[0] - b.x) * 9 * dt; b.vy += (anc[1] - b.y) * 9 * dt; b.vx *= .86; b.vy *= .86; }
      else { if (sp < v0) { b.vx *= 1.04; b.vy *= 1.04; } else { b.vx *= .965; b.vy *= .965; } b.vx += (ACX - b.x) * .8 * dt; b.vy += (ACY - b.y) * .8 * dt; }
      b.x += b.vx * dt; b.y += b.vy * dt; bounds(b, R);
    }
    if (mo.who === 'P') {   // 영장: 검찰이 직접 돌진해 사슬을 건다
      const a0 = e.hit - .4; if (u >= a0 && !dashFrom) dashFrom = { x: Pb.x, y: Pb.y };
      if (u >= a0 && u < e.hit) { const k = ei(seg(u, a0, e.hit)), dx = Sb.x - dashFrom.x, dy = Sb.y - dashFrom.y, d = Math.hypot(dx, dy) || 1, stop = R_S + R_P;
        Pb.x = lerp(dashFrom.x, Sb.x - dx / d * stop, k); Pb.y = lerp(dashFrom.y, Sb.y - dy / d * stop, k); }
      if (crossed(e.hit)) { push(Pb, Sb, 1000); push(Sb, Pb, 260); dashFrom = null; }
    } else dashFrom = null;
    if (mo.who === 'V' && crossed(e.hit)) push(Sb, Pb, 380);
    if ((mo.who === 'B' || mo.who === 'D') && crossed(e.hit)) push(Pb, Sb, 1100);
    if (e.type === 'stamp' && e.n === 4) [.45, .6, .75].forEach(h => { if (crossed(h)) push(Pb, Sb, 500); });
    if (mo.who === 'G') { if (crossed(.05)) gx = clamp((Sb.x + Pb.x) / 2, A.x + 150, A.x + A.w - 150); if (crossed(e.hit)) { const g = { x: gx, y: (Sb.y + Pb.y) / 2 }; push(Sb, g, 600); push(Pb, g, 700); } }
    if ((mo.who === 'W' || mo.who === 'I') && crossed(e.hit)) push(Pb, Sb, 1200);
    const d = dist(Sb, Pb), minD = R_S + R_P;
    if (d < minD && !(mo.who === 'P' && u < e.hit) && !mo.anchorS && !frozen) {
      const nx = (Pb.x - Sb.x) / (d || 1), ny = (Pb.y - Sb.y) / (d || 1), ov = minD - d;
      Pb.x += nx * ov * .75; Pb.y += ny * ov * .75; Sb.x -= nx * ov * .25; Sb.y -= ny * ov * .25;
      const rel = (Pb.vx - Sb.vx) * nx + (Pb.vy - Sb.vy) * ny; if (rel < 0) { Pb.vx -= 1.7 * rel * nx; Pb.vy -= 1.7 * rel * ny; Sb.vx += .3 * rel * nx; Sb.vy += .3 * rel * ny; }
    }
    SIM.push({ S: { x: Sb.x, y: Sb.y }, P: { x: Pb.x, y: Pb.y }, gx, frozen: frozen && e.type === 'freeze' });
  }
  // ---- 카메라 연출: 목표값을 정하고 부드럽게(또는 스냅으로) 따라간다 ----
  CAM = []; const cam = { x: ACX, y: ACY, z: 1 };
  for (let f = 0; f < N; f++) {
    const t = f / FPS, [e] = evAt(t), u = t - e.start, s = SIM[f], D = drumAt(f), tg = camRule(e, u, s, D, t);
    const k = tg.snap ? .42 : .12;
    cam.x += (tg.x - cam.x) * k; cam.y += (tg.y - cam.y) * k; cam.z += (tg.z - cam.z) * k;
    const c2 = { x: cam.x, y: cam.y, z: cam.z };
    if (c2.z >= 1) { const h = A.w / 2 / c2.z; c2.x = clamp(c2.x, A.x + h, A.x + A.w - h); c2.y = clamp(c2.y, A.y + h, A.y + A.h - h); }
    else { c2.x = ACX; c2.y = ACY; }
    CAM.push(c2);
  }
}
// 카메라 규칙: 이벤트와 순간마다 초점(x,y)과 줌(z)
function camRule(e, u, s, D, t) {
  const S = s.S, P = s.P, mid = { x: (S.x + P.x) / 2, y: (S.y + P.y) / 2 }, h = e.hit;
  const F = (p, z, o = {}) => Object.assign({ x: p.x, y: p.y, z }, o), center = { x: ACX, y: ACY };
  for (const [s0, l] of LV) if (l <= 3 && s0 > 0 && t >= s0 && t < s0 + .55) return F(S, 2.1, { snap: true });   // 각성 순간: 대제에게 하이퍼 줌
  switch (e.type) {
    case 'intro': return u < 2.4 ? F(center, 1) : F(mid, 1.05);
    case 'attack': return u > h - .1 && u < h + .2 ? F(S, 1.45, { snap: true }) : F(mid, 1.12);
    case 'judge': return u > h && u < h + .25 ? F(center, 1.12, { snap: true }) : F(center, 1);
    case 'erase': case 'glint': case 'stamp': return u > h - .08 && u < h + .3 ? F(P, 1.5, { snap: true }) : F(mid, 1.12);
    case 'shield': return F(S, 1.35);
    case 'classchange': return u < .7 ? F(S, 2.4, { snap: true }) : F(mid, 1.1);
    case 'president': return u < .15 ? F(S, 1.1) : u < 1.1 ? F(S, 3.3, { snap: true }) : u < 2.5 ? F(S, 1.5) : F(P, 1.8, { snap: u < 2.65 });
    case 'freeze': return F(center, lerp(1, 1.35, seg(u, .3, 1.3)));
    case 'decree': return u < .85 ? F(center, 1) : u < 1.3 ? F(P, 1.6, { snap: true }) : F(mid, 1.05);
    case 'hypernova':
      if (u < 1.0) return F(D, 3.8, { snap: true });             // 드럼통 봉인으로 하이퍼 줌
      if (u < 1.85) return F(S, 2.0);                              // 충전
      if (u < 2.05) return F(center, .9, { snap: true });         // 발사 순간 와이드
      if (u < 3.6) return F({ x: lerp(S.x, P.x, seg(u, 2.05, 3.4)), y: lerp(S.y, P.y, seg(u, 2.05, 3.4)) }, 1.2);   // 빔을 따라 팬
      return F(P, 1.4);
    case 'hydrogen': return u < .55 ? F(D, 2.2, { snap: true }) : F({ x: ACX, y: ACY - 60 }, .95, { snap: u < .7 });
    default: return F(center, 1);
  }
}
// 드럼통: 대제 주위 공전, 드럼 스킬 때는 검찰에게 날아간다
function drumAt(f) {
  const t = f / FPS, s = SIM[Math.min(f, SIM.length - 1)], [e] = evAt(t), u = t - e.start, a = t * 3.4, orb = R_S + 45;
  const o = { x: s.S.x + Math.cos(a) * orb, y: s.S.y + Math.sin(a) * orb, rot: Math.sin(t * 5) * .3, sc: 1 };
  if (e.type === 'stamp') {
    const hits = e.n === 1 ? [e.hit] : [.45, .6, .75, .9], P = s.P;
    for (let i = 0; i < hits.length; i++) { const h = hits[i], st = i ? hits[i - 1] : h - .4, k = seg(u, st, h);
      if (u >= st && u < h) { const from = i ? { x: P.x, y: P.y - 40 } : o; return { x: lerp(from.x, P.x, eio(k)), y: lerp(from.y, P.y, eio(k)) - Math.sin(k * Math.PI) * 220, rot: k * 9, sc: 1.6 }; } }
    const last = hits[hits.length - 1], k = seg(u, last + .1, last + .45); if (u >= last && k < 1) return { x: lerp(P.x, o.x, eio(k)), y: lerp(P.y, o.y, eio(k)), rot: k * 6, sc: lerp(1.6, 1, k) };
  }
  return o;
}

// ---------- 화면 효과 트랙 ----------
const SHAKE = { 1: [3, 12, .18, 0], 2: [8, 18, .28, .2], 3: [16, 24, .42, .5], 4: [30, 30, .65, 1.5], 5: [50, 30, 1.1, 3] };
let FX = [];
const fx = (t, kind, lv, dur) => FX.push({ t, kind, lv, dur });
function buildFX() {
  FX = [];
  for (const [s, l] of LV) if (s > 0 && l <= 3) { fx(s, 'flash', .4, .25); fx(s, 'shake', 3); }
  for (const e of EV) {
    const s = e.start, h = s + e.hit;
    switch (e.type) {
      case 'intro': fx(s + 2.4, 'flash', .5, .3); fx(h, 'shake', 3); break;
      case 'attack': fx(h, 'shake', 2); break;
      case 'judge': fx(h, 'shake', e.verdict === 'bad' ? 3 : 2); fx(h, 'flash', .25, .2); if (e.verdict === 'bad') fx(h, 'rgb', 6, .35); break;
      case 'erase': case 'glint': fx(h, 'shake', 3); fx(h, 'flash', .15, .12); break;
      case 'classchange': fx(s, 'flash', .6, .3); fx(h, 'shake', 3); break;
      case 'shield': fx(h, 'shake', 2); break;
      case 'stamp': (e.n === 1 ? [e.hit] : [.45, .6, .75, .9]).forEach((o, i, a) => fx(s + o, 'shake', i === a.length - 1 ? 4 : 2)); break;
      case 'president': fx(s + .15, 'flash', 1, .6); fx(s + .15, 'shake', 4); fx(s + .15, 'rgb', 10, .5); fx(h, 'shake', 3); fx(s + 2.5, 'shake', 3); fx(s + 2.5, 'rgb', 6, .3); break;
      case 'freeze': fx(h, 'flash', .3, .2); fx(s + 1.25, 'shake', 2); break;
      case 'decree': fx(h, 'shake', 4); fx(h, 'flash', .4, .2); fx(h, 'rgb', 10, .5); break;
      case 'hypernova': [.35, .6, .85].forEach(o => fx(s + o, 'shake', 1)); fx(s + 1.9, 'flash', 1, .25); fx(s + 2.0, 'shake', 5); fx(s + 2.0, 'rgb', 14, 1.6); fx(s + 2.0, 'neg', 1, 2 / FPS); fx(h, 'shake', 4); fx(s + 3.0, 'shake', 4); break;
      case 'hydrogen': fx(s + .6, 'shake', 4); fx(s + .6, 'flash', .7, .4); fx(s + .6, 'rgb', 8, .6); fx(s + .6, 'neg', 1, 2 / FPS); break;
      case 'wins': fx(s, 'flash', .8, .4); fx(s + .1, 'shake', 3); break;
    }
  }
}
function fxState(t) {
  let sx = 0, sy = 0, rot = 0, rgb = 0, flash = 0, neg = false;
  for (const f of FX) {
    const d = t - f.t; if (d < 0) continue;
    if (f.kind === 'shake') { const [amp, hz, dur, deg] = SHAKE[f.lv]; if (d > dur) continue; const env = Math.pow(1 - d / dur, 2) * amp, ph = f.t * 13.37;
      sx += env * (Math.sin(d * hz * 6.283 + ph) + .5 * Math.sin(d * hz * 10.7 + ph * 2)); sy += env * (Math.cos(d * hz * 5.9 + ph * 1.3) + .5 * Math.sin(d * hz * 9.1 + ph)); rot += env / amp * deg * Math.sin(d * hz * 4.1 + ph) * Math.PI / 180; }
    else if (f.kind === 'rgb') { if (d < f.dur) rgb = Math.max(rgb, f.lv * (1 - d / f.dur)); }
    else if (f.kind === 'flash') { if (d < f.dur) flash = Math.max(flash, f.lv * Math.pow(1 - d / f.dur, 1.5)); }
    else if (f.kind === 'neg') { if (d < f.dur) neg = true; }
  }
  return { sx, sy, rot, rgb, flash, neg };
}

// ---------- 상태 ----------
function state(f) {
  f = Math.min(f, SIM.length - 1);
  const t = f / FPS, [e, i] = evAt(t), u = t - e.start, k = eo(seg(u, e.hit, e.hit + .25));
  let sov = lerp(e.sov0, e.sov1, k), pros = lerp(e.pros0, e.pros1, k);
  if (e.type === 'president') { sov = lerp(e.sov0, e.sov1, eio(seg(u, .8, 1.6))); pros = lerp(e.pros0, e.pros1, eo(seg(u, 2.5, 2.8))); }
  const pres = ofType('president'), hn = ofType('hypernova');
  return {
    f, t, e, i, u, sov, pros, sim: SIM[f], cam: CAM[f], D: drumAt(f), lv: auraLv(t), lvK: t - lvStart(t),
    presK: t < pres.start ? 0 : seg(t - pres.start, 2.5, 3.0), isPres: t >= pres.start + .8, title: u >= e.hit ? e.title1 : e.title0, lim: u >= e.hit ? e.lim1 : e.lim0,
    prosGone: t >= hn.start + 3.2, seal: t < hn.start ? clamp(t / hn.start) : 1, hnU: t - hn.start,
  };
}
const toScreen = (st, p) => ({ x: ACX + (p.x - st.cam.x) * st.cam.z, y: ACY + (p.y - st.cam.y) * st.cam.z });

// ---------- 토큰과 아우라 ----------
const LV_COL = { 1: ['77,178,255', '77,178,255'], 2: ['77,178,255', '92,139,255'], 3: ['92,139,255', '170,90,255'], 4: ['242,193,78', '92,139,255'], 5: ['255,244,214', '242,193,78'] };
const sovR = lv => 78 + lv * 7;
function drawAura(c, st, x, y) {
  const lv = st.lv, t = st.t, [a, b] = LV_COL[lv], r = sovR(lv), R = r * (1.5 + lv * .35), rr = rng(Math.floor(t * 12) + 5);
  c.save(); c.globalCompositeOperation = 'lighter';
  const g = c.createRadialGradient(x, y, r * .8, x, y, R * (1 + .05 * Math.sin(t * 10))); g.addColorStop(0, `rgba(${b},${.25 + lv * .08})`); g.addColorStop(1, `rgba(${a},0)`);
  c.fillStyle = g; c.beginPath(); c.arc(x, y, R * 1.05, 0, 7); c.fill();
  // 기를 모으는 입자: 바깥에서 안쪽으로 빨려든다 (단계가 오를수록 많고 길다)
  for (let i = 0; i < 6 + lv * 7; i++) { const ang = rr() * 6.283, d0 = R * (1.1 + rr() * 1.2), d1 = d0 - (30 + lv * 14);
    c.strokeStyle = `rgba(${i % 2 ? a : b},.85)`; c.lineWidth = 1.5 + lv * .5; c.beginPath(); c.moveTo(x + Math.cos(ang) * d0, y + Math.sin(ang) * d0); c.lineTo(x + Math.cos(ang) * d1, y + Math.sin(ang) * d1); c.stroke(); }
  if (lv >= 3) { c.strokeStyle = `rgba(${lv >= 4 ? '255,235,170' : '210,180,255'},.9)`; c.lineWidth = 3;   // 번개
    for (let i = 0; i < lv - 1; i++) { let ang = rr() * 6.283, d = r * 1.05; c.beginPath(); c.moveTo(x + Math.cos(ang) * d, y + Math.sin(ang) * d);
      for (let k = 0; k < 5; k++) { d += r * .18; ang += (rr() - .5) * .6; c.lineTo(x + Math.cos(ang) * d, y + Math.sin(ang) * d); } c.stroke(); } }
  if (lv >= 4) { c.save(); c.translate(x, y); c.rotate(t * .5); c.fillStyle = `rgba(${a},${lv === 5 ? .22 : .14})`;   // 빛줄기
    for (let i = 0; i < 12; i++) { c.rotate(6.283 / 12); c.beginPath(); c.moveTo(0, 0); c.lineTo(R * (lv === 5 ? 3 : 2), -18); c.lineTo(R * (lv === 5 ? 3 : 2), 18); c.closePath(); c.fill(); } c.restore();
    c.lineWidth = 3; for (let i = 0; i < 2; i++) { c.strokeStyle = `rgba(${i ? a : b},.85)`; c.beginPath(); c.ellipse(x, y, r * 1.6, r * .45, t * (i ? -1.2 : .9) + i, 0, 7); c.stroke(); } }
  c.restore();
  // 진화 순간 링 + 표시
  const k = seg(st.lvK, 0, 1); if (st.t > .5 && k < 1) { ring(c, x, y, k, `rgb(${a})`, r, r * 4, 16); ring(c, x, y, seg(st.lvK, .1, 1), '#fff', r, r * 3, 8);
    text(c, `각성 Lv.${lv}`, x, y + r + 46 + 20 * eo(k), { size: 40, color: `rgb(${a})`, stroke: '#000', lw: 8, alpha: 1 - seg(k, .75, 1) }); }
}
function drawSovToken(c, st, x, y, o = {}) {
  const lv = st.lv, r = sovR(lv) * (o.scale || 1);
  if (!o.noAura) drawAura(c, st, x, y);
  c.save(); c.shadowColor = `rgb(${LV_COL[lv][0]})`; c.shadowBlur = 20 + lv * 6; c.beginPath(); c.arc(x, y, r, 0, 7); c.fillStyle = '#0b1430'; c.fill(); c.shadowBlur = 0;
  c.clip(); const sc = r / FACE.r, w = 1254 * sc; c.filter = ((o.hit ? `brightness(${1 + o.hit * 1.6}) ` : '') + (st.sim.frozen ? 'grayscale(.8)' : '')).trim() || 'none';
  c.drawImage(IMG.sov, x - FACE.cx * sc, y - FACE.cy * sc, w, w); c.restore();
  c.save(); c.lineWidth = 5; c.strokeStyle = `rgb(${LV_COL[lv][0]})`; c.beginPath(); c.arc(x, y, r, 0, 7); c.stroke();
  // 봉인 게이지 링(극초신성 충전도)
  c.lineWidth = 7; c.lineCap = 'round'; c.strokeStyle = C.gold; c.beginPath(); c.arc(x, y, r + 12, -Math.PI / 2, -Math.PI / 2 + 6.283 * st.seal); c.stroke(); c.restore();
}
function drawProsToken(c, st, x, y, o = {}) {
  const r = R_P * (o.scale || 1), desat = st.presK;
  c.save(); c.globalAlpha = o.alpha ?? 1; c.shadowColor = desat > .5 ? 'rgba(0,0,0,0)' : 'rgba(255,90,60,.9)'; c.shadowBlur = 24;
  c.beginPath(); c.arc(x, y, r, 0, 7); c.fillStyle = '#fff'; c.fill(); c.shadowBlur = 0; c.clip();
  c.filter = [(desat ? `grayscale(${desat}) brightness(${1 - .3 * desat})` : ''), (o.hit ? `brightness(${1 + o.hit * 2})` : ''), (st.sim.frozen ? 'grayscale(.8)' : '')].join(' ').trim() || 'none';
  const w = r * 1.5; c.drawImage(IMG.bars, x - w / 2, y - w * IMG.bars.height / IMG.bars.width / 2, w, w * IMG.bars.height / IMG.bars.width); c.restore();
  c.save(); c.globalAlpha = o.alpha ?? 1; c.lineWidth = 5; c.strokeStyle = o.lock ? C.bad : C.pros; c.beginPath(); c.arc(x, y, r, 0, 7); c.stroke();
  // 공격 쿨다운 링
  if (o.cd != null) { c.lineWidth = 6; c.lineCap = 'round'; c.strokeStyle = 'rgba(255,90,60,.9)'; c.beginPath(); c.arc(x, y, r + 11, -Math.PI / 2, -Math.PI / 2 + 6.283 * o.cd); c.stroke(); }
  c.restore();
}
function drawDrum(c, st, D) { drawImg(c, IMG.drum, D.x, D.y, 64 * D.sc * (1 + st.lv * .06), { rot: D.rot, filter: `drop-shadow(0 0 ${6 + st.lv * 3}px rgba(92,139,255,.95))${st.sim.frozen ? ' grayscale(.8)' : ''}` }); }
function dmgPop(c, x, y, s, col, k) { if (k <= 0 || k >= 1) return; text(c, s, x, y - 70 * eo(k), { size: 50, color: col, stroke: '#000', lw: 8, alpha: 1 - seg(k, .7, 1) }); }

// ---------- 탄막 / 빔 ----------
function volley(c, st, from, to, t0, n, travel, seed) {
  const r = rng(seed); c.save();
  for (let i = 0; i < n; i++) {
    const ts = t0 + i * .055 + r() * .02, k = (st.t - ts) / travel, spread = (r() - .5) * 140, arc = (r() - .5) * 160;
    if (k < 0 || k > 1.25) continue;
    if (k <= 1) {
      const x = lerp(from.x, to.x + spread * .3, k) + Math.sin(k * Math.PI) * arc * .4, y = lerp(from.y, to.y + spread * .3, k) - Math.sin(k * Math.PI) * arc;
      const kp = Math.max(0, k - .08), px = lerp(from.x, to.x + spread * .3, kp) + Math.sin(kp * Math.PI) * arc * .4, py = lerp(from.y, to.y + spread * .3, kp) - Math.sin(kp * Math.PI) * arc, ang = Math.atan2(y - py, x - px);
      c.strokeStyle = 'rgba(255,90,60,.7)'; c.lineWidth = 4; c.beginPath(); c.moveTo(px, py); c.lineTo(x, y); c.stroke();
      c.save(); c.translate(x, y); c.rotate(ang + Math.PI / 2); c.fillStyle = '#fff'; c.fillRect(-9, -12, 18, 24); c.fillStyle = C.pros; c.fillRect(-9, -12, 18, 6); c.restore();
    } else burst(c, to.x + spread * .3, to.y + spread * .3, (k - 1) / .25, '#ffd2c8', 6, 50, seed + i);
  }
  c.restore();
}
function beam(c, from, to, k, wid, cols, t, spiral = true) {
  if (k <= 0 || k >= 1) return; const ang = Math.atan2(to.y - from.y, to.x - from.x), len = 2400 * Math.min(1, k * 4), fade = 1 - seg(k, .85, 1);
  c.save(); c.translate(from.x, from.y); c.rotate(ang); c.globalCompositeOperation = 'lighter';
  [[wid * 1.6, cols[0], .35], [wid, cols[1], .7], [wid * .5, '#ffffff', 1]].forEach(([w, col, a]) => { c.globalAlpha = a * fade; c.fillStyle = col; rrect(c, 0, -w / 2, len, w, w / 2); c.fill(); });
  if (spiral) { c.globalAlpha = fade; c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 3; for (let s = 0; s < 2; s++) { c.beginPath(); for (let x = 0; x < len; x += 8) { const y = Math.sin(x / 60 - t * 25 + s * Math.PI) * wid * .55; x ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke(); } }
  c.globalAlpha = fade; const g = c.createRadialGradient(0, 0, 0, 0, 0, wid * 1.4); g.addColorStop(0, '#fff'); g.addColorStop(1, 'rgba(92,139,255,0)'); c.fillStyle = g; c.beginPath(); c.arc(0, 0, wid * 1.4, 0, 7); c.fill();
  c.restore();
}
function chainRing(c, x, y, t, close, brk) {
  if (close <= 0 || brk >= 1) return; const R = lerp(260, 125, eo(close)), r = rng(9); c.save();
  for (let i = 0; i < 18; i++) { const a = i / 18 * 6.283 + t * .8; let px = x + Math.cos(a) * R, py = y + Math.sin(a) * R;
    if (brk > 0) { const d = 220 * eo(brk) * (.6 + r()); px += Math.cos(a) * d; py += Math.sin(a) * d + 240 * brk * brk; }
    c.globalAlpha = 1 - brk; c.save(); c.translate(px, py); c.rotate(a + (i % 2) * 1.57); c.lineWidth = 7; c.strokeStyle = '#d0d4dc'; c.beginPath(); c.ellipse(0, 0, 17, 9, 0, 0, 7); c.stroke(); c.restore(); }
  c.restore();
}

// ---------- 화면 고정 요소 ----------
function drawHUD(c, st) {
  const lc = `rgb(${LV_COL[st.lv][0]})`, y = 330;
  text(c, M.champion.name, 60, 288, { align: 'left', size: 46, color: lc, stroke: '#000', lw: 6 });
  text(c, M.challenger.name, 1020, 288, { align: 'right', size: 46, color: st.prosGone ? '#666' : C.pros, stroke: '#000', lw: 6 });
  for (const [x, w, hp, col, right] of [[60, 430, st.sov, st.isPres ? C.gold : lc, false], [590, 430, st.prosGone ? 0 : st.pros, C.pros, true]]) {
    rrect(c, x, y, w, 26, 13); c.fillStyle = 'rgba(255,255,255,.1)'; c.fill();
    const fw = w * hp / 100; if (fw > 1) { rrect(c, right ? x + w - fw : x, y, fw, 26, 13); c.fillStyle = col; c.fill(); }
    text(c, `${Math.round(hp)}`, right ? x + w - 30 : x + 30, y + 14, { display: false, size: 19, weight: 900, color: hp > 8 ? '#05060A' : '#fff' });
  }
  text(c, 'VS', 540, y + 13, { size: 44, stroke: '#000', lw: 6 });
  text(c, `${M.champion.titles[st.title]} · 각성 Lv.${st.lv}`, 60, y + 52, { align: 'left', display: false, size: 22, weight: 800, color: 'rgba(255,255,255,.6)' });
  text(c, st.prosGone ? '공소청 · 중수청' : ['수사권 정상', '수사권 제한', '조직 해체 중'][st.lim], 1020, y + 52, { align: 'right', display: false, size: 22, weight: 800, color: 'rgba(255,255,255,.6)' });
  // 하단 상태줄 (레퍼런스의 KAMEHAMEHA: CHARGING… 자리)
  const hn = st.hnU, sealTxt = hn < 0 ? `봉인 ${Math.floor(st.seal * 100)}%` : hn < 1.0 ? '봉인 해제…' : hn < 1.9 ? '충전 중…' : hn < 3.6 ? '발사!' : '완료', sy = A.y + A.h + 36;
  text(c, 'HYPERNOVA:', 60, sy, { align: 'left', display: false, size: 24, weight: 900 });
  text(c, sealTxt, 215, sy, { align: 'left', display: false, size: 24, weight: 900, color: hn >= 1.9 && hn < 3.6 ? C.pink : C.gold });
  rrect(c, 60, sy + 20, 300, 5, 3); c.fillStyle = 'rgba(255,255,255,.15)'; c.fill(); rrect(c, 60, sy + 20, Math.max(1, 300 * st.seal), 5, 3); c.fillStyle = C.gold; c.fill();
  text(c, '※ 게임식 비유 연출 · 실제 위법성 판단 아님', 1020, sy, { align: 'right', display: false, size: 20, weight: 700, color: 'rgba(255,255,255,.4)' });
}
// 연도 카운터: 아레나 왼쪽 위에 크게, 해가 바뀔 때 밝게
function drawYear(c, st) {
  const e = st.e; if (!e.year) return; const prev = EV[st.i - 1], changed = !prev || prev.year !== e.year, k = changed ? 1 - seg(st.u, 0, .6) : 0;
  text(c, e.year, A.x + 24, A.y + 64, { align: 'left', size: 84 + 30 * k, color: `rgba(255,255,255,${.14 + .6 * k})` });
}
// 사건 라벨: 한두 단어. 행동 주체 쪽 토큰 위에 짧게
function label(c, st, p, col, k) {
  const e = st.e; if (!e.short || k <= 0) return; const a = clamp(k * 6) * (1 - seg(st.u, e.dur - .15, e.dur)), sc = lerp(1.5, 1, back(clamp(k * 3)));
  const x = clamp(p.x, 220, 860), y = clamp(p.y, A.y + 150, A.y + A.h - 60);
  c.save(); c.translate(x, y); c.scale(sc, sc); c.globalAlpha = a;
  text(c, e.short, 0, 0, { size: 50, color: col, stroke: '#000', lw: 9 });
  if (e.type === 'judge' || e.type === 'freeze') text(c, '판정', 0, -44, { display: false, size: 22, weight: 900, color: '#05060A', stroke: C.judge, lw: 14 });
  c.restore();
}

// ---------- 이벤트별 연출 (월드 좌표, 카메라 안에서 그림) ----------
const E = {};
E.attack = {
  world(c, st, u) {
    const e = st.e, S = st.sim.S, P = st.sim.P;
    if (e.style !== 'chain') volley(c, st, P, S, e.start + e.hit - .32, e.style === 'doc' ? 4 * e.n + 3 : 7, .3, Math.floor(e.start * 100));
    if (e.style === 'probe' && u < e.hit + .2) { c.save(); c.globalAlpha = .25 * (1 - seg(u, e.hit, e.hit + .2)); c.fillStyle = C.pros; c.beginPath(); c.moveTo(P.x, P.y); c.lineTo(S.x - 40, S.y - 130); c.lineTo(S.x + 40, S.y + 130); c.fill(); c.restore(); }
    if (e.style === 'aides') for (let i = 0; i < 2; i++) { const ang = st.t * 4 + i * Math.PI, pull = eio(seg(u, e.hit, e.hit + .45)), ox = S.x + Math.cos(ang) * 150, oy = S.y + Math.sin(ang) * 150;
      const x = lerp(ox, P.x + (i ? 50 : -50), pull), y = lerp(oy, P.y + 70, pull); c.save(); c.globalAlpha = 1 - seg(u, e.hit + .45, e.hit + .7);
      c.fillStyle = '#7d8aa8'; c.beginPath(); c.arc(x, y, 26, 0, 7); c.fill(); c.lineWidth = 3; c.strokeStyle = '#fff'; c.stroke();
      if (u > e.hit - .25) { c.strokeStyle = C.pros; c.lineWidth = 5; c.setLineDash([12, 8]); c.beginPath(); c.moveTo(P.x, P.y); c.lineTo(x, y); c.stroke(); } c.restore(); }
  },
  labelAt: st => ({ p: { x: st.sim.P.x, y: st.sim.P.y - 120 }, col: C.pros }), sovHit: (st, u) => 1 - seg(u, st.e.hit, st.e.hit + .25),
  dmg: st => ({ who: 'S', s: String(st.e.sov), col: C.bad }),
};
E.judge = {
  world(c, st, u) { const e = st.e, gx = st.sim.gx, gy = (st.sim.S.y + st.sim.P.y) / 2, y = lerp(A.y - 120, gy, ei(seg(u, .05, e.hit)));
    if (u < e.hit + .4) { c.save(); c.globalAlpha = 1 - seg(u, e.hit + .1, e.hit + .4); c.translate(gx, y); c.rotate(u < e.hit ? -.6 * (1 - seg(u, .05, e.hit)) : 0); c.fillStyle = '#c8a46a'; c.fillRect(-9, -6, 18, 110); c.fillStyle = '#efe0bd'; rrect(c, -55, -45, 110, 50, 10); c.fill(); c.restore(); }
    ring(c, gx, gy, seg(u, e.hit, e.hit + .5), '#fff', 20, 520, 14); burst(c, gx, gy, seg(u, e.hit, e.hit + .35), '#fff', 14, 160, 31);
    if (e.verdict === 'bad' && u > e.hit) { c.save(); c.globalAlpha = .25 * (1 - seg(u, e.hit, e.dur)); c.fillStyle = C.bad; c.fillRect(A.x - 500, A.y - 500, A.w + 1000, A.h + 1000); c.restore(); } },
  labelAt: st => ({ p: { x: st.sim.gx, y: (st.sim.S.y + st.sim.P.y) / 2 - 150 }, col: '#fff' }), sovHit: (st, u) => st.e.verdict === 'bad' ? 1 - seg(u, st.e.hit, st.e.hit + .3) : 0,
  dmg: st => ({ who: 'S', s: (st.e.sov > 0 ? '+' : '') + st.e.sov, col: st.e.sov > 0 ? C.good : C.bad }),
};
E.erase = {
  world(c, st, u) { beam(c, st.sim.S, st.sim.P, seg(u, st.e.hit - .15, st.e.hit + .35), 70, ['rgba(31,79,224,1)', 'rgba(92,139,255,1)'], st.t, false); },
  labelAt: st => ({ p: { x: st.sim.S.x, y: st.sim.S.y - 150 }, col: C.sov }), prosHit: (st, u) => 1 - seg(u, st.e.hit, st.e.hit + .3), dmg: st => ({ who: 'P', s: String(st.e.pros), col: C.sov }),
};
E.glint = {
  world(c, st, u) { const S = st.sim.S, P = st.sim.P, e = st.e; ring(c, S.x, S.y, seg(u, .1, .5), '#fff', 60, 220, 8);
    beam(c, S, P, seg(u, e.hit - .1, e.hit + .25), 22, ['rgba(160,200,255,1)', 'rgba(230,240,255,1)'], st.t, false);
    const r = seg(u, e.hit, e.hit + .35); for (let i = 0; i < 16; i++) { const a = clamp(r * 16 - i) * (1 - seg(u, 1.0, 1.2)); if (a <= 0) continue; const ang = i / 16 * 6.283;
      c.save(); c.globalAlpha = a; c.fillStyle = '#e8edf7'; c.beginPath(); c.arc(P.x + Math.cos(ang) * 120, P.y + Math.sin(ang) * 120, 10, 0, 7); c.fill(); c.restore(); } },
  labelAt: st => ({ p: { x: st.sim.S.x, y: st.sim.S.y - 150 }, col: C.sov }), prosHit: (st, u) => 1 - seg(u, st.e.hit, st.e.hit + .3), dmg: st => ({ who: 'P', s: String(st.e.pros), col: C.sov }),
};
E.stamp = {
  world(c, st, u) { const P = st.sim.P, hits = st.e.n === 1 ? [st.e.hit] : [.45, .6, .75, .9];
    hits.forEach((h, i) => { ring(c, P.x, P.y, seg(u, h, h + .45), C.gold, 40, i === hits.length - 1 ? 360 : 200, 14); burst(c, P.x, P.y, seg(u, h, h + .3), C.gold, 12, 150, 40 + i); }); },
  labelAt: st => ({ p: { x: st.sim.S.x, y: st.sim.S.y - 150 }, col: C.sov }), prosHit: (st, u) => st.e.n === 1 ? 1 - seg(u, st.e.hit, st.e.hit + .3) : (u > .45 && u < 1.1 ? .5 : 0),
  dmg: st => ({ who: 'P', s: String(st.e.pros), col: C.gold }),
};
E.shield = {
  world(c, st, u) { const S = st.sim.S, k = eo(seg(u, .05, .4)), a = 1 - seg(u, .9, 1.2), rx = 150 * k, hh = 230 * k;
    if (k > 0 && a > 0) { c.save(); c.globalAlpha = a; c.fillStyle = 'rgba(31,79,224,.3)'; c.fillRect(S.x - rx, S.y - hh / 2, rx * 2, hh); c.strokeStyle = '#9cc0ff'; c.lineWidth = 4;
      for (const yy of [-hh / 2, 0, hh / 2]) { c.beginPath(); c.ellipse(S.x, S.y + yy, Math.max(1, rx), Math.max(1, rx * .25), 0, 0, 7); c.stroke(); } c.restore(); }
    ring(c, S.x, S.y, seg(u, st.e.hit, st.e.hit + .5), '#9cc0ff', 100, 450, 14); },
  labelAt: st => ({ p: { x: st.sim.S.x, y: st.sim.S.y - 170 }, col: C.sov }), dmg: st => ({ who: 'S', s: '+' + st.e.sov, col: C.good }),
};
E.classchange = {
  world(c, st, u) { const S = st.sim.S; ring(c, S.x, S.y, seg(u, .35, 1.0), C.gold, 90, 600, 18); ring(c, S.x, S.y, seg(u, .45, 1.1), '#fff', 90, 420, 8); },
  labelAt: st => ({ p: { x: st.sim.S.x, y: st.sim.S.y - 170 }, col: C.gold }),
};
E.president = {
  world(c, st, u) { const S = st.sim.S, P = st.sim.P;
    ring(c, S.x, S.y, seg(u, .15, .9), '#fff', 80, 900, 24); ring(c, S.x, S.y, seg(u, .8, 1.5), C.gold, 90, 700, 16);
    const pk = seg(u, 1.4, 2.6); if (pk > 0 && u < 2.9) st.e.powers.forEach((p, i) => { const a = clamp(pk * 5 - i) * (1 - seg(u, 2.6, 2.9)), ang = i / 5 * 6.283 + u * 1.2, R = 190;   // 새 권한 5개가 공전
      text(c, p.replace(/ \(.+\)/, ''), S.x + Math.cos(ang) * R, S.y + Math.sin(ang) * R, { display: false, size: 22, weight: 900, color: C.gold, stroke: '#000', lw: 6, alpha: a }); });
    const lk = seg(u, 2.5, 2.8); if (lk > 0) { c.save(); c.globalAlpha = lk; c.strokeStyle = C.bad; c.lineWidth = 6; const R = lerp(200, 100, eo(lk)); c.beginPath(); c.arc(P.x, P.y, R, 0, 7); c.stroke();
      for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + u; c.beginPath(); c.moveTo(P.x + Math.cos(a) * (R - 25), P.y + Math.sin(a) * (R - 25)); c.lineTo(P.x + Math.cos(a) * (R + 35), P.y + Math.sin(a) * (R + 35)); c.stroke(); } c.restore(); } },
  screen(c, st, u) { if (u < .15) { c.save(); c.globalAlpha = .7 * seg(u, 0, .12); c.fillStyle = '#000'; c.fillRect(0, 0, W, H); c.restore(); }
    const k = seg(u, .2, .4), o = seg(u, 1.9, 2.2); if (k > 0 && o < 1) { text(c, 'CLASS CHANGE', 540, A.y + 150, { size: 54, color: C.gold, stroke: '#000', lw: 8, alpha: k * (1 - o) });
      const sc = lerp(1.8, 1, back(k)); c.save(); c.translate(540, A.y + A.h - 170); c.scale(sc, sc); text(c, '대통령', 0, 0, { size: 140, color: '#fff', stroke: C.gold, lw: 12, shadow: C.gold, blur: 40, alpha: k * (1 - o) }); c.restore(); } },
};
E.freeze = {
  world(c, st, u) { if (st.sim.frozen) { c.save(); c.globalAlpha = .18; c.fillStyle = '#9fd0ff'; c.fillRect(A.x - 500, A.y - 500, A.w + 1000, A.h + 1000); c.restore(); } },
  labelAt: st => ({ p: { x: ACX, y: ACY - 120 }, col: '#fff' }),
  screen(c, st, u) {
    for (let i = 0; i < 5; i++) { const a = seg(u, .1 + i * .06, .3 + i * .06) * (1 - seg(u, 1.2, 1.4)), x = A.x + 200 + i * 140, y = A.y + A.h - 120; if (a <= 0) continue;   // 재판 5개 일시정지
      c.save(); c.globalAlpha = a; c.fillStyle = 'rgba(220,235,255,.95)'; c.beginPath(); c.arc(x, y, 40, 0, 7); c.fill(); c.fillStyle = '#123'; c.fillRect(x - 14, y - 18, 10, 36); c.fillRect(x + 4, y - 18, 10, 36); c.restore(); }
    text(c, st.e.note, 540, A.y + A.h - 40, { display: false, size: 26, weight: 900, color: C.gold, stroke: '#000', lw: 5, alpha: seg(u, .5, .7) * (1 - seg(u, 1.25, 1.4)) }); },
};
E.decree = {
  world(c, st, u) { const S = st.sim.S, P = st.sim.P; ring(c, S.x, S.y, seg(u, st.e.hit, st.e.hit + .7), C.drumHi, 90, 1100, 30); beam(c, S, P, seg(u, st.e.hit - .1, st.e.hit + .6), 110, ['rgba(31,79,224,1)', 'rgba(92,139,255,1)'], st.t, true); },
  screen(c, st, u) { const k = seg(u, .55, .75), o = seg(u, 1.7, 2.0); if (k <= 0 || o >= 1) return; const sc = lerp(2.4, 1, back(k));
    c.save(); c.translate(540, A.y + 200); c.scale(sc, sc); text(c, st.e.decree, 0, 0, { size: 116, color: '#fff', stroke: '#000', lw: 12, shadow: C.drumHi, blur: 30, alpha: k * (1 - o) }); c.restore();
    text(c, `${st.e.date} · 입법`, 540, A.y + 290, { display: false, size: 26, weight: 900, color: 'rgba(255,255,255,.8)', alpha: k * (1 - o) }); },
  prosHit: (st, u) => 1 - seg(u, st.e.hit, st.e.hit + .4), dmg: st => ({ who: 'P', s: String(st.e.pros), col: C.drumHi }),
};
E.hypernova = {
  world(c, st, u) {
    const S = st.sim.S, P = st.sim.P, D = st.D, t = st.t, sc = 64 * D.sc * (1 + st.lv * .06);
    if (u < 1.0) { const sx = D.x - sc / 2 + SEAL_BIG[0] / 1254 * sc, sy = D.y - sc / 2 + SEAL_BIG[1] / 1254 * sc, clicks = (u > .35) + (u > .6) + (u > .85);   // 봉인 3단 해제
      const g = c.createRadialGradient(sx, sy, 0, sx, sy, 14); g.addColorStop(0, '#fff6c8'); g.addColorStop(1, 'rgba(255,200,80,0)'); c.fillStyle = g; c.beginPath(); c.arc(sx, sy, 14, 0, 7); c.fill();
      c.save(); c.translate(sx, sy); c.rotate(clicks * .8); c.strokeStyle = '#fff'; c.lineWidth = 1.2; for (let i = 0; i < 4; i++) { c.rotate(1.57); c.beginPath(); c.moveTo(3, 0); c.lineTo(9, 0); c.stroke(); } c.restore(); }
    const ang = Math.atan2(P.y - S.y, P.x - S.x), r0 = sovR(st.lv);
    if (u >= 1.0 && u < 2.0) { const k = seg(u, 1.0, 1.9), ox = S.x + Math.cos(ang) * (r0 + 30), oy = S.y + Math.sin(ang) * (r0 + 30), rr = 18 + 70 * eo(k), g = c.createRadialGradient(ox, oy, 0, ox, oy, rr * 2);   // 충전
      g.addColorStop(0, '#fff'); g.addColorStop(.4, 'rgba(160,200,255,.9)'); g.addColorStop(1, 'rgba(31,79,224,0)'); c.fillStyle = g; c.beginPath(); c.arc(ox, oy, rr * 2, 0, 7); c.fill();
      speedLines(c, ox, oy, t, 'rgba(160,200,255,.6)', 30, 8, lerp(400, 90, k)); }
    if (u >= 2.0 && u < 3.7) beam(c, { x: S.x + Math.cos(ang) * r0, y: S.y + Math.sin(ang) * r0 }, P, seg(u, 2.0, 3.7), 300, ['rgba(31,79,224,1)', 'rgba(92,180,255,1)'], t, true);   // 극초신성 빔
    if (u > 3.2) { const k = eo(seg(u, 3.4, 4.2));   // 여파: 공소청 / 중수청 두 개의 작은 토큰으로 갈라짐
      for (const [dir, nm] of [[-1, '공소청'], [1, '중수청']]) { const x = P.x + dir * 110 * k, y = P.y + 30 * k; c.save(); c.globalAlpha = k; c.fillStyle = '#9aa0ab'; c.beginPath(); c.arc(x, y, 38, 0, 7); c.fill(); c.lineWidth = 3; c.strokeStyle = '#fff'; c.stroke(); c.restore();
        text(c, nm, x, y + 66, { size: 34, color: '#fff', stroke: '#000', lw: 6, alpha: k }); }
      if (u < 3.8) burst(c, P.x, P.y, seg(u, 3.2, 3.8), '#cfe0ff', 30, 260, 77); }
  },
  screen(c, st, u) {
    if (u >= 1.9 && u < 2.0) { c.fillStyle = '#e9edf2'; c.fillRect(A.x, A.y, A.w, A.h); c.strokeStyle = '#fff'; c.lineWidth = 6; c.beginPath(); c.moveTo(A.x, A.y + A.h); c.lineTo(A.x + A.w, A.y); c.stroke(); }   // 발사 직전 하얀 1프레임
    if (u < .95) text(c, ['', '딸', '딸깍', '딸깍 딱'][(u > .35) + (u > .6) + (u > .85)], 540, A.y + 160, { size: 80, color: C.gold, stroke: '#000', lw: 10 });
    if (u > 1.0 && u < 1.9) text(c, 'HYPERNOVA', 540, A.y + 150, { size: 80, color: '#fff', stroke: C.drum, lw: 10, alpha: seg(u, 1.0, 1.15) });
    if (u > 4.1) { text(c, '검찰청  1948 – 2026', 540, A.y + 150, { size: 54, color: '#fff', stroke: '#000', lw: 8, alpha: seg(u, 4.1, 4.4) });
      text(c, st.e.note, 540, A.y + A.h - 40, { display: false, size: 26, weight: 900, color: C.gold, stroke: '#000', lw: 5, alpha: seg(u, 4.4, 4.6) }); }
  },
  labelAt: st => st.u > 2.2 && st.u < 4.0 ? { p: { x: ACX, y: A.y + 250 }, col: C.gold, screen: true } : null,
};
E.hydrogen = {
  world(c, st, u) {
    const D = st.D, sc = 64 * D.sc * (1 + st.lv * .06), sx = D.x - sc / 2 + SEAL_SMALL[0] / 1254 * sc, sy = D.y - sc / 2 + SEAL_SMALL[1] / 1254 * sc;
    const ck = seg(u, .1, .5), bk = seg(u, 1.8, 2.05), cy = bk > 0 ? lerp(sy - 260, sy, ei(bk)) : sy - Math.sin(ck * Math.PI / 2) * 260;
    c.save(); c.translate(sx, cy); c.scale(Math.cos(u * 30) || .01, 1); c.fillStyle = C.gold; c.beginPath(); c.arc(0, 0, 9, 0, 7); c.fill(); c.restore();
    const pk = seg(u, .55, .95), a = 1 - seg(u, 1.7, 2.2), top = A.y + 300;
    if (pk > 0 && a > 0) { c.save(); c.globalAlpha = a; const bw = lerp(10, 70, eo(pk)), yy = lerp(sy, top, eo(pk)), g = c.createLinearGradient(sx - bw, 0, sx + bw, 0);
      g.addColorStop(0, 'rgba(92,139,255,0)'); g.addColorStop(.5, '#e8f0ff'); g.addColorStop(1, 'rgba(92,139,255,0)'); c.fillStyle = g; c.fillRect(sx - bw, yy, bw * 2, sy - yy);
      const mk = eo(seg(u, .65, 1.4)), r = rng(77); for (let i = 0; i < 40; i++) { const px = sx + (r() - .5) * 600 * mk, py = top + (r() - .5) * 220 * mk, pr = Math.max(1, (40 + r() * 70) * mk);
        const g2 = c.createRadialGradient(px, py, 0, px, py, pr); g2.addColorStop(0, i % 3 ? '#cfe0ff' : '#fff'); g2.addColorStop(1, 'rgba(31,79,224,0)'); c.fillStyle = g2; c.beginPath(); c.arc(px, py, pr, 0, 7); c.fill(); }
      c.restore(); }
  },
  labelAt: st => ({ p: { x: ACX, y: A.y + A.h - 300 }, col: C.gold, screen: true }),
  screen(c, st, u) { text(c, st.e.note, 540, A.y + A.h - 40, { display: false, size: 26, weight: 900, color: C.gold, stroke: '#000', lw: 5, alpha: seg(u, .9, 1.1) }); },
};

// ---------- 인트로 카운트다운 / 승리 / 고지 ----------
function portrait(c, which, x, y, r, glow) {
  c.save(); const g = c.createRadialGradient(x, y, r * .7, x, y, r * 1.9); g.addColorStop(0, glow); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.beginPath(); c.arc(x, y, r * 1.9, 0, 7); c.fill();
  c.beginPath(); c.arc(x, y, r, 0, 7); c.fillStyle = which === 'S' ? '#0b1430' : '#fff'; c.fill(); c.clip();
  if (which === 'S') { const sc = r / FACE.r; c.drawImage(IMG.sov, x - FACE.cx * sc, y - FACE.cy * sc, 1254 * sc, 1254 * sc); }
  else { const w = r * 1.5; c.drawImage(IMG.bars, x - w / 2, y - w * IMG.bars.height / IMG.bars.width / 2, w, w * IMG.bars.height / IMG.bars.width); }
  c.restore();
}
function drawCountdown(c, st, u) {
  const n = 3 - Math.floor(u / .8), k = (u % .8) / .8, pulse = 1 + .05 * Math.sin(u * 8);
  text(c, M.champion.name, 540, 300, { size: 80, color: '#fff', shadow: C.sov, blur: 30 });
  portrait(c, 'S', 540, 570, 190 * pulse, 'rgba(77,178,255,.55)');
  text(c, 'VS', 540, 845, { size: 64, color: '#fff', shadow: C.pink, blur: 25 });
  text(c, String(n), 540, 990, { size: 180 * lerp(1.3, 1, eo(clamp(k * 3))), color: '#fff', shadow: C.pink, blur: 40, alpha: 1 - seg(k, .75, 1) });
  portrait(c, 'P', 540, 1300, 150, 'rgba(255,90,60,.5)');
  text(c, M.challenger.name, 540, 1525, { size: 74, color: '#fff', shadow: C.pros, blur: 30 });
  text(c, '턴제 전투 연대기 2018 → 2026', 540, 1640, { display: false, size: 30, weight: 900, color: 'rgba(255,255,255,.7)' });
}
function drawWinner(c, st, u) {
  const k = seg(u, 0, .3), r = rng(5);
  for (let i = 0; i < 70; i++) { const x0 = r() * W, sp = 300 + r() * 500, y = -40 + ((r() * H + u * sp) % (H + 80)), x = x0 + Math.sin(u * 3 + i) * 30; c.save(); c.translate(x, y); c.rotate(u * 4 + i); c.globalAlpha = .75; c.fillStyle = ['#F2C14E', '#4DB2FF', '#FF4FD8', '#3DDC97'][i % 4]; c.fillRect(-4, -7, 8, 14); c.restore(); }
  const g = c.createRadialGradient(540, 900, 50, 540, 900, 600); g.addColorStop(0, 'rgba(242,193,78,.35)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(0, 0, W, H);
  c.save(); c.translate(540, 520); const s = lerp(1.6, 1, back(k)); c.scale(s, s); text(c, 'WINNER!', 0, 0, { size: 150, color: '#fff8e0', shadow: C.gold, blur: 40, alpha: k }); c.restore();
  c.save(); c.globalAlpha = k; drawSovToken(c, st, 540, 900, { scale: 2.4 }); c.restore();
  text(c, M.champion.name, 540, 1260, { size: 96, color: '#fff', shadow: C.gold, blur: 30, alpha: seg(u, .2, .5) });
  text(c, '대통령 · 각성 Lv.5', 540, 1350, { display: false, size: 32, weight: 900, color: C.gold, alpha: seg(u, .3, .6) });
}
function drawDisclaimer(c, st, u) {
  const k = seg(u, 0, .3); text(c, '알립니다', 540, 680, { size: 60, color: C.gold, alpha: k });
  st.e.lines.forEach((l, i) => text(c, l, 540, 800 + i * 76, { display: false, size: 27, weight: 700, color: 'rgba(255,255,255,.9)', alpha: seg(u, .15 + i * .1, .4 + i * .1) }));
  text(c, '실제 사건 연표(사용자 제공)를 게임 형식으로 압축한 풍자 영상', 540, 1160, { display: false, size: 24, weight: 700, color: 'rgba(255,255,255,.5)', alpha: k });
}

// ---------- 프레임 ----------
function drawScene(c, f) {
  const st = state(f), e = st.e, u = st.u, R = E[e.type] || {};
  c.fillStyle = C.void; c.fillRect(0, 0, W, H);
  if (e.type === 'intro' && u < 2.4) return drawCountdown(c, st, u);
  if (e.type === 'wins') return drawWinner(c, st, u);
  if (e.type === 'disclaimer') return drawDisclaimer(c, st, u);
  // 월드(아레나) 레이어: 카메라 변환 + 아레나 창으로 클리핑
  const cam = st.cam, S = st.sim.S, P = st.sim.P, lv = st.lv;
  c.save(); c.beginPath(); c.rect(A.x, A.y, A.w, A.h); c.clip();
  const g = c.createRadialGradient(ACX, ACY, 100, ACX, ACY, 900); g.addColorStop(0, ['#0a0d18', '#0a1430', '#120c30', '#1a1608', '#24200e'][lv - 1]); g.addColorStop(1, '#05060A'); c.fillStyle = g; c.fillRect(A.x, A.y, A.w, A.h);
  c.translate(ACX, ACY); c.scale(cam.z, cam.z); c.translate(-cam.x, -cam.y);
  c.save(); c.strokeStyle = 'rgba(255,255,255,.06)'; c.lineWidth = 1.5; for (let x = A.x - 480; x <= A.x + A.w + 480; x += 80) { c.beginPath(); c.moveTo(x, A.y - 480); c.lineTo(x, A.y + A.h + 480); c.stroke(); } for (let y = A.y - 480; y <= A.y + A.h + 480; y += 80) { c.beginPath(); c.moveTo(A.x - 480, y); c.lineTo(A.x + A.w + 480, y); c.stroke(); }
  c.strokeStyle = 'rgba(255,255,255,.25)'; c.lineWidth = 3; c.strokeRect(A.x + 4, A.y + 4, A.w - 8, A.h - 8); c.restore();
  const tg = c.createRadialGradient(S.x, S.y, 50, S.x, S.y, 300 + lv * 90); tg.addColorStop(0, `rgba(${LV_COL[lv][1]},${.08 + lv * .05})`); tg.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = tg; c.fillRect(A.x - 500, A.y - 500, A.w + 1000, A.h + 1000);
  // 지나간 자리 궤적
  c.save(); c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); const tl = 8 + lv * 3; for (let k = tl; k >= 0; k--) { const p = SIM[Math.max(0, Math.min(f, SIM.length - 1) - k)].S; k === tl ? c.moveTo(p.x, p.y) : c.lineTo(p.x, p.y); }
  c.strokeStyle = `rgba(${LV_COL[lv][0]},.18)`; c.lineWidth = sovR(lv) * 1.4; c.stroke(); c.restore();
  const ph = R.prosHit ? R.prosHit(st, u) : 0, sh = R.sovHit ? R.sovHit(st, u) : 0;
  let lastAtk = null; for (let j = st.i; j >= 0; j--) if (EV[j].type === 'attack' && (j < st.i || u >= EV[j].hit)) { lastAtk = EV[j]; break; }
  const cd = lastAtk ? seg(st.t, lastAtk.start + lastAtk.hit, lastAtk.start + lastAtk.hit + 2.5) : clamp(st.t / 3);
  if (!st.prosGone) drawProsToken(c, st, P.x, P.y, { hit: ph > 0 && ph < 1 ? ph : 0, lock: st.isPres, cd: st.isPres ? null : cd, alpha: e.type === 'hypernova' ? 1 - seg(u, 2.6, 3.3) : 1 });
  drawSovToken(c, st, S.x, S.y, { hit: sh > 0 && sh < 1 ? sh : 0 });
  drawDrum(c, st, st.D);
  if (e.type === 'attack' && e.style === 'chain') chainRing(c, S.x, S.y, st.t, seg(u, e.hit - .3, e.hit), 0);
  const prev = EV[st.i - 1]; if (prev && prev.style === 'chain' && (e.type === 'shield' || e.breakChain)) chainRing(c, S.x, S.y, st.t, 1, seg(u, e.hit, e.hit + .5));
  if (R.world) R.world(c, st, u);
  const dm = R.dmg ? R.dmg(st) : null; if (dm) { const p = dm.who === 'S' ? S : P; dmgPop(c, p.x + 70, p.y - 90, dm.s, dm.col, seg(u, e.hit, e.hit + .8)); }
  c.restore();
  c.save(); c.strokeStyle = st.sim.frozen ? '#bfe3ff' : 'rgba(255,255,255,.85)'; c.lineWidth = 3; c.strokeRect(A.x, A.y, A.w, A.h); c.restore();
  // 화면 고정 레이어
  drawYear(c, st);
  const la = R.labelAt ? R.labelAt(st) : null; if (la) label(c, st, la.screen ? la.p : toScreen(st, la.p), la.col, seg(u, .02, .15));
  if (e.type === 'intro') { const k = seg(u, 2.4, 2.5), o = seg(u, 2.9, 3.2); c.save(); c.translate(540, ACY); const s = lerp(1.5, 1, back(k)); c.scale(s, s); text(c, 'FIGHT!', 0, 0, { size: 170, color: '#ffe8fb', stroke: '#000', lw: 10, shadow: C.pink, blur: 40, alpha: k * (1 - o) }); c.restore(); }
  if (R.screen) R.screen(c, st, u);
  drawHUD(c, st);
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
