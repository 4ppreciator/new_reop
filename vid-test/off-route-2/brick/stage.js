// The paper stage: one road, one row of stations. window.render(T) draws the brick layer of film time T on a transparent ground.
import { scene, paper, done, grade, floor, wall, mask } from './engine.js'; import { road } from './parts.js'; import { camAt, X, tracked } from '../js/shots.js'; import { TL, byName as B, at } from '../js/clock.js';
const Q = new URLSearchParams(location.search), only = (Q.get('st') || 'title,wall,lesson,past,turn,load,eyes,count,brake,end').split(',');
scene.add(road); const ST = {};
await Promise.all(only.map(async n => { const m = await import(`./st_${n}.js`).catch(e => { if (!/Failed to fetch/.test(e.message)) throw e; return null; }); if (m) { ST[n] = m.build(B[n]); scene.add(ST[n].g); } }));
window.DUR = TL.dur; window.EV = []; window.TEXTS = () => [];
const isolate = (sub, only) => { const undo = [], hide = o => { undo.push([o, o.visible]); o.visible = false; }; for (const n in ST) for (const c of ST[n].g.children) if (sub.includes(c) !== only) hide(c); if (only) hide(road); return () => undo.reverse().forEach(([o, v]) => { o.visible = v; }); };
// layer 0: everything (without the tracked vehicle, if there is one); layer 1: the vehicle alone. Returns true when there are two layers.
window.render = (T, layer = 0) => {
  const S = at(T), cam = camAt(T), cx = cam.p[0]; let o = {}; grade.drain.value = 0; grade.expo.value = 1;
  for (const n in ST) { const s = B[n], near = ST[n].near ? ST[n].near(T - s.t0, cx) : Math.abs(cx - X[n]) < 95; ST[n].g.visible = near; if (near) o = { ...o, ...(ST[n].update(Math.min(T - s.t0, s.len), s, { T, cam, active: s === S }) || {}) }; }
  floor.position.x = wall.position.x = mask.position.x = cx; road.visible = o.road !== false; road.at(cx, o.scroll || 0); const two = tracked(T) && !!ST[S.name]?.subject, back = two ? isolate(ST[S.name].subject, layer === 1) : null;
  paper(cam, { x: o.sx ?? cx, z: o.sz ?? 0, span: o.span || 40, cspan: o.cspan || 44, y: o.sy ?? 5, kI: o.kI, eI: o.eI, hI: o.hI, L: o.L }); done(); back?.(); return two;
};
window.render(B[only[0]].t0 + .01); window.render(B[only[0]].t0 + .02); window.READY = true;
