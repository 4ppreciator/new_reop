"""The soundtrack, made from scratch: gayageum, daegeum, strings, janggu, buk and jing are synthesised here, every hit is
placed from the same drawing numbers the picture uses. Voices come from a folder of short clips (see voices.py).
python3 sound.py VOICE_DIR OUT.wav"""
import math
import pathlib
import subprocess
import sys

import numpy as np
from numba import njit
from scipy.signal import butter, fftconvolve, sosfilt

SR = 48000; DUR = 41.0; N = int(SR * DUR); RNG = np.random.default_rng(12)
SH = dict(zip([f"s{i:02d}" for i in range(1, 27)], np.cumsum([0, 12, 12, 12, 18, 18, 18, 18, 12, 18, 18, 18, 24, 72, 18, 18, 12, 12, 12, 12, 12, 12, 18, 18, 24, 30]) / 12))
BUS = {k: np.zeros((N + SR * 6, 2), np.float32) for k in ("music", "low", "sfx", "voice", "amb")}
NOTE = {n: i for i, n in enumerate("C C# D D# E F F# G G# A A# B".split())}
hz = lambda n: 440 * 2 ** ((NOTE[n[:-1]] + 12 * (int(n[-1]) + 1) - 69) / 12)
at = lambda s, k=0: SH[s] + k / 12


def bp(x, lo, hi, o=2): return sosfilt(butter(o, [lo, min(hi, SR / 2.1)], "band", fs=SR, output="sos"), x, axis=0)
def lp(x, f, o=2): return sosfilt(butter(o, f, "low", fs=SR, output="sos"), x, axis=0)
def hp(x, f, o=2): return sosfilt(butter(o, f, "high", fs=SR, output="sos"), x, axis=0)
def T(d): return np.arange(int(d * SR)) / SR


def put(bus, x, t, g=1.0, pan=0.0):
    if x.ndim == 1: a = (pan + 1) * math.pi / 4; x = np.stack([x * math.cos(a), x * math.sin(a)], 1) * 1.2
    i = int(round(t * SR)); b = BUS[bus]
    if i < 0: x = x[-i:]; i = 0
    n = min(len(x), len(b) - i)
    if n > 0: b[i:i + n] += (x[:n] * g).astype(np.float32)


@njit(cache=True)
def ks(ex, n, frac, damp, bright, L):
    y = np.zeros(L); buf = np.zeros(n + 2); m = len(ex); p = 0; last = 0.0
    for i in range(L):
        d0 = buf[(p - n) % (n + 2)]; d1 = buf[(p - n - 1) % (n + 2)]; v = d0 * (1 - frac) + d1 * frac; last = v * bright + last * (1 - bright); out = last * damp + (ex[i] if i < m else 0.0); buf[p] = out; y[i] = out; p = (p + 1) % (n + 2)
    return y


def pluck(note, d=2.2, vel=1.0, bend=0.35, seed=0):
    """Silk-string zither: a plucked string with the slow left-hand shake (nonghyeon) coming in late."""
    f = hz(note) if isinstance(note, str) else note; r = np.random.default_rng(seed + int(f)); L = int((d + .4) * SR); b = .52 + .30 * vel; per = SR / f - (1 - b) / b; n = int(per); ex = r.uniform(-1, 1, int(per) + 1); ex = np.convolve(ex, np.ones(3) / 3, "same"); pk = int(len(ex) * .16); ex = ex - np.roll(ex, pk); y = ks(ex, n, per - n, .5 ** (1 / (f * (.20 + 90 / f))), b, L)
    t = T(d); wob = bend * np.clip((t - .22) / .5, 0, 1) * np.sin(2 * math.pi * 4.6 * t) * np.exp(-t * .8) + .25 * np.exp(-t * 26); pos = np.cumsum(2 ** (wob / 12)); y = np.interp(pos, np.arange(L), y); body = y + 1.1 * bp(y, 170, 330) + .7 * bp(y, 520, 900); nz = bp(r.standard_normal(len(t)), 1800, 5200) * np.exp(-t * 160) * .10 * vel
    y = body / (np.abs(body).max() + 1e-9) + nz; y *= np.minimum(1, (d - t) / .25); return y * vel


