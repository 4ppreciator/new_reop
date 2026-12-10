// 서명하시겠습니까 (woodcut cut) · carved motifs. Every item is declarative ({k:'carve', ...}) so the film can
// list its sound events without building anything; build() makes the knife strokes on first use (deterministic).
import * as WC from './engine/index.js';
import { clamp, lerp, seg, eo, eio, mulberry } from '/core/lib.js';
import { FONT, PW, PH } from './stage.js';

const meas = WC.canvas(8, 8)[1];
export function textBox(str, { size = 100, font = FONT.carve, weight = 400, align = 'center', lh = 1.28 } = {}) {
  meas.font = `${weight} ${size}px ${font}`;
  const rows = String(str).split('\n'), ws = rows.map(r => meas.measureText(r).width), w = Math.max(...ws);
  return { rows, ws, w, h: size * (rows.length - 1) * lh + size, font: `${weight} ${size}px ${font}`, lh: size * lh, size, align };
}
// fill text rows on g with the box laid at (x, y) = anchor of the first baseline
function fillRows(g, B, x, y, mode = 'fill') {
  g.font = B.font; g.textAlign = B.align; g.textBaseline = 'alphabetic';
  B.rows.forEach((r, i) => mode === 'fill' ? g.fillText(r, x, y + i * B.lh) : g.strokeText(r, x, y + i * B.lh));
}
function bboxOf(B, x, y) {
  const x0 = B.align === 'center' ? x - B.w / 2 : B.align === 'right' ? x - B.w : x;
  return [x0, y - B.size * .86, x0 + B.w, y + (B.rows.length - 1) * B.lh + B.size * .2];
}
const T = v => v;                      // times are resolved by the film before build

