# 사진 한 장 -> 다섯 봉우리 높이, 등고선, 망점 판 (cache/)
import mediapipe as mp,cv2,numpy as np,json,os
import contourpy
from scipy.interpolate import griddata
from scipy.ndimage import gaussian_filter
from mediapipe.tasks.python import vision,BaseOptions
os.chdir(os.path.dirname(os.path.abspath(__file__)))
img=cv2.imread('source.jpg'); H,W=img.shape[:2]
o=vision.FaceLandmarkerOptions(base_options=BaseOptions(model_asset_path='cache/face.task'),output_facial_transformation_matrixes=True)
r=vision.FaceLandmarker.create_from_options(o).detect(mp.Image(image_format=mp.ImageFormat.SRGB,data=cv2.cvtColor(img,cv2.COLOR_BGR2RGB)))
L=np.array([[p.x*W,p.y*H,p.z*W] for p in r.face_landmarks[0]]); M=np.array(r.facial_transformation_matrixes[0])[:3,:3]
print('pose',np.round(M,2).tolist())
U=M/np.cbrt(np.linalg.det(M)); c=L.mean(0); P=(L-c)*[1,-1,-1]; F=P@U   # undo head rotation
fw=np.ptp(F[:,0]); X,Y,Z=F[:,0]/fw,F[:,1]/fw,F[:,2]/fw
A=np.c_[np.ones_like(X),X,Y,X*X,Y*Y,X*Y]; k=np.linalg.lstsq(A,Z,rcond=None)[0]; R=Z-A@k
# compare with the canonical average face
C=np.array([[float(v) for v in l.split()[1:4]] for l in open('cache/canon.obj') if l.startswith('v ')]); C=C-C.mean(0); C/=np.ptp(C[:,0])
def resid(P,n=468):
    x,y,z=P[:n].T; A=np.c_[np.ones(n),x,y,x*x,y*y,x*y]; return z-A@np.linalg.lstsq(A,z,rcond=None)[0]
mine=resid(np.c_[X,Y,Z]); ref=resid(C)
pk={'이마':[10,151,9,67,297],'코':[4,1,5],'왼광대':[280,330,352,347],'오른광대':[50,101,123,118],'턱':[152,175,199,200]}
for n,i in pk.items(): print(n,'링컨',round(mine[i].max(),3),'표준',round(ref[i].max(),3),'비',round(mine[i].max()/ref[i].max(),2))
# height field on image grid
S=4; gx,gy=np.meshgrid(np.arange(0,W,S),np.arange(0,H,S))
oval=[10,338,297,332,284,251,389,356,454,323,361,288,397,365,379,378,400,377,152,148,176,149,150,136,172,58,132,93,234,127,162,21,54,103,67,109]
cx,cy=L[oval,0].mean(),L[oval,1].mean()
def ring(f): return np.c_[cx+(L[oval,0]-cx)*f, cy+(L[oval,1]-cy)*f-(f-1)*60]
Zr=(Z-Z[oval].mean())
h=0.55*Zr+2.0*np.maximum(R,-.03)
pts=[L[:,:2]];val=[h]; e=h[oval]
for f,dv in ((1.12,-.10),(1.3,-.22),(1.6,-.36),(2.6,-.6)): pts.append(ring(f)); val.append(e*.35+dv)
g=griddata(np.vstack(pts),np.concatenate(val),(gx,gy),method='linear',fill_value=-.7)
g=gaussian_filter(g,3.2)
lo,hi=-.34,g.max(); N=26; lv=np.linspace(lo,hi-.006,N); out=[]
g2=g.astype(np.float32)
cg=contourpy.contour_generator(gx[0].astype(float),gy[:,0].astype(float),g2)
for l in lv: out.append([np.round(p,1).tolist() for p in cg.lines(float(l)) if len(p)>14])
json.dump({'levels':out,'W':W,'H':H,'lm':np.round(L[:,:2],1).tolist()},open('cache/contours.json','w'))
print('levels',N,[len(o) for o in out],'range',round(float(lo),2),round(float(hi),2))
# person mask + halftones
gray=cv2.cvtColor(img,cv2.COLOR_BGR2GRAY)
seg=vision.ImageSegmenter.create_from_options(vision.ImageSegmenterOptions(base_options=BaseOptions(model_asset_path='cache/seg.tflite'),output_confidence_masks=True))
m=seg.segment(mp.Image(image_format=mp.ImageFormat.SRGB,data=cv2.cvtColor(img,cv2.COLOR_BGR2RGB))).confidence_masks[-1].numpy_view().squeeze()
m=cv2.resize(m,(W,H)); m=np.clip((gaussian_filter(m,2)-.45)*6,0,1)
print('mask mean',m.mean().round(2))
cl=cv2.createCLAHE(2.2,(6,6)).apply(gray).astype(np.float32)/255
def half(rect,ow,pitch,name,ink=(0,0,0),invert=False,mask=True,gamma=1.0,ang=45,SS=2):
    x,y,w,hh=rect; oh=int(ow*hh/w); 
    t=cv2.resize(cl[y:y+hh,x:x+w],(ow*SS,oh*SS),interpolation=cv2.INTER_CUBIC); mm=cv2.resize(m[y:y+hh,x:x+w],(ow*SS,oh*SS))
    t=np.clip((t-.06)/.86,0,1)**gamma; dark=(t if invert else 1-t)*(mm if mask else 1)
    yy,xx=np.mgrid[0:oh*SS,0:ow*SS]; a=np.deg2rad(ang); p=pitch*SS
    u=(xx*np.cos(a)+yy*np.sin(a))*2*np.pi/p; v=(-xx*np.sin(a)+yy*np.cos(a))*2*np.pi/p
    s=(np.cos(u)+np.cos(v))/4+.5; al=np.clip((dark-(1-s)*.94-.03)*9+.5,0,1); al[dark<.02]=0
    al=cv2.resize(al.astype(np.float32),(ow,oh),interpolation=cv2.INTER_AREA)
    o=np.zeros((oh,ow,4),np.uint8); o[...,:3]=ink[::-1]; o[...,3]=(al*255).astype(np.uint8); cv2.imwrite(f'cache/{name}.png',o)
K=(16,16,16); Wt=(246,245,240)
half((395,395,470,190),2000,15,'eyes',Wt,True,False,1.15)
half((0,60,1332,1584),1500,10,'bust',K,gamma=.85)
half((0,0,1332,1644),1332,8,'full',K,mask=False,gamma=.8)
half((330,180,600,300),1400,13,'brow',K,mask=True,gamma=.8)
half((415,420,420,380),1400,14,'nose',K,mask=False,gamma=.75)
half((370,440,500,330),1500,13,'cheek',K,mask=False,gamma=.8)
half((390,620,500,360),1500,13,'chin',Wt,True,True,1.0)
