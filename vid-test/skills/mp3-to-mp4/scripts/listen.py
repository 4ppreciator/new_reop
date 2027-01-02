#!/usr/bin/env python3
"""오디오 듣기: listen.py 프로젝트폴더 [--lang ko] [--model large-v3]
   audio.* 를 받아써 words.json(낱말과 시각)과 captions.txt(자막 초안)를 만들고, 연출에 쓸 소리의 굴곡을 보고한다.
   받아쓰기를 못 쓰는 환경이면 script.txt(말 그대로의 글)를 넣고 --no-asr 로 부른다. 말하는 구간에 글자를 고르게 나눠 시각을 어림한다."""
import sys,os,re,json,argparse,numpy as np
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from sound import SR,load,silences,source
p=argparse.ArgumentParser();p.add_argument("dir");p.add_argument("--lang");p.add_argument("--model",default="large-v3");p.add_argument("--no-asr",action="store_true",help="script.txt 로 시각 어림");p.add_argument("--music",action="store_true",help="박자와 세기도 보고");p.add_argument("--again",action="store_true",help="받아쓰기부터 다시");a=p.parse_args()
D=a.dir;src=source(D);x=load(src,"highpass=f=90")[:,0];dur=len(x)/SR;G,th,db=silences(x)
if a.no_asr:
    txt=open(f"{D}/script.txt").read();toks=txt.split();n=[len(re.sub(r"[\W_]+","",t)) or 1 for t in toks];V=[];c=0.
    for g0,g1 in G+[(dur,dur)]:
        if g0>c:V.append((c,g0))
        c=g1
    tot=sum(b-q for q,b in V);N=sum(n);cum=np.cumsum([0]+[b-q for q,b in V])
    def at(u):i=min(len(V)-1,int(np.searchsorted(cum,u,"right")-1));return V[i][0]+u-cum[i]
    c=0;W=[]
    for t,k in zip(toks,n):W.append({"w":t,"a":round(at(c/N*tot),3),"b":round(at(min(tot,(c+k)/N*tot)-1e-4),3)});c+=k
    lang=a.lang or "ko"
elif os.path.exists(f"{D}/heard.json") and not a.again:q=json.load(open(f"{D}/heard.json"));W,lang=q["words"],q["lang"]
else:
    from faster_whisper import WhisperModel
    m=WhisperModel(a.model,device="auto",compute_type="int8",cpu_threads=int(os.environ.get("THREADS") or os.cpu_count()),download_root=os.environ.get("WHISPER_DIR") or os.path.expanduser("~/.cache/mp3-to-mp4/models"))
    s,info=m.transcribe(load(src,"aresample=16000",rate=16000)[:,0],language=a.lang,word_timestamps=True,beam_size=5,condition_on_previous_text=False);W=[];lang=None
    for q in s:
        for w in q.words or []:
            t=w.word
            if W and not t.startswith(" ") and lang!="x" and not re.match(r"[\u3040-\u30ff\u4e00-\u9fff]",t):W[-1]["w"]+=t;W[-1]["b"]=round(w.end,3)
            else:W.append({"w":t.strip(),"a":round(w.start,3),"b":round(w.end,3)})
    lang=info.language;json.dump({"lang":lang,"words":W},open(f"{D}/heard.json","w"),ensure_ascii=False)
# 무음에서 지어낸 말("감사합니다" 따위)을 걸러 낸다
def peak(a,b):q=x[int(max(0,a-.05)*SR):int((b+.05)*SR)];return 20*np.log10(abs(q).max()+1e-9) if len(q) else -99
if W and not a.no_asr:
    pk=[peak(w["a"],w["b"]) for w in W];md=np.median(pk);bad=[w["w"] for w,v in zip(W,pk) if v<md-26];W=[w for w,v in zip(W,pk) if v>=md-26]
    if bad:print("소리가 없는 곳에서 받아쓴 말을 뺐다:"," ".join(bad))
