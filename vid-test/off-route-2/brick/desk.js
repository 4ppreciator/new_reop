// The desk: part A (cold open) runs 0…A.len, part B (home again) runs A.len…A.len+B.len.
// To the right of the town stands a sweep of graph paper with the same road on it. The lorry drives onto it and the film goes on there;
// coming home it backs off the paper onto the wood. Subtitles are drawn by the film page.
import * as THREE from 'three';
import { makePost } from '/core/three/post.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { FXAAShader } from 'three/addons/shaders/FXAAShader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clamp, lerp, eio, eo, ss, mulberry, hash } from '/core/lib.js';
import { COL, PLATE, BRICK, box, cyl, M, at, boxGeo, abs, printed } from './bricks.js';
import { makeBank, makeTruck, makeHand, tree, house } from './actors.js';
import { tag, RED, INK } from './parts.js'; import { byName } from '../js/clock.js';
const A = { len: byName.open.len, ...byName.open.m }, B = { len: byName.home.len, ...byName.home.m };

await Promise.all(['GothicBk', 'GothicS'].map(f => document.fonts.load(`40px ${f}`, '한국은행세종강제이사₩0A')));
const Q = new URLSearchParams(location.search), SS = +(Q.get('ss') || 1), W = 1920, H = 1080;
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(SS); renderer.setSize(W, H); renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.02;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; document.getElementById('stage').appendChild(renderer.domElement);
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(30, W / H, .5, 1500);
const post = makePost(renderer, scene, camera, W, H, { ssaa: SS, ao: Q.get('ao') !== '0', aoRadius: 3, aoThickness: 3, aoAmt: .9 });
if (Q.get('fxaa') !== '0') { const fx = new ShaderPass(FXAAShader); fx.uniforms.resolution.value.set(1 / (W * SS), 1 / (H * SS)); post.composer.addPass(fx); }   // software GL: one sample per pixel plus FXAA instead of 4x supersampling
post.bloom.strength = .12; post.bloom.threshold = 1.35; post.vig.uniforms.amt.value = .34; post.vig.uniforms.warm.value = -.22; post.vig.uniforms.contrast.value = .26; post.vig.uniforms.sat.value = 1.1;
const seg = (t, a, b, ease = x => x) => ease(clamp((t - a) / (b - a))), V = (x, y, z) => new THREE.Vector3(x, y, z), TOP = .3, GR = { amt: .34, warm: -.22, contrast: .26, sat: 1.1 };
const grade = k => { const u = post.vig.uniforms; u.amt.value = GR.amt * k; u.warm.value = GR.warm * k; u.contrast.value = GR.contrast * k; u.sat.value = 1 + (GR.sat - 1) * k; post.dof.aoAmt = lerp(.3, .9, k); };   // the paper stage has no grade: it fades out on the way there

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
  for (let i = -5; i < 26; i++) { scene.add(at(box(16, 9, PLATE, '#1d1f24', { tile: true, matte: true }), i * 16, 0, TZ + .5)); for (const k of [-4, 4]) scene.add(at(box(4, .5, .1, COL.white, { tile: true, matte: true }), i * 16 + k, PLATE - .02, TZ + 4)); }
  for (const [x, z, h] of [[-23, -1, 3], [-20, -14, 4], [4.6, -3, 3], [2, -15, 4], [-25, -9, 3], [6.5, -9, 2]]) scene.add(at(tree(h), x, TOP, z));
  for (const [x, z, w, d, n, c] of [[-22, -16, 5, 4, 7, COL.brick], [-15.5, -16.5, 6, 4, 10, COL.sky], [-8, -16, 5, 4, 6, COL.yellow], [-2, -16.5, 6, 4, 8, COL.white], [4, -16.5, 4, 4, 5, COL.orange]]) scene.add(at(house(w, d, n, c), x, TOP, z)); }
{ const sg = new THREE.Group(); sg.add(at(cyl(.3, 7.4, COL.gray), 0, 0, 0), at(box(7.4, .5, 3.4, INK, { tile: true }), 0, 6.8, 0)); const p = printed(7, 3, (x, w, h) => { x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `${h * .66}px GothicBk`; x.fillText('세종 →', w / 2, h * .55); }); sg.add(at(p, 0, 8.5, .27)); sg.position.set(29, 0, -1); sg.rotation.y = -.12; scene.add(sg); }

