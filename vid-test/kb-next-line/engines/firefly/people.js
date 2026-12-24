// A small library of people, all looking at the light in their hands. Drawn in metres, feet at the origin, y up; kept as silhouettes
// (an atlas) and as points: outline first, then the parts the little screen lights up. The first n points of a list are always spread evenly.
import { mulberry } from '/core/lib.js';
export const CW = 1.44, CH = 2.0, PPM = 150;                       // one atlas cell: 1.44 × 2.0 m at 150 px per metre
const TYPES = [
  // [phone x, phone y, draw(d)]
  ['man', .02, 1.20, d => { d.legs(.10, .88, .12); d.torso(.215, .165, .175); d.arm(-.21, -.28, 1.10, -.03, 1.17); d.arm(.21, .28, 1.10, .05, 1.15); d.head(0, 1.585); d.hair('short', 0, 1.585); }],
  ['long hair', .13, 1.20, d => { d.skirt(.14, .25, .50); d.legs(.07, .55, .08, .09); d.torso(.185, .13, .16); d.arm(.18, .28, 1.08, .13, 1.18); d.arm(-.18, -.25, 1.10, -.24, .88); d.head(.01, 1.555); d.hair('long', .01, 1.555); d.bag(-.26, .78, .22, .24); }],
  ['grandmother', .10, 1.00, d => { d.k = .90; d.skirt(.17, .24, .34, .92); d.legs(.08, .42, .10, .10); d.torso(.20, .18, .19, 1.26); d.arm(.18, .27, 1.02, .10, 1.06, 1.24); d.arm(-.18, -.30, 1.0, -.34, .80, 1.24); d.cap(-.35, .84, -.38, .02, .022, .02); d.head(.03, 1.40, .10); d.hair('perm', .03, 1.40); }],
  ['student', .26, 1.21, d => { d.legs(.07, .88, .15); d.torso(.17, .14, .15); d.arm(.06, .10, 1.08, .24, 1.18); d.round(-.36, .98, .24, .46, .09); d.head(.05, 1.57); d.hair('cap', .05, 1.57); }],
  ['parent and child', -.05, 1.20, d => { d.x0 = -.16; d.legs(.09, .88, .11); d.torso(.205, .15, .17); d.arm(-.20, -.27, 1.10, -.05, 1.17); d.arm(.20, .27, 1.12, .33, .90); d.head(0, 1.58); d.hair('bob', 0, 1.58); d.x0 = .36; d.k = .60; d.legs(.10, .80, .12); d.torso(.22, .19, .20); d.arm(-.21, -.10, 1.40, -.04, 1.50); d.arm(.21, .30, 1.1, .26, .95); d.head(0, 1.62, .125); d.hair('short', 0, 1.62, 1.25); d.k = 1; d.x0 = 0; }],
  ['wheelchair', .10, .98, d => { d.ring(-.04, .32, .31, .035); d.disc(-.04, .32, .05); d.ring(.40, .11, .10, .03); d.cap(-.28, .98, -.24, .50, .03, .03); d.cap(-.28, .98, -.38, .98, .03, .03); d.cap(-.18, .55, .34, .55, .17, .15); d.cap(.34, .55, .40, .16, .12, .09); d.cap(.36, .12, .54, .12, .08, .07); d.cap(-.14, .60, -.10, 1.08, .28, .30); d.cap(-.04, 1.06, .02, .84, .10, .09); d.cap(.02, .84, .14, .96, .09, .07); d.head(-.04, 1.29); d.hair('short', -.04, 1.29); }],
  ['worker', .03, 1.18, d => { d.legs(.11, .88, .15); d.torso(.235, .195, .20); d.arm(-.23, -.31, 1.10, -.03, 1.16); d.arm(.23, .31, 1.10, .07, 1.14); d.head(0, 1.58); d.hair('hardhat', 0, 1.58); }],
  ['office', .16, 1.20, d => { d.legs(.09, .88, .12); d.coat(.215, .24, .62); d.torso(.215, .17, .18); d.arm(.21, .29, 1.09, .16, 1.18); d.arm(-.21, -.27, 1.12, -.29, .86); d.round(-.44, .50, .32, .25, .03); d.cap(-.29, .84, -.29, .74, .03, .03); d.head(0, 1.60); d.hair('short', 0, 1.60); }],
  ['expecting', .15, 1.20, d => { d.skirt(.16, .22, .44); d.legs(.07, .50, .08, .09); d.torso(.18, .15, .165); d.disc(.10, 1.02, .165); d.arm(-.15, -.24, 1.10, .02, .97); d.arm(.16, .27, 1.09, .15, 1.18); d.head(0, 1.56); d.hair('bun', 0, 1.56); }],
  ['two of them', .0, 1.21, d => { d.x0 = -.19; d.legs(.09, .88, .11); d.torso(.21, .16, .17); d.arm(-.20, -.28, 1.10, -.02, 1.16); d.arm(.20, .24, 1.14, .16, 1.17); d.head(.04, 1.62); d.hair('short', .04, 1.62); d.x0 = .21; d.skirt(.14, .23, .52); d.legs(.07, .55, .08, .09); d.torso(.18, .13, .155); d.arm(.18, .25, 1.09, .04, 1.15); d.head(-.07, 1.53); d.hair('long', -.07, 1.53); d.x0 = 0; }],
  ['with a dog', -.11, 1.19, d => { d.x0 = -.22; d.legs(.09, .88, .13); d.torso(.21, .165, .175); d.arm(-.20, -.28, 1.10, .02, 1.17); d.arm(.20, .28, 1.11, .27, .92); d.head(.02, 1.58); d.hair('beanie', .02, 1.58); d.x0 = 0; d.cap(.06, .92, .36, .40, .014, .014); d.cap(.22, .30, .50, .31, .17, .15); d.cap(.22, .28, .20, .04, .06, .05); d.cap(.30, .26, .30, .04, .06, .05); d.cap(.46, .27, .46, .04, .06, .05); d.cap(.53, .28, .54, .04, .06, .05); d.cap(.52, .35, .60, .48, .11, .10); d.disc(.62, .50, .085); d.cap(.64, .48, .72, .46, .07, .05); d.cap(.57, .57, .55, .50, .05, .04); d.cap(.17, .34, .06, .50, .05, .03); }],
  ['boy', .02, .88, d => { d.k = .74; d.legs(.10, .84, .13); d.torso(.215, .185, .20); d.arm(-.21, -.28, 1.10, -.04, 1.17); d.arm(.21, .28, 1.10, .07, 1.15); d.head(0, 1.62, .12); d.hair('cap', 0, 1.62, 1.18); d.k = 1; }],
];
function pen(g) {
  const d = {
    k: 1, x0: 0,
    P(x, y) { return [(x * d.k + d.x0) * PPM, -y * d.k * PPM]; },
    cap(x1, y1, x2, y2, w1, w2) { const [a, b] = d.P(x1, y1), [c, e] = d.P(x2, y2), r1 = w1 / 2 * d.k * PPM, r2 = w2 / 2 * d.k * PPM, q = Math.atan2(e - b, c - a) + Math.PI / 2; g.beginPath(); g.arc(a, b, r1, q, q + Math.PI); g.arc(c, e, r2, q + Math.PI, q + 2 * Math.PI); g.closePath(); g.fill(); },
    disc(x, y, r, ry = r) { const [a, b] = d.P(x, y); g.beginPath(); g.ellipse(a, b, r * d.k * PPM, ry * d.k * PPM, 0, 0, 7); g.fill(); },
    ring(x, y, r, w) { const [a, b] = d.P(x, y); g.beginPath(); g.arc(a, b, r * PPM, 0, 7); g.lineWidth = w * PPM; g.stroke(); },
    poly(p) { g.beginPath(); p.forEach(([x, y], i) => { const [a, b] = d.P(x, y); i ? g.lineTo(a, b) : g.moveTo(a, b); }); g.closePath(); g.fill(); },
    round(x, y, w, h, r) { const [a, b] = d.P(x, y + h); g.beginPath(); g.roundRect(a, b, w * d.k * PPM, h * d.k * PPM, r * d.k * PPM); g.fill(); },
    legs(w, hip, sp, th = .15) { for (const s of [-1, 1]) { d.cap(s * w, hip, s * sp, .07, th, th * .62); d.cap(s * sp, .045, s * (sp + .05), .035, .085, .07); } },
    torso(sh, wa, hp, top = 1.42) { const lo = top - .56; d.poly([[-sh + .04, top + .02], [sh - .04, top + .02], [sh, top - .05], [wa, top - .36], [hp, lo], [-hp, lo], [-wa, top - .36], [-sh, top - .05]]); d.cap(0, top - .02, 0, top + .08, .11, .10); },
    skirt(a, b, y, top = .96) { d.poly([[-a, top], [a, top], [b, y], [-b, y]]); }, coat(a, b, y) { d.poly([[-a, 1.30], [a, 1.30], [b, y], [-b, y]]); },
    arm(sx, ex, ey, hx, hy, sy = 1.37) { d.cap(sx, sy, ex, ey, .105, .085); d.cap(ex, ey, hx, hy, .085, .065); d.disc(hx, hy, .045); },
    head(x, y, r = .098) { d.disc(x, y, r, r * 1.22); },
    bag(x, y, w, h) { d.round(x - w / 2, y - h / 2, w, h, .03); d.cap(x + .02, y + h / 2, .10, 1.36, .02, .02); },
    hair(kind, x, y, s = 1) {
      const r = .112 * s; if (kind !== 'hardhat') d.disc(x, y + .028 * s, r, r * 1.14);
      if (kind === 'long') d.poly([[x - r, y + .04], [x + r, y + .04], [x + r * 1.18, y - .24], [x + r * .5, y - .27], [x - r * .5, y - .27], [x - r * 1.18, y - .24]]); if (kind === 'bob') { d.poly([[x - r, y + .04], [x + r, y + .04], [x + r * 1.22, y - .12], [x - r * 1.22, y - .12]]); }
      if (kind === 'bun') d.disc(x + .02, y + .185, .058); if (kind === 'perm') for (let i = 0; i < 9; i++) { const a = -.35 + i / 8 * (Math.PI + .7); d.disc(x + Math.cos(a) * .118, y + .035 + Math.sin(a) * .105, .042); }
      if (kind === 'cap') { d.cap(x - .02, y + .075, x + .19 * s, y + .055, .05, .035); } if (kind === 'beanie') { d.disc(x, y + .065, .118, .108); d.disc(x, y + .19, .036); }
      if (kind === 'hardhat') { d.disc(x, y + .07, .135, .105); d.cap(x - .17, y + .055, x + .17, y + .055, .035, .035); }
    },
  }; return d;
}
export function makePeople() {
  const c = document.createElement('canvas'), n = TYPES.length, cw = Math.round(CW * PPM), ch = Math.round(CH * PPM), COLS = 4, ROWS = Math.ceil(n / COLS); c.width = cw * COLS; c.height = ch * ROWS; const g = c.getContext('2d', { willReadFrequently: true }); g.fillStyle = g.strokeStyle = '#fff'; const out = [];
  TYPES.forEach(([name, px, py, draw], i) => {
    const X = i % COLS * cw, Y = Math.floor(i / COLS) * ch; g.save(); g.translate(X + cw / 2, Y + ch - 6); draw(pen(g)); g.restore();
    const I = g.getImageData(X, Y, cw, ch).data, a = (x, y) => x >= 0 && y >= 0 && x < cw && y < ch ? I[(y * cw + x) * 4 + 3] : 0, R = mulberry(100 + i), edge = [], fill = [], m = (x, y) => [(x - cw / 2) / PPM, (ch - 6 - y) / PPM];
    for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) if (a(x, y) > 127) { if (a(x - 1, y) < 128 || a(x + 1, y) < 128 || a(x, y - 1) < 128 || a(x, y + 1) < 128) edge.push(m(x, y)); else { const [u, v] = m(x, y), d = Math.hypot((u - px) * 1.1, v - py - .1), w = 1 / (1 + Math.pow(d / .13, 2)); if (R() < w * .5) fill.push([u, v, w]); } }
    const spread = (L, lv) => { for (let k = L.length - 1; k > 0; k--) { const j = Math.floor(R() * (k + 1)); [L[k], L[j]] = [L[j], L[k]]; } const o = [], used = new Uint8Array(L.length); for (const s of lv) { const occ = new Map(), key = (x, y) => Math.floor(x / s) * 4096 + Math.floor(y / s); for (const p of o) { const q = key(p[0], p[1]); (occ.get(q) || occ.set(q, []).get(q)).push(p); } L.forEach((p, k) => { if (used[k]) return; const gx = Math.floor(p[0] / s), gy = Math.floor(p[1] / s); for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) for (const z of occ.get((gx + dx) * 4096 + gy + dy) || []) if (Math.hypot(z[0] - p[0], z[1] - p[1]) < s) return; used[k] = 1; o.push(p); const q = gx * 4096 + gy; (occ.get(q) || occ.set(q, []).get(q)).push(p); }); } return o; };
    out.push({ name, phone: [px, py], edge: spread(edge, [.40, .22, .13, .085, .058, .040, .028]), fill: spread(fill, [.14, .08, .052, .036, .026, .019]), uv: [X / c.width, Y / c.height, (X + cw) / c.width, (Y + ch) / c.height] });
  });
  return { canvas: c, types: out, foot: 6 / PPM };
}
