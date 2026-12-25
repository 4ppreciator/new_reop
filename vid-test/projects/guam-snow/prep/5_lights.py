import cv2,json,numpy as np
o=[]
for i in range(2830):
    im=cv2.imread(f"film/m/tent/{i:05d}.jpg",cv2.IMREAD_REDUCED_COLOR_8)
    if im is None: o.append(o[-1]); continue
    c=im[30:65,62:130].reshape(-1,3).mean(0)[::-1]/255.; o.append(c)
o=np.array(o); k=np.ones(5)/5; o=np.stack([np.convolve(np.pad(o[:,j],2,'edge'),k,'valid') for j in range(3)],1)
o=o**1.6; o=o/o.max(1,keepdims=True); json.dump(np.round(o,3).tolist(),open("film/m/lights.json","w")); print(o[::300])