def daegeum(notes, d_gap=.03, vel=1.0):
    """Bamboo flute line from [(note, seconds)...]: breath, a buzzing membrane, a scoop into each note, late vibrato."""
    D = sum(d for _, d in notes); t = T(D + .3); f = np.zeros(len(t)); a = np.zeros(len(t)); br = np.zeros(len(t)); p = 0; prev = None
    for n, d in notes:
        i, j = int(p * SR), int((p + d) * SR); p += d
        if n is None: f[i:j] = prev or 440; continue
        u = np.arange(j - i) / SR; h = hz(n); st = (-1.3 if prev is None else 12 * math.log2(prev / h) * .8) * np.exp(-u * 26); vib = .32 * np.clip((u - .28) / .4, 0, 1) * np.sin(2 * math.pi * 5.1 * u + .4); f[i:j] = h * 2 ** ((st + vib) / 12); e = np.minimum(1, u / .06) * np.minimum(1, (d - u + .02) / .07); a[i:j] = e * (.82 + .18 * np.sin(math.pi * u / d)); br[i:j] = np.exp(-u * 9) * .9 + .22; prev = h
    f[f == 0] = prev; ph = 2 * math.pi * np.cumsum(f) / SR; x = np.sin(ph) + .42 * np.sin(2 * ph + .3) + .26 * np.sin(3 * ph) + .10 * np.sin(4 * ph) + .06 * np.sin(5 * ph); buzz = hp(np.tanh(3.2 * x), 2200) * .10; nz = RNG.standard_normal(len(t)); breath = bp(nz, 700, 3800) * br * .16; y = (x * .5 + buzz + breath) * a; return lp(y, 7000) * vel


def strings(notes, d, vel=1.0, att=.35, rel=.5, bright=1700, trem=0):
    t = T(d + rel); out = np.zeros((len(t), 2)); e = np.minimum(1, t / att) ** 1.3 * np.clip((d + rel - t) / rel, 0, 1)
    if trem: e = e * (.62 + .38 * np.sign(np.sin(2 * math.pi * trem * t)) * np.abs(np.sin(2 * math.pi * trem * t)) ** .3)
    for n in notes:
        f = hz(n)
        for v in range(5):
            dt = RNG.normal(0, .055); vib = .10 * np.sin(2 * math.pi * RNG.uniform(4.6, 5.8) * t + RNG.uniform(0, 6)) * np.clip(t / .6, 0, 1); ph = np.cumsum(f * 2 ** ((dt + vib) / 12)) / SR + RNG.random(); saw = sum(np.sin(2 * math.pi * k * ph) / k * math.exp(-k * f / (bright * 1.4)) for k in range(1, 15) if k * f < 9000); p = RNG.uniform(-.75, .75); a = (p + 1) * math.pi / 4; out[:, 0] += saw * math.cos(a); out[:, 1] += saw * math.sin(a)
    out += .02 * bp(RNG.standard_normal(out.shape), 1500, 5000); return lp(out, bright * 2.2) * e[:, None] * vel / (3.0 * len(notes) ** .5)


def drum(f0, d, slap=.4, drop=.45, hi=1800, seed=0):
    t = T(d * 4); r = np.random.default_rng(seed); f = f0 * (1 + drop * np.exp(-t * 34)); ph = 2 * math.pi * np.cumsum(f) / SR; y = np.sin(ph) * np.exp(-t / d) + .45 * np.sin(1.593 * ph + 1) * np.exp(-t / d * 1.9) + .28 * np.sin(2.14 * ph) * np.exp(-t / d * 2.8); return np.tanh(1.5 * (y + slap * bp(r.standard_normal(len(t)), 250, hi) * np.exp(-t * 55) * 2.2))


BUK = [drum(58, .34, .5, .6, 1400, i) for i in range(3)]; KUNG = [drum(92 + i, .15, .35, .30, 1600, i + 5) for i in range(3)]


def deok(seed=0, k=1.0):
    t = T(.22); r = np.random.default_rng(seed); return (np.sin(2 * math.pi * 410 * t * (1 + .1 * np.exp(-t * 60))) * np.exp(-t * 48) + .5 * np.sin(2 * math.pi * 905 * t) * np.exp(-t * 70) + 1.1 * bp(r.standard_normal(len(t)), 1300, 6500) * np.exp(-t * 85)) * .8 * k


def jing(d=6.0, f=104):
    t = T(d); y = 0
    for i, (m, a, dc) in enumerate(((1, 1, .42), (1.51, .7, .55), (2.04, .8, .6), (2.63, .45, .9), (3.31, .4, 1.2), (4.27, .28, 1.7), (5.43, .2, 2.4), (6.9, .12, 3.2))): y = y + a * np.sin(2 * math.pi * f * m * (t + .012 * np.exp(-t * 3)) + i) * np.exp(-t * dc) * (1 + .12 * np.sin(2 * math.pi * (1.1 + .3 * i) * t))
    return y * np.minimum(1, t / .012) / 3 + bp(RNG.standard_normal(len(t)), 900, 4200) * np.exp(-t * 7) * .10


