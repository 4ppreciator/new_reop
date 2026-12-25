// Brick Toy segments: part A (cold open) runs 0…A.len, part B (home again) runs A.len…A.len+B.len. Frames only: subtitles are drawn by the main film.
import * as THREE from 'three';
import { makePost } from '/core/three/post.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { FXAAShader } from 'three/addons/shaders/FXAAShader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clamp, lerp, seg, eio, eo, ss, mulberry, hash } from '/core/lib.js';
import { COL, PLATE, BRICK, box, cyl, M, at, boxGeo, abs, printed } from './bricks.js';
import { makeBank, makeTruck, makeHand, tree, house } from './actors.js';
import { A, B } from './times.js';

await Promise.all([document.fonts.load('40px BHS', '한국은행세종강제이사₩'), document.fonts.load('40px Jua', '안내경로목적지')]);
const Q = new URLSearchParams(location.search), SS = +(Q.get('ss') || 2), W = 1920, H = 1080;
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(SS); renderer.setSize(W, H); renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.02;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; document.getElementById('stage').appendChild(renderer.domElement);
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(30, W / H, .5, 1500);
const post = makePost(renderer, scene, camera, W, H, { ssaa: SS, ao: Q.get('ao') !== '0', aoRadius: 3, aoThickness: 3, aoAmt: .9 });
if (Q.get('fxaa') !== '0') { const fx = new ShaderPass(FXAAShader); fx.uniforms.resolution.value.set(1 / (W * SS), 1 / (H * SS)); post.composer.addPass(fx); }   // software GL: one sample per pixel plus FXAA instead of 4x supersampling
post.bloom.strength = .12; post.bloom.threshold = 1.35; post.vig.uniforms.amt.value = .34; post.vig.uniforms.warm.value = -.22; post.vig.uniforms.contrast.value = .26; post.vig.uniforms.sat.value = 1.1;
const V = (x, y, z) => new THREE.Vector3(x, y, z), TOP = .3;

// —— room: a studio with a soft window wall, blurred far behind the desk
const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(), .03).texture; scene.environmentIntensity = .5;
{ const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const x = c.getContext('2d'); const g = x.createLinearGradient(0, 0, 0, 512); g.addColorStop(0, '#9fb2bd'); g.addColorStop(.55, '#c9cfc9'); g.addColorStop(1, '#8c7a66'); x.fillStyle = g; x.fillRect(0, 0, 1024, 512); x.filter = 'blur(16px)';
  for (const [X, Y, w, h, k] of [[60, 60, 200, 250, '#f6f3e4'], [290, 60, 190, 250, '#fbf8ea'], [610, 170, 70, 190, '#b86a4a'], [690, 200, 50, 160, '#3f6f8f'], [745, 150, 60, 210, '#d9b45a'], [815, 190, 44, 170, '#557a4a'], [870, 160, 80, 200, '#8a4a52'], [600, 360, 380, 14, '#6d5238']]) { x.fillStyle = k; x.fillRect(X, Y, w, h); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const wall = new THREE.Mesh(new THREE.PlaneGeometry(420, 210), new THREE.MeshBasicMaterial({ map: t, toneMapped: true })); wall.position.set(0, 70, -170); scene.add(wall); wall.material.color.setScalar(.82); }
const PH = '/core/assets/polyhaven/', tl = new THREE.TextureLoader();
const tex = async (f, s) => { const t = await tl.loadAsync(PH + f); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3.2, 3.2); t.anisotropy = 8; if (s) t.colorSpace = THREE.SRGBColorSpace; return t; };
{ const [m, n, r] = await Promise.all([tex('walnut_diff.jpg', 1), tex('walnut_nor.jpg'), tex('walnut_rough.jpg')]); const d = new THREE.Mesh(new THREE.PlaneGeometry(520, 360), new THREE.MeshStandardMaterial({ map: m, normalMap: n, roughnessMap: r, color: '#ffe9d2' })); d.rotation.x = -Math.PI / 2; d.position.z = -20; d.receiveShadow = true; scene.add(d); }
const key = new THREE.DirectionalLight('#fff3e4', 3.1); key.castShadow = true; key.shadow.mapSize.set(4096, 4096); key.shadow.bias = -.0004; key.shadow.normalBias = .03; key.shadow.radius = 4; Object.assign(key.shadow.camera, { near: 10, far: 320 }); scene.add(key, key.target);
const fill = new THREE.DirectionalLight('#cfe0ff', .5); fill.position.set(60, 40, -40); scene.add(fill); RectAreaLightUniformsLib.init();
scene.add(new THREE.HemisphereLight('#ffffff', '#e8d8c0', 1.15));
for (const [c, I, w, h, p, a] of [['#fff6ee', 5, 60, 40, [-50, 55, 55], [0, 4, 0]], ['#e4eeff', 8, 60, 30, [45, 45, -70], [0, 6, 0]]]) { const l = new THREE.RectAreaLight(c, I, w, h); l.position.set(...p); l.lookAt(...a); scene.add(l); }
try { const tea = (await new GLTFLoader().loadAsync(PH + 'tea_set_01/tea_set_01.gltf')).scene, keep = { tea_set_01_cup_small_01: [-52, -34, 2.4], tea_set_01_saucer_circular_04: [-52, -34, 0] }, dead = []; tea.traverse(o => { if (!o.name.startsWith('tea_set_01_')) return; const k = keep[o.name]; if (!k) dead.push(o); else { o.position.set(k[0] / 125, o.position.y + (o.name.includes('cup_small') ? .012 : 0), k[1] / 125); o.rotation.y = k[2]; } }); dead.forEach(o => o.parent.remove(o)); tea.scale.setScalar(125); tea.traverse(m => { if (m.isMesh) m.castShadow = m.receiveShadow = true; }); scene.add(tea); } catch (e) { console.warn('tea set skipped', e.message); }

