"""python analyze.py <노래 파일> [출력 json]
노래에서 BPM, 드롭 시각, 16분음표마다의 킥/클랩 세기를 재서 shared/beatmap.json 으로 저장한다.
전자음악이라 템포가 일정하다는 점을 이용해, 고음 타격들의 실제 시각에 직선을 맞춘다."""
import sys, json, subprocess, numpy as np, scipy.signal as ss
from pathlib import Path
SR = 48000
src = sys.argv[1]; out = Path(sys.argv[2]) if len(sys.argv) > 2 else Path(__file__).parent.parent / "shared/beatmap.json"
raw = subprocess.run(["ffmpeg", "-v", "error", "-i", src, "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], check=True, capture_output=True).stdout
m = np.frombuffer(raw, np.float32).astype(float)

def env(lo, hi, ms=1.0):
    sos = ss.butter(2, [lo, hi], "band", fs=SR, output="sos"); x = ss.sosfilt(sos, m); h = int(SR * ms / 1000); n = len(x) // h
    return np.sqrt((x[:n * h].reshape(n, h) ** 2).mean(1) + 1e-12)
H, L, S = env(3500, 15000), env(70, 220), env(25, 70)

def onset(e, T, w=30, pre=12, post=5):
    i0 = int(round(T * 1000)); best = (0.0, i0)
    for i in range(max(pre, i0 - w), min(len(e) - post, i0 + w + 1)):
        a, b = e[i - pre:i].mean(), e[i:i + post].mean(); r = (b - a) / (a + .02) * b
        if r > best[0]: best = (r, i)
    return best

# 1) 거친 탐색: 고음 타격 포락선과 16분음표 격자의 겹침
att = np.maximum(0, np.convolve(H, np.r_[np.ones(4) / 4, np.zeros(12)], "same") - np.convolve(H, np.r_[np.zeros(4), np.ones(12) / 12], "same"))
def score(bpm, off, t0=16, t1=99):
    st = 15 / bpm; k = np.arange(int((t0 - off) / st), int((t1 - off) / st)); i = np.round((off + k * st) * 1000).astype(int)
    i = i[(i > 8) & (i < len(att) - 8)]; return sum(att[i + d].mean() * (1 - abs(d) / 8) for d in range(-7, 8))
bpm0, off0 = max(((score(b, o), b, o) for b in np.arange(90, 95, .02) for o in np.arange(16.45, 16.45 + 15 / b, .003)), key=lambda x: x[0])[1:]
# 2) 정밀 맞춤: 실제 타격 시각에 최소제곱 직선
st = 15 / bpm0; ks = np.arange(int((1.0 - off0) / st), int((104 - off0) / st)); r = [onset(H, off0 + k * st) for k in ks]
s = np.array([x[0] for x in r]); o = np.array([x[1] / 1000 for x in r]); g = s > np.percentile(s, 72); k, o = ks[g].astype(float), o[g]
for _ in range(8):
    p = np.polyfit(k, o, 1); d = np.abs(o - np.polyval(p, k)); ok = d < max(.004, 2.2 * np.median(d)); k, o = k[ok], o[ok]
st, off = p; d = np.abs(o - np.polyval(p, k)) * 1000
# 3) 마디 첫 박: 저음 임팩트(고요 뒤 폭발)가 놓이는 칸의 나머지로 결정
imp = int(np.argmax([S[i:i + 60].mean() - S[i - 200:i].mean() for i in range(250, 3000)])) + 250
phase = int(round((imp / 1000 - off) / st)) % 16
drop = off + st * (phase if phase < 8 else phase - 16)
# 4) 칸별 세기
def rise(e, T): i = int(round(T * 1000)); return max(0.0, e[i:i + 45].mean() - e[max(0, i - 35):i - 4].mean())
rng = range(-int((drop - .3) / st), int((len(m) / SR - drop) / st) - 2)
A = np.array([[rise(L, drop + q * st), rise(S, drop + q * st), rise(H, drop + q * st)] for q in rng]); A /= np.percentile(A, 98.5, axis=0); A = np.clip(A, 0, 1)
json.dump({"bpm": round(15 / st, 4), "step": st, "drop": drop, "fit_ms": {"median": round(float(np.median(d)), 2), "max": round(float(d.max()), 2), "n": len(k)},
           "first": rng[0], "kick": [round(float(x), 2) for x in A[:, 0]], "sub": [round(float(x), 2) for x in A[:, 1]], "clap": [round(float(x), 2) for x in A[:, 2]]}, open(out, "w"))
print(f"BPM {15/st:.4f}  drop {drop:.4f}s  격자 오차 중앙 {np.median(d):.2f}ms 최대 {d.max():.2f}ms (타격 {len(k)}개)  마디 {16*st:.4f}s")
