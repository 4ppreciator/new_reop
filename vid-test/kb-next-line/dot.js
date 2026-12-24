// Dot-matrix type. Text is rasterised once at the head's native resolution (one pixel = one pin strike)
// and kept as a list of dots, so the same glyph can be a 3 px subtitle or a macro shot of a single strike.
import { hash, clamp } from '/core/lib.js';

export const FACES = {   // family → [file, css weight]
  NeoDGM: 'neodgm.ttf', Galmuri11: 'Galmuri11.ttf', Galmuri11B: 'Galmuri11-Bold.ttf', Galmuri9: 'Galmuri9.ttf',
  DoHyeon: 'DoHyeon.ttf', Jua: 'Jua.ttf', Gaegu: 'Gaegu-Bold.ttf', BlackHan: 'BlackHanSans.ttf', NGCoding: 'NanumGothicCoding.ttf',
  NanumBrush: 'NanumBrush.ttf', GowunDodum: 'GowunDodum.ttf', Jost: 'Jost.ttf', NotoKR: 'NotoSansKR.ttf', PlexKR: 'IBMPlexSansKR-Light.ttf',
};
const base = new URL('./fonts/src/', import.meta.url).href;
export async function loadFonts(names = Object.keys(FACES)) {
  await Promise.all(names.map(async n => {
    const f = new FontFace(n, `url(${base}${FACES[n]})`, { weight: /Jost|NotoKR/.test(n) ? '100 900' : '400' });
    await f.load(); document.fonts.add(f);
  }));
}

const cache = new Map();
let cv = null;
// → { w, h, n, x:Uint16Array, y:Uint16Array } in pins; sorted by column, the order a head fires them
export function dots(text, { font = 'NeoDGM', px = 16, base: bl = 13, h = 16, th = 128, bold = 0 } = {}) {
  const key = [text, font, px, bl, h, th, bold].join('|'); if (cache.has(key)) return cache.get(key);
  if (!cv) { cv = document.createElement('canvas'); cv.width = 2048; cv.height = 96; }
  const g = cv.getContext('2d', { willReadFrequently: true });
  g.clearRect(0, 0, cv.width, cv.height); g.fillStyle = '#000'; g.textBaseline = 'alphabetic'; g.textAlign = 'left'; g.font = `${px}px ${font}`;
  g.fontKerning = 'none';
  const w = Math.ceil(g.measureText(text).width) + bold; g.fillText(text, 0, bl); if (bold) g.fillText(text, bold, bl);
  const d = g.getImageData(0, 0, Math.max(1, w), h).data, X = [], Y = [];
  for (let x = 0; x < w; x++) for (let y = 0; y < h; y++) if (d[(y * w + x) * 4 + 3] >= th) { X.push(x); Y.push(y); }
  const r = { w, h, n: X.length, x: Uint16Array.from(X), y: Uint16Array.from(Y) };
  cache.set(key, r); return r;
}

// draw dots as ribbon-inked strikes. s = px per pin; reveal = column up to which the head has fired
export function drawDots(g, D, x, y, s, { color = '#262543', r = .56, reveal = Infinity, seed = 1, wear = .22, alpha = 1 } = {}) {
  g.save(); g.fillStyle = color;
  for (let i = 0; i < D.n; i++) {
    if (D.x[i] > reveal) break;
    const n = hash(i * 1.7 + seed * 31.3), m = hash(D.x[i] * .37 + D.y[i] * 5.1 + seed);
    g.globalAlpha = alpha * (1 - wear * n);
    g.beginPath(); g.arc(x + (D.x[i] + .5 + (m - .5) * .10) * s, y + (D.y[i] + .5 + (n - .5) * .10) * s, s * r * (.94 + .12 * m), 0, 6.2832); g.fill();
  }
  g.restore();
}
