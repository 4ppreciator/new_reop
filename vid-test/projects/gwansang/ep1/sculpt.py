# 가상의 탐관오리 얼굴 조각: 표준 얼굴 모형(사람 사진 아님)을 변형하고 주름, 눈, 수염, 사모, 관복을 얹는다
import numpy as np,cv2,os
from scipy.interpolate import RBFInterpolator
from scipy.ndimage import gaussian_filter as G, distance_transform_edt as EDT, zoom
os.chdir(os.path.dirname(os.path.abspath(__file__))); rng=np.random.default_rng(7)
X0,X1,Y0,Y1,PX=-18,18,-38,18,64          # cm 영역과 해상도
W,H=(X1-X0)*PX,(Y1-Y0)*PX
C=np.array([[float(v) for v in l.split()[1:4]] for l in open('../storyboard/cache/canon.obj') if l.startswith('v ')])
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1)); g=lambda x,y,cx,cy,sx,sy:np.exp(-((x-cx)/sx)**2-((y-cy)/sy)**2)
def deform(P):
    x,y,z=P.T.copy(); low=ss(-1,-9,y)
    x=x*(1-.17*low)*(.95); y=np.where(y<0,y*1.13,y*1.03)
    s=np.abs(x)
    z=z+1.15*g(s,y,4.9,.1,1.7,1.5)-1.25*g(s,y,4.4,-4.6,1.7,2.3)        # 솟은 광대, 꺼진 볼
    z=z+.75*g(x,y,0,1.6,.85,1.5)+.55*g(x,y,0,-1.7,1.0,.9)              # 매부리코
    z=z-.55*g(s,y,3.1,2.9,1.7,.9)+.55*g(s,y,3.2,4.9,2.4,.7)            # 깊은 눈, 눈썹뼈
    z=z+.5*g(x,y,0,7.4,4,1.6)+.7*g(x,y,0,-9.6,1.5,1.1)
    return np.c_[x,y,z]
V=deform(C); LM=V
oval=[10,338,297,332,284,251,389,356,454,323,361,288,397,365,379,378,400,377,152,148,176,149,150,136,172,58,132,93,234,127,162,21,54,103,67,109]
c=V[oval].mean(0); pts=[V]
for f,dz in((1.10,-1.6),(1.28,-3.4),(1.6,-5)): r=V[oval].copy(); r[:,:2]=c[:2]+(r[:,:2]-c[:2])*f; r[:,2]=r[:,2]*.6+dz; pts.append(r)
A=np.vstack(pts); q=8; gx=np.linspace(-12,12,24*q+1); gy=np.linspace(-15,13,28*q+1); MX,MY=np.meshgrid(gx,gy)
Z=RBFInterpolator(A[:,:2],A[:,2],neighbors=40,smoothing=.004)(np.c_[MX.ravel(),MY.ravel()]).reshape(MX.shape)
xx=(np.arange(W)+.5)/PX+X0; yy=Y1-(np.arange(H)+.5)/PX
mapx=((xx+12)*q).astype(np.float32); mapy=((yy+15)*q).astype(np.float32)
mx,my=np.meshgrid(mapx,mapy); z=cv2.remap(Z.astype(np.float32),mx,my,cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE); z=G(z,5)
x,y=np.meshgrid(xx.astype(np.float32),yy.astype(np.float32))
p=lambda a:np.round((np.array(a,float)-[X0,Y1])*[PX,-PX]*16).astype(np.int32)
def curve(P,n=60):
    P=np.array(P,float); t=np.linspace(0,1,len(P)); from scipy.interpolate import make_interp_spline
    return make_interp_spline(t,P,k=min(3,len(P)-1))(np.linspace(0,1,n))
def line(im,P,w,v=255): cv2.polylines(im,[p(curve(P))],False,v,max(1,int(round(w*PX))),cv2.LINE_AA,4)
def poly(P,smooth=True):
    im=np.zeros((H,W),np.uint8); cv2.fillPoly(im,[p(curve(P,160) if smooth else P)],255,cv2.LINE_AA,4); return im.astype(np.float32)/255