// —— the navigator: a real phone on a stand
const phone = new THREE.Group(), PW = 19, PHH = 9.6; const scr = document.createElement('canvas'); scr.width = 1140; scr.height = 576; const sx = scr.getContext('2d'), st = new THREE.CanvasTexture(scr); st.colorSpace = THREE.SRGBColorSpace; st.anisotropy = 8;
{ const s = new THREE.Shape(), w = PW / 2 + .5, h = PHH / 2 + .5, r = 1.5; s.moveTo(-w + r, -h); s.lineTo(w - r, -h); s.quadraticCurveTo(w, -h, w, -h + r); s.lineTo(w, h - r); s.quadraticCurveTo(w, h, w - r, h); s.lineTo(-w + r, h); s.quadraticCurveTo(-w, h, -w, h - r); s.lineTo(-w, -h + r); s.quadraticCurveTo(-w, -h, -w + r, -h);
  const b = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: .8, bevelEnabled: true, bevelThickness: .15, bevelSize: .15, bevelSegments: 4, curveSegments: 16 }), new THREE.MeshPhysicalMaterial({ color: '#14161a', roughness: .3, metalness: .6, clearcoat: 1 })); b.position.z = -.95; b.castShadow = true;
  const scrM = new THREE.Mesh(new THREE.PlaneGeometry(PW, PHH), new THREE.MeshBasicMaterial({ map: st, toneMapped: false })); scrM.position.z = .03; const stand = new THREE.Mesh(new THREE.BoxGeometry(9, 1.2, 4), new THREE.MeshStandardMaterial({ color: '#d9d4c8', roughness: .6 })); stand.position.set(0, -PHH / 2 - .9, -.4); stand.castShadow = stand.receiveShadow = true; phone.add(b, scrM, stand); phone.position.set(12.5, PHH / 2 + 1.6, -13); phone.rotation.set(-.1, -.16, 0); scene.add(phone); }
// the navigator speaks Swiss: one typeface, one line, one signal colour
function drawPhone(mode, t) {
  const g = sx, w = 1140, h = 576, off = mode === 'off', home = mode === 'home', re = mode === 're', K = '#111111', R = '#E30613'; if (mode === 'dark') { g.fillStyle = '#0c0e11'; g.fillRect(0, 0, w, h); return void (st.needsUpdate = true); }
  const fg = off ? '#fff' : K; g.fillStyle = off ? R : '#EAE9E5'; g.fillRect(0, 0, w, h); g.fillStyle = off ? '#c80511' : '#D9D7D1'; for (let x = 95; x < w; x += 95) g.fillRect(x, 0, 2, h); for (let y = 96; y < h; y += 95) g.fillRect(0, y, w, 2);
  const T = (s, x, y, px, c = fg, al = 'left', f = 'GothicBk') => { g.font = `${px}px ${f}`; g.letterSpacing = -.02 * px + 'px'; g.textAlign = al; g.textBaseline = 'alphabetic'; g.fillStyle = c; g.fillText(s, x, y); g.letterSpacing = '0px'; };
  T(off ? '경로 이탈' : home ? '목적지 부근' : re ? '다시 탐색 중' : '목적지 세종', 44, 168, 150); g.fillStyle = fg; g.fillRect(48, 206, w - 96, 7);
  const P = [[150, 474], [390, 474], [560, 330], [980, 330]], path = () => { g.beginPath(); P.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); }; g.lineJoin = 'round'; g.lineCap = 'butt'; g.strokeStyle = off ? '#ffffff' : home ? '#BEBBB4' : K; g.lineWidth = 20; g.setLineDash(off || re ? [26, 20] : []); g.lineDashOffset = re ? t * 160 : 0; path(); g.stroke(); g.setLineDash([]);
  const dot = (x, y, c, r) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.fillStyle = off ? R : '#EAE9E5'; g.beginPath(); g.arc(x, y, r * .45, 0, 7); g.fill(); }; dot(...P[0], home ? R : fg, 30 + (home ? 5 * Math.sin(t * 8) : 0)); dot(...P[3], home ? '#BEBBB4' : fg, 26); T('서울', 60, 420, 58); T('세종', 1030, 424, 58, home ? '#8f8c85' : fg, 'center');
  if (!re && !home) T(off ? '아직 서울' : '출발 전', w - 48, 540, 58, fg, 'right'); if (home) T('운전 한국은행', 420, 540, 62, R); st.needsUpdate = true;
}

