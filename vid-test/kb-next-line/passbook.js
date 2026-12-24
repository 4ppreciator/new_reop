// The narrator's body: a passbook page under a macro lens, printed by a dot-matrix head. WebGL2, two passes:
//   1. the print head (signed-distance raymarch, half resolution, with depth) 2. the page: ray → plane, every pin strike
//   evaluated in the shader (ragged ribbon ink, a pressed crater, paper fibre), depth of field from the circle of confusion.
// World unit = one pin (dot). x right, y down the page, z towards the viewer.
const VS = `#version 300 es
in vec2 p; void main(){ gl_Position = vec4(p, 0., 1.); }`;
const COMMON = `#version 300 es
precision highp float; precision highp int;
uniform vec2 R; uniform vec3 eye, cx, cy, cz; uniform float fl;
uniform vec4 head;      // x, y (row centre), lift, 1 = present
uniform float hit;      // 1 on the frame a pin fires
uniform vec3 keyC, ambC; uniform vec3 L;
float h21(vec2 p){ p = fract(p*vec2(123.34, 456.21)); p += dot(p, p+45.32); return fract(p.x*p.y); }
vec2 h22(vec2 p){ return vec2(h21(p), h21(p+17.17)); }
float vn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x), mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x), f.y); }
float fbm(vec2 p){ float s=0., a=.5; for(int i=0;i<4;i++){ s+=a*vn(p); p=p*2.03+17.1; a*=.5; } return s; }
`;
const FS_HEAD = COMMON + `
layout(location=0) out vec4 o; layout(location=1) out vec4 od;
float bx2(vec2 p, vec2 b){ vec2 q=abs(p)-b; return length(max(q,0.))+min(max(q.x,q.y),0.); }
float bx3(vec3 p, vec3 b, float r){ vec3 q=abs(p)-b+r; return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-r; }
// nose cone: a tapered block; ribbon: a thin band wrapped round it; body: a finned die-cast block with a cable clamp
float nose(vec3 p){ float k=clamp((p.z-1.2)/46.,0.,1.); p.y+=k*k*7.; vec2 hb=mix(vec2(2.0,9.4), vec2(8.5,12.5), k*k*(1.5-.5*k)); return max(bx2(p.xy,hb)-.5, max(1.2-p.z, p.z-50.))*.72; }
vec2 mapS(vec3 p){
  float n=nose(p); vec2 r=vec2(n,1.);
  float rb=max(abs(n-.55)-.16, abs(p.y)-8.6); rb=max(rb, p.z-40.); if(rb<r.x) r=vec2(rb,2.);
  vec3 q=p-vec3(0.,-9.,72.); float b=bx3(q, vec3(21.,18.,23.), 2.5);
  float sl=bx2(vec2(mod(q.z+20.,5.)-2.5, abs(q.x)-21.), vec2(1.3,6.)); b=max(b,-max(sl, abs(q.z-3.)-17.));
  float sy=bx2(vec2(mod(q.z+20.,5.)-2.5, abs(q.y)-18.), vec2(1.3,4.)); b=max(b,-max(sy, abs(q.z-3.)-17.));
  if(b<r.x) r=vec2(b,3.);
  float pl=bx3(p-vec3(0.,-8.,50.), vec3(26.,15.,1.4), .7); if(pl<r.x) r=vec2(pl,4.);
  return r;
}
vec3 env(vec3 d){ // a dark room with one warm softbox and one cool strip
  float a=smoothstep(.55,.95, dot(d, normalize(vec3(-.6,-.45,.55)))), b=smoothstep(.80,.97, dot(d, normalize(vec3(.85,.35,.25))));
  return vec3(.018,.022,.034)*(1.2+d.z) + keyC*a*.95 + vec3(.20,.34,.52)*b*.9 + keyC*vec3(.62,.56,.48)*.55*smoothstep(.25,-.75,d.z)*(.6+.4*smoothstep(.6,-.6,d.x)) + vec3(.05,.07,.10)*smoothstep(-.3,.6,d.y);
}
void main(){
  vec2 px=vec2(gl_FragCoord.x, R.y-gl_FragCoord.y)-R*.5;
  vec3 rd=normalize(cz*fl+cx*px.x+cy*px.y), ro=eye-vec3(head.xy, head.z);
  o=vec4(0.); od=vec4(0.); if(head.w<.5) return;
  vec3 lo=vec3(-28.,-29.,-1.), hi=vec3(28.,14.,97.), iv=1./rd, a=(lo-ro)*iv, b=(hi-ro)*iv, mn=min(a,b), mx=max(a,b);
  float t0=max(max(mn.x,mn.y),max(mn.z,0.)), t1=min(mx.x,min(mx.y,mx.z)); if(t1<t0) return;
  float t=t0; vec2 h=vec2(1.); int i=0;
  for(;i<90;i++){ h=mapS(ro+rd*t); if(h.x<.012*max(1.,t*.02)||t>t1) break; t+=h.x*.9; }
  if(t>t1||h.x>.4) return;
  vec3 p=ro+rd*t; vec2 e=vec2(.03,0.);
  vec3 n=normalize(vec3(mapS(p+e.xyy).x-mapS(p-e.xyy).x, mapS(p+e.yxy).x-mapS(p-e.yxy).x, mapS(p+e.yyx).x-mapS(p-e.yyx).x));
  vec3 rf=reflect(rd,n); float fr=pow(1.-max(dot(n,-rd),0.),4.), df=max(dot(n,L),0.);
  float ao=clamp(mapS(p+n*2.).x/2.,0.,1.)*.6+.4; vec3 c;
  if(h.y<1.5){ float br=.5+.5*vn(vec2(p.z*3.,p.x*.4+p.y*.4)); n=normalize(n+vec3(0.,0.,(br-.5)*.12)); c=env(reflect(rd,n))*vec3(.92,.90,.86)*(.75+.25*br)+vec3(.05)*df*keyC; }
  else if(h.y<2.5){ float w=.5+.5*sin((p.x+p.z)*9.)*sin(p.y*9.); c=vec3(.012,.012,.020)+keyC*df*.055*(.6+.6*w)+env(rf)*(.03+.10*fr); }
  else if(h.y<3.5){ c=vec3(.030,.032,.040)*(.3+df)*keyC+env(rf)*(.16+.6*fr); }
  else { c=vec3(.10,.11,.13)*(.25+df)*keyC*.8+env(rf)*(.16+.5*fr); }
  c*=ao; float zv=dot(p+vec3(head.xy,head.z)-eye, cz);
  o=vec4(max(c,0.), 1.); od=vec4(zv,0.,0.,1.);
}`;
const FS_PAGE = COMMON + `
uniform sampler2D dotM, H, HD, pic, pic2; uniform float picA2, pre, ruleK, ruleB; uniform vec4 picR2; uniform vec2 mapS2; uniform float rev[40]; uniform float row0, pitch;
uniform float focus, aper, wear, fade; uniform vec4 pool; uniform vec4 page; uniform float rules; uniform float headK, headA, expo, picA, guilA, ringK;
uniform vec3 paperC, inkC, lineC; uniform vec4 picR;
out vec4 o;
float vis(vec2 k){ int r=int(floor((k.y-row0)/pitch)); if(r<0) return pre; if(r>=40) return 0.; float v=rev[r]; return v>-1.5?step(k.x,v):step(-v,k.x); }   // below −1.5: revealed from the right, back to x = −v
// one tap of printed ink. r = blur radius in pins. nrm collects the crater slope
float strike(vec2 p, float r, inout vec2 nrm, inout float gl){
  vec2 c=floor(p); float a=0.;
  for(int j=-1;j<=1;j++) for(int i=-1;i<=1;i++){
    vec2 k=c+vec2(i,j); if(k.x<0.||k.y<0.||k.x>=mapS2.x||k.y>=mapS2.y) continue;
    float on=texelFetch(dotM, ivec2(k), 0).r*vis(k); if(on<.5) continue;
    vec2 h=h22(k*1.31), q=p-(k+.5+(h-.5)*.13); float d=length(q), rag=(vn(p*7.)-.5)*.13+(vn(p*19.)-.5)*.05;
    float rad=.555+.05*(h.x-.5)+rag; float sd=.035+r*.85;
    float m=1.-smoothstep(rad-sd, rad+sd, d);
    float dens=.93+.07*h.y; dens*=1.-wear*(.18+.82*step(.70,h.x))*vn(k*.7+p*2.6);
    a=max(a, m*dens);
    nrm+=normalize(q+1e-4)*smoothstep(.25,.62,d)*smoothstep(.95,.62,d)*(1.-smoothstep(.1,.5,r));
    gl+=m*h.y;
  }
  return a;
}
float inkBlur(vec2 p, float r){ // golden-angle taps over mips
  float s=0., lod=max(0., log2(max(r,.5)*1.15)); float a0=h21(gl_FragCoord.xy)*6.283;
  for(int i=0;i<7;i++){ float f=float(i)+.5, a=a0*.15+f*2.39996, q=sqrt(f/7.)*r*.95; vec2 u=p+vec2(cos(a),sin(a))*q; if(u.x<0.||u.y<0.||u.x>mapS2.x||u.y>mapS2.y) continue;
    s+=textureLod(dotM, u/mapS2, lod).r*vis(floor(vec2(u.x, u.y))); }
  return clamp(s/7.*.98,0.,1.);
}
float ln(float x, float w, float r){ return (1.-smoothstep(w*.5-r*.5-.02, w*.5+r+.02, abs(x)))*clamp(w/(w+r*1.4),0.,1.); }
void main(){
  vec2 px=vec2(gl_FragCoord.x, R.y-gl_FragCoord.y)-R*.5;
  vec3 rd=normalize(cz*fl+cx*px.x+cy*px.y); vec3 col=vec3(0.);
  float s=-eye.z/min(rd.z,-1e-4); vec2 p=(eye+rd*s).xy; float zv=s*dot(rd,cz);
  float fp=zv/fl/sqrt(max(.08,-rd.z)); float coc=aper*abs(zv-focus)/focus; float r=coc+fp*.45;
  bool on=rd.z<-1e-3 && p.x>page.x && p.x<page.z && p.y>page.y && p.y<page.w;
  if(on){
    // paper: cloud, fibre, tooth
    float detail=1.-smoothstep(.10,.55,r); vec2 g=vec2(0.);
    vec3 pc=paperC*(1.+.06*(fbm(p*.045)-.5));
    if(detail>0.){ float e=.06; vec2 wq=p+vec2(vn(p*.35),vn(p*.35+9.))*.7;
      #define FB(q,an) smoothstep(.66,.98,vn(mat2(cos(an),sin(an),-sin(an),cos(an))*(q)*vec2(.42,5.4)))
      #define HT(q) (FB(q,.5)*.5+FB((q)+31.,2.0)*.5+FB((q)+77.,-.75)*.5+vn((q)*2.3)*.34+vn((q)*6.)*.22+vn((q)*15.)*.10)
      float a=HT(wq); g=vec2(HT(wq+vec2(e,0.))-a, HT(wq+vec2(0.,e))-a)/e*.030*detail; pc*=1.+.045*(a-.4)*detail; }
    // pre-printed security pattern and rules
    float w=sin(p.x*.115+3.*sin(p.y*.031)+1.8*sin(p.x*.019))*7.+sin(p.x*.047-p.y*.02)*5.;
    float w2=cos(p.x*.093-2.6*sin(p.y*.027))*8.-p.x*.02;
    float ga=max(ln(mod(p.y+w,5.2)-2.6,.42,r), ln(mod(p.y+w2,5.2)-2.6,.42,r)); float gm=mix(ga,.13,smoothstep(1.2,3.2,r));
    pc=mix(pc, pc*lineC, gm*.42*guilA);
    if(rules>0.){ float pk=p.y<row0-1.?pitch*ruleK:pitch*ruleB; float yy=mod(p.y-row0+pk*.5, pk)-pk*.5; pc=mix(pc, pc*lineC*lineC, ln(yy,.55,r)*.75*rules); }
    if(picA>0.){ vec2 u=(p-picR.xy)/(picR.zw-picR.xy); if(u.x>0.&&u.x<1.&&u.y>0.&&u.y<1.){ vec4 t=textureLod(pic,u,max(0.,log2(r*float(textureSize(pic,0).x)/(picR.z-picR.x)))); pc=mix(pc, t.rgb*t.rgb, t.a*picA); } }
    if(picA2>0.){ vec2 u=(p-picR2.xy)/(picR2.zw-picR2.xy); if(u.x>0.&&u.x<1.&&u.y>0.&&u.y<1.){ vec4 t=textureLod(pic2,u,max(0.,log2(r*float(textureSize(pic2,0).x)/(picR2.z-picR2.x)))); vec3 q=t.a>.002?t.rgb/t.a:vec3(1.); pc=mix(pc, q*q, t.a*picA2); } }
    // ink
    vec2 nd=vec2(0.); float gl2=0., k=0.;
    if(r<.95) k=strike(p,r,nd,gl2);
    if(r>.55) k=mix(k, inkBlur(p,r), smoothstep(.55,.95,r));
    k*=fade;
    vec3 n=normalize(vec3(-g+nd*.62*ringK*fade, 1.));
    float df=max(dot(n,L),0.)/L.z; df=mix(1.,df,.85);
    vec3 v=-rd, hv=normalize(v+L); float sp=pow(max(dot(n,hv),0.),26.);
    vec3 alb=mix(pc, inkC, k*.985);
    // light pool, head shadow, falloff
    float lp=1.-smoothstep(pool.z*(1.-pool.w), pool.z*(1.+pool.w), length((p-pool.xy)*vec2(1.,1.25)));
    float sh=1.; if(head.w>.5){ vec2 q=p-head.xy-vec2(5.,4.)*(1.+head.z*.05); vec2 b=abs(q)-vec2(5.,10.); float d=length(max(b,0.))+min(max(b.x,b.y),0.); sh=mix(1., smoothstep(-7.,24.+head.z,d), .66*headA); }
    col=alb*(ambC+keyC*df*lp*sh)+keyC*sp*k*.035*lp*sh;
  } else { col=vec3(.004,.005,.008); }
  // print head, blurred by its own circle of confusion
  if(head.w>.5&&headA>0.){
    vec2 uv=vec2(gl_FragCoord.xy)/R; float near=textureLod(H,uv,6.).a+textureLod(H,uv,7.).a;
    if(near>.0005){ // scatter as gather: a tap counts only if its own circle of confusion reaches this pixel
      const float N=52.; const float MR=120.; vec4 acc=vec4(0.); float a0=h21(gl_FragCoord.xy)*.6;
      for(float i=0.;i<N;i++){ float f=(i+.5)/N, q=f*sqrt(f)*MR+.35, a=a0+i*2.39996; vec2 u=uv+vec2(cos(a),sin(a))*q/R; float lod=clamp(log2(q*.20+1.),0.,4.);
        vec4 dd=textureLod(HD,u,lod); if(dd.a<.01) continue; float zh=dd.r/dd.a, c=clamp(aper*abs(zh-focus)/focus*fl/max(zh,1.)*.5,.9,MR);
        float w=smoothstep(c+1.5,c-1.5-.12*c,q); if(w<=0.) continue; float fr=pow(min(c/MR,1.),1./1.5); acc+=textureLod(H,u,lod)*w/max(fr*N,1.); }
      float ca=clamp(acc.a,0.,1.); if(acc.a>1e-4) acc.rgb*=ca/acc.a; col=col*(1.-ca*headA)+acc.rgb*headA*headK; } }
  col*=expo; vec2 q=px/R; col*=1.-1.05*dot(q,q);
  col=col*(1.+col*.42)/(1.+col*.62); col=pow(clamp(col,0.,1.),vec3(1./2.2)); col+=(h21(gl_FragCoord.xy+.5)-.5)/255.;
  o=vec4(col,1.);
}`;
const hex = s => { const n = parseInt(s.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255].map(v => Math.pow(v / 255, 2.2)); };
const nrm = v => { const l = Math.hypot(...v); return v.map(x => x / l); };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

