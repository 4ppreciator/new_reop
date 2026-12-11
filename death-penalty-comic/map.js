// 「사형 논쟁 전도」: an engraved map of an imaginary continent. Every claim is a piece of land.
// West: the land of 찬성 (printed blue). East: the land of 반대 (printed plum). Islands in the strait.
import { W, H, C, FONT, canvas, rng, D2R, spaced, text, overlayPaper, makePaper, TEX, lerp, clamp, EASE } from './engine.js';

function blob(cx, cy, rx, ry, seed, n = 220, amp = 1) {
  const r = rng(seed), ks = [];
  for (let k = 2; k <= 11; k++) ks.push([k, (r() - .5) * 0.22 * amp / Math.pow(k, 0.85), r() * 6.28]);
  const P = [];
  for (let i = 0; i < n; i++) {
    const a = i / n * Math.PI * 2; let m = 1;
    for (const [k, am, ph] of ks) m += am * Math.sin(k * a + ph);
    P.push([cx + Math.cos(a) * rx * m, cy + Math.sin(a) * ry * m]);
  }
  return P;
}
// a convex Voronoi cell: the box clipped by the bisector half-planes against every other seed
function cell(seed, others, box) {
  let poly = [[box[0], box[1]], [box[2], box[1]], [box[2], box[3]], [box[0], box[3]]];
  for (const o of others) {
    const mx = (seed[0] + o[0]) / 2, my = (seed[1] + o[1]) / 2, nx = o[0] - seed[0], ny = o[1] - seed[1];
    const inside = p => (p[0] - mx) * nx + (p[1] - my) * ny <= 0, out = [];
    for (let i = 0; i < poly.length; i++) {
      const a = poly[i], b = poly[(i + 1) % poly.length], ia = inside(a), ib = inside(b);
      if (ia) out.push(a);
      if (ia !== ib) { const da = (a[0] - mx) * nx + (a[1] - my) * ny, db = (b[0] - mx) * nx + (b[1] - my) * ny, u = da / (da - db); out.push([lerp(a[0], b[0], u), lerp(a[1], b[1], u)]); }
    }
    poly = out;
  }
  return poly;
}
// wobble a straight border a little so it reads as hand-engraved
function wobble(poly, seed) {
  const r = rng(seed), out = [];
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / 18));
    const nx = -(b[1] - a[1]) / L, ny = (b[0] - a[0]) / L;
    for (let j = 0; j < n; j++) { const u = j / n, w = j === 0 ? 0 : Math.sin(u * Math.PI) * (r() - .5) * 9; out.push([lerp(a[0], b[0], u) + nx * w, lerp(a[1], b[1], u) + ny * w]); }
  }
  return out;
}
const path = (g, P) => { g.beginPath(); P.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); };

export const LANDS = {
  west: blob(610, 520, 430, 330, 11),
  east: blob(1350, 500, 400, 330, 29),
  islePro: blob(205, 165, 92, 58, 41, 90, 1.4),
  isleAlt: blob(975, 860, 108, 52, 53, 90, 1.3),
};
// regions: name → { land, seed, side, label offset, rot }
const SEEDS = {
  west: [['응보 고원', [610, 520], 'pro', 'heart'], ['억제 반도', [850, 720], 'pro'], ['비용 평야', [420, 720], 'pro'], ['여론 평원', [380, 360], 'pro'], ['유족 골짜기', [800, 320], 'pro']],
  east: [['오판 해안', [1110, 520], 'con', 'heart'], ['무효 곶', [1230, 770], 'con'], ['추세 반도', [1600, 330], 'con'], ['등식 고개', [1330, 280], 'con'], ['교화 들판', [1580, 650], 'con'], ['존엄 산맥', [1370, 520], 'con']],
};
export const REG = {};
for (const land of ['west', 'east']) {
  const S = SEEDS[land];
  S.forEach(([name, seed, side, heart], i) => {
    const others = S.filter((_, j) => j !== i).map(s => s[1]);
    REG[name] = { name, land, side, heart: !!heart, seed, poly: wobble(cell(seed, others, [-200, -200, W + 200, H + 200]), 100 + i + (land === 'east' ? 50 : 0)), label: seed };
  });
}
REG['격리 섬'] = { name: '격리 섬', land: 'islePro', side: 'pro', seed: [205, 165], poly: LANDS.islePro, label: [205, 168] };
REG['대안 섬'] = { name: '대안 섬', land: 'isleAlt', side: 'alt', seed: [975, 860], poly: LANDS.isleAlt, label: [975, 862] };
const FILL = { pro: C.pro, con: C.con, alt: C.sand };

