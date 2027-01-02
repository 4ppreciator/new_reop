#!/usr/bin/env python3
"""연출표대로 소리와 시간표 만들기: build.py 프로젝트폴더   (plan.json + captions.txt + words.json + audio.* → plan.js, mix.wav)
   말은 한 마디도 빼거나 바꾸지 않는다. 말 사이 무음만 줄이고, 음높이를 지킨 채 배속한다."""
import sys,os,re,json,wave,difflib,subprocess,numpy as np
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import sound as Z
from sound import SR
D=sys.argv[1];PL=json.load(open(f"{D}/plan.json"));WD=json.load(open(f"{D}/words.json"));src=Z.source(D);warn=[]
norm=lambda s:re.sub(r"[\W_]+","",s.lower())
# ── 자막 글을 받아쓴 시각에 맞춘다(고쳐 쓴 글자가 있어도 앞뒤로 맞춰 붙는다) ──
hs="";ht=[];he=[]
for q in WD["words"]:
    n=norm(q["w"]);k=len(n)
    for i,c in enumerate(n):hs+=c;ht.append(q["a"]+(q["b"]-q["a"])*i/k);he.append(q["a"]+(q["b"]-q["a"])*(i+1)/k)
raw=[];cs="";cap_of=[]
for ln in open(f"{D}/captions.txt"):
    ln=ln.strip()
    if not ln or ln.startswith("#"):continue
    who="";big=0;m=re.match(r"^([A-Z]):\s*(.*)$",ln)
    if m:who,ln=m[1],m[2]
    if ln.startswith("!"):big=1;ln=ln.lstrip("! ")
    L=[];key=False
    for part in ln.split("/"):
        row=[]
        for tok in part.split():
            k0=key;n=tok.count("*")
            if n%2:key=not key
            w=tok.replace("*","");row.append({"w":w,"k":int(bool(n) or k0),"i":len(cs)});cs+=norm(w)
        if row:L.append(row)
    raw.append({"lines":L,"who":who,"big":big})
N=len(cs);ct=np.full(N,np.nan);ce=np.full(N,np.nan);ok=0
for t,a0,a1,b0,b1 in difflib.SequenceMatcher(None,cs,hs,autojunk=False).get_opcodes():
    if t=="equal":
        for i in range(a1-a0):ct[a0+i]=ht[b0+i];ce[a0+i]=he[b0+i];ok+=1
    elif t=="replace":
        for i in range(a1-a0):
            u=(b0+(b1-b0)*i/(a1-a0));v=b0+(b1-b0)*(i+1)/(a1-a0);ct[a0+i]=ht[min(b1-1,int(u))];ce[a0+i]=he[min(b1-1,int(np.ceil(v))-1)]
idx=np.arange(N);g=~np.isnan(ct)
if N and not g.any():raise SystemExit("captions.txt 와 words.json 에 같은 말이 하나도 없다")
if N:ct=np.maximum.accumulate(np.interp(idx,idx[g],ct[g]));ce=np.maximum(np.interp(idx,idx[g],ce[g]),ct+.02)
if N and ok/N<.9:warn.append(f"자막 글과 받아쓴 말이 {ok/N:.0%}만 같다. captions.txt 에 말과 다른 내용이 있는지 본다")
HEAD={q["i"] for c in raw for l in c["lines"] for q in l}
def ref(r,frm=-1e9):
    if isinstance(r,(int,float)):return float(r)
    m=re.match(r"^@?(.+?)(?:#(\d+))?(\$)?([+-]\d*\.?\d+)?$",r);q=norm(m[1]);i=-1
    for head in (True,False): # 낱말의 첫 글자에서 시작하는 것을 먼저 찾는다("이제"가 "짐이 제"에 걸리지 않게)
        n=int(m[2] or 1);p=0
        while n and q:
            i=cs.find(q,p)
            if i<0:break
            p=i+1
            if ct[i]>=frm-.05 and (not head or i in HEAD):n-=1
        if i>=0:break
    if not N:raise SystemExit(f'말이 없는 소리라 시각은 초(숫자)로 적는다: "{r}"')
    if i<0 or not q:raise SystemExit(f'말에서 못 찾음: "{r}"'+(f" ({frm:.1f}초 뒤에서)" if frm>0 else "")+" → captions.txt 에 있는 낱말인지, 순서가 맞는지 본다. #2 는 장면이 시작된 뒤부터 센 번째다")
    return float(ce[i+len(q)-1] if m[3] else ct[i])+float(m[4] or 0)
