// 청통대제 배틀 렌더러: drawFrame(f) 는 프레임 번호만으로 결정되는 순수 함수(시드 고정 난수, 시계 미사용).
'use strict';
const W = 1080, H = 1920, FPS = 30;
const C = {
  sov: '#3FA9F5', pros: '#FF5A3C', drum: '#1F4FE0', drumHi: '#5C8BFF', gold: '#E2B04A', void: '#05060A',
  judge: '#E8E8E8', good: '#3DDC97', bad: '#FF4D4D', navy: '#0C1224', teal: '#1FA3A3',
};
const ACTOR_COLOR = { '검찰': C.pros, '법원': C.judge, '대법원': C.judge, '민주당': C.sov, '국회': C.sov, '이재명': C.gold, '정부': C.gold };
const FONT_D = '"BlackHan"', FONT_B = '"NotoKR"';
// 레이아웃
const ARENA = { x: 60, y: 380, w: 960, h: 640 };
const SOV = { x: 300, y: 690, s: 380 };
const DRUM = { x: 505, y: 905, s: 210 };
const PROS = { x: 800, y: 705, w: 230 };
const SOV_BADGE = { x: 140, y: 535 }, PROS_BADGE = { x: 690, y: 560 };
const SOV_HIT = { x: 300, y: 700 }, PROS_SRC = { x: 790, y: 700 };
// 스프라이트 내부 좌표(원본 1254px 기준)
const LENS = [[385, 555], [680, 550]];
const SEAL_SMALL = [470, 135], SEAL_BIG = [880, 183];

let cv, ctx, S, sctx, T1, t1ctx, T2, t2ctx, IMG = {}, M, EV = [], TOTAL = 0;

