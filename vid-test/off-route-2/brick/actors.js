// The bank (한은이), the blue one-ton truck, the big hand, trees and houses: all built from the parts in bricks.js
import * as THREE from 'three';
import { COL, BRICK, PLATE, box, cyl, M, at, trapGeo, cylGeo, printed, abs } from './bricks.js';
const G = (...c) => { const g = new THREE.Group(); g.add(...c.flat()); return g; };
const face = (r, h, c, o) => { const m = cyl(r, h, c, o); m.rotation.x = Math.PI / 2; return m; };

export function makeBank() {
  const g = new THREE.Group();
  g.add(at(box(12, 7, PLATE, COL.gray), 0, 0, 0), at(box(11, 6, PLATE, COL.white), 0, PLATE, -.2));
  const y0 = PLATE * 2;
  // the face is a pair of cupboard doors (hinged at the outer walls); behind them an empty room, so something can be found inside
  const doors = [-1, 1].map(s => { const d = new THREE.Group(); d.position.set(s * 5, y0, .15); const p = (o, x, y, z) => { o.position.set(x - s * 5, y, z - .15); d.add(o); return o; };
    for (let i = 0; i < 4; i++) { const h = i === 3 ? .3 : BRICK, o = { tile: true }; if (i % 2) { p(box(3, 1, h, COL.cream, o), s * 1.5, i * BRICK, .1); p(box(2, 1, h, COL.cream, o), s * 4, i * BRICK, .1); } else p(box(5, 1, h, COL.cream, o), s * 2.5, i * BRICK, .1); }
    p(cyl(.72, .3, COL.white), s * 1.75, 0, 1.7); for (let i = 0; i < 3; i++) p(cyl(.55, i === 2 ? .9 : 1.2, COL.white), s * 1.75, .3 + i * 1.2, 1.7); p(cyl(.75, .3, COL.white), s * 1.75, 3.6, 1.7); d.userData.p = p; g.add(d); return d; });
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) g.add(at(box(1, 2, i === 3 ? .3 : BRICK, COL.cream, { tile: true }), s * 4.5, y0 + i * BRICK, -1.4)); g.add(at(box(10, .5, 3.9, '#b9ad90', { tile: true, matte: true }), 0, y0, -2.4));
  for (const x of [-4.4, 4.4]) {
    g.add(at(cyl(.72, .3, COL.white), x, y0, 1.7));
    for (let i = 0; i < 3; i++) g.add(at(cyl(.55, i === 2 ? .9 : 1.2, COL.white), x, y0 + .3 + i * 1.2, 1.7));
    g.add(at(cyl(.75, .3, COL.white), x, y0 + 3.6, 1.7));
  }
  const y1 = y0 + 3.9;
  g.add(at(box(11, 6, .9, COL.white, { tile: true }), 0, y1, 0));
  const sign = printed(7.6, .84, (x, w, h) => { x.fillStyle = '#0b141c'; x.font = `${h * .96}px GothicBk`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('한국은행', w / 2, h * .54); }, 120);
  g.add(at(sign, 0, y1 + .45, 3.0));
  const lay = [[12, 8.4], [8.4, 4.8], [4.8, 1.4]]; lay.forEach(([a, b], i) => g.add(at(M(trapGeo(a, b, 1.02, 5.8), COL.cream), 0, y1 + .9 + i * 1.04, 0)));
  const ytop = y1 + .9 + 3 * 1.04; g.add(at(box(1, 4, PLATE, COL.white), 0, ytop, 0));
  g.add(at(face(1.12, .3, COL.gold), 0, y1 + 2.15, 2.85));
  const won = printed(1.6, 1.6, (x, w, h) => { x.fillStyle = '#7a4d06'; x.font = `${h * .92}px GothicBk`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('₩', w / 2, h * .54); }, 120); g.add(at(won, 0, y1 + 2.15, 3.17));
  // face: two round tiles, swap-in lids, swap-in mouths
  const eyes = [-1, 1].map(s => { const e = new THREE.Group(); e.position.set(s * 1.5, y0 + 2.72, 2.3); const w = face(1.22, .3, COL.white), p = face(.62, .16, '#101317', { matte: true }), h = face(.17, .08, COL.white); p.position.z = .3; h.position.set(.2, .22, .46); const pu = G(p, h); h.position.z = .46; e.add(w, pu); const lid = at(box(2.5, .4, 1.25, COL.cream, { tile: true }), 0, .1, .5); e.add(lid); e.userData = { pu, lid }; const d = doors[s < 0 ? 0 : 1]; e.position.x -= s * 5; e.position.y -= y0; e.position.z -= .15; d.add(e); return e; });
  const mouths = { shut: at(box(1.3, .3, .22, COL.black, { tile: true }), 0, y0 + .75, 2.35), open: at(face(.52, .3, '#7a1410'), 0, y0 + .82, 2.2), wide: at(face(.78, .3, '#7a1410'), 0, y0 + .8, 2.2) };
  for (const m of Object.values(mouths)) g.add(m);
  // arms: 1×1 round bricks that rotate at the shoulder
  const arms = [-1, 1].map(s => { const a = new THREE.Group(); a.position.set(s * 5.4, y0 + 2.6, 1.9); const u = cyl(.42, 2.1, COL.cream); u.position.y = -2.1; const hnd = cyl(.6, .8, COL.white); hnd.position.y = -2.7; a.add(u, hnd); g.add(a); return a; });
  g.userData = { eyes, mouths, arms, doors, sign, H: ytop + PLATE, y0 }; g.open = u => { doors[0].rotation.y = -1.95 * u; doors[1].rotation.y = 1.95 * u; };
  g.face = ({ look = [0, 0], lid = 0, mouth = 'shut', arm = [0, 0] } = {}) => {
    for (const e of eyes) { e.userData.pu.position.set(look[0] * .5, look[1] * .5, 0); e.userData.lid.visible = lid > 0; e.userData.lid.position.y = lid > .75 ? -.5 : .35; e.userData.lid.scale.y = lid > .75 ? 1.35 : 1; }
    for (const k in mouths) mouths[k].visible = k === mouth && Math.abs(doors[0].rotation.y) < .02;
    arms[0].rotation.z = -arm[0]; arms[1].rotation.z = arm[1];
  }; g.face(); return g;
}

