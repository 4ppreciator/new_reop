// S7c · 2022. A neon clock runs from nine, passes four, and keeps going until six.
import { clamp, seg, eo, eio, lerp, hash } from '/core/lib.js';
import { makeNeon } from '../engines/neon/tubes.js';
import { K, at } from '../timeline.js';
const W = 1920, H = 930, B = n => at('S7', n), T0 = K.neon; let N;
const BLUE = [40, 96, 255], GOLD = [255, 176, 34], RED = [255, 62, 20], CYAN = [60, 245, 225], WHITE = [255, 226, 190];
const arc = (x, y, r, a, b, n = 40, ry = r) => Array.from({ length: n + 1 }, (_, i) => { const q = a + (b - a) * i / n; return [x + Math.cos(q) * r, y + Math.sin(q) * ry]; });
const bend = (p, r = 14) => { const o = [p[0]]; for (let i = 1; i < p.length - 1; i++) { const [a, b, c] = [p[i - 1], p[i], p[i + 1]], u = [a[0] - b[0], a[1] - b[1]], v = [c[0] - b[0], c[1] - b[1]], lu = Math.hypot(...u), lv = Math.hypot(...v), k = Math.min(r, lu / 2, lv / 2), s = [b[0] + u[0] / lu * k, b[1] + u[1] / lu * k], e = [b[0] + v[0] / lv * k, b[1] + v[1] / lv * k]; for (let j = 0; j <= 6; j++) { const t = j / 6, m = 1 - t; o.push([m * m * s[0] + 2 * m * t * b[0] + t * t * e[0], m * m * s[1] + 2 * m * t * b[1] + t * t * e[1]]); } } o.push(p[p.length - 1]); return o; };
const PI = Math.PI, CX = 452, CY = 404, ang = h => -PI / 2 + h / 12 * 2 * PI;
const HOURS = [9, 10, 11, 12, 1, 2, 3, 4, 5, 6], WHEN = [16, 16.5, 17, 17.5, 18, 18.5, 19, 19.5, 21, 22].map(B);
const WORD = [   // 9 T o 6
  bend([...arc(972, 218, 84, .02, -2 * PI + .06, 60).slice(0, 58), [1056, 190], [1056, 236], [1040, 318], [962, 402]], 20), [[1118, 134], [1302, 134]], [[1210, 158], [1210, 404]], arc(1404, 322, 80, -PI / 2 + .12, PI * 1.5 - .12, 60),
  bend([...arc(1640, 320, 84, PI + .02, 3 * PI - .06, 60).slice(0, 58), [1556, 348], [1556, 302], [1574, 218], [1652, 132]], 20)];
