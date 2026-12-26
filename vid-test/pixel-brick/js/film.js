// 도트가 블록이 되는 순간: every dot on the graph paper rises as a brick and clicks into place. Times in seconds, 120 BPM.
import * as THREE from 'three';
import { makePost } from '/core/three/post.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { FXAAShader } from 'three/addons/shaders/FXAAShader.js';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clamp, lerp, eio, eo, ss, mulberry, hash } from '/core/lib.js';
import { box, M, at, boxGeo, abs } from './bricks.js';
import { cells, PAL, ARM, COLS, ROWS } from './sprite.js';

const Q = new URLSearchParams(location.search), SS = +(Q.get('ss') || 1), W = 1920, H = 1080, BH = 1.2;
export const T = { rise: .2, first: 2.0, full: 5.75, eye: [6.5, 6.75, 7.0, 7.5], cut2: 2.0, cut3: 6.0, joy: 8.0, leap: 9.33, land: 10.0, cut5: 10.5, spin: 10.75, spinEnd: 12.75, pill: 12.0, hop: 14.0, last: 14.5 };
window.DUR = 16;

// —— when each brick lands
const V = (x, y, z) => new THREE.Vector3(x, y, z), seg = (t, a, b, e = x => x) => e(clamp((t - a) / (b - a))), st = t => Math.floor(t * 12 + 1e-6) / 12;
const FLY = .84, order = cells.filter(q => q.last < 0).sort((a, b) => (a.part === 'arm') - (b.part === 'arm') || b.r - a.r || (a.r % 2 ? a.c - b.c : b.c - a.c));
order.forEach((q, i) => { q.i = i; q.land = T.first + (T.full - T.first) * (i / (order.length - 1)) ** .6; q.go = i ? q.land - FLY : T.rise; });
cells.filter(q => q.last >= 0).forEach(q => { q.i = 200 + q.last; q.land = T.eye[q.last]; q.go = q.land - FLY; });

// —— sound cues for audio/mix.py
const EV = window.EV = []; const ev = (t, type, o = {}) => EV.push({ t: +t.toFixed(4), type, ...o });
cells.forEach(q => { ev(q.go + (q.i ? .08 : .42), 'pop', { r: q.r, x: q.c / COLS * 2 - 1, i: q.i }); ev(q.land, q.last >= 0 ? 'eye' : 'click', { r: q.r, x: q.c / COLS * 2 - 1, i: q.i, k: q.last }); });
{ let r = -1; for (const q of order) if (q.part === 'body' && q.r !== r) { r = q.r; ev(q.land, 'row', { n: ROWS - 1 - r }); } }
for (const t of [T.joy + .5, T.joy + 1]) ev(t, 'hop'); ev(T.leap, 'whoosh'); ev(T.land, 'land'); for (let t = T.spin; t < T.spinEnd - .01; t += .25) ev(t + .25, 'step'); ev(T.pill, 'pill'); ev(T.hop, 'up'); ev(T.last, 'final');
if (Q.get('dry')) { window.render = () => {}; window.READY = true; } else await build();