// —— baseplate, road, town
const BX = -9, TX = 12.5, TZ = 6.5;
{ const bp = M(boxGeo(36, 22, .3, { big: true }), '#4d9a3e', { matte: true }); bp.position.set(BX, 0, -8.5); scene.add(bp);
  for (let i = -5; i < 7; i++) { scene.add(at(box(16, 9, PLATE, COL.dgray, { tile: true, matte: true }), i * 16, 0, TZ + .5)); for (let k = 0; k < 2; k++) scene.add(at(box(3, .5, .08, COL.white, { tile: true }), i * 16 - 5 + k * 8, PLATE, TZ + 4)); }
  for (const [x, z, h] of [[-23, -1, 3], [-20, -14, 4], [4.6, -3, 3], [2, -15, 4], [-25, -9, 3], [6.5, -9, 2]]) scene.add(at(tree(h), x, TOP, z));
  for (const [x, z, w, d, n, c] of [[-22, -16, 5, 4, 7, COL.brick], [-15.5, -16.5, 6, 4, 10, COL.sky], [-8, -16, 5, 4, 6, COL.yellow], [-2, -16.5, 6, 4, 8, COL.white], [4, -16.5, 4, 4, 5, COL.orange]]) scene.add(at(house(w, d, n, c), x, TOP, z)); }
{ const sg = new THREE.Group(); sg.add(at(cyl(.3, 5.2, COL.gray), 0, 0, 0), at(box(7.4, .5, 3.4, '#13804a', { tile: true }), 0, 4.6, 0)); const p = printed(7, 3, (x, w, h) => { x.strokeStyle = '#fff'; x.lineWidth = 9; x.strokeRect(8, 8, w - 16, h - 16); x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `${h * .6}px BHS`; x.fillText('세종 →', w / 2, h * .54); }); sg.add(at(p, 0, 6.3, .27)); sg.position.set(28, 0, -1); sg.rotation.y = -.12; scene.add(sg); }