const BANK = [bend([[1142, 508], [1142, 614], [1226, 614], [1226, 508]]), [[1160, 560], [1208, 560]], [[1268, 506], [1268, 628]], [[1326, 498], [1326, 636]], [[1286, 566], [1308, 566]], arc(1240, 690, 58, -PI / 2 + .16, PI * 1.5 - .16, 44, 40), bend([[1408, 516], [1572, 516], [1566, 590], [1540, 654]], 20), [[1414, 582], [1536, 582]], [[1384, 716], [1604, 716]]];
const BOOK = { body: bend([[950, 696], [884, 696], [884, 528], [1022, 528], [1022, 696], [970, 696]], 18), label: bend([[930, 560], [912, 560], [912, 598], [994, 598], [994, 560], [946, 560]], 8), eye: [[[930, 626], [930, 644]], [[976, 626], [976, 644]]], A: [bend([[918, 712], [896, 742], [872, 742]], 10), bend([[988, 712], [1014, 734], [1006, 768]], 10)], B: [bend([[918, 712], [936, 742], [916, 768]], 10), bend([[988, 712], [980, 744], [1004, 758]], 10)] };
const strike = (t, t0, s = 0) => { const d = t - t0; return d < 0 ? 0 : d < .05 ? 1 : d < .11 ? .04 : d < .15 ? .7 : d < .19 ? .08 : lerp(.8, 1, seg(d, .19, .3)); };
export async function init() { N = makeNeon(W, H); }
export function draw(g, t) {
  const u = eio(seg(t, T0, K.page)), bang = t >= B(22) ? Math.exp(-(t - B(22)) * 5) : 0, cam = [lerp(930, 966, u), lerp(486, 470, u), lerp(.985, 1.045, u) + bang * .012]; N.begin(cam);
  const hum = .97 + .03 * Math.sin(t * 151), all = 1;
  // boards and iron
  const q = N.board, rr = (x, y, w, h, r, c) => { q.fillStyle = c; q.beginPath(); q.roundRect(x, y, w, h, r); q.fill(); }; rr(846, 80, 936, 376, 26, '#5a2618'); rr(856, 90, 916, 356, 20, '#160f1c'); rr(1100, 470, 548, 290, 22, '#1d4a52'); rr(1109, 479, 530, 272, 17, '#0b1a22'); q.fillStyle = '#22314f'; q.beginPath(); q.arc(CX, CY, 304, 0, 7); q.fill(); q.fillStyle = '#0a1122'; q.beginPath(); q.arc(CX, CY, 292, 0, 7); q.fill(); q.fillStyle = '#1a1d24'; q.fillRect(-400, 792, 2800, 14); q.fillStyle = '#0c0d11'; q.fillRect(-400, 806, 2800, 20); q.strokeStyle = '#08090c'; q.lineWidth = 9; for (const [x0, y0, x1, y1] of [[756, 404, 846, 260], [1374, 446, 1374, 480], [CX, 696, CX, 792], [1782, 200, 2000, 170]]) { q.beginPath(); q.moveTo(x0, y0); q.quadraticCurveTo((x0 + x1) / 2, Math.max(y0, y1) + 34, x1, y1); q.stroke(); }
  // the clock
  const ring = strike(t, T0 - .04) * hum; N.tube(arc(CX, CY, 268, -PI / 2 + .05, PI * 1.5 - .05, 120), 17, BLUE, ring);
  for (let h = 1; h <= 12; h++) { const a = ang(h), k = h % 3 ? .92 : .86; N.tube([[CX + Math.cos(a) * 246 * k, CY + Math.sin(a) * 246 * k], [CX + Math.cos(a) * 240, CY + Math.sin(a) * 240]], h % 3 ? 8 : 12, BLUE, ring * .9, { caps: false }); }
  let cur = -1; WHEN.forEach((w, i) => { if (t >= w - 1e-6) cur = i; });
  HOURS.forEach((h, i) => { if (i < 9) { const a = ang(h) + .055, on = i < cur ? hum : 0, late = i >= 7; N.tube(arc(CX, CY, 180, a, a + PI / 6 - .11, 14), 15, late ? [255, 120, 20] : GOLD, on * (late ? .95 + .4 * bang : .85), {}); } });
  const four = cur === 7 && t > WHEN[7] + .12, fl = four ? (hash(Math.floor(t * 24)) < .45 ? .12 : .85) : 1;   // at four it hesitates: that used to be the end of the day
  HOURS.forEach((h, i) => { const a = ang(h); N.tube([[CX + Math.cos(a) * 26, CY + Math.sin(a) * 26], [CX + Math.cos(a) * 140, CY + Math.sin(a) * 140]], 13, WHITE, i === cur ? hum * fl : 0); });
  q.fillStyle = '#2a2d36'; q.beginPath(); q.arc(CX, CY, 20, 0, 7); q.fill();
  // the name
  const w = strike(t, T0 + .02) * hum; WORD.forEach((p, i) => N.tube(p, 22, RED, w * (t > B(22) ? 1 : .94), { caps: true })); const k = strike(t, T0 + .10) * hum; BANK.forEach(p => N.tube(p, 17, CYAN, k * .92));
  // and somebody running late, two drawings, one per half beat
  const f = Math.floor((t - T0) / (B(.5) - B(0)) + 1e-6) % 2; N.tube(BOOK.body, 14, GOLD, k); N.tube(BOOK.label, 9, WHITE, k * .9); BOOK.eye.forEach(p => N.tube(p, 9, WHITE, k, { caps: false })); BOOK.A.forEach(p => N.tube(p, 12, RED, f ? 0 : k)); BOOK.B.forEach(p => N.tube(p, 12, RED, f ? k : 0));
  N.render({ cam, t, floorY: 826, wet: .8 }); void all; g.drawImage(N.canvas, 0, 0);
}