export function makeTruck() {
  const g = new THREE.Group(), y = 1.9;
  g.add(at(box(23, 5, PLATE, COL.dgray, { tile: true }), 0, y - .4, 0));
  g.add(at(box(14, 8, PLATE, COL.blue), -4.4, y, 0));
  for (const s of [-1, 1]) g.add(at(box(14, 1, 1.5, COL.blue, { tile: true }), -4.4, y - .3, s * 4.0));
  const co = printed(4.6, 1.2, (x, w, h) => { x.fillStyle = '#fff'; x.font = `${h * .92}px GothicBk`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('강제이사', w / 2, h * .55); }, 120); g.add(at(co, -4.4, y + .45, 4.53));
  g.add(at(box(1, 8, 2.0, COL.blue, { tile: true }), 3.1, y + .4, 0));
  const cab = new THREE.Group(); cab.position.set(7, y, 0); g.add(cab);
  cab.add(at(box(6, 7, BRICK, COL.blue, { tile: true }), 0, 0, 0), at(box(6, 7, BRICK, COL.blue, { tile: true }), 0, BRICK, 0));
  const glass = new THREE.MeshPhysicalMaterial({ color: '#17324a', roughness: .05, clearcoat: 1, clearcoatRoughness: .02, envMapIntensity: 1.6 });
  cab.add(at(box(4.6, 6.4, 1.7, glass, { tile: true }), -.5, BRICK * 2, 0), at(box(5, 7, PLATE, COL.blue), -.5, BRICK * 2 + 1.7, 0));
  for (const s of [-1, 1]) { cab.add(at(box(.5, .3, 1.7, COL.blue, { tile: true }), -.7, BRICK * 2, s * 3.25)); }
  const top = BRICK * 2 + 2.1; cab.add(at(box(3.6, 1.2, 1.5, COL.white, { tile: true }), -.5, top + .18, 1.6)); const dr = printed(3.4, 1.34, (x, w, h) => { x.fillStyle = '#111'; x.font = `${h * .94}px GothicBk`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('정부', w / 2, h * .55); }, 120); cab.add(at(dr, -.5, top + .93, 2.21)); const roof = [cab.children.at(-2), dr];
  const lamp = face(.5, .3, '#fff1b8', { glow: .9 }); lamp.rotation.set(0, 0, -Math.PI / 2); lamp.position.set(2.95, .7, 2.3); const lamp2 = lamp.clone(); lamp2.position.z = -2.3; cab.add(lamp, lamp2);
  cab.add(at(box(.6, 7.4, .5, COL.gray, { tile: true }), 3.1, -.35, 0));
  const wheels = []; for (const [x, z] of [[7.2, 3.2], [-7.8, 3.2], [-1.0, 3.2], [7.2, -3.2], [-7.8, -3.2], [-1.0, -3.2]]) {
    const w = new THREE.Group(); w.add(face(1.65, 1.1, '#20262b', { matte: true })); const hub = face(.85, .25, COL.gray); hub.position.z = 1.05; w.add(hub); for (let k = 0; k < 4; k++) { const b = face(.15, .1, COL.dgray); b.position.set(Math.cos(k * 1.571) * .5, Math.sin(k * 1.571) * .5, 1.3); w.add(b); }
    w.position.set(x, 1.65, z - (z > 0 ? 0 : 1.1)); g.add(w); wheels.push(w); }
  for (const x of [-7.8, -1.0]) for (const s of [-1, 1]) g.add(at(box(4, 1.5, 1.15, COL.blue, { tile: true }), x, y + .4, s * 3.72));   // wheel wells: the tyres stand higher than the bed
  g.userData = { wheels, bed: y + .4, cab, roof, roofAt: [6.5, y + top + .18, 1.6] }; return g;
}

