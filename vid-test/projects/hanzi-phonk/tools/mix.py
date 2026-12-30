"""python tools/mix.py <노래 파일> : 노래의 연속 구간 + 발음을 섞어 local/mix.wav (48kHz, -14 LUFS) 로 저장."""
import sys, json, subprocess, re
from pathlib import Path
import numpy as np, soundfile as sf, scipy.signal as ss
ROOT = Path(__file__).parent.parent; sys.path.insert(0, str(ROOT / "shared")); import score as S
SR = 48000; V = ROOT / "local/voice"; meta = json.loads((V / "meta.json").read_text()); n = int(round(S.N / S.FPS * SR))
def lufs(p):
    r = subprocess.run(["ffmpeg", "-hide_banner", "-i", str(p), "-af", "ebur128=peak=true", "-f", "null", "-"], capture_output=True, text=True).stderr
    return float(re.findall(r"I:\s+(-?[\d.]+) LUFS", r)[-1]), float(re.findall(r"Peak:\s+(-?[\d.]+) dBFS", r)[-1])
raw = subprocess.run(["ffmpeg", "-v", "error", "-i", sys.argv[1], "-ac", "2", "-ar", str(SR), "-f", "f32le", "-"], check=True, capture_output=True).stdout
song = np.frombuffer(raw, np.float32).reshape(-1, 2).astype(float); a = int(round(S.T0 * SR)); m = song[a:a + n].copy()
sf.write(ROOT / "local/_m.wav", m, SR, subtype="FLOAT"); m *= 10 ** ((-14.6 - lufs(ROOT / "local/_m.wav")[0]) / 20)
f = int(.006 * SR); m[:f] *= np.linspace(0, 1, f)[:, None]; f = int(.95 * SR); m[-f:] *= (np.cos(np.linspace(0, np.pi, f)) * .5 + .5)[:, None] ** 1.3
lo = ss.sosfiltfilt(ss.butter(2, 230, "low", fs=SR, output="sos"), m, axis=0); hi = ss.sosfiltfilt(ss.butter(2, 6500, "high", fs=SR, output="sos"), m, axis=0); mid = m - lo - hi

def peak_eq(x, f0, db, q):
    A = 10 ** (db / 40); w = 2 * np.pi * f0 / SR; al = np.sin(w) / 2 / q
    return ss.lfilter(np.array([1 + al * A, -2 * np.cos(w), 1 - al * A]) / (1 + al / A), np.array([1 + al / A, -2 * np.cos(w), 1 - al / A]) / (1 + al / A), x)
rng = np.random.default_rng(7); L = int(.22 * SR); ir = rng.standard_normal((L, 2)) * np.exp(-np.arange(L) / SR / .05)[:, None]; ir = ss.sosfilt(ss.butter(2, [350, 6500], "band", fs=SR, output="sos"), ir, axis=0); ir /= np.sqrt((ir ** 2).sum(0))
dry, wet, duck = np.zeros((n + SR, 2)), np.zeros((n + SR, 2)), np.zeros(n + SR); rep = []
for name, step in S.VOICE:
    x, _ = sf.read(V / f"{name}.wav"); x = ss.sosfilt(ss.butter(2, 120, "high", fs=SR, output="sos"), x); x = peak_eq(x, 3200, 4, .8); x = peak_eq(x, 320, -2, .9)
    e = np.sqrt(ss.sosfiltfilt(ss.butter(1, 30, fs=SR, output="sos"), x ** 2).clip(1e-10)); th = .10; g = np.where(e > th, (e / th) ** (1 / 2.8 - 1), 1); x = x * g; x /= np.sqrt((x[e > .05] ** 2).mean()); x = np.tanh(x * .42) / .42
    x *= .15; i = int(round((S.sec(step) - meta[name]["on"]) * SR)); act = np.where(np.abs(x) > .006)[0]; dry[i:i + len(x)] += x[:, None]
    w = np.stack([ss.fftconvolve(x, ir[:, c]) for c in (0, 1)], 1); wet[i:i + len(w)] += w * .20
    d = int(round(2 * S.STEP * SR)); ex = ss.sosfilt(ss.butter(2, [500, 3000], "band", fs=SR, output="sos"), x)
    for k, gg in ((1, .16), (2, .06)): wet[i + d * k:i + d * k + len(x), k % 2] += ex * gg
    duck[max(0, i + act[0] - int(.03 * SR)):i + act[-1] + int(.03 * SR)] = 1; rep.append((name, step, i, i + len(x)))
up, dn = np.exp(-1 / (.018 * SR)), np.exp(-1 / (.075 * SR)); y = 0.; env = np.empty(len(duck))
for k in range(len(duck)):
    c = up if duck[k] > y else dn; y = c * y + (1 - c) * duck[k]; env[k] = y
g = lambda db: 10 ** (db * env[:n] / 20)[:, None]
music = lo * g(-1.5) + mid * g(-7) + hi * g(-4); out = music + dry[:n] + wet[:n]
sf.write(ROOT / "local/_m.wav", out, SR, subtype="FLOAT"); I, P = lufs(ROOT / "local/_m.wav"); out *= 10 ** ((-14 - I) / 20)
pk = np.abs(ss.resample_poly(out, 4, 1, axis=0)).max(); 
if pk > .87: out = np.where(np.abs(out) > .7, np.sign(out) * (.7 + .17 * np.tanh((np.abs(out) - .7) / .17)), out)
sf.write(ROOT / "local/mix.wav", out, SR, subtype="PCM_24"); I, P = lufs(ROOT / "local/mix.wav"); (ROOT / "local/_m.wav").unlink()
bp = ss.butter(3, [300, 5000], "band", fs=SR, output="sos"); vb, mb = ss.sosfilt(bp, dry[:n, 0]), ss.sosfilt(bp, music.mean(1))
print(f"길이 {n/SR:.3f}초  음량 {I} LUFS  최고점 {P} dBTP")
for name, step, a, b in rep:
    a += int(meta[name]["on"] * SR); e = np.abs(vb[a:b]) > .02; r = lambda z: np.sqrt((z[a:b][e] ** 2).mean()); print(f"  {name:9s} 칸 {step:4d}  목소리가 음악보다 {20*np.log10(r(vb)/r(mb)):+.1f} dB (300~5000Hz)")
