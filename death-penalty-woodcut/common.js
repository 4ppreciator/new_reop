// shared plate builders
import { PW, PH } from './stage.js';
// a chapter title plate: numeral in relief, the title cut out, two knife rules
export function chapTitle(n, name, o = {}) {
  const y = o.y ?? PH * .56;
  return [
    { k: 'carve', s: n ? `제 ${n} 장` : (o.kicker ?? ''), x: PW / 2, y: y - 150, size: 46, mode: 'cut', t0: o.t0 },
    { k: 'carve', s: name, x: PW / 2, y, size: o.size ?? 118, mode: 'cut', t0: o.t0, angle: -.5 },
    { k: 'line', pts: [[PW / 2 - 300, y + 70], [PW / 2 + 300, y + 74]], w: 5, kind: 'v', t0: o.t0 },
    { k: 'line', pts: [[PW / 2 - 300, y - 112], [PW / 2 + 300, y - 110]], w: 3, kind: 'k', t0: o.t0 },
    ...(o.extra || []),
  ];
}

import * as WC from './engine/index.js';
// shorthands
export const cut = (s, x, y, size, t0, o = {}) => ({ k: 'carve', s, x, y, size, t0, ...o });
export const rel = (s, x, y, size, t0, o = {}) => ({ k: 'carve', s, x, y, size, t0, mode: 'relief', ...o });
export const seal = (s, x, y, t0, size = 120, o = {}) => ({ k: 'seal', s, x, y, t0, size, ...o });
export const label = (s, x, y, size, t0, o = {}) => ({ k: 'text', s, x, y, size, t0, ...o });
export const fig = (x, y, s, t0, o = {}) => ({ k: 'figure', x, y, s, t0, ...o });
export const ln = (pts, t0, o = {}) => ({ k: 'line', pts, t0, ...o });
export const arrow = (pts, t0, o = {}) => ({ k: 'line', pts, t0, head: o.head ?? 22, w: o.w ?? 8, ...o });
export const hole = (box, t0, o = {}) => ({ k: 'hole', box, t0, ...o });
export const sweep = (t0, o = {}) => ({ k: 'sweep', box: o.box || [0, 0, PW, PH], t0, ...o });
export const gouge = (box, t0, o = {}) => ({ k: 'gouge', box, t0, ...o });
export const solid = (polys, t0, o = {}) => ({ k: 'solid', polys, t0, ...o });
export const glow = (t0, o = {}) => sweep(t0, { sp: 14, angle: .02, tone: (x, y) => .2 + .62 * Math.max(0, 1 - Math.hypot(((x - (o.cx ?? PW / 2)) / 1.6), y - (o.cy ?? PH / 2)) / (o.r ?? 700)), ...o });
// a crowd of small figures along a line
export function crowd(x0, x1, y, n, s, t0, o = {}) {
  const out = [];
  for (let i = 0; i < n; i++) { const u = n > 1 ? i / (n - 1) : .5; out.push(fig(x0 + (x1 - x0) * u + ((i * 37) % 11 - 5), y + ((i * 53) % 7) - 3, s * (.92 + ((i * 29) % 9) / 50), typeof t0 === 'number' ? t0 + i * .05 : t0, { dur: .5, seed: 100 + i, flip: i % 2 ? 1 : -1, pose: o.pose, ...(o.each ? o.each(i) : {}) })); }
  return out;
}
// institutional buildings (simple facades), feet at (x, y), width w
export function building(kind, x, y, w) {
  const h = w * .9, L = x - w / 2, Rr = x + w / 2, polys = [];
  if (kind === 'court') {         // pediment + columns
    polys.push([[L - 10, y - h * .72], [x, y - h * 1.02], [Rr + 10, y - h * .72]]);
    polys.push(WC.rect(L - 10, y - h * .7, w + 20, h * .08));
    for (let i = 0; i < 5; i++) polys.push(WC.rect(L + 8 + i * (w - 36) / 4, y - h * .6, 20, h * .5));
    polys.push(WC.rect(L - 20, y - h * .1, w + 40, h * .1));
  } else if (kind === 'assembly') { // dome
    const dome = []; for (let i = 0; i <= 24; i++) { const a = Math.PI + Math.PI * i / 24; dome.push([x + Math.cos(a) * w * .32, y - h * .62 + Math.sin(a) * h * .34]); }
    polys.push(dome); polys.push(WC.rect(L, y - h * .62, w, h * .52)); polys.push(WC.rect(L - 20, y - h * .1, w + 40, h * .1));
  } else {                         // ministry: block with windows (windows cut later)
    polys.push(WC.rect(L, y - h * .9, w, h * .8)); polys.push(WC.rect(L - 20, y - h * .1, w + 40, h * .1));
  }
  return polys;
}
// windows for the ministry block (white cuts)
export function windows(x, y, w, t0) {
  const h = w * .9, L = x - w / 2, out = [];
  for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) out.push(hole([L + 18 + c * (w - 36) / 4, y - h * .84 + r * h * .18, L + 18 + c * (w - 36) / 4 + (w - 36) / 4 - 16, y - h * .84 + r * h * .18 + h * .1], t0, { dur: .2, sp: 5, clean: true }));
  return out;
}
// a balance: post, beam tilted by `tilt` (rad), pans hanging; returns polys + pan centres
export function scales(cx, cy, s, tilt = 0) {
  const bw = s, ca = Math.cos(tilt), sa = Math.sin(tilt);
  const beam = [[-bw / 2, -6], [bw / 2, -6], [bw / 2, 6], [-bw / 2, 6]].map(([u, v]) => [cx + u * ca - v * sa, cy + u * sa + v * ca]);
  const post = WC.rect(cx - 9, cy, 18, s * .62), base = [[cx - s * .2, cy + s * .66], [cx + s * .2, cy + s * .66], [cx + s * .12, cy + s * .6], [cx - s * .12, cy + s * .6]];
  const ends = [[cx - bw / 2 * ca, cy - bw / 2 * sa], [cx + bw / 2 * ca, cy + bw / 2 * sa]];
  const pans = ends.map(([ex, ey]) => { const py = ey + s * .34, P = []; for (let i = 0; i <= 16; i++) { const a = Math.PI * i / 16; P.push([ex + Math.cos(a) * s * .2, py + Math.sin(a) * s * .07]); } return { poly: P, x: ex, y: py, top: ey }; });
  const strings = pans.flatMap(p => [[[p.x, p.top], [p.x - s * .19, p.y]], [[p.x, p.top], [p.x + s * .19, p.y]]]);
  return { polys: [beam, post, base, ...pans.map(p => p.poly), WC.ellipse(cx, cy - 4, 16, 16, 16)], pans, strings };
}
export function scaleItems(cx, cy, s, tilt, t0, o = {}) {
  const S = scales(cx, cy, s, tilt);
  return [solid(S.polys, t0, { sp: 5, halo: 6, dur: .8, light: WC.light(.5, -.7, .4), ...o }), ...S.strings.map((p, i) => ln(p, t0, { w: 3, kind: 'k', seg: [400, 500], gap: [0, 0], dur: .3, seed: 300 + i }))];
}