// ---------------------------------------------------------------- carved letters
// mode 'cut': the letters are cut away (white on black). mode 'relief': the ground around them is cut, the letters stand black.
// o: { s, x, y, size, font, weight, align, mode, t0, dur, angle, sp, pad, tone, plate (oxblood inside the letters), lh }
function buildCarve(o) {
  const B = textBox(o.s, o), [bx0, by0, bx1, by1] = bboxOf(B, o.x, o.y);
  const dur = o.dur ?? Math.min(2.2, .35 + B.w / 1400), t0 = o.t0 ?? -1e9;
  const keyX = (x) => clamp((x - bx0) / (bx1 - bx0 + 1));
  const sp = o.sp ?? clamp(o.size / 18, 3.2, 9), ang = o.angle ?? -.35;
  const out = { B, bbox: [bx0, by0, bx1, by1], t0, dur };
  if (o.mode === 'relief') {
    const pad = o.pad ?? o.size * .6, rx0 = bx0 - pad, ry0 = by0 - pad * .8, rx1 = bx1 + pad, ry1 = by1 + pad * .8;
    out.ground = [rx0, ry0, rx1, ry1];
    const reg = new WC.Region(q => { q.save(); q.fillRect(rx0, ry0, rx1 - rx0, ry1 - ry0); q.globalCompositeOperation = 'destination-out'; q.lineJoin = 'round'; q.lineWidth = sp * 1.4; fillRows(q, B, o.x, o.y); fillRows(q, B, o.x, o.y, 'stroke'); q.restore(); }, { res: 2, bbox: [rx0, ry0, rx1, ry1] });
    out.strokes = WC.hatch(reg, { dir: WC.dirAngle(ang), tone: o.tone ? o.tone : () => .93, sp, wmax: sp * 1.05, lo: .1, hi: 1, seg: [sp * 8, sp * 30], gap: [1, sp * .4], seed: o.seed ?? 3, reveal: { t0, t1: t0 + dur, key: (x, y) => keyX(x) * .9, speed: 1400 } });
  } else {
    if (o.size >= 60) {
      const reg = new WC.Region(q => fillRows(q, B, o.x, o.y), { res: o.size > 160 ? 2 : 1, bbox: [bx0 - 4, by0 - 4, bx1 + 4, by1 + 4] });
      out.strokes = WC.hatch(reg, { dir: WC.dirAngle(ang), tone: () => 1, sp, wmax: sp * 1.2, lo: .1, hi: 1, seg: [sp * 6, sp * 24], gap: [0, sp * .25], seed: o.seed ?? 5, minLen: sp * .6, reveal: { t0, t1: t0 + dur, key: (x, y) => keyX(x) * .92, speed: 1100 } });
    }
  }
  out.draw = (m, c, t) => {
    if (t < t0) return;
    const p = clamp((t - t0) / dur);
    if (o.mode === 'relief') {
      WC.drawStrokes(m, out.strokes, { t });
      const q = clamp((t - t0 - dur) / .3);
      if (q > 0) { const [gx0, gy0, gx1, gy1] = out.ground, e = sp * 1.5; m.save(); m.globalAlpha = q; m.fillStyle = '#fff'; m.fillRect(gx0 + e, gy0 + e, gx1 - gx0 - 2 * e, gy1 - gy0 - 2 * e); m.globalAlpha = 1; m.fillStyle = '#000'; fillRows(m, B, o.x, o.y); m.restore(); }
      if (o.plate) { c.save(); c.fillStyle = `rgba(0,0,0,${o.plate})`; fillRows(c, B, o.x, o.y); c.restore(); }
      return;
    }
    if (out.strokes) {
      WC.drawStrokes(m, out.strokes, { t });
      if (p >= 1) { m.save(); m.fillStyle = `rgba(255,255,255,${.8 * clamp((t - t0 - dur) / .25)})`; fillRows(m, B, o.x, o.y); m.restore(); }
    } else {           // small type: the knife runs left to right
      m.save(); m.beginPath(); m.rect(bx0 - 4, by0 - 10, (bx1 - bx0 + 8) * eio(p), by1 - by0 + 20); m.clip(); m.fillStyle = '#fff'; fillRows(m, B, o.x, o.y); m.restore();
    }
    if (o.plate) { c.save(); c.fillStyle = `rgba(0,0,0,${o.plate * clamp(p * 1.5)})`; fillRows(c, B, o.x, o.y); c.restore(); }
  };
  return out;
}

// ---------------------------------------------------------------- the gouge: cut a refuted thing away
// o: { box:[x0,y0,x1,y1], t0, dur, w, seed, passes, keep: fraction of black left as splinters }
function buildGouge(o) {
  const [x0, y0, x1, y1] = o.box, h = y1 - y0, rnd = mulberry(o.seed ?? 9), n = o.passes ?? Math.max(2, Math.ceil(h / ((o.w ?? 34) * .95)));
  const t0 = o.t0, dur = o.dur ?? .9, strokes = [];
  for (let i = 0; i < n; i++) {
    const y = y0 + (i + .5) / n * h + (rnd() - .5) * 6, pts = [];
    for (let x = x0 - 20; x <= x1 + 20; x += 24) pts.push([x, y + Math.sin(x * .013 + i) * 4 + (rnd() - .5) * 3]);
    const st = WC.cutAlong(pts, { w: (o.w ?? 34) * (.72 + rnd() * .22), kind: 'u', seg: [x1 - x0 + 80, x1 - x0 + 120], gap: [0, 0], seed: 40 + i, chip: .22 });
    const ts = t0 + dur * (i / n) * .8;
    for (const s of st) { s.t0 = ts; s.dur = dur * .35; }
    strokes.push(...st);
  }
  return { strokes, draw: (m, c, t) => { if (t >= t0) WC.drawStrokes(m, strokes, { t }); } };
}