song=PL.get("kind")=="song" or not N;T0,T1=(0.,WD["dur"]) if song else (max(0,float(ct[0])-.03),float(ce[-1])+.12);last=-9 # 노래나 말 없는 소리는 처음부터 끝까지 그대로 쓴다
# ── 연출표 ──
def start(s,frm): # 장면의 시작: at 이 있으면 그 말, 없으면 says 의 첫머리
    if s.get("at"):return ref(s["at"],frm)
    q=norm(s.get("says",""))
    for n in (12,8,6,4,3,2):
        i=cs.find(q[:n]) if len(q)>=min(n,2) else -1
        while i>=0 and (ct[i]<frm-.05 or i not in HEAD):i=cs.find(q[:n],i+1)
        if i>=0:return float(ct[i])
    raise SystemExit(f'장면 {s["id"]}: says 의 첫머리 "{s.get("says","")[:14]}"를 말에서 못 찾았다. says 를 말 그대로 적거나 "at":"낱말" 을 넣는다')
SC=[]
for i,s in enumerate(PL["scenes"]):
    a=T0-.4 if i==0 else start(s,last+.01)
    if i:last=a
    else:last=T0
    SC.append({"id":s["id"],"a":a,"src":s})
for i,s in enumerate(SC):
    q=s["src"];nx=SC[i+1] if i+1<len(SC) else None;s["b"]=nx["a"] if nx else 1e9;s["end"]=1e9 if not nx else s["b"]+q.get("over",0)
    a=max(s["a"],T0);p=a;s["shots"]=[]
    for h in q.get("shots",[]):p=ref(h[0],p) if h[0]!="" else a;s["shots"].append([round(p,3)]+h[1:])
    s["hits"]=[[round(ref(h[0],a),3),h[1]] for h in q.get("hits",[])]
    s["snd"]=[[ref(h[0],a)]+h[1:] for h in q.get("sounds",[])]
TH=PL.get("thread")
if TH:
    p=T0;st=[]
    for r in TH["steps"]:p=ref(r,p+.01);st.append(round(p,3))
    TH={"kind":TH.get("kind","frame"),"steps":st,"close":[round(ref(x),3) for x in TH["close"]] if TH.get("close") else None,"open":round(ref(TH["open"]),3) if TH.get("open") else None}
# ── 쉼 줄이기 ──
x0=Z.load(src,"highpass=f=90")[:,0];G,_,_=Z.silences(x0,.1);G=[(a,b) for a,b in G if a>T0 and b<T1];ps=PL.get("pause",1.)
owner=[None]*N
for c in raw:
    for l in c["lines"]:
        for q in l:
            for j in range(q["i"],q["i"]+len(norm(q["w"]))):owner[j]=q["w"]
def keep(a):
    i=int(np.searchsorted(ct,a+.12))-1;e=(owner[max(0,i)] or "")[-1:]
    return (.16 if e in ".?!…。？！" else .10 if e in ",;、，" else .06)*ps
HO=[(ref(r),float(d)) for r,d in PL.get("holds",[])]           # [낱말, 초]: 그 말 바로 앞에 둘 침묵(실제 초)
seg=[];cur=T0
for a,b in ([] if song else G):
    k=keep(a)
    if k<b-a:seg.append((cur,a+k*.4));cur=b-k*.6
