import cv2,numpy as np,glob,os,sys
from concurrent.futures import ProcessPoolExecutor
K=sorted(int(os.path.basename(f)[:5]) for f in glob.glob("film/m/raw/*.png"))
KS=set(K)
el=lambda n: cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(n,n))
SIGN=[(872,880),(944,964),(1064,1072),(2052,2060)]   # LED lettering caught between the soloist and the right-hand pair: hold the gap to the clean samples either side
def load(k):
    m=cv2.imread(f"film/m/raw/{k:05d}.png",0); m[:330,:40]=0; m[330:,:22]=0; return m
def raw(k):
    m=load(k)
    for a,b in SIGN:
        if a<=k<=b: m[:,1030:1180]=np.minimum(m,cv2.dilate(np.maximum(load(a-4),load(b+4)),el(5)))[:,1030:1180]
    return m
def longm(k):
    nb=[raw(k+4*j) for j in range(-6,7,2) if k+4*j in KS]
    return cv2.dilate(np.median(np.stack(nb),0).astype(np.uint8),el(49)).astype(np.float32)
def longl(k):                      # +-3.7 s: people sway, LED lettering does not belong to anyone
    nb=[raw(k+4*j) for j in range(-28,29,4) if k+4*j in KS]
    d=cv2.dilate(np.median(np.stack(nb),0).astype(np.uint8),el(35)).astype(np.float32); d[:165,870:1075]=255; return d   # the soloist's head and raised hand may go anywhere
def led(k):                        # right-hand pair stand in front of a blue LED wall: its colour is never theirs
    im=cv2.resize(cv2.imread(f"film/m/sing/{k:05d}.jpg"),(1400,472),interpolation=cv2.INTER_AREA).astype(np.int16); B,G,R=im[...,0],im[...,1],im[...,2]
    q=((B>120)&(R<.42*B)&(G<.36*B)).astype(np.uint8); q[:,:1070]=0; return cv2.morphologyEx(q,cv2.MORPH_OPEN,el(5))
def unled(b,k):                    # peel it off from the outside inwards
    q=led(k)&b; n,l,s,_=cv2.connectedComponentsWithStats(q); out=cv2.dilate(1-b,el(9)); cut=np.zeros_like(b)
    for i in range(1,n):
        if s[i,4]>260 and (out[l==i]).any(): cut[l==i]=1
    if not cut.any(): return b
    c=b&(1-cv2.dilate(cut,el(5))); c=cv2.morphologyEx(c,cv2.MORPH_OPEN,el(11)); b=b.copy(); b[:,1070:]=c[:,1070:]; return b
def fin(k):
    nb=[raw(q) for q in(k-4,k,k+4) if os.path.exists(f"film/m/raw/{q:05d}.png")]
    m=np.median(np.stack(nb),0).astype(np.float32) if len(nb)==3 else raw(k).astype(np.float32)
    m=np.minimum(m*.6+raw(k)*.4, np.minimum(longm(k),longl(k))); m=cv2.GaussianBlur(m,(0,0),2.2)
    b=(m>88).astype(np.uint8); b=cv2.morphologyEx(b,cv2.MORPH_CLOSE,el(17)); b=cv2.morphologyEx(b,cv2.MORPH_OPEN,el(9))
    b=unled(b,k); n,l,s,_=cv2.connectedComponentsWithStats(b)
    for i in range(1,n):
        if s[i,4]<4200 or s[i,2]<74: b[l==i]=0
    inv=1-b; n,l,s,_=cv2.connectedComponentsWithStats(inv)
    for i in range(1,n):
        x,y,w,h,a=s[i]
        if a<9000 and x>0 and y>0 and x+w<b.shape[1] and y+h<b.shape[0]: b[l==i]=1
    p=cv2.GaussianBlur(b*255.,(0,0),2.4); g=cv2.GaussianBlur(cv2.dilate(b,el(19))*255.,(0,0),3.2); return p,g
def job(k):
    p0,g0=fin(k); nx=k+4 if k+4 in KS else None
    if nx: p1,g1=fin(nx)
    for d in range(4):
        t=d/4; p=p0*(1-t)+p1*t if nx else p0; g=g0*(1-t)+g1*t if nx else g0
        cv2.imwrite(f"film/m/mask/{k+d:05d}.png",np.dstack([np.zeros_like(p),g,p]).astype(np.uint8),[16,2])
if __name__=="__main__":
    lo,hi=int(sys.argv[1]),int(sys.argv[2]); ks=[k for k in K if lo<=k<hi]
    with ProcessPoolExecutor(3) as e: list(e.map(job,ks,chunksize=8))
    print(len(ks))
