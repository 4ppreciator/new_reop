// Two things that never move: the route bar at the top (who drives, how far) and the subtitle at the lower left.
import { tx, rule, snap, bez, clamp, lerp, K, SIG, PG, PP, L2, BLUE, GOLD, NAVY, BEAT, width } from './type.js'; import { TL, byName as B } from './clock.js'; import { cue } from './subs.js'; import { X } from './shots.js';
const order = ['title', 'wall', 'lesson', 'past', 'turn', 'load', 'eyes', 'count', 'brake'], A = 560, Z = 1716, Y = 66;
const pos = i => i / order.length * .93 + .035;
export function progress(T) { const b = B.brake; let p = pos(0); order.forEach((n, i) => { if (i && T > B[n].t0 - .3) p = lerp(pos(i - 1), pos(i), bez((T - B[n].t0 + .3) / .75)); }); if (T > b.t0 + .4) p = lerp(pos(order.length - 1), .985, clamp((T - b.t0 - .4) / (b.m.stop - .4)) ** .8); if (T > b.t0 + b.m.back) p = lerp(.985, 0, bez((T - b.t0 - b.m.back) / (b.len - b.m.back - .1))); return p; }
const lorry = (g, x, y, flip) => { g.save(); g.translate(x, y); if (flip) g.scale(-1, 1); g.fillStyle = '#efe2bf'; g.fillRect(-24, -31, 26, 13); g.beginPath(); g.moveTo(-28, -31); g.lineTo(-11, -42); g.lineTo(6, -31); g.fill(); g.fillStyle = BLUE; g.fillRect(-29, -18, 40, 9); g.fillRect(11, -26, 16, 17); g.fillStyle = PG; g.fillRect(16, -22, 8, 6); g.fillStyle = K; for (const q of [-19, 16]) { g.beginPath(); g.arc(q, -7, 6.5, 0, 7); g.fill(); } g.restore(); };
export function bar(g, T) {
  g.setTransform(1, 0, 0, 1, 0, 0); const b = B.brake, t0 = B.title.t0, own = T > b.t0 + b.m.flip, u = snap(T, t0 + BEAT * 7, .4); if (u <= 0) return; g.save(); g.translate(0, -(1 - u) * 120); g.fillStyle = PG; g.fillRect(0, -20, 1920, 128); rule(g, 0, 106, 1920, L2, 2);
  const f = snap(T, b.t0 + b.m.flip, .2); g.fillStyle = own ? SIG : K; g.fillRect(96, 38, 86, 44); tx(g, '운전', 139, 71, 31, PP, { al: 'center' }); g.save(); g.beginPath(); g.rect(196, 36, 200, 50); g.clip(); tx(g, '정부', 198, 74 - 52 * f, 38, K); tx(g, '한국은행', 198, 74 + 52 * (1 - f), 38, SIG); g.restore();
  tx(g, '서울', A - 24, 74, 34, K, { al: 'right' }); tx(g, '세종', 1824, 74, 34, K, { al: 'right' }); const p = progress(T), x = lerp(A, Z, p); rule(g, A, Y - 1.5, Z - A, L2, 3); rule(g, A, Y - 4, x - A, K, 8); for (let i = 0; i <= order.length; i++) { const q = i === order.length ? Z : lerp(A, Z, i ? pos(i) : 0); g.fillStyle = q <= x + 1 ? K : L2; g.beginPath(); g.arc(q, Y, i === 0 || i === order.length ? 10 : 6.5, 0, 7); g.fill(); }
  lorry(g, x, Y + 2, T > b.t0 + b.m.back); g.restore();
}
export const WHO = { navi: K, bok: GOLD, gov: NAVY, cand: '#5d6166', crowd: '#8d9298', invA: '#8d9298', invB: '#8d9298', invC: '#8d9298' };
const stud = (g, x, y, c) => { g.fillStyle = c; g.fillRect(x, y, 34, 25); g.fillRect(x + 4, y - 6, 10, 7); g.fillRect(x + 20, y - 6, 10, 7); };
// flush left on the first column, one size; the little brick carries the speaker's colour. On the desk the words sit on a white printed tile.
export function sub(g, S, t, desk) {
  const c = cue(S, t); if (!c) return; const px = 54, y = 1002, x = 150; g.setTransform(1, 0, 0, 1, 0, 0); const u = snap(t, c.a + .13, .13);
  if (desk) { const w = width(g, c.text, px) + 150; g.save(); g.shadowColor = 'rgba(20,10,0,.38)'; g.shadowBlur = 22; g.shadowOffsetY = 9; g.fillStyle = '#f7f6f2'; g.beginPath(); g.roundRect(72, y - 72, w, 100, 7); g.fill(); g.restore(); g.fillStyle = 'rgba(0,0,0,.09)'; g.fillRect(78, y + 23, w - 12, 4); }
  stud(g, 96, y - 33, WHO[c.who]); g.save(); g.beginPath(); g.rect(x - 8, y - px, 1760, px * 1.28); g.clip(); tx(g, c.text, x, y + (1 - u) * px * 1.25, px, K); g.restore();
}
