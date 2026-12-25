import cv2,numpy as np,time
cap=cv2.VideoCapture("an/src.mp4"); cap.set(cv2.CAP_PROP_POS_MSEC,60000); ok,ref=cap.read()
def prep(f): return cv2.createCLAHE(3,(8,8)).apply(cv2.cvtColor(f,cv2.COLOR_BGR2GRAY))
mask=np.full((720,1280),255,np.uint8); mask[300:640,290:1010]=0; mask[150:300,560:820]=255
sift=cv2.SIFT_create(2500,contrastThreshold=0.01)
kr,dr=sift.detectAndCompute(prep(ref),mask); m=cv2.BFMatcher()
cap.set(cv2.CAP_PROP_POS_FRAMES,0); P=[];i=0;t=time.time()
while True:
    ok,f=cap.read()
    if not ok or i>2860: break
    if i%3==0:
        k,d=sift.detectAndCompute(prep(f),None); g=[a for a,b in m.knnMatch(d,dr,k=2) if a.distance<.72*b.distance]
        M,inl=(cv2.estimateAffinePartial2D(np.float32([k[a.queryIdx].pt for a in g]),np.float32([kr[a.trainIdx].pt for a in g]),ransacReprojThreshold=2.5) if len(g)>8 else (None,None))
        n=int(inl.sum()) if inl is not None else 0
        P.append([i,n]+(list(M.ravel()) if M is not None else [np.nan]*6))
    i+=1
P=np.array(P); np.save("an/reg.npy",P); print("sec",time.time()-t,len(P))
s=np.hypot(P[:,2],P[:,5]); 
for r in P[::45]: print(int(r[0]),int(r[1]),"scale %.4f rot %.3f tx %.1f ty %.1f"%(np.hypot(r[2],r[5]),np.degrees(np.arctan2(r[5],r[2])),r[4],r[7]))
print("low inlier frames",[(int(r[0]),int(r[1])) for r in P if r[1]<20][:60])
