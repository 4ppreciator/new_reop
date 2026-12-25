// Props of the paper stage. Everything is a toy part: printed bricks, thick plastic numerals, block people, a cut-away car.
import * as THREE from 'three';
import { FontLoader } from 'three/addons/loaders/FontLoader.js';
import { COL, BRICK, PLATE, box, cyl, M, at, trapGeo, printed, abs, boxGeo } from './bricks.js';
export { COL, BRICK, PLATE, box, cyl, M, at, trapGeo, printed, abs, boxGeo };
export const INK = '#17191d', RED = COL.red, G = (...c) => { const g = new THREE.Group(); if (c.length) g.add(...c.flat()); return g; };
await Promise.all(['GothicBk', 'GothicS'].map(f => document.fonts.load(`40px ${f}`, '한국은행₩0A')));
const FONT = new FontLoader().parse(await (await fetch('brick/letters.json')).json()), geos = new Map();
export const disc = (r, h, c, o) => { const m = cyl(r, h, c, o); m.rotation.x = Math.PI / 2; return G(m); };   // a round tile that faces the camera

// a glyph as a thick moulded piece: origin at the bottom centre, h = height of a digit
export function piece(ch, h, d, color, o = {}) {
  const k = [ch, h, d].join(); if (!geos.has(k)) { const b = Math.min(.16, h * .014), g = new THREE.ExtrudeGeometry(FONT.generateShapes(ch, h / .817), { depth: d - b * 2, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: 2, curveSegments: h > 12 ? 20 : 10 }); g.computeBoundingBox(); const q = g.boundingBox; g.translate(-(q.min.x + q.max.x) / 2, -q.min.y, -(d - b * 2) / 2); geos.set(k, [g, q.max.x - q.min.x, q.max.y - q.min.y]); }
  const [g, w, H] = geos.get(k), m = M(g, color, o); m.userData = { w, h: H }; return m;
}
export function pieces(s, h, d, color, gap = .06) { const g = new THREE.Group(), a = [...s].map(c => piece(c, h, d, color)); let x = 0; for (const m of a) { m.position.x = x + m.userData.w / 2; x += m.userData.w + h * gap; g.add(m); } x -= h * gap; for (const m of a) { m.position.x -= x / 2; m.userData.x = m.position.x; } g.userData.w = x; return g; }

// lettering printed on a face: lines of [text, size as a share of the height, colour, font, x (0…1), align]
export const print = (w, h, rows, { bg = null, px = 64 } = {}) => printed(w, h, (x, W, H) => { if (bg) { x.fillStyle = bg; x.fillRect(0, 0, W, H); } x.textBaseline = 'middle'; rows.forEach(([s, k, c = '#111', f = 'GothicBk', X = .5, y = .54, al = 'center'], i) => { x.font = `${H * k}px ${f}`; x.textAlign = al; x.fillStyle = c; const m = x.measureText(s).width, mx = W * .94; if (m > mx) x.font = `${H * k * mx / m}px ${f}`; x.fillText(s, X * W, y * H); }); }, px);
export function tag(w, d, h, bg, rows, o = {}) { const g = G(box(w, d, h, bg, o)); if (rows) g.add(at(print(w - .3, h - .16, rows, { px: o.px || 64 }), 0, h / 2, d / 2)); g.userData = { w, h, d }; return g; }
export const letter = (ch, w = 6, h = 7.4, d = 3, bg = COL.white, fg = '#111') => tag(w, d, h, bg, [[ch, .82, fg, 'GothicBk', .5, .55]], { px: 48 });

