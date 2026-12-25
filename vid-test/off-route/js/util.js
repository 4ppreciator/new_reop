// Shared drawing helpers: offscreen canvases, paper texture, scissor-cut edges, re-cut glyphs.
import { clamp, lerp, mulberry, vnoise, hash, TAU } from '/core/lib.js';
export const W = 1920, H = 1080;
export const mk = (w = W, h = H) => { const c = document.createElement('canvas'); c.width = Math.ceil(w); c.height = Math.ceil(h); return c; };
export const ctx = (c, o) => c.getContext('2d', o);
const memo = new Map(); export const once = (k, f) => { if (!memo.has(k)) memo.set(k, f()); return memo.get(k); };
export const on = (t, f) => Math.floor(t * f + 1e-6) / f;                         // hold on f drawings per second
export const rectPts = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
export const circPts = (cx, cy, r, ry = r, n = 0) => { n ||= Math.max(18, Math.round(r * .8)); return [...Array(n)].map((_, i) => { const a = i / n * TAU; return [cx + Math.cos(a) * r, cy + Math.sin(a) * ry]; }); };
export const rot = (pts, a, cx = 0, cy = 0) => { const c = Math.cos(a), s = Math.sin(a); return pts.map(([x, y]) => [cx + (x - cx) * c - (y - cy) * s, cy + (x - cx) * s + (y - cy) * c]); };
export const path = pts => { const p = new Path2D(); pts.forEach(([x, y], i) => i ? p.lineTo(x, y) : p.moveTo(x, y)); p.closePath(); return p; };
// polygon with a hand-cut edge: resampled every `step` px, pushed along the normal by low-frequency noise, plus a rare notch
export function cutPts(pts, { amp = 1.6, step = 10, seed = 1, round = false } = {}) {
  const out = []; let d = 0; const R = mulberry(seed * 977 + 13);
  for (let i = 0; i < pts.length; i++) { const [ax, ay] = pts[i], [bx, by] = pts[(i + 1) % pts.length], L = Math.hypot(bx - ax, by - ay), n = Math.max(1, Math.round(L / step)), nx = (by - ay) / (L || 1), ny = -(bx - ax) / (L || 1);
    for (let j = 0; j < n; j++) { const u = j / n, k = (j === 0 && !round ? .35 : 1) * ((vnoise(seed * 31 + d * .021) - .5) * 2 * amp + (vnoise(seed * 57 + d * .11) - .5) * amp * .7 + (R() < .02 ? 1.6 : 0)); out.push([ax + (bx - ax) * u + nx * k, ay + (by - ay) * u + ny * k]); d += L / n; } }
  return out;
}
export const cut = (key, pts, o) => once('cut|' + key, () => path(cutPts(pts, o)));
// a glyph rendered once, its edge displaced like a scissor cut; returns {c, w, h, ox, oy}: draw at (x-ox, y-oy) for a baseline-left origin
export function glyph(ch, font, px, color, { amp = 2.2, freq = .035, seed = 1, grow = 0 } = {}) {
  return once(['gl', ch, font, px, color, amp, seed, grow].join('|'), () => {
    const a = mk(px * 1.5, px * 1.5), g = ctx(a, { willReadFrequently: true }); g.font = `${px}px ${font}`; g.textBaseline = 'alphabetic'; g.fillStyle = '#000'; const w = g.measureText(ch).width, ox = px * .2, oy = px * 1.1; g.fillText(ch, ox, oy); if (grow) { g.lineWidth = grow * 2; g.lineJoin = 'round'; g.strokeText(ch, ox, oy); }
    const S = g.getImageData(0, 0, a.width, a.height), O = g.createImageData(a.width, a.height), A = S.data, B = O.data, n = parseInt(color.slice(1), 16), s = seed * 91.7;
    const N = (x, y) => vnoise(x * freq + s + Math.floor(y * freq * .7) * 17.3) * (1 - (y * freq * .7 % 1)) + vnoise(x * freq + s + (Math.floor(y * freq * .7) + 1) * 17.3) * (y * freq * .7 % 1);
    for (let y = 0; y < a.height; y++) for (let x = 0; x < a.width; x++) { const u = Math.round(x + (N(x, y) - .5) * amp * 2), v = Math.round(y + (N(x + 500, y + 300) - .5) * amp * 2), i = (y * a.width + x) * 4; B[i] = n >> 16; B[i + 1] = n >> 8 & 255; B[i + 2] = n & 255; B[i + 3] = u >= 0 && v >= 0 && u < a.width && v < a.height ? A[(v * a.width + u) * 4 + 3] : 0; }
    g.putImageData(O, 0, 0); return { c: a, w, ox, oy };
  });
}
// paper multiplied over a finished frame: mottling + fibres
export const paper = (key = 'std', { mott = 10, grain = 9, fib = 900, tint = [255, 252, 246], seed = 3 } = {}) => once('paper|' + key, () => {
  const c = mk(), g = ctx(c), q = mk(96, 54), h = ctx(q), R = mulberry(seed), I = h.createImageData(96, 54); for (let i = 0; i < 96 * 54; i++) { const v = 255 - R() * mott * 2; I.data.set([v, v, v, 255], i * 4); } h.putImageData(I, 0, 0); g.imageSmoothingQuality = 'high'; g.drawImage(q, 0, 0, W, H);
  const n = mk(960, 540), m = ctx(n), J = m.createImageData(960, 540); for (let i = 0; i < 960 * 540; i++) { const v = 255 - R() * grain; J.data.set([v * tint[0] / 255, v * tint[1] / 255, v * tint[2] / 255, 255], i * 4); } m.putImageData(J, 0, 0); g.globalCompositeOperation = 'multiply'; g.drawImage(n, 0, 0, W, H);
  g.lineWidth = .8; for (let i = 0; i < fib; i++) { const x = R() * W, y = R() * H, a = R() * TAU, l = 8 + R() * 26; g.strokeStyle = `rgba(90,70,40,${.03 + R() * .05})`; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * l * .5 + R() * 6, y + Math.sin(a) * l * .5, x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); } return c;
});
export const mult = (g, c, a = 1) => { g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = a; g.globalCompositeOperation = 'multiply'; g.drawImage(c, 0, 0, W, H); g.restore(); };
export const T = (g, x, y, s, r, f) => { g.save(); g.translate(x, y); if (r) g.rotate(r); if (s !== 1) Array.isArray(s) ? g.scale(s[0], s[1]) : g.scale(s, s); f(); g.restore(); };
export function txt(g, s, x, y, px, font, color, { align = 'left', base = 'alphabetic', ls = 0, stroke = 0, sc = '#000', max = 0 } = {}) { g.font = `${px}px ${font}`; g.textAlign = align; g.textBaseline = base; g.letterSpacing = ls + 'px'; let w = g.measureText(s).width; if (max && w > max) { px *= max / w; g.font = `${px}px ${font}`; w = max; } if (stroke) { g.lineJoin = 'round'; g.lineWidth = stroke; g.strokeStyle = sc; g.strokeText(s, x, y); } g.fillStyle = color; g.fillText(s, x, y); g.letterSpacing = '0px'; return w; }
export const measure = (g, s, px, font) => { g.font = `${px}px ${font}`; g.letterSpacing = '0px'; return g.measureText(s).width; };
export const box = (id, text, x0, y0, x1, y1, o = {}) => ({ id, text, x0, y0, x1, y1, ...o });
const mz = mk(480, 270); export function mosaic(g, m) { if (m < 2) return; const w = Math.max(2, Math.round(W / m)), h = Math.max(2, Math.round(H / m)), q = ctx(mz); mz.width = w; mz.height = h; q.imageSmoothingEnabled = true; q.drawImage(g.canvas, 0, 0, w, h); g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.imageSmoothingEnabled = false; g.drawImage(mz, 0, 0, W, H); g.restore(); }
export { clamp, lerp, mulberry, vnoise, hash, TAU };
// Catmull-Rom through points → dense polyline
export function spl(pts, closed = true, n = 10) { const L = pts.length, o = [], P = i => closed ? pts[(i + L) % L] : pts[clamp(i, 0, L - 1)]; for (let i = 0; i < (closed ? L : L - 1); i++) { const a = P(i - 1), b = P(i), c = P(i + 1), d = P(i + 2); for (let j = 0; j < n; j++) { const t = j / n, t2 = t * t, t3 = t2 * t; o.push([0, 1].map(k => .5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t2 + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t3))); } } if (!closed) o.push(pts[L - 1]); return o; }
export const rrect = (x, y, w, h, r, n = 5) => { const o = []; for (const [cx, cy, a] of [[x + w - r, y + r, -.25], [x + w - r, y + h - r, 0], [x + r, y + h - r, .25], [x + r, y + r, .5]]) for (let i = 0; i <= n; i++) { const q = (a + i / n * .25) * TAU; o.push([cx + Math.cos(q) * r, cy + Math.sin(q) * r]); } return o; };
export const star = (cx, cy, n, r1, r2, a = 0) => [...Array(n * 2)].map((_, i) => { const q = a + i / (n * 2) * TAU - TAU / 4, r = i % 2 ? r2 : r1; return [cx + Math.cos(q) * r, cy + Math.sin(q) * r]; });
export const talk = (S, t, id) => { const l = S.L[id]; return l && t >= l.t && t < l.e ? 1 + Math.floor(Math.abs(Math.sin(t * 15.3) + .5 * Math.sin(t * 23.7 + 1)) * 1.6) % 3 : 0; };   // 0 shut, 1–2 open while this line is spoken
// rewind mark: two left-pointing triangles, same place in every style
export const rew = (x = 150, y = 150, s = 64) => [[[x, y], [x + s, y - s * .72], [x + s, y + s * .72]], [[x + s * .98, y], [x + s * 1.98, y - s * .72], [x + s * 1.98, y + s * .72]]];