// ---------------------------------------------------------------- the order sheet (명령서), carved out of the block
// o: { x, y, w, h, t0, dur, title, rows, sign:{t0}, plate (oxblood signature box), seed }
function buildSheet(o) {
  const { x, y, w, h } = o, rnd = mulberry(o.seed ?? 21), t0 = o.t0 ?? -1e9, dur = o.dur ?? 1.4;
  const edge = []; const N = 40;
  for (let i = 0; i < N; i++) edge.push([x + w * i / N, y + (rnd() - .5) * 3]);
  for (let i = 0; i < N; i++) edge.push([x + w + (rnd() - .5) * 3, y + h * i / N]);
  for (let i = 0; i < N; i++) edge.push([x + w - w * i / N, y + h + (rnd() - .5) * 3]);
  for (let i = 0; i < N; i++) edge.push([x + (rnd() - .5) * 3, y + h - h * i / N]);
  const reg = new WC.Region([edge], { res: 3 });
  const sp = o.sp ?? 7;
  const inner = WC.offsetPoly(edge, -sp * 1.6);
  const strokes = WC.hatch(reg, { dir: WC.dirAngle(.04), tone: (px, py) => .9 + .1 * clamp(1 - Math.abs(py - y - h * .4) / h), sp, wmax: sp * 1.08, lo: .1, hi: 1, seg: [sp * 14, sp * 50], gap: [0, 2], seed: 4, reveal: { t0, t1: t0 + dur, key: (px, py) => clamp((py - y) / h) * .9, speed: 2200 } });
  const outline = WC.cutAlong([...edge, edge[0]], { w: 3, kind: 'k', seg: [80, 200], gap: [0, 3], seed: 6 });
  // text rows (black wood left standing)
  const rows = []; const lx = x + w * .12, rw = w * .76;
  const nRows = o.rows ?? 9;
  for (let i = 0; i < nRows; i++) {
    const ry = y + h * .26 + i * h * .052; let cx = lx; const end = lx + rw * (i === nRows - 1 ? .55 : .9 + rnd() * .1);
    while (cx < end) { const ww = 18 + rnd() * 60; rows.push([cx, ry, Math.min(ww, end - cx), h * .014]); cx += ww + 8 + rnd() * 6; }
  }
  const title = o.title ? textBox(o.title, { size: w * .065, weight: 400 }) : null;
  const sy = y + h * .83, sx0 = x + w * .42, sx1 = x + w * .88;   // signature line
  const out = {
    sign: { x0: sx0, x1: sx1, y: sy }, box: [x, y, x + w, y + h],
    draw(m, c, t) {
      if (t < t0) return;
      WC.drawStrokes(m, strokes, { t }); WC.drawStrokes(m, outline, { t: 1e9 });
      const q = clamp((t - t0 - dur) / .3);
      if (q > 0) { m.save(); m.globalAlpha = q; m.fillStyle = '#fff'; m.beginPath(); WC.pathOf(m, inner); m.fill(); m.restore(); }
      const p = clamp((t - t0 - dur * .5) / (dur * .5));
      if (p <= 0) return;
      m.save(); m.globalAlpha = p; m.fillStyle = '#000';
      if (title) { m.font = title.font; m.textAlign = 'center'; m.fillText(o.title, x + w / 2, y + h * .14); }
      for (const [rx, ry, rw2, rh] of rows) m.fillRect(rx, ry, rw2, rh);
      m.font = `400 ${w * .04}px ${FONT.carve}`; m.textAlign = 'right'; m.fillText(o.signLabel ?? '서명', sx0 - w * .03, sy);
      m.fillRect(sx0, sy - 2, sx1 - sx0, 4);
      m.restore();
      if (o.plate) { const pa = o.plateAt != null ? clamp((t - o.plateAt) / .5) : 1; c.save(); c.fillStyle = `rgba(0,0,0,${o.plate * p * pa})`; c.fillRect(sx0 - 10, sy - h * .07, sx1 - sx0 + 20, h * .085); c.restore(); }
      if (o.signGlow && t > o.plateAt) { m.save(); m.fillStyle = '#fff'; m.globalAlpha = clamp((t - o.plateAt) / .5); m.fillRect(sx0 - 10, sy - h * .07, sx1 - sx0 + 20, h * .07 - 3); m.fillRect(sx0 - 10, sy + 3, sx1 - sx0 + 20, h * .015); m.globalAlpha = 1; m.fillStyle = '#000'; m.fillRect(sx0, sy - 2, sx1 - sx0, 4); m.restore(); }
    }
  };
  return out;
}

