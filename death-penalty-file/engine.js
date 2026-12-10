// ============================================================
// 엔진: 캡션, HUD, 장 전환, 종이, 카메라, render(t)
// ============================================================
const capLayer = document.getElementById('cap');
const hud = document.getElementById('hud');
const wipe = document.getElementById('wipe');
const flash = document.getElementById('flash');
const fade = document.getElementById('fade');

// ---------- 캡션 (내레이션 한 줄 = 캡션 바) ----------
const CAP_SIZE = 42, CAP_MAX = 1500;
const CAP_HL = ['집행', '존치', '선고', '확정', '사실상 미집행', '오판', '되돌릴 수 없', '응보적 정의', '응보', '확실', '가설', '입증되지 않', '억지 효과',
  '무기징역', '종신형', '순확대', '재검토', '현상 유지', '폐지', '집행 유예', '가치', '권력', '서명', '4.1퍼센트', '영 퍼센트', '1997년', '2010년', '2012년', '2013년', '2014년'];
let CAPS = [];   // {t0, t1, chunks:[{t0,t1,text}]}
function chunkLine(text, t0, t1) {
  // 쉼표·마침표 뒤에서 우선 나누고, 그래도 넓으면 띄어쓰기에서 나눈다
  const fits = s => measure(s, CAP_SIZE, F.sans, 900) <= CAP_MAX;
  let parts = [];
  if (fits(text)) parts = [text];
  else {
    const pieces = text.split(/(?<=[,.?!])\s+/);
    let cur = '';
    for (const p of pieces) {
      const nx = cur ? cur + ' ' + p : p;
      if (fits(nx)) cur = nx; else { if (cur) parts.push(cur); cur = p; }
    }
    if (cur) parts.push(cur);
    parts = parts.flatMap(p => fits(p) ? [p] : wrap(p, CAP_SIZE, F.sans, 900, CAP_MAX * 0.98));
  }
  const n = parts.reduce((a, p) => a + p.length, 0);
  let tt = t0; const out = [];
  for (const p of parts) { const d = (t1 - t0) * p.length / n; out.push({ t0: tt, t1: tt + d, text: p }); tt += d; }
  return out;
}
function buildCaps() {
  const ls = TL.lines;
  CAPS = ls.map((l, i) => {
    const next = ls[i + 1];
    const hold = Math.max(l.t1 + 0.6, l.t0 + 1.8);
    const end = next ? Math.min(next.t0, hold + 0.4) : l.t1 + 1.2;
    const ch = chunkLine(l.text, l.t0, l.t1);
    ch[ch.length - 1].t1 = end;
    return { t0: l.t0, t1: end, chunks: ch, dark: false };
  });
}
let capKey = '', capG = null, capInfo = null;
function capUpdate(t, dark) {
  let c = null, k = -1;
  for (let i = 0; i < CAPS.length; i++) { if (CAPS[i].t0 <= t && t < CAPS[i].t1) { c = CAPS[i]; k = i; } if (CAPS[i].t0 > t) break; }
  if (!c) { if (capG) { capG.remove(); capG = null; capKey = ''; } return; }
  let j = c.chunks.findIndex(ch => t >= ch.t0 && t < ch.t1); if (j < 0) j = c.chunks.length - 1;
  const key = k + ':' + j + ':' + dark;
  if (key !== capKey) {
    if (capG) capG.remove();
    capKey = key;
    capG = el('g', {}, capLayer);
    const text = c.chunks[j].text;
    const w = measure(text, CAP_SIZE, F.sans, 900), padX = 32, h = CAP_SIZE * 1.72;
    const inner = el('g', {}, capG);
    el('rect', { x: -w / 2 - padX + 7, y: -h / 2 + 7, width: w + padX * 2, height: h, rx: 14, fill: dark ? '#14100c' : C.teal, class: 'mul' }, inner);
    el('rect', { x: -w / 2 - padX, y: -h / 2, width: w + padX * 2, height: h, rx: 14, fill: dark ? C.cream : C.ink }, inner);
    const te = el('text', { x: -w / 2, y: CAP_SIZE * 0.36, 'font-size': CAP_SIZE, 'font-family': F.sans, 'font-weight': 900 }, inner);
    paint(te, text, dark ? C.ink : C.cream, CAP_HL.map(h2 => [h2, dark ? C.red : C.must]));
    capInfo = { first: j === 0, t0: c.chunks[j].t0 };
  }
  const p = capInfo.first ? seg(t, capInfo.t0, capInfo.t0 + 0.3) : 1;
  tf(capG, 960, 990 + 30 * (1 - E.out(p)), lerp(0.94, 1, E.back(p)), -0.6);
}