export function regionClip(g, name) { const R = REG[name]; path(g, LANDS[R.land]); g.clip(); path(g, R.poly); g.clip(); }
export function regionFill(g, name, col) { g.save(); regionClip(g, name); g.fillStyle = col; g.fillRect(-500, -500, W + 1000, H + 1000); g.restore(); }

function drawMap(g, o = {}) {
  g.fillStyle = C.sea; g.fillRect(-1000, -1000, W + 2000, H + 2000);
  const lands = Object.values(LANDS);
  g.save(); g.lineJoin = 'round';
  for (let i = 6; i >= 1; i--) { g.beginPath(); for (const L of lands) { L.forEach(([x, y], j) => j ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); } g.lineWidth = i * 9; g.strokeStyle = i % 2 ? '#97BEC6' : '#AACED4'; g.stroke(); }
  g.restore();
  g.save(); g.strokeStyle = 'rgba(40,70,90,.20)'; g.lineWidth = 1; g.setLineDash([2, 5]);
  for (let x = -40; x <= W + 40; x += 160) { g.beginPath(); g.moveTo(x, -40); g.lineTo(x + 40, H + 40); g.stroke(); }
  for (let y = 60; y <= H; y += 160) { g.beginPath(); g.moveTo(-40, y); g.lineTo(W + 40, y - 30); g.stroke(); }
  g.restore();
  for (const name in REG) regionFill(g, name, (o.fill && o.fill[name]) || FILL[REG[name].side]);
  // the plate inked thin at the edge: a lighter rim inside every shape
  for (const name in REG) { g.save(); regionClip(g, name); path(g, REG[name].poly); g.lineWidth = 22; g.strokeStyle = 'rgba(255,248,230,.20)'; g.stroke(); path(g, LANDS[REG[name].land]); g.stroke(); g.restore(); }
  g.save(); g.lineJoin = 'round';
  for (const name in REG) { g.save(); path(g, LANDS[REG[name].land]); g.clip(); path(g, REG[name].poly); g.lineWidth = 1.6; g.strokeStyle = 'rgba(55,40,30,.55)'; g.stroke(); g.restore(); }
  for (const L of lands) { path(g, L); g.lineWidth = 2.4; g.strokeStyle = 'rgba(40,55,70,.75)'; g.stroke(); }
  g.restore();
  if (o.labels === false) return;
  for (const name in REG) label(g, name);
  g.font = `800 30px ${FONT.name}`; g.fillStyle = 'rgba(30,60,75,.55)'; g.textBaseline = 'middle';
  g.save(); g.translate(978, 300); g.rotate(-84 * D2R); spaced(g, '논 쟁 해 협', 0, 0, 10); g.restore();
  compass(g, 1810, 150);
}
export function label(g, name, o = {}) {
  const R = REG[name]; const [x, y] = R.label;
  g.save(); g.translate(x, y); g.rotate((R.rot || -3) * D2R); g.textBaseline = 'middle';
  g.font = `800 ${R.heart ? 36 : 29}px ${FONT.name}`; g.fillStyle = o.color || 'rgba(43,34,25,.88)';
  const w = spaced(g, name, 0, 0, R.heart ? 9 : 6);
  if (o.strike) { g.strokeStyle = o.color || C.ink; g.lineWidth = 3; g.beginPath(); g.moveTo(-w / 2 - 8, 2); g.lineTo(w / 2 + 8, -2); g.stroke(); }
  g.restore();
}
function compass(g, cx, cy) {
  g.save(); g.translate(cx, cy); g.strokeStyle = C.ink; g.fillStyle = C.ink; g.lineWidth = 1.5;
  g.beginPath(); g.arc(0, 0, 34, 0, Math.PI * 2); g.stroke(); g.beginPath(); g.arc(0, 0, 29, 0, Math.PI * 2); g.lineWidth = .8; g.stroke(); g.lineWidth = 1.5;
  for (let i = 0; i < 4; i++) { g.rotate(Math.PI / 2); g.beginPath(); g.moveTo(0, -48); g.lineTo(7, 0); g.lineTo(-7, 0); g.closePath(); i === 3 ? g.fill() : g.stroke(); }
  g.font = `800 22px ${FONT.name}`; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillText('북', 0, -56); g.restore();
}
export const MAP = {};
export function bakeMaps() {
  for (const [k, o] of [['base', {}], ['blank', { labels: false }]]) {
    const c = canvas(W * 1.5, H * 1.5), g = c.getContext('2d'); g.scale(1.5, 1.5); drawMap(g, o); g.setTransform(1, 0, 0, 1, 0, 0);
    overlayPaper(g, .55, 0, 0, c.width, c.height); MAP[k] = c;
  }
  // a paper patch per region: the land's shape on card, with a cream margin and a dashed line printed inside the edge
  for (const name in REG) { PATCH[name] = bakePatch(name, FILL[REG[name].side], 7 + name.length); }
}
export const PATCH = {};
const PR = 1.5;
export function bakePatch(name, col, seed, labelIt = true) {
  const R = REG[name], box = bounds(name), w = (box[2] - box[0]) * PR, h = (box[3] - box[1]) * PR;
  const shape = canvas(w, h), k = shape.getContext('2d');
  k.setTransform(PR, 0, 0, PR, -box[0] * PR, -box[1] * PR);
  k.save(); regionClip(k, name); k.fillStyle = col; k.fillRect(box[0], box[1], box[2] - box[0], box[3] - box[1]);
  k.setLineDash([8, 6]); k.lineWidth = 5; k.strokeStyle = 'rgba(38,44,54,.45)'; path(k, R.poly); k.stroke(); path(k, LANDS[R.land]); k.stroke(); k.restore();
  if (labelIt) label(k, name);
  k.setTransform(1, 0, 0, 1, 0, 0);
  const t2 = canvas(w, h), q2 = t2.getContext('2d'); q2.drawImage(shape, 0, 0); q2.globalCompositeOperation = 'source-atop'; q2.globalAlpha = .55; q2.globalCompositeOperation = 'overlay'; q2.drawImage(TEX.paper, 0, 0, w, h);
  q2.globalCompositeOperation = 'destination-in'; q2.globalAlpha = 1; q2.drawImage(shape, 0, 0);
  const card = canvas(w + 40, h + 40), q = card.getContext('2d'), r = rng(seed);
  for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2, rr = 7 * PR * (0.92 + r() * 0.16); q.drawImage(shape, 20 + Math.cos(a) * rr, 20 + Math.sin(a) * rr); }
  q.globalCompositeOperation = 'source-in'; q.fillStyle = C.paper; q.fillRect(0, 0, w + 40, h + 40); q.globalCompositeOperation = 'source-over';
  q.drawImage(t2, 20, 20);
  return { cv: card, box, c: [(box[0] + box[2]) / 2, (box[1] + box[3]) / 2] };
}
export function bounds(name) {
  const R = REG[name], L = LANDS[R.land];
  const inside = (p) => { let c = false; for (let i = 0, j = R.poly.length - 1; i < R.poly.length; j = i++) { const a = R.poly[i], b = R.poly[j]; if ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < (b[0] - a[0]) * (p[1] - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
  const pts = L.filter(inside).concat(R.poly.filter(p => { let c = false; for (let i = 0, j = L.length - 1; i < L.length; j = i++) { const a = L[i], b = L[j]; if ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < (b[0] - a[0]) * (p[1] - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; }));
  const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
  return [Math.min(...xs) - 20, Math.min(...ys) - 20, Math.max(...xs) + 20, Math.max(...ys) + 20];
}
// draw a patch: c = where its centre goes, rot (deg), h = lift (0 glued … 1 held up)
export function drawPatch(g, name, o = {}) {
  const P = o.patch || PATCH[name], c = o.c || P.c, h = o.h || 0, k = (o.k || 1) * (1 + 0.06 * h);
  g.save();
  g.shadowColor = `rgba(30,20,10,${0.5 - 0.18 * h})`; g.shadowBlur = 3 + 30 * h; g.shadowOffsetX = 3 + 30 * h; g.shadowOffsetY = 4 + 42 * h;
  g.translate(c[0], c[1]); g.rotate((o.rot || 0) * D2R); g.scale(k, k);
  g.drawImage(P.cv, P.box[0] - P.c[0] - 20 / PR, P.box[1] - P.c[1] - 20 / PR, P.cv.width / PR, P.cv.height / PR);
  g.restore();
}
// the cut-away state: grey card with hatching, the old name struck through
export function hatchRegion(g, name, u = 1) {
  g.save(); regionClip(g, name);
  g.globalAlpha = u; g.fillStyle = '#C9CCD2'; g.fillRect(-500, -500, W + 1000, H + 1000);
  g.strokeStyle = 'rgba(70,80,95,.42)'; g.lineWidth = 2;
  for (let k = -H; k < W; k += 12) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k + H, H); g.stroke(); }
  g.restore();
  if (u > .5) label(g, name, { strike: true, color: 'rgba(60,60,70,.8)' });
}
// the inland border of a region (the part that must be cut): its cell edge resampled, sea parts dropped, starting after the widest gap
const EDGE = {};
function insideP(P, p) { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const a = P[i], b = P[j]; if ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < (b[0] - a[0]) * (p[1] - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; }
export function edge(name) {
  if (EDGE[name]) return EDGE[name];
  const R = REG[name], L = LANDS[R.land], P = R.poly, pts = [];
  for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 5)); for (let j = 0; j < n; j++) pts.push([lerp(a[0], b[0], j / n), lerp(a[1], b[1], j / n)]); }
  if (P === L) return (EDGE[name] = pts.concat([pts[0]]));
  const keep = pts.map(p => insideP(L, p));
  let start = keep.findIndex((k, i) => k && !keep[(i - 1 + keep.length) % keep.length]); if (start < 0) start = 0;
  const out = []; for (let i = 0; i < pts.length; i++) { const j = (start + i) % pts.length; if (keep[j]) out.push(pts[j]); }
  return (EDGE[name] = out);
}
const GAP = 14;
function poly(g, P, m) { g.beginPath(); for (let i = 0; i <= m; i++) { const p = P[i]; if (!i || Math.hypot(p[0] - P[i - 1][0], p[1] - P[i - 1][1]) > GAP) g.moveTo(p[0], p[1]); else g.lineTo(p[0], p[1]); } }
export function cutLine(g, name, printU, cutU) {
  const P = edge(name), n = P.length - 1;
  g.save(); g.lineCap = 'round'; g.lineJoin = 'round';
  const pm = Math.floor(clamp(printU, 0, 1) * n), cm = Math.floor(clamp(cutU, 0, 1) * n);
  if (pm > 0) { poly(g, P, pm); g.setLineDash([13, 9]); g.strokeStyle = C.ink; g.lineWidth = 3.5; g.stroke(); }
  if (cm > 0) { poly(g, P, cm); g.setLineDash([]); g.strokeStyle = 'rgba(250,244,228,.95)'; g.lineWidth = 7; g.stroke(); g.strokeStyle = 'rgba(30,24,18,.85)'; g.lineWidth = 2.2; g.stroke(); }
  g.restore();
}
export function alongBorder(name, u) {
  const P = edge(name), f = clamp(u, 0, .9999) * (P.length - 1), i = Math.floor(f), a = P[i], b = P[Math.min(i + 1, P.length - 1)], v = f - i;
  return { p: [lerp(a[0], b[0], v), lerp(a[1], b[1], v)], a: Math.atan2(b[1] - a[1], b[0] - a[0]) };
}