// ---------------------------------------------------------------- a fountain pen (a carved solid)
function buildPen(o) {
  const L = o.len ?? 520, R = o.r ?? 24, a = o.angle ?? -.6, cx = o.x, cy = o.y;
  const ca = Math.cos(a), sa = Math.sin(a), P = (u, v) => [cx + u * ca - v * sa, cy + u * sa + v * ca];
  const body = []; for (let i = 0; i <= 20; i++) { const u = -L * .5 + L * .78 * i / 20; body.push(P(u, -R)); }
  for (let i = 0; i <= 12; i++) { const th = -Math.PI / 2 + Math.PI * i / 12; body.push(P(L * .28 + Math.cos(th) * R * .2, Math.sin(th) * R)); }
  for (let i = 20; i >= 0; i--) { const u = -L * .5 + L * .78 * i / 20; body.push(P(u, R)); }
  for (let i = 0; i <= 12; i++) { const th = Math.PI / 2 + Math.PI * i / 12; body.push(P(-L * .5 + Math.cos(th) * R, Math.sin(th) * R)); }
  const nib = [P(L * .28, -R * .72), P(L * .5, 0), P(L * .28, R * .72)];
  const t0 = o.t0 ?? -1e9, dur = o.dur ?? 1.2;
  const S = WC.shape([body], { light: WC.light(.2, -.9, .45), sp: 6, halo: 7, R: 22, dir: a + Math.PI / 2, reveal: { t0, t1: t0 + dur, key: (x, y) => clamp(((x - cx) * ca + (y - cy) * sa) / L + .5) }, seed: 12 });
  const N = WC.shape([nib], { light: WC.light(.2, -.9, .5), sp: 4, halo: 5, R: 10, dir: a, reveal: { t0: t0 + dur * .6, t1: t0 + dur, key: () => .5 }, seed: 13 });
  const slit = WC.cutAlong([P(L * .3, 0), P(L * .47, 0)], { w: 2, kind: 'k', seg: [200, 300] });
  const band = WC.cutAlong([P(L * .02, -R * 1.02), P(L * .02, R * 1.02)], { w: 5, kind: 'v', seg: [200, 300] });
  return { tip: P(L * .5, 0), draw(m, c, t) { if (t < t0) return; S.draw(m, t); N.draw(m, t); if (t > t0 + dur) { WC.drawStrokes(m, slit); WC.drawStrokes(m, band); } } };
}

