import { T, V, mat, smat, glow, mesh, merge, paint, tube, hash, lerp, clamp, ss, spring, vid, PAL, BULBS, sprite, TEX, snowify } from './core.js';
const D2 = new T.Object3D();
const xf = (g, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) => { D2.position.set(x, y, z); D2.rotation.set(rx, ry, rz); D2.scale.set(sx, sy, sz); D2.updateMatrix(); return g.clone().applyMatrix4(D2.matrix); };
export { xf };
// ---- palm tree ----
export function palmGeo(seed = 0, H0 = 4.2) {
  const parts = [], lean = .9 + hash(seed) * .7, pts = [0, .25, .5, .75, 1].map(t => V(lean * t * t, H0 * t, .15 * Math.sin(t * 3)));
  const trunk = new T.TubeGeometry(new T.CatmullRomCurve3(pts), 14, .17, 8), p = trunk.attributes.position;
  for (let i = 0; i < p.count; i++) { const k = 1.15 - .5 * p.getY(i) / H0 + .10 * (((p.getY(i) * 4) % 1)); const c = pts[0].clone().set(lean * (p.getY(i) / H0) ** 2, p.getY(i), 0); p.setX(i, c.x + (p.getX(i) - c.x) * k); p.setZ(i, p.getZ(i) * k); }
  trunk.computeVertexNormals(); parts.push(paint(trunk, 0x8a5a34));
  const top = pts[4], N = 9;
  for (let k = 0; k < N; k++) {
    const g = new T.PlaneGeometry(.62, 2.5, 4, 9), q = g.attributes.position, droop = 1.0 + hash(seed, k) * .6, a = k / N * 6.283 + hash(seed, k + 20) * .4;
    for (let i = 0; i < q.count; i++) { const v = (q.getY(i) + 1.25) / 2.5, w = Math.sin(Math.PI * Math.min(1, v * .93 + .07)) ** .6, x = q.getX(i) * w, saw = 1 - .28 * ((Math.round(v * 9) % 2) * (Math.abs(q.getX(i)) > .2 ? 1 : 0)); const L = v * 2.5; q.setXYZ(i, x * saw, .55 * Math.sin(v * 1.9) * 1.1 - droop * v * v * 1.15 - Math.abs(x) * .55, L * .92); }
    g.computeVertexNormals(); g.rotateY(a); g.translate(top.x, top.y, top.z);
    const col = paint(g, k % 2 ? 0x2f9a58 : 0x23834c); parts.push(col);
    const back = col.clone(); back.index = back.index.clone(); const ix = back.index.array; for (let i = 0; i < ix.length; i += 3) { const t = ix[i]; ix[i] = ix[i + 1]; ix[i + 1] = t; } const nn = back.attributes.normal = back.attributes.normal.clone(); for (let i = 0; i < nn.array.length; i++) nn.array[i] *= -1; parts.push(back);
  }
  for (let k = 0; k < 4; k++) parts.push(paint(xf(new T.SphereGeometry(.17, 10, 8), top.x + .2 * Math.cos(k * 1.6), top.y - .14, top.z + .2 * Math.sin(k * 1.6)), 0x5a3820));
  return merge(parts);
}
// ---- fir tree, unit height about 3.4 ----
export function firGeo(seed = 0) {
  const parts = [paint(xf(new T.CylinderGeometry(.13, .18, .6, 8), 0, .3, 0), 0x6b4226)];
  [[1.15, 1.35, .95], [.92, 1.2, 1.65], [.68, 1.05, 2.3], [.42, .85, 2.9]].forEach(([r, h, y], j) => {
    const g = new T.ConeGeometry(r, h, 28, 4), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const v = .5 - p.getY(i) / h, a = Math.atan2(p.getZ(i), p.getX(i)), k = 1 + v * .13 * Math.cos(a * 7 + j + seed); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); p.setY(i, p.getY(i) - v * v * .1 * Math.cos(a * 7 + j + seed)); }
    g.computeVertexNormals(); parts.push(paint(xf(g, 0, y, 0), [0x1c6b45, 0x20784d, 0x268757, 0x2f9763][j]));
  });
  return merge(parts);
}
// bulbs spiral positions for a fir of unit size
export const firBulbs = (n = 16, turns = 3.2) => [...Array(n)].map((_, i) => { const t = (i + .5) / n, y = lerp(.55, 3.05, t), tier = [[.55, 1.6, 1.15], [1.05, 2.25, .92], [1.8, 2.85, .68], [2.45, 3.3, .42]]; let r = 0; for (const [a, b, R] of tier) if (y >= a && y <= b) r = Math.max(r, R * (1 - (y - a) / (b - a) * .95)); const a = t * turns * 6.283; return V(Math.cos(a) * (r + .06), y, Math.sin(a) * (r + .06)); });
export function starGeo(R = .3, r = .13, d = .1) { const s = new T.Shape(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 + Math.PI / 2, k = i % 2 ? r : R; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * k, Math.sin(a) * k); } s.closePath(); const g = new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelSize: d * .4, bevelThickness: d * .4, bevelSegments: 2 }); g.translate(0, 0, -d / 2); return g; }
// ---- cottage ----
export function houseGeo(wall, roof) {
  const s = new T.Shape(); s.moveTo(-.95, 0); s.lineTo(0, .85); s.lineTo(.95, 0); s.closePath();
  const g = [paint(xf(new T.BoxGeometry(1.5, 1, 1.4), 0, .5, 0), wall)];
  const gable = new T.ExtrudeGeometry((() => { const q = new T.Shape(); q.moveTo(-.75, 0); q.lineTo(0, .68); q.lineTo(.75, 0); q.closePath(); return q; })(), { depth: 1.4, bevelEnabled: false }); g.push(paint(xf(gable, 0, 1, -.7), wall));
  for (const sx of [-1, 1]) g.push(paint(xf(new T.BoxGeometry(1.25, .1, 1.75), sx * .44, 1.38, 0, 0, 0, -sx * .735), roof));
  g.push(paint(xf(new T.BoxGeometry(.24, .6, .24), .42, 1.65, -.3), 0xb5533c), paint(xf(new T.BoxGeometry(.32, .56, .06), 0, .28, .71), 0x7a3420));
  return merge(g);
}
// ---- snowman ----
export function snowman(i = 0) {
  const g = new T.Group(), white = mat(0xf4f7ff, { roughness: .9 }), cols = [0xe01b2f, 0x1f9a5a, 0xffb52e, 0x3a7bff, 0xb12bff, 0xff6aa8, 0x18a0a8], c = cols[i % 7];
  const body = new T.Group(), head = new T.Group(); g.add(body); body.add(head); head.position.y = 1.12;
  body.add(mesh(new T.SphereGeometry(.55, 24, 18), white, 0, .45, 0)); head.add(mesh(new T.SphereGeometry(.38, 24, 18), white, 0, .2, 0));
  const black = mat(0x1a1a22, { roughness: .4 }); for (const x of [-.13, .13]) head.add(mesh(new T.SphereGeometry(.045, 8, 8), black, x, .28, .345));
  const nose = mesh(new T.ConeGeometry(.055, .32, 10).rotateX(Math.PI / 2), mat(0xff8a2a), 0, .19, .5); head.add(nose);
  for (const x of [-.2, .2]) head.add(mesh(new T.SphereGeometry(.05, 8, 6), mat(0xff9fb5), x, .16, .31));
  body.add(mesh(new T.TorusGeometry(.33, .09, 8, 24).rotateX(Math.PI / 2), mat(c), 0, .98, 0)); const tail = mesh(new T.BoxGeometry(.15, .42, .06), mat(c), .16, .78, .44); tail.rotation.z = -.2; tail.rotation.x = -.25; body.add(tail);
  for (let k = 0; k < 2; k++) body.add(mesh(new T.SphereGeometry(.045, 8, 8), black, 0, .62 - k * .18, .54 - k * .01));
  if (i % 3 === 1) { head.add(mesh(new T.TorusGeometry(.39, .035, 8, 24, Math.PI), mat(c), 0, .22, 0)); for (const x of [-.39, .39]) head.add(mesh(new T.SphereGeometry(.12, 12, 10), mat(c), x, .2, 0)); }
  else { const hat = santaHat(); hat.position.y = .46; hat.rotation.z = i % 2 ? .2 : -.15; head.add(hat); }
  for (const s of [-1, 1]) { const a = mesh(tube([[s * .5, .62, 0], [s * .75, .8, .05], [s * .98, 1.02, .02]], .03, 8, 6), mat(0x5a3a22)); a.name = s < 0 ? 'L' : 'R'; body.add(a); }
  g.userData = { body, head }; return g;
}
export function santaHat(s = 1) {
  const g = new T.Group(), red = mat(0xd81a2c, { roughness: .9 }), w = mat(0xffffff, { roughness: 1 });
  const cone = new T.ConeGeometry(.3, .62, 20, 6), p = cone.attributes.position; for (let i = 0; i < p.count; i++) { const v = p.getY(i) / .62 + .5; p.setX(i, p.getX(i) + v * v * .26); p.setY(i, p.getY(i) - v * v * v * .12); } cone.computeVertexNormals();
  g.add(mesh(cone, red, 0, .3, 0), mesh(new T.TorusGeometry(.29, .085, 10, 24).rotateX(Math.PI / 2), w, 0, 0, 0), mesh(new T.SphereGeometry(.1, 12, 10), w, .27, .5, 0)); g.scale.setScalar(s); return g;
}
export function gift(w = 1, h = .8, c = PAL.red, r = PAL.gold) {
  const g = new T.Group(), m = mat(c, { roughness: .55 }), rb = mat(r, { roughness: .35, metalness: .3 });
  g.add(mesh(new T.BoxGeometry(w, h, w), m, 0, h / 2, 0)); const lid = new T.Group(); lid.position.y = h; g.add(lid); lid.add(mesh(new T.BoxGeometry(w * 1.1, h * .2, w * 1.1), m, 0, h * .06, 0));
  g.add(mesh(new T.BoxGeometry(w * .2, h * 1.005, w * 1.01), rb, 0, h / 2, 0), mesh(new T.BoxGeometry(w * 1.01, h * 1.005, w * .2), rb, 0, h / 2, 0)); lid.add(mesh(new T.BoxGeometry(w * .22, h * .21, w * 1.11), rb, 0, h * .065, 0), mesh(new T.BoxGeometry(w * 1.11, h * .21, w * .22), rb, 0, h * .065, 0));
  for (const s of [-1, 1]) { const l = mesh(new T.TorusGeometry(w * .17, w * .05, 8, 20), rb, s * w * .16, h * .16 + w * .12, 0); l.scale.set(1, .75, 1.6); l.rotation.z = s * .5; lid.add(l); } g.userData.lid = lid; return g;
}
export function candyCane(h = 2, r = .12) {
  const pts = []; for (let i = 0; i <= 10; i++) pts.push(V(0, h * i / 10, 0)); for (let i = 1; i <= 9; i++) { const a = i / 9 * Math.PI * .95; pts.push(V(h * .2 * (1 - Math.cos(a)), h + h * .2 * Math.sin(a), 0)); }
  const g = new T.TubeGeometry(new T.CatmullRomCurve3(pts), 70, r, 12), uv = g.attributes.uv, c = new Float32Array(uv.count * 3), A = new T.Color(0xe01b2f), Bc = new T.Color(0xffffff);
  for (let i = 0; i < uv.count; i++) { const k = ((uv.getX(i) * h * 4.4 + uv.getY(i)) % 1) < .45 ? A : Bc; c.set([k.r, k.g, k.b], i * 3); } g.setAttribute('color', new T.BufferAttribute(c, 3)); return g;
}
// ---- hero snowflake ----
export function flakeGeo(R = 1, d = .06) {
  const parts = [], bar = (x, y, a, L, w) => { const s = new T.CylinderGeometry(w * .6, w, L, 6); s.rotateX(0); s.translate(0, L / 2, 0); s.scale(1, 1, .6); return xf(s, x, y, 0, 0, 0, a); };
  for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3, dir = [-Math.sin(a), Math.cos(a)]; parts.push(bar(0, 0, a, R, d)); for (const [t, L] of [[.35, .24], [.55, .32], [.75, .2]]) for (const s of [-1, 1]) parts.push(bar(dir[0] * R * t, dir[1] * R * t, a + s * 1.0, R * L, d * .7)); parts.push(xf(new T.OctahedronGeometry(d * 1.9), dir[0] * R, dir[1] * R, 0)); }
  parts.push(xf(new T.CylinderGeometry(R * .16, R * .16, d * 1.2, 6).rotateX(Math.PI / 2), 0, 0, 0)); return merge(parts);
}
// ---- cut-out singers: plane with sticker outline. u0..u1 is the slice of the 700px-wide crop ----
export function cutMat(o = {}) {
  return new T.ShaderMaterial({
    uniforms: { a: { value: vid.sing }, m: { value: vid.mask }, gain: { value: o.gain ?? 1.12 }, tint: { value: new T.Color(o.tint ?? 0xffffff) }, amb: { value: 0 }, bot: { value: o.bot ?? 0 }, line: { value: new T.Color(o.line ?? 0xffffff) }, op: { value: 1 }, sticker: { value: o.sticker ?? 1 }, sat: { value: o.sat ?? .86 }, u01: { value: new T.Vector2(o.u0 ?? 0, o.u1 ?? 1) }, flash: { value: 0 } },
    transparent: true, side: T.DoubleSide, toneMapped: false,
    vertexShader: 'varying vec2 u;uniform vec2 u01;void main(){u=vec2(mix(u01.x,u01.y,uv.x),uv.y);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform sampler2D a,m;uniform float gain,bot,op,sticker,flash,sat;uniform vec3 tint,line;uniform vec2 u01;varying vec2 u;
    void main(){vec4 k=texture2D(m,u);float p=smoothstep(.35,.65,k.r),s=smoothstep(.4,.6,k.g);float edge=smoothstep(u01.x,u01.x+.003,u.x)*smoothstep(u01.y,u01.y-.003,u.x)*step(bot,u.y);
    vec3 c=texture2D(a,u).rgb;c=pow(c,vec3(.82))*gain*tint;c=mix(vec3(dot(c,vec3(.30,.55,.15))),c,sat);c=mix(c,vec3(1.3),flash);vec3 o=mix(line,c,p);float al=mix(p,s,sticker)*edge*op;if(al<.02)discard;gl_FragColor=vec4(o,al);}`,
  });
}
// three groups of men, each its own card at its own depth. y=0 is the crop bottom.
export const SLICE = [[0, .600], [.600, .786], [.786, 1]];
export function singers(w = 7, o = {}) {
  const g = new T.Group(), h = w * 236 / 700; g.userData = { mats: [], cards: [] };
  SLICE.forEach(([u0, u1], i) => { const cw = w * (u1 - u0), m = cutMat({ ...o, u0, u1 }); const c = new T.Mesh(new T.PlaneGeometry(cw, h).translate(0, h / 2, 0), m); c.position.x = ((u0 + u1) / 2 - .5) * w; c.renderOrder = 5 + i; g.add(c); g.userData.mats.push(m); g.userData.cards.push(c); });
  g.userData.h = h; if (o.box) { const b = gift(.125 * w, .30 * h, o.box[0], o.box[1]); b.position.set(.424 * w, 0, .075 * w + .22); g.add(b); g.userData.box = b; } return g;
}
// framed live video disc / rounded card with original background
export function liveMat(tex, rect, o = {}) { // rect in 0..1 uv of tex: [x0,y0,x1,y1], y up
  return new T.ShaderMaterial({ uniforms: { a: { value: tex }, r: { value: new T.Vector4(...rect) }, gain: { value: o.gain ?? 1.1 }, disc: { value: o.disc ?? 0 }, op: { value: 1 }, rad: { value: o.rad ?? .06 }, asp: { value: o.asp ?? 1 } }, transparent: true, toneMapped: false, side: o.side ?? T.FrontSide,
    vertexShader: 'varying vec2 u;varying vec3 n,e;void main(){u=uv;vec4 mv=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);e=normalize(-mv.xyz);gl_Position=projectionMatrix*mv;}',
    fragmentShader: `uniform sampler2D a;uniform vec4 r;uniform float gain,disc,op,rad,asp;varying vec2 u;varying vec3 n,e;void main(){vec2 q=u-.5;float al=1.;if(disc>.5){al=smoothstep(.5,.485,length(q));}else{vec2 d=abs(q)*vec2(asp,1.)-vec2(asp*.5-rad,.5-rad);al=smoothstep(.0,-.008,length(max(d,0.))-rad);}
    vec3 c=texture2D(a,mix(r.xy,r.zw,u)).rgb;c=pow(c,vec3(.88))*gain;if(disc>.5)c*=1.-.55*smoothstep(.3,.5,length(q));if(al<.01)discard;gl_FragColor=vec4(c,al*op);}` });
}
// ---- sleigh ----
export function sleigh(w = 6.6) {
  const g = new T.Group(), red = mat(0xc81424, { roughness: .35, metalness: .1 }), gold = mat(0xffc050, { roughness: .3, metalness: .55, emissive: 0x6a3a00, emissiveIntensity: .5 });
  const L = w / 2, prof = d => { const s = new T.Shape(); s.moveTo(-L - .2, 0); s.lineTo(L - .3, 0); s.bezierCurveTo(L + .5, 0, L + 1.0, .5, L + 1.05, 1.15); s.bezierCurveTo(L + 1.05, 1.65, L + .45, 1.7, L + .42, 1.32); s.bezierCurveTo(L + .4, 1.05, L + .1, .92, L - .4, .95); s.lineTo(-L + .3, .95); s.bezierCurveTo(-L - .1, 1.0, -L - .2, 1.5, -L - .75, 1.75); s.bezierCurveTo(-L - 1.1, 1.8, -L - 1.0, .2, -L - .2, 0); return new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelSize: .05, bevelThickness: .05, bevelSegments: 3, curveSegments: 16 }); };
  g.add(mesh(prof(.12), red, 0, 0, .85), mesh(prof(.12), red, 0, 0, -.95)); g.add(mesh(new T.BoxGeometry(w - .2, .12, 1.8), red, 0, .1, 0));
  g.add(mesh(tube([[-L - .75, 1.76, 1.02], [-L - .1, 1.05, 1.02], [-L + .4, .97, 1.02], [L - .4, .97, 1.02], [L + .2, 1.02, 1.02], [L + .45, 1.42, 1.02], [L + .85, 1.6, 1.02], [L + 1.06, 1.1, 1.02]], .05, 60), gold));
  for (let k = 0; k < 7; k++) { const x = lerp(-L + .45, L - .45, k / 6); const st = mesh(starGeo(.17, .075, .04), gold, x, .52, 1.06); g.add(st); }
  for (const z of [.7, -.7]) { g.add(mesh(tube([[-L - .5, -.5, z], [0, -.5, z], [L + .6, -.5, z], [L + 1.5, -.25, z], [L + 1.75, .35, z], [L + 1.35, .5, z]], .06, 60), gold)); for (const x of [-L * .7, 0, L * .7]) g.add(mesh(new T.CylinderGeometry(.045, .045, .55, 8), gold, x, -.24, z)); }
  const sg = singers(w * 1.07, { bot: .06 }); sg.position.set(.05, .44, 0); sg.userData.cards.forEach((c, i) => c.position.z = [-.12, .28, .05][i]); sg.userData.cards[2].position.x -= .28; g.add(sg); g.userData = { sg };
  // sacks and gifts peeking out at the back
  const a = gift(.7, .55, 0x1f9a5a, 0xffffff); a.position.set(-L + .1, .5, -.5); a.rotation.y = .3; const b = gift(.75, .62, 0x3a7bff, 0xffc86b); b.position.set(L - .62, .52, .52); b.rotation.y = -.25; g.add(a, b);
  // bulbs along the side
  g.userData.bulbs = []; for (let k = 0; k < 15; k++) { const m = glow(BULBS[k % 5], 2.4), x = lerp(-L + .1, L - .1, k / 14), o = mesh(new T.SphereGeometry(.07, 10, 8), m, x, .84 - .09 * Math.sin((k % 5) / 4 * Math.PI), 1.1, false); g.add(o); g.userData.bulbs.push(o); }
  return g;
}
export function reindeer(red = false) {
  const g = new T.Group(), fur = mat(0xa5693c), dark = mat(0x5e3820), cream = mat(0xf0dcc0), P = new T.Group(); g.add(P);
  const b = mesh(new T.SphereGeometry(.5, 20, 16), fur, 0, 1.1, 0); b.scale.set(1.35, .85, .75); P.add(b); const belly = mesh(new T.SphereGeometry(.42, 16, 12), cream, .05, .98, 0); belly.scale.set(1.2, .75, .72); P.add(belly);
  const nk = mesh(new T.CylinderGeometry(.17, .27, .75, 12), fur, .62, 1.52, 0); nk.rotation.z = -.55; P.add(nk);
  const h = new T.Group(); h.position.set(.88, 1.9, 0); P.add(h); const hd = mesh(new T.SphereGeometry(.25, 16, 12), fur); hd.scale.set(1.35, 1, .95); h.add(hd); const mz = mesh(new T.SphereGeometry(.16, 12, 10), cream, .3, -.06, 0); h.add(mz);
  h.add(mesh(new T.SphereGeometry(red ? .1 : .07, 12, 10), red ? glow(0xff2020, 4) : mat(0x2a1a14), .46, 0, 0)); for (const s of [-1, 1]) { h.add(mesh(new T.SphereGeometry(.038, 8, 8), mat(0x111114, { roughness: .2 }), .2, .08, s * .19)); const e = mesh(new T.ConeGeometry(.07, .24, 8), fur, -.08, .22, s * .22); e.rotation.x = s * .9; h.add(e); for (const p of [[[-.02, .2, s * .08], [-.12, .5, s * .22], [0, .82, s * .3]], [[-.1, .45, s * .2], [.12, .6, s * .28], [.2, .78, s * .3]], [[-.08, .34, s * .15], [.1, .44, s * .22]]]) h.add(mesh(tube(p, .032, 8, 6), cream)); }
  P.add(mesh(new T.TorusGeometry(.3, .05, 8, 20).rotateY(Math.PI / 2), mat(0xd81a2c), .44, 1.32, 0)); P.add(mesh(new T.SphereGeometry(.07, 8, 8), mat(0xffc050, { metalness: .5, roughness: .3 }), .6, 1.05, 0)); P.add(mesh(new T.SphereGeometry(.12, 8, 8), cream, -.7, 1.3, 0));
  const legs = []; for (const [x, z] of [[.4, .2], [.4, -.2], [-.42, .2], [-.42, -.2]]) { const l = new T.Group(); l.position.set(x, .95, z); l.add(mesh(new T.CylinderGeometry(.085, .06, .55, 8), fur, 0, -.25, 0)); const k = new T.Group(); k.position.y = -.5; k.add(mesh(new T.CylinderGeometry(.055, .05, .42, 8), dark, 0, -.2, 0)); l.add(k); P.add(l); legs.push([l, k]); }
  g.userData.pose = ph => { const s = Math.sin(ph); P.position.y = .12 * Math.sin(ph + .8); P.rotation.z = .09 * Math.cos(ph); legs.forEach(([l, k], i) => { const q = ph + (i < 2 ? 0 : 2.4) + (i % 2) * .5; l.rotation.z = .85 * Math.sin(q); k.rotation.z = -.55 + .55 * Math.sin(q + 1.3); }); h.rotation.z = -.1 * s; }; return g;
}
// ---- cloud ----
export function cloud(seed = 0, m) { const g = new T.Group(); m = m || mat(0xffffff, { roughness: 1 }); const n = 7; for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * .75, r = .55 + .55 * Math.cos(x * .5) * (.7 + hash(seed, i) * .6); const s = mesh(new T.SphereGeometry(r, 18, 14), m, x, r * .45, (hash(seed, i + 9) - .5) * .8, false); s.scale.y = .8; g.add(s); } return g; }