// —— the paper sweep: same grid, same road, same light as the stage of the film
const PX0 = 47, PITCH = 95 / 17, PZ = -13.5, sheetM = await (async () => {
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); x.fillStyle = '#ffffff'; x.fillRect(0, 0, 256, 256); x.fillStyle = '#ecebe7'; x.fillRect(0, 0, 2.6, 256); x.fillStyle = '#f5f4f2'; x.fillRect(0, 0, 256, 2.2); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 16;
  const col = new THREE.Color(Q.get('sheet') || '#EDECE8'), mk = (w, h) => { const q = t.clone(); q.repeat.set(w / PITCH, h / PITCH); return new THREE.MeshBasicMaterial({ map: q, color: col }); }, L = 420, D = 90, Hh = 62, sh = new THREE.ShadowMaterial({ color: '#26211c', opacity: .3 });
  for (const m of [mk(L, D), sh]) { const f = new THREE.Mesh(new THREE.PlaneGeometry(L, D), m); f.rotation.x = -Math.PI / 2; f.position.set(PX0 + L / 2, m === sh ? .05 : .03, PZ + D / 2); f.receiveShadow = m === sh; f.renderOrder = m === sh ? 2 : 1; scene.add(f); }
  for (const m of [mk(L, Hh), sh]) { const f = new THREE.Mesh(new THREE.PlaneGeometry(L, Hh), m); f.position.set(PX0 + L / 2, Hh / 2 + .03, PZ + (m === sh ? .02 : 0)); f.receiveShadow = m === sh; f.renderOrder = m === sh ? 2 : 1; scene.add(f); }
  const back = new THREE.Mesh(new THREE.BoxGeometry(L, Hh, .3), new THREE.MeshStandardMaterial({ color: '#cfccc4', roughness: .9 })); back.position.set(PX0 + L / 2, Hh / 2, PZ - .2); back.castShadow = true; scene.add(back); return col; })();

