// Brick parts. 1 unit = one stud pitch; brick 1.2 high, plate 0.4 high.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const BRICK = 1.2, PLATE = .4, SR = .24, SH = .18;
export const COL = { cream: '#f1e6c8', white: '#f4f4f1', gray: '#a3a8ad', dgray: '#5d6166', black: '#1b2730', blue: '#0a63c9', navy: '#1d3170', red: '#cf0410', yellow: '#f5cb2e', gold: '#e2a71f', tan: '#f0bd8a', green: '#2f8a45', lime: '#7dbb3a', sky: '#7fc4e8', orange: '#f28a1e', brick: '#b5512f' };

function wear(seed) {   // roughness map: fingerprints and hairline scratches in the green channel
  const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d');
  let s = seed * 7919; const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
  x.fillStyle = 'rgb(0,46,0)'; x.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 14; i++) { const cx = R() * 512, cy = R() * 512, m = 18 + R() * 36, a = R() * 3; x.strokeStyle = 'rgba(0,125,0,.08)'; x.lineWidth = 1.2; for (let r = 4; r < m; r += 3) { x.beginPath(); x.ellipse(cx, cy, r, r * .72, a, 0, 7); x.stroke(); } }
  for (let i = 0; i < 60; i++) { x.strokeStyle = `rgba(0,${90 + R() * 80 | 0},0,${.1 + R() * .2})`; x.lineWidth = .5 + R() * .8; const a = R() * 3.1, l = 10 + R() * 60, px = R() * 512, py = R() * 512; x.beginPath(); x.moveTo(px, py); x.lineTo(px + Math.cos(a) * l, py + Math.sin(a) * l); x.stroke(); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
const WEAR = [1, 2, 3].map(wear), mats = new Map();
export function abs(color, o = {}) {
  const k = color + JSON.stringify(o); if (mats.has(k)) return mats.get(k);
  const m = new THREE.MeshPhysicalMaterial(o.matte ? { color, roughness: .58, clearcoat: .1, clearcoatRoughness: .5 }
    : { color, roughness: 1, roughnessMap: WEAR[mats.size % 3], clearcoat: .85, clearcoatRoughness: .08, specularIntensity: .9, envMapIntensity: 1.1 });
  if (o.glow) { m.emissive = new THREE.Color(color); m.emissiveIntensity = o.glow; }
  mats.set(k, m); return m;
}
const clean = g => { const n = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(n.attributes)) if (!['position', 'normal', 'uv'].includes(k)) n.deleteAttribute(k); return n; };
function studs(w, d, y, seg, lip) {
  const a = [];
  for (let i = 0; i < w; i++) for (let j = 0; j < d; j++) {
    const X = i - w / 2 + .5, Z = j - d / 2 + .5, g = new THREE.CylinderGeometry(SR, SR, SH, seg); g.translate(X, y + SH / 2, Z); a.push(g);
    if (lip) { const l = new THREE.TorusGeometry(SR - .02, .02, 5, seg); l.rotateX(Math.PI / 2); l.translate(X, y + SH - .01, Z); a.push(l); }
  } return a;
}
const geos = new Map(), memo = (k, f) => { if (!geos.has(k)) geos.set(k, f()); return geos.get(k); };
export const boxGeo = (w, d, h, o = {}) => memo(`b${w},${d},${h},${o.tile ? 1 : 0}${o.big ? 1 : 0}`, () => {
  const b = new RoundedBoxGeometry(w - .03, h - .015, d - .03, 3, Math.min(.06, h / 4)); b.translate(0, h / 2, 0);
  return mergeGeometries([b, ...(o.tile ? [] : studs(w, d, h, o.big ? 14 : 24, !o.big))].map(clean)); });
export const cylGeo = (r, h, o = {}) => memo(`c${r},${h},${o.stud ? 1 : 0}`, () => {
  const pts = [[0, 0], [r - .06, 0], [r - .01, .05], [r - .01, h - .05], [r - .06, h], [0, h]].map(p => new THREE.Vector2(...p));
  const b = new THREE.LatheGeometry(pts, 44); return mergeGeometries([b, ...(o.stud ? studs(1, 1, h, 24, true) : [])].map(clean)); });
export const trapGeo = (w0, w1, h, d) => memo(`t${w0},${w1},${h},${d}`, () => {
  const s = new THREE.Shape(); s.moveTo(-w0 / 2, 0); s.lineTo(w0 / 2, 0); s.lineTo(w1 / 2, h); s.lineTo(-w1 / 2, h); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: d - .1, bevelEnabled: true, bevelThickness: .05, bevelSize: .04, bevelSegments: 3 }); g.translate(0, 0, -(d - .1) / 2); return clean(g); });
export function M(geo, color, o = {}) { const m = new THREE.Mesh(geo, color.isMaterial ? color : abs(color, o)); m.castShadow = m.receiveShadow = true; return m; }
export const at = (m, x, y, z) => { m.position.set(x, y, z); return m; };
export const box = (w, d, h, c, o = {}) => M(boxGeo(w, d, h, o), c, o);
export const cyl = (r, h, c, o = {}) => M(cylGeo(r, h, o), c, o);
// a printed tile: canvas art on the front face, in matte ink so the soft boxes never wash the lettering out
export function printed(w, h, draw, px = 80) {
  const c = document.createElement('canvas'); c.width = Math.round(w * px); c.height = Math.round(h * px); const x = c.getContext('2d'); draw(x, c.width, c.height);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: 1, envMapIntensity: .3, polygonOffset: true, polygonOffsetFactor: -2 }));
  m.receiveShadow = true; m.userData = { c, x, t }; return m;
}