def carve(P,amp,w,taper=True):
    global z
    Q=curve(P,90); im=np.full((H,W),255,np.uint8); cv2.polylines(im,[p(Q)],False,0,1,cv2.LINE_8,4); d=EDT(im)/PX
    t=np.ones_like(d)
    if taper: e0=np.hypot(x-Q[0,0],y-Q[0,1]); e1=np.hypot(x-Q[-1,0],y-Q[-1,1]); t=ss(0,1.1,e0)*ss(0,1.1,e1)
    z-=(amp*np.exp(-(d/w)**2)*t).astype(np.float32); z+=(amp*.45*np.exp(-((d-2*w)/w)**2)*t).astype(np.float32)
M=lambda P:[(-a,b) for a,b in P]
# 눈 (가늘고 치켜 올라간)
inn,out=(1.75,2.25),(5.05,3.25); up=[inn,(2.6,2.98),(3.7,3.42),out]; lo=[out,(4.1,2.66),(2.8,2.28),inn]
alb=np.full((H,W),.80,np.float32); eye=np.zeros((H,W),np.float32)
for sgn in(1,-1):
    f=(lambda P:P) if sgn==1 else M
    e=np.zeros((H,W),np.uint8); cv2.fillPoly(e,[p(np.vstack([curve(f(up)),curve(f(lo))]))],255,cv2.LINE_AA,4); e=e.astype(np.float32)/255; eye=np.maximum(eye,e)
    z=z*(1-e)+(z.copy()-.25+.35*g(x,y,sgn*3.4,2.85,1.6,.9))*e
    ix,iy=sgn*3.35,2.92; r=np.hypot(x-ix,y-iy); iris=1-ss(.56,.62,r); pup=1-ss(.24,.29,r)
    col=.93-.25*ss(.9,1.8,np.abs(x-ix)); col=col*(1-iris)+(.20+.13*ss(.25,.6,r))*iris; col=col*(1-pup)+.02*pup
    hl=1-ss(.10,.15,np.hypot(x-ix+.2,y-iy-.2)); col=np.maximum(col,hl); alb=alb*(1-e)+col*e
    for P,w,v in((f(up),.17,.03),(f(lo),.05,.25)):
        im=np.zeros((H,W),np.uint8); line(im,P,w); m=im.astype(np.float32)/255; alb=alb*(1-m)+v*m
    carve(f([(1.9,2.95),(2.9,3.75),(4.1,4.1),(5.5,3.75)]),.20,.12); carve(f([(1.7,1.75),(2.8,1.25),(4.1,1.45),(5.1,2.2)]),.22,.16); carve(f([(2.0,1.1),(3.2,.6),(4.4,.9)]),.12,.14)
    for a in(-.25,.15,.55): carve(f([(5.5,3.1+a*.6),(6.3,3.15+a*1.6),(7.0,3.1+a*2.6)]),.12,.08)
    carve(f([(1.75,-1.3),(2.6,-2.6),(3.15,-4.3),(3.1,-5.6)]),.42,.22)         # 팔자주름
    carve(f([(2.55,-5.6),(2.9,-6.7),(2.7,-7.9)]),.22,.18); carve(f([(5.9,-1.6),(5.3,-3.2),(4.9,-5.0)]),.2,.3)
    carve(f([(.42,3.4),(.55,4.3),(.38,5.2)]),.26,.13)
    n=poly(f([(.45,-2.42),(.95,-2.18),(1.35,-2.4),(.95,-2.62),(.45,-2.42)])); alb=alb*(1-n)+.04*n
for h0,b in((5.9,.35),(6.7,.4),(7.5,.42)): carve([(-4.6,h0-.15),(-2.2,h0+b),(0,h0+.05),(2.2,h0+b),(4.6,h0-.15)],.16,.13)
# 입
mth=[(-2.55,-5.45),(-1.3,-4.78),(-.35,-4.7),(0,-4.82),(.35,-4.7),(1.3,-4.78),(2.55,-5.45)]
lip=poly(mth+[(1.3,-5.55),(0,-5.75),(-1.3,-5.55),(-2.55,-5.45)]); lip=np.maximum(lip,poly([(-2.3,-5.25),(-.6,-4.15),(0,-4.3),(.6,-4.15),(2.3,-5.25),(0,-4.85),(-2.3,-5.25)])); alb=alb*(1-G(lip,3))+.50*G(lip,3)
im=np.zeros((H,W),np.uint8); line(im,mth,.11); m=im.astype(np.float32)/255; alb=alb*(1-m)+.03*m; carve(mth,.3,.16)
# 털: 눈썹, 콧수염, 턱수염
hair=np.zeros((H,W),np.uint8)
def hairs(n,root,tip,w,jit,bend):
    for _ in range(n):
        u=rng.random(); a=np.array(root(u))+rng.normal(0,jit,2); b=np.array(tip(u))+rng.normal(0,jit*2.2,2); mid=(a+b)/2+np.array(bend(u))+rng.normal(0,jit,2)
        Q=curve([a,mid,b],24); k=len(Q)
        for i in range(0,k-1,3): cv2.polylines(hair,[p(Q[i:i+4])],False,255,max(1,int(w*PX*(1-i/k)**.7)),cv2.LINE_AA,4)
