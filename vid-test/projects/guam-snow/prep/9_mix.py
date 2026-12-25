"""Sound mix for guam-snow.  python mix.py song.wav(48k) sfx_dir song.json out.wav
Film time = song time + 5 s. Everything except the song and the Pixabay effects is synthesised here."""
import sys, json, numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt, sosfiltfilt, fftconvolve, resample_poly
SONG, SFX, SJ, OUT = sys.argv[1:5]
sr, PRE, DUR = 48000, 5.0, 98.0; N = int(DUR * sr); rng = np.random.default_rng(20261220)
B = json.load(open(SJ))["beats"]
music, bells, fx, wet = [np.zeros((N + sr * 8, 2)) for _ in range(4)]
def bt(k): return B[0] + k * .5345 if k < 0 else B[int(k)] + (k % 1) * .5345
def filt(x, lo=None, hi=None, o=2):
    if lo and hi: s = butter(o, [lo, hi], "band", fs=sr, output="sos")
    else: s = butter(o, lo or hi, "high" if lo else "low", fs=sr, output="sos")
    return sosfilt(s, x, axis=0)
def pan(x, p): a = (p + 1) * np.pi / 4; return np.stack([x * np.cos(a), x * np.sin(a)], 1) * 1.2
def put(bus, x, s, g=1., p=0., rv=0.):
    if x.ndim == 1: x = pan(x, p)
    i = int((s + PRE) * sr)
    if i < 0: x = x[-i:]; i = 0
    x = x[: len(bus) - i]; bus[i:i + len(x)] += x * g
    if rv: wet[i:i + len(x)] += x * g * rv
def db(x): return 10 ** (x / 20)
HIT = {"impact-bass-1": .060, "impact-bass-2": 2.066, "pop": .118, "sparkle": .028, "whoosh": .164, "whoosh-short": .164, "whoosh-cinematic": 2.549, "chime": .420, "riser": 9.9}
def smp(n, rate=1.):
    x, _ = sf.read(f"{SFX}/{n}.wav"); x = x / np.abs(x).max()
    if rate != 1: q = np.arange(0, len(x) - 1, rate); i = q.astype(int); f = (q - i)[:, None]; x = x[i] * (1 - f) + x[i + 1] * f
    return x
def play(n, s, gdb, rate=1., p=0., rv=0., bus=None, cut=None):       # the sample's peak lands exactly on s
    x = smp(n, rate); h = HIT[n] / rate
    if n.startswith("impact"): x = filt(x, lo=48) * np.exp(-np.maximum(0, np.arange(len(x)) / sr - h) * 6.5)[:, None]; gdb -= 6      # a thump, not a rumble
    if cut: i = int((h - cut) * sr); x = x[max(i, 0):]; h -= max(i, 0) / sr; k = int(.05 * sr); x[:k] *= np.linspace(0, 1, k)[:, None]
    if p: x = x * np.array([min(1, 1 - p), min(1, 1 + p)])
    put(fx if bus is None else bus, x, s - h, db(gdb), 0, rv)
def nf(m): return 440 * 2 ** ((m - 69) / 12)
def glock(m, d=1.6, br=1.):                                           # glockenspiel / celesta
    t = np.arange(int(d * sr)) / sr; f = nf(m); y = 0
    for r, a, k in ((1, 1, 2.6), (2.0, .22 * br, 4), (2.76, .36 * br, 6), (5.40, .16 * br, 11), (8.93, .06 * br, 20)):
        if f * r < 19000: y = y + a * np.sin(2 * np.pi * f * r * t + rng.random() * .3) * np.exp(-t * k * (f / 1500) ** .35)
    return y * np.minimum(1, t / .0015) * np.minimum(1, (d - t) / .08)
def jingle(d=.34, n=34, bright=1.):                                    # one shake of sleigh bells
    t = np.arange(int(d * sr)) / sr; y = np.zeros(len(t))
    for _ in range(n):
        o = int(abs(rng.normal(0, .010)) * sr); f = rng.choice([3150, 3900, 4650, 5600, 6900, 8300, 9800]) * rng.uniform(.97, 1.03); e = np.exp(-t * rng.uniform(13, 30)); z = np.sin(2 * np.pi * f * t + rng.random() * 6) * e * rng.uniform(.3, 1) * (1 if f < 6000 else bright)
        y[o:] += z[: len(y) - o]
    return y / 9
