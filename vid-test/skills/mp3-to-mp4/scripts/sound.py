"""소리 도구: 불러오기, 무음 찾기, 효과음 만들기. 다른 스크립트가 가져다 쓴다"""
import subprocess,glob,re,numpy as np
SR=48000
def load(p,af="anull",ch=1,rate=SR):return np.frombuffer(subprocess.run(["ffmpeg","-v","error","-i",p,"-af",af,"-ac",str(ch),"-ar",str(rate),"-f","f32le","-"],capture_output=True,check=True).stdout,np.float32).reshape(-1,ch)
def source(d):
    f=[q for q in sorted(glob.glob(f"{d}/audio.*"))]
    if not f:raise SystemExit(f"{d}/audio.* 가 없다")
    return f[0]
def silences(x,mn=.12):
    """말 크기에 견줘 조용한 구간. 배경음악이 깔려 있으면 거의 안 잡히고, 그러면 자르지도 않는다"""
    h=SR//100;n=len(x)//h;r=np.sqrt(np.convolve((x[:n*h].reshape(n,h)**2).mean(1),np.ones(3)/3,"same")+1e-12);d=20*np.log10(r)
    v=np.percentile(d,80);fl=np.percentile(d,4);th=min(max(fl+7,v-30),v-15);q=d<th;i=0;R=[]
    while i<n:
        j=i
        while j<n and q[j]==q[i]:j+=1
        R.append([bool(q[i]),i,j]);i=j
    for k in range(1,len(R)-1):
        if not R[k][0] and R[k][2]-R[k][1]<=5:R[k][0]=True # 0.05초 이하로 튀는 입소리
    o=[]
    for s,i,j in R:
        if s:
            if o and o[-1][1]==i:o[-1][1]=j
            else:o.append([i,j])
    return [(i/100,j/100) for i,j in o if (j-i)/100>=mn],th,d
def lufs(p):
    s=subprocess.run(["ffmpeg","-hide_banner","-nostats","-i",p,"-vn","-af","ebur128=peak=true","-f","null","-"],capture_output=True,text=True).stderr
    return float(re.findall(r"I:\s+(-?[\d.]+) LUFS",s)[-1]),float(re.findall(r"Peak:\s+(-?[\d.]+|-inf) dBFS",s)[-1])
# ── 효과음. 모두 여기서 만들어 쓰므로 저작권 걱정이 없다 ──
RNG=np.random.default_rng(7);T=lambda d:np.arange(int(d*SR))/SR;nz=lambda n:RNG.standard_normal(n);sin=lambda f,t:np.sin(2*np.pi*f*t)
def bp(x,lo,hi):f=np.fft.rfft(x);q=np.fft.rfftfreq(len(x),1/SR);f*=1/(1+(lo/np.maximum(q,1))**4)/(1+(q/hi)**4);return np.fft.irfft(f,len(x))
def tick(f=900,d=.09):t=T(d);return (sin(f,t)+.4*sin(f*2.76,t))*np.exp(-t*60)*.5+bp(nz(len(t)),1800,7000)*np.exp(-t*260)*.5
def pop(f=460,d=.22):t=T(d);return np.sin(2*np.pi*(f*t+f*.35*(1-np.exp(-t*40))/40))*np.exp(-t*22)*np.minimum(1,t*600)
def thud(f=78,d=.35):t=T(d);return np.sin(2*np.pi*(f*t+f*1.6*(1-np.exp(-t*38))/38))*np.exp(-t*13)*np.minimum(1,t*900)+bp(nz(len(t)),200,1500)*np.exp(-t*70)*.7
def boom(f=46,d=1.1):x=thud(f,d);z=thud(f*2,.5);x[:len(z)]+=.5*z;return x
def whoosh(f=400,d=.4,hi=2600,peak=.6):t=T(d);u=t/d;e=np.where(u<peak,(u/peak)**2,((1-u)/(1-peak))**1.6);return bp(nz(len(t)),f,hi)*e
def slide(a,b,d):t=T(d);u=t/d;return np.sin(2*np.pi*np.cumsum(a+(b-a)*u)/SR)*np.sin(np.pi*u)**.7
def rumble(f=35,d=1.2):t=T(d);return bp(nz(len(t)),f,130)*np.sin(np.pi*np.minimum(1,t/d))**.8*3
def shiver(f=620,d=.8):
    t=T(d);x=np.zeros(len(t))
    for i,q in enumerate(np.arange(0,d,.045)):x+=np.where(t>=q,sin(f+90*(i%2),t-q)*np.exp(-np.maximum(0,t-q)*190),0)
    return x*np.sin(np.pi*np.minimum(1,t/d))**.6
