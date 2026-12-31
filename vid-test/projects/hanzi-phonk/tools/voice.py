"""python tools/voice.py [편] : 중국어 발음 합성(Edge TTS) → 박자에 맞게 다듬어 local/voice/*.wav, meta.json 으로 저장.
meta 의 on 은 모음이 시작되는 시각(초). 이 순간을 score.VOICE 의 칸에 맞춘다."""
import os, sys, json, asyncio, subprocess
from pathlib import Path
import numpy as np, soundfile as sf, scipy.signal as ss
ROOT = Path(__file__).parent.parent; RAW = ROOT / "local/voice_raw"; OUT = ROOT / "local/voice"; RAW.mkdir(parents=True, exist_ok=True); OUT.mkdir(parents=True, exist_ok=True)
VOICE = "zh-CN-XiaoxiaoNeural"
EP = sys.argv[1] if len(sys.argv) > 1 else "che"
sys.path.insert(0, str(ROOT / "shared")); import score as S; TEXT = S.TEXT[EP]; STEP = S.STEP
SLOW = {"gong": 35, "huo": 35}                   # 천천히 읽힌 음원을 재료로 쓰는 음절(%). 끝소리 -ng 와 3성의 굴곡이 또렷해진다
raw = lambda n: RAW / (f"{n}-{SLOW[n]}.mp3" if n in SLOW else f"{n}.mp3")
SR = 24000

async def tts():
    import certifi
    ca = os.environ.get("SSL_CERT_FILE") or ("/root/.ccr/ca-bundle.crt" if Path("/root/.ccr/ca-bundle.crt").exists() else None)
    if ca: certifi.where = lambda: ca          # 프록시 환경의 인증서 묶음을 쓴다(검증은 그대로 켜 둔다)
    import edge_tts
    for n, t in TEXT.items():
        if raw(n).exists(): continue
        with open(raw(n), "wb") as f:
            async for m in edge_tts.Communicate(t, VOICE, rate=f"-{SLOW.get(n, 0)}%", proxy=os.environ.get("HTTPS_PROXY")).stream():
                if m["type"] == "audio": f.write(m["data"])