// ---------------------------------------------------------------- a faceless figure (black silhouette, white halo, lit edge)
// o: { x, y (feet), s (height px), pose: 'stand'|'sit'|'bow'|'walk', t0, dur, light, white }
export function figurePoly(x, y, s, pose = 'stand', flip = 1) {
  const k = s / 100, X = u => x + u * k * flip, Y = v => y - v * k;
  const head = WC.ellipse(X(pose === 'bow' ? 4 : 0), Y(pose === 'sit' ? 74 : pose === 'bow' ? 84 : 90), 7.2 * k, 8.4 * k, 28);
  let body;
  if (pose === 'sit') body = [[-11, 66], [11, 66], [15, 46], [17, 38], [24, 36], [24, 0], [18, 0], [17, 30], [2, 30], [-10, 32], [-14, 46]];
  else if (pose === 'bow') body = [[-10, 74], [12, 78], [14, 58], [11, 40], [9, 0], [2, 0], [0, 36], [-2, 0], [-9, 0], [-11, 40], [-14, 58]];
  else if (pose === 'walk') body = [[-12, 80], [12, 80], [15, 60], [13, 42], [18, 0], [10, 0], [2, 34], [-6, 0], [-14, 0], [-11, 42], [-15, 60]];
  else body = [[-12, 80], [12, 80], [16, 60], [13, 42], [10, 0], [2, 0], [0, 36], [-2, 0], [-10, 0], [-13, 42], [-16, 60]];
  const bp = WC.spline(body.map(([u, v]) => [X(u), Y(v)]), 3, true);
  return [head, bp];
}
function buildFigure(o) {
  const polys = figurePoly(o.x, o.y, o.s ?? 200, o.pose, o.flip ?? 1), t0 = o.t0 ?? -1e9, dur = o.dur ?? .8;
  const S = WC.shape(polys, { light: o.light || WC.light(.7, -.5, .22), sp: Math.max(3, (o.s ?? 200) / 40), halo: Math.max(3, (o.s ?? 200) / 34), R: (o.s ?? 200) * .12, lo: .45, seed: o.seed ?? 31, reveal: { t0, t1: t0 + dur, key: (x, y) => clamp(1 - (o.y - y) / (o.s ?? 200)) } });
  return { polys, draw(m, c, t) { if (t < t0) return; S.draw(m, t); if (o.plate) { c.save(); c.fillStyle = `rgba(0,0,0,${o.plate})`; c.beginPath(); for (const P of polys) WC.pathOf(c, P); c.fill(); c.restore(); } } };
}
// a white (cut) figure on black: same silhouette, carved out
function buildFigureCut(o) {
  const polys = figurePoly(o.x, o.y, o.s ?? 200, o.pose, o.flip ?? 1), t0 = o.t0 ?? -1e9, dur = o.dur ?? .8;
  const reg = new WC.Region(polys, { res: 1 });
  const sp = Math.max(2.6, (o.s ?? 200) / 45);
  const st = WC.hatch(reg, { dir: WC.dirAngle(-1.2), tone: () => 1, sp, wmax: sp * 1.2, lo: .1, hi: 1, seed: o.seed ?? 33, minLen: sp, reveal: { t0, t1: t0 + dur, key: (x, y) => clamp(1 - (o.y - y) / (o.s ?? 200)) } });
  return { polys, draw(m, c, t) { if (t < t0) return; WC.drawStrokes(m, st, { t }); if (t > t0 + dur) { m.fillStyle = '#fff'; m.beginPath(); for (const P of polys) WC.pathOf(m, P); m.fill(); }
    if (o.plate && t > (o.plateAt ?? t0)) { c.save(); c.fillStyle = `rgba(0,0,0,${o.plate})`; c.beginPath(); for (const P of polys) WC.pathOf(c, P); c.fill(); c.restore(); } } };
}

// ---------------------------------------------------------------- a seal (낙관): black square, white letters cut in, pressed at t0
function buildSeal(o) {
  const s = o.size ?? 150, x = o.x, y = o.y, t0 = o.t0, rot = o.rot ?? -.06;
  const rows = o.s.length > 2 && !o.s.includes('\n') ? (o.s.length === 4 ? o.s.slice(0, 2) + '\n' + o.s.slice(2) : o.s.length === 3 ? o.s : o.s) : o.s;
  return {
    draw(m, c, t) {
      if (t < t0) return;
      const k = t - t0 < .06 ? 1.25 - (t - t0) / .06 * .25 : 1;
      m.save(); m.translate(x, y); m.rotate(rot); m.scale(k, k);
      m.fillStyle = '#000'; m.fillRect(-s / 2 - 10, -s / 2 - 10, s + 20, s + 20);
      m.strokeStyle = '#fff'; m.lineWidth = s * .045; m.strokeRect(-s / 2, -s / 2, s, s);
      const r = String(rows).split('\n'), mx = Math.max(...r.map(q => q.length)), fs = Math.min(r.length > 1 ? s * .36 : s * .5, s * .86 / mx);
      m.font = `400 ${fs}px ${FONT.carve}`; m.textAlign = 'center'; m.textBaseline = 'middle'; m.fillStyle = '#fff';
      r.forEach((q, i) => m.fillText(q, 0, (i - (r.length - 1) / 2) * fs * 1.12));
      m.restore();
    }
  };
}