def brick(size=1.0, seed=0, hard=1.0):
    """Fired clay landing: a dull body, a stony knock, grit."""
    r = np.random.default_rng(seed); t = T(.55); f = r.uniform(78, 104) / size; k1, k2, k3 = r.uniform(290, 380), r.uniform(690, 880), r.uniform(1350, 1800); y = .95 * np.sin(2 * math.pi * f * (t + .02 * (1 - np.exp(-t * 40)))) * np.exp(-t * 17 / size); y += hard * (.50 * np.sin(2 * math.pi * k1 * t) * np.exp(-t * 58) + .34 * np.sin(2 * math.pi * k2 * t + 1) * np.exp(-t * 88) + .16 * np.sin(2 * math.pi * k3 * t) * np.exp(-t * 120)); y += bp(r.standard_normal(len(t)), 300, 2600) * np.exp(-t * 62) * .8 * hard + bp(r.standard_normal(len(t)), 2400, 8000) * np.exp(-t * 16) * (r.random(len(t)) < .05) * .7; return y * .8


def whoosh(d=.5, lo=350, hi=2400, seed=0, peak=.7):
    r = np.random.default_rng(seed); n = int(d * SR); x = r.standard_normal(n); u = np.linspace(0, 1, n); env = np.where(u < peak, (u / peak) ** 2.2, ((1 - u) / (1 - peak)) ** 1.4); a, b = lp(bp(x, lo, lo * 2.4), hi), bp(x, hi * .5, hi * 1.6); m = np.clip(u / peak, 0, 1); return (a * (1 - m) + b * m * .8) * env * 1.6


def shatter(seed=0, g=1.0):
    """The black splinters."""
    r = np.random.default_rng(seed); t = T(.5); y = np.zeros(len(t))
    for _ in range(26): i = int(r.exponential(.09) * SR); f = r.uniform(1900, 6800); q = T(.05); s = np.sin(2 * math.pi * f * q) * np.exp(-q * r.uniform(90, 200)) * r.uniform(.2, 1); m = min(len(s), len(y) - i); y[i:i + m] += s[:m] if m > 0 else 0
    return (y * .22 + bp(r.standard_normal(len(t)), 2000, 9000) * np.exp(-t * 24) * .30) * g


def chime(f=1480, d=3.0):
    t = T(d); return sum(a * np.sin(2 * math.pi * f * m * t + i) * np.exp(-t * k) for i, (m, a, k) in enumerate(((1, 1, 1.4), (2.76, .5, 2.6), (5.40, .22, 4.4), (1.006, .7, 1.5)))) * .4


VD = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else None; _V = {}


