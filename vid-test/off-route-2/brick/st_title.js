// Title: the truck tears past, nine letter bricks drop behind it, two red ones leave the line.
import { G, at, letter, COL, RED, INK, box, cyl } from './parts.js'; import { makeBank, makeTruck } from './actors.js'; import { X } from '../js/shots.js'; import { clamp, lerp, seg, eo, hash } from '/core/lib.js';
const BEAT = 10 / 24, st = t => Math.floor(t * 12 + 1e-6) / 12;
export const TXT = [...'경로를이탈했습니다'], PX = TXT.map((_, i) => -29.3 + 3.0 + i * 6.3 + (i > 2 ? 2.2 : 0));
export function build(S) {
  const g = G(), m = S.m; g.position.x = X.title; const L = TXT.map((c, i) => { const red = c === '이' || c === '탈', b = letter(c, 6, 7.4, 3, red ? RED : COL.white, red ? '#fff' : '#111'); g.add(b); return b; });
  const truck = makeTruck(), bank = makeBank(); g.add(truck, bank);
  return { g, subject: [truck, bank], update(t) {
    const q = st(t); const x = -66 + 118 * t; truck.visible = bank.visible = x < 130; truck.position.set(x, .4 + .12 * Math.abs(Math.sin(q * 40)), 5.5); truck.rotation.z = .02; truck.userData.wheels.forEach(w => { w.rotation.z = -x / 1.65; }); bank.position.set(x - 4.6, 2.72 + .2 * Math.abs(Math.sin(q * 38)), 5.5); bank.rotation.z = .16; bank.face({ look: [.6, .1], mouth: 'wide', arm: [2.6 + .3 * Math.sin(q * 40), 1.4] });
    L.forEach((b, i) => { const T0 = m.let + i * BEAT / 4, u = t - T0, red = i === 3 || i === 4; b.visible = u > -.2; let y = u < 0 ? 200 * u * u * 1.0 + 0 : .55 * Math.exp(-u * 13) * Math.abs(Math.cos(u * 34)); b.rotation.set(0, 0, u < 0 ? .5 * u : .05 * Math.exp(-u * 10) * Math.sin(u * 40 + i)); b.position.set(PX[i], y, -2);
      const th = t - m.thud; if (!red && th > 0) { b.position.y += .7 * Math.exp(-th * 11) * Math.abs(Math.sin(th * 24 + i * .5)); }
      if (red && t > m.jump) { const k = i - 3, v = clamp((t - m.jump) / (m.thud - m.jump)), e = eo(v); b.position.set(PX[i] + (k ? -.9 : -1.5) * e, lerp(0, .4, v) + 9 * 4 * v * (1 - v) * .8, lerp(-2, k ? 7.2 : 5.4, v)); b.rotation.set(0, (k ? -.26 : .28) * e, (k ? -.35 : .3) * Math.sin(v * Math.PI)); if (th > 0) { b.position.y = .4 + .5 * Math.exp(-th * 12) * Math.abs(Math.sin(th * 30)); b.rotation.z = (k ? -.1 : 0) * (1 - Math.exp(-th * 14)) + .1 * Math.exp(-th * 8) * Math.sin(th * 28); if (k) b.position.y += .3 * (1 - Math.exp(-th * 14)); } } });
    return { span: 42 };
  } };
}