// ---------- HUD ----------
let CHAPS = [];   // {n, title, t0, t1, short}
let hudUpdate = () => {};
function buildHud() {
  const hg = el('g', {}, hud);
  const caseNo = txt(hg, 'CASE 2026-0001 · 사형 집행 검토 파일', { x: 60, y: 62, 'font-size': 22, 'font-family': F.mono, 'font-weight': 800 });
  const chip = el('g', {}, hg);
  const chipBg = el('rect', { x: 60, y: 76, height: 40, rx: 6 }, chip);
  const chipA = txt(chip, '', { x: 74, y: 104, 'font-size': 24, 'font-family': F.sans, 'font-weight': 900 });
  const chipB = txt(chip, '', { y: 104, 'font-size': 24, 'font-family': F.sans, 'font-weight': 900 });
  const right = el('g', {}, hg);
  const pg = txt(right, '', { x: 1860, y: 62, 'font-size': 22, 'font-family': F.mono, 'font-weight': 800, 'text-anchor': 'end' });
  const bars = [];
  for (let i = 0; i < 14; i++) bars.push(el('rect', { x: 1860 - (14 - i) * 22, y: 78, width: 16, height: 14, rx: 2 }, right));
  hudUpdate = (t, dark) => {
    const ch = CHAPS.find(c => t >= c.t0 && t < c.t1);
    show(hg, !!ch && t > 2.0);
    if (!ch) return;
    const ink = dark ? C.cream : C.ink;
    caseNo.setAttribute('fill', ink);
    chipBg.setAttribute('fill', dark ? C.cream : C.ink);
    chipA.textContent = 'FILE ' + String(ch.n).padStart(2, '0'); chipA.setAttribute('fill', dark ? C.red : C.must);
    chipB.textContent = ch.short; chipB.setAttribute('fill', dark ? C.ink : C.cream);
    const wa = measure(chipA.textContent, 24, F.sans), wb = measure(ch.short, 24, F.sans);
    chipB.setAttribute('x', 74 + wa + 14); chipBg.setAttribute('width', wa + wb + 42);
    pg.textContent = `검토 ${String(ch.n).padStart(2, '0')} / 14`; pg.setAttribute('fill', ink);
    bars.forEach((b, i) => { b.setAttribute('fill', i < ch.n ? (i === ch.n - 1 ? C.red : ink) : 'none'); b.setAttribute('stroke', ink); b.setAttribute('stroke-width', 2); });
  };
}

// ---------- 망점 와이프 (장 전환) ----------
let WIPES = [];
let wipeUpdate = () => {};
function buildWipe() {
  const dotsG = el('g', {}, wipe);
  const dots = [];
  for (let y = 0; y <= 1080 + 80; y += 80) for (let x = 0; x <= 1920 + 80; x += 80) dots.push({ el: el('circle', { cx: x, cy: y, r: 0 }, dotsG), x, y });
  wipeUpdate = (t) => {
    const w = WIPES.find(([b]) => Math.abs(t - b) < 0.24);
    show(dotsG, !!w);
    if (!w) return;
    dotsG.setAttribute('fill', w[1]);
    const u = (t - w[0] + 0.24) / 0.48;
    dots.forEach(d => {
      const delay = (d.x / 1920 * 0.6 + d.y / 1080 * 0.4) * 0.35;
      const p = clamp((u - delay) / 0.65);
      d.el.setAttribute('r', (Math.sin(p * Math.PI) * 62).toFixed(1));
    });
  };
}

