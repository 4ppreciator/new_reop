import librosa,numpy as np,json,cv2
y,sr=librosa.load("an/a.wav",sr=22050); 
h,p=librosa.effects.hpss(y); o=librosa.onset.onset_strength(y=p,sr=sr,aggregate=np.median)
_,b=librosa.beat.beat_track(onset_envelope=o,sr=sr); bt=librosa.frames_to_time(b,sr=sr)
k=np.arange(len(bt)); w=slice(3,170); c=np.polyfit(k[w],bt[w],1); res=bt[w]-np.polyval(c,k[w]); print("fit",c,"resid max",abs(res).max(),res.std())
# local smooth
from scipy.signal import savgol_filter
bs=savgol_filter(bt,5,1); print(np.round(bs[:8],3),np.round(bt[:8],3))
S=o/np.percentile(o,99); st=[float(S[min(i,len(S)-1)]) for i in b]
print("even",np.mean(st[4:160:2]),"odd",np.mean(st[5:160:2]),"mod4",[round(float(np.mean(st[4+i:160:4])),3) for i in range(4)])
r=librosa.feature.rms(y=y,frame_length=2048,hop_length=735)[0]; r=np.convolve(r,np.ones(5)/5,"same"); r=(r/np.percentile(r,97)).clip(0,1.2)
json.dump({"beats":np.round(bs,4).tolist(),"env":np.round(r,3).tolist()},open("film/m/song.json","w"))
