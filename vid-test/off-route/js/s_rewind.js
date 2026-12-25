// The bank steps on the brake itself. Silence. Then every style runs backwards, five frames each, the truck never leaving its place.
import { W, H, T, path, rrect, rectPts, circPts, box, lerp, clamp, TAU } from './util.js';
import { seg, eo } from '/core/lib.js'; import { bank, truck, pedal, DECK } from './cast.js'; import { word } from './timeline.js';
import { PG, K, SIG, L1, L2, PP, snap, rise, line, ring, pen, setG } from './s_swiss.js';
const ORDER = ['pop', 'xray', 'quiz', 'silk', 'hose', 'mid', 'pixel', 'spy'], GY = 862; let g;
function fist(x, y, s) { T(g, x, y, s, 0, () => { g.fillStyle = K; g.fillRect(-900, -92, 700, 184); g.fillRect(-184, -106, 40, 212); g.fill(path(rrect(-128, -92, 176, 184, 60))); g.fillRect(-40, -92, 214, 54); g.beginPath(); g.arc(174, -65, 27, 0, TAU); g.fill(); g.fillStyle = PG; for (const v of [-22, 20, 58]) g.fillRect(-30, v, 78, 7); }); }
export function draw(G, t, S, api) {
  g = G; setG(G); const { L, m } = S;
  if (t >= m.back) { const u = t - m.back, i = Math.min(7, Math.floor(u * 24 / 5 + 1e-6)); api.mods[ORDER[i]].ride(G, u); return; }
  const v0 = 1300, td = m.still - m.brake, tb = Math.min(t, m.brake), k = clamp((t - m.brake) / td), D = v0 * tb + (t > m.brake ? v0 * td * (k - k * k / 2) : 0), end = v0 * m.brake + v0 * td / 2, left = end - D, stopped = t >= m.still, q = stopped ? m.still : t;
  g.fillStyle = PG; g.fillRect(0, 0, W, H); g.fillStyle = L1; const gx = 96 + ((-(D - end) + 1421 - 96) % 144 + 144) % 144; for (let i = -1; i < 14; i++) g.fillRect(gx + (i - 1) * 144, 0, 1.5, GY);
  const zin = snap(t, .34, .34), z = lerp(5.2, 1, zin); g.save(); g.translate(960, 540); g.scale(z, z); g.translate(-lerp(1291, 960, zin), -lerp(811, 540, zin));
  g.fillStyle = K; g.fillRect(-1000, GY, 4000, 7);
  // the sign: the destination closes in and stays one module away
  const us = t - m.still, wob = stopped ? .085 * Math.exp(-us * 1.7) * Math.sin(us * 21) : 0; T(g, 1488 + left + 181, GY, 1, wob, () => T(g, -181, 0, 1, 0, () => { g.fillStyle = K; g.fillRect(170, -210, 22, 210); g.fillRect(-6, -424, 380, 220); g.fillStyle = PP; g.fillRect(4, -414, 360, 200); g.fillStyle = K; g.font = '156px GothicBk'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('세종', 184, -306); }));
  if (t > m.brake) { const l = D - v0 * m.brake; g.fillStyle = K; for (const x of [-230, -108, 296]) g.fillRect(960 + x * 1.12 - l, GY - 14, l, 14); }
  const lean = t < m.brake ? 0 : .045 * (1 - snap(t, m.still + .02, .12)) * snap(t, m.brake + .1, .1), on = t > L.k2.t - .05, tk = L.k2.t <= t && t < L.k2.e;
  T(g, 960, GY, 1.12, 0, () => { T(g, 300, 0, 1, lean, () => T(g, -300, 0, 1, 0, () => { const p = pen(), st = t >= m.brake ? 1 : 0; truck(p, { wheel: D * .018 }); T(g, DECK[0], DECK[1] - (!stopped && Math.floor(t * 12) % 2 && t < m.brake ? 5 : 0), .96, st && !stopped ? .06 : 0, () => { const bl = stopped && t > m.still + .42 && t < m.still + .55; bank(p, { look: t < L.k2.t ? [.9, -.1] : stopped ? [0, 0] : [.2, .6], lid: bl ? 1 : 0, mouth: tk ? 1 + Math.floor(t * 12) % 2 : stopped ? 0 : on ? 2 : 0, armL: on && !stopped ? .8 : .12, armR: st ? .92 : on ? .9 : .12, hold: st ? (p, h) => pedal(p, h[0], h[1] + 6, 1.05, .12) : null }); }); })); });
  const hx = lerp(560, -420, snap(t, m.brake + .3, .3)); fist(hx, 560, 1); g.restore();
  // giant pedal, five frames: one module down
  if (t >= m.brake - 5 / 24 && t < m.brake) { const u = seg(t, m.brake - 5 / 24, m.brake - 1 / 24, eo), y = lerp(-60, 260, u); g.fillStyle = PG; g.fillRect(0, 0, W, H); g.fillStyle = L1; for (let i = 0; i <= 12; i++) g.fillRect(96 + i * 144, 0, 1.5, H); g.fillStyle = K; g.fillRect(900, y + 400, 120, 1000); g.fillStyle = SIG; g.fillRect(384, y, 1152, 440); g.fillStyle = PP; for (let i = 0; i < 4; i++) g.fillRect(456, y + 66 + i * 92, 1008, 34); T(g, 960, y + 2, 2.7, 0, () => bank(pen(), { mouth: -1, arms: false, look: [0, 1] })); return; }
  if (t > .34 && t < m.back) { const km = Math.max(0, left) / 1000 * 1.6; g.textBaseline = 'alphabetic'; rise('세종까지', 96, 178, 74, t, .5); g.fillStyle = K; g.fillRect(96, 212, 560 * snap(t, .5, .3), 3); if (t > .5) { g.font = '150px GothicBk'; g.textAlign = 'left'; g.fillStyle = K; g.fillText((stopped ? '0.1' : Math.max(.1, km + .1).toFixed(1)) + ' km', 92, 370); } }
  // the new route: one arc in the signal colour
  if (t > L.k3.t - .06) { const u = snap(t, word(S, 'k3', '다시') + .42, .6), p = new Path2D('M1672 424 V250 A100 100 0 0 0 1572 150 H846'), len = 174 + 157 + 726; g.strokeStyle = SIG; g.lineWidth = 60; g.lineCap = 'butt'; g.setLineDash([len, len]); g.lineDashOffset = len * (1 - u); if (u > 0) g.stroke(p); if (u >= 1) { g.strokeStyle = PP; g.lineWidth = 10; g.setLineDash([54, 78]); g.lineDashOffset = -(t * 620 % 132); g.stroke(p); } g.setLineDash([]); const h = snap(t, word(S, 'k3', '다시') + .56, .16); if (h > 0) { g.fillStyle = SIG; g.beginPath(); g.moveTo(850, 150 - 96 * h); g.lineTo(850 - 130 * h, 150); g.lineTo(850, 150 + 96 * h); g.fill(); } }
  line(S, t);
}
export const texts = (t, S) => [];
export const events = S => { const { m, L } = S; return [{ t: 0, type: 'rolltruck', len: m.brake }, { t: m.brake - 5 / 24, type: 'pedalhit' }, { t: m.brake, type: 'screech', len: m.still - m.brake }, { t: m.still, type: 'silence', len: L.k3.t - m.still }, { t: m.still + .03, type: 'signwob' }, { t: L.k3.t - .02, type: 'dingdong' }, { t: m.back, type: 'rewind', len: S.len - m.back }, ...ORDER.map((n, i) => ({ t: m.back + i * 5 / 24, type: 'flip', n: i }))]; };
