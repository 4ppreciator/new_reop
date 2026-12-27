"""악보와 효과음을 합성·배치하는 도구 (모든 회차 공용). numpy + ffmpeg만 사용."""
import os, json, shutil, subprocess, wave
import numpy as np
SR = 48000; TAU = 2 * np.pi; rng = np.random.default_rng(11)
db = lambda x: 10 ** (x / 20)
T = lambda d: np.arange(int(d * SR)) / SR
hz = lambda n: 440 * 2 ** ((n - 69) / 12)          # MIDI 번호 → 주파수
def lp(x, f, order=2):                              # FFT 저역 통과 (짧은 소리용)
    n = len(x); m = int(2 ** np.ceil(np.log2(n + 4096))); F = np.fft.rfftfreq(m, 1 / SR); return np.fft.irfft(np.fft.rfft(x, m) / (1 + (F / f) ** (2 * order)) ** .5, m)[:n]
hp = lambda x, f, order=2: x - lp(x, f, order)
def edge(x, a=.004, b=.02): na, nb = max(1, int(a * SR)), max(1, int(b * SR)); x = x.copy(); x[:na] *= np.linspace(0, 1, na); x[-nb:] *= np.linspace(1, 0, nb); return x
sweep = lambda t, f0, f1, k: np.sin(TAU * (f1 * t + (f0 - f1) / k * (1 - np.exp(-k * t))))
def kick(d=.42, f0=150, f1=46): t = T(d); return edge(np.tanh(1.9 * sweep(t, f0, f1, 26) * np.exp(-t * 8.5)) + .16 * hp(rng.normal(0, 1, len(t)), 2500) * np.exp(-t * 160), .001)
def boom(d=2.6, f0=110, f1=31): t = T(d); return edge(np.tanh(2.6 * sweep(t, f0, f1, 7) * np.exp(-t * 1.9)) + .55 * lp(rng.normal(0, 1, len(t)), 420) * np.exp(-t * 5) * 6 + .3 * lp(rng.normal(0, 1, len(t)), 3200) * np.exp(-t * 24), .001, .3)
def heart(): t = T(.5); a = np.tanh(2.2 * sweep(t, 88, 42, 30) * np.exp(-t * 15)); o = np.zeros(int(.75 * SR)); o[:len(a)] += a; i = int(.2 * SR); o[i:i + len(a)] += .7 * a; return o
def tom(n=38): t = T(.5); f = hz(n); return edge(np.tanh(1.6 * sweep(t, f * 1.9, f, 22) * np.exp(-t * 9)) + .12 * lp(rng.normal(0, 1, len(t)), 1800) * np.exp(-t * 40), .001)
def tick(f=2600, d=.05): t = T(d); return edge(np.sin(TAU * f * t) * np.exp(-t * 110) + .5 * hp(rng.normal(0, 1, len(t)), 5000) * np.exp(-t * 220), .0005, .005)
def keys(n, d=2.4, br=1.0):                         # 어두운 펠트 피아노
    t = T(d); f = hz(n); x = sum(np.sin(TAU * f * k * (1 + .00022 * k * k) * t + k) * (br ** k) / k ** 1.55 * np.exp(-t * (1.15 + .62 * k)) for k in range(1, 9)); return edge(x + .05 * lp(rng.normal(0, 1, len(t)), 900) * np.exp(-t * 45), .003, .2)
def saw(n, d, cut=700, det=.12):                    # 배음을 깎은 톱니 패드
    t = T(d); x = np.zeros_like(t)
    for s in (-det, 0, det): f = hz(n + s); ph = rng.uniform(0, 6); x += sum(np.sin(TAU * f * k * t + ph * k) / k / (1 + (f * k / cut) ** 3) for k in range(1, 16) if f * k < 6000)
    return x / 3