async function build() {
await document.fonts.load('40px Jua', '도트칸블록개');
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(SS); renderer.setSize(W, H); renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = +(Q.get('expo') || .9);
renderer.domElement.style.cssText = `width:${W}px;height:${H}px`; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; document.getElementById('stage').appendChild(renderer.domElement);
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(30, W / H, 1, 900);
const post = makePost(renderer, scene, camera, W, H, { ssaa: SS, ao: Q.get('ao') !== '0', aoRadius: 2.4, aoThickness: 2.4, aoAmt: .85 });
{ const fx = new ShaderPass(FXAAShader); fx.uniforms.resolution.value.set(1 / (W * SS), 1 / (H * SS)); post.composer.addPass(fx); }
post.bloom.strength = .1; post.bloom.threshold = 1.35; { const u = post.vig.uniforms; u.amt.value = .3; u.warm.value = -.38; u.contrast.value = .3; u.sat.value = 1.14; }

// —— the room: a daylight studio, a walnut desk, soft boxes
const PH = '/core/assets/polyhaven/', hdr = await new RGBELoader().loadAsync(PH + 'photo_studio_loft_hall_2k.hdr'); hdr.mapping = THREE.EquirectangularReflectionMapping;
const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromEquirectangular(hdr).texture; scene.environmentIntensity = +(Q.get('env') || .55);
scene.background = hdr; scene.backgroundBlurriness = .12; scene.backgroundIntensity = .9; scene.backgroundRotation.y = +(Q.get('bg') || 0);
const tl = new THREE.TextureLoader(), tex = async (f, s) => { const t = await tl.loadAsync(PH + f); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1.7, 1.2); t.anisotropy = 8; if (s) t.colorSpace = THREE.SRGBColorSpace; return t; };
{ const [m, n, r] = await Promise.all([tex('walnut_diff.jpg', 1), tex('walnut_nor.jpg'), tex('walnut_rough.jpg')]); const d = new THREE.Mesh(new THREE.BoxGeometry(230, 4, 130), new THREE.MeshStandardMaterial({ map: m, normalMap: n, roughnessMap: r, color: '#ffeedd' })); d.position.set(0, -2, 0); d.receiveShadow = true; scene.add(d); }
const key = new THREE.DirectionalLight('#fff3e4', 3.0); key.castShadow = true; key.shadow.mapSize.set(4096, 4096); key.shadow.bias = -.0004; key.shadow.normalBias = .03; key.shadow.radius = 4; Object.assign(key.shadow.camera, { near: 10, far: 320 }); scene.add(key, key.target);
const fill = new THREE.DirectionalLight('#cfe0ff', .45); fill.position.set(60, 40, -40); scene.add(fill, new THREE.HemisphereLight('#ffffff', '#e8d8c0', .7)); RectAreaLightUniformsLib.init();
for (const [c, I, w, h, p, a] of [['#fff6ee', 3.2, 60, 40, [-50, 55, 60], [0, 6, 0]], ['#e4eeff', 7, 60, 30, [45, 45, -70], [0, 8, 0]]]) { const l = new THREE.RectAreaLight(c, I, w, h); l.position.set(...p); l.lookAt(...a); scene.add(l); }
try { const tea = (await new GLTFLoader().loadAsync(PH + 'tea_set_01/tea_set_01.gltf')).scene, keep = { tea_set_01_cup_small_01: [-34, -20, 2.4], tea_set_01_saucer_circular_04: [-34, -20, 0] }, dead = [];
  tea.traverse(o => { if (!o.name.startsWith('tea_set_01_')) return; const k = keep[o.name]; if (!k) dead.push(o); else { o.position.set(k[0] / 125, o.position.y + (o.name.includes('cup_small') ? .012 : 0), k[1] / 125); o.rotation.y = k[2]; } });
  dead.forEach(o => o.parent.remove(o)); tea.scale.setScalar(125); tea.traverse(m => { if (m.isMesh) m.castShadow = m.receiveShadow = true; }); scene.add(tea); } catch (e) { console.warn('tea set skipped', e.message); }
// a pencil: the one that drew the dots
{ const g = new THREE.Group(), R = .47, L = 19, mat = (c, r = .45) => new THREE.MeshPhysicalMaterial({ color: c, roughness: r, clearcoat: r < .5 ? .5 : 0, flatShading: true }), cy = (a, b, l, y, m, n = 6) => { const q = new THREE.Mesh(new THREE.CylinderGeometry(a, b, l, n), m); q.position.y = y; q.castShadow = q.receiveShadow = true; g.add(q); };
  cy(R, R, L, 0, mat('#2d5f73')); cy(R, .13, 1.7, -L / 2 - .85, mat('#d9b283', .8), 18); cy(.13, .015, .4, -L / 2 - 1.9, mat('#26282c', .5), 12); cy(R * 1.02, R * 1.02, 1.1, L / 2 + .5, mat('#b9bcc0', .3), 24); cy(R * .95, R * .95, .9, L / 2 + 1.4, mat('#d98a8a', .85), 24);
  g.rotation.set(0, .55, Math.PI / 2, 'YXZ'); g.position.set(24, R * .9, 17); g.rotation.set(Math.PI / 2, 0, -.35); scene.add(g); }