def voice(name, speed=1.0):
    if VD is None: return np.zeros(100)
    if name not in _V:
        import soundfile as sf
        p = VD / f"{name}.wav"; x = sf.read(p)[0] if p.exists() else np.zeros(SR // 10); _V[name] = x / (np.abs(x).max() + 1e-6)
    x = _V[name]; return np.interp(np.arange(0, len(x) - 1, speed), np.arange(len(x)), x)


def fade(x, a=.01, b=.08): n = len(x); u = np.arange(n) / SR; return x * np.minimum(1, u / a) * np.clip((n / SR - u) / b, 0, 1)


# =============================================================== score (120 bpm; one jajinmori jangdan = 2 seconds)
def music():
    P = lambda n, t, v=.8, d=2.4, pan=0, g=.42, **k: put("music", pluck(n, d, v, seed=int(t * 100), **k), t, g, pan)
    # 0 - 16.5: a few lonely notes
    for n, t, v in (("A3", .02, .55), ("E3", 2.52, .7), ("A2", 3.0, .75), ("C4", 4.5, .7), ("A3", 5.25, .6), ("G3", 6.0, .75), ("E3", 6.75, .65), ("F3", 7.5, .8), ("E3", 8.25, .7), ("D3", 9.0, .7), ("A2", 9.5, .55), ("E4", 10.62, .5), ("A3", 11.5, .6), ("C4", 12.25, .6), ("D4", 12.75, .6)): P(n, t, v, 2.8, RNG.uniform(-.25, .25), bend=.6)
    for i, n in enumerate(("E4", "G4", "A4", "C5", "D5", "E5")): P(n, at("s11", 9) + i * .083, .55 + .06 * i, 2.4, -.3 + .12 * i, .36)                        # the idea
    put("low", strings(["A1", "A2"], 5.6, .55, 1.6, .8, 520), 3.0, .55); put("low", strings(["E2", "A2", "C3"], 3.1, .5, 1.2, .6, 700), 5.9, .5); put("music", strings(["A4", "B4"], 2.8, .22, 1.4, .8, 1500, trem=9), 6.2, .30)
    for i, t in enumerate(np.concatenate([np.arange(4.5, 6, .5), np.arange(6, 7.5, .333), np.arange(7.5, 9.01, .25)])): put("low", BUK[i % 3], t, .16 + .016 * i, 0)
    for t in (9.5, 9.72, 10.35, 10.57): put("low", lp(BUK[0], 120), t, .42)                                                                             # her heart
    put("music", strings(["E4", "A4"], 2.6, .25, 1.0, 1.0, 1500), 11.6, .30); put("music", strings(["C4", "E4", "G4"], 2.2, .4, .8, .4, 1800), 14.4, .34)
    for i, (n, t) in enumerate((("A3", 14.5), ("E4", 14.83), ("A4", 15.0), ("C4", 15.25), ("G4", 15.5), ("C5", 15.67), ("D4", 16.0), ("A4", 16.17), ("D5", 16.33))): P(n, t, .62, 2.0, (-1) ** i * .25, .36)
    for i, t in enumerate(np.arange(15.5, 16.5, 1 / 6)): put("low", KUNG[0] if i % 3 == 0 else np.pad(deok(i), (0, 10)), t, .16 + .03 * i, -.2 if i % 3 == 0 else .25)
    # 16.5 - 29.5: the building
    CH = [("A", ["A2", "E3", "A3", "C4"], ["A3", "C4", "E4", "A4"]), ("F", ["F2", "C3", "F3", "A3"], ["F3", "A3", "C4", "A4"]), ("C", ["C2", "G2", "E3", "G3"], ["G3", "C4", "E4", "G4"]), ("G", ["G2", "D3", "G3", "D4"], ["G3", "D4", "G4", "A4"]), ("A", ["A2", "E3", "A3", "E4"], ["A3", "E4", "A4", "C5"]), ("F", ["F2", "C3", "A3", "F4"], ["A3", "C4", "F4", "C5"]), ("G", ["G2", "D3", "D4", "G4"], ["D4", "G4", "A4", "D5"])]
    for b, (r_, lowv, up) in enumerate(CH):
        t0 = 16.5 + 2 * b; d = 2.0 if b < 6 else 1.0; g = [.50, .58, .70, .78, .90, 1.0, 1.05][b]
        put("music", strings(lowv[1:], d, .9, .22 if b else .5, .25, 1500 + 260 * b), t0, .36 * g); put("low", strings([lowv[0]], d, 1.0, .08, .2, 700), t0, .50 * g)
        for q in np.arange(0, d - .01, 1 / 3): put("music", strings([lowv[2]], .13, 1.0, .02, .09, 1600 + 200 * b), t0 + q, .30 * g, 0)
        if b >= 2: put("music", strings(up[1:], d, .8, .30, .3, 2100 + 200 * b), t0, .22 * g)
        for i, q in enumerate((0, 3, 2, 3, 1, 2, 3, 1, 2, 3, 2, 1)):                       # running gayageum figure, 12 to the bar
            if i / 6 < d: n = up[q]; P(n, t0 + i / 6, (.80 if i % 3 == 0 else .55) * (.8 + .03 * b), 1.3, .30 * math.sin(i), .30 * g ** .5, bend=.15)
        # jajinmori: kung . . kung . deok kung deok . kung deok .
        for i, s in enumerate("K..K.DKDrKD."):
            tt = t0 + i / 6 + RNG.normal(0, .004)
            if i / 6 >= d: break
            if s == "K": put("low", KUNG[i % 3], tt, (.50 if i == 0 else .38) * g ** .7, -.15)
            if s == "D": put("music", deok(i + b * 12), tt, .20 * g ** .7, .3)
            if s == "r": put("music", deok(i + 90), tt - .045, .08 * g, .3); put("music", deok(i + 91), tt, .13 * g, .3)
        put("low", BUK[b % 3], t0, .62 * g, 0)
        if b >= 2: put("low", BUK[1], t0 + 1.0, .46 * g, 0) if d > 1 else None
        if b >= 4: [put("low", BUK[2], t0 + q, .34 * g, 0) for q in (.5, 1.5, 1.667, 1.833) if q < d]
    for i in range(12): put("low", BUK[i % 3], 28.5 + i / 12, .20 + .035 * i)               # roll into the last word
    put("music", daegeum([("E5", .75), ("G5", .25), ("A5", 1.0), ("G5", .5), ("E5", .25), ("D5", .25), ("D5", 1.0), ("E5", .5), ("A5", .75), ("C6", .25), ("A5", .5), ("C6", .5), ("A5", .5), ("G5", .25), ("A5", .75), ("G5", .5), ("A5", .5)]), 20.5, .20, .1)
    # 29.5 - 31.5: everything holds its breath
    put("music", strings(["E5", "A5"], 1.9, .5, .15, .15, 2600, trem=12), 29.5, .20); put("low", strings(["E2"], 1.9, .7, .3, .1, 500), 29.6, .45); P("E4", 30.0, .5, 1.6, 0, .3)
    # 31.5: the castle
    put("music", jing(), 31.5, .42); put("low", BUK[0], 31.5, 1.0); put("low", BUK[1], 31.52, .6); put("low", strings(["F1", "F2", "C3"], 1.7, 1.1, .03, 1.2, 900), 31.5, .62); put("music", strings(["A3", "C4", "F4", "A4", "C5"], 1.6, 1.2, .05, 1.4, 3200), 31.5, .62); put("music", strings(["F5", "C6"], 1.4, .8, .08, 1.4, 3800), 31.5, .24)
    for i, n in enumerate(("F3", "C4", "F4", "A4", "C5", "F5")): P(n, 31.5 + i * .045, .9, 2.6, -.4 + .16 * i, .30)
    P("A3", 33.5, .5, 2.4, 0, .32); P("C4", 34.0, .5, 2.4, 0, .30)
    # 34.5: on the balcony
    put("music", strings(["F3", "A3", "C4"], 1.0, .7, .5, .5, 1700), 34.5, .40); put("low", strings(["F2"], 1.0, .7, .4, .4, 600), 34.5, .36); put("music", strings(["E3", "G3", "C4"], 1.0, .7, .3, .5, 1700), 35.5, .40); put("low", strings(["C2", "C3"], 1.0, .7, .3, .4, 600), 35.5, .36)
    put("music", daegeum([("C5", .5), ("D5", .25), ("E5", .25), ("G5", 1.0), ("A5", .5), ("G5", .25), ("E5", .5), ("D5", .625), ("E5", .625), ("E5", 1.3)]), 34.5, .22, .05)
    for i, (n, t) in enumerate((("F3", 34.5), ("C4", 34.75), ("A4", 35.0), ("C3", 35.5), ("G3", 35.75), ("E4", 36.0), ("F3", 36.5), ("C4", 36.75), ("F4", 37.0), ("A4", 37.25), ("G3", 37.75), ("D4", 38.0), ("G4", 38.25), ("D5", 38.5))): P(n, t, .58, 2.4, (-1) ** i * .25, .34)
    for ch, lo, t, d in ((["A3", "C4", "F4", "A4"], ["F2", "F1"], 36.5, 1.25), (["G3", "D4", "G4", "A4"], ["G2", "G1"], 37.75, 1.25), (["G3", "C4", "E4", "G4"], ["C2", "C3"], 39.0, 1.0)): put("music", strings(ch, d, 1.0, .25, .5 if t < 39 else 1.3, 2300), t, .50); put("low", strings(lo, d, .9, .15, .4 if t < 39 else 1.2, 700), t, .46); put("low", BUK[0], t, .42 if t < 39 else .7)
    for i, n in enumerate(("C3", "G3", "C4", "E4", "G4", "C5")): P(n, 39.0 + i * .07, .75, 2.6, -.4 + .16 * i, .40)
    put("music", jing(4.0, 98), 39.0, .16)


# =============================================================== effects
def effects():
    B_ = lambda t, g=.6, s=1.0, pan=0, hard=1.0: put("sfx", brick(s, int(t * 1000), hard), t, g, pan)
    # the first word
    put("sfx", whoosh(.42, 300, 1900, 1, .8), at("s01", 2), .30, -.2); put("sfx", whoosh(.34, 500, 3000, 2, .90), at("s02", 4) - .36, .42, .45); hit = at("s02", 4); put("sfx", drum(70, .20, 1.2, .9, 3000, 9), hit, 1.5); put("sfx", bp(RNG.standard_normal(int(.10 * SR)), 900, 7000) * np.exp(-T(.10) * 60), hit, 1.9); ring = T(1.1); put("sfx", np.sin(2 * math.pi * 3150 * ring) * np.exp(-ring * 3.4) * np.minimum(1, ring / .03), hit + .03, .035)
    put("sfx", whoosh(.42, 220, 900, 3, .85), at("s03", 0), .42, .3); put("sfx", shatter(1), at("s03", 4), .5, .35); B_(at("s03", 6), 1.15, 1.25, .3); put("sfx", shatter(2), at("s03", 6), .6, .3); B_(at("s03", 8), .45, 1.0, .3)
    # the barrage
    for i in range(9): put("sfx", whoosh(.5, 300, 1600, 10 + i, .6), at("s04", 1 + i * 1.7), .14, .6 - i * .13)
    for i, t0 in enumerate((0, 1.5, 2.6, 4, 5.2, 6.4, 7.4, 8.2, 9.2, 9.8, 10.8, 11.6, 12.2, 12.8, 13.4)): put("sfx", whoosh(.62, 260, 2600, 30 + i, .86), at("s05", t0 + 3.2) - .5, .22 + .02 * i, (-1) ** i * .7)
    r = np.random.default_rng(3)
    for i in range(12):
        t = at("s06", 3.0 + i * 1.32)
        if i < 11: put("sfx", whoosh(.24, 500, 2600, 50 + i, .9), t - .22, .32, r.uniform(-.6, .6)); put("sfx", drum(r.uniform(88, 120), .09, 1.0, .6, 2600, 60 + i), t, .62, r.uniform(-.4, .4)); put("sfx", shatter(70 + i), t, .30, r.uniform(-.5, .5))
    for i in range(0, 84, 2):
        t = at("s07", 5.0 + 15.5 * (i / 84) ** .72)
        if t < SH["s08"] + .1: B_(t, r.uniform(.32, .58), r.uniform(.8, 1.3), r.uniform(-.7, .7))
    for i in range(9): put("sfx", lp(brick(1.3, 900 + i), 900), at("s08", 1 + i * 1.25), .34 - .02 * i, r.uniform(-.7, .7))
    # eyes open; hands; the first course
    br = T(.7); put("sfx", bp(RNG.standard_normal(len(br)), 500, 2600) * np.sin(math.pi * br / .7) ** 2, at("s09", 4.6), .10); put("sfx", bp(RNG.standard_normal(int(.35 * SR)), 1200, 5000) * np.hanning(int(.35 * SR)), at("s09", 7), .07)
    put("sfx", lp(brick(.8, 5, .5), 1800), at("s10", 5), .40, .1); put("sfx", bp(RNG.standard_normal(int(.4 * SR)), 500, 2600) * np.hanning(int(.4 * SR)), at("s10", 6), .13, .15); put("sfx", whoosh(.4, 400, 1700, 8, .8), at("s10", 14), .20, .5)
    for k, g in ((5, .8), (9, .7), (16, .8), (20, .75), (22, .8)): B_(at("s12", k), g, 1.0, .3)
    for k in (9, 20, 22): put("sfx", shatter(k), at("s12", k), .35, .45); put("sfx", whoosh(.3, 400, 2000, k, .9), at("s12", k) - .28, .22, .5)
    # building: a patter of brick, on the grid so it dances with the janggu
    for i in range(72 * 1):
        t = 16.5 + i / 12
        if t < 22.5 and (i % 2 == 0 or r.random() < .35): B_(t + r.normal(0, .006), r.uniform(.14, .30), r.uniform(.6, .95), r.uniform(-.8, .8), .9)
        if i % 9 == 4: put("sfx", whoosh(.4, 400, 2200, 200 + i, .85), t, .13, r.uniform(-.8, .8))
    for s, t0s in (("s14", (-4 + 4, 3, 3, 1)), ): pass
    LAND = dict(s14=[4, 3, 3, 1], s15=[3, 2.5, 2.5, 1], s16=[2.6, 2, 1], s18=[1.6, 1.6, .8]); LAND = {k: [q + 6 + (i * 2.2 if k in ("s14", "s15") else i * 1.6) for i, q in enumerate(v)] for k, v in LAND.items()}
    for s, L in LAND.items():
        for i, k in enumerate(L):
            t = at(s, min(k, 17 if s in ("s14", "s15") else 11)); B_(t, .55, .9, .3 - .2 * i); put("sfx", shatter(int(t * 50)), t, .26, .2); put("sfx", whoosh(.34, 420, 2100, int(t * 9), .9), t - .32, .20, .5)
    for i in range(6): t = at("s17", 1 + i * 2.1); put("sfx", brick(.8, 700 + i, .8), t, .34, r.uniform(-.5, .5))
    for i in range(5): t = at("s19", 1 + i * 2.4); put("sfx", brick(.75, 760 + i, 1.1), t, .42, .05); put("sfx", chime(1100 + 130 * i, 1.0), t, .04)
    for s in ("s14", "s15", "s16", "s18"):                                                 # her feet on the wall
        n = 18 if s in ("s14", "s15") else 12
        for k in np.arange(0, n, 2.33): put("sfx", bp(RNG.standard_normal(int(.05 * SR)), 260, 1500) * np.exp(-T(.05) * 90), at(s, k), .30, 0)
    # the last word
    put("sfx", whoosh(.44, 200, 1500, 77, .92), at("s20", 5) - .42, .55); t = at("s20", 5); put("sfx", drum(64, .16, .8, .8, 2400, 4), t, .8); B_(t, 1.0, 1.2); put("sfx", shatter(99), t, .75)
    sl = T(.40); put("sfx", (bp(RNG.standard_normal(len(sl)), 350, 1900) * np.sin(math.pi * sl / .4) ** .7 * (.7 + .3 * np.sin(2 * math.pi * 23 * sl))), at("s21", 0), .30); t = at("s21", 5); B_(t, 1.35, 1.5); put("sfx", drum(48, .30, .4, .5, 900, 6), t, .95); put("sfx", bp(RNG.standard_normal(int(.5 * SR)), 1500, 6000) * np.exp(-T(.5) * 9), t, .05)
    # wind, birds of the last act, the chime
    n = N; w = lp(bp(np.random.default_rng(4).standard_normal((n, 2)), 180, 900), 700); tt = np.arange(n) / SR; g = np.interp(tt, [0, 1, 1.4, 3, 9, 10, 11.5, 14, 16.5, 29.5, 31.5, 33.0, 34.5, 39, 40.5, 41], [.10, .10, .3, .12, .10, .42, .40, .22, .10, .12, .22, .55, .42, .36, .1, 0]) * (1 + .4 * np.sin(2 * math.pi * .23 * tt) + .2 * np.sin(2 * math.pi * .61 * tt + 1)); put("amb", w * g[:, None], 0, .55)
    for t, f, g in ((34.62, 1480, .16), (34.80, 1865, .08), (35.75, 1480, .13), (35.98, 1660, .07), (36.9, 1865, .07), (37.5, 1480, .06)): put("sfx", chime(f), t, g, .45)


# =============================================================== the crowd
def voices():
    r = np.random.default_rng(8); L = [f"l{i}{j}" for i in range(6) for j in range(3) if (VD / f"l{i}{j}.wav").exists()]
    def laugh(t, d, g, n, bus="voice", low=None, spread=.8):
        for i in range(n):
            x = fade(voice(L[int(r.integers(len(L)))], r.uniform(.84, 1.22)), .02, .12); x = lp(x, low) if low else x; put(bus, x, t + r.uniform(-.15, max(.05, d - .8)), g * r.uniform(.5, 1), r.uniform(-spread, spread))
    laugh(0, 1.2, .44, 12); laugh(.6, .95, .36, 9); put("voice", fade(voice("w00a", 1.0)), at("s01", 2), .95, -.15)
    # the hit cuts the crowd to a muffled hum
    laugh(3.0, 1.5, .15, 9, low=3200); W_ = [f"w{i:02d}{q}" for i in range(18) for q in "ab"]
    for i in range(13): put("voice", lp(fade(voice(W_[(i * 11 + 3) % 36], r.uniform(.9, 1.1))), 3600), 3.05 + i * .115, .26, .75 - .05 * i)
    for i, k in enumerate((1, 6, 4, 2, 3, 5, 8, 17, 9, 10, 13, 14, 11, 16, 6)): put("voice", fade(voice(f"w{k:02d}{'ab'[i % 2]}", r.uniform(.94, 1.08))), 4.5 + i * .098, .36 + .02 * i, (-1) ** i * .6)
    for i, k in enumerate((1, 5, 4, 8, 2, 15, 9, 13, 10, 3, 16)): put("voice", fade(voice(f"w{k:02d}{'ba'[i % 2]}", r.uniform(.94, 1.1))), at("s06", 1 + i * 1.32), .46, r.uniform(-.8, .8))
    laugh(6.0, 3.0, .14, 14, low=3800)
    for i in range(11): put("voice", lp(fade(voice(W_[(i * 7 + 5) % 36], r.uniform(.86, 1.0))), 2400 - 90 * i), 7.55 + i * .15, .34 - .012 * i, r.uniform(-.8, .8))
    laugh(9.0, 1.0, .13, 7, low=700); [put("voice", lp(fade(voice(W_[(i * 5) % 36], .84)), 600), 9.0 + i * .17, .34 - .04 * i, r.uniform(-.7, .7)) for i in range(6)]
    put("voice", lp(fade(voice("w03b")), 2600), at("s10", 14), .30, .5); [put("voice", lp(fade(voice(f"w{k:02d}a")), 2800), t, .24, .5) for k, t in ((3, at("s12", 5)), (7, at("s12", 16)), (5, at("s12", 19)))]
    for i in range(30): put("voice", lp(hp(fade(voice(W_[(i * 13 + 2) % 36], r.uniform(.94, 1.12))), 260), 2600), 16.6 + i * .42, .115, r.uniform(-.9, .9))       # still shouting, but small now
    put("voice", fade(voice("w06a", .90)), at("s20", 0), .95, 0)


def room(x, d, wet, lo=200, hi=5200, seed=1, pre=.012):
    t = T(d); r = np.random.default_rng(seed); ir = r.standard_normal((len(t), 2)) * np.exp(-t * 6.9 / d)[:, None]; ir = hp(lp(ir, hi), lo); ir /= np.sqrt((ir ** 2).sum(0)); y = np.stack([fftconvolve(x[:, c], ir[:, c])[:len(x)] for c in (0, 1)], 1); return x + wet * np.roll(y, int(pre * SR), 0)


def main(out):
    music(); effects(); voices(); tt = np.arange(len(BUS["music"])) / SR
    B = BUS; B["music"] = room(B["music"], 2.6, .34, 220, 5200, 1); B["low"] = room(B["low"], 1.4, .12, 60, 1800, 2); B["sfx"] = room(B["sfx"], 1.1, .16, 200, 6000, 3); B["voice"] = room(B["voice"], 1.5, .24, 300, 4600, 4)
    # after the first slap the world goes dull for a moment; before the castle everything stops dead
    dull = np.interp(tt, [0, 1.24, 1.30, 2.35, 2.5, 99], [0, 0, 1, 1, 0, 0])[:, None]; B["voice"] = B["voice"] * (1 - dull) + lp(B["voice"], 500) * dull * .8
    stop = lambda a, b, q: np.interp(tt, [0, a - .03, a, b - .06, b, 99], [1, 1, q, q, 1, 1])[:, None]; B["music"] = B["music"] * stop(29.5, 31.5, .75); B["low"] = B["low"] * stop(29.5, 31.5, .8); B["voice"] = B["voice"] * np.interp(tt, [0, 9.6, 10.1, 11.5, 29.3, 29.45, 31.2, 31.5, 99], [1, 1, .15, 1, 1, 1, 1, 0, 0])[:, None]
    env = lp(np.abs(B["voice"]).max(1) + .6 * np.abs(B["sfx"]).max(1), 6); duck = 1 / (1 + .9 * np.clip(env, 0, 1))[:, None]
    mix = 1.15 * B["music"] * duck + .72 * B["low"] * (1 - (1 - duck) * .5) + .82 * B["sfx"] + .80 * B["voice"] + B["amb"]; mix = hp(mix, 28)[:N]; mix *= np.interp(tt[:N], [0, .01, 40.2, 41.0], [0, 1, 1, 0])[:, None]; mix = np.tanh(mix * .9) / .9
    import soundfile as sf
    for k in B: print(f"{k:6s} rms {20 * math.log10(np.sqrt((B[k] ** 2).mean()) + 1e-9):6.1f} dB  peak {np.abs(B[k]).max():.2f}")
    raw = out + ".raw.wav"; sf.write(raw, mix / max(1, np.abs(mix).max()), SR, subtype="FLOAT"); lim = lambda g: f"volume={g}dB,alimiter=limit=0.84:attack=4:release=90:level=disabled"; g = 0.0
    def lufs(f):
        e = subprocess.run(["ffmpeg", "-hide_banner", "-i", raw, "-af", f + ",ebur128=peak=true", "-f", "null", "-"], capture_output=True, text=True).stderr.split("Summary:")[1]; return float(e.split("I:")[1].split()[0]), float(e.split("Peak:")[1].split()[0])
    for _ in range(4): i, p = lufs(lim(g)); g += -14.5 - i
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", raw, "-af", lim(g), "-ar", "48000", "-c:a", "pcm_s16le", out], check=True); print("integrated, true peak:", lufs(lim(g))); pathlib.Path(raw).unlink()


if __name__ == "__main__": main(sys.argv[2])
