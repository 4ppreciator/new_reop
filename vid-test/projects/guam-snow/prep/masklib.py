import sys,os; HERE=os.path.dirname(os.path.abspath(sys.argv[0])); sys.argv=["x","0","0","1"]; exec(open(HERE+"/3_plates.py").read().split('if __name__')[0])
import time
o=ort.SessionOptions(); o.intra_op_num_threads=2
D=ort.InferenceSession("dl/df/m.onnx",o,providers=["CPUExecutionProvider"]); print([(i.name,i.shape) for i in D.get_inputs()],[(i.name,i.shape) for i in D.get_outputs()])
enc=ort.InferenceSession("dl/sam/vision_encoder.onnx",o,providers=["CPUExecutionProvider"]); dec=ort.InferenceSession("dl/sam/prompt_encoder_mask_decoder.onnx",o,providers=["CPUExecutionProvider"])
M_=np.array([.485,.456,.406],np.float32);S_=np.array([.229,.224,.225],np.float32)
X0,Y0,W,H=290,310,700,236
def crop(im,i,x0,y0,w,h,s): 
    Mc=T(i).copy(); Mc[0,2]-=x0; Mc[1,2]-=y0; return cv2.warpAffine(im,s*Mc,(int(w*s),int(h*s)),flags=cv2.INTER_CUBIC)
def lift(c): return (np.clip(c/255.,0,1)**.6)[...,::-1].astype(np.float32)
def detect(im,i):
    B=[]
    for xo in(275,420,560,715):
        c=lift(crop(im,i,xo,300,270,270,640/270)); r=D.run(None,{"pixel_values":c.transpose(2,0,1)[None].copy()})
        p=1/(1+np.exp(-r[0][0])); q=p[:,0]; 
        for k in np.where(q>.35)[0]:
            cx,cy,w,h=r[1][0,k]*270; b=[xo+cx-w/2,300+cy-h/2,xo+cx+w/2,300+cy+h/2]
            if (b[0]<xo+4 and xo>280) or (b[2]>xo+266 and xo<710): continue
            if h<60 or w>165 or b[1]>392: continue
            B.append(b+[q[k]])
    B.sort(key=lambda b:-b[4]); K=[]
    def iou(a,b):
        iw=min(a[2],b[2])-max(a[0],b[0]); ih=min(a[3],b[3])-max(a[1],b[1]); I=max(iw,0)*max(ih,0); return I/((a[2]-a[0])*(a[3]-a[1])+(b[2]-b[0])*(b[3]-b[1])-I)
    for b in B:
        if all(iou(b,k)<.6 for k in K): K.append(b)
    return K
def seg(im,i,boxes):
    c=crop(im,i,X0-10,Y0-10,W+20,H+40,2); h,w=c.shape[:2]
    x=((cv2.resize(lift(c),(1024,1024),interpolation=cv2.INTER_CUBIC)-M_)/S_).transpose(2,0,1)[None]
    e=enc.run(None,{"pixel_values":x.copy()}); out=np.zeros((H*2,W*2),np.float32)
    for b in boxes:
        bb=(np.array(b[:4])-np.array([X0-10,Y0-10]*2))*np.array([1024/(W+20),1024/(H+40)]*2)
        cx=(bb[0]+bb[2])/2; pts=np.array([[cx,bb[1]+(bb[3]-bb[1])*.12],[cx,bb[1]+(bb[3]-bb[1])*.42]],np.float32)
        r=dec.run(None,{"input_points":pts[None,None],"input_labels":np.ones((1,1,2),np.int64),"input_boxes":bb[None,None].astype(np.float32),**{f"image_embeddings.{k}":e[k] for k in range(3)}})
        j=int(r[0][0,0].argmax()); m=cv2.resize(r[1][0,0,j],(w,h),interpolation=cv2.INTER_CUBIC)[20:20+H*2,20:20+W*2]
        out=np.maximum(out,1/(1+np.exp(-m*1.2)))
        ar=(r[1][0,0]>0).reshape(3,-1).sum(1); J=int(ar.argmax()); bx=(bb[2]-bb[0])*(bb[3]-bb[1])/16
        if J!=j and r[0][0,0,J]>r[0][0,0,j]-.2 and ar[J]<bx*1.0:
            m=cv2.resize(r[1][0,0,J],(w,h),interpolation=cv2.INTER_CUBIC)[20:20+H*2,20:20+W*2]; out=np.maximum(out,1/(1+np.exp(-m*1.2)))
    return out