# 받아쓰기의 낱말 경계는 쉼을 앞뒤 낱말에 붙이는 버릇이 있다. 쉼으로 나뉜 말 토막마다 길이(음절 수)에 맞는 낱말을 다시 배정한다
def syl_(t):return len(re.findall(r"[가-힣\u3040-\u30ff\u4e00-\u9fff]",t))+1.3*len(re.findall(r"\d",t))+.9*len(re.findall(r"[aeiouyAEIOUY]+",t)) or .8
def assign(W,heard=True): # heard=False: 대본만 있을 때. 시각 대신 음절 수와 문장부호로 맞춘다
    V=[];c=0.
    for g0,g1 in [g for g in G if g[1]-g[0]>=.2]+[(dur,dur)]:
        if g0-c>.05:V.append((c,g0))
        c=g1
    N=len(W);Y=np.r_[0,np.cumsum([syl_(w["w"]) for w in W])];rate=Y[-1]/max(.5,sum(b-q for q,b in V));S=np.r_[0,np.cumsum([bool(re.search(r"[.?!。？！]$",w["w"])) for w in W])];f={0:(0.,None)};back=[]
    for n,(v0,v1) in enumerate(V):
        nf={};d=v1-v0;after=V[n+1][0]-v1 if n+1<len(V) else 9
        for i,(c0,_) in f.items():
            far=0.
            for j in range(i,min(N,i+80)+1):
                if j>i and heard:w=W[j-1];o=max(0,v0-w["b"]-.06,w["b"]-v1-.06);far+=max(0,v0-w["b"]-.1,w["a"]-v1-.1)*3+(min(1.5,.6+o) if o else 0) # 받아쓴 낱말의 끝은 대체로 맞는 토막 안에 있다
                if far>12:break
                c=c0+far+(((Y[j]-Y[i])/rate-d)**2/(.05+.06*d) if j>i else 2+d*14)
                if not heard and j>i:c+=.7*(S[j-1]-S[i])+(.5 if after>.6 and S[j]==S[j-1] else 0)
                if j not in nf or c<nf[j][0]:nf[j]=(c,i)
        best=min(c for c,_ in nf.values());f={j:q for j,q in nf.items() if q[0]<best+40};back.append(f)
    j=max(f);o=[] # 끝의 몇 낱말이 남으면 그 낱말은 받아쓴 시각을 그대로 둔다
    for (v0,v1),q in zip(V[::-1],back[::-1]):i=q[j][1];o.append((v0,v1,i,j));j=i
    for v0,v1,i,j in o:
        if j<=i:continue
        t=[v0]
        for k in range(i+1,j):
            e=v0+(v1-v0)*(Y[k]-Y[i])/(Y[j]-Y[i]);h=W[k-1]["b"];t.append(max(t[-1]+.04,e if not heard or abs(h-e)>.35 else .7*h+.3*e))
        t.append(v1);t=np.minimum(t,[v1-.03*(len(t)-1-n) for n in range(len(t))])
        for n,k in enumerate(range(i,j)):W[k]["a"],W[k]["b"]=round(float(t[n]),3),round(float(t[n+1]),3)
    return max(f)
if W:
    k=assign(W,not a.no_asr)
    if k<len(W):print(f"뒤쪽 {len(W)-k}낱말은 말 토막과 맞추지 못해 받아쓴 시각을 그대로 쓴다")
json.dump({"lang":lang,"dur":round(dur,3),"th":round(th,1),"words":W},open(f"{D}/words.json","w"),ensure_ascii=False)
# 자막 초안: 쉼과 문장부호에서 끊고, 한 줄 14자 안팎 두 줄까지
L=[];c=[]
def flush():
    global c
    if not c:return
    n=sum(len(w["w"]) for w in c);s=[w["w"] for w in c]
    if n>14 and len(s)>1:
        k=min(range(1,len(s)),key=lambda i:abs(len(" ".join(s[:i]))-len(" ".join(s[i:]))));L.append(" ".join(s[:k])+" / "+" ".join(s[k:]))
    else:L.append(" ".join(s))
    c=[]
for i,w in enumerate(W):
    c.append(w);n=sum(len(q["w"]) for q in c);gap=W[i+1]["a"]-w["b"] if i+1<len(W) else 9
    if re.search(r"[.?!。？！]$",w["w"]) or (w["w"].endswith(",") and n>6) or gap>.35 and n>2 or n>=20:flush()