// ---------- 종이와 먼지 ----------
function buildPaper() {
  const cv = document.getElementById('paper'), ctx = cv.getContext('2d');
  const r = rng(3);
  const small = document.createElement('canvas'); small.width = 96; small.height = 54;
  const sctx = small.getContext('2d'); const sim = sctx.createImageData(96, 54);
  for (let i = 0; i < sim.data.length; i += 4) { const v = 242 + r() * 13; sim.data[i] = sim.data[i + 1] = sim.data[i + 2] = v; sim.data[i + 3] = 255; }
  sctx.putImageData(sim, 0, 0);
  ctx.imageSmoothingEnabled = true; ctx.drawImage(small, 0, 0, 1920, 1080);
  const base = ctx.getImageData(0, 0, 1920, 1080);
  for (let i = 0; i < base.data.length; i += 4) {
    const n = (r() - 0.5) * 24;
    base.data[i] = clamp(base.data[i] + n, 0, 255); base.data[i + 1] = clamp(base.data[i + 1] + n - 1, 0, 255); base.data[i + 2] = clamp(base.data[i + 2] + n - 6, 0, 255);
  }
  ctx.putImageData(base, 0, 0);
  const gr = ctx.createRadialGradient(960, 540, 400, 960, 540, 1150);
  gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(1, 'rgba(110,90,70,0.38)');
  ctx.fillStyle = gr; ctx.fillRect(0, 0, 1920, 1080);
  ctx.strokeStyle = 'rgba(140,120,100,0.16)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(960, 0); ctx.lineTo(962, 1080); ctx.stroke();
}
function drawFx(frame) {
  const cv = document.getElementById('fx'), ctx = cv.getContext('2d');
  ctx.clearRect(0, 0, 1920, 1080);
  const r = rng(1000 + Math.floor(frame / 2));
  ctx.fillStyle = 'rgba(250,242,226,0.7)';
  for (let i = 0; i < 420; i++) { ctx.beginPath(); ctx.arc(r() * 1920, r() * 1080, 0.6 + r() * 1.6, 0, 7); ctx.fill(); }
  ctx.fillStyle = 'rgba(42,33,28,0.25)';
  for (let i = 0; i < 80; i++) { ctx.beginPath(); ctx.arc(r() * 1920, r() * 1080, 0.6 + r() * 1.2, 0, 7); ctx.fill(); }
}

// ---------- 카메라 ----------
// card.spec.cam = [[at, d, dur, x, y, s], ...]: at+d 시각부터 dur 동안 (x,y)를 화면 중앙에 두고 배율 s로 이동
function camFor(c, t) {
  const t1 = c.t1;
  const push = c.spec.push ?? 0.03;
  const pc = c.spec.pc || [960, 520];
  let st = { x: 960, y: 540, s: 1 };
  let cur = { ...st };
  for (const k of (c.spec.cam || [])) {
    const [a, d, dur, x, y, s] = k;
    const k0 = at2t(a, d);
    const p = E.io(seg(t, k0, k0 + dur));
    cur = { x: lerp(cur.x, x, p), y: lerp(cur.y, y, p), s: lerp(cur.s, s, p) };
  }
  const pp = E.io(seg(t, c.t0, Math.min(t1, c.t0 + 30)));
  const s = cur.s * (1 + push * pp);
  const x = cur.x + (pc[0] - cur.x) * 0;
  return { x, y: cur.y, s };
}