seg.append((cur,T1));hold={}
for r,d in HO:
    j=min(range(len(seg)),key=lambda i:abs(seg[i][0]-r))
    if abs(seg[j][0]-r)>.3:
        j=next(i for i,s in enumerate(seg) if s[0]<r<s[1]);a,b=seg[j];seg[j:j+1]=[(a,r-.02),(r-.02,b)];j+=1;hold={k+(k>=j):v for k,v in hold.items()};warn.append(f"침묵 {r:.2f}초: 그 자리에 쉼이 없어 말 사이를 벌렸다. 어색하면 다른 낱말 앞에 둔다")
    hold[j]=d
spk=sum(b-a for a,b in seg);HL=sum(hold.values());syl=len(re.findall(r"[가-힣]",cs))+1.3*len(re.findall(r"\d",cs));cold=PL.get("cold");tail=PL.get("tail",0. if song else .95)
cl=(ref(cold["to"]+("$" if "$" not in cold["to"] else ""),ref(cold["from"]))-ref(cold["from"])) if cold else 0
SP=PL.get("speed","auto");MAX=PL.get("max",179)
if SP=="auto":
    SP=1. if song else float(np.clip(6.2/(syl/spk),1.05,1.25)) if syl>20 else 1.1
    need=(spk+cl)/max(1,MAX-HL-tail-(.8 if cold else .1))
    if need>SP:
        if need<=1.4:SP=need
        else:warn.append(f"{MAX}초 안에 넣으려면 {need:.2f}배속이 필요해 그대로 두었다. 사용자에게 알리고 길이를 정한다")
SP=round(SP,3)
# ── 시간표: a=말 시각, v=화면 시각(쉼을 자른 자리에서 튀지 않게 고르게 편 것), 실제 시간 30fps ──
C0=.06;CF=CT=0;cseg=[]
if cold:
    CF=ref(cold["from"])-.03;CT=ref(cold["to"]+("$" if "$" not in cold["to"] else ""),CF)+.1;cseg=[(max(a,CF),min(b,CT)) for a,b in seg if b>CF+.03 and a<CT-.03];cl=sum(b-a for a,b in cseg)/SP;R0=C0+cl+.3;B0=R0+.34
else:R0=B0=C0
E0=B0+spk/SP+HL;DUR=round((E0+tail)*30)/30;dt=.01;t=np.arange(0,DUR+dt,dt);K=[];V=[];c=B0
for i,(a,b) in enumerate(seg):
    if i in hold:K+=[c,c+hold[i]-1e-6];V+=[a,a];c+=hold[i]
    K+=[c,c+(b-a)/SP-1e-6];V+=[a,b];c+=(b-a)/SP
K+=[c,DUR+1];V+=[T1,T1+(DUR+1-c)*SP];A=np.interp(t,K,V);i0,i1=np.searchsorted(t,[B0,E0]);sp=A[i0:i1];ker=np.exp(-.5*(np.arange(-60,61)*dt/.15)**2);ker/=ker.sum();v=A.copy()
v[i0:i1]=np.convolve(np.r_[2*sp[0]-sp[60:0:-1],sp,2*sp[-1]-sp[-2:-62:-1]],ker,"valid")
for j in hold: # 침묵 둘레는 말과 정확히 맞춘다
    h=seg[j][0];q=np.interp(A,[h-1.3,h-.3,h+1.6,h+2.6],[0,1,1,0]);v=v*(1-q)+A*q
v[i0:]=np.maximum.accumulate(v[i0:])
if cold:
    m=t<B0;sh=ref(cold["show"]) if "show" in cold else CF;v[m]=np.interp(t[m],[0,C0,R0,R0+.27,B0],[sh,sh,max(CT,sh+.1),sh,sh]);ck=[];cv=[];c=C0
    for a,b in cseg:ck+=[c,c+(b-a)/SP-1e-6];cv+=[a,b];c+=(b-a)/SP
    A[m]=np.interp(t[m],ck+[R0,R0+.01],cv+[CT,CT+9e3]);A[m]=np.maximum(A[m],CF+.03)