// block people: cube head, plain box body. moods are printed faces, swapped whole
const MOOD = {}; function mood(k) {
  if (MOOD[k]) return MOOD[k]; const c = document.createElement('canvas'); c.width = 230; c.height = 200; const x = c.getContext('2d'); x.strokeStyle = x.fillStyle = '#1a1512'; x.lineCap = 'round'; x.lineWidth = 11;
  const l = (...p) => { x.beginPath(); x.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) x.lineTo(p[i], p[i + 1]); x.stroke(); }, e = (r = 14) => { for (const X of [72, 158]) { x.beginPath(); x.arc(X, 88, r, 0, 7); x.fill(); } };
  if (k === 'flat') { l(54, 88, 90, 88); l(140, 88, 176, 88); l(82, 146, 148, 146); } else if (k === 'side') { l(52, 62, 92, 70); l(140, 66, 180, 56); e(12); l(92, 148, 150, 138); }
  else if (k === 'shout') { l(46, 44, 92, 58); l(138, 58, 184, 44); e(); x.fillStyle = '#7a1410'; x.beginPath(); x.ellipse(115, 146, 40, 34, 0, 0, 7); x.fill(); x.fillStyle = '#fff'; x.fillRect(84, 118, 62, 13); } else if (k === 'grin') { l(48, 52, 92, 46); l(138, 46, 182, 52); e(); x.fillStyle = '#fff'; x.beginPath(); x.moveTo(62, 124); x.lineTo(168, 124); x.quadraticCurveTo(156, 172, 115, 172); x.quadraticCurveTo(74, 172, 62, 124); x.fill(); x.lineWidth = 7; x.stroke(); }
  else if (k === 'ooh') { l(50, 40, 88, 34); l(142, 34, 180, 40); e(16); x.beginPath(); x.ellipse(115, 150, 17, 22, 0, 0, 7); x.fill(); } else if (k === 'stern') { l(44, 58, 94, 74); l(136, 74, 186, 58); e(12); l(78, 152, 115, 140, 152, 152); } else { e(); l(80, 142, 115, 152, 150, 142); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return MOOD[k] = new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: 1, envMapIntensity: .3, polygonOffset: true, polygonOffsetFactor: -2 });
}
export function person({ body = '#4a4f57', skin = COL.tan, hair = '#2b2320', leg = INK, hat = false, sash = '', tie = '', sit = false } = {}) {
  const g = new THREE.Group(), up = new THREE.Group(), y = sit ? .9 : 1.6; if (sit) g.add(...[-.62, .62].map(s => at(box(1.1, 2.6, .9, leg, { tile: true }), s, 0, .9))); else g.add(...[-.62, .62].map(s => at(box(1.1, 1.4, 1.6, leg, { tile: true }), s, 0, 0)));
  up.position.y = y; g.add(up); up.add(box(2.7, 1.7, 2.5, body, { tile: true })); if (tie) up.add(at(box(.5, .1, 1.7, tie, { tile: true }), 0, .7, .9)); if (sash) { const p = print(2.6, 1.0, [[sash, .8, '#111']], { bg: '#ffffff' }); p.rotation.z = -.0; up.add(at(p, 0, 1.5, .88)); }
  const head = new THREE.Group(); head.position.y = 2.52; up.add(head); head.add(box(2.4, 2.2, 2.05, skin, { tile: true })); const f = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 1.9), mood('ok')); f.position.set(0, 1.0, 1.1); head.add(f);
  if (hat) head.add(at(box(3.4, 3.2, .3, INK, { tile: true }), 0, 2.0, 0), at(box(2.4, 2.2, 2.3, INK, { tile: true }), 0, 2.3, 0), at(box(2.46, 2.26, .45, '#6b7078', { tile: true }), 0, 2.35, 0)); else head.add(at(box(2.56, 2.36, .5, hair, { tile: true }), 0, 1.75, 0), at(box(2.56, .5, 1.7, hair, { tile: true }), 0, .55, -.95));
  const arms = [-1, 1].map(s => { const a = new THREE.Group(); a.position.set(s * 1.7, 2.15, 0); a.add(at(box(.75, .95, 1.9, body, { tile: true }), 0, -1.8, 0), at(box(.7, .8, .6, skin, { tile: true }), 0, -2.4, 0)); up.add(a); return a; });
  g.userData = { up, head, arms, H: y + 2.52 + 2.05 }; g.mood = k => { f.material = mood(k); }; return g;
}