export function makePassbook(W = 1920, H = 1080) {
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const gl = cv.getContext('webgl2', { preserveDrawingBuffer: true, antialias: false, alpha: false }); if (!gl) throw new Error('webgl2 unavailable');
  const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error('passbook shader: ' + gl.getShaderInfoLog(x)); return x; };
  const prog = fs => { const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs)); gl.bindAttribLocation(p, 0, 'p'); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); const c = {}; return { p, u: n => c[n] ??= gl.getUniformLocation(p, n) }; };
  const PH = prog(FS_HEAD), PP = prog(FS_PAGE);
  const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const tex = () => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); return t; };
  const tDot = tex(), tHead = tex(), tHD = tex(), tPic = tex(), tPic2 = tex(); const HW = W >> 1, HH = H >> 1; if (!gl.getExtension('EXT_color_buffer_float')) throw new Error('float targets unavailable');
  for (const t of [tHead, tHD]) { gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, HW, HH, 0, gl.RGBA, gl.HALF_FLOAT, null); }
  const fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tHead, 0); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT1, gl.TEXTURE_2D, tHD, 0); gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]);
  for (const t of [tPic, tPic2]) { gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([255, 255, 255, 0])); gl.generateMipmap(gl.TEXTURE_2D); }
  let map = [1, 1];
  return {
    canvas: cv,
    // rows: [{ y, x, d: dots() }] stamped into a pin map of w × h
    setMap(w, h, rows) {
      const a = new Uint8Array(w * h);
      for (const { x, y, d } of rows) for (let i = 0; i < d.n; i++) { const X = d.x[i] + x | 0, Y = d.y[i] + y | 0; if (X >= 0 && Y >= 0 && X < w && Y < h) a[Y * w + X] = 255; }
      gl.bindTexture(gl.TEXTURE_2D, tDot); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, w, h, 0, gl.RED, gl.UNSIGNED_BYTE, a); gl.generateMipmap(gl.TEXTURE_2D); map = [w, h];
    },
    setPic(img) { gl.bindTexture(gl.TEXTURE_2D, tPic); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img); gl.generateMipmap(gl.TEXTURE_2D); },
    // the second slot is premultiplied, so a print of loose dots keeps its colour when it is minified
    setPic2(img) { gl.bindTexture(gl.TEXTURE_2D, tPic2); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.generateMipmap(gl.TEXTURE_2D); },
    render(o) {
      const eye = o.eye, cz = nrm([o.at[0] - eye[0], o.at[1] - eye[1], (o.at[2] || 0) - eye[2]]);
      let up = o.roll ? [Math.sin(o.roll), Math.cos(o.roll), 0] : [0, 1, 0];            // y grows down the page = down the screen
      if (Math.abs(cz[1]) > .98) up = [0, 0, -1];
      const cx = nrm(cross(cz, up)), cy = cross(cx, cz);
      const fl = (o.vh || H) / 2 / Math.tan((o.fov || 30) * Math.PI / 360);
      const foc = o.focusAt ? (o.focusAt[0] - eye[0]) * cz[0] + (o.focusAt[1] - eye[1]) * cz[1] + ((o.focusAt[2] || 0) - eye[2]) * cz[2] : o.focus;
      const Ld = nrm(o.L || [-.62, -.46, .50]), key = (o.key || [1.0, .86, .66]).map(v => v * (o.keyI ?? 1)), amb = (o.amb || [.10, .13, .19]).map(v => v * (o.ambI ?? 1));
      const com = (P, w, h) => { gl.useProgram(P.p); gl.uniform2f(P.u('R'), w, h); gl.uniform3f(P.u('eye'), ...eye); gl.uniform3f(P.u('cx'), ...cx); gl.uniform3f(P.u('cy'), ...cy); gl.uniform3f(P.u('cz'), ...cz); gl.uniform1f(P.u('fl'), fl * w / W);
        gl.uniform4f(P.u('head'), ...(o.head || [0, 0, 0, 0])); gl.uniform1f(P.u('hit'), o.hit || 0); gl.uniform3f(P.u('L'), ...Ld); gl.uniform3f(P.u('keyC'), ...key); gl.uniform3f(P.u('ambC'), ...amb); };
      const hd = o.head && o.head[3] > .5;
      if (hd) { gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.viewport(0, 0, HW, HH); com(PH, HW, HH); gl.drawArrays(gl.TRIANGLES, 0, 3); for (const t of [tHead, tHD]) { gl.bindTexture(gl.TEXTURE_2D, t); gl.generateMipmap(gl.TEXTURE_2D); } }
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H); com(PP, W, H);
      const u = PP.u; gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tDot); gl.uniform1i(u('dotM'), 0); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, tHead); gl.uniform1i(u('H'), 1); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, tPic); gl.uniform1i(u('pic'), 2); gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, tHD); gl.uniform1i(u('HD'), 3); gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D, tPic2); gl.uniform1i(u('pic2'), 4); gl.activeTexture(gl.TEXTURE0);
      gl.uniform2f(u('mapS2'), ...map); const rv = new Float32Array(40).fill(-1); (o.reveal || []).forEach((v, i) => { rv[i] = v; }); gl.uniform1fv(u('rev'), rv);
      gl.uniform1f(u('row0'), o.row0 ?? 0); gl.uniform1f(u('pitch'), o.pitch ?? 32); gl.uniform1f(u('focus'), foc); gl.uniform1f(u('aper'), o.aper ?? 1); gl.uniform1f(u('wear'), o.wear ?? .25); gl.uniform1f(u('fade'), o.fade ?? 1);
      gl.uniform4f(u('pool'), ...(o.pool || [0, 0, 1e5, .3])); gl.uniform4f(u('page'), ...(o.page || [-1e5, -1e5, 1e5, 1e5])); gl.uniform1f(u('rules'), o.rules ?? 1); gl.uniform1f(u('headA'), o.headA ?? 1); gl.uniform1f(u('headK'), o.headK ?? 1); gl.uniform1f(u('expo'), o.expo ?? 1);
      gl.uniform1f(u('picA'), o.picA ?? 0); gl.uniform4f(u('picR'), ...(o.picR || [0, 0, 1, 1])); gl.uniform1f(u('picA2'), o.picA2 ?? 0); gl.uniform4f(u('picR2'), ...(o.picR2 || [0, 0, 1, 1])); gl.uniform1f(u('pre'), o.pre ?? 0); gl.uniform1f(u('ruleK'), o.ruleK ?? 1); gl.uniform1f(u('ruleB'), o.ruleB ?? 1); gl.uniform1f(u('guilA'), o.guil ?? 1); gl.uniform1f(u('ringK'), o.press ?? 1);
      gl.uniform3f(u('paperC'), ...hex(o.paper || '#F1EADB')); gl.uniform3f(u('inkC'), ...hex(o.ink || '#11133B')); gl.uniform3f(u('lineC'), ...hex(o.line || '#8FC3B4'));
      gl.drawArrays(gl.TRIANGLES, 0, 3); return cv;
    },
    // page point → screen px for the same camera (for match cuts and text boxes)
    project(o, p) {
      const eye = o.eye, cz = nrm([o.at[0] - eye[0], o.at[1] - eye[1], (o.at[2] || 0) - eye[2]]); let up = o.roll ? [Math.sin(o.roll), Math.cos(o.roll), 0] : [0, 1, 0]; if (Math.abs(cz[1]) > .98) up = [0, 0, -1];
      const cx = nrm(cross(cz, up)), cy = cross(cx, cz), fl = (o.vh || H) / 2 / Math.tan((o.fov || 30) * Math.PI / 360);
      const d = [p[0] - eye[0], p[1] - eye[1], (p[2] || 0) - eye[2]], z = d[0] * cz[0] + d[1] * cz[1] + d[2] * cz[2];
      return [W / 2 + (d[0] * cx[0] + d[1] * cx[1] + d[2] * cx[2]) / z * fl, H / 2 + (d[0] * cy[0] + d[1] * cy[1] + d[2] * cy[2]) / z * fl, z];
    },
  };
}