// green baseplate, and a few spare parts
const TOP = .3, FZ = -9; { const bp = M(boxGeo(26, 10, TOP, { big: true }), '#4d9a3e', { matte: true }); bp.position.set(0, 0, FZ); scene.add(bp); }
[[23, -9, 2, 4, '#1f4fa3', .5], [27, -4, 2, 2, '#f5cb2e', 1.2], [21.5, -2.5, 1, 2, '#cf0410', -.4], [30, -11, 2, 3, '#f4f4f1', -.8], [-21, 3, 1, 2, '#f07f13', .7], [-24, -1, 2, 2, '#2f8a45', .2], [-20.5, 8.5, 1, 1, '#5fa8e0', 1]].forEach(([x, z, w, d, c, r]) => { const b = box(w, d, BH, c); b.rotation.y = r; scene.add(at(b, x, 0, z)); });

// —— the graph paper with the drawing
const PZ = 15, PX = 64, PW = COLS + 8, PD = ROWS * BH + 6.8, cw = PX, ch = PX * BH, ox = (PW * PX - COLS * cw) / 2, oy = (PD * PX - ROWS * ch) / 2;
const cv = () => { const c = document.createElement('canvas'); c.width = PW * PX; c.height = Math.round(PD * PX); return c; }, blank = cv(), art = cv(), sheet = cv(), R = mulberry(5);
{ const x = blank.getContext('2d'); x.fillStyle = '#e6e7e6'; x.fillRect(0, 0, blank.width, blank.height); x.strokeStyle = '#8fb4cc'; x.lineWidth = 2.6;
  for (let i = -4; i <= COLS + 4; i++) { x.beginPath(); x.moveTo(ox + i * cw, 0); x.lineTo(ox + i * cw, blank.height); x.stroke(); } for (let i = -4; i <= ROWS + 4; i++) { x.beginPath(); x.moveTo(0, oy + i * ch); x.lineTo(blank.width, oy + i * ch); x.stroke(); }
  const has = new Set(cells.map(q => q.c + ',' + q.r)); x.lineCap = 'round';   // what stays on the paper: a pencil outline and a breath of colour
  for (const q of cells) { const X = ox + q.c * cw, Y = oy + q.r * ch; x.globalAlpha = .17; x.fillStyle = PAL[q.k]; x.fillRect(X + 2, Y + 2, cw - 4, ch - 4); x.globalAlpha = .75; x.strokeStyle = '#5b6068'; x.lineWidth = 7;
    for (const [dc, dr, a, b, c, d] of [[0, -1, 0, 0, 1, 0], [0, 1, 0, 1, 1, 1], [-1, 0, 0, 0, 0, 1], [1, 0, 1, 0, 1, 1]]) if (!has.has((q.c + dc) + ',' + (q.r + dr))) { x.beginPath(); x.moveTo(X + a * cw + R() * 3 - 1.5, Y + b * ch + R() * 3 - 1.5); x.lineTo(X + c * cw + R() * 3 - 1.5, Y + d * ch + R() * 3 - 1.5); x.stroke(); } x.globalAlpha = 1; }
  const y = art.getContext('2d'); for (const q of cells) { const X = ox + q.c * cw, Y = oy + q.r * ch; y.save(); y.beginPath(); y.rect(X + 1.5, Y + 1.5, cw - 3, ch - 3); y.clip(); y.fillStyle = q.k === 'W' ? '#ffffff' : PAL[q.k]; y.globalAlpha = .84; y.fillRect(X, Y, cw, ch);   // coloured in by hand
    for (let i = 0; i < 9; i++) { y.globalAlpha = .1 + .12 * R(); y.strokeStyle = R() < .55 ? '#ffffff' : PAL[q.k]; y.lineWidth = 4 + R() * 5; const k = (i / 9 * 2.2 - .6) * cw; y.beginPath(); y.moveTo(X + k, Y + ch + 6); y.lineTo(X + k + cw * .7, Y - 6); y.stroke(); } y.restore(); } }