// —— actors
const bank = makeBank(), truck = makeTruck(), hand = makeHand(); scene.add(bank, truck, hand);
const BED = PLATE + 1.9 + .4, HB = bank.userData.H;
const pedal = new THREE.Group(); { pedal.add(at(box(2.5, .5, 1.7, COL.red, { tile: true }), 0, 1.3, 0), at(box(.5, .4, 1.8, COL.gray, { tile: true }), 0, -.45, -.1)); const p = printed(2.3, 1.38, (x, w, h) => { x.fillStyle = '#fff'; x.font = `${h * .62}px GothicBk`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('독립', w / 2, h * .55); }, 100); pedal.add(at(p, 0, 2.15, .27)); } bank.userData.arms[1].add(pedal); pedal.position.set(0, -3.1, .5); pedal.rotation.z = Math.PI;
// coming home: the bank's name is on the cab, and its red brake travels under its feet and becomes the foundation of the house
const LIFT = 2.7, slab = tag(11.6, 6.6, LIFT, RED, [['브레이크', .56, '#fff', 'GothicBk', .5, .5]], { tile: true, px: 90 }), own = tag(6.0, 1.3, 1.7, RED, [['한국은행', .84, '#fff']], { tile: true, px: 90 }); bank.add(at(slab, 0, -LIFT, 0)); truck.add(at(own, 6.5, truck.userData.roofAt[1], 1.5)); const driver = me => { slab.visible = own.visible = me; truck.userData.roof.forEach(o => { o.visible = !me; }); };
const chips = [...Array(9)].map((_, i) => { const m = box(1 + i % 2, 1, PLATE, [COL.gray, COL.white, COL.lime, COL.cream][i % 4]); scene.add(m); return m; });
const st12 = t => Math.floor(t * 12 + 1e-6) / 12, arc = (a, b, u, h) => V(lerp(a.x, b.x, u), lerp(a.y, b.y, u) + h * 4 * u * (1 - u), lerp(a.z, b.z, u));
const home = V(BX, TOP, -1), homeB = V(BX, TOP + LIFT, -1), onTruck = d => V(TX - 4.4 + d, BED + .0, TZ);
function chipsAt(u) { chips.forEach((m, i) => { m.visible = u > 0; if (u <= 0) return; const a = i * 2.4, v = 7 + 5 * hash(i), vx = Math.cos(a) * 5.5, vz = 2.5 + Math.abs(Math.sin(a)) * 5, g = 30; let y = TOP + 1 + v * u - g * u * u / 2, k = 1; const tf = (v + Math.sqrt(v * v + 2 * g)) / g; if (u > tf) { const w = u - tf, v2 = 4.2; y = TOP + Math.max(0, v2 * w - g * w * w / 2); k = 1 + .3 * Math.min(1, w); } m.position.set(BX + Math.cos(a) * 4 + vx * Math.min(u, tf) * k, Math.max(TOP, y), 2 + vz * Math.min(u, tf) * .5 * k); const r = Math.min(u, tf + .15); m.rotation.set(u > tf + .2 ? 0 : r * 9 * (hash(i + 3) - .5), r * 8, u > tf + .2 ? 0 : r * 7); }); }

// the stage of the film as a pitched camera: x of the lorry → position and target (the lens shift becomes a small tilt)
const paperEnd = x => [V(x - 26, 25, 57.5), V(x + 6, 3.4, 1.5), 33], paperBack = x => [V(x - 2, 15, 73.5), V(x - 2, 15 - 72 * Math.tan(5.52 * Math.PI / 180), 1.5), 25.1];
// inside one long exposure the lens shifts with the lorry, so the lorry stays sharp and the world streaks past it
const LOCK = { on: false, p: null }; function hold() { if (!LOCK.on) return; camera.updateMatrixWorld(); const q = V(truck.position.x, 5, TZ + 2).project(camera), p = [(q.x + 1) * W / 2, (1 - q.y) * H / 2]; if (!LOCK.p) LOCK.p = p; else { camera.setViewOffset(W, H, p[0] - LOCK.p[0], p[1] - LOCK.p[1], W, H); camera.updateProjectionMatrix(); } }
function cam(pos, look, fov, focus, aper, span = 26) {
  camera.clearViewOffset(); camera.position.copy(pos); camera.fov = fov; camera.updateProjectionMatrix(); camera.lookAt(look); hold(); post.dof.focus = camera.position.distanceTo(focus || look); post.dof.aper = aper; post.dof.maxCoc = 18;
  key.target.position.copy(look); key.position.copy(look).add(V(-52, 96, 60)); key.target.updateMatrixWorld(); Object.assign(key.shadow.camera, { left: -span, right: span, top: span, bottom: -span }); key.shadow.camera.updateProjectionMatrix();
}
const away = z => z > 0 ? 92 * (z / (A.len - A.launch)) ** 2.3 + 1.2 * z : 0, inbound = t => 96 * (1 - seg(t, 0, B.stop, eo));   // how far the lorry has gone, how far it still has to come
const wheelsTo = x => truck.userData.wheels.forEach(w => { w.rotation.z = -x / 1.65; });

