// 서명하시겠습니까 (woodcut cut) · film assembly: timeline, plates, the print ritual between chapters, captions, events
import * as WC from './engine/index.js';
import * as ST from './stage.js';
import { BUILD, itemEvents } from './motifs.js';
import { curl, peelState } from './trans.js';
import { clamp, lerp, seg, eo, eio } from '/core/lib.js';

const { W, H, IMG, PW, PH } = ST;
export let DUR = 60, EV = [];
let TL, LT = {}, CAPS = [];
export const PLATES = [];
export const CHAPTERS = [];

// ---- time references: 's01_002' (line start), 's01_002$' (line end), 's01_002+0.4', numbers
export function R(v) {
  if (v == null) return v;
  if (typeof v === 'number') return v;
  const m = /^(s\d\d_\d\d\d)(\$)?((?:[+-][\d.]+)*)$/.exec(v);
  if (!m) throw new Error('bad time ' + v);
  const L = LT[m[1]]; if (!L) throw new Error('no line ' + m[1]);
  return (m[2] ? L.t1 : L.t0) + (m[3] ? m[3].match(/[+-][\d.]+/g).reduce((a, b) => a + parseFloat(b), 0) : 0);
}
export const line = id => LT[id];

// ---- plate registration (chapter files call these)
let curChap = null;
export function chapter(n, name, firstLine, o = {}) {
  curChap = { n, name, folio: n ? `제${n}장 · ${name}` : name, first: firstLine, ...o };
  CHAPTERS.push(curChap);
}
export function plate(spec) { PLATES.push({ ...spec, chap: curChap }); }
// the print ritual: inked block (mirrored) → paper → baren → peel → the print. `title` holds the items of the title plate.
// the ending: the inked block, washed clean except one line. spec: { at, title (items), line: [x0, x1, y] }
export function ending(spec) { PLATES.push({ ...spec, k: 'ending', chap: curChap }); }
export function ritual(spec) {
  PLATES.push({ ...spec, k: 'ritual', chap: curChap });
  PLATES.push({ at: spec.at, atOff: 2.8, items: spec.items || spec.title, cam: spec.cam, push: spec.push ?? .02, chap: curChap, cut: false });
}

function resolveItem(it) {
  const o = { ...it };
  for (const key of ['t0', 'plateAt', 'until']) if (key in o) o[key] = R(o[key]);
  if (o.t0 == null) o.t0 = -1e9;
  if (o.t1 != null) { o.t1 = R(o.t1); o.dur = o.t1 - o.t0; }
  return o;
}

export async function init(qs) {
  TL = await (await fetch('timeline.json')).json(); DUR = TL.dur;
  for (const l of TL.lines) LT[l.id] = l;
  CAPS = await (await fetch('captions.json')).json();
  const mods = ['./ch01.js', './ch02.js', './ch03.js', './ch04.js', './ch05.js', './ch06.js', './ch07.js', './ch08.js', './ch09.js', './ch10.js', './ch11.js', './ch12.js', './ch13.js', './ch14.js'];
  for (const p of mods) { const mm = await import(p); mm.default({ plate, ritual, ending, chapter, R, line, PW, PH }); }
  // resolve
  for (const p of PLATES) {
    p.t0 = R(p.at) + (p.atOff || 0);
    p.items = (p.items || []).map(resolveItem);
    if (p.k === 'ritual' || p.k === 'ending') p.title = (p.title || []).map(it => ({ ...resolveItem(it), t0: -1e9 }));
  }
  PLATES.sort((a, b) => a.t0 - b.t0);
  PLATES.forEach((p, i) => { p.i = i; p.t1 = i + 1 < PLATES.length ? PLATES[i + 1].t0 : DUR; });
  // events
  EV = [];
  for (const p of PLATES) {
    if (p.k === 'ending') { EV.push({ t: p.t0, type: 'impression' }, { t: p.t0 + 1.4, type: 'wash', dur: 3.2 }, { t: p.t0 + 5.0, type: 'last' }); continue; }
    if (p.k === 'ritual') {
      const t = p.t0; EV.push({ t, type: 'brayer', dur: 1.0 }, { t: t + 1.1, type: 'paper_lay' }, { t: t + 1.45, type: 'baren', dur: .65 }, { t: t + 2.15, type: 'peel', dur: .65 }, { t: t + 2.8, type: 'paper_land' });
    } else {
      if (p.cut !== false && p.i > 0 && PLATES[p.i - 1].k !== 'ritual') EV.push({ t: p.t0, type: 'impression' });
      for (const it of p.items) EV.push(...itemEvents(it).filter(e => e.t >= p.t0 - .01 && e.t < p.t1));
      if (p.events) EV.push(...p.events.map(e => ({ ...e, t: R(e.t) })));
    }
  }
  EV.sort((a, b) => a.t - b.t);
  window.CHAPTERS = CHAPTERS.map(c => ({ n: c.n, name: c.name, t: R(c.first) }));
}