const pt = new THREE.CanvasTexture(sheet); pt.colorSpace = THREE.SRGBColorSpace; pt.anisotropy = 8; const PY = .07;
{ const p = new THREE.Mesh(new THREE.BoxGeometry(PW, PY, PD), [0, 1, 2, 3, 4, 5].map(i => new THREE.MeshStandardMaterial(i === 2 ? { map: pt, roughness: .95, envMapIntensity: .7 } : { color: '#eeece4', roughness: .95 }))); p.position.set(0, PY / 2, PZ); p.castShadow = p.receiveShadow = true; scene.add(p); }
let drawn = ''; function paper(q) { const left = cells.filter(b => q < b.go + (b.i ? 0 : .35)), k = left.length + ''; if (k === drawn) return; drawn = k; const x = sheet.getContext('2d'); x.drawImage(blank, 0, 0); for (const b of left) { const X = ox + b.c * cw, Y = oy + b.r * ch; x.drawImage(art, X, Y, cw, ch, X, Y, cw, ch); } pt.needsUpdate = true; }

// —— the bricks: one instanced mesh, 1 wide, 2 deep
const N = cells.length, bricks = new THREE.InstancedMesh(boxGeo(1, 2, BH), abs('#ffffff'), N); bricks.castShadow = bricks.receiveShadow = true; bricks.frustumCulled = false; scene.add(bricks);
const tint = cells.map((q, i) => (hash(i * 3.1) - .5) * .05), jit = cells.map((q, i) => (hash(i * 7.7) - .5) * .022), col = new THREE.Color(), setC = (i, h) => bricks.setColorAt(i, col.set(h).multiplyScalar(1 + tint[i]));
const idx = new Map(cells.map((q, i) => [q.part === 'body' ? q.c + ',' + q.r : `arm${q.side}${q.i}`, i])), m4 = new THREE.Matrix4(), qa = new THREE.Quaternion(), one = V(1, 1, 1), ex = V(1, 0, 0), ey = V(0, 1, 0), up = V(0, -.6, 0);
const spot = (c, r) => V(c - (COLS - 1) / 2, (ROWS - 1 - r) * BH + .6, 0);   // centre of a brick in the figure
const print = q => V(q.c - (COLS - 1) / 2, PY - 1.01, PZ + (q.r + .5 - ROWS / 2) * BH);   // centre of a brick lying in the paper, its face the printed dot

