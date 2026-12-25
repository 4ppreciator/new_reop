// The renderer. paper(): bricks + soft shadows on a transparent ground, laid over the 2D paper by the film page. desk(): the walnut desk with real depth of field.
import * as THREE from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { apply, W, H } from '../js/cam.js';
export const Q = new URLSearchParams(location.search);
export const renderer = new THREE.WebGLRenderer({ antialias: false, alpha: true, premultipliedAlpha: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H); renderer.setClearColor(0, 0); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.NoToneMapping;
document.getElementById('stage').appendChild(renderer.domElement); renderer.domElement.id = 'gl';
export const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(30, W / H, 2, 900);
const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(), .035).texture; scene.environmentIntensity = +(Q.get('env') || .5);
export const key = new THREE.DirectionalLight('#fff4e6', +(Q.get('key') || 3.8)); key.castShadow = true; const SM = +(Q.get('sm') || 2048); key.shadow.mapSize.set(SM, SM); key.shadow.bias = -.0005; key.shadow.normalBias = .035; key.shadow.radius = +(Q.get('sr') || 5); Object.assign(key.shadow.camera, { near: 10, far: 260 }); scene.add(key, key.target);
export const hemi = new THREE.HemisphereLight('#ffffff', '#e9e2d6', +(Q.get('hemi') || .45)); scene.add(hemi);
export const LIGHT = new THREE.Vector3(-46, 88, 62);
export function aim(x, y, z, span, L = LIGHT) { key.target.position.set(x, y, z); key.position.copy(key.target.position).add(L); key.target.updateMatrixWorld(); const c = key.shadow.camera; Object.assign(c, { left: -span, right: span, top: span, bottom: -span }); c.updateProjectionMatrix(); }

// shadow catchers: floor and wall of the paper stage
const cat = new THREE.ShadowMaterial({ color: '#26211c', opacity: .34 }); export const floor = new THREE.Mesh(new THREE.PlaneGeometry(900, 200), cat), wall = new THREE.Mesh(new THREE.PlaneGeometry(900, 120), cat);
floor.rotation.x = -Math.PI / 2; floor.receiveShadow = wall.receiveShadow = true; export const WALL = -15; floor.position.set(0, 0, WALL + 100); wall.position.set(0, 60, WALL); scene.add(floor, wall);

const mask = new THREE.Mesh(new THREE.PlaneGeometry(900, 200), new THREE.MeshBasicMaterial({ colorWrite: false })); mask.rotation.x = -Math.PI / 2; mask.position.set(0, -.02, WALL + 100); mask.renderOrder = -10; scene.add(mask); export { mask };

