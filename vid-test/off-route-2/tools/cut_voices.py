"""Chosen takes → voices/<id>.flac + voices/meta.json: trim, tighten pauses, set tempo and level, remap the recogniser's word times.
Usage: cut_voices.py <raw_dir> <choice.json> <asr.json>: only the lines named in choice.json are cut, the others keep their files"""
import sys, os, json, re, subprocess
import numpy as np, soundfile as sf, soxr
from scipy.signal import butter, sosfilt
from scipy.ndimage import maximum_filter1d, uniform_filter1d
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, "..", "voices"); D = json.load(open(os.path.join(HERE, "..", "lines.json"))); raw, C, R = sys.argv[1], json.load(open(sys.argv[2])), json.load(open(sys.argv[3])); SR = 48000
TEMPO = dict(navi=1.15, bok=1.1, gov=1.15, cand=1.2, byeon=1.2, mc=1.1, crowd=1.0, invA=1.15, invB=1.2, invC=1.05); PAUSE = dict(navi=.15, bok=.1, gov=.1, cand=.1, byeon=.16, mc=.1)
ONE_T = dict(a1=1.1, a2=1.0, a3=1.0, a4=1.06, c1=1.2, c6=1.0, c7=1.08, g2=1.04, i4=1.0, k1=1.15, k2=1.0, k3=1.08, k5=1.06, k6=1.08, j2=1.08); ONE_P = dict(c7=.2, h2=.3, j2=.24, k5=.18, k6=.26, a1=.2, e3=.18, e4=.18, d4=.2, a2=.16)
def tempo(x, k):
    if abs(k - 1) < .004: return x
    p = subprocess.run(["ffmpeg", "-v", "error", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", "-", "-af", f"atempo={k}", "-f", "f32le", "-"], input=x.astype(np.float32).tobytes(), capture_output=True, check=True); return np.frombuffer(p.stdout, np.float32)
NUM = {"3년": "삼년", "1950년": "천구백오십년", "1997년": "천구백구십칠년", "16나라": "열여섯나라", "38": "서른여덟", "36": "서른여섯", "1조": "일조", "OECD": "오이씨디", "3": "삼", "2": "이", "1": "일", "0": "영"}
def script_words(text, heard):
    """The script's own words with the recogniser's times (it writes digits and homophones, the scenes look words up by the script's spelling)."""
    import difflib
    st = lambda q: re.sub(r"[^가-힣A-Za-z0-9]", "", q); H, T0, T1 = "", [], []
    for w, a, b in heard:
        w = st(w)
        for k in sorted(NUM, key=len, reverse=True): w = w.replace(k, NUM[k])
        for j in range(len(w)): T0.append(a + (b - a) * j / len(w)); T1.append(a + (b - a) * (j + 1) / len(w))
        H += w
    full = st(text); at = np.full(len(full), np.nan); en = at.copy()
    for a, b, n in difflib.SequenceMatcher(None, full, H, autojunk=False).get_matching_blocks():
        for j in range(n): at[a + j], en[a + j] = T0[b + j], T1[b + j]
    ok = np.flatnonzero(~np.isnan(at)); ix = np.arange(len(full)); at, en = np.interp(ix, ok, at[ok]), np.interp(ix, ok, en[ok]); out, n = [], 0
    for w in text.split(): m = len(st(w)); out.append([w, round(float(at[n]), 3), round(float(en[n + m - 1]), 3)]); n += m
    return out, len(ok) / len(full)
MF = f"{OUT}/meta.json"; meta, tot = json.load(open(MF)) if os.path.exists(MF) else {}, 0
for l in D["lines"]:
    if l[0] not in C: continue
    i, ch = l[:2]; x, sr = sf.read(f"{raw}/{C[i]}.wav"); x = soxr.resample(x.astype(np.float64), sr, SR); x = sosfilt(butter(2, 75, "high", fs=SR, output="sos"), x)
    h = SR // 200; n = len(x) // h; e = np.sqrt(uniform_filter1d(np.array([np.mean(x[a * h:(a + 1) * h] ** 2) for a in range(n)]), 3)); act = e > e.max() * .022; act = maximum_filter1d(act.astype(int), 5) > 0; on = np.flatnonzero(act); a0, a1 = max(0, on[0] - 2), min(n, on[-1] + 9); a1 = min(a1, int((R[C[i]]['words'][-1][2] + .34) * SR / h)) if R[C[i]]['words'] else a1
    keep, pz = [], ONE_P.get(i, PAUSE.get(ch, .12)); a = a0
    for b in range(a0, a1):                       # silent runs longer than the allowed pause are cut in the middle
        if act[b]: continue
        if b > a0 and not act[b - 1]: continue
        c = b
        while c < a1 and not act[c]: c += 1
        gap = (c - b) * h / SR
        if c < a1 and gap > pz: m = int(pz * SR / h / 2); keep.append((a, b + m)); a = c - m
    keep.append((a, a1)); xf = int(.006 * SR); y = np.zeros(0); mp = []
    for a, b in keep:
        s = x[a * h:b * h].copy(); mp.append((a * h / SR, b * h / SR, len(y) / SR))
        if len(y): w = np.linspace(0, 1, xf); s[:xf] = s[:xf] * w + y[-xf:] * (1 - w); y = y[:-xf]; mp[-1] = (mp[-1][0], mp[-1][1], len(y) / SR)
        y = np.concatenate([y, s])
    k = ONE_T.get(i, TEMPO.get(ch, 1.0)); y = tempo(y, k).astype(np.float64); f = int(.012 * SR); y[:f] *= np.linspace(0, 1, f); f = int(.05 * SR); y[-f:] *= np.linspace(1, 0, f) ** 1.5
    r = np.sqrt(uniform_filter1d(y ** 2, 960)); g = r[r > r.max() * .1]; y *= .105 / np.sqrt(np.mean(g ** 2)); pk = maximum_filter1d(np.abs(y), 480); y *= uniform_filter1d(np.minimum(1, .72 / np.maximum(pk, 1e-9)), 240)
    def m2(t):
        for a, b, o in mp:
            if t < a: return o / k
            if t <= b: return (o + t - a) / k
        return len(y) / SR
    W, hit = script_words(l[2], [[w, m2(a), m2(b)] for w, a, b in R[C[i]]["words"]]); print(i, f"{hit:.2f}", W) if hit < .9 else None; meta[i] = dict(dur=round(len(y) / SR, 3), take=C[i], words=W); os.makedirs(OUT, exist_ok=True); sf.write(f"{OUT}/{i}.flac", y.astype(np.float32), SR, subtype="PCM_16"); tot += len(y) / SR
meta = {l[0]: meta[l[0]] for l in D["lines"] if l[0] in meta}; json.dump(meta, open(MF, "w"), ensure_ascii=False, separators=(",", ":")); print(len(meta), "lines,", round(tot, 1), "s after trimming"); print(" ".join(f"{i}:{m['dur']}" for i, m in meta.items()))