// ---------- 유틸 ----------
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const seg = (u, a, b) => clamp((u - a) / (b - a));
const eo = t => 1 - Math.pow(1 - t, 3), ei = t => t * t * t, eio = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const back = t => { const c = 1.9; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };
function rng(seed) { let a = seed >>> 0; return () => { a += 0x6D2B79F5; let t = a; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const STARS = (() => { const r = rng(7); return Array.from({ length: 260 }, () => [r() * W, r() * H, r() * 1.8 + .3, r()]); })();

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
function spritePt(base, s, p) { return [base.x - s / 2 + p[0] / 1254 * s, base.y - s / 2 + p[1] / 1254 * s]; }

// ---------- 타임라인 ----------
function build(match) {
  M = match; let t = 0, sov = 100, pros = 100, title = 0, phase = 0;
  const lit = new Set(), limited = new Set();
  for (const e of match.events) {
    const ev = Object.assign({}, e, { start: t, end: t + e.dur });
    ev.sov0 = sov; ev.pros0 = pros; ev.title0 = title; ev.phase0 = phase; ev.lit0 = new Set(lit); ev.lim0 = new Set(limited);
    if (e.sov) sov = clamp(sov + e.sov, 0, 100);
    if (e.sovTo != null) sov = e.sovTo;
    if (e.pros) pros = clamp(pros + e.pros, 0, 100);
    if (e.prosTo != null) pros = e.prosTo;
    if (e.title != null) title = e.title;
    if (e.phase) phase = e.phase;
    if (e.lightChip) lit.add(e.lightChip);
    if (e.type === 'president') match.champion.chips.forEach(x => lit.add(x));
    if (e.limitChip) limited.add(e.limitChip);
    if (e.type === 'decree') match.challenger.chips.forEach(x => limited.add(x));
    ev.sov1 = sov; ev.pros1 = pros; ev.title1 = title; ev.phase1 = phase;
    ev.hit = HIT[e.type] ? HIT[e.type](ev) : 0.5;
    EV.push(ev); t += e.dur;
  }
  TOTAL = t;
}
// 각 이벤트 HP 변화가 들어가는 로컬 시각
const HIT = {
  intro: () => 1.0, attack: e => e.style === 'chain' ? .62 : e.style === 'aides' ? .6 : .55 + (e.n - 1) * .08,
  judge: () => .42, erase: () => .62, classchange: () => .3, glint: () => .7, shield: () => .45,
  stamp: e => e.n === 1 ? .5 : .8, president: () => 1.2, freeze: () => .5, decree: () => 1.0,
  hypernova: () => 2.5, hydrogen: () => .6, wins: () => 0, disclaimer: () => 0,
};
function evAt(t) { for (let i = EV.length - 1; i >= 0; i--) if (t >= EV[i].start) return [EV[i], i]; return [EV[0], 0]; }

// ---------- 화면 효과 트랙(떨림, RGB 분리, 플래시, 반전) ----------
const SHAKE = { 1: [3, 12, .18, 0], 2: [8, 18, .28, .2], 3: [16, 24, .42, .5], 4: [30, 30, .65, 1.5], 5: [50, 30, 1.1, 3] };
let FX = [];
function fx(t, kind, lv, dur) { FX.push({ t, kind, lv, dur }); }
function buildFX() {
  FX = [];
  for (const e of EV) {
    const s = e.start, h = s + e.hit;
    switch (e.type) {
      case 'intro': fx(s + .3, 'shake', 3); fx(s + .3, 'flash', .35, .2); fx(s + .9, 'shake', 2); break;
      case 'attack': for (let i = 0; i < e.n; i++) fx(h - (e.n - 1 - i) * .08, 'shake', 2); fx(h, 'flash', .12, .12); break;
      case 'judge': fx(h, 'shake', e.verdict === 'bad' ? 3 : 2); fx(h, 'flash', .25, .2); if (e.verdict === 'bad') fx(h, 'rgb', 6, .35); break;
      case 'erase': fx(h, 'shake', 2); break;
      case 'classchange': fx(s, 'flash', .8, .35); fx(h, 'shake', 3); break;
      case 'glint': fx(s + .25, 'flash', .3, .15); fx(h, 'shake', 1); break;
      case 'shield': fx(h, 'shake', 2); fx(h, 'flash', .2, .15); break;
      case 'stamp': if (e.n === 1) { fx(s + .5, 'shake', 3); fx(s + .5, 'flash', .3, .15); } else[.35, .5, .65, .8].forEach(o => fx(s + o, 'shake', 2)); break;
      case 'president': fx(s + .2, 'flash', 1, .6); fx(s + .2, 'shake', 4); fx(s + .2, 'rgb', 10, .5); fx(s + 1.2, 'shake', 3);
        for (let i = 0; i < 5; i++) fx(s + 2.3 + i * .32, 'shake', 1); fx(s + 4.2, 'shake', 3); fx(s + 4.2, 'rgb', 6, .3); break;
      case 'freeze': fx(h, 'shake', 1); break;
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
      const [amp, hz, dur, deg] = SHAKE[f.lv]; if (d > dur) continue; const env = Math.pow(1 - d / dur, 2) * amp;
      const ph = f.t * 13.37; sx += env * (Math.sin(d * hz * 6.283 + ph) + .5 * Math.sin(d * hz * 10.7 + ph * 2));
      sy += env * (Math.cos(d * hz * 5.9 + ph * 1.3) + .5 * Math.sin(d * hz * 9.1 + ph)); rot += env / amp * deg * Math.sin(d * hz * 4.1 + ph) * Math.PI / 180;
    } else if (f.kind === 'rgb') { if (d < f.dur) rgb = Math.max(rgb, f.lv * (1 - d / f.dur)); }
    else if (f.kind === 'flash') { if (d < f.dur) flash = Math.max(flash, f.lv * Math.pow(1 - d / f.dur, 1.5)); }
    else if (f.kind === 'neg') { if (d < f.dur) neg = true; }
  }
  return { sx, sy, rot, rgb, flash, neg };
}

// ---------- 전역 상태 ----------
function state(t) {
  const [e, i] = evAt(t), u = t - e.start;
  const k = eo(seg(u, e.hit, e.hit + .3));
  let sov = lerp(e.sov0, e.sov1, k), pros = lerp(e.pros0, e.pros1, k);
  if (e.type === 'president') sov = lerp(e.sov0, e.sov1, eio(seg(u, 1.2, 2.2)));
  if (e.type === 'president') pros = lerp(e.pros0, e.pros1, eo(seg(u, 4.2, 4.5)));
  const pres = EV.find(x => x.type === 'president');
  const presK = t < pres.start ? 0 : seg(t - pres.start, 4.2, 4.8);
  return {
    e, i, u, sov, pros, presK, isPres: t >= pres.start + 1.0,
    title: u >= e.hit ? e.title1 : e.title0, phase: e.phase1 || e.phase0,
    lit: u >= e.hit ? litAfter(i) : e.lit0, lim: u >= e.hit ? limAfter(i) : e.lim0,
    prosGone: e.type === 'wins' || e.type === 'disclaimer' || (e.type === 'hypernova' && u > 4.2) || e.type === 'hydrogen',
  };
}
function litAfter(i) { return EV[i + 1] ? EV[i + 1].lit0 : new Set(M.champion.chips); }
function limAfter(i) { return EV[i + 1] ? EV[i + 1].lim0 : new Set(M.challenger.chips); }

// ---------- 배경 ----------
function drawBG(c, t, st) {
  c.fillStyle = C.void; c.fillRect(0, 0, W, H);
  const k = st.presK;
  if (k > 0) { // 대통령 이후: 드럼 블루 성운
    c.save(); c.globalAlpha = k;
    let g = c.createRadialGradient(300, 700, 50, 300, 700, 900); g.addColorStop(0, 'rgba(31,79,224,.55)'); g.addColorStop(.5, 'rgba(60,30,140,.25)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    g = c.createRadialGradient(900, 300, 20, 900, 300, 600); g.addColorStop(0, 'rgba(226,176,74,.18)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(0, 0, W, H);
    c.restore();
  }
  for (const [x, y, r, p] of STARS) { c.globalAlpha = (.25 + .5 * (0.5 + 0.5 * Math.sin(t * 2 + p * 30))) * (.4 + .6 * k); c.fillStyle = '#cfe0ff'; c.fillRect(x, y, r, r); }
  c.globalAlpha = 1;
}
function drawArena(c, t, st) {
  c.save(); c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 3; c.strokeRect(ARENA.x, ARENA.y, ARENA.w, ARENA.h);
  if (st.phase) text(c, M.phases[st.phase], ARENA.x + 18, ARENA.y + 30, { align: 'left', size: 26, display: false, weight: 700, color: 'rgba(255,255,255,.55)' });
  c.restore();
}

// ---------- 파이터 ----------
function sovScale(t, st) {
  let s = 1; const cc = EV.find(x => x.type === 'classchange'), pr = EV.find(x => x.type === 'president');
  s += .06 * eo(seg(t - cc.start, .3, .8)); s += .14 * eo(seg(t - pr.start, 1.0, 2.0)); return s;
}
function drawSov(c, t, st, o = {}) {
  const sc = sovScale(t, st) * (o.scale || 1), s = SOV.s * sc, bob = Math.sin(t * 2.2) * 6;
  const x = o.x ?? SOV.x, y = (o.y ?? SOV.y) + bob - (sc - 1) * 120;
  let filter = st.isPres ? 'drop-shadow(0 0 28px rgba(80,140,255,.95)) drop-shadow(0 0 60px rgba(226,176,74,.45))' : 'drop-shadow(0 0 14px rgba(63,169,245,.55))';
  if (o.hitFlash) filter += ` brightness(${1 + o.hitFlash * 1.5})`;
  drawImg(c, IMG.sov, x, y, s, { filter, alpha: o.alpha });
  return { x, y, s };
}
function drawDrum(c, t, st, o = {}) {
  const sc = sovScale(t, st), s = DRUM.s * sc * (o.scale || 1);
  const x = o.x ?? DRUM.x + (sc - 1) * 60, y = o.y ?? DRUM.y + Math.sin(t * 2.2 + 1) * 4 - (sc - 1) * 40;
  const glow = st.isPres ? 'drop-shadow(0 0 22px rgba(92,139,255,.9))' : 'drop-shadow(0 0 10px rgba(92,139,255,.5))';
  drawImg(c, IMG.drum, x, y, s, { filter: glow, rot: o.rot, alpha: o.alpha });
  return { x, y, s };
}
function sealGlow(c, d, k, which = 'both', label = false) {
  if (k <= 0) return;
  for (const [p, nm] of [[SEAL_SMALL, 'H-BOMB'], [SEAL_BIG, 'HYPERNOVA']]) {
    if (which !== 'both' && which !== nm) continue;
    const [sx, sy] = [d.x - d.s / 2 + p[0] / 1254 * d.s, d.y - d.s / 2 + p[1] / 1254 * d.s], r = d.s * (nm === 'HYPERNOVA' ? .05 : .035);
    const g = c.createRadialGradient(sx, sy, 0, sx, sy, r * 6); g.addColorStop(0, `rgba(255,230,150,${k})`); g.addColorStop(1, 'rgba(255,200,80,0)');
    c.fillStyle = g; c.beginPath(); c.arc(sx, sy, r * 6, 0, 7); c.fill();
    if (label) text(c, nm + ' SEAL', sx, sy - r * 7, { size: Math.max(18, d.s * .045), color: C.gold, alpha: k, stroke: '#000', lw: 5 });
  }
}
function drawPros(c, t, st, o = {}) {
  if (st.prosGone && !o.force) return;
  const w = PROS.w * (o.scale || 1), x = (o.x ?? PROS.x), y = (o.y ?? PROS.y) + Math.sin(t * 1.7) * 3;
  let filter = '';
  const desat = st.presK; if (desat > 0) filter += `grayscale(${.85 * desat}) brightness(${1 - .3 * desat}) `;
  if (o.hitFlash) filter += `brightness(${1 + o.hitFlash * 2}) `;
  // 판 위 흰 카드
  c.save(); c.globalAlpha = o.alpha ?? 1; rrect(c, x - w / 2 - 18, y - w * .6 - 18, w + 36, w * 1.21 + 36, 18);
  c.fillStyle = `rgba(255,255,255,${.92 - .5 * desat})`; c.fill(); c.restore();
  drawImg(c, IMG.logo, x, y, w, { filter: filter || 'none', sx: o.sx || 1, sy: o.sy || 1, alpha: o.alpha });
}
function badge(c, x, y, val, kind, o = {}) {
  const r = 50 * (o.scale || 1); c.save();
  if (kind === 'sov') { c.fillStyle = o.gold ? C.gold : '#2E8BF0'; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); c.lineWidth = 5; c.strokeStyle = '#fff'; c.stroke(); }
  else { c.fillStyle = 'rgba(0,0,0,.55)'; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); c.lineWidth = 5; c.strokeStyle = o.lock ? C.bad : '#fff'; c.stroke(); }
  text(c, String(Math.round(val)), x, y + 3, { size: 46, stroke: '#000', lw: 7 });
  c.restore();
}
function floatNum(c, x, y, s, color, k) { if (k <= 0 || k >= 1) return; text(c, s, x, y - 70 * eo(k), { size: 64, color, stroke: '#000', lw: 9, alpha: 1 - seg(k, .7, 1) }); }

// ---------- 헤더 / HUD ----------
function drawHeader(c, t, st) {
  c.save();
  c.save(); c.beginPath(); c.arc(270, 235, 82, 0, 7); c.clip(); c.fillStyle = '#0d1630'; c.fill(); drawImg(c, IMG.sov, 270, 255, 230); c.restore();
  c.beginPath(); c.arc(270, 235, 82, 0, 7); c.lineWidth = 5; c.strokeStyle = C.sov; c.stroke();
  text(c, 'VS', 540, 240, { size: 92, stroke: '#000', lw: 10 });
  c.save(); c.globalAlpha = st.prosGone ? .35 : 1; rrect(c, 728, 150, 164, 170, 18); c.fillStyle = '#fff'; c.fill(); drawImg(c, IMG.logo, 810, 235, 118, { filter: st.prosGone ? 'grayscale(1)' : 'none' }); c.restore();
  text(c, M.champion.name, 270, 345, { size: 50, color: C.sov, stroke: '#000', lw: 8 });
  text(c, M.challenger.name, 810, 345, { size: 50, color: C.pros, stroke: '#000', lw: 8, alpha: st.prosGone ? .45 : 1 });
  if (st.prosGone) { c.strokeStyle = C.pros; c.lineWidth = 6; c.beginPath(); c.moveTo(735, 347); c.lineTo(885, 347); c.stroke(); }
  c.restore();
}
function drawLog(c, t, st) {
  const e = st.e; if (!e.date) return;
  const k = eo(seg(st.u, 0, .16)), y = 1040, h = 210, x = 60, w = 960, col = ACTOR_COLOR[e.actor] || '#fff';
  c.save(); c.globalAlpha = k; c.translate(0, (1 - k) * 30);
  rrect(c, x, y, w, h, 20); c.fillStyle = 'rgba(12,18,36,.92)'; c.fill(); c.lineWidth = 4; c.strokeStyle = col; c.stroke();
  text(c, e.date, x + 30, y + 52, { align: 'left', size: 58, color: '#fff' });
  // 행동 주체 칩
  c.font = font(34); const dw = c.measureText(e.date).width; c.font = font(30, false, 800);
  const chip = e.actor, cw = c.measureText(chip).width + 36, cx = x + 30 + dw * 58 / 34 + 26;
  rrect(c, cx, y + 30, cw, 46, 23); c.fillStyle = col; c.fill();
  text(c, chip, cx + cw / 2, y + 54, { display: false, size: 30, weight: 900, color: '#05060A' });
  // 종류 태그
  const tag = e.kind, tagCol = e.kind === '판정' ? C.judge : e.kind === '공격' ? C.pros : e.kind.includes('CHANGE') ? C.gold : C.sov;
  c.font = font(26, false, 900); const tw = c.measureText(tag).width + 28;
  rrect(c, x + w - 30 - tw, y + 32, tw, 42, 8); c.lineWidth = 3; c.strokeStyle = tagCol; c.stroke();
  text(c, tag, x + w - 30 - tw / 2, y + 54, { display: false, size: 26, weight: 900, color: tagCol });
  text(c, e.skill, x + 30, y + 125, { align: 'left', size: 56, color: col === C.judge ? '#fff' : col, stroke: '#000', lw: 6 });
  text(c, e.desc + (e.drumSkill ? `   ·  ${e.drumSkill}` : ''), x + 30, y + 180, { align: 'left', display: false, size: 30, weight: 600, color: 'rgba(255,255,255,.82)' });
  c.restore();
}
function hpCard(c, x, y, w, h, o) {
  rrect(c, x, y, w, h, 16); c.fillStyle = 'rgba(14,20,38,.95)'; c.fill(); c.lineWidth = 3; c.strokeStyle = o.border; c.stroke();
  text(c, o.name, x + 24, y + 34, { align: 'left', size: 34, color: o.border });
  if (o.sub) text(c, o.sub, x + w - 24, y + 34, { align: 'right', display: false, size: 24, weight: 800, color: o.subCol || 'rgba(255,255,255,.75)' });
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
function drawHUD(c, t, st) {
  const y = 1268, h = 176;
  hpCard(c, 60, y, 470, h, {
    name: M.champion.name, sub: M.champion.titles[st.title], subCol: st.title === 2 ? C.gold : 'rgba(255,255,255,.75)', border: st.isPres ? C.gold : C.sov,
    hp: st.sov, barCol: st.isPres ? C.gold : null, chips: M.champion.chips, chipOn: st.isPres ? C.gold : C.sov, on: ch => st.lit.has(ch),
  });
  if (!st.prosGone) hpCard(c, 550, y, 470, h, {
    name: M.challenger.name, sub: '1948~', border: C.pros, hp: st.pros, chips: M.challenger.chips, chipOn: C.pros, on: () => false, dead: ch => st.lim.has(ch),
  });
  else { rrect(c, 550, y, 470, h, 16); c.fillStyle = 'rgba(14,20,38,.6)'; c.fill(); c.setLineDash([10, 8]); c.lineWidth = 2; c.strokeStyle = 'rgba(255,255,255,.25)'; c.stroke(); c.setLineDash([]);
    text(c, '검찰청 1948–2026', 785, y + 62, { size: 38, color: 'rgba(255,255,255,.5)' }); text(c, '→ 공소청 · 중수청', 785, y + 116, { display: false, size: 28, weight: 800, color: 'rgba(255,255,255,.45)' }); }
  text(c, '※ 게임식 비유 연출 · 공격/방어는 실제 위법성 판단이 아닙니다', 540, 1478, { display: false, size: 22, weight: 600, color: 'rgba(255,255,255,.45)' });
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
function vignette(c, col, a) { const g = c.createRadialGradient(540, 960, 300, 540, 960, 1150); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, col); c.save(); c.globalAlpha = a; c.fillStyle = g; c.fillRect(0, 0, W, H); c.restore(); }
function stampBox(c, x, y, s, col, k, size = 72, rot = -.06) {
  if (k <= 0) return; const sc = lerp(1.8, 1, back(clamp(k * 1.4))); c.save(); c.translate(x, y); c.rotate(rot); c.scale(sc, sc); c.globalAlpha = clamp(k * 3);
  c.font = font(size); const w = c.measureText(s).width + 50, h = size + 36; rrect(c, -w / 2, -h / 2, w, h, 12);
  c.fillStyle = 'rgba(5,6,10,.85)'; c.fill(); c.lineWidth = 7; c.strokeStyle = col; c.stroke(); text(c, s, 0, 4, { size, color: col }); c.restore();
}
function letterbox(c, k, t) {
  if (k <= 0) return; c.save();
  for (const [y0, dir, col] of [[0, 1, '155,77,255'], [H, -1, '54,224,255']]) {
    const hh = 120 * eo(k), y = dir > 0 ? y0 : y0 - hh;
    const g = c.createLinearGradient(0, y, 0, y + hh); g.addColorStop(dir > 0 ? 0 : 1, 'rgba(5,6,10,1)'); g.addColorStop(dir > 0 ? 1 : 0, `rgba(${col},.0)`);
    c.fillStyle = g; c.fillRect(0, y, W, hh);
    const ly = dir > 0 ? y + hh - 4 : y + 4; c.shadowColor = `rgb(${col})`; c.shadowBlur = 30; c.fillStyle = `rgba(${col},${.9 + .1 * Math.sin(t * 9)})`; c.fillRect(0, ly - 3, W, 6); c.shadowBlur = 0;
  }
  c.restore();
}

// ---------- 이벤트별 연출 ----------
// under: 헤더/HUD 아래(아레나 레이어), over: 최상위
const E = {};
E.intro = {
  fighters(c, t, st, u) {
    const dk = seg(u, 0, .3), dy = lerp(DRUM.y - 360, DRUM.y, ei(dk));
    drawPros(c, t, st);
    { const sk = seg(u, .3, 1.0); const sy = lerp(SOV.y - 40, SOV.y, eo(sk)); drawSov(c, t, st, { y: sy, hitFlash: u > .9 && u < 1.1 ? .4 : 0 }); }
    drawDrum(c, t, st, { y: dy });
  },
  under(c, t, st, u) { ring(c, DRUM.x, DRUM.y + 90, seg(u, .3, .9), C.drumHi, 40, 520, 14, .3); burst(c, DRUM.x, DRUM.y + 80, seg(u, .3, .75), '#9cc0ff', 18, 200, 4); ring(c, SOV.x, SOV.y + 150, seg(u, .9, 1.5), C.sov, 60, 420, 10, .3); },
  over(c, t, st, u) {
    const k = 1, out = seg(u, 2.1, 2.4);
    text(c, '청통대제  VS  검찰청', 540, 470, { size: 74, stroke: '#000', lw: 10, alpha: k * (1 - out), color: '#fff' });
    text(c, '턴제 전투 연대기  2018 → 2026', 540, 545, { display: false, size: 34, weight: 900, color: C.gold, stroke: '#000', lw: 6, alpha: k * (1 - out) });
    if (u > 1.0) text(c, '위압감  -3', PROS.x, PROS.y + 230 - 40 * eo(seg(u, 1.0, 1.8)), { size: 40, color: C.pros, stroke: '#000', lw: 7, alpha: 1 - seg(u, 1.6, 2.0) });
  },
};
E.attack = {
  under(c, t, st, u) {
    const e = st.e;
    if (e.style === 'doc') for (let i = 0; i < e.n; i++) {
      const k = seg(u, .25 + i * .08, .55 + i * .08); if (k > 0 && k < 1) {
        const x = lerp(PROS_SRC.x, SOV_HIT.x + i * 20, eio(k)), y = lerp(PROS_SRC.y - 40 * i, SOV_HIT.y - 20 + i * 30, k) - Math.sin(k * Math.PI) * 120;
        c.save(); c.translate(x, y); c.rotate(-k * 6 + i); rrect(c, -36, -46, 72, 92, 6); c.fillStyle = '#f4f4f4'; c.fill();
        c.fillStyle = C.pros; c.fillRect(-36, -46, 72, 18); text(c, '기소', 0, 8, { display: false, size: 22, weight: 900, color: '#222' }); c.restore();
        c.save(); c.globalAlpha = .4; c.strokeStyle = C.pros; c.lineWidth = 6; c.beginPath(); c.moveTo(x + 60, y); c.lineTo(x + 140, y + 10); c.stroke(); c.restore();
      }
      burst(c, SOV_HIT.x + i * 20, SOV_HIT.y + i * 30, seg(u, .55 + i * .08, .9 + i * .08), '#ffd2c8', 14, 150, 10 + i);
    }
    if (e.style === 'probe') {
      const k = seg(u, .2, .55); if (u > .2 && u < .9) {
        const a = 1 - seg(u, .7, .9); c.save(); c.globalAlpha = .35 * a; const g = c.createLinearGradient(PROS_SRC.x, 0, SOV_HIT.x, 0); g.addColorStop(0, C.pros); g.addColorStop(1, 'rgba(255,90,60,0)');
        c.fillStyle = g; c.beginPath(); c.moveTo(PROS_SRC.x - 60, PROS_SRC.y); c.lineTo(SOV_HIT.x, SOV_HIT.y - 200 * eo(k)); c.lineTo(SOV_HIT.x, SOV_HIT.y + 200 * eo(k)); c.closePath(); c.fill(); c.restore();
        const mx = SOV_HIT.x + Math.sin(u * 12) * 60, my = SOV_HIT.y + Math.cos(u * 9) * 50; c.save(); c.globalAlpha = a; c.lineWidth = 12; c.strokeStyle = C.pros;
        c.beginPath(); c.arc(mx, my, 60, 0, 7); c.stroke(); c.beginPath(); c.moveTo(mx + 42, my + 42); c.lineTo(mx + 100, my + 100); c.stroke(); c.restore();
      }
      burst(c, SOV_HIT.x, SOV_HIT.y, seg(u, .55, .9), '#ffd2c8', 10, 120, 21);
    }
    if (e.style === 'aides') {
      const r = rng(5);
      for (let i = 0; i < 2; i++) {
        const base = SOV_HIT.y - 60 + i * 150, pull = eio(seg(u, .6, 1.0));
        const ax = lerp(SOV.x + 190 + i * 30, 640, pull), ay = lerp(base, 600 + i * 120, pull);
        c.save(); c.fillStyle = '#6b7a99'; c.beginPath(); c.arc(ax, ay, 38, 0, 7); c.fill(); c.lineWidth = 4; c.strokeStyle = '#fff'; c.stroke();
        text(c, e.aides[i], ax, ay + 60, { display: false, size: 24, weight: 900, stroke: '#000', lw: 5 }); c.restore();
        const ck = seg(u, .3 + i * .1, .6);
        if (ck > 0) { c.save(); c.strokeStyle = C.pros; c.lineWidth = 8; c.setLineDash([18, 10]); c.beginPath(); c.moveTo(PROS_SRC.x - 80, PROS_SRC.y); c.lineTo(lerp(PROS_SRC.x - 80, ax, ck), lerp(PROS_SRC.y, ay, ck)); c.stroke(); c.restore(); }
        burst(c, ax, ay, seg(u, .6, .9), '#ffd2c8', 10, 90, 30 + i);
      }
    }
    if (e.style === 'chain') drawChain(c, u, e.n === 2 ? 1.25 : 1, seg(u, .25, .62), 0);
  },
  fighterHit(st, u) { const e = st.e; return 1 - seg(u, e.hit, e.hit + .25) || 0; },
  over(c, t, st, u) {
    const e = st.e; floatNum(c, SOV_BADGE.x + 20, SOV_BADGE.y - 40, String(e.sov), C.bad, seg(u, e.hit, e.hit + .8));
    // 검찰 발사 반동: 카드 펄스
    const p = seg(u, .1, .3); if (p > 0 && p < 1) ring(c, PROS.x, PROS.y, p, C.pros, 100, 220, 8);
  },
};
function drawChain(c, u, big, close, breakK) {
  if (close <= 0) return; const R = lerp(320, 180, eo(close)) * big, cx = SOV_HIT.x, cy = SOV_HIT.y, n = 22, r = rng(9);
  c.save();
  for (let i = 0; i < n; i++) {
    const a = i / n * 6.283 + u * .6; let x = cx + Math.cos(a) * R, y = cy + Math.sin(a) * R * .75;
    if (breakK > 0) { const d = 260 * eo(breakK) * (0.6 + r()); x += Math.cos(a) * d; y += Math.sin(a) * d + 300 * breakK * breakK; }
    c.globalAlpha = 1 - breakK; c.save(); c.translate(x, y); c.rotate(a + (i % 2) * 1.57 + breakK * r() * 6); c.lineWidth = 9; c.strokeStyle = '#c9ced8';
    c.beginPath(); c.ellipse(0, 0, 22, 12, 0, 0, 7); c.stroke(); c.strokeStyle = C.pros; c.lineWidth = 3; c.stroke(); c.restore();
  }
  if (close >= 1 && breakK < 1) { c.globalAlpha = 1 - breakK; c.fillStyle = C.pros; rrect(c, cx - 34, cy + R * .75 - 10, 68, 56, 10); c.fill(); c.lineWidth = 10; c.strokeStyle = C.pros; c.beginPath(); c.arc(cx, cy + R * .75 - 10, 22, Math.PI, 0); c.stroke(); }
  c.restore();
}
E.judge = {
  under(c, t, st, u) { const e = st.e; if (e.breakChain) drawChain(c, u, 1.25, 1, seg(u, .42, 1.0)); },
  over(c, t, st, u) {
    const e = st.e, good = e.verdict === 'good', col = good ? C.good : C.bad;
    // 중립 판정 연출: 회색 톤 + 의사봉
    c.save(); c.globalAlpha = .45 * (1 - seg(u, 1.0, e.dur)); c.fillStyle = '#15171c'; c.fillRect(ARENA.x, ARENA.y, ARENA.w, ARENA.h); c.restore();
    const sw = u < .42 ? -1.1 + 1.1 * ei(seg(u, .1, .42)) : 0, gx = 540, gy = 600;
    c.save(); c.translate(gx + 120, gy + 40); c.rotate(sw); c.fillStyle = '#c8a46a'; c.fillRect(-14, -10, 28, 190); c.fillStyle = '#e8d3a8'; rrect(c, -80, -60, 160, 70, 14); c.fill(); c.restore();
    c.fillStyle = '#9b7a45'; rrect(c, gx - 30, gy + 100, 210, 40, 10); c.fill();
    ring(c, gx + 80, gy + 105, seg(u, .42, .9), '#fff', 20, 260, 10, .35);
    text(c, '판정 이벤트', 540, ARENA.y + 70, { display: false, size: 28, weight: 900, color: C.judge, alpha: seg(u, 0, .2) });
    stampBox(c, 540, 860, e.skill, col, seg(u, .42, .7), e.skill.length > 6 ? 58 : 76);
    floatNum(c, SOV_BADGE.x + 20, SOV_BADGE.y - 40, (e.sov > 0 ? '+' : '') + e.sov, e.sov > 0 ? C.good : C.bad, seg(u, .42, 1.2));
    if (!good) { vignette(c, 'rgba(255,0,0,1)', .55 * (.6 + .4 * Math.sin(u * 20)) * seg(u, .42, .6));
      if (u > .7) text(c, 'HP 위험', 540, 960, { size: 44, color: C.bad, stroke: '#000', lw: 7, alpha: .5 + .5 * Math.sin(u * 25) }); }
  },
  fighterHit(st, u) { return st.e.verdict === 'bad' ? 1 - seg(u, .42, .7) : 0; },
};
E.erase = {
  under(c, t, st, u) {
    const k = seg(u, .2, .62); if (k > 0 && u < 1.2) {
      const x = lerp(DRUM.x, ARENA.x + ARENA.w, eio(k)); c.save(); c.globalAlpha = 1 - seg(u, .8, 1.2);
      const g = c.createLinearGradient(x - 260, 0, x, 0); g.addColorStop(0, 'rgba(31,79,224,0)'); g.addColorStop(1, 'rgba(92,139,255,.85)');
      c.fillStyle = g; c.fillRect(Math.max(ARENA.x, x - 260), ARENA.y + 4, Math.min(260, x - ARENA.x), ARENA.h - 8);
      c.fillStyle = '#fff'; c.fillRect(x - 6, ARENA.y + 4, 10, ARENA.h - 8); c.restore();
    }
    if (u > .62) { stampBox(c, PROS.x, PROS.y + 200, '수사권 제한', C.sov, seg(u, .62, .9), 44, .05); }
  },
  fighterHit(st, u) { return 0; }, prosHit(st, u) { return 1 - seg(u, .62, .9) || 0; },
  over(c, t, st, u) { floatNum(c, PROS_BADGE.x, PROS_BADGE.y - 40, String(st.e.pros), C.sov, seg(u, .62, 1.3)); },
};
E.classchange = {
  over(c, t, st, u) {
    const k = seg(u, 0, .25), out = seg(u, 1.6, 2.0);
    c.save(); c.globalAlpha = (1 - out) * .8; c.fillStyle = '#000'; c.fillRect(0, 590, W, 220); c.restore();
    c.save(); c.globalAlpha = 1 - out; const g = c.createLinearGradient(0, 0, W, 0); g.addColorStop(0, 'rgba(226,176,74,0)'); g.addColorStop(.5, 'rgba(226,176,74,.9)'); g.addColorStop(1, 'rgba(226,176,74,0)');
    c.fillStyle = g; c.fillRect(0, 590, W, 4); c.fillRect(0, 806, W, 4); c.restore();
    text(c, 'CLASS CHANGE', 540 + (1 - eo(k)) * 600, 665, { size: 96, color: C.gold, stroke: '#000', lw: 10, alpha: 1 - out });
    text(c, '정치인  →  야당 대표', 540, 755, { size: 52, stroke: '#000', lw: 8, alpha: seg(u, .3, .5) * (1 - out) });
    ring(c, SOV.x, SOV.y, seg(u, .3, 1.0), C.gold, 80, 400, 14);
  },
};
E.glint = {
  under(c, t, st, u) {
    const sc = sovScale(t, st), s = SOV.s * sc, base = { x: SOV.x, y: SOV.y + Math.sin(t * 2.2) * 6 - (sc - 1) * 120 }, k = seg(u, .15, .55);
    for (const p of LENS) { const [x, y] = spritePt(base, s, p); if (k > 0 && k < 1) { const a = Math.sin(k * Math.PI);
      c.save(); c.globalAlpha = a; c.fillStyle = '#fff'; c.shadowColor = '#bfe0ff'; c.shadowBlur = 40; c.beginPath(); c.ellipse(x, y, 160 * a, 8, 0, 0, 7); c.fill(); c.beginPath(); c.ellipse(x, y, 8, 110 * a, 0, 0, 7); c.fill(); c.restore(); } }
    // 16명 실루엣 공개
    const r = seg(u, .55, 1.0);
    for (let i = 0; i < 16; i++) { const a = clamp(r * 16 - i); if (a <= 0) continue; const gx = PROS.x - 165 + (i % 4) * 110, gy = PROS.y - 165 + Math.floor(i / 4) * 110;
      c.save(); c.globalAlpha = a * .92; c.fillStyle = '#e8edf7'; c.beginPath(); c.arc(gx, gy - 14, 16, 0, 7); c.fill(); rrect(c, gx - 24, gy + 6, 48, 32, 14); c.fill();
      c.strokeStyle = C.sov; c.lineWidth = 3; c.strokeRect(gx - 40, gy - 40, 80, 86); c.restore(); }
    if (u > .7) text(c, '명단 공개 16', PROS.x, PROS.y + 250, { size: 40, color: C.sov, stroke: '#000', lw: 7, alpha: seg(u, .7, .9) });
  },
  prosHit(st, u) { return 1 - seg(u, .7, .95) || 0; },
  over(c, t, st, u) { floatNum(c, PROS_BADGE.x, PROS_BADGE.y - 40, String(st.e.pros), C.sov, seg(u, .7, 1.3)); },
};
E.shield = {
  under(c, t, st, u) {
    drawChain(c, u, 1, 1, seg(u, .45, 1.1));
    const k = eo(seg(u, .1, .45)), a = 1 - seg(u, 1.0, 1.4), cx = SOV_HIT.x, cy = SOV_HIT.y + 10, rx = 230 * k, hh = 330 * k;
    if (k > 0) { c.save(); c.globalAlpha = a * .9; const g = c.createLinearGradient(cx - rx, 0, cx + rx, 0); g.addColorStop(0, 'rgba(31,79,224,.55)'); g.addColorStop(.5, 'rgba(92,139,255,.15)'); g.addColorStop(1, 'rgba(31,79,224,.55)');
      c.fillStyle = g; c.fillRect(cx - rx, cy - hh / 2, rx * 2, hh); c.strokeStyle = '#9cc0ff'; c.lineWidth = 5;
      for (const yy of [-hh / 2, -hh / 6, hh / 6, hh / 2]) { c.beginPath(); c.ellipse(cx, cy + yy, rx, rx * .22, 0, 0, 7); c.stroke(); }
      c.beginPath(); c.moveTo(cx - rx, cy - hh / 2); c.lineTo(cx - rx, cy + hh / 2); c.moveTo(cx + rx, cy - hh / 2); c.lineTo(cx + rx, cy + hh / 2); c.stroke(); c.restore(); }
  },
  over(c, t, st, u) { floatNum(c, SOV_BADGE.x + 20, SOV_BADGE.y - 40, '+' + st.e.sov, C.good, seg(u, .45, 1.2)); },
};
E.stamp = {
  drumOverride(t, st, u) {
    const e = st.e;
    if (e.n === 1) { if (u < .5) { const k = seg(u, .1, .5); return { x: lerp(DRUM.x, PROS.x, eio(k)), y: lerp(DRUM.y, PROS.y - 60, k) - Math.sin(k * Math.PI) * 420, scale: 1 + .4 * Math.sin(k * Math.PI), rot: k * 6.283 }; }
      if (u < 1.0) return { x: PROS.x, y: PROS.y - 60 + 20 * (1 - seg(u, .5, .6)), scale: 1.15 }; const k = seg(u, 1.0, 1.4); return { x: lerp(PROS.x, DRUM.x, eio(k)), y: lerp(PROS.y - 60, DRUM.y, k) - Math.sin(k * Math.PI) * 200 }; }
    const pts = [[-110, -110], [110, -110], [-110, 110], [110, 110]], times = [.35, .5, .65, .8]; let idx = times.findIndex(x => u < x);
    if (u < .2) { const k = seg(u, 0, .2); return { x: lerp(DRUM.x, PROS.x - 110, k), y: lerp(DRUM.y, PROS.y - 200, k) - Math.sin(k * 3.14) * 200, scale: .7 }; }
    if (idx === -1) { const k = seg(u, 1.0, 1.4); return { x: lerp(PROS.x + 110, DRUM.x, eio(k)), y: lerp(PROS.y + 50, DRUM.y, k) - Math.sin(k * Math.PI) * 200, scale: lerp(.7, 1, k) }; }
    const p = pts[idx], prev = idx ? times[idx - 1] : .2, k = seg(u, prev, times[idx]);
    return { x: PROS.x + p[0], y: PROS.y + p[1] - 70 - Math.sin(k * Math.PI) * 140, scale: .7 };
  },
  under(c, t, st, u) {
    const e = st.e;
    if (e.n === 1) { ring(c, PROS.x, PROS.y + 40, seg(u, .5, 1.1), C.gold, 60, 380, 16, .4); ring(c, PROS.x, PROS.y + 40, seg(u, .55, 1.2), '#fff', 40, 300, 10, .4); burst(c, PROS.x, PROS.y + 40, seg(u, .5, .9), C.gold, 20, 260, 40); }
    else [[-110, -110], [110, -110], [-110, 110], [110, 110]].forEach((p, i) => { ring(c, PROS.x + p[0], PROS.y + p[1], seg(u, [.35, .5, .65, .8][i], [.35, .5, .65, .8][i] + .5), C.gold, 20, 160, 10, .5); });
  },
  prosHit(st, u) { return st.e.n === 1 ? 1 - seg(u, .5, .8) || 0 : (u > .35 && u < .95 ? .6 : 0); },
  over(c, t, st, u) {
    const e = st.e;
    if (e.n === 1) stampBox(c, PROS.x, PROS.y + 80, e.stampText, C.gold, seg(u, .5, .8), 80, -.12);
    else [[-110, -110], [110, -110], [-110, 110], [110, 110]].forEach((p, i) => stampBox(c, PROS.x + p[0], PROS.y + p[1] + 20, e.stampText, C.gold, seg(u, [.35, .5, .65, .8][i], [.35, .5, .65, .8][i] + .2), 34, -.1 + i * .07));
    floatNum(c, PROS_BADGE.x, PROS_BADGE.y - 40, String(e.pros), C.gold, seg(u, e.hit, e.hit + .8));
  },
};
E.president = {
  under(c, t, st, u) {
    const k = seg(u, .2, 1.2);
    if (u > .2) { rays(c, SOV.x, SOV.y, t * .25, 'rgba(92,139,255,1)', 18, .12 * k); rays(c, SOV.x, SOV.y, -t * .18, 'rgba(226,176,74,1)', 12, .08 * k); }
    ring(c, SOV.x, SOV.y, seg(u, .2, 1.0), '#fff', 60, 700, 20); ring(c, SOV.x, SOV.y, seg(u, 1.2, 1.9), C.gold, 80, 560, 14);
    // 락온
    const lk = seg(u, 4.2, 4.5);
    if (lk > 0) { c.save(); c.globalAlpha = lk; c.strokeStyle = C.bad; c.lineWidth = 8; const R = lerp(260, 170, eo(lk));
      c.beginPath(); c.arc(PROS.x, PROS.y, R, 0, 7); c.stroke(); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + u; c.beginPath(); c.moveTo(PROS.x + Math.cos(a) * (R - 30), PROS.y + Math.sin(a) * (R - 30)); c.lineTo(PROS.x + Math.cos(a) * (R + 40), PROS.y + Math.sin(a) * (R + 40)); c.stroke(); } c.restore(); }
  },
  fighterHit(st, u) { return 1 - seg(u, .2, .5) || 0; },
  over(c, t, st, u) {
    // 암전 → 화이트아웃 직전
    if (u < .2) { c.save(); c.globalAlpha = .7 * seg(u, 0, .15); c.fillStyle = '#000'; c.fillRect(0, 0, W, H); c.restore(); }
    const bk = seg(u, .3, .55), bo = seg(u, 1.9, 2.2);
    if (u > .3 && u < 2.2) {
      c.save(); c.globalAlpha = 1 - bo; c.fillStyle = 'rgba(0,0,0,.78)'; c.fillRect(0, 560, W, 300); c.restore();
      text(c, 'CLASS CHANGE', 540 + (1 - eo(bk)) * 700, 640, { size: 112, color: C.gold, stroke: '#000', lw: 12, alpha: 1 - bo, shadow: C.gold, blur: 30 });
      text(c, '야당 대표  →  대통령', 540, 750, { size: 64, stroke: '#000', lw: 9, alpha: seg(u, .55, .8) * (1 - bo) });
      text(c, '2025.06.04 · 행정부 수장', 540, 820, { display: false, size: 30, weight: 900, color: C.gold, alpha: seg(u, .7, .9) * (1 - bo) });
    }
    floatNum(c, SOV_BADGE.x + 20, SOV_BADGE.y - 40, '+' + (st.e.sovTo - st.e.sov0), C.gold, seg(u, 1.4, 2.4));
    // 새 권한 해금
    if (u > 2.2) {
      const pk = seg(u, 2.2, 2.4), out = seg(u, 4.0, 4.3), x = 560, y0 = 450;
      c.save(); c.globalAlpha = pk * (1 - out); rrect(c, x, y0, 440, 420, 18); c.fillStyle = 'rgba(8,12,28,.9)'; c.fill(); c.lineWidth = 4; c.strokeStyle = C.gold; c.stroke(); c.restore();
      text(c, '새 권한 해금', x + 220, y0 + 48, { size: 40, color: C.gold, alpha: pk * (1 - out) });
      st.e.powers.forEach((p, i) => { const a = seg(u, 2.3 + i * .32, 2.45 + i * .32) * (1 - out); if (a <= 0) return;
        text(c, '✓', x + 36, y0 + 112 + i * 64, { display: false, size: 32, weight: 900, color: C.good, alpha: a });
        text(c, p, x + 66 + (1 - a) * 40, y0 + 112 + i * 64, { align: 'left', display: false, size: 30, weight: 800, alpha: a }); });
    }
    if (u > 4.2) { text(c, '위압감  ' + st.e.pros, PROS_BADGE.x + 40, PROS_BADGE.y - 60 - 50 * eo(seg(u, 4.2, 4.9)), { size: 44, color: C.bad, stroke: '#000', lw: 7, alpha: 1 - seg(u, 4.7, 5.0) }); }
  },
};
E.freeze = {
  over(c, t, st, u) {
    c.save(); c.globalAlpha = .55; c.fillStyle = '#101418'; c.fillRect(ARENA.x, ARENA.y, ARENA.w, ARENA.h); c.restore();
    text(c, '판정 이벤트', 540, ARENA.y + 70, { display: false, size: 28, weight: 900, color: C.judge });
    for (let i = 0; i < 5; i++) {
      const x = 160 + i * 190, y = 640, a = seg(u, .05 + i * .06, .25 + i * .06), fz = seg(u, .5 + i * .1, .7 + i * .1);
      if (a <= 0) continue; c.save(); c.globalAlpha = a; rrect(c, x - 75, y - 95, 150, 190, 14); c.fillStyle = fz > 0 ? `rgba(${lerp(40, 170, fz)},${lerp(48, 210, fz)},${lerp(70, 235, fz)},.9)` : '#2a3350'; c.fill();
      c.strokeStyle = '#fff'; c.lineWidth = 3; c.stroke(); text(c, '재판', x, y - 40, { display: false, size: 30, weight: 900, color: fz > .5 ? '#123' : '#fff' }); text(c, String(i + 1), x, y + 15, { size: 60, color: fz > .5 ? '#123' : '#fff' }); c.restore();
      if (fz > 0) stampBox(c, x, y + 110, '중단', C.judge, fz, 34, -.1);
    }
    text(c, st.e.note, 540, 940, { display: false, size: 34, weight: 900, color: C.gold, stroke: '#000', lw: 6, alpha: seg(u, 1.1, 1.3) });
  },
};
E.decree = {
  under(c, t, st, u) {
    const k = eo(seg(u, .15, .6)), w = 820 * k, x = 540, y = 690;
    if (k <= 0) return; c.save();
    c.fillStyle = '#0e1a46'; rrect(c, x - w / 2, y - 210, w, 420, 10); c.fill(); c.lineWidth = 6; c.strokeStyle = C.gold; c.stroke();
    c.fillStyle = C.gold; rrect(c, x - w / 2 - 22, y - 230, 30, 460, 14); c.fill(); rrect(c, x + w / 2 - 8, y - 230, 30, 460, 14); c.fill(); c.restore();
    text(c, '칙  령', x, y - 140, { size: 52, color: C.gold, alpha: seg(u, .5, .7) });
    const sk = seg(u, .9, 1.1); if (sk > 0) { const sc = lerp(2.2, 1, back(sk)); c.save(); c.translate(x, y); c.scale(sc, sc); text(c, st.e.decree, 0, 0, { size: 118, color: '#fff', stroke: '#000', lw: 10, shadow: C.drumHi, blur: 30, alpha: clamp(sk * 3) }); c.restore(); }
    const rk = seg(u, 1.2, 1.4); if (rk > 0) { c.save(); c.translate(x + 280, y + 130); c.rotate(-.2); c.scale(lerp(2, 1, eo(rk)), lerp(2, 1, eo(rk))); c.globalAlpha = rk; c.strokeStyle = C.bad; c.lineWidth = 8; rrect(c, -70, -70, 140, 140, 14); c.stroke(); text(c, '靑桶', 0, 4, { size: 56, color: C.bad }); c.restore(); }
    // 메아리: 칙령 문구가 우주로 퍼짐
    for (let i = 0; i < 5; i++) { const ek = seg(u, 1.3 + i * .18, 2.2 + i * .18); if (ek > 0 && ek < 1) { c.save(); c.translate(x, y); c.scale(1 + ek * 3, 1 + ek * 3); text(c, st.e.decree, 0, 0, { size: 118, color: C.drumHi, alpha: (1 - ek) * .5 }); c.restore(); } }
  },
  prosHit(st, u) { return 1 - seg(u, 1.0, 1.4) || 0; },
  over(c, t, st, u) { floatNum(c, PROS_BADGE.x, PROS_BADGE.y - 40, String(st.e.pros), C.drumHi, seg(u, 1.0, 1.8)); },
};
E.hypernova = {
  takeover(u) { return u < 4.2; },
  full(c, t, st, u) {
    const f = Math.floor(u * FPS);
    if (u < 2.5) {
      // 드럼통 클로즈업 + 봉인 해제
      const zk = eio(seg(u, 0, .6)), s = lerp(DRUM.s, 820, zk), dx = lerp(DRUM.x, 540, zk), dy = lerp(DRUM.y, 1080, zk);
      const dark = seg(u, 1.2, 1.4);
      c.fillStyle = C.void; c.fillRect(0, 0, W, H); rays(c, 540, 1000, t * .2, 'rgba(31,79,224,1)', 16, .15 * (1 - dark));
      const d = drawDrum(c, t, st, { x: dx, y: dy, scale: s / DRUM.s / sovScale(t, st) });
      sealGlow(c, d, seg(u, .4, .6) * (1 - seg(u, 1.4, 1.6)), 'HYPERNOVA', true);
      // 봉인 회전 3단
      const [sx, sy] = [d.x - d.s / 2 + SEAL_BIG[0] / 1254 * d.s, d.y - d.s / 2 + SEAL_BIG[1] / 1254 * d.s];
      const clicks = (u > .6) + (u > .9) + (u > 1.2); if (u > .5 && u < 1.4) { c.save(); c.translate(sx, sy); c.rotate(clicks * .8); c.strokeStyle = '#fff'; c.lineWidth = 6; for (let i = 0; i < 4; i++) { c.rotate(1.57); c.beginPath(); c.moveTo(18, 0); c.lineTo(48, 0); c.stroke(); } c.restore(); }
      if (u > .6 && u < 1.3) text(c, ['', '딸', '딸깍', '딸깍 딱'][clicks], 540, 560, { size: 90, color: C.gold, stroke: '#000', lw: 10 });
      if (dark > 0) { c.fillStyle = `rgba(0,0,0,${.75 * dark})`; c.fillRect(0, 0, W, H); }
      // 별이 떠오르고 수축
      const rk = seg(u, 1.4, 2.2), ck = seg(u, 2.2, 2.5);
      if (rk > 0) { const r = lerp(20, 190, eo(rk)) * lerp(1, .16, ei(ck)), cx = lerp(sx, 540, eo(rk)), cy = lerp(sy, 700, eo(rk));
        const g = c.createRadialGradient(cx, cy, 0, cx, cy, r * 2.4); g.addColorStop(0, '#fff'); g.addColorStop(.35, ck > 0 ? '#6fa0ff' : '#fff6d8'); g.addColorStop(1, 'rgba(92,139,255,0)');
        c.fillStyle = g; c.beginPath(); c.arc(cx, cy, r * 2.4, 0, 7); c.fill(); if (ck > 0) speedLines(c, cx, cy, t, 'rgba(180,210,255,.7)', 60, 8, lerp(500, 60, ck)); }
      if (u > 1.4) text(c, 'HYPERNOVA UNCORK', 540, 470, { size: 70, color: '#fff', stroke: C.drum, lw: 10, alpha: seg(u, 1.4, 1.6) });
      return;
    }
    // 폭발 몽타주: 3프레임마다 하드컷
    const cut = Math.floor((f - 75) / 3) % 5, cx = 540, cy = 700;
    if (cut === 0) { c.fillStyle = '#000'; c.fillRect(0, 0, W, H); speedLines(c, cx, cy, t, '#fff', 110, 11, 120); }
    else if (cut === 1) { c.fillStyle = C.drum; c.fillRect(0, 0, W, H); rays(c, cx, cy, t * 2, C.gold, 20, .7); }
    else if (cut === 2) { c.fillStyle = '#fff'; c.fillRect(0, 0, W, H); for (let i = 0; i < 9; i++) { c.strokeStyle = i % 2 ? C.drum : '#0b1020'; c.lineWidth = 40; c.beginPath(); c.arc(cx, cy, 40 + i * 120 + (u * 400 % 120), 0, 7); c.stroke(); } }
    else if (cut === 3) { c.fillStyle = '#05060A'; c.fillRect(0, 0, W, H); const g = c.createLinearGradient(cx - 160, 0, cx + 160, 0); g.addColorStop(0, 'rgba(92,139,255,0)'); g.addColorStop(.5, '#fff'); g.addColorStop(1, 'rgba(92,139,255,0)'); c.fillStyle = g; c.fillRect(cx - 160, 0, 320, H);
      c.strokeStyle = '#9cc0ff'; c.lineWidth = 12; for (let i = 0; i < 4; i++) { c.beginPath(); c.ellipse(cx, cy, 200 + i * 160 + u * 300 % 160, (200 + i * 160) * .25, 0, 0, 7); c.stroke(); } }
    else { c.fillStyle = C.drum; c.fillRect(0, 0, W, H); c.save(); c.globalAlpha = .9; drawImg(c, IMG.bars, cx, cy, 560, { filter: 'brightness(0) invert(1)' }); c.restore(); speedLines(c, cx, cy, t, 'rgba(255,255,255,.6)', 50, 12, 330); }
    // 원통형 충격파와 감마선 제트
    const jk = seg(u, 2.5, 3.4); c.save(); c.globalAlpha = .85 * (1 - seg(u, 3.6, 4.2)); c.fillStyle = '#fff'; c.fillRect(cx - 30 - 30 * jk, 0, 60 + 60 * jk, H); c.restore();
    text(c, '0', cx, cy, { size: 260, color: C.bad, stroke: '#fff', lw: 14, alpha: seg(u, 3.0, 3.1) * (1 - seg(u, 4.0, 4.2)) });
    text(c, '검찰청 HP', cx, cy - 190, { size: 56, color: '#fff', stroke: '#000', lw: 8, alpha: seg(u, 3.0, 3.1) * (1 - seg(u, 4.0, 4.2)) });
  },
  under(c, t, st, u) {
    if (u < 4.2) return; // 여파: 로고가 공소청 / 중수청으로 갈라짐
    const k = eo(seg(u, 4.3, 5.0)), w = 300, ih = w * IMG.bars.height / IMG.bars.width, x = PROS.x + 10, y = PROS.y - 10;
    const parts = [[0, .4, -1, '공소청', '기소·공소유지'], [.4, 1, 1, '중수청', '중대범죄 수사']];
    for (const [a, b, dir, nm, sub] of parts) {
      const sx = a * IMG.bars.width, sw = (b - a) * IMG.bars.width, ox = dir * 60 * k;
      c.save(); c.filter = 'grayscale(.6) brightness(.9)'; c.drawImage(IMG.bars, sx, 0, sw, IMG.bars.height, x - w / 2 + a * w + ox, y - ih / 2 + 30 * k, (b - a) * w, ih); c.restore();
      text(c, nm, x + ox + (a + b - 1) * w / 2, y + ih / 2 + 80, { size: 44, color: '#fff', stroke: '#000', lw: 7, alpha: k });
      text(c, sub, x + ox + (a + b - 1) * w / 2, y + ih / 2 + 125, { display: false, size: 24, weight: 800, color: 'rgba(255,255,255,.8)', alpha: k });
    }
    c.save(); c.globalAlpha = seg(u, 4.5, 4.8) * .8; c.fillStyle = '#000'; c.fillRect(ARENA.x + 2, 425, ARENA.w - 4, 140); c.restore();
    text(c, '검찰청  1948 – 2026', 540, 470, { size: 60, color: '#fff', stroke: '#000', lw: 8, alpha: seg(u, 4.5, 4.8) });
    text(c, '78년 · 조직 폐지', 540, 535, { size: 40, color: C.bad, stroke: '#000', lw: 6, alpha: seg(u, 4.6, 4.9) });
    text(c, st.e.note, 540, 990, { display: false, size: 28, weight: 900, color: C.gold, stroke: '#000', lw: 5, alpha: seg(u, 5.0, 5.2) });
  },
};
E.hydrogen = {
  drumOverride(t, st, u) { return null; },
  under(c, t, st, u) {
    const d = { x: DRUM.x + (sovScale(t, st) - 1) * 60, y: DRUM.y - (sovScale(t, st) - 1) * 40, s: DRUM.s * sovScale(t, st) };
    const [sx, sy] = [d.x - d.s / 2 + SEAL_SMALL[0] / 1254 * d.s, d.y - d.s / 2 + SEAL_SMALL[1] / 1254 * d.s];
    // 마개 동전 튕김
    const ck = seg(u, .1, .55), back2 = seg(u, 2.1, 2.35);
    const cyc = back2 > 0 ? lerp(sy - 300, sy, ei(back2)) : sy - Math.sin(ck * Math.PI / 2) * 300;
    c.save(); c.translate(sx, cyc); c.scale(Math.cos(u * 30), 1); c.fillStyle = C.gold; c.beginPath(); c.arc(0, 0, 18, 0, 7); c.fill(); c.restore();
    // 플라스마 기둥 + 드럼통 모양 버섯구름
    const pk = seg(u, .55, 1.0), a = 1 - seg(u, 2.2, 2.8);
    if (pk > 0) { c.save(); c.globalAlpha = a; const bw = lerp(20, 120, eo(pk)); const g = c.createLinearGradient(sx - bw, 0, sx + bw, 0); g.addColorStop(0, 'rgba(92,139,255,0)'); g.addColorStop(.5, '#e8f0ff'); g.addColorStop(1, 'rgba(92,139,255,0)');
      c.fillStyle = g; c.fillRect(sx - bw, lerp(sy, 520, eo(pk)), bw * 2, sy - lerp(sy, 520, eo(pk))); c.restore();
      const mk = eo(seg(u, .7, 1.6)), r = rng(77); c.save(); c.globalAlpha = a;
      for (let i = 0; i < 40; i++) { const px = sx + (r() - .5) * 560 * mk, py = 500 + (r() - .5) * 200 * mk, pr = (40 + r() * 70) * mk;
        const g2 = c.createRadialGradient(px, py, 0, px, py, pr); g2.addColorStop(0, i % 3 ? '#cfe0ff' : '#ffffff'); g2.addColorStop(1, 'rgba(31,79,224,0)'); c.fillStyle = g2; c.beginPath(); c.arc(px, py, pr, 0, 7); c.fill(); }
      c.strokeStyle = `rgba(255,255,255,${.6 * mk})`; c.lineWidth = 6; c.beginPath(); c.ellipse(sx, 420, 280 * mk, 50 * mk, 0, 0, 7); c.stroke(); c.beginPath(); c.ellipse(sx, 580, 280 * mk, 50 * mk, 0, 0, 7); c.stroke(); c.restore(); }
    stampBox(c, 540, 850, '특별검사 임명', C.gold, seg(u, .8, 1.1), 64, -.05);
    text(c, '조작기소 의혹 특검', 540, 950, { size: 40, stroke: '#000', lw: 7, alpha: seg(u, 1.0, 1.2) });
    text(c, st.e.note, 540, 995 - 20, { display: false, size: 1, alpha: 0 });
  },
  over(c, t, st, u) { text(c, st.e.note, 540, 1005, { display: false, size: 28, weight: 900, color: C.gold, stroke: '#000', lw: 5, alpha: seg(u, 1.2, 1.4) }); },
};
E.wins = {
  takeover(u) { return u < 1.5; },
  full(c, t, st, u) {
    const f = Math.floor(u * FPS), cut = Math.floor(f / 5) % 4;
    if (cut === 0) { c.fillStyle = C.drum; c.fillRect(0, 0, W, H); rays(c, 540, 700, t, C.gold, 22, .6); }
    else if (cut === 1) { c.fillStyle = '#000'; c.fillRect(0, 0, W, H); speedLines(c, 540, 700, t, '#fff', 100, 21, 200); }
    else if (cut === 2) { c.fillStyle = '#fff'; c.fillRect(0, 0, W, H); speedLines(c, 540, 700, t, C.drum, 90, 22, 260); }
    else { drawBG(c, t, st); rays(c, 540, 700, -t, 'rgba(92,139,255,1)', 16, .4); }
    drawSov(c, t, st, { x: 540, y: 560, scale: 1.25 });
  },
  fighters(c, t, st, u) { const k = eo(seg(u, 1.5, 2.0)); drawSov(c, t, st, { x: lerp(540, 420, k), y: lerp(560, 600, k), scale: lerp(1.25, 1.15, k) }); drawDrum(c, t, st, { x: 650, y: 850, scale: 1.2 }); },
  over(c, t, st, u) {
    const k = seg(u, .05, .2), sc = lerp(1.7, 1, back(k));
    c.save(); c.translate(540, 820); c.scale(sc, sc);
    text(c, M.champion.name, 0, 0, { size: 120, color: C.sov, stroke: '#fff', lw: 14, alpha: clamp(k * 3) }); text(c, M.champion.name, 0, 0, { size: 120, color: C.sov, stroke: '#000', lw: 5, alpha: clamp(k * 3) });
    text(c, 'WINS!', 0, 130, { size: 150, color: '#fff', stroke: '#000', lw: 14, alpha: clamp(k * 3) }); c.restore();
  },
};
E.disclaimer = {
  fighters(c, t, st, u) { drawSov(c, t, st, { x: 420, y: 600, scale: 1.15, alpha: .35 }); drawDrum(c, t, st, { x: 650, y: 850, scale: 1.2, alpha: .35 }); },
  over(c, t, st, u) {
    const k = seg(u, 0, .3); c.save(); c.globalAlpha = k; rrect(c, 60, 430, 960, 640, 24); c.fillStyle = 'rgba(8,10,20,.94)'; c.fill(); c.lineWidth = 3; c.strokeStyle = 'rgba(255,255,255,.4)'; c.stroke(); c.restore();
    text(c, '알립니다', 540, 500, { size: 54, color: C.gold, alpha: k });
    st.e.lines.forEach((l, i) => text(c, '·  ' + l, 100, 590 + i * 76, { align: 'left', display: false, size: 27, weight: 700, color: 'rgba(255,255,255,.9)', alpha: seg(u, .2 + i * .08, .4 + i * .08) }));
    text(c, '실제 사건 연표(사용자 제공)를 게임 형식으로 압축한 풍자 영상', 540, 1035, { display: false, size: 24, weight: 700, color: 'rgba(255,255,255,.55)', alpha: k });
  },
};

// ---------- 프레임 ----------
function drawScene(c, t) {
  const st = state(t), e = st.e, u = st.u, R = E[e.type] || {};
  drawBG(c, t, st);
  if (R.takeover && R.takeover(u)) { R.full(c, t, st, u); }
  else {
    drawArena(c, t, st);
    if (R.fighters) R.fighters(c, t, st, u);
    else {
      const ph = R.prosHit ? R.prosHit(st, u) : 0, fh = R.fighterHit ? R.fighterHit(st, u) : 0;
      drawPros(c, t, st, { hitFlash: ph > 0 && ph < 1 ? ph : 0 });
      const prk = Math.sin(t * 2.2) * 6; drawSov(c, t, st, { hitFlash: fh > 0 && fh < 1 ? fh : 0 });
      const ov = R.drumOverride && R.drumOverride(t, st, u); const d = drawDrum(c, t, st, ov || {});
      if (st.isPres && !ov) sealGlow(c, d, .55 + .2 * Math.sin(t * 4), 'both', e.type === 'president' && u > 1.2 && u < 4.2);
      else if (e.type === 'president') sealGlow(c, d, seg(u, .6, 1.2), 'both', u > 1.2);
    }
    if (R.under) R.under(c, t, st, u);
    if (!st.prosGone && !(R.fighters)) badge(c, PROS_BADGE.x, PROS_BADGE.y, st.pros, 'pros', { lock: st.isPres });
    if (!(e.type === 'wins' || e.type === 'disclaimer')) badge(c, SOV_BADGE.x, SOV_BADGE.y, st.sov, 'sov', { gold: st.isPres });
  }
  drawHeader(c, t, st); drawLog(c, t, st); drawHUD(c, t, st);
  if (e.phase && st.u < .55) { // 페이즈 전환 배너
    const k = seg(st.u, 0, .15), o = seg(st.u, .4, .55); c.save(); c.globalAlpha = (1 - o); c.fillStyle = 'rgba(0,0,0,.75)'; c.fillRect(0, 470, W, 110); c.restore();
    text(c, M.phases[e.phase], 540 + (1 - eo(k)) * -700, 525, { size: 50, color: C.gold, stroke: '#000', lw: 8, alpha: 1 - o });
  }
  if (R.over && !(R.takeover && R.takeover(u) && e.type === 'hypernova')) R.over(c, t, st, u);
  const pres = EV.find(x => x.type === 'president'), dis = EV.find(x => x.type === 'disclaimer');
  letterbox(c, t < dis.start ? seg(t - pres.start, .3, .55) : 1 - seg(t - dis.start, 0, .4), t);
}
function drawFrame(f) {
  const t = f / FPS, fs = fxState(t);
  sctx.setTransform(1, 0, 0, 1, 0, 0); sctx.globalAlpha = 1; sctx.globalCompositeOperation = 'source-over'; sctx.filter = 'none';
  drawScene(sctx, t);
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = 'source-over'; ctx.fillStyle = C.void; ctx.fillRect(0, 0, W, H);
  ctx.translate(W / 2 + fs.sx, H / 2 + fs.sy); ctx.rotate(fs.rot); const z = 1 + (Math.abs(fs.sx) + Math.abs(fs.sy)) / 900; ctx.scale(z, z); ctx.translate(-W / 2, -H / 2);
  if (fs.rgb > .5) {
    for (const [cnv, cc, col] of [[T1, t1ctx, '#f00'], [T2, t2ctx, '#0ff']]) { cc.globalCompositeOperation = 'source-over'; cc.drawImage(S, 0, 0); cc.globalCompositeOperation = 'multiply'; cc.fillStyle = col; cc.fillRect(0, 0, W, H); }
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
  await document.fonts.ready; EV = []; build(match); buildFX();
  return { total: TOTAL, frames: Math.ceil(TOTAL * FPS) };
}
function frameJPEG(f, q = .93) { drawFrame(f); return cv.toDataURL('image/jpeg', q); }
function cues() { return EV.map(e => ({ type: e.type, start: e.start, dur: e.dur, hit: e.hit, n: e.n || 1, style: e.style || '', verdict: e.verdict || '' })); }
window.BATTLE = { init, drawFrame, frameJPEG, cues };
