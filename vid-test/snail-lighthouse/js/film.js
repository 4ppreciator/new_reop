// 달팽이 등대: one snail, three sprites. The bricks of each stage come apart and build the next one. Times in seconds, 120 BPM.
import * as THREE from 'three';
import { makePost } from '/core/three/post.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { FXAAShader } from 'three/addons/shaders/FXAAShader.js';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clamp, lerp, eio, eo, ss, mulberry, hash } from '/core/lib.js';
import { box, M, at, boxGeo, abs } from './bricks.js';

const Q = new URLSearchParams(location.search), SS = +(Q.get('ss') || 1), W = 1920, H = 1080, BH = 1.2, BODY = 3, HOUSE = 5;
const { stages, bricks } = await (await fetch(new URL('./plan.json', import.meta.url))).json(), N = bricks.length;
export const T = { rise: .25, cut2: 1.5, cut3: 6.0, cut4: 11.0, cut5: 15.0, last: 16.0, light: 16.5, rays: [17, 17.25, 17.5], pill: 18.0,
  build: [[1.5, 3.95], [7.4, 9.4], [12.4, 14.85]], lift: [0, 6.0, 11.0], hop: [[5.0, 2.4], [5.5, 2.4], [10.25, 2.2], [18.5, 2.6], [19.0, 2.6]], dusk: [12.5, 15.2] };
window.DUR = 22;

const V = (x, y, z) => new THREE.Vector3(x, y, z), seg = (t, a, b, e = x => x) => e(clamp((t - a) / (b - a))), st = t => Math.floor(t * 12 + 1e-6) / 12, mix = (a, b, u) => a.clone().lerp(b, u);
const YEL = '#ffc928', WHITE = '#fdfdfb', INK = '#1b2730', SKIN = '#22a699', HOUSEC = new Set(['#d8232a', '#a3141f', '#f4f4f1', '#c3cad1', '#24407f', YEL]), SHADE = new Set(['#a3141f', '#c3cad1']);
// —— when each brick lands in each stage: from the bottom row up, faster and faster
const FLY = .84, cellOf = (b, s) => stages[s].cells[b.home[s]];
bricks.forEach((b, i) => { b.i = i; b.house = HOUSEC.has(b.color); b.d = b.house && !SHADE.has(b.color) ? HOUSE : BODY; b.land = []; b.off = []; });
const lampRow = Math.min(...stages[2].cells.filter(c => c[2] === YEL).map(c => c[1])), LAMP = [20, lampRow + 3];
stages.forEach((s, n) => { const list = bricks.filter(b => b.home[n] != null).sort((p, q) => { const [a, c] = [cellOf(p, n), cellOf(q, n)]; return c[1] - a[1] || (a[1] % 2 ? a[0] - c[0] : c[0] - a[0]); }), [a, z] = T.build[n];
  list.forEach((b, k) => { const u = (k / (list.length - 1)) ** (n ? .8 : .62); b.land[n] = a + (z - a) * u; b.off[n] = T.lift[n] + .05 + .55 * hash(b.i * 1.3 + n); }); });
const LAST = bricks.find(b => b.home[2] != null && cellOf(b, 2)[0] === LAMP[0] && cellOf(b, 2)[1] === LAMP[1]); LAST.land[2] = T.last;
const FIRST = bricks.filter(b => b.born === 0).sort((a, b) => a.land[0] - b.land[0])[0];
bricks.forEach(b => { b.go = b === FIRST ? T.rise : b.land[b.born] - (b.born ? 1.1 : FLY); });
if (LAST.born === 2) LAST.go = T.last - 1.05;