else:A[t<B0]=T0;v[t<B0]=T0
tb,vb=t[i0:],v[i0:]+np.arange(len(t)-i0)*1e-9;MAP=lambda s:float(np.interp(s,vb,tb)) # 원음 시각 → 완성본 시각
# ── 자막 시각 ──
CAP=[]
for c in raw:
    ws=[q for l in c["lines"] for q in l];a=float(ct[ws[0]["i"]]) if ws[0]["i"]<N else T1;li=ws[-1]["i"]+max(1,len(norm(ws[-1]["w"])))-1
    CAP.append({"a":round(a,3),"b":float(ce[min(N-1,li)]),"who":c["who"],"big":c["big"],"lines":[[{"w":q["w"],"k":q["k"],"t":round(float(ct[min(N-1,q["i"])]),3)} for q in l] for l in c["lines"]]})
for i,c in enumerate(CAP):nx=CAP[i+1]["a"] if i+1<len(CAP) else T1+.25;c["b"]=round(nx if nx-c["b"]<1.0 else c["b"]+.3,3)
# ── 박동 ──
bed=PL.get("bed","none");B=[];peak=ref(PL["climax"]) if PL.get("climax") else (TH or {}).get("close",[0,T1])[1] if (TH or {}).get("close") else T1;td=MAP(peak)
if bed=="heart":
    c=B0+1.2
    while c<td-.12:B.append(c);c+=60/np.interp(c,[B0,max(B0,td-40),td],[62,84,132])
    c=td+1.6
    while c<E0-.4:B.append(c);c+=60/66
elif song or bed=="beat": # 소리에서 박자를 찾는다
    y=Z.load(src)[:,0];h=480;n=len(y)//h;F=np.abs(np.fft.rfft(y[:n*h].reshape(n,h)*np.hanning(h),axis=1))[:,:12];o=np.maximum(0,np.diff(np.log1p(20*F),axis=0)).sum(1);o-=np.convolve(o,np.ones(60)/60,"same");ac=[float((o[:-k]*o[k:]).mean()) for k in range(30,110)];k=30+int(np.argmax(ac));ph=max(range(k),key=lambda p:o[p::k].mean());B=[MAP(q*.01) for q in np.arange(ph,n,k) if T0<=q*.01<=T1];print(f"박자 {6000/k:.0f} BPM")
# ── 소리 섞기 ──
I,_=Z.lufs(src);x=Z.load(src,f"volume={-15.2-I:.2f}dB,alimiter=limit=0.82:attack=4:release=60:level=false",2);F=int(.006*SR);rp=np.linspace(0,1,F)[:,None];NN=int(DUR*SR);y=np.zeros((NN+SR,2))
def voice(s,hd={}):
    z=np.zeros((int((sum(b-a for a,b in s)+sum(hd.values())*SP+1)*SR),2));c=0
    for i,(a,b) in enumerate(s):
        c+=hd.get(i,0)*SP;q=x[int(a*SR):int(b*SR)+F].copy().astype(float);q[:F]*=rp;q[-F:]*=rp[::-1];k=int(c*SR);z[k:k+len(q)]+=q;c+=b-a
    if abs(SP-1)<.004:return z
    o=subprocess.run(["ffmpeg","-v","error","-f","f32le","-ar",str(SR),"-ac","2","-i","-","-af",f"atempo={SP}","-f","f32le","-"],input=z.astype(np.float32).tobytes(),capture_output=True,check=True).stdout;return np.frombuffer(o,np.float32).reshape(-1,2)
