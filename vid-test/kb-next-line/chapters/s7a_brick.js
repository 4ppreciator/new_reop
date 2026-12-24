// S7a · 2008. Four pixel blocks turn out to be toy bricks; six little houses and one roof over all of them.
import * as THREE from 'three';
import { mulberry, clamp, seg, ss, eio, eo, lerp } from '/core/lib.js';
import { COL, BRICK, PLATE, brick, plate, mesh, brickGeo, roundGeo, plastic } from '../engines/brick/bricks.js';
import { makePost } from '../engines/brick/post.js';
import { loadFonts } from '../dot.js';
import { K, at } from '../timeline.js';
const W = 1920, H = 930, SS = 1.5, B = n => at('S7', n), T0 = K.brick;
let R, scene, cam, post, key, items = [], hero, roof, V = (x, y, z) => new THREE.Vector3(x, y, z);
const YEL = '#f6b81a';
// the desk is the page: cream paper, guilloche, printed rows
function pageTex() {
  const c = document.createElement('canvas'); c.width = 2048; c.height = 2048; const g = c.getContext('2d'); g.fillStyle = '#e9dfc9'; g.fillRect(0, 0, 2048, 2048); g.strokeStyle = 'rgba(96,150,136,.30)'; g.lineWidth = 2; for (let i = 0; i < 90; i++) { g.beginPath(); for (let x = 0; x <= 2048; x += 16) { const y = i * 24 + 26 * Math.sin(x * .006 + i * .22) + 9 * Math.sin(x * .019 - i * .1); x ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); }
  g.fillStyle = 'rgba(96,150,136,.75)'; for (const x of [560, 1480]) g.fillRect(x, 0, 5, 2048); g.fillStyle = '#34335a'; g.font = '92px NeoDGM'; g.textBaseline = 'middle'; [['2007.12.31', '', ''], ['2008.03.14', '', ''], ['2008.06.30', '', ''], ['2008.09.29', '', '']].forEach(([a], i) => { for (let k = 0; k < 4; k++) g.fillText(a, 40, 128 + (k * 4 + i) * 128); });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
function labelTex(s) { const c = document.createElement('canvas'); c.width = 2400; c.height = 300; const g = c.getContext('2d'); g.fillStyle = '#f4f4f1'; g.fillRect(0, 0, 2400, 300); g.fillStyle = '#25252b'; g.font = '272px DoHyeon'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.letterSpacing = '10px'; g.fillText(s, 1200, 162); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 16; return t; }
function studio(renderer) {   // softboxes, no photograph needed
  const s = new THREE.Scene(); s.background = new THREE.Color('#5d6468'); const q = (w, h, p, col, I) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(I), side: 2 })); m.position.set(...p); m.lookAt(0, 0, 0); s.add(m); };
  q(7, 4, [-6, 6, 5], '#fff6ea', 13); q(5, 5, [7, 5, 2], '#e8f0ff', 5); q(10, 2.4, [0, 4, -8], '#eaf2ff', 7); q(24, 24, [0, -5, 0], '#d8cdb6', .8); q(4, 8, [-9, 1, -4], '#ffe9cc', 2.4);
  const p = new THREE.PMREMGenerator(renderer), e = p.fromScene(s, .02).texture; p.dispose(); return e;
}
export async function init() {
  await loadFonts(['DoHyeon', 'NeoDGM']);
  R = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true }); R.setPixelRatio(SS); R.setSize(W, H); R.toneMapping = THREE.NeutralToneMapping; R.toneMappingExposure = 1.12; R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap;
  scene = new THREE.Scene(); scene.environment = studio(R); scene.environmentIntensity = .98; cam = new THREE.PerspectiveCamera(20, W / H, .5, 900);
  { const c = document.createElement('canvas'); c.width = 64; c.height = 512; const g = c.getContext('2d'), q = g.createLinearGradient(0, 0, 0, 512); q.addColorStop(0, '#3f6f86'); q.addColorStop(.46, '#86aeb6'); q.addColorStop(.56, '#d5d3c4'); q.addColorStop(1, '#d9cfb8'); g.fillStyle = q; g.fillRect(0, 0, 64, 512); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; scene.background = t; }
  const desk = new THREE.Mesh(new THREE.PlaneGeometry(150, 150), new THREE.MeshStandardMaterial({ map: pageTex(), roughness: .92 })); desk.rotation.x = -Math.PI / 2; desk.position.set(4, 0, -28); desk.receiveShadow = true; scene.add(desk);
  key = new THREE.DirectionalLight('#fff2e2', 3.1); key.position.set(-26, 38, 26); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -.0005; key.shadow.normalBias = .03; key.shadow.radius = 4; Object.assign(key.shadow.camera, { left: -26, right: 26, top: 26, bottom: -26, near: 5, far: 120 }); scene.add(key, key.target);
  const rim = new THREE.DirectionalLight('#dbe8ff', .9); rim.position.set(20, 18, -24); scene.add(rim);
  post = makePost(R, scene, cam, W, H, { ssaa: SS, ao: true, aoRadius: 2.2, aoThickness: 2, aoAmt: .85 }); post.bloom.strength = .1; post.bloom.threshold = 1.3; post.vig.uniforms.amt.value = .26; post.vig.uniforms.warm.value = -.42; post.vig.uniforms.contrast.value = .26; post.vig.uniforms.sat.value = 1.12;
  // the plinth carries the name from the first frame on
  const add = (m, p, t, from, ry = 0) => { m.position.set(...p); m.rotation.y = ry; scene.add(m); items.push({ m, p, t, from, ry }); return m; };
  for (const x of [-6, 0, 6]) { const b = brick(6, 6, COL.white); b.position.set(x, 0, 0); scene.add(b); }
  { const l = new THREE.Mesh(new THREE.PlaneGeometry(9.6, 1.2), new THREE.MeshPhysicalMaterial({ map: labelTex('KB금융지주'), roughness: .3, clearcoat: .7, clearcoatRoughness: .1 })); l.position.set(0, .6, 3.006); l.scale.set(.97, .93, 1); l.receiveShadow = true; scene.add(l); }
  const Y0 = BRICK, stack = (x, z, w, d, cols, t0, dt = 0) => cols.forEach((c, i) => add(brick(w, d, c), [x, Y0 + i * BRICK, z], t0 + i * dt, [x + (x || .5) * .4, 13 + i * 2, z + 5]));
  // the four from the last frame of the pixel world
  [YEL, COL.red, COL.blue, COL.white].forEach((c, i) => { const m = brick(4, 2, c); m.position.set(0, Y0 + i * BRICK, 2); scene.add(m); items.push({ m, p: [0, Y0 + i * BRICK, 2], t: -9 }); });
  const E = 1 / 6; stack(-6, 1, 4, 4, [COL.green, COL.green, COL.white, COL.green], B(1), E / 2); stack(6, 1, 4, 4, [COL.red, COL.white, COL.red, COL.red], B(2), E / 2); stack(-3, -1.5, 2, 2, [COL.azure, COL.azure, COL.white, COL.azure], B(3), E / 3); stack(3, -1.5, 2, 2, [COL.orange, COL.orange, COL.white, COL.orange], B(3.5), E / 3); stack(0, -1.5, 4, 2, [COL.lgray, COL.white, COL.lgray, COL.white], B(4), E / 3);
  roof = new THREE.Group(); for (const [x, w] of [[-6, 6], [0, 6], [6, 6]]) for (const z of [-1, 2]) { const p = plate(w, z > 0 ? 2 : 4, YEL); p.position.set(x, 0, z > 0 ? 2 : -1); roof.add(p); } scene.add(roof); items.push({ m: roof, p: [0, Y0 + 4 * BRICK, 0], t: B(5), from: [0, 17, 3] });
  // the passbook in this world
  hero = new THREE.Group(); { const b = brick(2, 1, YEL, { h: 2.4 }); b.position.y = .8; const lab = plate(1, 1, COL.white, { tile: 1 }); lab.rotation.x = Math.PI / 2; lab.scale.set(1.35, .3, .55); lab.position.set(-.08, 2.62, .52); const br = plate(1, 1, '#7a3b26', { tile: 1 }); br.rotation.x = Math.PI / 2; br.scale.set(1.9, .3, .13); br.position.set(0, 1.12, .5); hero.add(b, lab, br); for (const x of [-.42, .42]) { const l = mesh(roundGeo(.27, .8), COL.black); l.position.set(x, 0, 0); hero.add(l); const e = new THREE.Mesh(new THREE.SphereGeometry(.1, 20, 14), plastic(COL.black)); e.position.set(x * .8, 1.92, .53); hero.add(e); } } hero.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = true; }); scene.add(hero);
}
const q12 = t => Math.floor(t * 12 + 1e-6) / 12;
export function draw(g, t) {
  const tq = q12(t);
  for (const it of items) { const { m, p, t: tl, from } = it; if (!from) continue; const d = .30, u = clamp((tq - (tl - d)) / d, 0, 1); m.visible = u > 0; if (u >= 1) { const k = tq - tl; m.position.set(p[0], p[1] + (k < .05 ? .16 : k < .13 ? -.02 : 0), p[2]); m.rotation.set(0, 0, 0); } else { const e = u * u * (3 - 2 * u); m.position.set(lerp(from[0], p[0], e), lerp(from[1], p[1] + .2, e * e), lerp(from[2], p[2], e)); m.rotation.set(.5 * (1 - e), 0, .35 * (1 - e) * Math.sign(p[0] || 1)); } }
  const hT = B(6), j = clamp((tq - hT + .34) / .34, 0, 1), top = BRICK * 5 + PLATE, bounce = tq > hT ? Math.abs(Math.sin((tq - hT) / (B(1) - B(0)) * Math.PI)) * .5 : 0; hero.visible = j > 0; hero.position.set(lerp(9, 0, j), j < 1 ? lerp(4, top, j) + 9 * j * (1 - j) : top + bounce, 1); hero.rotation.set(0, lerp(2.2, .52, j), 0);
  // frontal and flat like the pixels, then round and up
  const u = eio(seg(t, T0 + .10, B(7.6))), hit = [0, 1, 2, 3, 4, 5, 6].reduce((a, n) => { const d = t - B(n); return a + (d >= 0 && d < .2 ? Math.exp(-d * 22) * (n === 5 ? 1.7 : 1) : 0); }, 0);
  const az = lerp(0, .56, u), el = lerp(0, .30, u), D = lerp(29.35 + 3, 44, u), aim = V(lerp(0, .5, u), lerp(BRICK + 3.9, 4.9, u), lerp(0, 0, u)); cam.fov = 20; cam.updateProjectionMatrix();
  cam.position.set(aim.x + D * Math.sin(az) * Math.cos(el), aim.y + D * Math.sin(el) + hit * .05, aim.z + D * Math.cos(az) * Math.cos(el)); cam.lookAt(aim.x, aim.y - hit * .07, aim.z);
  post.dof.focus = D - 3; post.dof.aper = lerp(260, 420, u); post.dof.maxCoc = 11; post.composer.render();
  g.imageSmoothingQuality = 'high'; g.drawImage(R.domElement, 0, 0, W, H);
}