// —— sound cues for audio/mix.py
const EV = window.EV = [], ev = (t, type, o = {}) => EV.push({ t: +t.toFixed(4), type, ...o });
bricks.forEach(b => { if (b !== LAST) ev(b.go + (b === FIRST ? .42 : .08), 'pop', { first: b === FIRST ? 1 : 0, s: b.born }); b.land.forEach((t, s) => { if (t != null && b !== LAST || s < 2 && t != null) { const c = cellOf(b, s); ev(t, 'click', { s, r: stages[s].h - 1 - c[1], x: c[0] / stages[s].w * 2 - 1, move: s > b.born && !b.house ? 1 : 0 }); } }); });
stages.forEach((s, n) => { const seen = {}; bricks.forEach(b => { const t = b.land[n]; if (t == null || b === LAST) return; const r = s.h - 1 - cellOf(b, n)[1]; seen[r] = Math.max(seen[r] ?? 0, t); }); Object.entries(seen).forEach(([r, t]) => ev(t, 'row', { s: n, n: +r, of: s.h })); });
for (const n of [1, 2]) ev(T.lift[n], 'swirl', { d: T.build[n][0] - T.lift[n] });
T.hop.forEach(([t]) => { ev(t, 'jump'); ev(t + .5, 'land'); }); ev(T.last, 'last'); ev(T.light, 'light'); T.rays.forEach((t, i) => ev(t, 'ray', { i })); ev(T.pill, 'pill'); ev(20, 'final'); EV.sort((a, b) => a.t - b.t);
if (Q.get('dry')) { window.render = () => {}; window.READY = true; } else await build();

