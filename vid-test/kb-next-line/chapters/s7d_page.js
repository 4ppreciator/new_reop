// S7d · the page that has to write it all down: one row a beat, then two, four, eight. Then it jams (S8 starts on the same picture).
import { clamp, seg, ss, eio, eo, lerp, hash } from '/core/lib.js';
import { makePassbook } from '../passbook.js';
import { dots } from '../dot.js';
import { K, at } from '../timeline.js';
const W = 1920, H = 930, PITCH = 32, BW = 340, T0 = K.page, SPB = 8 / 24;
export const ROWS = [
  ['2009.02.25', '딸 등록금', '3,870,000'], ['2010.05.08', '어머니 용돈', '200,000'], ['2011.03.02', '아들 교복', '218,000'], ['2012.12.21', '월급', '3,140,000'], ['2013.06.10', '아버지 병원비', '742,300'], ['2014.10.03', '조카 축의금', '100,000'],
  ['2015.07.25', '가족 여행', '1,260,000'], ['2016.01.15', '보일러 수리', '380,000'], ['2017.02.17', '딸 졸업', '95,000'], ['2017.09.29', '추석 선물', '156,000'], ['2018.04.05', '적금 만기', '12,400,000'], ['2018.11.15', '수능 도시락', '18,500'],
  ['2019.03.04', '딸 첫 출근', '300,000'], ['2019.08.30', '건강검진', '270,000'], ['2020.03.30', '마스크', '30,000'], ['2020.06.12', '어머니 약값', '43,900'], ['2020.12.24', '케이크', '32,000'], ['2021.02.11', '세뱃돈', '50,000'], ['2021.05.15', '스승의 날', '60,000'],
  ['2021.09.01', '월급', '4,020,000'], ['2021.11.20', '김장', '184,000'], ['2022.01.03', '버스비', '1,250'], ['2022.03.14', '저녁밥', '12,000'], ['2022.04.30', '퇴직금', '68,000,000'], ['2022.07.08', '손목시계 수리', '40,000'], ['2022.10.15', '딸 결혼', '20,000,000'],
  ['2023.01.21', '설 선물', '142,000'], ['2023.05.05', '자전거', '210,000'], ['2023.09.27', '송편', '15,000'],
];
export const JAM = ROWS.length;                       // the row the head gets stuck on
const LAST = ['2024.02.13', '2024.02.1', '2024.02.13 전기 요', '2024.02', '2024.02.13 전기', '2024.0'];
// beat → rows written so far; the camera follows a smooth curve through the same points (1, 2, 6, 14, 30)
const smooth = b => 2.58 * (Math.pow(2, b / 2.2) - 1);
export const START = []; { const add = (b0, n, per) => { for (let i = 0; i < n; i++) START.push([b0 + i * per, per]); }; add(0, 2, 1); add(2, 4, .5); add(4, 8, .25); add(6, 15, .125); }   // 29 rows
let PB = null;
export const book7 = () => {
  if (PB) return PB; PB = makePassbook(W, H); const rows = [];
  ROWS.forEach(([a, b, c], i) => { const y = i * PITCH + 8, d = dots(c); rows.push({ x: 0, y, d: dots(a) }, { x: 104, y, d: dots(b) }, { x: BW - d.w, y, d }); });
  LAST.forEach((s, i) => rows.push({ x: i % 2, y: JAM * PITCH + 8, d: dots(s) })); PB.setMap(512, 1536, rows); return PB;
};
export const headX = b => {   // the head goes left to right on even rows and flies back on odd ones once it has to hurry
  let i = START.findIndex(([s, p]) => b < s + p - 1e-6); if (i < 0) i = JAM; const [s, p] = START[i] || [START[JAM - 1][0] + .125, .125]; const u = clamp((b - s) / p, 0, 1);
  return { i, u, x: i >= 6 && i % 2 ? BW * (1 - u) : BW * u };
};
export function view7(t) {
  const b = (t - T0) / SPB, d = t - K.jam, bb = Math.min(b, 8), z = ss(clamp(bb / 8, 0, 1)); let y = smooth(bb) * PITCH + 1, sh = Math.pow(clamp(bb / 8, 0, 1), 2.4) * 2.2;
  if (d > 0) { y += 11 * Math.exp(-d * 9) * Math.sin(d * 34); sh *= Math.exp(-d * 11); }
  const f = Math.floor(t * 24 + 1e-6), sx = (hash(f * 1.7) - .5) * sh, sy = (hash(f * 2.9 + 4) - .5) * sh, x = lerp(96, 176, z), dist = lerp(74, 212, Math.pow(clamp(bb / 8, 0, 1), 1.25));
  return { eye: [x - dist * .16 + sx, y + dist * .52 + sy, dist * .82], at: [x + sx, y + sy, 0], focusAt: [x, y, 0], fov: 38, aper: lerp(3.0, 5.2, z), roll: lerp(-.03, .05, z) + (hash(f * 5.1) - .5) * .008 * sh, y };
}
export function shot(t, o = {}) {
  const b = (t - T0) / SPB, v = view7(t), h = headX(Math.min(b, 7.999)), jam = b >= 7.86, rv = new Array(40).fill(-1);
  START.forEach(([s, p], i) => { if (b >= s + p) rv[i] = 1e3; else if (b >= s) rv[i] = i >= 6 && i % 2 ? (h.u > .5 ? 1e3 : -1) : h.u * BW + 4; }); if (jam) rv[JAM] = lerp(20, 150, clamp((b - 7.86) / .14, 0, 1));
  const hx = jam ? 152 : h.x, hy = (jam ? JAM : Math.min(h.i, JAM)) * PITCH + 16, f = Math.floor(t * 24 + 1e-6);
  return book7().render({ eye: v.eye, at: v.at, focusAt: v.focusAt, fov: v.fov, aper: v.aper, roll: v.roll, head: [hx + 4, hy, jam && t > K.jam + .1 ? .4 : (f % 2 ? .25 : 0), 1], row0: 0, pitch: PITCH, reveal: rv, pool: [v.at[0] + 6, v.at[1] - 8, lerp(58, 150, clamp(b / 8, 0, 1)), .95], keyI: 1.34, amb: [.050, .080, .165], wear: .24, rules: 1, ...o });
}
export async function init() { book7(); }
let acc = null;
export function draw(g, t) {
  const b = (t - T0) / SPB, n = b < 4 ? 1 : b < 6 ? 4 : 8;   // shutter open for half a frame once it runs
  if (n === 1) { g.drawImage(shot(t), 0, 0); return; }
  acc ??= (() => { const c = document.createElement('canvas'); c.width = W; c.height = H; return c.getContext('2d'); })();
  for (let i = 0; i < n; i++) { acc.globalAlpha = 1 / (i + 1); acc.drawImage(shot(t + i / n * .5 / 24), 0, 0); } g.drawImage(acc.canvas, 0, 0);
}
// the strip's own date cell runs with the rows
export const dateAt = t => { const h = headX(Math.min((t - T0) / SPB, 7.999)); return t >= K.jam - .05 ? '2024.02' : (ROWS[Math.min(h.i, JAM - 1)] || ROWS[0])[0]; };
export const strip = t => ({ date: dateAt(t) });
