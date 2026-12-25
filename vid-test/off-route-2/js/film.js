// The film: paper and grid, type on the wall, the brick layer (out/3d) on top, then callouts, route bar and subtitles. The desk scenes come from out/desk.
import { TL, byName as B, at } from './clock.js'; import { camAt, X, PAPER, HOME, tracked } from './shots.js'; import { proj, W, H } from './cam.js'; import { sheet, finish, plane, mk, clamp } from './type.js'; import { bar, sub } from './hud.js';
const Q = new URLSearchParams(location.search), only = Q.get('scene'), NAMES = TL.scenes.map(s => s.name), mods = {};
await Promise.all(NAMES.map(async n => { mods[n] = await import(`./t_${n}.js`).catch(e => { if (!/Failed to fetch/.test(e.message)) throw e; return {}; }); }));
const cv = mk(); cv.id = 'film'; document.getElementById('stage').appendChild(cv); const g = cv.getContext('2d', { alpha: false }), buf = mk(), bg = buf.getContext('2d', { alpha: false });
const img = async p => { const r = await fetch(p); if (!r.ok) return null; return createImageBitmap(await r.blob()); }, F = n => String(n).padStart(5, '0');
export const api = { TL, B, camAt, img, frame: (T, l = '') => img(`out/3d/f${F(Math.round(T * 24))}${l}.png`), desk: n => img(`out/desk/f${F(n)}.jpg`) };
const OFF = only ? B[only].t0 : 0; window.DUR = only ? B[only].len : TL.dur; window.READY = false;
const near = (n, cx) => { const x = X[n]; return n === 'lesson' ? cx > X.ask - 85 && cx < X.saw + 85 : n === 'count' ? cx > X.count - 85 && cx < X.field + 85 : Math.abs(cx - x) < 85; };
// how far the picture travels in one frame; at a cut from or to the desk only this side of the cut counts
const speed = T => { const e = 1 / 48, on = d => PAPER.has(at(T + d).name), l = on(-e) ? -e : 0, r = on(e) ? e : 0; if (l === r) return [0, 0]; const a = camAt(T + l), b = camAt(T + r), k = 2 * e / (r - l), pa = proj(a), pb = proj(b), q = [(a.p[0] + b.p[0]) / 2, 4, 0], u = pa(...q), v = pb(...q); return [(v[0] - u[0]) * k, (v[1] - u[1]) * k]; };
// a streak along (vx, vy): two passes of a box blur, fine and coarse, so it never breaks up into ghosts
function streak(vx, vy) { const v = Math.hypot(vx, vy) * .55; if (v <= 14) return; const n = Math.min(16, Math.max(3, Math.ceil(Math.sqrt(v / 2.2)))); for (const step of [1 / (n * n), 1 / n]) { bg.globalAlpha = 1; bg.drawImage(cv, 0, 0); for (let i = 1; i < n; i++) { const k = (i % 2 ? 1 : -1) * Math.ceil(i / 2) * step; g.globalAlpha = 1 / (i + 1); g.drawImage(buf, vx * .55 * k, vy * .55 * k); } g.globalAlpha = 1; } }
// the desk near its two seams: as the paper sweep fills the frame it takes on the grain of the paper stage; the last pan streaks
const seam = (S, t) => S.name === 'open' ? clamp((t - S.m.launch - .5) / .28) : Math.max(1 - clamp(t / .36), clamp((t - S.m.off - .08) / .2)), pan = (S, t) => S.name === 'home' ? 530 * clamp((t - S.m.off + .1) / .4) * 36 / 24 : 0;
async function paper(T, S, t) {
  const cam = camAt(T), P = proj(cam); sheet(g, cam); const list = NAMES.filter(n => PAPER.has(n) && (mods[n].under || mods[n].over) && near(n, cam.p[0])), A = n => ({ cam, P, api, T, home: HOME(X[n]), wall: (x = X[n], o = {}) => plane(g, HOME(x, o), cam, o.z) });
  for (const n of list) if (mods[n].under) { g.save(); mods[n].under(g, T - B[n].t0, B[n], A(n)); g.restore(); }
  const f = Q.get('no3d') ? null : await api.frame(T); g.setTransform(1, 0, 0, 1, 0, 0); if (f) { g.drawImage(f, 0, 0); f.close(); }
  for (const n of list) if (mods[n].over) { g.save(); mods[n].over(g, T - B[n].t0, B[n], A(n)); g.restore(); }
  g.setTransform(1, 0, 0, 1, 0, 0); streak(...speed(T));
  if (tracked(T) && !Q.get('no3d')) { const s = await api.frame(T, 'b'); if (s) { g.drawImage(s, 0, 0); s.close(); } }
  for (const n of list) if (mods[n].front) { g.save(); await mods[n].front(g, T - B[n].t0, B[n], A(n)); g.restore(); }
}
window.EV = TL.scenes.filter(S => !only || S.name === only).flatMap(S => (mods[S.name].events?.(S, api) || []).map(e => ({ ...e, t: +(S.t0 - OFF + e.t).toFixed(4), scene: S.name })));
window.TEXTS = u => { const T = u + OFF, S = at(T); return (mods[S.name].texts?.(T - S.t0, S) || []).map(b => ({ ...b, id: S.name + ':' + b.id })); };
window.render = async u => { if (Q.get('dry')) return; const T = u + OFF, S = at(T), t = Math.max(0, T - S.t0); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
  if (PAPER.has(S.name)) { await paper(T, S, t); finish(g); if (!mods[S.name].nobar?.(t, S)) bar(g, T); } else { const f = await api.desk(Math.round(t * 24) + (S.name === 'home' ? Math.round(B.open.len * 24) : 0)); if (f) { g.drawImage(f, 0, 0); f.close(); } else { g.fillStyle = '#6b4a30'; g.fillRect(0, 0, W, H); } streak(-pan(S, t), 0); finish(g, seam(S, t)); }
  if (mods[S.name].top) { g.save(); await mods[S.name].top(g, t, S, api); g.restore(); } if (!mods[S.name].nosub?.(t, S)) sub(g, S, t, !PAPER.has(S.name) || mods[S.name].tile?.(t, S)); };
(async () => { await Promise.all(['GothicBk', 'GothicS'].map(f => document.fonts.load(`40px ${f}`, '한국은행₩0A'))); for (const n of NAMES) if (mods[n].init && (!only || only === n)) await mods[n].init(B[n], api); })().then(() => { window.READY = true; }, e => { setTimeout(() => { throw e; }); });