async function build() {
document.getElementById('txt').innerHTML = `도트 그림 <b>${stages.length}장</b>, 블록 <b>${N}개</b>`;
await document.fonts.load('40px Jua', '도트 그림 3장, 블록 624개');
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(SS); renderer.setSize(W, H); renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = .9;
renderer.domElement.style.cssText = `width:${W}px;height:${H}px`; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; document.getElementById('stage').appendChild(renderer.domElement);
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(30, W / H, 2, 900);
const post = makePost(renderer, scene, camera, W, H, { ssaa: SS, ao: Q.get('ao') !== '0', aoRadius: 2.4, aoThickness: 2.4, aoAmt: .85 });
{ const fx = new ShaderPass(FXAAShader); fx.uniforms.resolution.value.set(1 / (W * SS), 1 / (H * SS)); post.composer.addPass(fx); }
post.bloom.strength = .1; post.bloom.threshold = 1.35; { const u = post.vig.uniforms; u.amt.value = .3; u.warm.value = -.38; u.contrast.value = .3; u.sat.value = 1.14; }

// —— the room: a daylight studio, a walnut desk, soft boxes
const PH = '/core/assets/polyhaven/', hdr = await new RGBELoader().loadAsync(PH + 'photo_studio_loft_hall_2k.hdr'); hdr.mapping = THREE.EquirectangularReflectionMapping;
const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromEquirectangular(hdr).texture; scene.background = hdr; scene.backgroundBlurriness = .12;
const tl = new THREE.TextureLoader(), tex = async (f, s) => { const t = await tl.loadAsync(PH + f); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(2.1, 1.4); t.anisotropy = 8; if (s) t.colorSpace = THREE.SRGBColorSpace; return t; };
{ const [m, n, r] = await Promise.all([tex('walnut_diff.jpg', 1), tex('walnut_nor.jpg'), tex('walnut_rough.jpg')]); const d = new THREE.Mesh(new THREE.BoxGeometry(280, 4, 150), new THREE.MeshStandardMaterial({ map: m, normalMap: n, roughnessMap: r, color: '#ffeedd' })); d.position.set(0, -2, 5); d.receiveShadow = true; scene.add(d); }
const key = new THREE.DirectionalLight('#fff3e4', 3); key.castShadow = true; key.shadow.mapSize.set(4096, 4096); key.shadow.bias = -.0004; key.shadow.normalBias = .03; key.shadow.radius = 4; Object.assign(key.shadow.camera, { near: 10, far: 320 }); scene.add(key, key.target);
const fill = new THREE.DirectionalLight('#cfe0ff', .45), hemi = new THREE.HemisphereLight('#ffffff', '#e8d8c0', .7), rects = []; fill.position.set(60, 40, -40); scene.add(fill, hemi); RectAreaLightUniformsLib.init();
for (const [c, I, w, h, p, a] of [['#fff6ee', 3.2, 60, 40, [-50, 55, 60], [0, 6, 0]], ['#e4eeff', 7, 60, 30, [45, 45, -70], [0, 8, 0]]]) { const l = new THREE.RectAreaLight(c, I, w, h); l.position.set(...p); l.lookAt(...a); l.userData.I = I; rects.push(l); scene.add(l); }
try { const tea = (await new GLTFLoader().loadAsync(PH + 'tea_set_01/tea_set_01.gltf')).scene, keep = { tea_set_01_cup_small_01: [-50, -28, 2.4], tea_set_01_saucer_circular_04: [-50, -28, 0] }, dead = [];
  tea.traverse(o => { if (!o.name.startsWith('tea_set_01_')) return; const k = keep[o.name]; if (!k) dead.push(o); else { o.position.set(k[0] / 125, o.position.y + (o.name.includes('cup_small') ? .012 : 0), k[1] / 125); o.rotation.y = k[2]; } });
  dead.forEach(o => o.parent.remove(o)); tea.scale.setScalar(125); tea.traverse(m => { if (m.isMesh) m.castShadow = m.receiveShadow = true; }); scene.add(tea); } catch (e) { console.warn('tea set skipped', e.message); }
{ const g = new THREE.Group(), R = .47, L = 19, mat = (c, r = .45) => new THREE.MeshPhysicalMaterial({ color: c, roughness: r, clearcoat: r < .5 ? .5 : 0, flatShading: true }), cy = (a, b, l, y, m, n = 6) => { const q = new THREE.Mesh(new THREE.CylinderGeometry(a, b, l, n), m); q.position.y = y; q.castShadow = q.receiveShadow = true; g.add(q); };
  cy(R, R, L, 0, mat('#d89a2b')); cy(R, .13, 1.7, -L / 2 - .85, mat('#d9b283', .8), 18); cy(.13, .015, .4, -L / 2 - 1.9, mat('#26282c', .5), 12); cy(R * 1.02, R * 1.02, 1.1, L / 2 + .5, mat('#b9bcc0', .3), 24); cy(R * .95, R * .95, .9, L / 2 + 1.4, mat('#d98a8a', .85), 24);
  g.position.set(43, R * .9, -14); g.rotation.set(Math.PI / 2, 0, -1.15); scene.add(g); }
const TOP = .3, FZ = -14; { const bp = M(boxGeo(40, 12, TOP, { big: true }), '#8a9aa8', { matte: true }); bp.position.set(0, 0, FZ); scene.add(bp); }

// —— the graph paper: three drawings side by side, feet on one line
const PX = 44, GAP = 5, MAR = 4, cw = PX, ch = PX * BH, PW = stages.reduce((a, s) => a + s.w, 0) + GAP * 2 + MAR * 2, RMAX = Math.max(...stages.map(s => s.h)), PR = RMAX + 5, PD = PR * BH, PZ = -4 + PD / 2, PY = .07;
{ let x = MAR; stages.forEach(s => { s.x0 = x; s.y0 = 2.5 + RMAX - s.h; x += s.w + GAP; }); }
const cv = () => { const c = document.createElement('canvas'); c.width = PW * PX; c.height = Math.round(PR * ch); return c; }, blank = cv(), art = cv(), sheet = cv(), R = mulberry(5), px = (s, c) => [(s.x0 + c[0]) * cw, (s.y0 + c[1]) * ch];
{ const x = blank.getContext('2d'), y = art.getContext('2d'); x.fillStyle = '#e6e7e6'; x.fillRect(0, 0, blank.width, blank.height); x.strokeStyle = '#8fb4cc'; x.lineWidth = 1.8;
  for (let i = 0; i <= PW; i++) { x.beginPath(); x.moveTo(i * cw, 0); x.lineTo(i * cw, blank.height); x.stroke(); } for (let i = 0; i < PR; i++) { x.beginPath(); x.moveTo(0, (i + .5) * ch); x.lineTo(blank.width, (i + .5) * ch); x.stroke(); }
  x.lineCap = 'round'; for (const s of stages) { const has = new Set(s.cells.map(c => c[0] + ',' + c[1]));
    for (const c of s.cells) { const [X, Y] = px(s, c); x.globalAlpha = .17; x.fillStyle = c[2]; x.fillRect(X + 1.5, Y + 1.5, cw - 3, ch - 3); x.globalAlpha = .75; x.strokeStyle = '#5b6068'; x.lineWidth = 5;
      for (const [dc, dr, a, b, e, f] of [[0, -1, 0, 0, 1, 0], [0, 1, 0, 1, 1, 1], [-1, 0, 0, 0, 0, 1], [1, 0, 1, 0, 1, 1]]) if (!has.has((c[0] + dc) + ',' + (c[1] + dr))) { x.beginPath(); x.moveTo(X + a * cw + R() * 2 - 1, Y + b * ch + R() * 2 - 1); x.lineTo(X + e * cw + R() * 2 - 1, Y + f * ch + R() * 2 - 1); x.stroke(); } x.globalAlpha = 1;
      y.save(); y.beginPath(); y.rect(X + 1, Y + 1, cw - 2, ch - 2); y.clip(); y.fillStyle = c[2]; y.globalAlpha = .86; y.fillRect(X, Y, cw, ch);   // coloured in by hand
      for (let i = 0; i < 7; i++) { y.globalAlpha = .1 + .12 * R(); y.strokeStyle = R() < .55 ? '#ffffff' : c[2]; y.lineWidth = 3 + R() * 4; const k = (i / 7 * 2.2 - .6) * cw; y.beginPath(); y.moveTo(X + k, Y + ch + 5); y.lineTo(X + k + cw * .7, Y - 5); y.stroke(); } y.restore(); } } }
const pt = new THREE.CanvasTexture(sheet); pt.colorSpace = THREE.SRGBColorSpace; pt.anisotropy = 8;
{ const p = new THREE.Mesh(new THREE.BoxGeometry(PW, PY, PD), [0, 1, 2, 3, 4, 5].map(i => new THREE.MeshStandardMaterial(i === 2 ? { map: pt, roughness: .95, envMapIntensity: .7 } : { color: '#eeece4', roughness: .95 }))); p.position.set(0, PY / 2, PZ); p.castShadow = p.receiveShadow = true; scene.add(p); }
// a printed dot is there until its brick leaves the paper, or until an older brick has filled that place in the figure
const dots = []; stages.forEach((s, n) => bricks.forEach(b => { if (b.home[n] != null) dots.push({ s, c: cellOf(b, n), t: b.born === n ? b.go + (b === FIRST ? .35 : 0) : b.land[n] }); }));
let drawn = -1; function paper(q) { const left = dots.filter(d => q < d.t); if (left.length === drawn) return; drawn = left.length; const x = sheet.getContext('2d'); x.drawImage(blank, 0, 0); for (const d of left) { const [X, Y] = px(d.s, d.c); x.drawImage(art, X, Y, cw, ch, X, Y, cw, ch); } pt.needsUpdate = true; }

// —— the bricks: 1 wide; the body is 3 deep, the house 5, its shaded edge 3, so walls and tower look rounded
const groups = [[BODY, b => b.d === BODY, 0], [HOUSE, b => b.d === HOUSE && b.color !== YEL, 0], [HOUSE, b => b.color === YEL, 1]].map(([d, f, lamp]) => { const list = bricks.filter(f), mat = lamp ? abs(YEL).clone() : abs('#ffffff'), mesh = new THREE.InstancedMesh(boxGeo(1, d, BH, { big: true }), mat, list.length); if (lamp) { mat.emissive = new THREE.Color('#ffa21a'); mat.emissiveIntensity = 0; mat.clearcoat = .25; mat.specularIntensity = .25; } mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false; scene.add(mesh); return { list, mesh, mat, lamp }; });
const col = new THREE.Color(), m4 = new THREE.Matrix4(), low = new THREE.Matrix4().makeTranslation(0, -.6, 0), qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), id = new THREE.Quaternion(), one = V(1, 1, 1), ex = V(1, 0, 0), ey = V(0, 1, 0), ez = V(0, 0, 1), fig = new THREE.Object3D();
const spot = (s, c) => V(c[0] - (s.w - 1) / 2, (s.h - 1 - c[1]) * BH + .6, 0), printAt = (s, c, d) => V(s.x0 + c[0] + .5 - PW / 2, PY - d / 2 - .01, PZ - PD / 2 + (s.y0 + c[1] + .5) * BH);
const homes = bricks.map(b => b.home.map((h, n) => h == null ? null : spot(stages[n], cellOf(b, n)).add(V(0, TOP, FZ))));
const stageAt = q => q < T.lift[1] ? 0 : q < T.lift[2] ? 1 : 2, BLINK = [4.33, 4.58, 9.83, 15.5, 18.0, 20.5], eyeRow = stages.map(s => Math.min(...s.cells.filter(c => c[2] === WHITE).map(c => c[1])));