// ---------- render ----------
const boilT = document.getElementById('boilT');
let FADE = null;
function render(t) {
  const frame = Math.round(t * FPS);
  boilT.setAttribute('seed', 1 + (Math.floor(t * 10) % 40));
  let act = CARDS[0];
  for (const c of CARDS) { if (c.t0 <= t) act = c; else break; }
  for (const c of CARDS) { if (c !== act) { if (c._on) { show(c.g, false); c._on = false; } } }
  if (!act._on) { show(act.g, true); act._on = true; }
  act.update(t);
  const dark = act.mode === 'dark';
  // 카메라
  const cm = camFor(act, t);
  let dx = 0, dy = 0;
  for (const [t0, a, d] of SHAKES) {
    if (t >= t0 && t < t0 + d) { const k = 1 - (t - t0) / d; dx += a * k * k * Math.sin(t * 91 + t0); dy += a * k * k * Math.cos(t * 77 + t0 * 3); }
  }
  cam.setAttribute('transform', `translate(${(960 - cm.x * cm.s + dx).toFixed(2)} ${(540 - cm.y * cm.s + dy).toFixed(2)}) scale(${cm.s.toFixed(4)})`);
  let fl = 0;
  for (const [f, k] of FLASHES) if (t >= f && t < f + 0.3) fl = Math.max(fl, k * Math.pow(1 - (t - f) / 0.3, 2));
  op(flash, fl);
  op(fade, FADE ? seg(t, FADE[0], FADE[1]) : 0);
  capUpdate(t, dark);
  hudUpdate(t, dark);
  wipeUpdate(t);
  drawFx(frame);
}

async function init() {
  TL = await (await fetch('timeline.json')).json();
  for (const l of TL.lines) L[l.id] = l;
  window.DUR = TL.dur;
  const all = document.documentElement.innerHTML + TL.lines.map(l => l.text).join('') + (window.CARDS_SRC || '');
  const fams = ['900 50px "Noto Serif KR"', '900 50px "Noto Sans KR"', '700 50px "Noto Sans KR"', '400 50px "Black Han Sans"', '800 50px "JetBrains Mono"'];
  const sample = all.replace(/[\x00-\x2f]/g, '') + 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789:·/%';
  await Promise.all(fams.map(f => document.fonts.load(f, sample)));
  await document.fonts.ready;
  buildPaper();
  // 장 정보
  const byScene = {};
  for (const l of TL.lines) { (byScene[l.scene] ||= []).push(l); }
  buildCards();   // cards.js
  CARDS.sort((a, b) => a.t0 - b.t0);
  CARDS.forEach((c, i) => { c.t1 = CARDS[i + 1] ? CARDS[i + 1].t0 : TL.dur; show(c.g, false); c._on = false; });
  // 장 경계 = 각 장 첫 카드
  const chapCards = CARDS.filter(c => c.spec.chapter);
  CHAPS = chapCards.map((c, i) => ({ n: c.spec.chapter, short: c.spec.short, t0: c.t0, t1: chapCards[i + 1] ? chapCards[i + 1].t0 : TL.dur + 1 }));
  const WC = [C.must, C.teal, C.red, C.ink];
  WIPES = chapCards.slice(1).map((c, i) => [c.t0, WC[i % 4]]);
  for (const [w] of WIPES) EV.push({ t: w - 0.2, type: 'whoosh' });
  for (let i = 1; i < CARDS.length; i++) if (!CARDS[i].spec.chapter && !CARDS[i].spec.silentCut) EV.push({ t: CARDS[i].t0, type: 'paper' });
  buildCaps();
  buildHud();
  buildWipe();
  EV.sort((a, b) => a.t - b.t);
  window.EV = EV;
  const all2 = document.getElementById('stage').textContent;
  await Promise.all(fams.map(f => document.fonts.load(f, all2)));
  await document.fonts.ready;
  const q = new URLSearchParams(location.search);
  // ?from=A&to=B renders an excerpt (review clips); the full film ignores it
  const FROM = parseFloat(q.get('from') || '0'), TO = parseFloat(q.get('to') || '0');
  if (FROM || TO) { window.DUR = (TO || TL.dur) - FROM; const base = render; window.render = t => base(t + FROM); window.EV = EV.filter(e => e.t >= FROM).map(e => ({ ...e, t: e.t - FROM })); }
  window.render(parseFloat(q.get('t') || '0'));
  window.READY = true;
}
window.render = render;
init().catch(e => { console.error(e); throw e; });
