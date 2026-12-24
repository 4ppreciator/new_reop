// S7b · 2019. A name seal, the thing a Korean bank account used to need, cast in clear glass: it comes down once and leaves its mark in light.
import * as THREE from 'three';
import { clamp, seg, ss, eio, eo, ei, lerp } from '/core/lib.js';
import { makePost } from '../engines/brick/post.js';
import { makeStudio } from '../engines/glass/studio.js';
import { loadFonts } from '../dot.js';
import { K, at } from '../timeline.js';
const W = 1920, H = 930, SS = 1.5, B = n => at('S7', n), T0 = K.glass, HIT = B(10), LIFT = B(12.4);
const GA = new THREE.Color('#ffb52e'), GB = new THREE.Color('#ff6a5c'), V = (x, y, z) => new THREE.Vector3(x, y, z);
let R, scene, cam, post, studio, seal, guide, mark, core;
const glass = o => new THREE.MeshPhysicalMaterial(Object.assign({ color: '#ffffff', metalness: 0, roughness: .012, transmission: 1, thickness: 7, ior: 1.5, dispersion: 6, attenuationColor: new THREE.Color('#f3f8fb'), attenuationDistance: 200, specularIntensity: 1, envMapIntensity: 1.35, side: THREE.DoubleSide }, o));
const metal = (c, r) => new THREE.MeshPhysicalMaterial({ color: c, metalness: 1, roughness: r, envMapIntensity: 1.5 });
function smooth(p, n) { const c = new THREE.CatmullRomCurve3(p.map(([x, y]) => V(x, y, 0)), false, 'catmullrom', .3); return c.getPoints(n).map(q => new THREE.Vector2(Math.max(0, q.x), q.y)); }
function light() {   // light that runs along uv.x of the coil
  const U = { uH: { value: -1 }, uA: { value: GA }, uB: { value: GB }, uI: { value: 0 } }, m = new THREE.MeshPhysicalMaterial({ color: '#1b1712', roughness: .1, clearcoat: 1, emissive: '#ffffff' });
  m.onBeforeCompile = s => { Object.assign(s.uniforms, U); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vL;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvL = uv.x;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vL; uniform float uH, uI; uniform vec3 uA, uB;').replace('#include <emissivemap_fragment>', 'float d_ = uH - vL; float k_ = d_ < 0. ? exp(d_*40.) : exp(-d_*2.2); totalEmissiveRadiance = (mix(uA, uB, clamp(d_*1.2,0.,1.))*k_*5. + vec3(exp(-d_*d_*900.))*4. + uA*.05)*uI;'); };
  m.userData.U = U; return m;
}
function markTex() { const c = document.createElement('canvas'); c.width = c.height = 1024; const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, 1024, 1024); g.strokeStyle = g.fillStyle = '#fff'; g.lineWidth = 34; g.beginPath(); g.arc(512, 512, 452, 0, 7); g.stroke(); g.font = '430px BlackHan'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('국', 512, 318); g.fillText('민', 512, 716); const t = new THREE.CanvasTexture(c); t.anisotropy = 8; return t; }
export async function init() {
  await loadFonts(['BlackHan', 'NotoKR']);
  R = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true }); R.setPixelRatio(SS); R.setSize(W, H); R.toneMapping = THREE.NeutralToneMapping; R.toneMappingExposure = 1.12;
  scene = new THREE.Scene(); cam = new THREE.PerspectiveCamera(26, W / H, 1, 3000); post = makePost(R, scene, cam, W, H, { ssaa: SS, ao: false }); post.bloom.strength = .34; post.bloom.threshold = 1.05; post.bloom.radius = .5; post.vig.uniforms.amt.value = .3; post.vig.uniforms.contrast.value = .12;
  studio = makeStudio(R, scene); studio.U.uA.value = GA; studio.U.uB.value = GB; studio.U.uRes.value.set(W * SS, H * SS);
  seal = new THREE.Group(); const body = new THREE.Mesh(new THREE.LatheGeometry(smooth([[0, 0], [8.2, 0], [9, .7], [9.1, 6], [9, 30], [8.3, 40], [7.6, 45], [8.2, 50], [7.6, 55.4], [4.8, 59], [0, 60]], 150), 140), glass()); seal.add(body);
  core = new THREE.Group(); const gold = metal('#e6b04c', .2), rod = new THREE.Mesh(new THREE.CylinderGeometry(.8, .8, 34, 32), gold); rod.position.y = 25; core.add(rod);
  for (const [y, r] of [[8.6, 5.6], [41.4, 4.6]]) { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 1.1, 72), metal('#c9cdd2', .22)); m.position.y = y; core.add(m); const q = new THREE.Mesh(new THREE.TorusGeometry(r, .32, 16, 90), gold); q.rotation.x = Math.PI / 2; q.position.y = y + .5; core.add(q); }
  { const n = 260, p = []; for (let i = 0; i <= n; i++) { const u = i / n, a = u * Math.PI * 2 * 6.5; p.push(V(Math.cos(a) * 3.7, 40 - 30.5 * u, Math.sin(a) * 3.7)); } guide = light(); core.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p), 420, .52, 14), guide)); }
  { const m = new THREE.Mesh(new THREE.CylinderGeometry(6.6, 6.6, .8, 80), new THREE.MeshPhysicalMaterial({ color: '#171b20', roughness: .35, metalness: .4, clearcoat: .8 })); m.position.y = 3.4; core.add(m); for (let i = 0; i < 8; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(2.6, .3, 1), gold); b.position.set(Math.cos(i * .785) * 4.6, 3.9, Math.sin(i * .785) * 4.6); b.rotation.y = -i * .785; core.add(b); } } seal.add(core); scene.add(seal);
  mark = new THREE.Mesh(new THREE.PlaneGeometry(18.4, 18.4), new THREE.MeshBasicMaterial({ map: markTex(), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, color: '#000000' })); mark.rotation.x = -Math.PI / 2; mark.rotation.z = -.24; mark.position.y = .06; scene.add(mark);
}
export function draw(g, t) {
  const d = t - HIT, down = ei(seg(t, B(9.1), HIT)), up = eo(seg(t, LIFT, B(15))), y = lerp(lerp(24 + 1.2 * Math.sin(t * 2.4), 0, down), 33, up), hit = d >= 0 && d < .3 ? Math.exp(-d * 16) * Math.cos(d * 80) : 0;
  seal.position.set(0, y, 0); seal.rotation.set(.16 * (1 - down) + .10 * up, t * .5, -.20 * (1 - down) - .13 * up);
  const u = seg(t, T0, K.neon), az = lerp(-.62, -.18, eio(u)), el = lerp(.10, .40, eio(seg(t, HIT, K.neon))), D = lerp(188, 166, eio(u)), aim = V(27, lerp(27, 23, u) + hit * .7, 0);
  cam.position.set(aim.x + D * Math.sin(az) * Math.cos(el), aim.y + D * Math.sin(el), aim.z + D * Math.cos(az) * Math.cos(el)); cam.lookAt(aim); cam.updateMatrixWorld(); scene.updateMatrixWorld();
  const sw = t < B(10) ? lerp(-1.1, 1.1, seg(t, T0 - .1, B(10))) : lerp(1.1, -1.1, seg(t, B(11.6), B(14.4)));
  studio.updateEnv({ left: 1.25, right: 1.1, top: .9, front: 0, back: 1.2, key: .25, sweep: { I: Math.abs(sw) < 1.09 ? 9 : 0, az: az + Math.PI, x: sw, tilt: .18 }, aura: { I: d >= 0 ? .16 * Math.exp(-d * 1.4) : 0, col: GA } });
  scene.backgroundIntensity = .85; const U = studio.U; U.uBgI.value = .85; U.uTime.value = t * .6; U.uSpot.value = .1 + (d >= 0 ? .3 * Math.exp(-d * 2) : 0); U.uC.value[0].set(0, 0, 17 + y * .3, .16 + (d >= 0 ? .42 * Math.exp(-d * 2.6) : 0)); U.uC.value[1].set(0, 0, 1, 0); U.uC.value[2].set(0, 0, 1, 0);
  for (const w of U.uWave.value) w.set(0, 0, 0, 0); [0, 1 / 6, 1 / 3, 2 / 3, 1].forEach((o, i) => { const q = d - o; if (q > 0) U.uWave.value[i].set(0, 0, 9 + 62 * q, (i ? .35 : .8) * Math.exp(-q / .55)); });
  guide.userData.U.uI.value = t < HIT - .34 ? .5 : 1; guide.userData.U.uH.value = t < HIT ? lerp(-.1, 1.05, ei(seg(t, HIT - .36, HIT))) : 1.05 + d * .7;
  const m = d < 0 ? 0 : (1.4 + 3.2 * Math.exp(-d * 5)); mark.material.color.copy(GA).lerp(new THREE.Color('#fff3d0'), .25).multiplyScalar(m);
  studio.reflect(cam); post.dof.focus = cam.position.distanceTo(V(0, y * .4 + 12, 0)); post.dof.aper = 700; post.dof.maxCoc = 12; post.composer.render();
  g.imageSmoothingQuality = 'high'; g.drawImage(R.domElement, 0, 0, W, H);
  // the name, thin and wide
  const k = eo(seg(t, T0 - .05, T0 + .32)); g.save(); g.font = '300 118px NotoKR'; g.textBaseline = 'alphabetic'; g.letterSpacing = lerp(34, 14, k) + 'px'; const x = 1010, yy = 420, w = g.measureText('국민인증서').width; g.globalAlpha = k; g.fillStyle = '#eef1f4'; g.fillText('국민인증서', x, yy);
  const gl = seg(t, HIT - .02, HIT + .55); if (gl > 0 && gl < 1) { const c = lerp(x - 160, x + w + 160, gl), q = g.createLinearGradient(c - 110, 0, c + 110, 60); q.addColorStop(0, 'rgba(255,190,70,0)'); q.addColorStop(.5, 'rgba(255,214,120,1)'); q.addColorStop(1, 'rgba(255,190,70,0)'); g.fillStyle = q; g.fillText('국민인증서', x, yy); } g.restore();
}