// ---- plate state (built lazily, deterministic; evicted when far away)
const STATE = new Map();
function stateOf(p) {
  let S = STATE.get(p.i);
  if (!S) {
    const mk = it => { const b = BUILD[it.k](it); b.until = it.until; return b; };
    S = { items: p.items.map(mk) };
    if (p.k === 'ritual' || p.k === 'ending') S.title = p.title.map(mk);
    STATE.set(p.i, S);
    for (const k of [...STATE.keys()]) if (Math.abs(k - p.i) > 2) STATE.delete(k);
  }
  return S;
}

function camAt(p, t) {
  const lt = t - p.t0, d = Math.max(.1, p.t1 - p.t0);
  if (typeof p.cam === 'function') return p.cam(t, lt, d);
  const a = p.cam?.from || p.cam || {}, b = p.cam?.to || null;
  const base = { x: a.x ?? PW / 2, y: a.y ?? PH / 2, z: a.z ?? 1 };
  if (!b) { const push = p.push ?? .035; return { ...base, z: base.z * (1 + push * eio(clamp(lt / d))) }; }
  const u = (p.cam.ease || eio)(clamp((t - (p.cam.t0 != null ? R(p.cam.t0) : p.t0)) / ((p.cam.t1 != null ? R(p.cam.t1) : p.t1) - (p.cam.t0 != null ? R(p.cam.t0) : p.t0))));
  return { x: lerp(base.x, b.x ?? base.x, u), y: lerp(base.y, b.y ?? base.y, u), z: lerp(base.z, b.z ?? base.z, u), r: lerp(a.r ?? 0, b.r ?? 0, u) };
}

function drawItems(list, m, c, t) { for (const it of list) if (it.until == null || t < it.until) it.draw(m, c, t); }

export function captionAt(t) {
  let lo = 0, hi = CAPS.length - 1, k = -1;
  while (lo <= hi) { const mid = (lo + hi) >> 1; if (CAPS[mid].t0 <= t) { k = mid; lo = mid + 1; } else hi = mid - 1; }
  if (k < 0) return null; const s = CAPS[k]; if (t >= s.t1) return null;
  return { rows: s.rows, a: Math.min(seg(t, s.t0, s.t0 + .1), 1 - seg(t, s.t1 - .15, s.t1)) };
}

function printPlate(g, p, t, { cam, jolt = [0, 0], reg, caption = true, items } = {}) {
  const S = stateOf(p);
  ST.begin(cam || camAt(p, t));
  if (p.bg) p.bg(ST.m, ST.c, t);
  drawItems(items || S.items, ST.m, ST.c, t);
  ST.end();
  if (caption) { const cp = captionAt(t); if (cp) ST.caption(cp.rows, cp.a); }
  if (p.chap && !p.noFolio) ST.folio(p.chap.folio);
  return ST.print(g, { seed: 7 + p.i * 3, inkSeed: 7 + p.i * 3, jolt, reg: reg || [3, 2] });
}

