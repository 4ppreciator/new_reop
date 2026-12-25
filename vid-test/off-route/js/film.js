// 「경로를 이탈했습니다」: one canvas, one timeline, thirteen scenes. ?scene=<name> shows a single scene on its own clock.
import { build } from './timeline.js'; import { mk, W, H, ctx } from './util.js';
const Q = new URLSearchParams(location.search), only = Q.get('scene');
const [L, meta] = await Promise.all([fetch('lines.json').then(r => r.json()), fetch('voices/meta.json').then(r => r.ok ? r.json() : {}).catch(() => ({}))]);
export const TL = build(L.lines, meta); const mods = {};
await Promise.all(TL.scenes.map(async S => { mods[S.name] = await import(`./s_${S.name}.js`).catch(e => { if (!/Failed to fetch/.test(e.message)) throw e; return null; }); }));
const cv = mk(); cv.id = 'film'; document.getElementById('stage').appendChild(cv); const g = ctx(cv);
const FONTS = ['BHS', 'Jua', 'Gal7', 'Gal9', 'Gal11', 'Gal11B', 'Gal14', 'DoHyeon', 'Bagel', 'Gasoek', 'SunB', 'SunM', 'YeonSung', 'SongMyung', 'PlexB', 'PlexS', 'GothicBk', 'GothicS', 'Shrikhand', 'ShareTech'];
const api = { TL, mods, scene: n => TL.scenes.find(s => s.name === n) };
const ready = (async () => { await Promise.all(FONTS.map(f => document.fonts.load(`40px ${f}`, '한국은행₩0A'))); for (const S of TL.scenes) if (mods[S.name]?.init && (!only || only === S.name || only === 'rewind')) await mods[S.name].init(S, api); })();
const at = t => { if (only) return [TL.scenes.find(s => s.name === only), t]; let S = TL.scenes[0]; for (const s of TL.scenes) if (t >= s.t0 - 1e-4) S = s; return [S, t - S.t0]; };
window.DUR = only ? TL.scenes.find(s => s.name === only).len : TL.dur; window.READY = false; ready.then(() => { window.READY = true; }, e => { setTimeout(() => { throw e; }); });
window.EV = TL.scenes.filter(S => !only || S.name === only).flatMap(S => (mods[S.name]?.events?.(S, api) || []).map(e => ({ ...e, t: +((only ? 0 : S.t0) + e.t).toFixed(4), scene: S.name })));
window.TEXTS = t => { const [S, u] = at(t); return (mods[S.name]?.texts?.(u, S, api) || []).map(b => ({ ...b, id: S.name + ':' + b.id })); };
window.render = async t => { if (Q.get('dry')) return; const [S, u] = at(t);   // ?dry=1: timeline and texts only, for the reading check
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.fillStyle = '#000'; g.fillRect(0, 0, W, H); const m = mods[S.name]; if (m) await m.draw(g, Math.max(0, u), S, api); else { g.fillStyle = '#334'; g.fillRect(0, 0, W, H); g.fillStyle = '#fff'; g.font = '80px sans-serif'; g.fillText(S.name + ' ' + u.toFixed(2), 100, 200); } };
