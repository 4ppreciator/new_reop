"""python tools/sync_check.py 영상.mp4 [--song 노래] [--json out.json]
완성된 mp4 만 보고 싱크를 잰다.
1) mp4 속 소리가 원곡의 어느 시각인지 겹쳐 맞춰 찾는다(인코딩으로 밀렸는지 확인).
2) 원곡의 박자 격자(타격 120개에 맞춘 직선, 오차 가운데값 1ms)에서 각 타격의 시각을 얻는다.
3) 화면이 '가장 크게 바뀌고 바로 멈춘' 프레임을 픽셀에서 찾아 그 차이를 구한다. +면 그림이 늦음."""
import sys, json, subprocess
from pathlib import Path
import numpy as np, scipy.signal as ss
ROOT = Path(__file__).parent.parent; sys.path.insert(0, str(ROOT / "shared")); import score as S
src = sys.argv[1]; w, h = 180, 320
pts = np.array([float(x) for x in subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries", "packet=pts_time", "-of", "csv=p=0", src], capture_output=True, text=True, check=True).stdout.replace(",", " ").split()]); pts.sort()
raw = subprocess.run(["ffmpeg", "-v", "error", "-i", src, "-an", "-vf", f"scale={w}:{h}:flags=area,format=gray", "-f", "rawvideo", "-"], capture_output=True, check=True).stdout
I = np.frombuffer(raw, np.uint8).reshape(-1, h, w).astype(np.int16); D = np.r_[0, np.abs(np.diff(I, axis=0)).mean((1, 2))]
SR = 48000; a = np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-i", src, "-vn", "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True).stdout, np.float32).astype(float)
delta = 0.
if "--song" in sys.argv:
    g = np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-ss", f"{S.T0 - .5:.6f}", "-t", "38", "-i", sys.argv[sys.argv.index("--song") + 1], "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True).stdout, np.float32).astype(float)
    sos = ss.butter(2, 200, "low", fs=SR, output="sos"); A, B = ss.sosfilt(sos, a[SR:SR * 35]), ss.sosfilt(sos, g); cc = ss.correlate(B, A, "valid", "fft"); delta = .5 + 1 - np.argmax(cc) / SR     # mp4 시각 = 원곡 격자 시각 + delta
    print(f"소리 밀림(mp4 - 원곡): {delta*1000:+.2f}ms")
rows = []
for s in sorted(set(S.KICK + S.CLAP + S.TICK[:7])):
    T = S.sec(s) + delta; f = S.fr(s); lo, hi = max(1, f - 5), min(len(D) - 2, f + 5); J = D[lo:hi + 1] - D[lo + 1:hi + 2]; k = lo + int(np.argmax(J)); base = np.median(D[lo:hi + 1])
    if J.max() > .5 and (D[k] > max(.8, base * 1.8) or D[k] > 3 and D[k + 1] < .45 * D[k]):     # 번쩍 바뀌었거나, 크게 움직이다 딱 멈췄거나
        rows.append((s, T, pts[k], (pts[k] - T) * 1000, float(D[k]), s in S.KICK or s in S.TICK))
d = np.array([r[3] for r in rows]); kd = np.array([r[3] for r in rows if r[5]])
print(f"{Path(src).name}: 영상 {len(I)}프레임 {pts[-1]+1/60:.3f}초, 소리 {len(a)/SR:.3f}초")
for nm, x in (("박·킥", kd), ("박·킥·클랩 전체", d)):
    print(f"  {nm} {len(x)}개: 평균 크기 {np.abs(x).mean():.1f}ms, 가운데값 {np.median(x):+.1f}ms, 최대 {np.abs(x).max():.1f}ms, 반 프레임(8.4ms) 이내 {100*(np.abs(x)<=8.4).mean():.0f}%, 1프레임(16.7ms) 이내 {100*(np.abs(x)<=16.7).mean():.0f}%")
print("  벗어난 타격:", [(r[0], round(r[3])) for r in rows if abs(r[3]) > 16.7], " 그림이 반응하지 않은 타격:", [s for s in sorted(set(S.KICK + S.CLAP + S.TICK[:7])) if s not in [r[0] for r in rows]])
# 전체를 통째로 밀어 봤을 때 가장 잘 맞는 어긋남
n = len(D); on = np.zeros(n * 4)
for r in rows: on[int(round(r[1] * 240))] += 1
dv = np.zeros(n * 4); dv[::4] = np.minimum(D, np.percentile(D, 99)); lags = range(-48, 49); c = [np.sum(dv[max(0, l):n * 4 + min(0, l)] * np.convolve(on, np.hanning(9), "same")[max(0, -l):n * 4 - max(0, l)]) for l in lags]
print(f"  통째로 밀어 비교한 최적 어긋남: {lags[int(np.argmax(c))]/240*1000:+.1f}ms")
if "--json" in sys.argv: json.dump([dict(step=r[0], audio=r[1], video=float(r[2]), ms=round(r[3], 1)) for r in rows], open(sys.argv[sys.argv.index("--json") + 1], "w"))