// ---- the print ritual
let PAPER = null;
function paperTex() {
  if (PAPER) return PAPER;
  ST.m.setTransform(1, 0, 0, 1, 0, 0); ST.m.fillStyle = '#fff'; ST.m.fillRect(0, 0, W, H); ST.c.clearRect(0, 0, W, H);
  const out = ST.printer().render(ST.M, ST.C, { seed: 13 }); const [cv, q] = WC.canvas(); q.drawImage(out, 0, 0); return PAPER = cv;
}
let TABLE = null;
async function loadTable() { const im = new Image(); im.src = '/core/assets/polyhaven/walnut_diff.jpg'; await im.decode(); TABLE = im; }
function table(g, rect, offX = 0) {
  g.save(); g.beginPath(); g.rect(-10, -10, W + 20, H + 20); g.rect(rect[0] + offX, rect[1], rect[2], rect[3]); g.clip('evenodd');
  g.filter = 'brightness(.36) saturate(.7)';
  for (let yy = -1; yy < 2; yy++) for (let xx = -2; xx < 2; xx++) g.drawImage(TABLE, offX + xx * TABLE.width - 200, yy * TABLE.height - 300);
  g.filter = 'none';
  g.strokeStyle = 'rgba(0,0,0,.55)'; g.lineWidth = 16; g.filter = 'blur(9px)'; g.strokeRect(rect[0] + offX + 8, rect[1] + 10, rect[2], rect[3]); g.filter = 'none';
  g.restore();
  g.fillStyle = 'rgba(255,240,210,.18)'; g.fillRect(rect[0] + offX, rect[1], rect[2], 2);
}
const bufs = [];
const buf = i => bufs[i] || (bufs[i] = WC.canvas());

