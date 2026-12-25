import sys; part=int(sys.argv[1]); import os; exec(open(os.path.dirname(os.path.abspath(sys.argv[0]))+"/masklib.py").read())
def rng(L): return [x for a,b in L for x in range(a,b+1,4)]
big=rng([[812,820],[896,904],[1064,1072],[1100,1120],[1244,1264],[1292,1348],[1364,1372],[1400,1408],[1496,1504],[2040,2048],[2076,2084],[2100,2108]])
J=[(k,[573,340,676,558,1.]) for k in big]+[(k,[737,340,828,560,1.]) for k in (1716,1720,1724)]
cap=cv2.VideoCapture("an/src.mp4")
for k,b in J[part::2]:
    cap.set(1,k); ok,im=cap.read(); n=(seg(im,k,[b])*255).astype(np.uint8); o=cv2.imread(f"film/m/raw0/{k:05d}.png",0); cv2.imwrite(f"film/m/raw/{k:05d}.png",np.maximum(o,n)); print(k,(n>128).mean().round(3),flush=True)