// ---------------------------------------------------------------- tally marks: one cut per year
function buildTally(o) {
  const { x, y, n } = o, h = o.h ?? 130, gx = o.gx ?? 26, t0 = o.t0, dur = o.dur ?? 4, out = [];
  let cx = x;
  for (let i = 0; i < n; i++) {
    const g = i % 5, ts = t0 + dur * i / n;
    let st;
    if (g < 4) { st = WC.cutAlong([[cx, y], [cx + 3, y + h]], { w: 9, kind: 'v', seg: [400, 500], seed: 70 + i }); cx += gx; }
    else { st = WC.cutAlong([[cx - gx * 4.3, y + h * .78], [cx + gx * .2, y + h * .18]], { w: 8, kind: 'v', seg: [400, 500], seed: 70 + i }); cx += gx * 1.6; }
    for (const s of st) { s.t0 = ts; s.dur = .12; }
    out.push(...st);
  }
  return { strokes: out, end: cx, draw(m, c, t) { if (t >= t0) WC.drawStrokes(m, out, { t }); } };
}

// ---------------------------------------------------------------- background: gouge sweeps (sky / field), and carved light
function buildSweep(o) {
  const [x0, y0, x1, y1] = o.box, t0 = o.t0 ?? -1e9, dur = o.dur ?? 1.2;
  const reg = new WC.Region([WC.rect(x0, y0, x1 - x0, y1 - y0)], { res: 4 });
  const tone = o.tone || ((x, y) => .25 + .65 * clamp(1 - (y - y0) / (y1 - y0)));
  const st = WC.hatch(reg, { dir: o.dir ?? WC.dirAngle(o.angle ?? .03), tone, sp: o.sp ?? 13, wmax: (o.sp ?? 13) * .95, lo: o.lo ?? .2, hi: o.hi ?? 1, kind: o.kind ?? 'u', seg: o.seg ?? [180, 560], gap: o.gap ?? [3, 12], seed: o.seed ?? 51, jit: o.jit ?? .15, reveal: { t0, t1: t0 + dur, key: o.key || ((x, y) => clamp((x - x0) / (x1 - x0))) } });
  return { draw(m, c, t) { if (t >= t0) WC.drawStrokes(m, st, { t }); } };
}
function buildRays(o) {
  const t0 = o.t0 ?? -1e9, dur = o.dur ?? 1.0;
  const st = WC.rays(o.x, o.y, { n: o.n ?? 48, r0: o.r0 ?? 60, r1: o.r1 ?? [500, 900], w: o.w ?? 16, seed: o.seed ?? 2, jit: .7, a0: o.a0, a1: o.a1, reveal: { t0, t1: t0 + dur } });
  return { draw(m, c, t) { if (t < t0) return; WC.drawStrokes(m, st, { t }); if (o.plate) { c.save(); const g = c.createRadialGradient(o.x, o.y, 10, o.x, o.y, (o.r1?.[1] ?? 900)); g.addColorStop(0, `rgba(0,0,0,${o.plate})`); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(o.x - 2000, o.y - 2000, 4000, 4000); c.restore(); } } };
}
// a carved line / arrow along a path. o: { pts, w, t0, dur, head (arrowhead size), kind, closed, spline }
function buildLine(o) {
  const pts = o.spline ? WC.spline(o.pts, 4, !!o.closed) : o.pts, t0 = o.t0 ?? -1e9, dur = o.dur ?? .8;
  const st = WC.cutAlong(pts, { w: o.w ?? 8, kind: o.kind ?? 'v', seg: o.seg ?? [90, 220], gap: o.gap ?? [2, 6], seed: o.seed ?? 61, closed: o.closed, reveal: { t0, t1: t0 + dur, speed: o.speed ?? 1200 } });
  let head = null;
  if (o.head) { const n = pts.length, [ax, ay] = pts[n - 2], [bx, by] = pts[n - 1], a = Math.atan2(by - ay, bx - ax), s = o.head; head = [[bx + Math.cos(a) * s, by + Math.sin(a) * s], [bx + Math.cos(a + 2.4) * s, by + Math.sin(a + 2.4) * s], [bx + Math.cos(a - 2.4) * s, by + Math.sin(a - 2.4) * s]]; }
  return { pts, draw(m, c, t) { if (t < t0) return; WC.drawStrokes(m, st, { t }); if (head && t > t0 + dur) WC.fillPoly(m, [head], '#fff'); if (o.plate) { c.save(); c.strokeStyle = `rgba(0,0,0,${o.plate})`; c.lineWidth = (o.w ?? 8) * 2.4; c.beginPath(); c.moveTo(...pts[0]); for (const p of pts) c.lineTo(...p); c.stroke(); c.restore(); } } };
}
// any polygon set as a carved solid (black object, white halo, lit-edge hatching) or as a white cut-out
function buildSolid(o) {
  const t0 = o.t0 ?? -1e9, dur = o.dur ?? .9, polys = o.polys;
  const S = WC.shape(polys, { light: o.light || WC.light(.6, -.6, .4), sp: o.sp ?? 6, halo: o.halo ?? 6, R: o.R ?? 30, dir: o.dir, lo: o.lo ?? .35, white: !!o.white, seed: o.seed ?? 41, reveal: { t0, t1: t0 + dur, key: o.key || ((x, y) => clamp((y - (o.ky ?? 0)) / (o.kh ?? PH))) } });
  return { polys, draw(m, c, t) { if (t < t0) return; S.draw(m, t); if (o.plate) { c.save(); c.fillStyle = `rgba(0,0,0,${o.plate})`; c.beginPath(); for (const P of polys) WC.pathOf(c, P); c.fill('evenodd'); c.restore(); } } };
}
// a flat white cut area (a hole in the wood) with a ragged edge, revealed by a sweeping gouge
function buildHole(o) {
  const [x0, y0, x1, y1] = o.box, t0 = o.t0 ?? -1e9, dur = o.dur ?? .8;
  const reg = new WC.Region(o.polys || [WC.rect(x0, y0, x1 - x0, y1 - y0)], { res: 3 });
  const sp = o.sp ?? 8;
  const st = WC.hatch(reg, { dir: WC.dirAngle(o.angle ?? 0), tone: o.tone || (() => 1), sp, wmax: sp * 1.15, lo: .1, hi: 1, seg: [sp * 10, sp * 40], gap: [0, 2], seed: o.seed ?? 81, reveal: { t0, t1: t0 + dur, key: o.key || ((x, y) => clamp((x - x0) / (x1 - x0 + 1))), speed: 2000 } });
  const inner = o.polys ? o.polys.map(P => WC.offsetPoly(P, -sp * 1.4)) : [WC.rect(x0 + sp * 1.4, y0 + sp * 1.4, x1 - x0 - sp * 2.8, y1 - y0 - sp * 2.8)];
  return { draw(m, c, t) { if (t < t0) return; WC.drawStrokes(m, st, { t }); if (o.clean !== false && t > t0 + dur) { m.save(); m.globalAlpha = clamp((t - t0 - dur) / .3); WC.fillPoly(m, inner, '#fff'); m.restore(); } if (o.plate) { c.save(); c.fillStyle = `rgba(0,0,0,${o.plate * clamp((t - t0) / dur)})`; c.beginPath(); if (o.polys) for (const P of o.polys) WC.pathOf(c, P); else c.rect(x0, y0, x1 - x0, y1 - y0); c.fill(); c.restore(); } } };
}
// flecks (stab cuts), frozen or appearing
function buildFlecks(o) {
  const rnd = mulberry(o.seed ?? 91), pts = [];
  const [x0, y0, x1, y1] = o.box;
  for (let i = 0; i < (o.n ?? 120); i++) pts.push([x0 + rnd() * (x1 - x0), y0 + rnd() * (y1 - y0), (o.r ?? 3) * (.6 + rnd() * .8)]);
  const st = WC.flecks(pts, { seed: o.seed ?? 91 }); const t0 = o.t0 ?? -1e9, dur = o.dur ?? 1;
  st.forEach((s, i) => { s.t0 = t0 + dur * i / st.length; s.dur = .05; });
  return { draw(m, c, t) { if (t >= t0) WC.drawStrokes(m, st, { t }); } };
}
// re-ink (draw black wood back) – a rectangle or polys, at t0 (used to "close" something)
function buildInk(o) {
  return { draw(m, c, t) { if (t < (o.t0 ?? -1e9)) return; m.fillStyle = '#000'; m.beginPath(); if (o.polys) for (const P of o.polys) WC.pathOf(m, P); else { const [x0, y0, x1, y1] = o.box; m.rect(x0, y0, x1 - x0, y1 - y0); } m.fill('evenodd'); if (o.clearPlate) { c.save(); c.globalCompositeOperation = 'destination-out'; c.fillStyle = '#000'; c.fill('evenodd'); c.restore(); } } };
}
// plain text left standing (black) or cut (white) with no carving animation: labels on carved areas
function buildText(o) {
  const B = textBox(o.s, { weight: 400, ...o });
  return { draw(m, c, t) { const t0 = o.t0 ?? -1e9; if (t < t0) return; m.save(); m.globalAlpha = clamp((t - t0) / .12); m.fillStyle = o.color ?? '#000'; fillRows(m, B, o.x, o.y); m.restore(); if (o.plate) { c.save(); c.fillStyle = `rgba(0,0,0,${o.plate})`; fillRows(c, B, o.x, o.y); c.restore(); } } };
}
// free drawing hook: o.fn(m, c, t, S)
function buildFn(o) { const S = o.build ? o.build(o) : {}; return { draw: (m, c, t) => o.fn(m, c, t, S) }; }