// —— the navigator: a real phone on a stand
const phone = new THREE.Group(), PW = 19, PHH = 9.6; const scr = document.createElement('canvas'); scr.width = 1140; scr.height = 576; const sx = scr.getContext('2d'), st = new THREE.CanvasTexture(scr); st.colorSpace = THREE.SRGBColorSpace; st.anisotropy = 8;
{ const s = new THREE.Shape(), w = PW / 2 + .5, h = PHH / 2 + .5, r = 1.5; s.moveTo(-w + r, -h); s.lineTo(w - r, -h); s.quadraticCurveTo(w, -h, w, -h + r); s.lineTo(w, h - r); s.quadraticCurveTo(w, h, w - r, h); s.lineTo(-w + r, h); s.quadraticCurveTo(-w, h, -w, h - r); s.lineTo(-w, -h + r); s.quadraticCurveTo(-w, -h, -w + r, -h);
  const b = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: .8, bevelEnabled: true, bevelThickness: .15, bevelSize: .15, bevelSegments: 4, curveSegments: 16 }), new THREE.MeshPhysicalMaterial({ color: '#14161a', roughness: .3, metalness: .6, clearcoat: 1 })); b.position.z = -.95; b.castShadow = true;
  const scrM = new THREE.Mesh(new THREE.PlaneGeometry(PW, PHH), new THREE.MeshBasicMaterial({ map: st, toneMapped: false })); scrM.position.z = .03; const stand = new THREE.Mesh(new THREE.BoxGeometry(9, 1.2, 4), new THREE.MeshStandardMaterial({ color: '#d9d4c8', roughness: .6 })); stand.position.set(0, -PHH / 2 - .9, -.4); stand.castShadow = stand.receiveShadow = true; phone.add(b, scrM, stand); phone.position.set(12.5, PHH / 2 + 1.6, -13); phone.rotation.set(-.1, -.16, 0); scene.add(phone); }
function drawPhone(mode, t) {
  const g = sx, w = 1140, h = 576; g.fillStyle = '#eef0ea'; g.fillRect(0, 0, w, h); g.fillStyle = '#d7e8cc'; g.fillRect(0, 380, 330, 200); g.fillRect(820, 90, 340, 190); g.fillStyle = '#c4def0'; g.beginPath(); g.moveTo(0, 210); g.bezierCurveTo(300, 150, 500, 330, 1140, 250); g.lineTo(1140, 320); g.bezierCurveTo(520, 400, 300, 220, 0, 285); g.fill();
  g.strokeStyle = '#fff'; g.lineCap = 'round'; for (const [a, b, c, d, l] of [[120, 0, 220, 576, 18], [420, 0, 380, 576, 14], [700, 0, 800, 576, 18], [0, 470, 1140, 400, 20], [0, 120, 1140, 60, 14], [960, 0, 1000, 576, 12]]) { g.lineWidth = l; g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.stroke(); }
  const off = mode === 'off', home = mode === 'home', re = mode === 're', col = off ? '#e02a1f' : home ? '#13a05a' : '#2a6df0';
  g.strokeStyle = col; g.lineWidth = 22; g.setLineDash(off ? [4, 40] : []); g.beginPath(); g.moveTo(230, 470); g.bezierCurveTo(400, 440, 420, 250, 640, 260); g.bezierCurveTo(820, 268, 840, 180, 930, 170); g.stroke(); g.setLineDash([]);
  const dot = (x, y, c, r) => { g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y, r + 8, 0, 7); g.fill(); g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }; dot(230, 470, home ? '#13a05a' : '#2a6df0', 22 + (home ? 4 * Math.sin(t * 8) : 0)); if (!home) dot(930, 170, col, 18);
  g.textBaseline = 'middle'; g.textAlign = 'left'; g.fillStyle = off ? '#d5221a' : home ? '#0f7f47' : re ? '#23303a' : '#0f7f47'; g.beginPath(); g.roundRect(28, 28, w - 56, 150, 30); g.fill(); g.fillStyle = '#fff';
  if (mode === 'dark') { g.fillStyle = '#0c0e11'; g.fillRect(0, 0, w, h); return void (st.needsUpdate = true); }
  g.font = '86px BHS'; g.fillText(off ? '경로를 이탈했습니다' : home ? '목적지: 독립' : re ? '경로 재탐색 중' + '.'.repeat(1 + Math.floor(t * 4) % 3) : '목적지 세종', 210, 106); g.font = '92px BHS'; g.textAlign = 'center'; if (off) { g.beginPath(); g.moveTo(120, 58); g.lineTo(170, 148); g.lineTo(70, 148); g.closePath(); g.fill(); g.fillStyle = '#d5221a'; g.font = '66px BHS'; g.fillText('!', 120, 122); } else g.fillText(home ? '✓' : re ? '↻' : '↑', 120, 106);
  if (!off && !home && !re) { g.textAlign = 'right'; g.fillStyle = '#fff'; g.font = '66px BHS'; g.fillText('출발 전', w - 70, 108); }
  g.textAlign = 'left'; g.font = '46px BHS'; g.fillStyle = '#23303a'; g.fillText('서울', 262, 512); if (!home) { g.fillText('세종', 962, 214); }
  st.needsUpdate = true;
}

