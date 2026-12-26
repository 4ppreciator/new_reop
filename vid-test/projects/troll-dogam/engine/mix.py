"""python mix.py <episode dir> [음원 라이브러리 경로]
timeline.json대로 음성·음악·효과음을 섞어 mix.wav, 입 모양용 voice/amps.json 저장. 라이브러리를 주면 쓰는 소리만 sfx/로 복사."""
import sys, os, json, subprocess, shutil, wave
import numpy as np
SR = 48000; ep = sys.argv[1].rstrip("/"); lib = sys.argv[2] if len(sys.argv) > 2 else None
tl = json.load(open(f"{ep}/timeline.json")); N = int(tl["dur"] * SR)
db = lambda x: 10 ** (x / 20)

def find(i):
    for e in ("ogg", "mp3", "wav"):
        if os.path.exists(f"{ep}/sfx/{i}.{e}"): return f"{ep}/sfx/{i}.{e}"
    if not lib: raise SystemExit(f"없는 소리: {i}")
    a = next((a for a in json.load(open(f"{lib}/catalog.json"))["assets"] if a["id"] == i), None)
    if not a: raise SystemExit(f"목록에 없는 소리: {i}")
    out = f"{ep}/sfx/{i}.{a['path'].rsplit('.', 1)[1]}"; os.makedirs(f"{ep}/sfx", exist_ok=True); shutil.copy(f"{lib}/{a['path']}", out); return out
def load(p, ss=0, d=None, af=None):
    c = ["ffmpeg", "-v", "error", "-ss", str(ss)] + (["-t", str(d)] if d else []) + ["-i", p] + (["-af", af] if af else []) + ["-ac", "1", "-ar", str(SR), "-f", "f32le", "-"]
    return np.frombuffer(subprocess.run(c, check=True, capture_output=True).stdout, np.float32).copy()
def put(bus, x, t, g=1.0):
    i = int(t * SR); x = x[: max(0, N - i)]; bus[i:i + len(x)] += x * g
def fade(x, a=0.0, b=0.0):
    na, nb = int(a * SR), int(b * SR)
    if na: x[:na] *= np.linspace(0, 1, na)
    if nb: x[-nb:] *= np.linspace(1, 0, nb)
    return x
resample = lambda x, r: np.interp(np.arange(0, len(x) - 1, r), np.arange(len(x)), x).astype(np.float32)

voice, music, sfx = (np.zeros(N, np.float32) for _ in range(3)); amps = {}
for k, t in tl["voice"].items():
    x = load(f"{ep}/voice/{k}.wav"); put(voice, x, t, db(tl.get("gain", {}).get(k, 0)))
    h = SR // 30; r = np.array([np.sqrt((x[i:i + h] ** 2).mean()) for i in range(0, len(x), h)]); amps[k] = [round(float(v), 2) for v in np.clip(r / (np.percentile(r, 92) + 1e-6), 0, 1)]
json.dump(amps, open(f"{ep}/voice/amps.json", "w"))
for m in tl["music"]:
    d = m["to"] - m["from"]; x = load(find(m["id"]), m["in"], d + 1.5, f"lowpass=f={m['lowpass']},lowpass=f={m['lowpass']}" if "lowpass" in m else None)
    if "tapeStop" in m:   # 테이프가 늘어지며 멈추는 소리
        n = int((d - m["tapeStop"]) * SR); q = int(m["tapeStop"] * SR); pos = n + np.cumsum(np.linspace(1, 0, q) ** 1.3); x = np.concatenate([x[:n], np.interp(pos, np.arange(len(x)), x) * np.linspace(1, .5, q) ** .5]).astype(np.float32)
    x = fade(x[: int(d * SR)], m.get("fadeIn", 0.01), m.get("fadeOut", 0.01)); put(music, x, m["from"], db(m["db"]))
rng = np.random.default_rng(7)
for i, t, g, *o in tl["sfx"]:
    o = o[0] if o else {}; x = load(find(i), 0, o.get("len")); x = x / (np.abs(x).max() + 1e-6) * .7
    if "rate" in o: x = resample(x, o["rate"])
    put(sfx, fade(x, 0, o.get("fade", 0)), t, db(g))
clicks = [load(find(f"kenney-interface-click-00{k}")) for k in (1, 3, 5)] if tl.get("typing") else []
for a, b in tl.get("typing", []):
    t = a
    while t < b: x = clicks[rng.integers(3)]; put(sfx, resample(x / (np.abs(x).max() + 1e-6), rng.uniform(.8, 1.15)), t, db(rng.uniform(-27, -20))); t += rng.choice([.07, .09, .11, .13, .26], p=[.25, .3, .2, .15, .1])
if "counter" in tl:
    a, b = tl["counter"]; x = load(find("kenney-interface-tick-002")); x /= np.abs(x).max()
    for t in np.arange(a, b, .08): put(sfx, x, t, db(-17))
# 목소리가 나올 때 음악을 살짝 낮춤
env = np.convolve((np.abs(voice) > .012).astype(np.float32), np.ones(SR // 5) / (SR // 5), "same"); music *= 1 - .45 * np.clip(env * 1.6, 0, 1)
out = voice + music + sfx; raw = f"{ep}/_raw.wav"
with wave.open(raw, "wb") as w:
    pk = max(1.0, np.abs(out).max()); w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((out / pk * 32000).astype("<i2").tobytes())
# 5초 침묵을 자동 음량 조절이 끌어올리지 않도록, 한 번 재서 고정 게인 + 리미터만 적용
j = subprocess.run(["ffmpeg", "-hide_banner", "-i", raw, "-af", "loudnorm=I=-14:TP=-1.2:print_format=json", "-f", "null", "-"], capture_output=True, text=True).stderr
I = float(json.loads(j[j.rindex("{"):])["input_i"])
subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", raw, "-af", f"volume={-14 - I:.2f}dB,alimiter=limit=0.84:level=false:attack=2:release=60", "-ac", "2", "-ar", str(SR), f"{ep}/mix.wav"], check=True); os.remove(raw)
print(f"mix.wav {N / SR:.1f}s, 원본 {I} LUFS → -14 목표, 소리 {len(os.listdir(f'{ep}/sfx'))}개")