def sub(n, d): t = T(d); return np.tanh(1.7 * (np.sin(TAU * hz(n) * t) + .35 * np.sin(TAU * hz(n) * 2 * t) + .16 * np.sin(TAU * hz(n) * 3 * t)))
def riser(d, f0=300, f1=5200): t = T(d); k = t / d; x = rng.normal(0, 1, len(t)); lo, hi = lp(x, f0), lp(x, f1); y = lo * 4 * (1 - k) + (hi - lo) * k; tone = np.sin(TAU * np.cumsum(110 * 2 ** (k * 2)) / SR) * .25; return edge((y + tone) * k ** 2.4, .02, .01)
def reverb(L, R, d=2.4, bright=3200, pre=.018):
    n = int(d * SR); t = np.arange(n) / SR; out = []
    for x in (L, R): ir = np.concatenate([np.zeros(int(pre * SR)), lp(rng.normal(0, 1, n), bright) * np.exp(-t * 6.4 / d)]); ir /= np.sqrt((ir ** 2).sum()); m = int(2 ** np.ceil(np.log2(len(x) + len(ir)))); out.append(np.fft.irfft(np.fft.rfft(x, m) * np.fft.rfft(ir, m), m)[:len(x)])
    return out
class Bus:
    def __init__(s, dur): s.n = int(dur * SR); s.L, s.R, s.wl, s.wr = (np.zeros(s.n) for _ in range(4))
    def put(s, x, t, g=0, pan=0, wet=0.0):
        i = int(round(t * SR)); x = x[max(0, -i):]; i = max(0, i); x = x[: max(0, s.n - i)] * db(g); a, b = np.cos((pan + 1) * np.pi / 4) * 1.414, np.sin((pan + 1) * np.pi / 4) * 1.414
        s.L[i:i + len(x)] += x * a; s.R[i:i + len(x)] += x * b
        if wet: s.wl[i:i + len(x)] += x * a * wet; s.wr[i:i + len(x)] += x * b * wet
    def out(s, d=2.4, bright=3200): a, b = reverb(s.wl, s.wr, d, bright); return s.L + a, s.R + b
class Lib:
    """ep/sfx 에서 소리를 찾고, 없으면 라이브러리(CC0만)에서 복사"""
    def __init__(s, ep, lib=None): s.ep, s.c = ep, {}; s.lib = lib; s.cat = {a["id"]: a for a in json.load(open(f"{lib}/catalog.json"))["assets"]} if lib and os.path.exists(f"{lib}/catalog.json") else {}
    def __call__(s, i, rate=1, len_=None, fade=0):
        if i not in s.c:
            p = next((f"{s.ep}/sfx/{i}.{e}" for e in ("ogg", "wav", "mp3") if os.path.exists(f"{s.ep}/sfx/{i}.{e}")), None)
            if not p: a = s.cat[i]; assert a["license"]["id"] == "CC0-1.0", i; os.makedirs(f"{s.ep}/sfx", exist_ok=True); p = f"{s.ep}/sfx/{i}.{a['path'].rsplit('.', 1)[1]}"; shutil.copy(f"{s.lib}/{a['path']}", p)
            x = np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-i", p, "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], check=True, capture_output=True).stdout, np.float32).astype(float); s.c[i] = x / (np.abs(x).max() + 1e-9) * .7
        x = s.c[i]
        if rate != 1: x = np.interp(np.arange(0, len(x) - 1, rate), np.arange(len(x)), x)
        if len_: x = x[: int(len_ * SR)]
        return edge(x, .001, max(fade, .004))
def master(path, L, R, target=-14.0, ceil=.84, eq="treble=g=7:f=3200:width_type=q:w=.6,"):
    raw = path + ".raw.wav"; pk = max(1, np.abs(L).max(), np.abs(R).max()) * 1.02
    with wave.open(raw, "wb") as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.stack([L, R], 1) / pk * 32700).astype("<i2").tobytes())
    m = lambda f, af="": float(json.loads((lambda j: j[j.rindex("{"):])(subprocess.run(["ffmpeg", "-hide_banner", "-i", f, "-af", af + "loudnorm=I=-14:TP=-1:print_format=json", "-f", "null", "-"], capture_output=True, text=True).stderr))["input_i"])
    g = target - m(raw)
    for _ in range(4):                               # 리미터를 거친 뒤의 음량이 목표에 닿을 때까지
        af = f"{eq}volume={g:.2f}dB,alimiter=limit={ceil}:level=false:attack=3:release=90"; e = target - m(raw, af + ",")
        if abs(e) < .25: break
        g += e
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", raw, "-af", af, "-ar", str(SR), path], check=True); os.remove(raw); print(f"{path}: {len(L) / SR:.1f}s, 게인 {g:.1f}dB")