// —— actors
const bank = makeBank(), truck = makeTruck(), hand = makeHand(); scene.add(bank, truck, hand);
const BED = PLATE + 1.9 + .4, HB = bank.userData.H;
const pedal = new THREE.Group(); { pedal.add(at(box(2.2, .5, 1.5, COL.red, { tile: true }), 0, 0, 0), at(box(.5, .4, 2.2, COL.gray, { tile: true }), 0, 1.5, -.1)); const p = printed(2, 1.2, (x, w, h) => { x.fillStyle = '#fff'; x.font = `${h * .56}px BHS`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('독립', w / 2, h * .55); }, 100); pedal.add(at(p, 0, .75, .27)); } bank.userData.arms[1].add(pedal); pedal.position.set(0, -3.1, .5); pedal.rotation.z = Math.PI; 
const chips = [...Array(9)].map((_, i) => { const m = box(1 + i % 2, 1, PLATE, [COL.gray, COL.white, COL.lime, COL.cream][i % 4]); scene.add(m); return m; });
const st12 = t => Math.floor(t * 12 + 1e-6) / 12, arc = (a, b, u, h) => V(lerp(a.x, b.x, u), lerp(a.y, b.y, u) + h * 4 * u * (1 - u), lerp(a.z, b.z, u));
const home = V(BX, TOP, -1), onTruck = d => V(TX - 4.4 + d, BED + .0, TZ);
function chipsAt(u) { chips.forEach((m, i) => { m.visible = u > 0; if (u <= 0) return; const a = i * 2.4, v = 7 + 5 * hash(i), vx = Math.cos(a) * 5.5, vz = 2.5 + Math.abs(Math.sin(a)) * 5, g = 30; let y = TOP + 1 + v * u - g * u * u / 2, k = 1; const tf = (v + Math.sqrt(v * v + 2 * g)) / g; if (u > tf) { const w = u - tf, v2 = 4.2; y = TOP + Math.max(0, v2 * w - g * w * w / 2); k = 1 + .3 * Math.min(1, w); } m.position.set(BX + Math.cos(a) * 4 + vx * Math.min(u, tf) * k, Math.max(TOP, y), 2 + vz * Math.min(u, tf) * .5 * k); const r = Math.min(u, tf + .15); m.rotation.set(u > tf + .2 ? 0 : r * 9 * (hash(i + 3) - .5), r * 8, u > tf + .2 ? 0 : r * 7); }); }