export function makeHand() {   // palm faces down; fingers in front (+z), thumb behind
  const g = new THREE.Group(), sk = COL.tan;
  g.add(at(box(7, 6, BRICK, sk, { tile: true }), 0, 0, 0));
  g.add(at(box(8, 7, PLATE, COL.white, { tile: true }), 0, BRICK, 0), at(box(8, 7, PLATE, COL.white, { tile: true }), 0, BRICK + PLATE, 0));
  for (let i = 0; i < 16; i++) g.add(at(box(i % 2 ? 8 : 4, 7, BRICK, COL.navy, { tile: true }), 0, BRICK + PLATE * 2 + i * BRICK, 0), ...(i % 2 ? [] : [at(box(2, 7, BRICK, COL.navy, { tile: true }), -3, BRICK + PLATE * 2 + i * BRICK, 0), at(box(2, 7, BRICK, COL.navy, { tile: true }), 3, BRICK + PLATE * 2 + i * BRICK, 0)]));
  const btn = face(.45, .25, COL.gold); btn.position.set(2.6, BRICK + 2.4, 3.55); g.add(btn); const btn2 = btn.clone(); btn2.position.y += 1.7; g.add(btn2);
  const digit = (x, z, a, b, w = 1.35) => { const j = new THREE.Group(); j.position.set(x, .35, z); const s1 = box(w, 1.3, a, sk, { tile: true }); s1.position.y = -a; const k = new THREE.Group(); k.position.y = -a + .1; const s2 = box(w - .1, 1.2, b, sk, { tile: true }); s2.position.y = -b; k.add(s2); j.add(s1, k); g.add(j); return { j, k }; };
  const f = [-2.6, -.9, .8, 2.5].map((x, i) => digit(x, 2.7, 2.5 - (i === 3 ? .4 : 0), 2.1 - (i === 3 ? .4 : 0))); const th = digit(-.6, -2.7, 2.4, 2, 1.7);
  g.count = n => { f.forEach((d, i) => { const up = i < n; d.j.rotation.x = up ? -2.75 : .5; d.k.rotation.x = up ? 0 : 1.8; }); th.j.rotation.x = -.35; th.k.rotation.x = -1.3; };
  g.pose = ({ grab = 0, point = 0 } = {}) => {
    f.forEach((d, i) => { const idx = i === 0; const open = -.95, close = .32; let a = open + (close - open) * grab, b = .2 + .75 * grab; if (point) { a = idx ? -1.35 : .5; b = idx ? 0 : 1.7; } d.j.rotation.x = a; d.k.rotation.x = b; });
    th.j.rotation.x = -(-.95 + 1.27 * grab); th.k.rotation.x = -(.2 + .75 * grab); if (point) { th.j.rotation.x = -.4; th.k.rotation.x = -1.2; }
  }; g.pose(); return g;
}
export function tree(h = 3) { const g = G(at(cyl(.4, 1.4, '#7a4a2a'), 0, 0, 0)); for (let i = 0; i < h; i++) g.add(at(cyl(1.5 - i * .32, .9, i % 2 ? COL.lime : COL.green, { stud: i === h - 1 }), 0, 1.4 + i * .92, 0)); return g; }
export function house(w, d, n, c, win = '#ffe9a8') { const g = new THREE.Group(); for (let i = 0; i < n; i++) { g.add(at(box(w, d, BRICK, c, i === n - 1 ? {} : { tile: true }), 0, i * BRICK, 0)); if (i > 0 || n < 3) for (let k = 0; k < w - 1; k++) if ((k + i) % 2 === 0) g.add(at(box(.7, .14, .62, i % 3 ? win : COL.sky, { tile: true }), k - w / 2 + 1, i * BRICK + .3, d / 2)); } return g; }