function armAt(side, i, a, b, k) { const f = p => { const [c, r] = ARM[p][i]; return spot(side ? COLS - 1 - c : c, r); }; return f(a).lerp(f(b), k); }
function face(t, q) {   // eyes and mouth are colour changes of the same bricks
  const shut = [7.67, 7.92, 11.0, 13.33, 15.25].some(a => q >= a - .001 && q < a + .16), glad = q >= T.joy;
  cells.forEach((b, i) => setC(i, PAL[b.k]));
  if (shut) for (const c of [5, 6, 13, 14]) setC(idx.get(c + ',7'), PAL.O);
  if (glad) { for (const c of [8, 9, 10, 11]) setC(idx.get(c + ',9'), PAL.K); for (const c of [9, 10]) setC(idx.get(c + ',10'), PAL.R); }
}
const fig = new THREE.Object3D();
function pose(q) {   // the whole figure is rigid; only the arm bricks click from place to place
  fig.position.set(0, TOP, FZ); fig.rotation.set(0, 0, 0, 'YXZ'); let a = 'down', b = 'down', k = 0; const flip = Math.floor(q * 6) % 2;
  const hop = (t0, d, h) => { const u = (q - t0) / d; if (u >= 0 && u < 1) fig.position.y += 4 * h * u * (1 - u); };
  if (q >= T.joy) { a = 'down'; b = 'up'; k = seg(q, T.joy, T.joy + .17); hop(T.joy, .5, 3.2); hop(T.joy + .5, .5, 3.2); fig.rotation.z = q < T.joy + 1 ? (q < T.joy + .5 ? .05 : -.05) : 0; }
  if (q >= T.joy + 1 && q < T.leap) { fig.rotation.x = -.13 * seg(q, T.joy + 1, T.leap); a = 'up'; b = 'out'; k = 1; }
  if (q >= T.leap) { const u = seg(q, T.leap, T.land); fig.position.set(0, lerp(TOP, PY, u) + 4 * 7.5 * u * (1 - u), lerp(FZ, PZ + 1, u)); fig.rotation.x = u < 1 ? lerp(-.13, .16, u) : .1 * Math.exp(-(q - T.land) * 7) * Math.cos((q - T.land) * 22); a = b = u < 1 ? 'up' : 'out'; k = 1; }
  let split = null;
  if (q >= T.spin && q < T.hop) { const n = Math.floor((Math.min(q, T.spinEnd) - T.spin) / .25 + 1e-4), u = ((q - T.spin) / .25) % 1, s = n % 2 ? 1 : -1;
    if (q < T.spinEnd) { fig.rotation.y = (n + eio(clamp(u * 1.5))) * Math.PI / 4; fig.rotation.z = s * .085 * Math.sin(Math.PI * u); fig.position.y += .5 * Math.sin(Math.PI * u); }
    split = flip ? ['up', 'out'] : ['out', 'up']; if (q >= T.spinEnd) { fig.rotation.z = (flip ? 1 : -1) * .04; } }
  if (q >= T.hop) { a = b = 'up'; k = 1; split = null; hop(T.hop, .5, 5); fig.rotation.y = 0; if (q >= T.last) { fig.position.y += .25 * Math.exp(-(q - T.last) * 9) * Math.abs(Math.cos((q - T.last) * 24)); if (q > 15) split = flip ? ['up', 'up'] : ['up', 'out']; } }
  fig.updateMatrix(); return { a, b, k, split };
}
function place(t, q) {
  const { a, b, k, split } = pose(q), p = V(), r = new THREE.Quaternion();
  cells.forEach((c, i) => {
    const home = c.part === 'arm' ? (split ? armAt(c.side, c.i % 1 === 0 ? c.ai : 0, split[c.side], split[c.side], 1) : armAt(c.side, c.ai, a, b, k)) : spot(c.c, c.r), s = q - c.go, D = c.land - c.go;
    if (q >= c.land) { p.copy(home).applyMatrix4(fig.matrix); r.setFromEuler(fig.rotation).multiply(qa.setFromAxisAngle(ey, jit[i])); }
    else { const f = print(c), rise = c.i ? seg(s, 0, .25, eo) : seg(s, .3, .9, eo), fly = c.i ? seg(s, .17, D - .09, eio) : seg(s, .92, D - .09, eio), drop = q >= c.land - .09 ? .5 : 1.3, over = home.clone().applyMatrix4(fig.matrix); if (c.last >= 0) over.z += drop * 1.6; else over.y += drop;
      if (s < 0) { p.set(0, -30, 0); r.identity(); } else {
        p.set(f.x, f.y + 2.5 * rise, f.z).lerp(over, fly); p.y += (4 + 3 * hash(i + .5)) * 4 * fly * (1 - fly); p.x += (hash(i * 1.7) - .5) * 5 * 4 * fly * (1 - fly);
        const wob = c.i ? 0 : .12 * Math.sin(s * 40) * (1 - seg(s, .2, .4)) + .1 * Math.sin((s - .4) * 9) * seg(s, .4, .6) * (1 - fly); if (!c.i && s < .35) p.y = f.y + .05;
        r.setFromAxisAngle(ex, -Math.PI / 2 * (1 - fly)); r.multiply(qa.setFromAxisAngle(ey, (hash(i * 2.3) - .5) * 5 * fly * (1 - fly) * 2 + wob)); } }
    m4.compose(p, r, one); m4.multiply(new THREE.Matrix4().makeTranslation(0, -.6, 0)); bricks.setMatrixAt(i, m4); });
  bricks.instanceMatrix.needsUpdate = true; bricks.instanceColor.needsUpdate = true;
}
{ const n = [0, 0]; for (const c of cells) if (c.part === 'arm') c.ai = n[c.side]++; }