const rt = new THREE.WebGLRenderTarget(W, H, { samples: +(Q.get('msaa') || 4), type: THREE.HalfFloatType });
const AK = +(Q.get('ak') || .5), ao = new GTAOPass(scene, camera, W * AK, H * AK); ao.output = GTAOPass.OUTPUT.Off;
ao.updateGtaoMaterial({ radius: 1.8, distanceExponent: 1.2, thickness: 1.8, scale: 2.2, distanceFallOff: .6, samples: +(Q.get('as') || 16) }); ao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 6, rings: 2, samples: 16 });
// contact shadows: the scene seen from under the floor, depth only, blurred twice
const CS = 512, cTop = new THREE.WebGLRenderTarget(CS, CS), cBlur = cTop.clone(), cCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 2.4); cCam.rotation.x = Math.PI / 2;
const cMat = new THREE.ShaderMaterial({ uniforms: { far: { value: 2.4 } }, vertexShader: 'varying float d; void main(){ vec4 v = modelViewMatrix * vec4(position,1.); d = -v.z; gl_Position = projectionMatrix * v; }', fragmentShader: 'varying float d; uniform float far; void main(){ gl_FragColor = vec4(0.,0.,0., pow(1. - clamp(d / far, 0., 1.), 1.6)); }', side: THREE.DoubleSide, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.MaxEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor });
const bl = new THREE.ShaderMaterial({ uniforms: { t: { value: null }, d: { value: new THREE.Vector2() } }, vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: 'varying vec2 u; uniform sampler2D t; uniform vec2 d; void main(){ float s = 0., w = 0.; for (int i = -7; i <= 7; i++) { float k = exp(-float(i*i) / 18.); s += texture2D(t, u + d * float(i)).a * k; w += k; } gl_FragColor = vec4(0., 0., 0., s / w); }', depthTest: false, depthWrite: false, blending: THREE.NoBlending });
const cPlane = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: cTop.texture, color: '#1d1813', transparent: true, opacity: .62, depthWrite: false, toneMapped: false })); cPlane.rotation.x = -Math.PI / 2; cPlane.scale.y = -1; cPlane.renderOrder = -1; scene.add(cPlane);
const fsq = new FullScreenQuad(bl);
function contact(x, z, span) {
  cCam.left = -span; cCam.right = span; cCam.top = span; cCam.bottom = -span; cCam.position.set(x, 0, z); cCam.updateProjectionMatrix(); cPlane.position.set(x, .012, z); cPlane.scale.set(span * 2, -span * 2, 1);
  const hid = [floor, wall, cPlane, mask].map(m => { const v = m.visible; m.visible = false; return v; }), sh = renderer.shadowMap.autoUpdate; renderer.shadowMap.autoUpdate = false; const bg = scene.background, en = scene.environment; scene.overrideMaterial = cMat;
  renderer.setRenderTarget(cTop); renderer.setClearColor(0, 0); renderer.clear(); renderer.render(scene, cCam); scene.overrideMaterial = null; renderer.shadowMap.autoUpdate = sh; [floor, wall, cPlane, mask].forEach((m, i) => { m.visible = hid[i]; });
  const r = .5 / (span * 2) * 1.0; for (const [a, b, dx, dy] of [[cTop, cBlur, r * .55, 0], [cBlur, cTop, 0, r * .55], [cTop, cBlur, r * .22, 0], [cBlur, cTop, 0, r * .22]]) { bl.uniforms.t.value = a.texture; bl.uniforms.d.value.set(dx, dy); renderer.setRenderTarget(b); fsq.material = bl; fsq.render(renderer); }
}
const fin = new THREE.ShaderMaterial({ uniforms: { t: { value: rt.texture }, ao: { value: null }, amt: { value: .74 }, expo: { value: +(Q.get('expo') || 1.0) }, drain: { value: 0 }, flash: { value: 0 } }, vertexShader: bl.vertexShader, depthTest: false, depthWrite: false, blending: THREE.NoBlending, fragmentShader: `
  varying vec2 u; uniform sampler2D t, ao; uniform float amt, expo, drain, flash;
  vec3 neutral(vec3 c){ const float S = .8 - .04, D = .15; float x = min(c.r, min(c.g, c.b)), o = x < .08 ? x - 6.25 * x * x : .04; c -= o; float p = max(c.r, max(c.g, c.b)); if (p < S) return c; float d = 1. - S, n = 1. - d * d / (p + d - S); c *= n / p; float g = 1. - 1. / (D * (p - n) + 1.); return mix(c, vec3(n), g); }
  vec3 oetf(vec3 c){ return mix(1.055 * pow(max(c, 0.), vec3(1. / 2.4)) - .055, c * 12.92, step(c, vec3(.0031308))); }
  void main(){ vec4 c = texture2D(t, u); vec3 k = c.a > .001 ? c.rgb / c.a : vec3(0.); k *= mix(1., pow(texture2D(ao, u).r, 1.5), amt); k = oetf(neutral(k * expo));
    if (drain > 0.) { float l = dot(k, vec3(.299, .587, .114)), r = smoothstep(.12, .3, k.r - max(k.g, k.b) - .35 * abs(k.g - k.b)); k = mix(k, mix(vec3(l), k, r), drain); }
    gl_FragColor = vec4(k * c.a, c.a); }` });
export const grade = fin.uniforms;
const noao = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); noao.needsUpdate = true;
const K0 = key.intensity, E0 = scene.environmentIntensity, H0 = hemi.intensity;
export function paper(cam, { x = cam.p[0], z = 0, span = 34, cspan = 40, y = 4, kI = 1, eI = 1, hI = 1, L } = {}) {
  if (!Q.get('lab')) { key.intensity = K0 * kI; scene.environmentIntensity = E0 * eI; hemi.intensity = H0 * hI; }
  apply(camera, cam); aim(x, y, z, span, L ? new THREE.Vector3(...L) : LIGHT); if (Q.get('contact') !== '0') contact(x, z, cspan);
  renderer.setRenderTarget(rt); renderer.setClearColor(0, 0); renderer.clear(); renderer.render(scene, camera);
  if (Q.get('ao') !== '0') { const v = [floor, wall, cPlane, mask].map(m => m.visible); for (const m of [floor, wall, cPlane, mask]) m.visible = false; ao.render(renderer, null, null); [floor, wall, cPlane, mask].forEach((m, i) => { m.visible = v[i]; }); fin.uniforms.ao.value = ao.pdRenderTarget.texture; } else fin.uniforms.ao.value = noao;
  renderer.setRenderTarget(null); renderer.setClearColor(0, 0); renderer.clear(); fsq.material = fin; fsq.render(renderer);
}
export const AO = ao;
export const done = () => renderer.getContext().finish();
