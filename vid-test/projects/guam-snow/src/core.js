import * as T from 'three';
import * as opentype from 'opentype';
export { T };
export const FPS = 30, PRE = 5, W = 1920, H = 1080;
// ---------- math ----------
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const lin = (a, b, x) => clamp((x - a) / (b - a));
export const eOut = (t, p = 3) => 1 - Math.pow(1 - clamp(t), p);
export const eIn = (t, p = 3) => Math.pow(clamp(t), p);
export const eIO = (t, p = 3) => { t = clamp(t); return t < .5 ? .5 * Math.pow(2 * t, p) : 1 - .5 * Math.pow(2 - 2 * t, p); };
export const expo = t => t <= 0 ? 0 : t >= 1 ? 1 : 1 - Math.pow(2, -10 * t);
// closed-form damped spring 0 -> 1, t in seconds
export const spring = (t, f = 2.2, z = .42) => { if (t <= 0) return 0; const w = f * 2 * Math.PI, d = w * Math.sqrt(1 - z * z); return 1 - Math.exp(-z * w * t) * (Math.cos(d * t) + z * w / d * Math.sin(d * t)); };
export const hash = (n, k = 0) => { const x = Math.sin(n * 127.1 + k * 311.7 + 17.13) * 43758.5453; return x - Math.floor(x); };
export const noise1 = x => { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return lerp(hash(i), hash(i + 1), u) * 2 - 1; };
export const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
// Catmull keyframes: keys [[t, [x,y,z...]], ...] with ease through every key
export function keys(ks, t) {
  if (t <= ks[0][0]) return ks[0][1].slice();
  const n = ks.length; if (t >= ks[n - 1][0]) return ks[n - 1][1].slice();
  let i = 0; while (t > ks[i + 1][0]) i++;
  const [t1, p1] = ks[i], [t2, p2] = ks[i + 1], [t0, p0] = ks[i - 1] || [2 * t1 - t2, p1], [t3, p3] = ks[i + 2] || [2 * t2 - t1, p2];
  const u = (t - t1) / (t2 - t1), d = t2 - t1;
  return p1.map((a, j) => {
    const m1 = i === 0 ? 0 : (p2[j] - p0[j]) / (t2 - t0) * d, m2 = i + 2 >= n ? 0 : (p3[j] - p1[j]) / (t3 - t1) * d, u2 = u * u, u3 = u2 * u;
    return (2 * u3 - 3 * u2 + 1) * a + (u3 - 2 * u2 + u) * m1 + (-2 * u3 + 3 * u2) * p2[j] + (u3 - u2) * m2;
  });
}
// ---------- song ----------
export const song = await (await fetch('/m/song.json')).json();
const B = song.beats;
export const beatIdx = s => { if (s < B[0]) return (s - B[0]) / .5345; let i = 0; while (i < B.length - 1 && s >= B[i + 1]) i++; return i + (i < B.length - 1 ? (s - B[i]) / (B[i + 1] - B[i]) : 0); };
export const beatTime = k => k < 0 ? B[0] + k * .5345 : B[Math.min(B.length - 1, Math.floor(k))] + (k % 1) * .5345;
export const nearBeat = s => { let b = B[0]; for (const x of B) if (Math.abs(x - s) < Math.abs(b - s)) b = x; return b; };
export const pulse = (s, dec = 5, div = 1) => { const b = beatIdx(s) / div; return Math.exp(-(b - Math.floor(b)) * div * .5345 * dec); };
export const env = s => song.env[clamp(Math.round(s * 30), 0, song.env.length - 1) | 0] || 0;
// ---------- materials with world-space snow ----------
export const snowU = { uSnowR: { value: 0 }, uSnowC: { value: new T.Vector2(0, 0) }, uEdge: { value: 0 }, uTime: { value: 0 }, uSpark: { value: 1 } };
export function snowify(m, lo = .25, hi = .6) {
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, snowU);
    sh.vertexShader = 'varying vec3 vWP;\n' + sh.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
      vec4 wpp=vec4(transformed,1.);
      #ifdef USE_INSTANCING
      wpp=instanceMatrix*wpp;
      #endif
      vWP=(modelMatrix*wpp).xyz;`);
    sh.fragmentShader = `varying vec3 vWP;uniform float uSnowR,uEdge,uTime,uSpark;uniform vec2 uSnowC;
      float h31(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
      float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h31(vec3(i,1.)),h31(vec3(i+vec2(1,0),1.)),f.x),mix(h31(vec3(i+vec2(0,1),1.)),h31(vec3(i+vec2(1,1),1.)),f.x),f.y);}\n` +
      sh.fragmentShader.replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      vec3 wN=inverseTransformDirection(normal,viewMatrix);
      float dF=uSnowR-length(vWP.xz-uSnowC)+(vn(vWP.xz*1.3)-.5)*1.8;
      float sN=smoothstep(0.,1.2,dF)*smoothstep(${lo.toFixed(2)},${hi.toFixed(2)},wN.y+(vn(vWP.xz*6.)-.5)*.25);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.86,.91,1.),sN);
      roughnessFactor=mix(roughnessFactor,.85,sN);
      totalEmissiveRadiance*=(1.-sN);
      totalEmissiveRadiance+=vec3(.55,.8,1.)*uEdge*exp(-abs(dF)*1.6);
      {vec3 q=vWP*17.;vec3 c=floor(q);float g=h31(c);float tw=.5+.5*sin(uTime*3.+g*60.+dot(viewDir0,vec3(40.)));totalEmissiveRadiance+=sN*uSpark*step(.965,g)*smoothstep(.34,.0,length(q-c-.5))*tw*tw*vec3(.8,.9,1.)*1.6;}`)
      .replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n vec3 viewDir0=normalize(cameraPosition-vWP);');
  };
  m.customProgramCacheKey = () => 'snow' + lo + hi;
  return m;
}
export const mat = (color, o = {}) => new T.MeshStandardMaterial({ color, roughness: .78, metalness: 0, ...o });
export const smat = (color, o = {}, lo, hi) => snowify(mat(color, o), lo, hi);
export const glow = (color, k = 3) => { const m = new T.MeshBasicMaterial({ color: new T.Color(color).multiplyScalar(k) }); m.toneMapped = false; return m; };
export const mesh = (g, m, x = 0, y = 0, z = 0, cast = true) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); o.castShadow = cast; o.receiveShadow = true; return o; };
// ---------- shared sprite textures ----------
function spriteTex(draw, n = 128) { const c = document.createElement('canvas'); c.width = c.height = n; draw(c.getContext('2d'), n); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t; }
export const TEX = {
  soft: spriteTex((x, n) => { const g = x.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2); g.addColorStop(0, '#fff'); g.addColorStop(.25, 'rgba(255,255,255,.55)'); g.addColorStop(.6, 'rgba(255,255,255,.12)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, n, n); }),
  bokeh: spriteTex((x, n) => { const g = x.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2); g.addColorStop(0, 'rgba(255,255,255,.55)'); g.addColorStop(.8, 'rgba(255,255,255,.65)'); g.addColorStop(.9, 'rgba(255,255,255,.95)'); g.addColorStop(.97, 'rgba(255,255,255,.2)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, n, n); }),
  star: spriteTex((x, n) => { x.translate(n / 2, n / 2); for (const [L, w, a] of [[n / 2, n * .02, 1], [n * .3, n * .014, .7]]) { for (let k = 0; k < 4; k++) { x.save(); x.rotate(k * Math.PI / 2 + (L < n / 2 ? Math.PI / 4 : 0)); const g = x.createLinearGradient(0, 0, L, 0); g.addColorStop(0, `rgba(255,255,255,${a})`); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.beginPath(); x.moveTo(0, -w); x.lineTo(L, 0); x.lineTo(0, w); x.fill(); x.restore(); } } const g = x.createRadialGradient(0, 0, 0, 0, 0, n * .16); g.addColorStop(0, '#fff'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(-n / 2, -n / 2, n, n); }, 256),
  flake: spriteTex((x, n) => { x.translate(n / 2, n / 2); x.strokeStyle = '#fff'; x.lineCap = 'round'; for (let k = 0; k < 6; k++) { x.save(); x.rotate(k * Math.PI / 3); x.lineWidth = n * .045; x.beginPath(); x.moveTo(0, 0); x.lineTo(0, -n * .44); for (const [y, l] of [[.18, .1], [.29, .13], [.38, .07]]) { x.moveTo(0, -n * y); x.lineTo(n * l, -n * (y + l * .7)); x.moveTo(0, -n * y); x.lineTo(-n * l, -n * (y + l * .7)); } x.stroke(); x.restore(); } }),
};
export function sprite(tex, color = 0xffffff, k = 1, size = 1, add = true) {
  const m = new T.SpriteMaterial({ map: tex, color: new T.Color(color).multiplyScalar(k), transparent: true, depthWrite: false, blending: add ? T.AdditiveBlending : T.NormalBlending, toneMapped: false });
  const s = new T.Sprite(m); s.scale.setScalar(size); return s;
}
// ---------- falling snow: a wrapped volume that follows the camera, a pure function of t ----------
export function snowfall(n = 2600, box = [46, 26, 46], size = .13, tex = TEX.soft, seed = 1) {
  const g = new T.BufferGeometry(), p = new Float32Array(n * 3), r = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { p.set([hash(i, seed) * box[0], hash(i, seed + 1) * box[1], hash(i, seed + 2) * box[2]], i * 3); r.set([hash(i, seed + 3), hash(i, seed + 4), hash(i, seed + 5)], i * 3); }
  g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('r', new T.BufferAttribute(r, 3));
  const u = { t: { value: 0 }, amt: { value: 1 }, box: { value: V(...box) }, cen: { value: V() }, size: { value: size * H }, map: { value: tex }, col: { value: new T.Color(1, 1, 1) }, fall: { value: 1.5 }, wind: { value: new T.Vector2(.5, .2) }, op: { value: .9 }, up: { value: 0 }, far: { value: 0 }, clip: { value: new T.Vector4(0, 0, 0, 1e4) } };
  const m = new T.ShaderMaterial({
    uniforms: u, transparent: true, depthWrite: false,
    vertexShader: `attribute vec3 r;uniform float t,size,fall,amt,up;uniform vec3 box,cen;uniform vec2 wind;uniform float far;uniform vec4 clip;varying float a;varying vec2 rot;
    void main(){vec3 p=position;float sp=.6+r.x*.8;p.y-=(t+up)*fall*sp;p.xz+=wind*(t)*sp;p.x+=sin(t*.9*sp+r.y*6.28)*.5;p.z+=cos(t*.7*sp+r.z*6.28)*.5;
    vec3 lo=cen-box*.5;p=mod(p-lo,box)+lo;vec4 mv=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;
    float d=-mv.z;float s=size*(.5+r.x)*projectionMatrix[1][1]*.5/max(d,.1);gl_PointSize=clamp(s,1.6,90.);a=(r.z<amt?1.:0.)*smoothstep(.25,1.4,d)*max(far,smoothstep(box.x*.5,box.x*.32,d))*min(1.,s/1.6)*step(length(p-clip.xyz),clip.w);float an=t*(r.y-.5)*3.+r.z*6.;rot=vec2(cos(an),sin(an));}`,
    fragmentShader: `uniform sampler2D map;uniform vec3 col;uniform float op;varying float a;varying vec2 rot;void main(){vec2 q=gl_PointCoord-.5;q=vec2(q.x*rot.x-q.y*rot.y,q.x*rot.y+q.y*rot.x)+.5;vec4 c=texture2D(map,q);gl_FragColor=vec4(col,c.a*a*op);}`,
  });
  const o = new T.Points(g, m); o.frustumCulled = false; o.u = u; o.renderOrder = 50; return o;
}
// ---------- 3D type ----------
const fonts = {};
export async function loadFont(k, url) { fonts[k] = opentype.parse(await (await fetch(url)).arrayBuffer()); }
export function textGeo(txt, { font = 'fat', size = 1, depth = .35, bevel = .05, track = 0, curve = 6 } = {}) {
  const f = fonts[font]; let x = 0; const out = [];
  for (const ch of txt) {
    const gl = f.charToGlyph(ch), adv = gl.advanceWidth / f.unitsPerEm * size;
    if (ch !== ' ') {
      const sp = new T.ShapePath();
      for (const c of gl.getPath(0, 0, size).commands) {
        if (c.type === 'M') sp.moveTo(c.x, -c.y); else if (c.type === 'L') sp.lineTo(c.x, -c.y); else if (c.type === 'Q') sp.quadraticCurveTo(c.x1, -c.y1, c.x, -c.y); else if (c.type === 'C') sp.bezierCurveTo(c.x1, -c.y1, c.x2, -c.y2, c.x, -c.y);
      }
      const shapes = sp.toShapes(false), g = new T.ExtrudeGeometry(shapes, { depth, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 4, curveSegments: curve });
      g.computeBoundingBox(); const bb = g.boundingBox, cx = (bb.min.x + bb.max.x) / 2; g.translate(-cx, 0, -depth / 2);
      out.push({ ch, geo: g, x: x + cx, w: bb.max.x - bb.min.x, h: bb.max.y, shapes, cx });
    }
    x += adv + track;
  }
  out.forEach(o => o.x -= (x - track) / 2); out.width = x - track; return out;
}
// ---------- footage ----------
const ld = async u => { const r = await fetch(u); return createImageBitmap(await r.blob(), { imageOrientation: 'flipY' }); };
function vtex(w, h, srgb = true) { const t = new T.Texture(); t.flipY = false; t.generateMipmaps = false; t.minFilter = T.LinearFilter; if (srgb) t.colorSpace = T.SRGBColorSpace; t.image = new OffscreenCanvas(w, h); t.needsUpdate = true; return t; }
export const vid = { tent: vtex(1920, 1080), sing: vtex(2100, 708), mask: vtex(1400, 472, false), f: {} };
export async function setFootage(s, need) {
  const n = String(clamp(Math.round(s * FPS), 0, 2829)).padStart(5, '0');
  await Promise.all(['tent', 'sing', 'mask'].filter(k => need.includes(k)).map(async k => {
    if (vid.f[k] === n) return; const im = await ld(`/m/${k}/${n}.${k === 'mask' ? 'png' : 'jpg'}`).catch(() => null); if (!im) return;
    vid[k].image?.close?.(); vid[k].image = im; vid[k].needsUpdate = true; vid.f[k] = n;
  }));
}
// ---------- geometry helpers ----------
export function merge(gs) {
  let nv = 0, ni = 0; gs = gs.map(g => g.index ? g : (() => { const c = g.clone(); c.setIndex([...Array(g.attributes.position.count).keys()]); return c; })());
  gs.forEach(g => { nv += g.attributes.position.count; ni += g.index.count; });
  const p = new Float32Array(nv * 3), n = new Float32Array(nv * 3), c = new Float32Array(nv * 3).fill(1), u = new Float32Array(nv * 2), ix = new Uint32Array(ni); let v = 0, i = 0;
  gs.forEach(g => { const a = g.attributes; p.set(a.position.array, v * 3); n.set(a.normal.array, v * 3); if (a.color) c.set(a.color.array, v * 3); if (a.uv) u.set(a.uv.array, v * 2); for (let k = 0; k < g.index.count; k++) ix[i + k] = g.index.array[k] + v; v += a.position.count; i += g.index.count; });
  const r = new T.BufferGeometry(); r.setAttribute('position', new T.BufferAttribute(p, 3)); r.setAttribute('normal', new T.BufferAttribute(n, 3)); r.setAttribute('color', new T.BufferAttribute(c, 3)); r.setAttribute('uv', new T.BufferAttribute(u, 2)); r.setIndex(new T.BufferAttribute(ix, 1)); return r;
}
export function paint(g, col) { const c = new T.Color(col), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3); g.setAttribute('color', new T.BufferAttribute(a, 3)); return g; }
export const tube = (pts, r = .05, seg = 24, rad = 8) => new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p => p.isVector3 ? p : V(...p))), seg, r, rad);
export const PAL = { night: 0x0b0a2a, violet: 0xb12bff, red: 0xe01b2f, gold: 0xffc86b, snow: 0xeef3ff, green: 0x1f7a4d, teal: 0x0f5e6b, wood: 0x7a4a2b, cream: 0xfff1d6, pink: 0xff7fb0 };
export const BULBS = [0xffc040, 0xff3040, 0x30d070, 0x40a0ff, 0xff60c0];