// —— camera on ones
const LIGHT = V(-48, 92, 66);
function cam(p, l, fov, f, aper, span, L = l) { camera.position.copy(p); camera.fov = fov; camera.updateProjectionMatrix(); camera.lookAt(l); post.dof.focus = p.distanceTo(f); post.dof.aper = aper; post.dof.maxCoc = 18;
  key.target.position.copy(L); key.position.copy(L).add(LIGHT); key.target.updateMatrixWorld(); Object.assign(key.shadow.camera, { left: -span, right: span, top: span, bottom: -span }); key.shadow.camera.updateProjectionMatrix(); }
const mix = (a, b, u) => a.clone().lerp(b, u);
function shoot(t) {
  if (t < T.cut2) { const u = seg(t, 0, T.cut2, ss); cam(mix(V(-9, 20, 41), V(-8.5, 11, 38), u), mix(V(-1, 0, 16), V(-3.5, 1.2, 19.5), u), 30, mix(V(-1, 0, 16), V(-5, 1, 23), u), 420, 24); }
  else if (t < T.cut3) { const u = seg(t, T.cut2, T.cut3, ss); cam(mix(V(20, 17, 53), V(-13, 25, 60), u), mix(V(-.5, 5, 4), V(0, 7.6, .5), u), 33, mix(V(0, 3, 0), V(0, 9, FZ + 2), u), 300, 34, V(0, 4, 3)); }
  else if (t < T.joy) { const u = seg(t, T.cut3, T.joy, ss); cam(mix(V(6.5, 10.6, 15.5), V(5, 10, 12), u), mix(V(1.8, 9.4, FZ), V(1.5, 9.6, FZ), u), 32, V(2, 9.3, FZ + 1), 330, 18, V(0, 9, FZ)); }
  else if (t < T.cut5) { const u = seg(t, T.leap - .35, T.land, eio), v = seg(t, T.joy, T.leap, ss), sh = t > T.land ? .4 * Math.exp(-(t - T.land) * 9) * Math.sin(t * 85) : 0; cam(mix(V(lerp(-9, -6, v), 5, 34), V(-9, 7.5, 66), u).add(V(0, sh, 0)), mix(V(0, 12.4, FZ), V(0, 10 + sh, PZ), u), 34, V(0, 11, lerp(FZ + 1, PZ + 2, u)), 340, 34, V(0, 6, lerp(-2, 10, u))); }
  else { const u = seg(t, T.cut5, 14.3, ss), v = seg(t, 14.3, 16); cam(mix(V(-9, 7.5, 66), V(7, 36, 81), u).add(V(.8 * v, .6 * v, -1.6 * v)), mix(V(0, 10, PZ), V(.6, 4.6, 5), u), lerp(34, 33, u), V(0, 10, PZ + 2), lerp(340, 260, u), lerp(34, 48, u), mix(V(0, 6, 10), V(0, 5, 6), u)); }
}
const pill = document.getElementById('pill');
window.TEXTS = t => t < T.pill ? [] : (r => [{ id: 'pill', text: '도트 1칸 = 블록 1개', x0: r.left, y0: r.top, x1: r.right, y1: r.bottom }])(pill.getBoundingClientRect());
window.render = t => {
  const q = st(t); paper(q); face(t, q); place(t, q); shoot(t);
  const n = Math.floor((q - T.pill) * 12 + 1e-4), s = n < 0 ? 0 : [.35, .85, 1.1, .97][n] ?? 1; pill.style.visibility = s ? 'visible' : 'hidden'; pill.style.transform = `translateX(-50%) scale(${s})`;
  post.composer.render(); renderer.getContext().finish();
};
window.render(0); window.render(0); window.READY = true;
}