function cam(pos, look, fov, focus, aper, span = 26) {
  camera.position.copy(pos); camera.fov = fov; camera.updateProjectionMatrix(); camera.lookAt(look); post.dof.focus = camera.position.distanceTo(focus || look); post.dof.aper = aper; post.dof.maxCoc = 18;
  key.target.position.copy(look); key.position.copy(look).add(V(-52, 96, 60)); key.target.updateMatrixWorld(); Object.assign(key.shadow.camera, { left: -span, right: span, top: span, bottom: -span }); key.shadow.camera.updateProjectionMatrix();
}
const wheelsTo = x => truck.userData.wheels.forEach(w => { w.rotation.z = -x / 1.65; });

function partA(t) {
  const q = st12(t), T = A; let d = 0, bounce = 0;   // d: truck travel
  const nudge = seg(q, T.go, T.go + .18, eo); d = nudge * 1.0; const zoom = Math.max(0, t - T.launch); d += zoom > 0 ? 26 * zoom * zoom + 1.2 * zoom : 0;
  if (q > T.drop) bounce = -.32 * Math.exp(-(q - T.drop) * 9) * Math.cos((q - T.drop) * 26);
  if (q > T.go) bounce += .16 * Math.exp(-(q - T.go) * 7) * Math.sin((q - T.go) * 30);
  truck.position.set(TX + d, PLATE + bounce, TZ); truck.rotation.z = zoom > 0 ? .03 * Math.exp(-zoom * 3) : 0; wheelsTo(d);
  truck.visible = t >= T.cutC || t < 0;
  // bank
  const ph = q < T.grab ? 0 : q < T.pop ? 1 : q < T.drop ? 2 : 3; bank.rotation.set(0, 0, 0); let look = [.1, 0], lid = 0, mouth = 'shut', arm = [.12, .12];
  if (ph <= 1) { bank.position.copy(home); if (ph === 1) { const n = Math.floor(q * 12); bank.position.x += (n % 2 ? .07 : -.07); bank.position.y += .05 * seg(q, T.grab, T.pop); } look = q < T.look ? [0, -.05] : q < T.shadow ? [.8, .25] : [0, .85]; lid = (q > .5 && q < .62) || (q > T.look - .1 && q < T.look) ? 1 : 0; if (ph === 1) { mouth = 'open'; arm = [.7, .7]; } }
  if (ph === 2) { const u = seg(q, T.pop, T.pop + .3, eo), v = seg(q, T.swing, T.drop, eio); const up = V(home.x, home.y + 5.5 * u, home.z); const p = arc(up, onTruck(0).add(V(0, 0, 0)), v, 3.2); if (v <= 0) p.y += .25 * Math.sin((q - T.pop) * 14) * Math.exp(-(q - T.pop) * 2); bank.position.copy(p); bank.rotation.z = .1 * Math.sin((q - T.pop) * 13) * (1 - v * .6); look = [Math.sin(q * 9) > 0 ? .5 : -.5, -.5]; mouth = q > T.a2 && q < T.a2 + .8 ? (Math.floor(q * 12) % 2 ? 'wide' : 'open') : 'open'; const f = Math.floor(q * 12) % 2; arm = [f ? 2.3 : 1.5, f ? 1.5 : 2.3]; }
  if (ph === 3) { bank.position.copy(onTruck(d)); bank.position.y += bounce + (zoom > 0 ? .1 * Math.abs(Math.sin(q * 38)) : 0); bank.rotation.z = truck.rotation.z + (zoom > 0 ? .13 * Math.min(1, zoom * 5) : 0) - (q > T.go && q < T.go + .5 ? .05 * Math.exp(-(q - T.go) * 6) * Math.cos((q - T.go) * 24) : 0); lid = q > T.drop && q < T.drop + .17 ? 1 : 0; look = q < T.go ? [.7, .55] : q < T.a5 ? [.1, 0] : q < T.a5 + .9 ? [0, .8] : [0, -.05]; mouth = q > T.go && q < T.go + .4 ? 'open' : zoom > 0 ? 'wide' : 'shut'; arm = zoom > 0 ? [2.6, 1.0] : [.25, .25]; }
  bank.face({ look, lid, mouth, arm }); pedal.visible = false;
  // hand
  const grabH = V(home.x - .1, home.y + HB + .3, home.z); hand.rotation.set(0, 0, 0);
  if (q < T.pop) { const u = seg(q, T.shadow, T.grab, eo); hand.position.copy(grabH).add(V(0, lerp(26, 0, u), 0)); hand.pose({ grab: q >= T.grab ? 1 : .15 * u }); }
  else if (q < T.drop) { hand.position.copy(bank.position).add(V(-.1, HB + .3, 0)); hand.rotation.z = bank.rotation.z * .5; hand.pose({ grab: 1 }); }
  else if (q < T.a3 - .06) { const u = seg(q, T.drop, T.a3 - .06, eo); hand.position.copy(onTruck(0)).add(V(0, HB + .3 + 3.2 * u, 0)); hand.pose({ grab: 1 - seg(q, T.drop, T.drop + .17) }); }
  else { const pt = q < T.a5 - .05 || q > T.launch - .1, k = q < T.a5; hand.position.copy(onTruck(0)).add(V(-1, HB + 3.4 + (pt ? .5 * Math.exp(-(q - T.a3) * 8) : .3 * Math.sin((q - T.a5) * 11)), 0)); hand.rotation.set(0, pt ? 1.57 : .5, 0); if (!pt) hand.rotation.z = .18 * Math.sin((q - T.a5) * 12); hand.pose(pt ? { point: 1 } : { grab: 0 }); if (zoom > 0) hand.position.x -= 0; }
  chipsAt(q - T.pop);
  const solo = t >= T.a4 && t < T.cutE; bank.visible = !solo; hand.visible = !solo; if (solo) truck.visible = false;
  drawPhone(t < .12 ? 'dark' : t >= T.a4 ? 'off' : 'start', t); phone.position.y = PHH / 2 + 1.6 + (t > T.a4 && t < T.a5 ? .0 : 0);
  // camera on ones
  if (t < T.cutB) { const u = seg(t, 0, T.cutB, ss), r = seg(t, T.look - .35, T.look + .1, eio); cam(V(lerp(3.4, .6, u), lerp(6.4, 5.8, u), lerp(32.5, 28.5, u)), V(lerp(1.8, .2, u), lerp(4.6, 4.9, u), -3), 34, V(lerp(12.5, BX, r), 5, lerp(-13, 2, r)), 420); }
  else if (t < T.cutC) { const u = seg(t, T.pop, T.pop + .45, eo), v = seg(t, T.pop + .4, T.cutC, eio), sh = t > T.pop ? .28 * Math.exp(-(t - T.pop) * 9) * Math.sin(t * 90) : 0; cam(V(BX + 1.5 + sh, 1.5 + .7 * u, 17.5 + .6 * u), V(BX + .3 + v * 3.2, 4.4 + 4.3 * u, 0), 40, V(BX, 6, 2), 300, 24); }
  else if (t >= T.a4 && t < T.cutE) { const u = seg(t, T.a4, T.cutE, ss); cam(V(lerp(9.6, 10.2, u), 6.9, lerp(17.5, 14.5, u)), V(12.4, 5.9, -13), 28, V(12.5, 6.2, -13), 300); }
  else { const u = seg(t, T.cutC, T.launch, ss), z = t > T.launch ? t - T.launch : 0, sh = t > T.drop && t < T.drop + .4 ? .3 * Math.exp(-(t - T.drop) * 10) * Math.sin(t * 80) : 0; cam(V(lerp(9.2, 10.4, u), 6.6 + sh, lerp(43, 40, u)), V(lerp(9.6, 10.4, u), 6.4 + sh, 4), 36, V(TX, 5, TZ + 3), 420, 36); }
}

