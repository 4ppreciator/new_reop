import cv2,numpy as np,glob,os,sys
from concurrent.futures import ProcessPoolExecutor
K=sorted(int(os.path.basename(f)[:5]) for f in glob.glob("film/m/raw/*.png"))
KS=set(K)
def raw(k):
    m=cv2.imread(f"film/m/raw/{k:05d}.png",0); q=1400/m.shape[1]; h=m.shape[0]
    m[:int(330/q),:int(40/q)]=0; m[int(330/q):,:int(22/q)]=0; return m
el=lambda n: cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(n,n))
def longm(k):
    nb=[raw(k+4*j) for j in range(-6,7,2) if k+4*j in KS]
    return cv2.dilate(np.median(np.stack(nb),0).astype(np.uint8),el(49)).astype(np.float32)
def longl(k):                      # +-3.7 s: people sway, LED lettering does not belong to anyone
    nb=[raw(k+4*j) for j in range(-28,29,4) if k+4*j in KS]
    d=cv2.dilate(np.median(np.stack(nb),0).astype(np.uint8),el(35)).astype(np.float32); d[:165,870:1075]=255; return d   # the soloist's head and raised hand may go anywhere
def fin(k):
    nb=[raw(q) for q in(k-4,k,k+4) if os.path.exists(f"film/m/raw/{q:05d}.png")]
    m=np.median(np.stack(nb),0).astype(np.float32) if len(nb)==3 else raw(k).astype(np.float32)
    m=np.minimum(m*.6+raw(k)*.4, np.minimum(longm(k),longl(k))); m=cv2.GaussianBlur(m,(0,0),2.2)
    b=(m>88).astype(np.uint8); b=cv2.morphologyEx(b,cv2.MORPH_CLOSE,el(17)); b=cv2.morphologyEx(b,cv2.MORPH_OPEN,el(9))
    n,l,s,_=cv2.connectedComponentsWithStats(b)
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