for s in(1,-1):
    hairs(330,lambda u:(s*(1.0+4.6*u),3.95+1.75*u-.35*u*u),lambda u:(s*(1.9+5.3*u),4.55+2.25*u),.05,.10,lambda u:(0,.1))
    hairs(150,lambda u:(s*(.35+2.1*u),-3.75-.75*u),lambda u:(s*(2.7+1.7*u),-7.3-3.6*u),.05,.10,lambda u:(s*(.9+.3*u),.9))
hairs(420,lambda u:(-1.5+3*u,-6.9-1.9*np.sin(np.pi*u)),lambda u:((-1.5+3*u)*.55,-17.5-3.5*np.sin(np.pi*u)),.06,.22,lambda u:((u-.5)*1.6,.2))
hm=np.clip(hair.astype(np.float32)/255*1.1,0,1)
# 얼굴 외곽, 귀, 목
ov=np.zeros((H,W),np.uint8); cv2.fillPoly(ov,[p(curve(np.vstack([V[oval][:,:2],V[oval[0],:2]]),300))],255,cv2.LINE_AA,4); face=ov.astype(np.float32)/255
ear=np.zeros((H,W),np.float32)
for s in(1,-1):
    e=poly([(s*6.9,2.9),(s*8.1,3.7),(s*8.6,2.2),(s*8.1,-.2),(s*7.5,-1.9),(s*6.7,-1.3)]); ear=np.maximum(ear,e); d=EDT(e>.5)/PX
    ez=-5.2+1.0*np.sqrt(np.clip(d/.8,0,1))-.7*g(x,y,s*7.5,1.1,.35,1.1); z=np.where((e>.5)&(face<.5),ez,z)
neck=poly([(-4.4,-6),(-4.6,-11),(-5.8,-16.6),(5.8,-16.6),(4.6,-11),(4.4,-6)],False); nz=-6.2+3.0*np.sqrt(np.clip(1-(x/5.6)**2,0,1))
body=np.maximum(face,ear); nk=(neck>.5)&(body<.5); z=np.where(nk,nz,z); alb=np.where(nk,.58,alb)
# 관복 (단령)
robe=poly([(-4.9,-12.2),(-9,-14.3),(-15.5,-17.2),(-18.5,-24),(-19,-39),(19,-39),(18.5,-24),(15.5,-17.2),(9,-14.3),(4.9,-12.2)],False)
cr=np.hypot(x/5.6,(y+11.6)/4.3); robe=robe*ss(.93,.96,cr); rz=-7+3.2*np.sqrt(np.clip(1-(x/20)**2,0,1))+.35*np.sin(x*1.1+.25*y+1.2*np.sin(y*.3))*ss(-15,-22,y)
R=robe>.5; z=np.where(R,rz,z); alb=np.where(R,.26,alb); col=(ss(.95,.97,cr)-ss(1.10,1.12,cr))*robe; alb=alb*(1-col)+.95*col; col2=(ss(1.12,1.14,cr)-ss(1.17,1.19,cr))*robe; alb=alb*(1-col2)+.03*col2
bd=(np.abs(x)<5.4)&(np.abs(y+28)<5.4)&R; edge=(np.maximum(np.abs(x),np.abs(y+28))>4.9); rr=np.hypot(x,y+28); ptn=np.where((rr<4.1)&(rr>3.3)|((np.maximum(np.abs(x),np.abs(y+28))<1.5)&(np.maximum(np.abs(x),np.abs(y+28))>1.0)),.95,np.where(rr<4.1,.62,.06)); alb=np.where(bd,np.where(edge,.9,ptn),alb)
# 사모
hat1=poly([(-7.15,6.7),(-7.45,8.6),(-7.0,11.0),(7.0,11.0),(7.45,8.6),(7.15,6.7),(3.6,7.75),(0,8.05),(-3.6,7.75)],False); hat2=poly([(-5.9,10.6),(-5.7,13.6),(-3.6,16.1),(0,16.8),(3.6,16.1),(5.7,13.6),(5.9,10.6)]); 
wing=np.zeros((H,W),np.float32)
for s in(1,-1): wing=np.maximum(wing,poly([(s*7.0,9.0),(s*9.2,10.5),(s*13,10.9),(s*16.9,9.9),(s*17.3,8.9),(s*13,8.1),(s*9.2,8.3),(s*7.0,8.8),(s*7.0,9.0)]))
for m,zz,a in((wing,-5.4+.5*np.cos((y-9.4)*1.4),.13),(hat2,-3.6+3.4*np.sqrt(np.clip(1-(x/6.3)**2,0,1))-.5*((y-12)/4)**2,.09),(hat1,-3.4+5.4*np.sqrt(np.clip(1-(x/7.9)**2,0,1))+.35*np.cos((y-9)*1.1),.07)):
    k=m>.5; z=np.where(k,zz,z); alb=np.where(k,a,alb)