def think(f=520,d=.13):t=T(d);return np.sin(2*np.pi*(f*t+f*2.2*t*t))*np.exp(-t*30)*np.minimum(1,t*500)
def ding(f=1320,d=.9):t=T(d);return (sin(f,t)+.5*sin(f*2.01,t)+.25*sin(f*3.03,t))*np.exp(-t*6)*np.minimum(1,t*900)*.6
def sparkle(f=1200,d=.7):
    t=T(d);x=np.zeros(len(t))
    for i in range(7):q=i*.07;x+=np.where(t>=q,sin(f*2**([0,4,7,12,16,19,24][i]/12),t-q)*np.exp(-np.maximum(0,t-q)*16),0)*.4
    return x
def paper(f=1500,d=.22):t=T(d);return bp(nz(len(t)),f,9000)*np.sin(np.pi*t/d)**.5*(.6+.4*sin(31,t))*.8
def coin(f=1900,d=.4):t=T(d);return (sin(f,t)+sin(f*1.335,t)*np.where(t>.06,1,0))*np.exp(-t*11)*.5
def glitch(f=260,d=.3):t=T(d);return np.sign(np.sin(2*np.pi*np.cumsum(f+1500*(t/d)**2)/SR))*np.sin(np.pi*t/d)*.35
def knock(f=190,d=.16):t=T(d);return sin(f,t)*np.exp(-t*36)+bp(nz(len(t)),400,2600)*np.exp(-t*120)*.6
def crack(f=500,d=.5):
    t=T(d);x=np.zeros(len(t))
    for q in (0,.05,.11,.2,.31):x+=np.where(t>=q,bp(nz(len(t)),f,6000)*np.exp(-np.maximum(0,t-q)*80),0)
    return x
def drip(f=900,d=.16):t=T(d);return np.sin(2*np.pi*(f*t+f*1.6*t*t*3))*np.exp(-t*26)*np.minimum(1,t*300)
def alarm(f=2000,d=.6):t=T(d);return sin(f,t)*np.sign(sin(17,t))*np.minimum(1,(d-t)*12)*.35
def sigh(f=300,d=.9):t=T(d);return bp(nz(len(t)),f,1500)*np.sin(np.pi*np.minimum(1,t/d))**1.6
def heart(f=58,d=.5):
    t=T(d);h=lambda f,a,k:np.where(t>=a,np.sin(2*np.pi*(f*(t-a)+f*.5*(1-np.exp(-np.maximum(0,t-a)*45))/45))*np.exp(-np.maximum(0,t-a)*k)*np.clip((t-a)*500,0,1),0)
    return h(f,0,17)+.55*h(2*f,0,24)+.7*h(66,.17,22)+.35*h(132,.17,30)
def drone(d,f=55.):t=T(d);return (sin(f,t)+.7*sin(f*1.006,t)+.45*sin(f*2.003,t)+.22*sin(f*2.99,t))*(.75+.25*sin(.11,t))*.4
def pad(d,F=(196,246.9,293.7,370)):t=T(d);return sum((sin(f,t)+sin(f*1.003,t))*(.6+.4*np.sin(2*np.pi*(.07+.02*i)*t+i)) for i,f in enumerate(F))*.12
def riser(d=6.):t=T(d);u=t/d;return (np.sin(2*np.pi*np.cumsum(110*2**(u*1.6))/SR)+.5*np.sin(2*np.pi*np.cumsum(166*2**(u*1.6))/SR)+bp(nz(len(t)),900,5000)*.5)*u**2.6
# 이름 → (만드는 법, 기본 세기)
KIT={"tick":(tick,.10),"click":(lambda f=1500,d=.05:tick(f,d),.09),"pop":(pop,.10),"thud":(thud,.20),"boom":(boom,.34),"whoosh":(whoosh,.10),"rise":(lambda f=260,d=.5:slide(f,f*3,d),.07),"fall":(lambda f=700,d=.5:slide(f,f*.3,d),.08),
 "rumble":(rumble,.20),"shiver":(shiver,.11),"think":(think,.10),"ding":(ding,.09),"sparkle":(sparkle,.08),"paper":(paper,.08),"coin":(coin,.08),"glitch":(glitch,.08),"knock":(knock,.13),"crack":(crack,.16),"drip":(drip,.08),"alarm":(alarm,.10),"sigh":(sigh,.10),"heart":(heart,.20)}