flush();f=f"{D}/captions.txt"
if os.path.exists(f):print("captions.txt 가 이미 있어 초안은 captions.draft.txt 에 둔다");f=f"{D}/captions.draft.txt"
open(f,"w").write("# 한 줄이 자막 하나. / 는 줄바꿈, *낱말* 은 굵게, 맨 앞 ! 는 크게, A: B: 는 말하는 사람.\n# 잘못 받아쓴 말은 여기서 고친다. 시각은 적지 않는다(말에 맞춰 저절로 붙는다).\n"+"\n".join(L)+"\n")
# 보고
if len(W)<4 or a.music: # 노래·연주: 박자와 세기의 굴곡으로 연출한다
    y=load(src)[:,0];h=480;n=len(y)//h;F=np.abs(np.fft.rfft(y[:n*h].reshape(n,h)*np.hanning(h),axis=1))[:,:12];o=np.maximum(0,np.diff(np.log1p(20*F),axis=0)).sum(1);o-=np.convolve(o,np.ones(60)/60,"same");ac=[float((o[:-k]*o[k:]).mean()) for k in range(30,110)];k=30+int(np.argmax(ac));ph=max(range(k),key=lambda p:o[p::k].mean())
    print(f"박자 {6000/k:.0f} BPM, 첫 박 {ph/100:.2f}초, 한 박 {k/100:.2f}초");lv=[10*np.log10((y[i:i+2*SR]**2).mean()+1e-9) for i in range(0,len(y)-SR,2*SR)];md=np.median(lv);print("2초마다의 세기(보통=0dB). 크게 뛰거나 꺼지는 곳이 장면을 바꿀 자리다")
    for i,v in enumerate(lv):print(f"{i*2:5d}초 {v-md:+5.1f} "+"#"*int(max(0,v-md+12)))
if not W:raise SystemExit("말이 없다. captions.txt 는 비워 두고, 연출표의 시각은 모두 초(숫자)로 적는다")
txt="".join(w["w"] for w in W);syl=len(re.findall(r"[가-힣]",txt))+len(re.findall(r"\d",txt))*1.3;sil=sum(b-q for q,b in G);T0,T1=W[0]["a"],W[-1]["b"];sp=max(.1,dur-sil)
print(f"길이 {dur:.1f}초 / 말 {T0:.2f}~{T1:.2f} / 언어 {lang} / 무음 {len(G)}곳 {sil:.1f}초(문턱 {th:.0f}dB)")
if syl>10:print(f"말 속도: 쉼 포함 {syl/(T1-T0):.1f}, 쉼 빼고 {syl/sp:.1f} 음절/초 (목표 6.0~6.5)")
h=SR//10;e=np.array([np.sqrt((x[i:i+h]**2).mean()+1e-12) for i in range(0,len(x)-h,h)])
def loud(w):q=e[int(w["a"]*10):int(w["b"]*10)+1];return 20*np.log10(q.max()+1e-9) if len(q) else -99
R=[];c=[]
for i,w in enumerate(W):
    c.append(w)
    if re.search(r"[.?!]$",w["w"]) or i==len(W)-1 or len(c)>=16 or W[i+1]["a"]-w["b"]>.3:
        d=c[-1]["b"]-c[0]["a"];R.append((c[0]["a"],c[-1]["b"],max(loud(q) for q in c),sum(len(q["w"]) for q in c)/max(.3,d)," ".join(q["w"] for q in c),(W[i+1]["a"]-w["b"]) if i+1<len(W) else 0));c=[]
md=np.median([r[2] for r in R]);ms=np.median([r[3] for r in R]);print("\n시각      세기  빠르기 뒤쉼  말   (세기·빠르기는 이 오디오의 보통과 비교한 값)")
for r in R:print(f"{r[0]:6.2f}~{r[1]:6.2f} {r[2]-md:+5.1f}dB {r[3]/ms*100-100:+4.0f}% {r[5]:4.2f}  {r[4]}")
