// S0 · the cover page. 국민은행 / 김국민 님 / 1963.02.01. : the two 국민 stand one above the other.
import { clamp, seg, ss, eio, eo, ei, lerp, track, hash } from '/core/lib.js';
import { makePassbook } from '../passbook.js';
import { dots } from '../dot.js';
import { K, VO } from '../timeline.js';
let PB = null;
export const ROW = { A: 36, B: 68, C: 100 }, X0 = { A: 40, B: 24, C: 24 };
export const DOT = [0, 0];   // the last full stop, measured from the glyph itself
export const book = () => { if (!PB) { PB = makePassbook(); const D = dots('1963.02.01.'), mx = Math.max(...D.x), ys = [...D.y].filter((_, i) => D.x[i] === mx); DOT[0] = X0.C + mx + .5; DOT[1] = ROW.C + Math.max(...ys) + .5; PB.setMap(256, 192, [{ x: X0.A, y: ROW.A, d: dots('국민은행') }, { x: X0.B, y: ROW.B, d: dots('김국민 님') }, { x: X0.C, y: ROW.C, d: dots('1963.02.01.') }]); } return PB; };
// when each row's columns fire (frames are strikes: one column per frame for the names)
const A = t => X0.A + 7 + t * 24, B0 = 3.92, B = t => X0.B + (t - B0) * 24, C0 = 10.05, C = t => X0.C + (t - C0) * 150;
const endA = X0.A + 64, endB = X0.B + 72, endC = X0.C + 88;
// camera keys: [t, [ex, ey, ez, ax, ay, az, fx, fy, fov, aper]]
const cam = track([
  [0.00, [38, 76, 30, 50, 45, 1, 47, 44, 36, 2.3]],
  [0.90, [47, 79, 33, 61, 45, 1, 62, 44, 36, 2.4]],
  [2.45, [60, 100, 52, 74, 50, 0, 88, 44, 35, 2.8]],
  [3.70, [10, 124, 66, 34, 62, 0, 40, 60, 35, 3.2]],
  [5.20, [14, 122, 58, 42, 67, 0, 52, 76, 35, 3.3]],
  [6.80, [34, 119, 57, 58, 67, 0, 78, 76, 35, 3.4]],
  [7.55, [44, 98, 44, 57, 50, 0, 56, 44, 34, 3.8]],
  [8.45, [47, 98, 43, 58, 51, 0, 56, 44, 34, 3.8]],
  [9.10, [45, 122, 42, 57, 77, 0, 56, 76, 34, 3.6]],
  [9.55, [46, 124, 43, 58, 79, 0, 56, 76, 34, 3.6]],
  [10.05, [56, 146, 44, 64, 103, 0, 50, 107, 34, 3.4]],
  [10.70, [84, 142, 38, 96, 106, 0, 104, 108, 34, 3.2]],
]);
export function view(t) {
  let v = cam(Math.min(t, 10.7)); const D = seg(t, 10.5, 11.95);
  let eye = v.slice(0, 3), at = v.slice(3, 6), foc = [v[6], v[7], 0], fov = v[8], aper = v[9];
  if (D > 0) {   // the dive: the lens swings over the last full stop and falls into one dot of ink
    const a = ss(seg(t, 10.45, 11.25)), z = Math.exp(-Math.pow(seg(t, 10.75, 11.96), 2.1) * 6.4);
    const e1 = [DOT[0] - 8 * z, DOT[1] + 30 * z, 33 * z + .10];
    eye = eye.map((x, i) => lerp(x, e1[i], a)); const tg = [DOT[0], DOT[1], 0]; at = at.map((x, i) => lerp(x, tg[i], a)); foc = foc.map((x, i) => lerp(x, tg[i], ss(seg(t, 10.4, 11.0)))); aper = lerp(aper, 2.4 * Math.max(z, .02), a);
  }
  return { eye, at, foc, fov, aper };
}
export async function init() { book(); }
export function draw(g, t) {
  const v = view(t), fr = Math.round(t * 24);
  // head path: row A → carriage return → row B → return → row C
  const parkA = eio(seg(t, 2.38, 2.75)), cr1 = eio(seg(t, 3.15, 3.80)), cr2 = eo(seg(t, 9.80, C0 - .01));
  let hx = Math.min(A(t), endA) + 3.4 + parkA * 14, hy = ROW.A + 8, lift = 0;
  if (t > 3.15) { hx = lerp(endA + 17.4, X0.B + 3, cr1); hy = lerp(ROW.A + 8, ROW.B + 8, cr1); lift = 9 * Math.sin(Math.PI * cr1); }
  if (t > B0) { hx = Math.min(B(t), endB) + 3.4 + eio(seg(t, 6.95, 7.3)) * 70; hy = ROW.B + 8; lift = 0; }
  if (t > 7.4) { hx = lerp(-90, X0.C + 3, cr2); hy = ROW.C + 8; lift = 0; }
  if (t > C0) hx = Math.min(C(t), endC) + 3.4 + ei(seg(t, 10.68, 11.1)) * 150;
  const striking = (t < 2.38) || (t > B0 && B(t) < endB) || (t > C0 && C(t) < endC);
  const j = striking ? (fr % 2 ? .22 : -.05) : 0, sk = striking ? [(hash(fr) - .5) * .07, (hash(fr + 9) - .5) * .07] : [0, 0];
  const black = seg(t, 11.62, 11.94);
  const o = { eye: [v.eye[0] + sk[0], v.eye[1] + sk[1], v.eye[2]], at: v.at, focusAt: v.foc, fov: v.fov, aper: v.aper, head: [hx, hy, Math.max(0, lift + j), t < 11.1 ? 1 : 0], row0: ROW.A - 8, pitch: 32,
    reveal: [Math.min(A(t), 999), t > B0 ? B(t) : -1, t > C0 ? C(t) : -1], pool: [v.at[0] - 5, v.at[1] + 2, 50, .95], keyI: 1.55, wear: .22 * (1 - seg(t, 11.2, 11.7)), amb: [.055, .085, .17], ambI: 1, expo: 1 - black, headA: 1 };
  g.drawImage(book().render(o), 0, 0);
  // dust in the key light, knocked up by the pins
  g.save(); g.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 26; i++) { const p = hash(i * 3.1), q = hash(i * 7.7), s = hash(i * 1.9), x = ((p + t * (.006 + .01 * s)) % 1) * 2100 - 90, y = ((q - t * (.012 + .014 * s)) % 1 + 1) % 1 * 1000, r = 3 + s * s * 26; const a = (.05 + .05 * Math.sin(t * 1.3 + i)) * (1 - s * .5) * (1 - black); const q2 = g.createRadialGradient(x, y, r * .2, x, y, r); q2.addColorStop(0, `rgba(255,226,176,${a})`); q2.addColorStop(.82, `rgba(255,220,165,${a * .7})`); q2.addColorStop(1, 'rgba(255,220,165,0)'); g.fillStyle = q2; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
  g.restore();
}
export const texts = t => t < 10 ? [] : [];
