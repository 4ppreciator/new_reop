# 음악(첫 드롭=8박, 둘째 드롭=52박으로 이어 붙임) + 내레이션 + 합성 효과음
import subprocess,numpy as np,json,os,sys
from scipy.signal import butter,sosfiltfilt,fftconvolve
import soundfile as sf
os.chdir(os.path.dirname(os.path.abspath(__file__))); SR=48000; B=.6688; DUR=60*B; N=int(DUR*SR); rng=np.random.default_rng(3)
load=lambda f,ss=0,t=None:np.frombuffer(subprocess.run(['ffmpeg','-v','error','-ss',str(ss),'-i',f]+(['-t',str(t)] if t else [])+['-ac','2','-ar',str(SR),'-f','f32le','-'],capture_output=True,check=True).stdout,np.float32).reshape(-1,2).copy()
flt=lambda x,lo,hi:sosfiltfilt(butter(2,[lo,hi],'band',fs=SR,output='sos'),x,axis=0)
D1,D2=26.66,69.46                                   # 곡에서 저음이 들어오는 시각
song=load(sys.argv[1],0,80); a=int((D1-8*B)*SR); m=song[a:a+N].copy(); j=int(52*B*SR); b=int(D2*SR); f=int(.012*SR)
m[j-f:]=0; m[j-f:j]=song[a+j-f:a+j]*np.linspace(1,0,f)[:,None]; m[j:]+=song[b:b+N-j]
W=json.load(open('cache/words.json')); v=np.zeros((N,2),np.float32); act=np.zeros(N,np.float32)
for p in W:
    x=load('cache/'+p['file']); i=int(round(p['at']*SR)); s0=max(0,-i); x=x[s0:]; i=max(0,i); k=min(len(x),N-i); v[i:i+k]+=x[:k]; act[int(max(0,p['words'][0][0]-.05)*SR):int((p['words'][-1][1]+.05)*SR)]=1
v=flt(v,75,15000); e=np.sqrt(np.convolve((v**2).mean(1),np.ones(960)/960,'same'))+1e-6; th=.09; g=np.where(e>th,(th/e)**.55,1); v=v*g[:,None]; v/=np.abs(v).max()
w=int(.09*SR); win=np.hanning(2*w); win/=win.sum(); duck=1-.56*fftconvolve(act,win,'same')
def env(n,d): return np.exp(-np.arange(n)/SR/d)
fx=np.zeros((N+SR*3,2),np.float32)
def add(x,t,gain,pan=0):
    i=int(t*SR); 
    if i<0: x=x[-i:]; i=0
    k=min(len(x),len(fx)-i); fx[i:i+k,0]+=x[:k]*gain*min(1,1-pan); fx[i:i+k,1]+=x[:k]*gain*min(1,1+pan)
def boom(d=.5,f0=130,f1=42): n=int(d*3*SR); t=np.arange(n)/SR; return np.sin(2*np.pi*(f1*t+(f0-f1)*.05*(1-np.exp(-t/.05))))*env(n,d/2)
def nz(d,lo,hi): n=int(d*5*SR); return flt(rng.normal(0,1,n),lo,hi)*env(n,d)
stamp=lambda:np.r_[boom(.22,190,60)*.9,np.zeros(100)]+np.r_[nz(.022,300,5000),np.zeros(SR)][:int(.66*SR)+100]*1.1
def whoosh(d=.5): n=int(d*SR); return flt(rng.normal(0,1,n),400,7000)*np.linspace(0,1,n)**3
def coin(): n=int(.5*SR); t=np.arange(n)/SR; f0=rng.uniform(2300,3600); return sum(a*np.sin(2*np.pi*f0*r*t+rng.random()*6)*np.exp(-t/d) for r,a,d in((1,1,.10),(1.51,.6,.07),(2.17,.5,.05),(2.9,.3,.03)))
wt=lambda i,k=0:W[i]['words'][k][0]
add(stamp(),wt(0,2),.5); add(stamp(),3*B,.9,.3)
for q in range(1,24): add(nz(.006,1800,6000),(4+q/23*3.35)*B,.10+.006*q,(-1)**q*.3)      # 등고선이 차오름
add(whoosh(.9),8*B-.9,.34); add(boom(.9,160,38),8*B,.75); add(nz(.25,80,1200),8*B,.28)
for i in range(5): add(stamp(),(9+i)*B,.5,[0,.5,-.5,0,0][i])
for b0 in(16,24,32,40): add(whoosh(.3),b0*B-.3,.2); add(stamp(),b0*B,.55)
for i in range(190):
    if i%2==0: add(coin(),(16+3.45+i*.022)*B+.34+.52,.055,rng.uniform(-.6,.6))
for i in range(22): add(boom(.10,150,70),(24+3.5+i*.2)*B,.22,rng.uniform(-.5,.5))
add(nz(.5,50,500),(32+5.35)*B,.55)
for i in range(28): add(nz(.010,900,4500),(32+5.35)*B+.14+i*.032,.30,rng.uniform(-.6,.6))
add(nz(.02,2500,9000),wt(9,2)+.25,.5); add(boom(.5,120,40),wt(9,2)+.25,.7)
for k in range(7): add(boom(.35,110,45)+0,(44+2.5+k*.5)*B+.26,.62,[0,.5,-.5,.7,-.7,.3,-.3][k]); add(nz(.06,80,1500),(44+2.5+k*.5)*B+.26,.28)
add(whoosh(1.0),52*B-1.0,.40); add(boom(.9,170,38),52*B,.8)
for i in range(46): add(nz(rng.uniform(.03,.10),60,1400),(52+1.9+rng.random()**1.4*2.0)*B,rng.uniform(.15,.42),rng.uniform(-.7,.7))
for i in range(6): add(stamp(),(56+i*.5)*B,.45,(-1)**i*.3)
add(whoosh(.45),60*B-.2-.45,.25); add(stamp(),60*B-.2,.45)
fx=fx[:N]; fx[-200:]*=np.linspace(1,0,200)[:,None]
m*=.16/np.sqrt((m[int(6*SR):int(26*SR)]**2).mean()); rv=lambda x,t:np.sqrt((x[t>0]**2).mean()); v*=.17/rv(v,act)
mix=m*duck[:,None]+v+fx*.42; mix=np.tanh(mix*1.25)/1.25
q=act>0; print('말 구간 음성/음악 dB',round(20*np.log10(rv(v,act)/rv(m*duck[:,None],act)),1)); sf.write('cache/mix.wav',mix,SR,subtype='FLOAT')
subprocess.run('ffmpeg -v error -y -i cache/mix.wav -af loudnorm=I=-14:TP=-1.2:LRA=11:linear=false,aresample=48000 -c:a pcm_s16le cache/final.wav',shell=True,check=True)
