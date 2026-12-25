// Every camera position on the road, as a pure function of film time. Used by the brick layer and by the type layer.
import { front, look, mix, shift, W } from './cam.js'; import { TL, byName as B, at } from './clock.js'; import { clamp, lerp } from '/core/lib.js';
export const BEAT = 10 / 24;
// where the stations stand along the road
export const X = { title: 0, wall: 95, ask: 190, drive: 285, boil: 475, stage: 570, school: 665, saw: 760, past: 855, turn: 950, load: 1045, eyes: 1140, count: 1235, field: 1330, brake: 1425, end: 1520 }; X.lesson = X.ask;
export const bez = (() => { const f = (a, b, c, d) => x => { if (x <= 0) return 0; if (x >= 1) return 1; let lo = 0, hi = 1, u = .5; for (let i = 0; i < 18; i++) { u = (lo + hi) / 2; const q = 3 * a * u * (1 - u) ** 2 + 3 * c * u * u * (1 - u) + u ** 3; q < x ? lo = u : hi = u; } return 3 * b * u * (1 - u) ** 2 + 3 * d * u * u * (1 - u) + u ** 3; }; return f(.7, 0, .2, 1); })();
export const snap = (t, land, d = .3) => bez((t - land + d) / d);                      // starts early, lands on the beat
const kick = (t, t0, a = 8, k = 11, w = 78) => t < t0 || t > t0 + .5 ? 0 : a * Math.exp(-(t - t0) * k) * Math.sin((t - t0) * w);   // a floor hit, in screen px
const drift = (x, t, len, o = {}) => front({ x: x + (o.dx || 0) * t / len, w: lerp(o.w0 || 63, o.w1 || 60.5, clamp(t / len)), h: o.h || 15, d: o.d || 72, fy: o.fy || 800 });
export const HOME = (x, o = {}) => front({ x, w: 62, ...o });                          // the plane on which each station's type is designed

// a run of shots inside one scene: [start, camera(t), blend seconds]; the blend straddles the start, so the move lands just after the beat
const seq = (t, list) => { let c = list[0][1](t); for (let i = 1; i < list.length; i++) { const [a, f, d = .46] = list[i], u = d ? (t - a + d * .45) / d : t >= a - 1e-4 ? 1 : 0; if (u <= 0) break; c = u >= 1 ? f(t) : mix(c, f(t), bez(u)); } return c; };
export const ease = u => { u = clamp(u); return u * u * (3 - 2 * u); };
// the yellow car: rolls in, waits, then races two stations down the road
export const carX = (t, m) => t < m.gas ? X.drive - 5 - 48 * (1 - clamp((t - m.car + .12) / .62)) ** 3 : lerp(X.drive - 5, X.boil - 17, (u => u < .3 ? u * u / .51 : u > .82 ? 1 - (1 - u) ** 2 / .3060 : .17647 + (u - .3) * 1.17647)(clamp((t - m.gas) / (m.boil - m.gas + .3))));

// the word on the wall and the lorry leave the weigh station together
export const outX = (t, m) => { const v = t - m.out + .12; return v <= 0 ? 0 : v < .16 ? -.7 * Math.sin(v / .16 * Math.PI) : 74 * (v - .16) ** 2; };
// the last run: full speed towards Sejong, one beat of braking, then all the way back in reverse
const VB = 56, softplus = (x, k) => x > 40 * k ? x : k * Math.log1p(Math.exp(x / k));
export const lorryX = (t, m, len) => { const D = m.stop - m.stomp, E = X.brake - 4; if (t >= m.back) { const u = (t - m.back) / (len - m.back), p = .34; return E - (E + 84) * (u < p ? u * u / (2 * p * (1 - p / 2)) : (u - p / 2) / (1 - p / 2)); } if (t >= m.stop) return E; if (t > m.stomp) { const u = t - m.stomp; return E - VB * D / 2 + VB * u - VB * u * u / (2 * D); } return E - VB * D / 2 - VB * (m.stomp - t); };
// from one stud (a hundred million won) to all ten thousand
export const PEG = { nx: 125, ny: 80, p: .25, x0: -28.3, y0: 1.1, z: -3.6, at: [34, 47] };
const fieldCam = (t, m) => { const c = HOME(X.field, { w: 60, fy: 812 }), u = Math.max(1 - bez((t - m.cost - .1) / .38), bez((t - m.won + .5) / .66)), q = c.p[2] - PEG.z, wx = PEG.x0 + (PEG.at[0] + .5) * PEG.p, wy = PEG.y0 + (PEG.at[1] + .5) * PEG.p, f = Math.exp(lerp(Math.log(c.f * 7.2 * (1 + .1 * clamp((t - m.cost) / 1))), Math.log(c.f * (1 + .02 * clamp((t - m.won) / 3.6))), u)), S = [lerp(620, c.cx + wx * c.f / q, u), lerp(470, c.cy - (wy - 15) * c.f / q, u)]; return { ...c, f, cx: S[0] - wx * f / q, cy: S[1] + (wy - 15) * f / q }; };