def load(n):
    r = subprocess.run(["ffmpeg", "-v", "error", "-i", str(raw(n)), "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], check=True, capture_output=True).stdout
    return np.frombuffer(r, np.float32).astype(float)

def voiced(x):
    import parselmouth
    p = parselmouth.Sound(x, SR).to_pitch_ac(time_step=.005, pitch_floor=140, pitch_ceiling=520); v = p.selected_array["frequency"] > 0; t = p.xs(); segs = []; i = 0
    while i < len(v):
        if v[i]:
            j = i
            while j + 1 < len(v) and v[j + 1]: j += 1
            if t[j] - t[i] > .05: segs.append((t[i], t[j]))
            i = j + 1
        else: i += 1
    return segs

def shape(x, seg, dur, hz):                     # 모음 길이를 dur 로 늘리고 높이를 hz 곡선으로 바꾼다. 자음은 그대로
    import pyworld as pw
    x = np.ascontiguousarray(x, float); f0, t = pw.harvest(x, SR, f0_floor=140, f0_ceil=520, frame_period=2.5); f0 = pw.stonemask(x, f0, t, SR)
    sp, ap = pw.cheaptrick(x, f0, t, SR), pw.d4c(x, f0, t, SR); a, b = seg; tail = .05
    n0, n1, n2 = int(a / .0025), int(dur / .0025), int(tail / .0025)
    # 가운데 안정된 구간을 늘리고 시작 30ms 와 끝 45ms 는 원래 속도로 둔다
    src = np.r_[np.arange(n0) * .0025, np.interp(np.arange(n1) * .0025, [0, .03, dur - .045, dur], [a, a + .03, b - .045, b]), b + np.arange(n2) * .0025]
    k = np.clip(src / .0025, 0, len(t) - 1.001); i = k.astype(int); w = (k - i)[:, None]
    E = np.exp((1 - w) * np.log(sp[i]) + w * np.log(sp[i + 1])); A = (1 - w) * ap[i] + w * ap[i + 1]
    F = np.zeros(len(src)); u = np.linspace(0, 1, n1); F[n0:n0 + n1] = np.exp(np.interp(u, np.linspace(0, 1, len(hz)), np.log(hz))); F[n0:n0 + n1] = np.exp(ss.savgol_filter(np.log(F[n0:n0 + n1]), min(31, n1 // 2 * 2 - 1), 3))
    return pw.synthesize(F, np.ascontiguousarray(E), np.ascontiguousarray(np.clip(A, 0, 1)), SR, 2.5), F

asyncio.run(tts())
meta = json.loads((OUT / "meta.json").read_text()) if (OUT / "meta.json").exists() else {}; made = []
def save(n, x, on, f0=None):
    x = x / (np.abs(x).max() + 1e-9) * .9; x = ss.resample_poly(x, 2, 1); sf.write(OUT / f"{n}.wav", x, 48000); made.append(n); meta[n] = {"on": round(float(on), 4), "dur": round(len(x) / 48000, 3), **({"f0": f0} if f0 else {})}
def tuned(src, tones, lead=0.):                 # 음원 하나로 길이·높이를 바꾼 발음들을 만든다. lead: 울림소리 자음(m)이 모음보다 먼저 나는 시간
    base = load(src); seg = voiced(base)[0]
    for n, (d, hz) in tones.items():
        y, F = shape(base, seg, d, hz); v = F[F > 0]; save(n, y, seg[0] + lead, [round(float(v[int(q * (len(v) - 1))]), 1) for q in np.linspace(0, 1, 25)])
CHE = {"che1": (.30, [326, 326, 326, 326]), "che2": (.32, [246, 243, 262, 298, 334]), "che3": (.42, [236, 208, 195, 199, 226, 288]), "che4": (.25, [348, 338, 292, 236, 192]), "che1long": (1.12, [326] * 4)}
if EP == "miegong":
    tuned("che1", {"che1": CHE["che1"]}); tuned("mie", {"mie": (.34, [318, 346, 340, 300, 246, 196])}, .068); tuned("gong", {"gong": (.34, [346, 340, 304, 246, 196])})     # 4성은 높은 데서 끝까지 떨어지게
    tuned("huo", {"huo": (.36, [228, 200, 186, 184, 198, 232])})                    # 3성은 낮게 깔렸다가 끝만 살짝
    for n in ("qi", "gong1"): x = load(n); save(n, x, voiced(x)[0][0])
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", str(RAW / "miehuoqi.mp3"), "-af", "atempo=1.16", str(RAW / "_t.wav")], check=True); x, sr = sf.read(RAW / "_t.wav"); x = ss.resample_poly(x if x.ndim == 1 else x.mean(1), SR, sr); save("miehuoqi", x, voiced(x)[0][0] + .055); (RAW / "_t.wav").unlink()
else:
    tuned("che1", CHE)
    for n in ("lun", "zhuan", "liang"): x = load(n); save(n, x, voiced(x)[0][0])
    for n in ("qiche", "huoche", "shangche"):       # 두 글자 낱말: 둘째 모음이 정확히 2칸 뒤에 오도록 사이의 틈을 조절
        x = load(n); s = voiced(x); a, b = s[0][0], s[1][0]; e = np.convolve(np.abs(x), np.ones(240) / 240, "same"); i0 = int(s[0][1] * SR); i1 = int((b - .05) * SR); cut = i0 + int(np.argmin(e[i0:i1]))
        gap = int(round((2 * STEP - (b - a)) * SR)); f = 60; L, R = x[:cut].copy(), x[cut:].copy(); L[-f:] *= np.linspace(1, 0, f); R[:f] *= np.linspace(0, 1, f)
        y = np.r_[L, np.zeros(max(gap, 0)), R] if gap >= 0 else np.r_[L[:gap], R]; save(n, y, a); meta[n]["on2"] = round(a + 2 * STEP, 4); meta[n]["gap_ms"] = round(gap / SR * 1000, 1)
(OUT / "meta.json").write_text(json.dumps(meta, ensure_ascii=False, indent=1))
for n in made:                                  # 결과물에서 다시 재서 확인
    x, sr = sf.read(OUT / f"{n}.wav"); x = ss.resample_poly(x, 1, 2); import parselmouth
    v = voiced(x); q = parselmouth.Sound(x, SR).to_pitch_ac(time_step=.005, pitch_floor=140, pitch_ceiling=520).selected_array["frequency"]; q = q[q > 0]
    print(n.ljust(9), "기록한 모음 시작 %.3f  다시 잰 값 %s  높이 %s" % (meta[n]["on"], [round(float(a), 3) for a, b in v], [int(q[int(k * (len(q) - 1))]) for k in (0, .25, .5, .75, 1)]))
