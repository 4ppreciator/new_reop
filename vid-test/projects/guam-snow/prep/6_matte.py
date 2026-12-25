import sys; A,Bb=int(sys.argv[1]),int(sys.argv[2]); import os; exec(open(os.path.dirname(os.path.abspath(sys.argv[0]))+"/masklib.py").read())
os.makedirs("film/m/raw",exist_ok=True); cap=cv2.VideoCapture("an/src.mp4"); B=None
for n,i in enumerate(range(A,Bb,4)):
    if n%3==0 or B is None:
        cap.set(1,i); ok,im=cap.read(); B=detect(im,i)
        # fallback for the big man in the middle if no box centre lands on him
        if not any(700<(b[0]+b[2])/2<815 for b in B): B.append([700,330,820,560,.3])
    else: cap.set(1,i); ok,im=cap.read()
    cv2.imwrite(f"film/m/raw/{i:05d}.png",(seg(im,i,B)*255).astype(np.uint8)); 
    if n%10==0: print(i,len(B),flush=True)