export const BUILD = { text: buildText, carve: buildCarve, gouge: buildGouge, sheet: buildSheet, pen: buildPen, figure: buildFigure, figcut: buildFigureCut, seal: buildSeal, tally: buildTally, sweep: buildSweep, rays: buildRays, line: buildLine, solid: buildSolid, hole: buildHole, flecks: buildFlecks, ink: buildInk, fn: buildFn };

// sound events for an item (no building needed)
export function itemEvents(o) {
  const t0 = o.t0;
  if (t0 == null || t0 < 0) return [];
  switch (o.k) {
    case 'carve': { const d = o.dur ?? Math.min(2.2, .35 + textBox(o.s, o).w / 1400); return [{ t: t0, type: o.size >= 60 ? 'carve' : 'knife', dur: d }]; }
    case 'gouge': return [{ t: t0, type: 'gouge', dur: o.dur ?? .9 }];
    case 'sheet': return [{ t: t0, type: 'carve', dur: o.dur ?? 1.4 }];
    case 'seal': return [{ t: t0, type: 'seal' }];
    case 'tally': return Array.from({ length: o.n }, (_, i) => ({ t: t0 + (o.dur ?? 4) * i / o.n, type: 'tick' }));
    case 'line': return [{ t: t0, type: 'knife', dur: o.dur ?? .8 }];
    case 'rays': return [{ t: t0, type: 'rays', dur: o.dur ?? 1 }];
    case 'pen': case 'figure': case 'figcut': case 'solid': case 'hole': case 'sweep': return [{ t: t0, type: 'carve', dur: o.dur ?? .9, soft: 1 }];
    default: return [];
  }
}