function pose(q) {   // the figure is rigid: hops, leans, nods
  fig.position.set(0, 0, 0); fig.rotation.set(0, 0, 0, 'YXZ');
  for (const [t0, h] of T.hop) { const u = (q - t0) / .5; if (u >= 0 && u < 1) { fig.position.y = 4 * h * u * (1 - u); fig.rotation.z = (t0 * 2 % 2 ? 1 : -1) * .05 * Math.sin(Math.PI * u); } }
  if (q >= 19.5) fig.rotation.z = (Math.floor(q * 4) % 2 ? 1 : -1) * .012; fig.position.z = FZ; fig.updateMatrix(); }
const pivot = V(0, 0, FZ), wob = p => p.sub(pivot).applyMatrix4(fig.matrix);
function where(b, q, p, r) {
  r.identity(); if (q < b.go) return p.set(0, -40, 0); const i = b.i;
  let n = b.born; while (n < 2 && q >= (b.house ? b.off[n + 1] : b.land[n + 1] - .5)) n++;                 // n = the stage it is in, or on its way to
  const home = homes[i][n], land = b.land[n];
  if (q >= land) { p.copy(home); wob(p); r.setFromEuler(fig.rotation).multiply(qa.setFromAxisAngle(ey, (hash(i * 7.7 + n) - .5) * .02)); return p; }
  const drop = q >= land - .09 ? .45 : 1.3;
  if (n === b.born) {                                                                                        // out of the paper, over to the figure
    const s = q - b.go, D = land - b.go, f = printAt(stages[n], cellOf(b, n), b.d), first = b === FIRST, rise = first ? seg(s, .3, .9, eo) : seg(s, 0, .25, eo), fly = first ? seg(s, .92, D - .09, eio) : seg(s, .17, D - .09, eio);
    const over = home.clone(); if (b === LAST) over.z += drop * 2.2; else over.y += drop;
    p.set(f.x, f.y + (b.d + .6) * rise, f.z).lerp(over, fly); p.y += (4 + 3 * hash(i + .5)) * (n ? 1.5 : 1) * 4 * fly * (1 - fly); p.x += (hash(i * 1.7) - .5) * 7 * 4 * fly * (1 - fly);
    const w = first ? .12 * Math.sin(s * 40) * (1 - seg(s, .2, .4)) + .1 * Math.sin((s - .4) * 9) * seg(s, .4, .6) * (1 - fly) : 0; if (first && s < .35) p.y = f.y + .05;
    r.setFromAxisAngle(ex, -Math.PI / 2 * (1 - fly)).multiply(qa.setFromAxisAngle(ey, (hash(i * 2.3) - .5) * 10 * fly * (1 - fly) + w)); return p; }
  const from = homes[i][n - 1], over = home.clone(); over.y += drop;
  if (!b.house) { const u = seg(q, land - .5, land - .09, eio); p.copy(from).lerp(over, u); p.z += 5 * 4 * u * (1 - u) * (.4 + .6 * hash(i)); return p; }   // the body just shuffles up
  const a = seg(q, b.off[n], b.off[n] + .8, eio), u = seg(q, land - .62, land - .09, eio), th = hash(i * 3.3) * 6.283 + (q - T.lift[n]) * (3.4 + .8 * hash(i * 5.1)), rad = (n === 1 ? 13 : 17) + 4 * hash(i * 9.1);   // the house comes apart and whirls
  const ring = V(Math.cos(th) * rad, 6 + hash(i * 4.7) * (n === 1 ? 26 : 40), FZ + Math.sin(th) * rad * .8); p.copy(from).lerp(ring, a).lerp(over, u);
  r.setFromAxisAngle(ey, -th).multiply(qa.setFromAxisAngle(ez, Math.sin(th * .7 + i) * .8)); qb.copy(id).slerp(r, a * (1 - u)); r.copy(qb); return p;
}
function place(q) {
  const s = stageAt(q), shut = BLINK.some(a => q >= a - .001 && q < a + .16), p = V(), r = new THREE.Quaternion(); pose(q);
  for (const g of groups) { g.list.forEach((b, k) => {
      const c = b.home[s] != null ? cellOf(b, s) : null, eye = c && c[1] <= eyeRow[s] + 2 && !b.house && (b.color === WHITE || b.color === INK);
      g.mesh.setColorAt(k, g.lamp ? col.set('#ffffff') : col.set(eye && shut && q >= b.land[s] ? SKIN : b.color).multiplyScalar(1 + (hash(b.i * 3.1) - .5) * .05));
      where(b, q, p, r); m4.compose(p, r, one).multiply(low); g.mesh.setMatrixAt(k, m4); });
    g.mesh.instanceMatrix.needsUpdate = true; g.mesh.instanceColor.needsUpdate = true; } }