def noise(d): return rng.standard_normal((int(d * sr), 2))
def sweep(d, f0, f1, q=.5, shape=lambda u: np.sin(np.pi * u) ** 1.5):   # airy moving band of noise
    x = noise(d); n = len(x); out = np.zeros_like(x); K = 24; hop = n // K + 1
    for i in range(K + 1):
        c = f0 * (f1 / f0) ** (i / K); a = max(0, (i - 1) * hop); b = min(n, (i + 1) * hop)
        if b - a < 64: continue
        y = filt(x[a:b], c * (1 - q * .6), min(c * (1 + q), 20000)); w = 1 - np.abs(np.arange(a, b) - i * hop) / hop; out[a:b] += y * np.clip(w, 0, 1)[:, None]
    out *= shape(np.arange(n) / n)[:, None]; return out / (np.abs(out).max() + 1e-9)
PENT = [67, 69, 71, 74, 76]                                            # G major pentatonic: sits on every chord of the song
def deg(i): return PENT[i % 5] + 12 * (i // 5)
# ---------------- the song ----------------
x, _ = sf.read(SONG); x = x[: int((DUR - PRE + .5) * sr)]
x = sosfiltfilt(butter(2, 42, "high", fs=sr, output="sos"), x, axis=0)
def peq(x, f, g, q):                                                   # RBJ peaking EQ
    A = 10 ** (g / 40); w = 2 * np.pi * f / sr; al = np.sin(w) / 2 / q; b = np.array([1 + al * A, -2 * np.cos(w), 1 - al * A]); a = np.array([1 + al / A, -2 * np.cos(w), 1 - al / A]); return sosfilt(np.r_[b / a[0], a / a[0]][None], x, axis=0)
x = peq(peq(peq(x, 95, -2.2, .9), 320, -2.0, .9), 3200, 2.2, .8); hi = filt(x, lo=7000); x = x + hi * .55                       # less boom and mud, more voice and air
def comp(x, th, ra, at, re):
    e = np.sqrt((x ** 2).mean(1)); n = 48; e = e[: len(e) // n * n].reshape(-1, n).max(1); g = np.zeros(len(e)); s = 0; ka, kr = np.exp(-n / sr / at), np.exp(-n / sr / re)
    for i, v in enumerate(20 * np.log10(e + 1e-6)): t = max(0, v - th) * (1 - 1 / ra); k = ka if t > s else kr; s = k * s + (1 - k) * t; g[i] = -s
    return x * db(np.interp(np.arange(len(x)), np.arange(len(g)) * n, g))[:, None]
x = comp(x, -17, 1.8, .012, .16) * db(-1.0); L = len(x); t = np.arange(L) / sr
far = filt(x, hi=1500, o=2) * .9; k = np.clip(t / 2.6, 0, 1)[:, None] ** 1.4; x = far * (1 - k) + x * k                          # it starts across the water and walks up to us
k = np.clip((t - 82.0) / 1.2, 0, 1)[:, None] * .55; x = x * (1 - k) + (filt(x, hi=3600) * .92) * k                                # the last chorus is heard through the glass
x *= np.clip(t / .30, 0, 1)[:, None] * (np.clip((93.0 - t) / 4.2, 0, 1)[:, None] ** 1.5); put(music, x, 0)
i = int((PRE + 82) * sr); wet[i:int((PRE + 93) * sr)] += music[i:int((PRE + 93) * sr)] * .16
# ---------------- prelude: warm sea at night, then a music box counts us in ----------------
n = int(13 * sr); tt = np.arange(n) / sr; sea = noise(13)
for c, (lo, hi_, a) in enumerate(((90, 420, 1.), (400, 1800, .7), (1800, 7000, .30))):
    sw = np.stack([(.5 + .5 * np.sin(2 * np.pi * tt / 5.6 - 1.9 - c * .35 + q)) ** (1.6 + c) for q in (0, .5)], 1); put(fx, filt(sea, lo, hi_) * sw * np.minimum(1, tt / 1.6)[:, None] * (np.clip((11 - tt) / 6.2, 0, 1)[:, None]), -5, a * .20)
for c in range(26):                                                    # tropical crickets, far away
    s0 = -4.6 + c * .31 + rng.uniform(0, .05); d = .16; q = np.arange(int(d * sr)) / sr; put(fx, np.sin(2 * np.pi * 4350 * q) * (np.sin(2 * np.pi * 34 * q) > 0) * np.sin(np.pi * q / d), s0, .011 * min(1, (3.6 - s0) / 3 if s0 > .6 else 1), .6)
for k, d, g in ((-8, 0, .8), (-7, 2, .6), (-6, 3, .7), (-5, 5, .9), (-4, 7, .8), (-3, 8, .7), (-2, 7, .7), (-1, 5, .8)): put(bells, glock(deg(d) + 12, 2.2, .7), bt(k), .085 * g, (d % 3 - 1) * .4, .9)
# ---------------- the snowflake ----------------
for j in range(17): u = j / 16; put(bells, glock(deg(12 - int(u * 11)) + 12, 1.2), 3.40 + 2.38 * u ** .82, .045 + .05 * u, np.sin(j * 1.7) * .6, .9)
put(fx, sweep(2.4, 6500, 1800, shape=lambda u: u ** 2.2 * (1 - np.clip((u - .96) / .04, 0, 1))), 3.52, .035)
play("sparkle", 5.92, -11, rv=.5); play("impact-bass-1", 5.92, -11); put(fx, sweep(2.6, 700, 7500, .7, lambda u: np.minimum(1, u / .03) * (1 - u) ** 1.8), 5.93, .075, rv=.4)
for j, m in enumerate((79, 83, 86, 91)): put(bells, glock(m, 2.6), 5.92 + j * .012, .10, (j - 1.5) * .4, .9)
# ---------------- baubles ----------------
play("whoosh", 8.52, -14, .7)
for j, h in enumerate((9.21, 10.29, 11.36, 12.44, 13.5)):
    put(bells, glock(deg([5, 7, 6, 8, 9][j]) + 12, 2.0, 1.4), h, .12, -.5 if j % 2 == 0 else .5, .8); put(bells, glock(deg([7, 9, 8, 10, 12][j]) + 12, 1.6, 1.2), h + .134, .06, -.3 if j % 2 == 0 else .3, .8)
    put(fx, sweep(.8, 900, 4200, .6), h - .50, .050)
play("whoosh-cinematic", 16.15, -15, 1.3, cut=1.0); play("sparkle", 16.30, -15, rv=.5)
# ---------------- the forest pops up on the beat ----------------
j = 0
for b in range(500):
    s = bt(b)
    if s > 22.6: break
    if s > 16.6: play("pop", s, -21 + 2 * (j % 2), .85 + .05 * (j % 6), (-.5, .5, -.2, .2)[j % 4]); put(bells, glock(deg(5 + (0, 2, 4, 5, 7, 6, 4, 3)[j % 8]) + 0, .9, .8), s, .055, (-.5, .5)[j % 2], .6); j += 1
for i in range(8): play("pop", 19.05 + i * .16, -24, 1.0 + .06 * i, .4 - .1 * i)
for i in range(7): play("pop", 21.60 + i * .2, -20, 1.25 + .07 * i, -.4 + .13 * i)
play("whoosh-cinematic", 27.62, -12, 1.25, cut=1.1); put(fx, sweep(1.3, 500, 5000, .7, lambda u: np.minimum(1, u / .1) * (1 - u) ** 1.4), 27.6, .055)
# ---------------- sleigh bells: quiet in the forest, full in the sky, a hint afterwards ----------------
for b in range(234):
    s = bt(b)
    for o, a in ((0, 1.), (.5, .52)):
        q = s + o * .5345
        g = .055 if 17.3 < q < 27.5 else .210 if 27.5 <= q < 34.5 else .070 if 39.4 < q < 43.4 else .070 if 46.6 < q < 51 else .130 if 51.1 < q < 59.6 else .060 if 59.9 < q < 66.8 else .120 if 68.4 < q < 76.4 else .045 if 76.4 <= q < 82 else 0
        if g: put(bells, jingle(), q + rng.normal(0, .003), g * a * rng.uniform(.88, 1.1), rng.uniform(-.35, .35), .25)
put(fx, sweep(6.6, 500, 900, .9, lambda u: np.sin(np.pi * u) ** .5 * (.7 + .3 * np.sin(u * 40))), 27.9, .040)
for j in range(22): put(bells, glock(deg(8 + int(rng.integers(0, 8))) + 12, .7), 28.6 + j * .262, .018, rng.uniform(-.8, .8), .8)
play("whoosh", 34.52, -11, .55); put(fx, sweep(.9, 1200, 8000, .7, lambda u: np.minimum(1, u / .08) * (1 - u) ** 1.5), 34.62, .055, rv=.5)
# ---------------- WHITE / CHRISTMAS land in the snow ----------------
def snowthump(s, g, p, r=1.):
    play("impact-bass-1", s, g, r, p); c = filt(noise(.35), 1800, 9000) * (np.exp(-np.arange(int(.35 * sr)) / sr * 16) * (rng.random(int(.35 * sr)) > .3))[:, None]; put(fx, c, s, db(g) * .16, p)
for i, h in enumerate((35.73, 36.27, 36.8, 37.34, 37.88)): snowthump(h, -10.5, -.4 + .2 * i, 1 + .03 * i); put(fx, sweep(.42, 3000, 700, .5, lambda u: u ** 2), h - .42, .030)
play("pop", 38.45, -14, .8)
for i in range(9): h = 39.5 + i * .2; snowthump(h, -17, -.5 + .125 * i, 1.25 + .05 * i); put(bells, glock(deg(5 + i) + 0, 1.1), h, .06, -.5 + .125 * i, .6)
put(bells, glock(91, 2.2), 41.17, .10, 0, .9); put(bells, glock(86, 2.2), 41.17, .08, 0, .9)
# ---------------- the card ----------------
put(fx, sweep(.8, 5000, 900, .6), 43.1, .06)
w = 1.40; q = np.arange(int(w * sr)) / sr; st = np.abs(np.sin(2 * np.pi * 3.4 * q + 1.2 * np.sin(2 * np.pi * 1.3 * q))) ** .7; put(fx, filt(noise(w), 2200, 7500) * (st * np.minimum(1, q / .03) * np.minimum(1, (w - q) / .05))[:, None], 43.55, .020)
play("whoosh", 45.62, -13, .5)
for i, h in enumerate((45.55, 46.1, 46.64, 46.9, 47.16, 47.4)): play("pop", h + .05, -14, .8 + .08 * i, -.4 + .16 * i); put(fx, sweep(.16, 2500, 5000, .8, lambda u: (1 - u) ** 2), h, .040)
play("sparkle", 47.2, -15, rv=.5); put(bells, glock(91, 2.4, 1.3), 47.74, .10, -.3, .9); put(bells, glock(98, 1.6, 1.3), 47.87, .05, -.2, .9)
play("whoosh", 51.02, -12, .7)
# ---------------- MERRY / BRIGHT ----------------
for h, g in ((51.12, -13), (52.2, -12), (53.75, -8.5), (56.4, -8.5)): play("impact-bass-1", h, g, .95); put(fx, sweep(.6, 7000, 2000, .8, lambda u: np.minimum(1, u / .02) * (1 - u) ** 2), h, .07)
for k, (t0, nL, dt) in enumerate(((53.72, 5, .13), (56.36, 6, .10))):
    for i in range(nL): put(bells, glock(deg(5 + i * (2 if nL == 5 else 1) + 3 * k) + 0, 1.3, 1.2), t0 + .05 + i * dt, .10, -.6 + 1.2 * i / (nL - 1), .6); play("pop", t0 + .06 + i * dt, -22, .9 + .08 * i, -.5 + 1. * i / (nL - 1))
play("whoosh-cinematic", 59.72, -13, 1.4, cut=1.0)
# ---------------- climbing the tree ----------------
b0 = next(i for i, v in enumerate(B) if v > 60.1)
for j in range(26):
    s = bt(b0 + j * .5) if j % 2 == 0 else bt(b0 + j // 2) + .267
    if s > 67.2: break
    put(bells, glock(deg([0, 2, 1, 3][j % 4] + 3 + j // 3) + 0, 1.2, .9), s, .045, np.sin(j) * .6, .8)
play("riser", 67.80, -15, 1.0, cut=3.0); play("impact-bass-1", 67.90, -8.5, .85); play("sparkle", 67.92, -13, .8, rv=.7)
# ---------------- fireworks ----------------
FB = [68.4, 68.94, 69.47, 69.6, 70.0, 70.55, 71.08, 71.2, 71.6, 72.15, 72.3, 72.67, 73.2, 73.3, 73.76, 74.3, 74.4, 74.84, 75.1, 75.37, 75.6, 75.9]
for k, h in enumerate(FB):
    p = (.55 if k % 2 else -.55) * rng.uniform(.4, 1); q = np.arange(int(1.6 * sr)) / sr; f = 95 * np.exp(-q * 5) + 38; boom = np.sin(2 * np.pi * np.cumsum(f) / sr) * np.exp(-q * 5.5) + filt(noise(1.6), hi=420)[:, 0] * np.exp(-q * 7) * .9; put(fx, boom, h, .105 * rng.uniform(.75, 1.05), p, .5)
    cr = np.zeros(int(1.5 * sr)); 
    for _ in range(70): i = int((.22 + abs(rng.normal(0, .34))) * sr); a = int(.004 * sr); 
    idx = ((.20 + np.abs(rng.normal(0, .36, 80))) * sr).astype(int); idx = idx[idx < len(cr) - 300]; 
    for i in idx: cr[i:i + 240] += rng.standard_normal(240) * np.exp(-np.arange(240) / 45) * rng.uniform(.3, 1)
    put(fx, filt(cr, 2200, 11000), h, .050, p, .5)
    if k % 3 == 0: d = .8; q = np.arange(int(d * sr)) / sr; put(fx, np.sin(2 * np.pi * np.cumsum(1400 + 900 * q / d + 30 * np.sin(q * 60)) / sr) * np.sin(np.pi * q / d) ** 2, h - .85, .010, p, .6)
play("whoosh-cinematic", 76.35, -16, 1.2, cut=1.2)
# ---------------- out through the glass ----------------
play("whoosh-cinematic", 82.3, -11, 1.0, cut=1.5); play("sparkle", 82.42, -13, .75, rv=.8)
for m, g in ((79, .07), (86, .06), (95, .04)): put(bells, glock(m, 3.2, 1.6), 82.42, g, 0, 1.)
for i, d in enumerate((5, 7, 8, 9, 10, 12)): put(bells, glock(deg(d) + 0, 2.0, 1.1), 87.02 + i * .085, .115, -.4 + .16 * i, .9); play("pop", 87.03 + i * .085, -22, .9 + .07 * i)
for m in (79, 83, 86, 91): put(bells, glock(m, 3.0, .9), 87.56, .06, 0, 1.)
for s, m, g in ((90.2, 91, .055), (90.74, 86, .05), (91.27, 83, .05), (91.8, 79, .075)): put(bells, glock(m, 3.2, .7), s, g, .2, 1.)
# ---------------- space and master ----------------
T60 = 2.6; n = int(T60 * sr); ir = rng.standard_normal((n, 2)) * np.exp(-6.9 * np.arange(n) / n)[:, None]; ir = filt(filt(ir, lo=260), hi=7800); ir[: int(.012 * sr)] = 0; ir /= np.sqrt((ir ** 2).sum(0)); rev = np.stack([fftconvolve(wet[:, c], ir[:, c])[: len(wet)] for c in (0, 1)], 1) * .42
# the effects lean out of the way of the voices a little
mix = music + bells * .95 + fx + rev; mix = mix[:N]; t = np.arange(N) / sr; mix *= np.clip((DUR - t) / .7, 0, 1)[:, None]
def lim(x, c=db(-1.6), la=.004, re=.09):                                # 4x oversampled look-ahead limiter
    pk = np.maximum(np.abs(resample_poly(x, 4, 1, axis=0)).max(1).reshape(-1, 4).max(1), np.abs(x).max(1)); g = np.minimum(1, c / (pk + 1e-9)); n = int(la * sr)
    from scipy.ndimage import minimum_filter1d, uniform_filter1d
    g = minimum_filter1d(g, 2 * n + 1); o = np.empty_like(g); s = 1.; k = np.exp(-1 / (re * sr))
    for i, v in enumerate(g): s = v if v < s else k * s + (1 - k) * v; o[i] = s
    return x * uniform_filter1d(o, n)[:, None]
gain = float(sys.argv[5]) if len(sys.argv) > 5 else 0.
sf.write(OUT, lim(mix * db(gain)), sr, "PCM_24")
for nme, b in (("music", music), ("bells", bells), ("fx", fx), ("rev", rev)): print(nme, "rms", round(20 * np.log10(np.sqrt((b[: N] ** 2).mean()) + 1e-9), 1), "peak", round(20 * np.log10(np.abs(b).max() + 1e-9), 1))
np.savez_compressed(OUT.replace(".wav", "-stems.npz"), **{k: np.sqrt((b[: N // 2400 * 2400] ** 2).mean(1).reshape(-1, 2400).mean(1)) for k, b in (("music", music), ("bells", bells), ("fx", fx), ("rev", rev))})
