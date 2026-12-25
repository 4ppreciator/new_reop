import cv2,numpy as np,sys,os,onnxruntime as ort
from scipy.signal import savgol_filter
a,b,th=int(sys.argv[1]),int(sys.argv[2]),int(sys.argv[3]); HQ=len(sys.argv)>4
P=np.load("an/reg.npy"); f=P[:,0]; C=P[:,2:8].copy()
z=f<147  # zoomed part, smooth both segments separately
z_end=[i for i in range(len(f)-1) if abs(np.hypot(C[i+1,0],C[i+1,3])-np.hypot(C[i,0],C[i,3]))>.02]
lo=min(z_end) if z_end else 0; hi=max(z_end)+1 if z_end else 0
for j in range(6):
    if lo>9: C[:lo,j]=savgol_filter(C[:lo,j],7,2)
    C[hi+1:,j]=savgol_filter(C[hi+1:,j],7,2)
def T(i): return np.array([np.interp(i,f,C[:,j]) for j in range(6)]).reshape(2,3)
if __name__=="__main__":
    print("zoom transition",f[lo],f[hi])
    X0,Y0,W,H=290,310,700,236
    so=ort.SessionOptions(); so.intra_op_num_threads=th
    s=ort.InferenceSession("dl/esr.onnx",so,providers=["CPUExecutionProvider"])
    cap=cv2.VideoCapture("an/src.mp4"); cap.set(cv2.CAP_PROP_POS_FRAMES,a)
    fill=cv2.imread("an/fill.png")
    ramp=lambda n,m: np.clip(np.minimum(np.arange(n),np.arange(n)[::-1])/m,0,1)
    fe=(ramp(H*3,30)[:,None]*ramp(W*3,30)[None])[...,None].astype(np.float32)
    for i in range(a,b):
        ok,im=cap.read()
        if not ok: break
        o=f"film/m/tent/{i:05d}.jpg"
        if HQ and os.path.exists(f'film/m/hq/{i:05d}'): continue
        if not HQ and os.path.exists(o): continue
        M=T(i); S=np.diag([1.5,1.5]); M15=S@M
        t=cv2.warpAffine(im,M15,(1920,1080),flags=cv2.INTER_LANCZOS4)
        cov=cv2.warpAffine(np.full((720,1280),255,np.uint8),M15,(1920,1080))
        cov=cv2.GaussianBlur(cv2.erode(cov,np.ones((25,25))),(0,0),8)[...,None]/255.
        t=t*cov+fill*(1-cov)
        Mc=M.copy(); Mc[0,2]-=X0; Mc[1,2]-=Y0
        L=cv2.warpAffine(im,3*Mc,(W*3,H*3),flags=cv2.INTER_LANCZOS4).astype(np.float32)
        if HQ and np.hypot(M[0,0],M[1,0])>.95:
            c=cv2.warpAffine(im,Mc,(W,H),flags=cv2.INTER_LANCZOS4)
            y=s.run(None,{"in":(c[...,::-1].astype(np.float32).transpose(2,0,1)[None]/255).copy()})[0][0].transpose(1,2,0)[...,::-1].clip(0,1)*255
            y=cv2.resize(y,(W*3,H*3),interpolation=cv2.INTER_AREA); L=.55*y+.45*L
        else: L=L+.5*(L-cv2.GaussianBlur(L,(0,0),2))
        L=L.clip(0,255); cv2.imwrite(f"film/m/sing/{i:05d}.jpg",L.astype(np.uint8),[1,91])
        x,y0,w,h=int(X0*1.5),int(Y0*1.5),int(W*1.5),int(H*1.5)
        l=cv2.resize(L,(w,h),interpolation=cv2.INTER_AREA); e=cv2.resize(fe,(w,h))[...,None]
        t[y0:y0+h,x:x+w]=t[y0:y0+h,x:x+w]*(1-e)+l*e
        cv2.imwrite(o,t.clip(0,255).astype(np.uint8),[1,90])
        if HQ: open(f'film/m/hq/{i:05d}','w').close()