// —— light made of bricks: rows of clear yellow pieces that snap out from the lamp
const L3 = spot(stages[2], [LAMP[0] + .5, LAMP[1]]).add(V(0, TOP, FZ)), rayM = new THREE.MeshPhysicalMaterial({ color: '#ffd84a', roughness: .25, transparent: true, opacity: .82, emissive: '#ffb01e', emissiveIntensity: .7, clearcoat: .8 }), rays = [];
[[-1, 0], [1, 0], [-.8, .62], [.8, .62], [-.8, -.62], [.8, -.62]].forEach(([x, y], d) => { for (let k = 0; k < 6; k++) { const far = 9.2 + k * 2.1, m = new THREE.Mesh(boxGeo(k > 2 ? 2 : 1, 1, .4, { big: true }), rayM); m.position.set(L3.x + Math.round(x * far * 1.05), L3.y + Math.round(y * far / .4) * .4, FZ); m.visible = false; m.userData = { d, k, diag: y !== 0 }; scene.add(m); rays.push(m); } });
const lamp = new THREE.PointLight('#ffd49a', 0, 0, 1.5), glow = new THREE.PointLight('#ffcf90', 0, 0, 1.5); lamp.position.copy(L3).add(V(0, 0, 9)); glow.position.set(L3.x - 12, 30, FZ + 26); scene.add(lamp, glow);
function light(t, q) {
  const n = seg(t, ...T.dusk, ss), f = t < T.light ? 0 : q < T.light + .09 ? .35 : q < T.light + .17 ? .1 : 1, on = f * (.96 + .04 * Math.sin(t * 9)), warm = new THREE.Color('#fff3e4').lerp(new THREE.Color('#7f9be0'), n);
  key.color.copy(warm); key.intensity = lerp(3, .6, n); fill.intensity = lerp(.45, .22, n); hemi.intensity = lerp(.7, .12, n); hemi.color.set('#ffffff').lerp(col.set('#8fa6e8'), n); rects.forEach(l => { l.intensity = l.userData.I * lerp(1, .13, n); });
  scene.environmentIntensity = lerp(.55, .13, n); scene.backgroundIntensity = lerp(.9, .035, n);
  lamp.intensity = 150 * on; glow.intensity = 300 * on; groups[2].mat.emissiveIntensity = .62 * on; post.bloom.strength = lerp(.1, .2, on); post.bloom.threshold = lerp(1.35, 1.05, on);
  const beat = Math.floor((q - T.pill) * 2 + 1e-4); rays.forEach(m => { const { d, k, diag } = m.userData, step = Math.floor((q - T.rays[diag ? 1 : 0]) * 12 + 1e-4), len = q < T.pill ? 6 : 4 + ((beat + (diag ? 1 : 0)) % 2) * 2; m.visible = step >= k && k < len; }); }

