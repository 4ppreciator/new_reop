// 서명하시겠습니까 (woodcut cut) · stage: paper frame, camera, print pass, block view, letterpress margin
import * as WC from './engine/index.js';

export const W = 1920, H = 1080;
export const IMG = { x: 64, y: 58, w: 1792, h: 836 };      // printed image; captions live in the wide bottom margin
export const PW = IMG.w, PH = IMG.h;                         // plate space = image area at zoom 1
export const OX = '#8B2320';                                 // the one colour plate: oxblood
export const [M, m] = WC.canvas(W, H);                       // carve mask (white = cut)
export const [C, c] = WC.canvas(W, H);                       // colour plate (alpha)
let P = null;
export const printer = () => P || (P = WC.makePrinter(W, H));
export const FONT = { carve: '"Song Myung"', press: '"Nanum Myeongjo"' };

export function camMatrix(cam = {}, full = false) {
  const z = cam.z ?? 1, r = cam.r ?? 0, cs = Math.cos(r) * z, sn = Math.sin(r) * z;
  const ox = full ? W / 2 : IMG.x + IMG.w / 2, oy = full ? H / 2 : IMG.y + IMG.h / 2;
  const x = cam.x ?? PW / 2, y = cam.y ?? PH / 2;
  return [cs, sn, -sn, cs, ox - (cs * x - sn * y), oy - (sn * x + cs * y)];
}
// begin a printed frame: paper margin, image area clipped, camera applied. Everything inside starts as uncut wood.
export function begin(cam = {}, { mirror = false, full = false } = {}) {
  m.setTransform(1, 0, 0, 1, 0, 0); c.setTransform(1, 0, 0, 1, 0, 0);
  m.fillStyle = '#fff'; m.fillRect(0, 0, W, H); c.clearRect(0, 0, W, H);
  if (full) { m.fillStyle = '#000'; m.fillRect(0, 0, W, H); }
  for (const g of [m, c]) {
    g.save();
    if (!full) { g.beginPath(); g.rect(IMG.x, IMG.y, IMG.w, IMG.h); g.clip(); }
    if (mirror) g.transform(-1, 0, 0, 1, W, 0);
    g.transform(...camMatrix(cam, full));
  }
  if (!full) { m.fillStyle = '#000'; m.fillRect(-6000, -6000, 14000, 14000); }
}
export function end() { m.restore(); c.restore(); m.setTransform(1, 0, 0, 1, 0, 0); c.setTransform(1, 0, 0, 1, 0, 0); }

// letterpress caption in the bottom margin (ink on the mask, so it goes through the same print)
export function caption(rows, a = 1) {
  if (!rows || !rows.length || a <= 0) return;
  m.save(); m.setTransform(1, 0, 0, 1, 0, 0);
  m.font = `700 38px ${FONT.press}`; m.textAlign = 'center'; m.textBaseline = 'middle';
  m.fillStyle = `rgba(0,0,0,${a})`;
  const y0 = IMG.y + IMG.h + (H - IMG.y - IMG.h) / 2 + 2, lh = 54;
  rows.forEach((r, i) => m.fillText(r, W / 2, y0 + (i - (rows.length - 1) / 2) * lh));
  m.restore();
}
// small folio in the top margin: chapter number and name
export function folio(text, a = 1) {
  if (!text || a <= 0) return;
  m.save(); m.setTransform(1, 0, 0, 1, 0, 0);
  m.font = `700 21px ${FONT.press}`; m.textAlign = 'right'; m.textBaseline = 'middle';
  m.fillStyle = `rgba(0,0,0,${.85 * a})`; m.fillText(text, IMG.x + IMG.w, IMG.y / 2 + 1);
  m.restore();
}
export function print(g, o = {}) {
  const out = printer().render(M, C, { plate: OX, ...o });
  if (o.jolt && (o.jolt[0] || o.jolt[1])) { g.fillStyle = '#EFE8D8'; g.fillRect(0, 0, W, H); }
  g.drawImage(out, o.jolt ? o.jolt[0] : 0, o.jolt ? o.jolt[1] : 0);
  return out;
}
export function printBlock(g, o = {}) { const out = printer().render(M, C, { mode: 'block', sheen: .14, grainAng: .02, ...o }); g.drawImage(out, 0, 0); return out; }
// a hard cut lands like a new impression: two frames of misregistration
export const jolt = lt => lt < 1 / 24 ? [5, -3] : lt < 2 / 24 ? [-2, 1] : [0, 0];
export const regJolt = lt => lt < 1 / 24 ? [10, -6] : lt < 2 / 24 ? [6, 1] : [3, 2];
