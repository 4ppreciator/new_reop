import { T, W, H, FPS, PRE, clamp, ss, loadFont, setFootage, vid } from './core.js';
await Promise.all([loadFont('fat', '/nm/@fontsource/bagel-fat-one/files/bagel-fat-one-latin-400-normal.woff'), document.fonts.load('80px "Bagel Fat One"', '메리 크리스마스 MERRY'), document.fonts.load('700 60px "Gowun Batang"', '눈이 내리지 않는 섬, 괌. 아저씨들이 노래를 시작했다. 그날 밤, 괌에 눈이 내렸다. 2026년 12월 20일 저녁'), document.fonts.load('400 60px "Gowun Batang"', '눈이 내리지 않는 섬, 괌. 아저씨들이 노래를 시작했다. 그날 밤, 괌에 눈이 내렸다. 2026년 12월 20일 저녁')]);
const { shots, init } = await import('./shots.js');
const cv = document.getElementById('c'), R = new T.WebGLRenderer({ canvas: cv, antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
R.setSize(W, H, false); R.shadowMap.enabled = true; R.shadowMap.type = T.PCFShadowMap; R.toneMapping = T.NoToneMapping; R.outputColorSpace = T.LinearSRGBColorSpace; R.autoClear = true;
const hf = { type: T.HalfFloatType, minFilter: T.LinearFilter, magFilter: T.LinearFilter };
const main = new T.WebGLRenderTarget(W, H, { ...hf, samples: 4 }), acc = new T.WebGLRenderTarget(W, H, { ...hf, depthBuffer: false });
const mips = [2, 4, 8, 16, 32, 64].map(k => [0, 1].map(() => new T.WebGLRenderTarget(Math.ceil(W / k), Math.ceil(H / k), { ...hf, depthBuffer: false })));
const qs = new T.Scene(), qc = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), quad = new T.Mesh(new T.PlaneGeometry(2, 2)); quad.frustumCulled = false; qs.add(quad);
const fsq = (frag, u, o = {}) => new T.ShaderMaterial({ uniforms: u, depthTest: false, depthWrite: false, toneMapped: false, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'varying vec2 u;' + frag, ...o });
const mCopy = fsq('uniform sampler2D a;uniform float k;void main(){gl_FragColor=vec4(min(texture2D(a,u).rgb,vec3(40.))*k,1.);}', { a: { value: null }, k: { value: 1 } }, { blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.OneFactor, blendDst: T.OneFactor, transparent: true });
const mDown = fsq('uniform sampler2D a;uniform vec2 px;uniform float th;vec3 s(vec2 o){vec3 c=min(texture2D(a,u+o*px).rgb,vec3(12.));if(th>0.){float l=max(c.r,max(c.g,c.b));c*=smoothstep(th,th+.9,l);}return c;}void main(){gl_FragColor=vec4(s(vec2(0))*.25+(s(vec2(-1,-1))+s(vec2(1,-1))+s(vec2(-1,1))+s(vec2(1,1)))*.125+(s(vec2(-2,0))+s(vec2(2,0))+s(vec2(0,-2))+s(vec2(0,2)))*.0625,1.);}', { a: { value: null }, px: { value: new T.Vector2() }, th: { value: 0 } });
const mUp = fsq('uniform sampler2D a,b;uniform vec2 px;uniform float k;void main(){vec3 c=vec3(0);for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){float w=(i==0?2.:1.)*(j==0?2.:1.)/16.;c+=texture2D(a,u+vec2(i,j)*px).rgb*w;}gl_FragColor=vec4(c*k+texture2D(b,u).rgb,1.);}', { a: { value: null }, b: { value: null }, px: { value: new T.Vector2() }, k: { value: 1 } });
const hud = document.createElement('canvas'); hud.width = W; hud.height = H; const hx = hud.getContext('2d'), ht = new T.CanvasTexture(hud); ht.generateMipmaps = false; ht.minFilter = T.LinearFilter; ht.premultiplyAlpha = true;
const mOut = fsq(`uniform sampler2D a,b,h;uniform float bl,ex,vig,ca,flash,fade,t,hud,sat,iris;uniform vec3 fcol,lift;
  float hs(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
  vec3 neutral(vec3 c){float x=min(c.r,min(c.g,c.b));float o=x<.08?x-6.25*x*x:.04;c-=o;float p=max(c.r,max(c.g,c.b));if(p<.76)return c;float d=.24;float np=1.-d*d/(p+d-.76);c*=np/p;float g=1.-1./(.15*(p-np)+1.);return mix(c,vec3(np),g);}
  vec3 get(vec2 q){return texture2D(a,q).rgb+texture2D(b,q).rgb*bl;}
  void main(){vec2 c=u-.5;vec3 v;if(ca>.0001){vec2 d=c*ca;v=vec3(get(u+d).r,get(u).g,get(u-d).b);}else v=get(u);
  v*=ex;v=mix(v,v*(1.-dot(c*vec2(1.,.8),c*vec2(1.,.8))*1.9),vig);v=mix(vec3(dot(v,vec3(.2126,.7152,.0722))),v,sat);v+=lift*(1.-smoothstep(0.,.35,dot(v,vec3(.333))));v=mix(v,fcol,flash);v=neutral(max(v,0.));v*=1.-fade;
  vec3 s=mix(v*12.92,1.055*pow(max(v,1e-5),vec3(1./2.4))-.055,step(.0031308,v));s+=(hs(u*vec2(1920.,1080.)+t)-.5)*.018*(1.-.5*s.g);
  if(iris<1.5){float d=length(c*vec2(1.7778,1.));s*=smoothstep(iris,iris-.004,d);}
  if(hud>.5){vec4 k=texture2D(h,u);s=s*(1.-k.a)+k.rgb;}gl_FragColor=vec4(s,1.);}`, { a: { value: acc.texture }, b: { value: mips[0][1].texture }, h: { value: ht }, bl: { value: .6 }, ex: { value: 1 }, vig: { value: 1 }, ca: { value: 0 }, flash: { value: 0 }, fade: { value: 0 }, t: { value: 0 }, hud: { value: 0 }, sat: { value: 1.06 }, iris: { value: 2 }, fcol: { value: new T.Color(1, 1, 1) }, lift: { value: new T.Color(.004, .003, .010) } });
const pass = (m, rt, clear = true) => { quad.material = m; R.setRenderTarget(rt); R.autoClear = clear; R.render(qs, qc); R.autoClear = true; };
await init(R);
export function shotAt(s) { return shots.find(q => s >= q.a && s < q.b) || shots.at(-1); }
// how far (px) the picture slides while the shutter is open: enough sub-frames that no step reads as a double image
const SHUT = .3 / FPS, _v = new T.Vector3(), _w = new T.Vector3();
function slide(sh, s) {
  const at = q => { const { cam } = sh.draw(clamp(s + q * SHUT, sh.a, sh.b - 1e-4), s); cam.updateMatrixWorld(); return cam; }; const P = []; let c = at(-.5), m = 0;
  for (const x of [-.6, 0, .6]) for (const y of [-.5, 0, .5]) for (const d of [10, 40]) { _v.set(x, y, .5).unproject(c); _w.setFromMatrixPosition(c.matrixWorld); _v.sub(_w).normalize().multiplyScalar(d).add(_w); P.push([_v.clone(), x, y]); }
  c = at(.5); for (const [p, x, y] of P) { p.project(c); m = Math.max(m, Math.hypot((p.x - x) * W / 2, (p.y - y) * H / 2)); } return m;
}
window.renderFrame = async (frame, o = {}) => {
  const s = frame / FPS - PRE, sh = shotAt(s), fs = sh.foot ? sh.foot(s) : s; await setFootage(Math.max(fs, 0), sh.need || ['tent']);
  const want = sh.mb ? sh.mb(s) : 1, px = o.fast ? 0 : slide(sh, s), N = o.fast ? 1 : want > 1 || px > 8 ? Math.min(14, Math.max(want, Math.ceil(px / 4))) : 1; window.lastN = [N, px]; R.setRenderTarget(acc); R.setClearColor(0, 1); R.clear(); let r;
  for (let i = 0; i < N; i++) { const st = s + (N > 1 ? ((i + .5) / N - .5) * SHUT : 0); r = sh.draw(clamp(st, sh.a, sh.b - 1e-4), s); R.setRenderTarget(main); R.setClearColor(0, 1); R.render(r.S, r.cam); mCopy.uniforms.a.value = main.texture; mCopy.uniforms.k.value = 1 / N; pass(mCopy, acc, false); }
  // bloom
  const p = { bloom: .55, th: 1.0, exp: 1, vig: 1, ca: 0, flash: 0, fade: 0, sat: 1.06, iris: 2, fcol: 0xffffff, ...(r.post || {}) }; let src = acc;
  mips.forEach(([d], i) => { mDown.uniforms.a.value = src.texture; mDown.uniforms.px.value.set(1 / src.width, 1 / src.height); mDown.uniforms.th.value = i ? 0 : p.th; pass(mDown, d); src = d; });
  let up = mips.at(-1)[0]; for (let i = mips.length - 2; i >= 0; i--) { mUp.uniforms.a.value = up.texture; mUp.uniforms.b.value = mips[i][0].texture; mUp.uniforms.px.value.set(1 / up.width, 1 / up.height); mUp.uniforms.k.value = .85; pass(mUp, mips[i][1]); up = mips[i][1]; }
  const u = mOut.uniforms; u.bl.value = p.bloom * .42; u.ex.value = p.exp; u.vig.value = p.vig; u.ca.value = p.ca; u.flash.value = p.flash; u.fade.value = p.fade; u.sat.value = p.sat; u.iris.value = p.iris; u.fcol.value.set(p.fcol); u.t.value = frame % 97;
  hx.setTransform(1, 0, 0, 1, 0, 0); hx.globalAlpha = 1; hx.filter = 'none'; hx.clearRect(0, 0, W, H); u.hud.value = 0; if (r.hud) { hx.save(); u.hud.value = r.hud(hx, s) === false ? 0 : 1; hx.restore(); ht.needsUpdate = true; }
  pass(mOut, null); return sh.name;
};
window.grab = q => cv.toDataURL('image/jpeg', q || .96);
window.ready = 1;