function partB(t) {
  truck.visible = bank.visible = hand.visible = true;
  const q = st12(t), T = B; hand.position.set(0, 200, 0); chipsAt(-1);
  truck.position.set(TX + (1 - seg(t, 0, T.stop, eo)) * 22, PLATE, TZ); truck.rotation.z = 0; wheelsTo(truck.position.x);
  const u = seg(q, T.hop, T.land, x => x), from = onTruck(truck.position.x - TX); let look = [-.5, .1], lid = 0, mouth = 'shut', arm = [.25, .25], sq = 0;
  if (u <= 0) { bank.position.copy(from); if (q > T.hop - .17) bank.rotation.z = .07; else bank.rotation.z = 0; }
  else if (u < 1) { bank.position.copy(arc(from, home, u, 6.5)); bank.rotation.z = .16 * Math.sin(u * 6.28); arm = [2.2, 2.2]; mouth = 'wide'; look = [-.6, -.4]; }
  else { bank.position.copy(home); bank.rotation.z = 0; const k = q - T.land; bank.position.y += .12 * Math.exp(-k * 12) * Math.abs(Math.cos(k * 30)); look = [.05, 0]; lid = k < .17 || (q > T.k5 - .15 && q < T.k5) || (q > T.k6 + .2 && q < T.k6 + .35) ? 1 : 0; arm = [.35, .35]; const talk = (a, l) => q >= a && q < a + l; if (talk(T.k4, T.l4) || talk(T.k5, T.l5)) mouth = ['open', 'wide', 'shut', 'open', 'shut'][Math.floor(q * 12) % 5]; if (q > T.k5 + .1) arm = [.35, Math.min(2.5, 9 * (q - T.k5 - .1))]; if (q > T.k6) { look = [.85, .2]; arm = [.35, 2.42 + .2 * Math.sin((q - T.k6) * 7) * (q < T.wide + 1 ? 1 : 0)]; } if (q > T.wide) look = [0, .1]; }
  bank.face({ look, lid, mouth, arm }); pedal.visible = u >= 1 && q > T.k5 + .1;
  drawPhone(t >= T.k6 - .05 ? (t > T.off ? 'dark' : 'home') : 're', t);
  if (t < T.cut2) { const v = seg(t, 0, T.cut2, ss), sh = t > T.land ? .3 * Math.exp(-(t - T.land) * 10) * Math.sin(t * 80) : 0; cam(V(lerp(1.5, -2.5, v), 5.4 + sh, 31), V(lerp(2.2, -3.4, v), 5.8 + sh, 0), 36, V(lerp(TX, BX, seg(t, T.hop, T.land)), 5, 3), 360, 34); }
  else if (t < T.k6 - .1) { const v = seg(t, T.cut2, T.k6, ss); const w = seg(t, T.k5 - .35, T.k5 + .45, eio); cam(V(BX + lerp(3.6, 2.6, v) + .5 * w, lerp(4.4, 4.9, v), lerp(17.5, 15.2, v) + 1.5 * w), V(BX + .9 + 1.5 * w, 5.2 + .5 * w, 0), 34, V(BX, 5, 2.4), 320, 22); }
  else { const v = seg(t, T.wide, B.len, eio), r = seg(t, T.k6 - .1, T.k6 + .25, eio), s = (t - T.k6 + .1) / (T.wide - T.k6 + .1); const p0 = V(-4.2 + 2.2 * s, 6.5 + .3 * s, 28.8 - s), l0 = V(-2.4 + .4 * s, 5.6, -4),   // a slow drift, so the shot never stands still; bank and phone both stay in frame
    p1 = V(4, 38, 62), l1 = V(-1, 2, -3); cam(p0.lerp(p1, v), l0.lerp(l1, v), lerp(34, 32, v), V(lerp(BX, 3, r * (1 - v)), 5, lerp(2, -4, r * (1 - v))), lerp(170, 240, v), lerp(30, 50, v)); }
}
window.A = A; window.B = B; window.DUR = A.len + B.len; window.EV = [];
window.render = t => { t < A.len - 1e-6 ? partA(t) : partB(t - A.len); post.composer.render(); const gl = renderer.getContext(); gl.finish(); };
window.render(0); window.render(0); window.READY = true;
