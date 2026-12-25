// Who decided? The same question gets the same slot three times; then the stage is seen as a plan.
import { tx, rise, slot, snap, clamp, K, SIG, BEAT } from './type.js'; import { X, HOME } from './shots.js';
const HX = 1290;
export function under(g, t, S, { cam, wall }) {
  const m = S.m; if (Math.abs(cam.pitch) < .002) { wall(X.turn + 1, { w: 58.5, fy: 812 }); const T0 = .75; rise(g, '누가 정했나', HX, 206, 62, t, T0, { f: 'GothicS' }); slot(g, [[T0 + .1, '한국은행'], [m.r1 + .5, '한국은행'], [m.r2 + .62, '정부', SIG]], HX, 340, 138, t, { w: 560 }); return; }
  if (cam.pitch > -1.5) return; g.setTransform(1, 0, 0, 1, 0, 0);
  const u = clamp((t - m.who + .02) / .42), a = '어디로 가느냐'; if (u <= 0) rise(g, a, 102, 262, 118, t, m.where, { d: .22 }); else if (u < 1) { g.save(); g.translate(102 + 40 * u, 262 + 900 * u * u); g.rotate(.5 * u + 1.1 * u * u); tx(g, a, 0, 0, 118, K); g.restore(); }
  rise(g, '누가', 88, 560, 330, t, m.who + .06, { d: .24 }); rise(g, '정하느냐', 102, 664, 92, t, m.who + .06 + BEAT, {});
}
export const texts = (t, S) => { const m = S.m, o = [], b = (id, text, a, z, ...q) => { if (t > a && t < z) o.push({ id, text, x0: q[0], y0: q[1], x1: q[2], y1: q[3], ...(q[4] || {}) }); }; b('who1', '누가 정했나 한국은행', .9, m.r2 + .4, HX, 150, 1824, 370); b('who2', '누가 정했나 정부', m.r2 + .65, m.tab - .3, HX, 150, 1824, 370); b('w', '어디로 가느냐', m.where, m.who, 102, 160, 900, 290, { pass: true }); b('w2', '누가 정하느냐', m.who + .1, S.len - .2, 88, 260, 860, 690); return o; };
export const events = S => { const m = S.m; return [{ t: .75, type: 'tick' }, { t: m.ok1, type: 'ok' }, { t: m.r1 - .31, type: 'turn' }, { t: m.ok2, type: 'ok', i: 1 }, { t: m.r2 - .31, type: 'turn' }, { t: m.r2 + .4, type: 'thud', i: 3, g: .5 }, { t: m.x, type: 'no' }, { t: m.tab - .3, type: 'whoosh', len: .7 }, ...[0, 1, 2].map(i => ({ t: m.tab + .42 + i * BEAT / 2, type: i < 2 ? 'click' : 'thud', i })), { t: m.where, type: 'tick' }, { t: m.who, type: 'thud', i: 0 }]; };