const SH = {
  load: (t, S) => { const m = S.m; let c = seq(t, [[0, t => drift(X.load, t, m.find, { w0: 61, w1: 58, fy: 812 })], [m.find, t => drift(X.load + 5, t - m.find, m.alarm - m.find, { w0: 37, w1: 35, fy: 812 }), .36], [m.alarm, t => drift(X.load, t - m.alarm, S.len - m.alarm, { w0: 60, w1: 57.5, fy: 812 }), .34]]); for (const h of [...m.it, m.alarm]) c = shift(c, 0, kick(t, h, 8)); return c; },
  eyes: (t, S) => { const m = S.m; let c = seq(t, [[0, t => drift(X.eyes, t, m.press, { w0: 61, w1: 57, fy: 806 })], [m.press - .1, t => drift(X.eyes + 7, t - m.press, m.c - m.press, { w0: 48, w1: 46, fy: 810 }), .5], [m.c, t => drift(X.eyes - 6, t - m.c, S.len - m.c, { w0: 49, w1: 47, fy: 806 }), .44]]); for (let i = 0; i < 6; i++) c = shift(c, 0, kick(t, m.press + i * .11, 5)); return c; },
  count: (t, S) => { const m = S.m; let c = seq(t, [[0, t => drift(X.count, t, m.cost, { w0: 61.5, w1: 57.5, fy: 812 })], [m.cost, t => fieldCam(t, m), .5]]); return shift(c, 0, kick(t, m.hit, 15)); },
  brake: (t, S) => { const m = S.m, x = lorryX(t, m, S.len), tight = snap(t, m.k2 + .2, .34) * (1 - snap(t, m.stop + .16, .4)), v = t - m.stop, back = t > m.back; let cx = X.field + softplus(x + 9 - X.field, 3.5); if (back) cx = x + 9 - 6 * ease((t - m.back) / .5); cx += -11 * tight + (v > 0 && !back ? 3.6 * Math.exp(-v * 6) * Math.sin(v * 11) : 0) - 5 * snap(t, m.stop + .3, .4); const w = lerp(lerp(60, 57, ease(t / 1.6)), 47, tight) - 2.6 * ease((Math.min(t, m.back) - m.stop - .4) / (m.back - m.stop - .4)) * (1 - ease((t - m.back) / .6)); return shift(front({ x: cx, w, h: 15, d: 72, fy: 812 }), kick(t, m.stomp, 14), kick(t, m.stomp, 18) + kick(t, m.stop, 12)); },
  end: (t, S) => drift(X.end - 30 * (1 - clamp(t / .32)) ** 3, t, S.len, { w0: 62.6, w1: 60.6, fy: 812 }),
  title: (t, S) => { const m = S.m, u = snap(t, m.square, .5), q = Math.min(t, 1.036), run = q - q * q / 2.072, a = look([-92 + 6 * t + 112 * run, 25, 56], [-60 + 2.4 * t + 110 * run, 3.4, 0], 33), b = drift(X.title, t - m.square, S.len - m.square, { w0: 64.5, w1: 63 }); let c = mix(a, b, u); return shift(c, 0, kick(t, m.thud, 16)); },
  wall: (t, S) => { const m = S.m; let c = drift(X.wall + 1, t, m.pull, { w0: 60, w1: 57.5, fy: 815 }); const u = snap(t, m.pull + .1, .4); c = mix(c, front({ x: X.wall + 5, w: 47, h: 15, d: 72, fy: 812 }), u * (1 - snap(t, m.dig[0] - .05, .3))); for (const h of m.sh) c = shift(c, 0, kick(t, h, 9)); for (const h of m.dig) c = shift(c, 0, kick(t, h, 12)); return shift(c, kick(t, m.crash, 20), kick(t, m.crash, 14)); },
  past: (t, S) => { const m = S.m; let c = seq(t, [[0, t => drift(X.past, t, m.sign, { w0: 61, w1: 58, fy: 808 })], [m.sign, t => drift(X.past - 10.5, t - m.sign, m.storm - m.sign, { w0: 41, w1: 39, fy: 818 }), .4], [m.storm, t => drift(X.past + 1, t - m.storm, 3, { w0: 60, w1: 57.5, fy: 808 }), .36], [m.y97 + .66, t => drift(X.past + 1.5, t - m.y97, 3.4, { w0: 57.5, w1: 54.8, fy: 808 }), .5]]); for (const h of [m.born, m.sit, m.y97]) c = shift(c, 0, kick(t, h, 13)); if (t > m.storm && t < m.y97 + .3) c = shift(c, 3 * Math.sin(t * 61), 2.4 * Math.sin(t * 47)); return c; },
  turn: (t, S) => { const m = S.m; let c = seq(t, [[0, t => drift(X.turn + 1, t, m.tab, { w0: 60, w1: 57, fy: 812 })], [m.tab, t => { const u = (t - m.tab) / 4; return { p: [X.turn - 5, 96, -7], yaw: 0, pitch: -Math.PI / 2 + .0001, f: 1980 + 70 * u, cx: 1345, cy: 528 }; }, .74]]); for (const h of [m.ok1, m.ok2, m.x]) c = shift(c, 0, kick(t, h, 12)); return c; },
  lesson: (t, S) => {
    const m = S.m, cx = carX(t, m), run = cx + lerp(5, 17, ease(((cx - X.drive) / (X.boil - X.drive) - .62) / .33)); let c = seq(t, [
      [0, t => drift(X.ask, t, m.car, { w0: 62, w1: 57 })],
      [m.car, t => drift(X.drive, t - m.car, m.acc - m.car, { w0: 54, w1: 50, fy: 815 })],
      [m.acc, t => drift(X.drive + 13.5, t - m.acc, m.vote - m.acc, { w0: 39, w1: 36, fy: 812 }), .4],
      [m.vote, t => drift(X.drive + 4, t - m.vote, m.gas - m.vote, { w0: 62, w1: 59, fy: 812 }), .42],
      [m.gas + .12, t => front({ x: run, w: 56, fy: 812 }), .3],
      [m.boil + .14, t => { const u = ease((t - m.hot + .1) / 1.5); return front({ x: X.boil + 3 * u, w: 58 + 17 * u, h: 15 + 3 * u, d: 72, fy: 812 + 46 * u }); }, .3],
      [m.stage, t => drift(X.stage, t - m.stage, m.school - m.stage, { w0: 57, w1: 53, fy: 812 })],
      [m.school, t => { const u = (t - m.school) / (m.roof - m.school); return { p: [X.school + .6 * u, 78, 5.2], yaw: 0, pitch: -Math.PI / 2 + .0001, f: 3950 + 160 * u, cx: 960, cy: 520 }; }, .7],
      [m.roof, t => drift(X.school, t - m.roof, m.graph - m.roof, { w0: 47, w1: 43, fy: 822 }), .6],
      [m.graph, t => drift(X.saw, t - m.graph, S.len - m.graph, { w0: 62, w1: 58.5, fy: 806 })],
    ]); for (const h of [m.why, m.why + BEAT / 2, m.put, m.indep]) c = shift(c, 0, kick(t, h, 12)); c = shift(c, kick(t, m.stomp + .1, 16), 0); return c; },
};
export const shotOf = (S, t) => (SH[S.name] || (() => HOME(X[S.name] ?? 0)))(t, S);
const WHIP = [.21, .29];                                                              // a whip pan straddles the cut: it leaves before and lands after
const whips = new Set(['wall', 'past', 'turn', 'load', 'eyes', 'count']);
export function camAt(T) {
  const S = at(T), t = T - S.t0, i = TL.scenes.indexOf(S), N = TL.scenes[i + 1], P = TL.scenes[i - 1];
  if (N && whips.has(N.name) && t > S.len - WHIP[0]) { const u = (t - S.len + WHIP[0]) / (WHIP[0] + WHIP[1]); return mix(shotOf(S, t), shotOf(N, 0), bez(u)); }
  if (P && whips.has(S.name) && t < WHIP[1]) { const u = (t + WHIP[0]) / (WHIP[0] + WHIP[1]); return mix(shotOf(P, P.len), shotOf(S, t), bez(u)); }
  return shotOf(S, t);
}
// shots in which the camera runs with a vehicle: the vehicle gets its own layer and stays sharp while the world streaks by
export const tracked = T => { const S = at(T), t = T - S.t0, m = S.m; return S.name === 'title' ? t < 1 : S.name === 'lesson' ? t > m.gas + .02 && t < m.boil + .2 : S.name === 'brake' ? (t > .3 && t < m.stop + .1) || t > m.back : false; };
export const PAPER = new Set(TL.scenes.map(s => s.name).filter(n => n !== 'open' && n !== 'home'));