def lay(q,at):i=int(at*SR);q=q[:len(y)-i];y[i:i+len(q)]+=q
if cold:lay(voice(cseg),C0)
lay(voice(seg,hold),B0);y=y[:NN];fx=np.zeros((NN,2));GG=.62
def put(T,w,g=1,pan=0.):
    i=int(T*SR)
    if i<0 or i>=NN:return
    w=w[:NN-i]*g*GG;fx[i:i+len(w),0]+=w*min(1,1-pan);fx[i:i+len(w),1]+=w*min(1,1+pan)
def play(T,name,g=1,pan=0.,o=None):
    if name not in Z.KIT:raise SystemExit(f"없는 소리: {name} / 쓸 수 있는 소리: {', '.join(Z.KIT)}")
    f,base=Z.KIT[name];put(T,f(**(o or {})),base*g,pan)
n=0;ev=[]
for s in SC:
    for h in s["snd"]:play(MAP(h[0]),*h[1:]);ev.append(MAP(h[0]));n+=1
    for h in s["hits"]:play(MAP(h[0]),"thud",min(2,h[1]/.03),0,{"f":66,"d":.42});ev.append(MAP(h[0]))
if TH:
    for i,s in enumerate(TH["steps"]):put(MAP(s),Z.thud(150+3*i,.12),.055);put(MAP(s),Z.tick(210+6*i,.05),.05);ev.append(MAP(s))
def env(w,a,r):e=np.ones(len(w));i,j=int(a*SR),int(r*SR);e[:i]*=np.linspace(0,1,i);e[len(w)-j:]*=np.linspace(1,0,j);return w*e
he_=next((d for j,d in hold.items() if abs(seg[j][0]-peak)<.5),0);hs_=MAP(peak)-he_ if he_ else td
if cold:
    put(C0,Z.boom(),.42);put(C0,Z.rumble(35,1.5),.14);put(R0-.02,Z.whoosh(500,.42,4200,.75),.34);put(R0,Z.glitch(260,.34),.07);put(B0-.03,Z.thud(120,.2),.16)
if bed in("heart","drone"):
    d=env(Z.drone(hs_-B0),min(2.5,(hs_-B0)/3),.03);put(B0,d*np.linspace(.35,1,len(d))**1.4,.045)
    for b in B:put(b,Z.heart(),.075+.055*((b-B0)/(hs_-B0))**1.6 if b<hs_ else .07)
    if he_ and hs_-B0>8:put(hs_-6,Z.riser(6.),.035);put(td,Z.boom(),.34);put(td,Z.rumble(35,2.4),.16)
    if E0-td>4:put(td+.6,env(Z.drone(E0-td-.6,49.),1.2,1.),.035)
elif bed=="warm":put(B0,env(Z.pad(E0-B0+tail-.1),2.5,1.2),.05)
if PL.get("music"):
    m=Z.load(f"{D}/{PL['music'][0]}","anull",2).astype(float);m=np.tile(m,(int(NN/len(m))+1,1))[:NN]*PL["music"][1];k=int(.25*SR);ev_=np.sqrt(np.convolve((y.mean(1)**2)[::480],np.ones(40)/40,"same"));duck=1-.55*np.clip(ev_/.05,0,1);fx+=m*np.interp(np.arange(NN),np.arange(len(duck))*480,duck)[:,None]*np.minimum(1,(NN-np.arange(NN))/k)[:,None]