// —— camera on ones
const LIGHT = V(-48, 92, 66);
function cam(p, l, fov, f, aper, span, L = l) { camera.position.copy(p); camera.fov = fov; camera.updateProjectionMatrix(); camera.lookAt(l); post.dof.focus = p.distanceTo(f); post.dof.aper = aper; post.dof.maxCoc = 18;
  key.target.position.copy(L); key.position.copy(L).add(LIGHT); key.target.updateMatrixWorld(); Object.assign(key.shadow.camera, { left: -span, right: span, top: span, bottom: -span }); key.shadow.camera.updateProjectionMatrix(); }
const S1 = printAt(stages[0], [10, 8], 0), foot = printAt(stages[0], cellOf(FIRST, 0), 0);
function shoot(t) {
  if (t < T.cut2) { const u = seg(t, 0, T.cut2, ss); cam(mix(V(S1.x - 7, 24, S1.z + 30), V(foot.x - 6, 13, foot.z + 21), u), mix(S1.clone().add(V(1, 0, -1)), mix(S1, foot, .75), u), 32, mix(S1, foot, u), 420, 30); }
  else if (t < T.cut3) { const u = seg(t, T.cut2, 4.2, ss), v = seg(t, 4.0, T.cut3); cam(mix(V(-24, 19, 46), V(-11, 10, 31), u).add(V(2 * v, 0, -1.5 * v)), mix(V(-6, 4, 4), V(0, 9.8, FZ), u), lerp(32, 36, u), mix(V(-8, 3, 0), V(0, 8, FZ + 2), u), 320, 40, V(-8, 4, 8)); }
  else if (t < T.cut4) { const u = seg(t, T.cut3, 9.6, ss), v = seg(t, 9.4, T.cut4); cam(mix(V(-20, 11, 50), V(17, 21, 50), u).add(V(-2.5 * v, 0, -2 * v)), mix(V(0, 12, FZ), V(0, 14.5, FZ), u), 35, V(0, 14, FZ + 2), 300, 42, V(0, 8, 0)); }
  else if (t < T.cut5) { const u = seg(t, T.cut4, 14.7, ss); cam(mix(V(20, 6, 52), V(-15, 9, 56), u), mix(V(0, 15, FZ), V(1, 26, FZ), u), lerp(40, 43, u), V(0, lerp(12, 24, u), FZ + 2), 260, 50, V(0, 16, -2)); }
  else { const u = seg(t, T.cut5, T.light + .1), v = seg(t, T.light, 19.4, ss), w = seg(t, 19.0, 22), A = mix(V(L3.x - 7, L3.y - 3, FZ + 27), V(L3.x - 5.6, L3.y - 2.4, FZ + 23.5), u), B = V(13, 40, 112);
    cam(mix(A, B, v).add(V(-.8 * w, .4 * w, -1.6 * w)), mix(L3.clone().add(V(.2, -.4, 0)), V(0, 19.5, 4), v), lerp(34, 32, v), mix(L3.clone().add(V(0, 0, 2.5)), V(0, 24, FZ + 2), v), lerp(330, 220, v), lerp(24, 70, v), mix(L3, V(0, 14, 8), v)); }
}
const pill = document.getElementById('pill');
window.TEXTS = t => t < T.pill ? [] : (r => [{ id: 'pill', text: pill.textContent.trim(), x0: r.left, y0: r.top, x1: r.right, y1: r.bottom }])(pill.getBoundingClientRect());
window.render = t => {
  const q = st(t); paper(q); place(q); light(t, q); shoot(t);
  const n = Math.floor((q - T.pill) * 12 + 1e-4), s = n < 0 ? 0 : [.35, .85, 1.1, .97][n] ?? 1; pill.style.visibility = s ? 'visible' : 'hidden'; pill.style.transform = `translateX(-50%) scale(${s})`;
  post.composer.render(); renderer.getContext().finish();
};
window.render(0); window.render(0); window.READY = true;
}
