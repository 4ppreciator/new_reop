// 320×180 indexed framebuffer, ENDESGA-32 palette, ×6 nearest. Everything, text included, is plotted as palette indices.
import { clamp } from '/core/lib.js';
export const PW = 320, PH = 180, N = 255;
export const PAL = 'be4a2f d77643 ead4aa e4a672 b86f50 733e39 3e2731 a22633 e43b44 f77622 feae34 fee761 63c74d 3e8948 265c42 193c3e 124e89 0099db 2ce8f5 ffffff c0cbdc 8b9bb4 5a6988 3a4466 262b44 181425 ff0044 68386c b55088 f6757a e8b796 c28569'.split(' ').map(h => [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16)));
export const C = { rust: 0, orbr: 1, cream: 2, tan: 3, brown: 4, dbrown: 5, plum: 6, dred: 7, red: 8, orange: 9, amber: 10, yellow: 11, green: 12, dgreen: 13, deep: 14, teal: 15, blue: 16, azure: 17, cyan: 18, white: 19, silver: 20, gray: 21, slate: 22, navy: 23, dnavy: 24, ink: 25, hot: 26, purple: 27, mauve: 28, pink: 29, skin: 30, dskin: 31 };
const B4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + .5) / 16);
export const bayer = (x, y) => B4[(y & 3) * 4 + (x & 3)];
export class Buf {
  constructor(w = PW, h = PH, fill = N) { this.w = w; this.h = h; this.a = new Uint8Array(w * h).fill(fill); }
  clear(c = N) { this.a.fill(c); return this; }
  p(x, y, c) { x |= 0; y |= 0; if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.a[y * this.w + x] = c; }
  get(x, y) { return x >= 0 && y >= 0 && x < this.w && y < this.h ? this.a[y * this.w + x] : N; }
  rect(x, y, w, h, c) { x = Math.round(x); y = Math.round(y); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.p(x + i, y + j, c); return this; }
  dith(x, y, w, h, c, k) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (bayer(x + i, y + j) < (typeof k === 'function' ? k(i, j) : k)) this.p(x + i, y + j, c); return this; }
  disc(cx, cy, r, c) { for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) if (x * x + y * y <= r * r + r * .6) this.p(cx + x, cy + y, c); return this; }
  ell(cx, cy, rx, ry, c) { for (let y = -ry; y <= ry; y++) for (let x = -rx; x <= rx; x++) if ((x * x) / (rx * rx) + (y * y) / (ry * ry) <= 1.05) this.p(cx + x, cy + y, c); return this; }
  poly(pts, c, k = null) { let y0 = 1e9, y1 = -1e9; for (const p of pts) { y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); } for (let y = Math.floor(y0); y <= y1; y++) { const xs = []; for (let i = 0; i < pts.length; i++) { const [ax, ay] = pts[i], [bx, by] = pts[(i + 1) % pts.length], Y = y + .5; if ((ay <= Y && by > Y) || (by <= Y && ay > Y)) xs.push(ax + (Y - ay) / (by - ay) * (bx - ax)); } xs.sort((a, b) => a - b); for (let i = 0; i + 1 < xs.length; i += 2) for (let x = Math.round(xs[i]); x < Math.round(xs[i + 1]); x++) if (k === null || bayer(x, y) < k) this.p(x, y, c); } return this; }
  line(x0, y0, x1, y1, c) { x0 |= 0; y0 |= 0; x1 |= 0; y1 |= 0; const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1; let e = dx + dy; for (;;) { this.p(x0, y0, c); if (x0 === x1 && y0 === y1) break; const f = 2 * e; if (f >= dy) { e += dy; x0 += sx; } if (f <= dx) { e += dx; y0 += sy; } } return this; }
  outline(c = C.ink) { const s = this.a.slice(), g = (x, y) => x >= 0 && y >= 0 && x < this.w && y < this.h && s[y * this.w + x] !== N; for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) if (s[y * this.w + x] === N && (g(x - 1, y) || g(x + 1, y) || g(x, y - 1) || g(x, y + 1))) this.a[y * this.w + x] = c; return this; }
  blit(src, dx, dy, o = {}) { dx = Math.round(dx); dy = Math.round(dy); const s = o.s || 1; for (let y = 0; y < src.h * s; y++) for (let x = 0; x < src.w * s; x++) { const c = src.a[(y / s | 0) * src.w + (o.flip ? src.w - 1 - (x / s | 0) : (x / s | 0))]; if (c !== N) this.p(dx + x, dy + y, o.solid ?? (o.map ? o.map[c] : c)); } return this; }
}
const tc = document.createElement('canvas'); tc.width = 640; tc.height = 48; const tx = tc.getContext('2d', { willReadFrequently: true }), tcache = new Map();
export function glyphs(str, font = '12px Gal11') {   // text → 1-bit bitmap
  const k = font + '|' + str; if (tcache.has(k)) return tcache.get(k); tx.clearRect(0, 0, 640, 48); tx.font = font; tx.textBaseline = 'alphabetic'; tx.fillStyle = '#000'; const w = Math.max(1, Math.ceil(tx.measureText(str).width)), size = parseInt(font), h = Math.ceil(size * 1.35); tx.fillText(str, 0, size);
  const d = tx.getImageData(0, 0, Math.min(640, w + 1), h).data, W = Math.min(640, w + 1), bits = []; for (let y = 0; y < h; y++) for (let x = 0; x < W; x++) if (d[(y * W + x) * 4 + 3] > 120) bits.push([x, y]); const r = { w, h, bits }; tcache.set(k, r); return r;
}
export function text(b, str, x, y, c, o = {}) {   // y = top; o: font, sh (shadow colour), ol (outline colour), s (integer scale), n (characters shown), align
  const f = o.font || '12px Gal11', full = glyphs(str, f), g = o.n !== undefined ? glyphs(str.slice(0, o.n) || ' ', f) : full, s = o.s || 1; if (o.align === 'c') x -= full.w * s / 2; if (o.align === 'r') x -= full.w * s; x = Math.round(x); y = Math.round(y); const put = (dx, dy, k) => { for (const [u, v] of g.bits) for (let j = 0; j < s; j++) for (let i = 0; i < s; i++) b.p(x + u * s + i + dx, y + v * s + j + dy, typeof k === 'function' ? k(v / full.h) : k); };
  if (o.ol !== undefined) for (const [i, j] of [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, -1], [-1, 1], [1, 1]]) put(i, j, o.ol); if (o.sh !== undefined) put(s, s, o.sh); put(0, 0, c); return full.w * s;
}
const img = new ImageData(PW, PH), sc = document.createElement('canvas'); sc.width = PW; sc.height = PH; const sg = sc.getContext('2d');
export function present(g, b, o = {}) {   // o: mosaic (px), dx, dy (integer camera shake), lut
  const m = Math.max(1, o.mosaic | 0), d = img.data; for (let y = 0; y < PH; y++) for (let x = 0; x < PW; x++) { let u = x + (o.dx | 0), v = y + (o.dy | 0); if (m > 1) { u = Math.floor(u / m) * m + (m >> 1); v = Math.floor(v / m) * m + (m >> 1); } u = clamp(u, 0, PW - 1); v = clamp(v, 0, PH - 1); let c = b.a[v * PW + u]; if (c === N) c = C.ink; if (o.lut) c = o.lut[c]; const q = PAL[c], i = (y * PW + x) * 4; d[i] = q[0]; d[i + 1] = q[1]; d[i + 2] = q[2]; d[i + 3] = 255; }
  sg.putImageData(img, 0, 0); g.save(); g.imageSmoothingEnabled = false; g.drawImage(sc, 0, 0, PW, PH, 0, 0, 1920, 1080); g.restore();
}
export function win(b, x, y, w, h, fill = C.dnavy) {   // layered rounded window with a dithered dark blue fill
  b.rect(x + 2, y, w - 4, h, C.ink).rect(x, y + 2, w, h - 4, C.ink).rect(x + 1, y + 1, w - 2, h - 2, C.ink); b.rect(x + 2, y + 1, w - 4, h - 2, C.white).rect(x + 1, y + 2, w - 2, h - 4, C.white); b.rect(x + 3, y + 2, w - 6, h - 4, C.gray).rect(x + 2, y + 3, w - 4, h - 6, C.gray); b.rect(x + 3, y + 3, w - 6, h - 6, fill); if (fill === C.dnavy) b.dith(x + 3, y + 3, w - 6, h - 6, C.navy, (i, j) => .75 - j / h);
}