rim=hat1*(1-ss(0,.22,EDT(hat1>.5)/PX)); alb=alb*(1-rim*.6)+.5*rim*.6
hm=hm*(1-np.maximum(hat1,0)); alb=alb*(1-hm)+.035*hm
mask=np.clip(np.maximum.reduce([face,ear,neck,robe,hat1,hat2,wing,hm]),0,1)
z=G(z,1.2).astype(np.float32)
# 산맥용 높이: 얼굴 타원면을 빼고 봉우리를 강조
s=(face>.5)&(hat1<.5); I=rng.choice(np.flatnonzero(s),9000,replace=False); fx,fy,fz=x.ravel()[I],y.ravel()[I],z.ravel()[I]
B=lambda a,b:np.stack([np.ones_like(a),a,b,a*a,b*b,a*b],-1); k=np.linalg.lstsq(B(fx,fy),fz,rcond=None)[0]
clean=cv2.remap(Z.astype(np.float32),mx,my,cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE); res=clean-(B(x,y)@k).astype(np.float32)
dome=5.2*np.sqrt(np.clip(1-(x/8.8)**2-((y+.6)/12.2)**2,0,1)); T=dome+1.55*np.clip(res,-1.6,4)
for cx,cy,a,w in((0,7.0,3.0,2.2),(5,.2,1.5,1.5),(-5,.2,1.5,1.5),(0,-9.3,1.7,1.4)): T+=a*g(x,y,cx,cy,w,w)
T=G(T*ss(0,.25,np.clip(1-(x/8.8)**2-((y+.6)/12.2)**2,0,1)),10)
print('z',z.min(),z.max(),'terrain',T.max(),'peaks',{n:round(float(T[int((Y1-b)*PX),int((a-X0)*PX)]),2) for n,(a,b) in dict(south=(0,7.3),east=(5,.2),west=(-5,.2),center=(0,-1.3),north=(0,-9.3)).items()})
# 저장: n.png 법선과 그늘, a.png 명암·마스크·얼굴, hz.bin 깊이와 산 높이(1/4 크기)
n=np.dstack([-np.gradient(z,axis=1)*PX,np.gradient(z,axis=0)*PX,np.ones_like(z)]); n/=np.linalg.norm(n,axis=2,keepdims=True); ao=np.clip(1+(z-G(z,40))*.22,.45,1.15)
u8=lambda a:(np.clip(a,0,1)*255+.5).astype(np.uint8)
cv2.imwrite('cache/n.png',cv2.merge([u8(ao/1.2),u8(n[...,1]*.5+.5),u8(n[...,0]*.5+.5)])); cv2.imwrite('cache/a.png',cv2.merge([u8(face),u8(mask),u8(alb)]))
q4=lambda a:cv2.resize(G(a,2),(W//4,H//4),interpolation=cv2.INTER_AREA).astype(np.float32)
np.dstack([q4(z),q4(T)]).tofile('cache/hz.bin')
# 미리보기
L=np.array([-.55,.5,.62]); L/=np.linalg.norm(L); sh=np.clip((n@L)*1.05+.10,0,1)*ao*alb**.8; im=np.where(mask>.5,sh,1)
cv2.imwrite('cache/preview.jpg',cv2.resize((im*255).clip(0,255).astype(np.uint8),None,fx=.36,fy=.36,interpolation=cv2.INTER_AREA))
