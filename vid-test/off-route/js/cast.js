// The two constants of the film, as geometry only: the little bank and its truck. Each style supplies a pen that decides ink, edge and material.
// pen: poly(role, pts, key) · circ(role, x, y, r, key) · limb(role, pts, w, key) · text(role, str, x, y, px)
import { rectPts } from './util.js'; import { lerp, TAU } from '/core/lib.js';
export const BANK = { w: 412, h: 352, eye: [56, -146, 42] };
export function bank(p, o = {}) {   // origin: bottom centre, about 412 × 352 units
  const { look = [0, 0], lid = 0, mouth = 0, armL = .12, armR = .12, hold = null, arms = true, brow = 0 } = o; const hands = {};
  if (arms) for (const s of [-1, 1]) { const a = s < 0 ? armL : armR, an = lerp(1.2, -1.15, a), x = s * 178, y = -150, hx = x + s * Math.cos(an) * 94, hy = y + Math.sin(an) * 94; p.limb('arm', [[x - s * 10, y], [x + s * Math.cos(an * .75) * 50, y + Math.sin(an * .75) * 50], [hx, hy]], 22, 'arm' + s + a.toFixed(2)); p.circ('hand', hx, hy, 20, 'hd' + s); hands[s] = [hx, hy]; }
  p.poly('base', rectPts(-196, -20, 392, 20), 'b0'); p.poly('step', rectPts(-180, -38, 360, 18), 'b1'); p.poly('wall', rectPts(-158, -198, 316, 160), 'wl');
  for (const x of [-142, -56, 56, 142]) { p.poly('col', rectPts(x - 19, -192, 38, 150), 'c' + x); p.poly('cap', rectPts(x - 26, -198, 52, 12), 'k' + x); p.poly('cap', rectPts(x - 26, -48, 52, 11), 'f' + x); }
  p.poly('frieze', rectPts(-186, -238, 372, 42), 'fr'); p.text('name', '한국은행', 0, -216, 29);
  p.poly('roof', [[-208, -238], [0, -354], [208, -238]], 'rf'); p.circ('coin', 0, -280, 31, 'cn'); p.text('won', '₩', 0, -279, 42);
  for (const s of [-1, 1]) { p.circ('eye', s * 56, -146, 42, 'e' + s); if (lid < 1) p.circ('pupil', s * 56 + look[0] * 17, -146 + look[1] * 17, 20, 'p' + s); if (lid > 0) p.lid ? p.lid(s * 56, -146, 42, lid) : p.poly('lid', rectPts(s * 56 - 44, -190, 88, 88 * lid), 'l' + s + lid); if (brow) p.limb('brow', [[s * 56 - 34, -196 + s * brow * 12], [s * 56 + 34, -196 - s * brow * 12]], 9, 'br' + s + brow); }
  if (mouth === 0) p.limb('mouth', [[-15, -76], [15, -76]], 7, 'm0'); else if (mouth === -1) p.limb('mouth', [[-20, -66], [0, -78], [20, -66]], 7, 'm-1'); else if (mouth === 9) p.limb('mouth', [[-22, -84], [0, -68], [22, -84]], 7, 'm9'); else p.circ('gape', 0, -74, 9 + mouth * 7, 'm' + mouth);
  if (hold) hold(p, hands[1]); return hands;
}
export function truck(p, o = {}) {   // origin: under the middle of the bed on the ground, facing right; the deck is at y = -112
  const { wheel = 0, label = '강 제 이 사' } = o;
  p.poly('frame', rectPts(-300, -80, 690, 20), 'fm'); p.poly('bed', rectPts(-318, -112, 476, 46), 'bd'); p.text('label', label, 46, -88, 31); p.poly('bed', rectPts(142, -210, 16, 110), 'bk');
  p.poly('cab', [[176, -76], [176, -262], [308, -262], [366, -168], [400, -156], [400, -76]], 'cb'); p.poly('glass', [[206, -168], [206, -240], [298, -240], [340, -168]], 'gl'); p.poly('trim', rectPts(176, -112, 224, 10), 'tr'); p.poly('lamp', rectPts(386, -138, 18, 24), 'lp'); p.poly('bumper', rectPts(372, -80, 40, 18), 'bp');
  for (const x of [-230, -108, 296]) { p.circ('tire', x, -46, 46, 't' + x); p.circ('hub', x, -46, 23, 'h' + x); for (let i = 0; i < 4; i++) { const a = wheel + i * TAU / 4; p.circ('bolt', x + Math.cos(a) * 13, -46 + Math.sin(a) * 13, 3.6, 'q' + x + i); } }
}
export const DECK = [-92, -112];                 // where the bank stands on the truck
export function pedal(p, x, y, s = 1, a = 0) {   // the red brake: arm + pad
  const c = Math.cos(a), n = Math.sin(a), R = ([u, v]) => [x + (u * c - v * n) * s, y + (u * n + v * c) * s]; p.limb('rod', [[0, 0], [0, -62]].map(R), 11 * s, 'pr' + a.toFixed(2) + s); p.poly('brake', [[-46, -66], [46, -66], [46, -112], [-46, -112]].map(R), 'pb' + a.toFixed(2) + s + x + y); for (const v of [-78, -89, -100]) p.limb('tread', [[-34, v], [34, v]].map(R), 4 * s, 'pt' + v + a.toFixed(2) + s);
}