// the economy: a yellow open car, near side cut away so the pedals can be seen. It drives towards +x; the passenger seat is the near one.
export function makeCar() {
  const g = new THREE.Group(), Y = '#f3c321', b = new THREE.Group(), y = 1.5; g.add(b); const add = (o, x, yy, z) => { b.add(at(o, x, yy, z)); return o; };
  add(box(23, 9, PLATE, INK, { tile: true }), 0, y, 0); add(box(6, 10, 2.6, Y, { tile: true }), 7.6, y + .4, 0); add(box(5, 10, 2.9, Y, { tile: true }), -8.8, y + .4, 0); add(box(11.2, .8, 2.6, Y, { tile: true }), -1, y + .4, -4.5); add(box(11.2, .8, .7, Y, { tile: true }), -1, y + .4, 4.5);
  for (const s of [-1, 1]) { add(box(.6, .5, .9, '#fff1b8', { tile: true, glow: .7 }), 10.5, y + 1.5, s * 3.6); add(box(.4, .4, .7, '#a30d10', { tile: true }), -11.3, y + 1.6, s * 3.6); } add(box(.8, 10.4, .7, COL.gray, { tile: true }), 11, y + .1, 0); add(box(.8, 10.4, .7, COL.gray, { tile: true }), -11.6, y + .1, 0);
  const gl = new THREE.MeshPhysicalMaterial({ color: '#cfe6ee', transparent: true, opacity: .32, roughness: .05, clearcoat: 1 }), ws = M(boxGeo(.3, 9, 3.1, { tile: true }), gl); ws.castShadow = false; const wsg = G(ws, at(box(.45, 9.4, .35, INK, { tile: true }), 0, 3.0, 0), ...[-1, 1].map(s => at(box(.45, .35, 3.2, INK, { tile: true }), 0, 0, s * 4.6))); wsg.position.set(4.7, y + 3, 0); wsg.rotation.z = .3; b.add(wsg);
  for (const s of [-1, 1]) { add(box(3, 3.4, .8, '#3a3f47', { tile: true }), -3.9, y + .4, s * 2.2); const bk = box(.8, 3.4, 3.4, '#3a3f47', { tile: true }); bk.rotation.z = .14; add(bk, -5.4, y + .6, s * 2.2); }
  const sw = new THREE.Mesh(new THREE.TorusGeometry(1.05, .16, 10, 28), abs(INK)); sw.castShadow = true; sw.rotation.set(0, Math.PI / 2, 0); const swg = G(sw); swg.rotation.z = -.45; add(swg, 2.2, y + 3.6, -2.2); add(at(box(.3, .3, 1.9, INK, { tile: true }), 0, 0, 0), 2.9, y + 1.9, -2.2);
  const wheels = []; for (const x of [7.4, -7.6]) for (const s of [1, -1]) { const w = new THREE.Group(); w.add(disc(1.75, 1.2, '#20262b', { matte: true }), at(disc(.95, .25, COL.gray), 0, 0, 1.15)); for (let k = 0; k < 5; k++) w.add(at(disc(.17, .1, '#5d6166'), Math.cos(k * 1.2566) * .58, Math.sin(k * 1.2566) * .58, 1.38)); w.position.set(x, 1.75, s > 0 ? 4.0 : -5.2); g.add(w); wheels.push(w); }
  const nm = tag(5.2, 1.2, 2.3, COL.white, [['경제', .84]], { tile: true, px: 100 }); add(nm, -9.0, y + 3.32, 1.5);
  const ped = (c, w = 1.5) => { const p = G(box(w, .35, 2.1, c, { tile: true })); p.rotation.z = 0; const q = G(p); return q; };
  const gas = pedal(INK, '액셀', '#fff'); gas.rotation.y = -Math.PI / 2; b.add(at(gas, 3.0, y + .5, -2.2)); const brake = pedal(RED, '브레이크', '#fff'); brake.rotation.y = -Math.PI / 2; b.add(at(brake, 3.0, y + .5, 2.2));
  g.userData = { wheels, body: b, gas, brake, nm, seat: { x: -3.6, y: y + 1.2 }, sw: swg }; return g;
}
export function pedal(c, s, fg = '#fff', w = 2.4, h = 3.2) { const g = new THREE.Group(), p = G(box(w, .5, h, c, { tile: true }), at(print(w - .15, h - .2, [[s, s.length > 2 ? .22 : .36, fg, 'GothicBk', .5, .27]], { px: 110 }), 0, h / 2, .26), at(box(.5, .5, 1.6, COL.gray, { tile: true }), 0, -.2, -.5)); p.rotation.x = -.55; g.add(p); g.userData = { p, press: u => { p.rotation.x = -.55 - .6 * u; } }; return g; }
export const coin = (r = .85, h = .42) => { const g = G(disc(r, h, COL.gold)); g.add(at(print(r * 1.4, r * 1.4, [['₩', .95, '#7a4d06']], { px: 60 }), 0, 0, h + .01)); return g; };
export const post = (h, c = '#8d9298') => box(.6, .6, h, c, { tile: true });
export function sign(w, h, rows, { y = 6, bg = INK, legs = 2, d = .6 } = {}) { const g = G(at(tag(w, d, h, bg, rows, { tile: true }), 0, y, 0)); for (const s of legs === 2 ? [-1, 1] : [0]) g.add(at(post(y + h * .5), s * w * .34, 0, -.6)); return g; }
export const road = (() => { const g = new THREE.Group(), n = 11; for (let i = 0; i < n; i++) { g.add(at(box(16, 9, PLATE, '#1d1f24', { tile: true, matte: true }), (i - (n - 1) / 2) * 16, 0, 5.5)); for (const k of [-4, 4]) g.add(at(box(4, .5, .1, COL.white, { tile: true, matte: true }), (i - (n - 1) / 2) * 16 + k, PLATE - .02, 9.0)); } g.at = (camx, scroll = 0) => { const s = ((scroll % 16) + 16) % 16; g.position.x = Math.round(camx / 16) * 16 - s + 0; }; return g; })();
// deterministic toy physics: a part thrown from p with speed v at time 0, one small bounce, then rest on the floor
export function toss(m, u, p, v, { g = 42, y0 = 0, spin = [6, 5, 7], rest = [0, 0, 0], h = .4, slide = .25 } = {}) {
  if (u < 0) { m.visible = false; return; } m.visible = true; const tf = (v[1] + Math.sqrt(v[1] * v[1] + 2 * g * Math.max(0, p[1] - y0 - h * 0))) / g, w = Math.min(u, tf), b = Math.max(0, u - tf), v2 = Math.min(5, g * tf * .16), tb = 2 * v2 / g, d = w + slide * Math.min(b, tb * 1.3);
  m.position.set(p[0] + v[0] * d, b > 0 ? y0 + Math.max(0, v2 * b - g * b * b / 2) : p[1] + v[1] * w - g * w * w / 2, p[2] + v[2] * d); const k = b > tb ? 1 : 0; m.rotation.set(...[0, 1, 2].map(i => k ? rest[i] : spin[i] * (w + b * .4)));
}
export function ringO(r = 5, w = 1.5, d = 2.2, c = COL.green) { const s = new THREE.Shape(); s.absarc(0, 0, r - .14, 0, Math.PI * 2, false); const h = new THREE.Path(); h.absarc(0, 0, r - w + .14, 0, Math.PI * 2, true); s.holes.push(h); const g = new THREE.ExtrudeGeometry(s, { depth: d - .28, bevelEnabled: true, bevelThickness: .14, bevelSize: .14, bevelSegments: 3, curveSegments: 40 }); g.translate(0, r, -(d - .28) / 2); return M(g, c); }
export function crossX(r = 5, w = 1.7, d = 2.2, c = RED) { const g = G(), a = r * 2.5, k = [1, -1].map(s => { const b = box(w + .03, d, a, c, { tile: true }), q = G(b); b.position.y = -a / 2; q.rotation.z = s * Math.PI / 4; q.position.set(0, r * .92, s * .03); return q; }); g.add(...k); return g; }
// a pie slice of floor, opening towards +z
export const slice = (r, a, h, c) => { const s = new THREE.Shape(); s.moveTo(0, 0); s.absarc(0, 0, r, Math.PI * 1.5 - a / 2, Math.PI * 1.5 + a / 2, false); s.closePath(); const g = new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false, curveSegments: 40 }); g.rotateX(-Math.PI / 2); return M(g, c, { matte: true }); };