function partA(t) {
  driver(false);
  const q = st12(t), T = A; let d = 0, bounce = 0;   // d: truck travel
  const nudge = seg(q, T.go, T.go + .18, eo); d = nudge * 1.0; const zoom = Math.max(0, t - T.launch); const Z = zoom / (T.len - T.launch); d += away(zoom); grade(1 - ss(clamp((Z - .25) / .75)));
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
  else { const u = seg(t, T.cutC, T.launch, ss), z = t > T.launch ? t - T.launch : 0, sh = t > T.drop && t < T.drop + .4 ? .3 * Math.exp(-(t - T.drop) * 10) * Math.sin(t * 80) : 0;
    if (!(z > 0)) return cam(V(lerp(9.2, 10.4, u), 6.6 + sh, lerp(43, 40, u)), V(lerp(9.6, 10.4, u), 6.4 + sh, 4), 36, V(TX, 5, TZ + 3), 420, 36);
    // the camera runs with the lorry: it falls behind a little, catches up, and arrives in the first view of the paper stage
    const x = TX + d, Z = z / (T.len - T.launch), k = clamp(Z ** 1.7), lag = 6 * Math.sin(Math.PI * Z), [p, l, f] = paperEnd(x); cam(V(lerp(x - 2.1 - lag, p.x - lag, k), lerp(6.6, p.y, k), lerp(40, p.z, k)), V(lerp(x - 2.1 - lag, l.x - lag, k), lerp(6.4, l.y, k), lerp(4, l.z, k)), lerp(36, f, k), V(x, 5, TZ + 3), 420 * (1 - k), lerp(36, 46, k)); }
}

