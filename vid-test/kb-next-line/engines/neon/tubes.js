// Neon tubes on a wet street, one WebGL2 context. Two 2D canvases go in: the tubes' cross-section height (what the glass is) and
// their emission (what the gas does). Pass 1 lights brick, boards and glass from the blurred emission; pass 2 adds wet ground and bloom.
export function makeNeon(W, H) {
  const mk = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; return c.getContext('2d'); }, prof = mk(), emit = mk(), board = mk();
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const gl = cv.getContext('webgl2', { antialias: false, preserveDrawingBuffer: true, alpha: false }); gl.getExtension('EXT_color_buffer_float'); gl.getExtension('OES_texture_float_linear');
  const VS = '#version 300 es\nin vec2 p; void main(){ gl_Position = vec4(p, 0., 1.); }', HEAD = `#version 300 es
precision highp float; out vec4 o; uniform vec2 R; uniform vec4 cam; uniform float t, floorY, wet;
float h12(vec2 p){ vec3 q = fract(vec3(p.xyx)*.1031); q += dot(q, q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float vn(vec2 p){ vec2 i=floor(p), f=fract(p), u=f*f*(3.-2.*f); return mix(mix(h12(i),h12(i+vec2(1,0)),u.x), mix(h12(i+vec2(0,1)),h12(i+vec2(1,1)),u.x), u.y); }
float fbm(vec2 p){ float s=0., a=.5; for(int i=0;i<5;i++){ s+=a*vn(p); p=p*2.03+vec2(17.1,9.7); a*=.5; } return s; }
vec3 soft(sampler2D T, vec2 uv, float l){ vec2 e = exp2(l)/R; vec3 c = textureLod(T, uv, l).rgb*4.; c += (textureLod(T, uv+vec2(e.x,0.), l).rgb + textureLod(T, uv-vec2(e.x,0.), l).rgb + textureLod(T, uv+vec2(0.,e.y), l).rgb + textureLod(T, uv-vec2(0.,e.y), l).rgb)*2.; c += textureLod(T, uv+e, l).rgb + textureLod(T, uv-e, l).rgb + textureLod(T, uv+vec2(e.x,-e.y), l).rgb + textureLod(T, uv+vec2(-e.x,e.y), l).rgb; return c/16.; }
`;
  const F1 = HEAD + `uniform sampler2D prof, emit, board;
vec3 light(vec2 uv){ return soft(emit,uv,4.)*.55 + soft(emit,uv,5.)*.75 + soft(emit,uv,6.)*.95 + soft(emit,uv,7.)*1.15 + soft(emit,uv,8.)*1.0; }
void main(){
  vec2 s = vec2(gl_FragCoord.x, R.y - gl_FragCoord.y), uv = vec2(s.x, R.y - s.y)/R, q = (s - R*.5)/cam.z + cam.xy;
  // brick, with relief toward the light
  vec2 b = q/vec2(92., 31.); float row = floor(b.y); b.x += mod(row,2.)*.5; vec2 id = vec2(floor(b.x), row), f = fract(b); float jag = (vn(q*.42)-.5)*.05;
  float e = min(min(f.x,1.-f.x)*2.97, min(f.y,1.-f.y)) + jag, br = smoothstep(.055,.12,e), hh = br*(.8+.2*vn(q*.3)); vec2 gr = vec2(dFdx(hh), -dFdy(hh))*cam.z;
  vec3 alb = mix(vec3(.050,.046,.050), mix(vec3(.150,.082,.072), vec3(.105,.070,.078), h12(id)), br)*(.7+.5*fbm(q*.05));
  vec4 B = texture(board, uv); float bd = B.a; alb = mix(alb, B.rgb, bd); 
  vec3 L = light(uv); float eps = 26.; vec2 gl2 = vec2(dot(soft(emit,uv+vec2(eps,0.)/R,6.)-soft(emit,uv-vec2(eps,0.)/R,6.),vec3(.33)), dot(soft(emit,uv-vec2(0.,eps)/R,6.)-soft(emit,uv+vec2(0.,eps)/R,6.),vec3(.33))); vec2 dir = gl2/(length(gl2)+.004);
  float rel = 1. + (1.-bd)*clamp(dot(gr, -dir)*5., -.55, .9);
  vec3 col = alb*(vec3(.030,.036,.060) + L*3.1*rel);
  float gloss = bd*.05; col += L*gloss;
  // glass
  vec4 P = texture(prof, uv); float h = P.r;
  { vec4 sh = texture(prof, uv + vec2(-7.,10.)/R); col *= 1. - .38*step(.02,sh.r)*(1.-step(.02,h)); }   // tubes stand off the wall
  if (h > .02) {
    float hz = clamp((h-.1)/.9, 0., 1.), r = sqrt(max(0.,1.-hz*hz)); vec2 n = vec2(texture(prof, uv+vec2(1.2,0.)/R).r - texture(prof, uv-vec2(1.2,0.)/R).r, texture(prof, uv-vec2(0.,1.2)/R).r - texture(prof, uv+vec2(0.,1.2)/R).r); n = -n/(length(n)+.02)*r;
    vec3 E = texture(emit, uv).rgb; float lit = max(E.r,max(E.g,E.b)); float paint = P.g;
    vec3 gas = E*(1.5+1.6*hz) + vec3(1.)*pow(hz,3.)*lit*lit*1.25;
    vec3 off = vec3(.105,.108,.115)*(.45+.55*hz) + L*.42*(.5+.5*hz);
    vec3 g = mix(off, gas, smoothstep(.10,.55,lit)); float spec = smoothstep(.10,.0,abs(n.y+.52))*smoothstep(.2,.6,r); g += spec*(.10+.32*lit+L*.4); g = mix(g, g*.42 + L*.12, smoothstep(.80,1.,r));
    vec3 blk = vec3(.012) + spec*.10 + L*.05; col = mix(g, blk, paint);
    col = mix(texture(emit,uv).rgb*0. + col, col, 1.);
  }
  o = vec4(col, 1.);
}`;
  const F2 = HEAD + `uniform sampler2D surf, emit;
vec3 aces(vec3 x){ return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14), 0., 1.); }
void main(){
  vec2 s = vec2(gl_FragCoord.x, R.y - gl_FragCoord.y), uv = vec2(s.x, R.y - s.y)/R; float fy = (floorY - cam.y)*cam.z + R.y*.5; vec3 c;
  if (s.y < fy) c = textureLod(surf, uv, 0.).rgb; else {
    float d = (s.y-fy)/(R.y-fy+1.), z = 1./(.12+d); vec2 g = vec2((s.x-R.x*.5)*z*.010, z*3.2); float pud = smoothstep(.42,.60, fbm(g*vec2(.55,1.5)+3.)), as = vn(g*vec2(9.,26.));
    float rip = 0.; vec2 rd = vec2(0.); for(int i=0;i<7;i++){ float fi=float(i), ph = t*1.5+fi*.37, k=floor(ph); vec2 cc = vec2(h12(vec2(fi,k))*R.x, fy+ (R.y-fy)*(.12+.88*h12(vec2(k,fi+4.)))); vec2 dd=(s-cc)*vec2(1.,2.9); float rr=length(dd), w=fract(ph)*120.; float a = exp(-pow((rr-w)/7.,2.))*(1.-fract(ph)); rd += dd/(rr+1.)*a; }
    vec2 off = vec2((fbm(g*vec2(2.,5.)+t*.25)-.5)*22.*(1.-.75*pud) + rd.x*9., (as-.5)*16.*(1.-pud) + rd.y*9.); float my = fy - (s.y-fy)*2.45 + off.y;
    vec3 a = vec3(0.); float ws = 0.; for(int i=0;i<9;i++){ float k=(float(i)-4.)/4., w=exp(-k*k*2.); vec2 m = vec2(s.x+off.x, my + k*mix(120.,16.,pud)); a += textureLod(surf, vec2(m.x, R.y-m.y)/R, mix(4.2,1.6,pud)).rgb*w; ws += w; }
    vec3 rf = a/ws; vec3 base = vec3(.012,.013,.018)*(.6+.8*as) + soft(emit, vec2(s.x, R.y-(fy-40.))/R, 7.)*.045*(.5+as); c = base + rf*mix(.30,.72,pud)*(1.-.35*d); c += (1.-pud)*step(.985,h12(floor(s*.6)))*rf*1.2;
  }
  vec3 bl = soft(emit,uv,2.)*.30 + soft(emit,uv,3.5)*.26 + soft(emit,uv,5.)*.24 + soft(emit,uv,6.5)*.20 + soft(emit,uv,8.)*.14; c += bl*.95*(s.y<fy?1.:.4);
  // rain
  { float a=0.; for(int k=0;k<3;k++){ float fk=float(k), sc=mix(60.,22.,fk/2.); vec2 r = vec2(s.x + s.y*.10, s.y); float cx=floor(r.x/sc), sp=1900.-fk*420., ln=mix(300.,150.,fk/2.); float yy = r.y - t*sp + h12(vec2(cx,fk))*2400.; float cell=floor(yy/ln), u=fract(yy/ln), on=step(.80,h12(vec2(cx,cell+fk*9.))); a += on*smoothstep(1.,0.,abs(fract(r.x/sc)-.5)*sc/1.1)*smoothstep(0.,.5,u)*smoothstep(1.,.86,u)*(.55-.15*fk); } c += a*wet*(vec3(.05,.06,.08)+soft(emit,uv,6.)*.9); }
  vec2 v = uv-.5; c *= 1.-.75*dot(v,v); c = aces(c*1.12); c = pow(c, vec3(1./2.2)); c += (h12(s+fract(t)*91.)-.5)*.014; o = vec4(c,1.);
}`;
  const prog = fs => { const p = gl.createProgram(); for (const [k, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, fs]]) { const x = gl.createShader(k); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); gl.attachShader(p, x); } gl.bindAttribLocation(p, 0, 'p'); gl.linkProgram(p); return p; };
  const P1 = prog(F1), P2 = prog(F2), b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const tex = () => { const x = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, x); for (const [a, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, a, v); return x; };
  const tP = tex(), tE = tex(), tB = tex(), tS = tex(); gl.texStorage2D(gl.TEXTURE_2D, 11, gl.RGBA16F, W, H); const fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tS, 0); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  const up = (u, x, c, pre) => { gl.activeTexture(gl.TEXTURE0 + u); gl.bindTexture(gl.TEXTURE_2D, x); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, !!pre); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c.canvas); gl.generateMipmap(gl.TEXTURE_2D); };
  const uni = (p, o) => { gl.useProgram(p); const U = n => gl.getUniformLocation(p, n); gl.uniform2f(U('R'), W, H); gl.uniform4f(U('cam'), o.cam[0], o.cam[1], o.cam[2], 0); gl.uniform1f(U('t'), o.t); gl.uniform1f(U('floorY'), o.floorY); gl.uniform1f(U('wet'), o.wet ?? 1); return U; };
  const api = {
    canvas: cv, prof, emit, board,
    begin(cam) { for (const c of [prof, emit, board]) { c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'source-over'; if (c === board) c.clearRect(0, 0, W, H); else { c.fillStyle = '#000'; c.fillRect(0, 0, W, H); } c.setTransform(cam[2], 0, 0, cam[2], W / 2 - cam[0] * cam[2], H / 2 - cam[1] * cam[2]); c.lineCap = 'round'; c.lineJoin = 'round'; } },
    // one bent glass tube. w = outer diameter; color is what the gas gives; on = 0..1; caps = blacked-out electrodes at both ends
    tube(p, w, color, on = 1, o = {}) {
      const path = c => { c.beginPath(); p.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); if (o.closed) c.closePath(); };
      for (let i = 0; i < 9; i++) { const r = 1 - i / 9, h = Math.sqrt(1 - r * r) * .9 + .1, v = Math.round(255 * h); prof.strokeStyle = `rgb(${v},0,0)`; prof.lineWidth = w * r; path(prof); prof.stroke(); }
      if (on > .004) { const [r, g, b] = color; emit.strokeStyle = `rgb(${r * on | 0},${g * on | 0},${b * on | 0})`; emit.lineWidth = w * .72; path(emit); emit.stroke(); }
      if (o.caps !== false && !o.closed) for (const [a, b] of [[p[0], p[1]], [p[p.length - 1], p[p.length - 2]]]) { const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, k = Math.min(w * .9, L * .5), e = [a[0] + (b[0] - a[0]) / L * k, a[1] + (b[1] - a[1]) / L * k]; for (let i = 0; i < 7; i++) { const r = 1 - i / 7, h = Math.sqrt(1 - r * r) * .9 + .1; prof.strokeStyle = `rgb(${255 * h | 0},255,0)`; prof.lineWidth = w * 1.12 * r; prof.beginPath(); prof.moveTo(...a); prof.lineTo(...e); prof.stroke(); } emit.strokeStyle = '#000'; emit.lineWidth = w; emit.beginPath(); emit.moveTo(...a); emit.lineTo(...e); emit.stroke(); }
    },
    render(o) {
      up(0, tP, prof); up(1, tE, emit); up(2, tB, board, false); gl.viewport(0, 0, W, H);
      gl.bindFramebuffer(gl.FRAMEBUFFER, fb); { const U = uni(P1, o); gl.uniform1i(U('prof'), 0); gl.uniform1i(U('emit'), 1); gl.uniform1i(U('board'), 2); gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, null); gl.drawArrays(gl.TRIANGLES, 0, 3); }
      gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, tS); gl.generateMipmap(gl.TEXTURE_2D); gl.bindFramebuffer(gl.FRAMEBUFFER, null); { const U = uni(P2, o); gl.uniform1i(U('surf'), 3); gl.uniform1i(U('emit'), 1); gl.drawArrays(gl.TRIANGLES, 0, 3); }
    },
  };
  return api;
}