if PL.get("loop","auto")=="auto" and not song:put(DUR-.62,Z.whoosh(250,.6,2200,.75),.10)
m=y+fx;pk=abs(m).max();m=np.where(abs(m)>.9,np.sign(m)*(.9+.09*np.tanh((abs(m)-.9)/.09)),m);o=wave.open(f"{D}/mix.wav","wb");o.setnchannels(2);o.setsampwidth(2);o.setframerate(SR);o.writeframes((m*32767).astype("<i2").tobytes());o.close()
# ── 화면용 자료 ──
fr=np.arange(round(DUR*30))/30;h=SR//30;ym=y.mean(1);en=np.array([np.sqrt((ym[i*h:(i+1)*h]**2).mean()+1e-12) for i in range(len(fr))]);en=np.clip(en/np.percentile(en,92),0,1);en=np.convolve(en,[.25,.5,.25],"same");r3=lambda q:[round(float(z),3) for z in q]
js={"dur":DUR,"accent":PL.get("accent","#ec2e36"),"accent_on":[[round(ref(a),2),round(ref(b),2) if b!="" else 1e9] for a,b in PL.get("accent_on",[])],"loop":PL.get("loop","auto"),"m":{"cold":C0,"rew":round(R0,3),"body":round(B0,3),"end":round(E0,3),"T0":round(T0,3),"T1":round(T1,3)},"a":r3(np.interp(fr,t,A)),"v":r3(np.interp(fr,t,v)),"e":[round(float(q),2) for q in en],"b":r3(B),"chars":{"s":cs,"t":r3(ct),"e":r3(ce),"b":sorted(HEAD)},"caps":CAP,"thread":TH,"scenes":[{"id":s["id"],"a":round(s["a"],3),"b":round(s["b"],3),"end":round(s["end"],3),"shots":s["shots"],"hits":s["hits"]} for s in SC]}
open(f"{D}/plan.js","w").write("/* build.py 가 만든 것. 고치려면 plan.json 과 captions.txt 를 고치고 다시 부른다 */\nconst PLAN="+json.dumps(js,ensure_ascii=False,separators=(",",":"))+";\n")
# ── 보고 ──
print(f"배속 {SP}, 줄인 쉼 {len(seg)-1-len([1 for j in hold])}곳, 말 {T1-T0:.1f}초 → {spk/SP+HL:.1f}초, 완성 {DUR:.1f}초"+(f", 말 속도 {syl/(spk/SP):.1f} 음절/초" if syl>20 else "")+f", 글 일치 {ok/max(1,N):.1%}, 소리 {n}개")
print("장면        완성본 시각     길이  말");
for i,s in enumerate(SC):
    a,b=MAP(max(s["a"],T0)),min(E0,MAP(s["b"]));txt=" ".join(q["w"] for c in CAP if s["a"]-.1<=c["a"]<s["b"]-.1 for l in c["lines"] for q in l);print(f"{s['id']:<10} {a:6.2f}~{b:6.2f} {b-a:5.1f}  {txt[:52]}")
    if b-a>9 and len(s['shots'])<2:warn.append(f"{s['id']}: {b-a:.0f}초 동안 같은 장면이다. 나누거나 안에서 한 번 더 뒤집는다")
    if not song and not s["snd"] and not s["hits"]:warn.append(f"{s['id']}: 소리가 하나도 없다")
ev=sorted(ev+[B0,E0]);gp=[(b-a,a) for a,b in zip(ev,ev[1:]) if b-a>6]
for d,a in gp if not song else []:warn.append(f"{a:.1f}초부터 {d:.1f}초 동안 소리 나는 사건이 없다")
hp=lambda q:Z.bp(q,300,6000);i,j=int(B0*SR),int(E0*SR);q=SR//2;a,b=hp(ym[i:j]),hp(fx.mean(1)[i:j]);db=lambda z:10*np.log10((z**2).mean()+1e-12);R=[db(a[k:k+q])-db(b[k:k+q]) for k in range(0,len(a)-q,q)];lo=[round(B0+k*.5,1) for k,z in enumerate(R) if z<6 and db(a[k*q:k*q+q])>-34]
print(f"목소리와 나머지 소리의 차이(말소리 대역): 보통 {np.median(R):.0f}dB, 가장 가까운 곳 {np.percentile(R,3):.0f}dB")
if lo:warn.append(f"효과음이 말을 덮을 수 있는 곳(초): {lo[:8]}")
for w in warn:print("· 확인:",w)