function partB(t) {
  driver(true);
  truck.visible = bank.visible = hand.visible = true;
  const q = st12(t), T = B; hand.position.set(0, 200, 0); chipsAt(-1);
  const inn = inbound(t); truck.position.set(TX + inn, PLATE, TZ); truck.rotation.z = t < T.stop ? 0 : .03 * Math.exp(-(t - T.stop) * 8) * Math.cos((t - T.stop) * 24); grade(1); wheelsTo(truck.position.x);
  const u = seg(q, T.hop, T.land, x => x), from = onTruck(truck.position.x - TX).add(V(0, LIFT, 0)); let look = [-.5, .1], lid = 0, mouth = 'shut', arm = [.25, .25], sq = 0;
  if (u <= 0) { bank.position.copy(from); if (q > T.hop - .17) bank.rotation.z = .07; else { bank.rotation.z = 0; if (q < T.stop) { look = [-.8, .1]; mouth = 'open'; arm = [2.4 + .3 * (Math.floor(q * 12) % 2), 1.0]; } } }
  else if (u < 1) { bank.position.copy(arc(from, homeB, u, 4.4)); bank.rotation.z = .16 * Math.sin(u * 6.28); arm = [2.2, 2.2]; mouth = 'wide'; look = [-.6, -.4]; }
  else { bank.position.copy(homeB); bank.rotation.z = 0; const k = q - T.land; bank.position.y += .12 * Math.exp(-k * 12) * Math.abs(Math.cos(k * 30)); look = [.05, 0]; lid = k < .17 || (q > T.k5 - .15 && q < T.k5) || (q > T.k6 + .2 && q < T.k6 + .35) ? 1 : 0; arm = [.35, .35]; const talk = (a, l) => q >= a && q < a + l; if (talk(T.k4, T.l4) || talk(T.k5, T.l5)) mouth = ['open', 'wide', 'shut', 'open', 'shut'][Math.floor(q * 12) % 5]; if (q > T.k5 + .1) arm = [.35, Math.min(2.5, 9 * (q - T.k5 - .1))]; if (q > T.k6) { look = [.85, .2]; arm = [.35, 2.42 + .2 * Math.sin((q - T.k6) * 7) * (q < T.wide + 1 ? 1 : 0)]; } if (q > T.wide) look = [0, .1]; }
  bank.face({ look, lid, mouth, arm }); pedal.visible = u >= 1 && q > T.k5 + .1;
  drawPhone(t >= T.k6 - .05 ? (t > T.off ? 'dark' : 'home') : 're', t);
  if (t < T.cut2) { const v = seg(t, 0, T.cut2, ss), sh = t > T.land ? .3 * Math.exp(-(t - T.land) * 10) * Math.sin(t * 80) : 0; const k = 1 - ss(clamp(t / (T.stop + .08))), inn = truck.position.x - TX, [p, l, f] = paperBack(truck.position.x), c0 = V(lerp(1.5, -2.5, v) + inn, 6.8 + sh, 35.5), l0 = V(lerp(2.2, -3.4, v) + inn, 7.2 + sh, 0); cam(c0.lerp(p, k), l0.lerp(l, k), lerp(36, f, k), V(lerp(truck.position.x, BX, seg(t, T.hop, T.land)), 5, 3), 360 * (1 - k), lerp(34, 46, k)); grade(1 - k); }
  else if (t < T.k6 - .1) { const v = seg(t, T.cut2, T.k6, ss); const w = seg(t, T.k5 - .35, T.k5 + .45, eio); cam(V(BX + lerp(3.6, 2.6, v) + .5 * w, lerp(4.4, 4.9, v) + LIFT, lerp(17.5, 15.2, v) + 1.5 * w), V(BX + .9 + 1.5 * w, 5.2 + .5 * w + LIFT, 0), 34, V(BX, 5 + LIFT, 2.4), 320, 22); }
  else { const v = seg(t, T.wide, T.wide + 1.35, eio), r = seg(t, T.k6 - .1, T.k6 + .25, eio), s = (t - T.k6 + .1) / (T.wide - T.k6 + .1); const p0 = V(-4.2 + 2.2 * s, 7.3 + .3 * s, 29.6 - s), l0 = V(-2.4 + .4 * s, 6.5, -4),   // a slow drift, so the shot never stands still; bank and phone both stay in frame
    p1 = V(4, 38, 62), l1 = V(-1, 2, -3); cam(p0.lerp(p1, v), l0.lerp(l1, v), lerp(34, 32, v), V(lerp(BX, 3, r * (1 - v)), 5, lerp(2, -4, r * (1 - v))), lerp(170, 240, v), lerp(30, 50, v));
    const o = t - T.off + .1; if (o > 0) { const k = clamp(o / (B.len - T.off + .1)) ** 2, [p, l, f] = paperBack(112), c1 = camera.position.clone(), t1 = l0.clone(); cam(c1.lerp(p, k), t1.lerp(l, k), lerp(32, f, k), V(lerp(3, 112, k), 4, 0), 240 * (1 - k), 50); grade(1 - ss(k)); } }
}
window.A = A; window.B = B; window.DUR = A.len + B.len; window.EV = [];
const draw = t => { t < A.len - 1e-6 ? partA(t) : partB(t - A.len); post.composer.render(); renderer.getContext().finish(); };
// where the camera runs with the lorry, one frame is the mean of many moments (half a frame long)
const acc = document.createElement('canvas'); acc.width = W; acc.height = H; acc.style.cssText = 'position:absolute;left:0;top:0;display:none'; document.getElementById('stage').appendChild(acc); const ax = acc.getContext('2d', { alpha: false }), EXP = .5 / 24;
const moments = t => { const v = t - A.len, px = 36 * (v < -1e-6 ? away(t - A.launch + EXP) - away(t - A.launch) : v < B.stop ? inbound(v) - inbound(v + EXP) : 0); return px < 8 ? 1 : Math.min(24, Math.max(4, Math.ceil(px / 8))); };
window.render = t => { const n = moments(t); acc.style.display = n > 1 ? 'block' : 'none'; LOCK.p = null; if (n < 2) return draw(t); LOCK.on = true; for (let i = 0; i < n; i++) { draw(t + i / n * EXP); ax.globalAlpha = 1 / (i + 1); ax.drawImage(renderer.domElement, 0, 0, W, H); } LOCK.on = false; };
window.render(0); window.render(0); window.READY = true;