function blockView(g, p, S, cam, wetX, offX = 0) {
  ST.begin(cam, { mirror: true });
  drawItems(S.title, ST.m, ST.c, 1e9);
  ST.end();
  const [bb, bq] = buf(2);
  bq.fillStyle = '#000'; bq.fillRect(0, 0, W, H);
  ST.printBlock(bq, { wetX, sheen: .16 });
  g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
  g.save(); g.beginPath(); g.rect(IMG.x + offX, IMG.y, IMG.w, IMG.h); g.clip(); g.drawImage(bb, offX, 0); g.restore();
  table(g, [IMG.x, IMG.y, IMG.w, IMG.h], offX);
}
function brayer(g, x) {
  if (x < -100 || x > W + 100) return;
  const gr = g.createLinearGradient(x - 70, 0, x + 70, 0);
  gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(.35, 'rgba(10,10,10,.85)'); gr.addColorStop(.5, 'rgba(70,64,58,.95)'); gr.addColorStop(.62, 'rgba(10,10,10,.85)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = gr; g.fillRect(x - 70, IMG.y - 30, 140, IMG.h + 60);
  g.fillStyle = 'rgba(255,248,230,.28)'; g.fillRect(x - 6, IMG.y - 30, 4, IMG.h + 60);
}
function baren(g, x, y, a) {
  g.save(); g.translate(x, y);
  g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.ellipse(14, 22, 150, 150, 0, 0, Math.PI * 2); g.fill();
  const gr = g.createRadialGradient(-40, -50, 10, 0, 0, 150); gr.addColorStop(0, '#5a4630'); gr.addColorStop(.7, '#2b2016'); gr.addColorStop(1, '#140e09');
  g.fillStyle = gr; g.beginPath(); g.arc(0, 0, 145, 0, Math.PI * 2); g.fill();
  g.strokeStyle = 'rgba(255,230,190,.16)'; g.lineWidth = 3; for (let i = 0; i < 9; i++) { g.beginPath(); g.arc(0, 0, 30 + i * 13, a + i, a + i + 2.2); g.stroke(); }
  g.restore();
}
function paperBack(q, front, alpha) {
  q.drawImage(paperTex(), 0, 0);
  if (alpha > 0) { q.save(); q.globalCompositeOperation = 'multiply'; q.globalAlpha = alpha; q.setTransform(-1, 0, 0, 1, W, 0); q.drawImage(front, 0, 0); q.restore(); }
}

function renderRitual(g, p, t) {
  const S = stateOf(p), lt = t - p.t0;
  if (!S.front) {   // the finished print of the title plate (true reading)
    const [fb, fq] = WC.canvas();
    ST.begin({}); drawItems(S.title, ST.m, ST.c, 1e9); ST.end();
    if (p.chap) ST.folio(p.chap.folio);
    fq.drawImage(ST.printer().render(ST.M, ST.C, { plate: ST.OX, seed: 7 + (p.i + 1) * 3, inkSeed: 7 + (p.i + 1) * 3 }), 0, 0);
    S.front = fb;
  }
  const cam = { x: PW / 2, y: PH / 2, z: 1.06 - .05 * eo(clamp(lt / 1.1)) };
  if (lt < 1.45) {
    const wetX = lt < 1.0 ? lerp(-60, W + 60, eio(seg(lt, .05, 1.0))) : W + 200;
    blockView(g, p, S, cam, wetX);
    if (lt < 1.02) brayer(g, wetX);
    if (lt >= 1.1) {   // the sheet falls onto the block
      const u = eo(seg(lt, 1.1, 1.4)), ye = H * u, [pb, pq] = buf(0);
      paperBack(pq, S.front, 0);
      g.save(); g.beginPath(); g.rect(0, 0, W, ye); g.clip(); g.drawImage(pb, 0, 0); g.restore();
      if (u < 1) { const gr = g.createLinearGradient(0, ye, 0, ye + 90); gr.addColorStop(0, 'rgba(0,0,0,.5)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, ye, W, 90); g.fillStyle = 'rgba(255,250,236,.8)'; g.fillRect(0, ye - 4, W, 4); }
    }
  } else if (lt < 2.15) {  // baren: the image soaks through (mirrored, seen from the back)
    const u = seg(lt, 1.45, 2.1), [pb, pq] = buf(0);
    paperBack(pq, S.front, .34 * eo(u));
    g.drawImage(pb, 0, 0);
    const a = u * Math.PI * 5 - Math.PI / 2, k = 1 - .85 * u, w = u * Math.PI * 34;
    baren(g, 960 + Math.cos(a) * 700 * k + Math.cos(w) * 36, 520 + Math.sin(a) * 340 * k + Math.sin(w) * 36, lt * 9);
  } else {  // the peel: the sheet lifts on a cylinder, the camera follows it, the true print lands
    const u = seg(lt, 2.15, 2.8), { xf, r } = peelState(u, 220), offX = W * eio(seg(lt, 2.2, 2.8));
    blockView(g, p, S, { x: PW / 2, y: PH / 2, z: 1.01 }, -1, offX);
    const [pb, pq] = buf(0); paperBack(pq, S.front, .34);
    curl(g, pb, S.front, xf, r, { offX, F: 1900 });
  }
  const cp = captionAt(t);
  if (cp) { g.save(); g.font = `700 38px ${ST.FONT.press}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.shadowColor = 'rgba(0,0,0,.8)'; g.shadowBlur = 8; g.fillStyle = `rgba(239,232,216,${cp.a})`; const y0 = IMG.y + IMG.h + (H - IMG.y - IMG.h) / 2 + 2; cp.rows.forEach((r, i) => g.fillText(r, W / 2, y0 + (i - (cp.rows.length - 1) / 2) * 54)); g.restore(); }
}

function renderEnding(g, p, t) {
  const S = stateOf(p), lt = t - p.t0, cam = { x: PW / 2, y: PH / 2 + 40, z: 1.25 - .2 * eio(clamp(lt / 8)) };
  const view = (o, slot) => {
    ST.begin(cam, { mirror: true }); drawItems(S.title, ST.m, ST.c, 1e9); ST.end();
    const [bb, bq] = buf(slot); bq.fillStyle = '#000'; bq.fillRect(0, 0, W, H); ST.printBlock(bq, o);
    g.save(); g.beginPath(); g.rect(IMG.x, IMG.y, IMG.w, IMG.h); g.clip(); g.drawImage(bb, 0, 0); g.restore();
  };
  g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
  const u = clamp((lt - 1.4) / 3.2);          // the wash travels right → left (the mirrored sheet's start)
  if (u < 1) view({ sheen: .16 }, 2);
  if (u > 0) {
    const [cb, cq] = buf(3); cq.clearRect(0, 0, W, H);
    const tmp = g; // render the clean block into buf 3 through a temporary target
    ST.begin(cam, { mirror: true }); drawItems(S.title, ST.m, ST.c, 1e9); ST.end();
    const [wb, wq] = buf(4); wq.fillStyle = '#000'; wq.fillRect(0, 0, W, H); ST.printBlock(wq, { sheen: 0, ink: '#C9AE84', wood: '#B89A6C' });
    const xw = W + 200 - (W + 600) * eio(u);
    cq.drawImage(wb, 0, 0);
    cq.globalCompositeOperation = 'destination-in';
    const gr = cq.createLinearGradient(xw - 160, 0, xw + 160, 0); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,1)');
    cq.fillStyle = gr; cq.fillRect(0, 0, W, H); cq.globalCompositeOperation = 'source-over';
    g.save(); g.beginPath(); g.rect(IMG.x, IMG.y, IMG.w, IMG.h); g.clip(); g.drawImage(cb, 0, 0);
    if (u < 1) { g.fillStyle = 'rgba(255,248,230,.10)'; g.fillRect(xw - 30, IMG.y, 60, IMG.h); }
    g.restore();
  }
  table(g, [IMG.x, IMG.y, IMG.w, IMG.h]);
  if (p.line) {   // the one line the knife never touched keeps its ink
    const [x0, x1, y] = p.line;
    g.save(); g.beginPath(); g.rect(IMG.x, IMG.y, IMG.w, IMG.h); g.clip();
    g.setTransform(-1, 0, 0, 1, W, 0); g.transform(...ST.camMatrix(cam));
    const a = clamp((lt - 1.4 - 3.2 * .55) / .6);
    g.fillStyle = `rgba(16,12,9,${.92 * Math.max(a, u < .55 ? 0 : a)})`; g.fillRect(x0, y - 3, x1 - x0, 6);
    g.restore();
  }
}

// ---- render
let lastP = null;
export function render(g, t) {
  g.setTransform(1, 0, 0, 1, 0, 0);
  let lo = 0, hi = PLATES.length - 1, k = 0;
  while (lo <= hi) { const mid = (lo + hi) >> 1; if (PLATES[mid].t0 <= t) { k = mid; lo = mid + 1; } else hi = mid - 1; }
  const p = PLATES[k];
  if (!p) { g.fillStyle = '#EFE8D8'; g.fillRect(0, 0, W, H); return; }
  if (p.k === 'ritual') return renderRitual(g, p, t);
  if (p.k === 'ending') return renderEnding(g, p, t);
  if (p.render) return p.render(g, t, { printPlate: (gg, tt, o) => printPlate(gg, p, tt, o), state: () => stateOf(p), camAt: tt => camAt(p, tt), ST, R });
  const lt = t - p.t0, prev = PLATES[k - 1];
  const hard = p.cut !== false && k > 0 && prev.k !== 'ritual';
  printPlate(g, p, t, { jolt: hard ? ST.jolt(lt) : [0, 0], reg: hard ? ST.regJolt(lt) : [3, 2] });
}
export const ready = loadTable;
