"""Score, foley and final mix for 《서명하시겠습니까 — 코믹 히스토리 판본》.
usage: python mix.py [--from SEC --to SEC] [--out mix.wav]
Reads timeline.json (voice lines) and events.json (window.EV from the page). Everything is synthesised here.
  music  — a small comic pit band: tuba oom-pah and trombone for 찬성, accordion for 반대, timpani for 국가,
           glockenspiel for 시민, pizzicato bass and brushes underneath. Chapters 6 and 14 drop the band:
           low strings and slow timpani only, no comic sounds.
  foley  — paper: slap, slide, whoosh, rip, scissors, stamp, pin, page turns; pops for bubbles, a slide whistle for hats.
Writes a mastered float WAV (-14 LUFS integrated, true peak about -1.5 dBFS); voice sits about 10 dB over the music."""
import json, sys, subprocess, re, os
import numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt, resample_poly, lfilter

SR = 48000
args = sys.argv[1:]
def opt(k, d):
    return args[args.index(k) + 1] if k in args else d
T_FROM, T_TO = float(opt('--from', 0)), opt('--to', None)
OUT = opt('--out', 'mix.wav')

TL = json.load(open('timeline.json'))
EVJ = json.load(open('events.json'))
DUR = TL['dur']
N = int(DUR * SR) + SR
LINE = {l['id']: l for l in TL['lines']}
def T(i, d=0.0): return LINE[i]['t0'] + d
def TE(i, d=0.0): return LINE[i]['t1'] + d
rng = np.random.default_rng(17)

# ---------------- helpers ----------------
def sos(kind, f, o=2): return butter(o, f, kind, fs=SR, output='sos')
def lp(x, f, o=2): return sosfilt(sos('low', f, o), x)
def hp(x, f, o=2): return sosfilt(sos('high', f, o), x)
def bp(x, lo, hi, o=2): return sosfilt(sos('band', [lo, hi], o), x)
def tt(d): return np.arange(int(d * SR)) / SR
def mtof(m): return 440.0 * 2 ** ((m - 69) / 12)
def noise(d): return rng.standard_normal(int(d * SR))

def add(buf, sig, t0, gain=1.0, pan=0.0):
    i = int(round(t0 * SR))
    if i < 0: sig = sig[-i:]; i = 0
    if i >= len(buf) or len(sig) == 0: return
    sig = sig[: len(buf) - i] * gain
    l, r = np.cos((pan + 1) * np.pi / 4) * 1.414, np.sin((pan + 1) * np.pi / 4) * 1.414
    buf[i:i + len(sig), 0] += (sig * l).astype(np.float32)
    buf[i:i + len(sig), 1] += (sig * r).astype(np.float32)

def env_ar(t, d, a, r):
    return np.minimum(1, t / max(a, 1e-4)) * np.clip((d - t) / max(r, 1e-4), 0, 1)

# ---------------- instruments ----------------
def saw(f, t, ph=0.0):
    return 2 * np.mod(f * t + ph, 1.0) - 1

def strings(ms, dur, bright=1300):
    """A section of low strings: three detuned bows per note, slow vibrato, soft attack."""
    t = tt(dur); s = np.zeros(len(t))
    for m in ms:
        f = mtof(m)
        for k, det in enumerate((-0.12, 0.0, 0.14)):
            vib = 1 + 0.0025 * np.sin(2 * np.pi * (4.6 + 0.4 * k) * t + rng.random() * 6) * np.minimum(1, t / 1.5)
            ph = np.cumsum(f * (1 + det / 100) * vib) / SR
            s += 2 * np.mod(ph + rng.random(), 1.0) - 1
    s = lp(lp(s / (len(ms) * 3), bright), bright * 1.6)
    bowing = 0.85 + 0.15 * np.sin(2 * np.pi * 0.21 * t + rng.random() * 6)
    return s * bowing * env_ar(t, dur, 1.3, 1.6)

def cb_pizz(m, dur=0.9):
    t = tt(dur); f = mtof(m)
    s = (np.sin(2 * np.pi * f * t) + 0.45 * np.sin(4 * np.pi * f * t) * np.exp(-t * 9)
         + 0.2 * np.sin(6 * np.pi * f * t) * np.exp(-t * 16))
    thump = lp(noise(dur), 500) * np.exp(-t * 60) * 0.5
    return (s * np.exp(-t * 4.2) + thump) * np.minimum(1, t / 0.004)

def frame_drum(g=1.0):
    t = tt(0.6); f = 62 + 50 * np.exp(-t * 22)
    body = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 7)
    skin = bp(noise(0.6), 150, 900) * np.exp(-t * 30) * 0.5
    return np.tanh((body + skin) * 1.3) * g

def woodblock(hi=True):
    t = tt(0.12); f = 1180 if hi else 860
    return (np.sin(2 * np.pi * f * t) * np.exp(-t * 55) + bp(noise(0.12), f * .8, f * 2.5) * np.exp(-t * 90) * 0.5)

def timpani(m=38, dur=3.5, roll=0.0):
    t = tt(dur); f = mtof(m) * (1 + 0.02 * np.exp(-t * 8))
    s = (np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 1.1)
         + 0.5 * np.sin(2 * np.pi * np.cumsum(f * 1.504) / SR) * np.exp(-t * 2.2)
         + 0.25 * np.sin(2 * np.pi * np.cumsum(f * 1.742) / SR) * np.exp(-t * 3.5))
    mallet = lp(noise(dur), 1200) * np.exp(-t * 45) * 0.5
    out = (s + mallet) * np.minimum(1, t / 0.003)
    if roll > 0:   # a crescendo roll that lands on the stroke
        r = tt(roll); rl = np.zeros(len(r))
        for k in np.arange(0, roll, 0.055):
            i = int(k * SR); seg = min(len(rl) - i, int(0.3 * SR))
            tk = np.arange(seg) / SR
            rl[i:i + seg] += np.sin(2 * np.pi * mtof(m) * tk) * np.exp(-tk * 9) * (k / roll) ** 2 * 0.5
        out = np.concatenate([rl, out])
    return out

def metal(m=74, dur=4.0):
    t = tt(dur); f = mtof(m); s = np.zeros(len(t))
    for ratio, amp, dec in ((1, 1, 1.0), (2.41, .5, 1.8), (3.87, .35, 2.6), (5.43, .2, 4), (7.1, .12, 6)):
        s += amp * np.sin(2 * np.pi * f * ratio * t + rng.random() * 6) * np.exp(-t * dec)
    return s * np.minimum(1, t / 0.001) * 0.6

def tamtam(dur=9.0):
    t = tt(dur); s = np.zeros(len(t))
    for k in range(60):
        f = 70 * (1 + k * 0.37) * (1 + rng.random() * 0.03)
        swell = np.minimum(1, t / (0.4 + 0.9 * rng.random()))
        s += np.sin(2 * np.pi * f * t + rng.random() * 6) * swell * np.exp(-t * (0.35 + k * 0.02)) / (1 + k * 0.15)
    hit = lp(noise(dur), 900) * np.exp(-t * 20)
    return hp(s / 12 + hit * 0.6, 50) * np.minimum(1, t / 0.005)

def drone(m, dur):
    t = tt(dur); f = mtof(m)
    s = np.sin(2 * np.pi * f * t) + 0.45 * np.sin(2 * np.pi * 2 * f * t + 0.3) + 0.2 * np.sin(2 * np.pi * 3.01 * f * t)
    return s * (0.75 + 0.25 * np.sin(2 * np.pi * 0.06 * t)) * env_ar(t, dur, 4, 4)

# ---------------- the comic band ----------------
def brass(m, dur, bright=900, att=0.035):
    t = tt(dur); f = mtof(m)
    vib = 1 + 0.004 * np.sin(2 * np.pi * 5.2 * t) * np.clip((t - .12) / .3, 0, 1)
    ph = np.cumsum(f * vib) / SR; x = 2 * np.mod(ph, 1.0) - 1
    e = env_ar(t, dur, att, 0.09)
    lo = lp(x, bright * 0.55); x = lo + (lp(x, bright * 1.3) - lo) * e
    return np.tanh(x * 1.6) * e

def tuba(m, dur=0.32): return brass(m, dur, 420)
def trombone(m, dur=0.5): return brass(m, dur, 1500, 0.05)

def accordion(ms, dur):
    t = tt(dur); s = np.zeros(len(t))
    for m in ms:
        f = mtof(m)
        for det in (-0.0019, 0.0021):
            ph = np.mod(f * (1 + det) * t + rng.random(), 1.0)
            s += np.where(ph < 0.32, 1.0, -0.45)
    s = bp(s / (2 * len(ms)), 180, 3200)
    return s * env_ar(t, dur, 0.07, 0.12) * (0.88 + 0.12 * np.sin(2 * np.pi * 5.5 * t))

def glock(m, dur=1.6):
    t = tt(dur); f = mtof(m)
    s = (np.sin(2 * np.pi * f * t) * np.exp(-t * 2.2) + 0.35 * np.sin(2 * np.pi * f * 2.76 * t) * np.exp(-t * 6)
         + 0.18 * np.sin(2 * np.pi * f * 5.4 * t) * np.exp(-t * 11))
    return s * np.minimum(1, t / 0.0015)

def brush(d=0.18, g=1.0):
    t = tt(d); return hp(noise(d), 2500) * np.exp(-t * 22) * 0.35 * g

# ---------------- paper foley ----------------
def swish(d=0.5, lo=400, hi=3500):
    t = tt(d); u = t / d
    return bp(noise(d), lo, hi) * np.sin(np.pi * u) ** 2 * 0.6
def f_slap():
    t = tt(0.35); return (lp(noise(0.35), 2200) * np.exp(-t * 38) + np.sin(2 * np.pi * 90 * t) * np.exp(-t * 26) * 0.7) * np.minimum(1, t / 0.001)
def f_tap(g=1.0):
    t = tt(0.12); return bp(noise(0.12), 600, 3500) * np.exp(-t * 70) * 0.6 * g
def f_thump():
    t = tt(0.5); f = 70 + 40 * np.exp(-t * 25)
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 9) + lp(noise(0.5), 400) * np.exp(-t * 30) * 0.4
def f_stamp():
    return np.concatenate([np.zeros(int(0.0 * SR)), f_thump() * 0.9]) + np.pad(f_tap(1.4), (0, int(0.38 * SR)))
def f_pin():
    t = tt(0.3); return np.sin(2 * np.pi * 2600 * t) * np.exp(-t * 40) * 0.25 + np.pad(f_tap(1.2), (0, len(t) - int(0.12 * SR)))
def f_snip(d=1.2):
    out = np.zeros(int((d + 0.2) * SR))
    for k in np.arange(0, d, 0.16):
        t = tt(0.06); c = (bp(noise(0.06), 2500, 9000) * np.exp(-t * 120) + np.sin(2 * np.pi * 3400 * t) * np.exp(-t * 90) * 0.3)
        i = int(k * SR); out[i:i + len(c)] += c
    return out
def f_rip(d=0.4):
    t = tt(d); cr = (rng.random(len(t)) < 0.02) * rng.standard_normal(len(t)) * 3
    return bp(noise(d) + cr, 500, 6000) * env_ar(t, d, 0.01, 0.12) * 0.7
def f_pop(hi=1.0):
    t = tt(0.14); f = 300 * hi + 900 * hi * t / 0.14
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 30) * 0.5
def f_whistle(up=True):
    t = tt(0.45); f = np.where(up, 700 + 1400 * (t / 0.45) ** 0.8, 2100 - 1400 * (t / 0.45))
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * env_ar(t, 0.45, 0.03, 0.1) * 0.35
def f_puff():
    t = tt(0.4); return lp(noise(0.4), 900) * env_ar(t, 0.4, 0.02, 0.3) * 0.5

# ---------------- score ----------------
TL_ = None
COMIC_BPM = 100; CB = 60 / COMIC_BPM; CBAR = CB * 4
DARK_BEAT = 60 / 60; DBAR = DARK_BEAT * 4
# chords as (bass root midi, upper triad)
CHC = {'F': (41, [65, 69, 72]), 'C': (36, [64, 67, 72]), 'Dm': (38, [62, 65, 69]), 'Bb': (34, [62, 65, 70]),
       'Gm': (43, [62, 67, 70]), 'A': (45, [61, 64, 69]), 'C7': (36, [64, 67, 70])}
PRG = {'pro': ['F', 'C7', 'F', 'C'], 'con': ['Dm', 'Gm', 'A', 'Dm'], 'mid': ['F', 'Dm', 'Bb', 'C'], 'open': ['Bb', 'F', 'Gm', 'C']}
GLOCK = [72, 76, 79, 77, 76, 74, 72, 74]   # the citizen's little tune
#   chapter → (progression, layers)   layers: tuba, trom, acc, glock, pizz, brush, timp, str (dark)
MOOD = {
    1: ('mid', {'glock', 'pizz', 'softstr'}), 2: ('mid', {'pizz', 'glock', 'brush'}), 3: ('mid', {'pizz', 'timp', 'brush'}),
    4: ('pro', {'tuba', 'trom', 'brush'}), 5: ('con', {'acc', 'pizz', 'brush'}), 6: ('dark', set()),
    7: ('con', {'acc', 'pizz'}), 8: ('mid', {'glock', 'pizz'}), 9: ('mid', {'tuba', 'acc', 'pizz'}),
    10: ('mid', {'timp', 'pizz', 'softstr'}), 11: ('open', {'pizz', 'glock', 'brush'}), 12: ('open', {'tuba', 'acc', 'softstr'}),
    13: ('mid', {'glock', 'pizz', 'brush'}), 14: ('dark', set()),
}
DARK = {6, 14}
starts = [(0.0, 1)] + [(T(f's{n:02d}_001') - 5.4, n) for n in range(2, 15)]
END_MUSIC = T('s14_018') + 6.0
dark_spans = [(c0, (starts[k + 1][0] if k + 1 < len(starts) else END_MUSIC)) for k, (c0, ch) in enumerate(starts) if ch in DARK]
def in_dark(t): return any(a - 0.5 <= t <= b + 0.5 for a, b in dark_spans)

DSTR = {'Dm': [38, 45, 50, 53, 57], 'Bb': [34, 46, 50, 53, 58], 'Gm': [31, 43, 50, 55, 58], 'A': [33, 45, 49, 52, 57], 'Eb': [27, 39, 46, 51, 55]}
MUS = np.zeros((N, 2), np.float32)
for k, (c0, ch) in enumerate(starts):
    c1 = starts[k + 1][0] if k + 1 < len(starts) else END_MUSIC
    prog, layers = MOOD[ch]; L = c1 - c0
    buf = np.zeros((int((L + 6) * SR), 2), np.float32)
    if prog == 'dark':
        seq = ['Dm', 'Eb', 'Dm', 'A'] if ch == 6 else ['Dm', 'Bb', 'Gm', 'A']
        for b in range(int(np.ceil(L / DBAR)) + 1):
            t0 = b * DBAR; ch5 = DSTR[seq[(b // 2) % 4]]
            if b % 2 == 0:
                add(buf, strings(ch5[1:], DBAR * 2 + 1.4), t0, 0.22, -0.25)
                add(buf, strings(ch5[:2], DBAR * 2 + 1.4, 700), t0, 0.17, 0.3)
            if b % 4 == 0: add(buf, timpani(ch5[0] + 12 if ch5[0] < 36 else ch5[0], 4.0), t0, 0.12, 0)
        add(buf, drone(26, L + 3), 0, 0.08, 0)
    else:
        seq = PRG[prog]
        for b in range(int(np.ceil(L / CBAR)) + 1):
            t0 = b * CBAR; root, tri = CHC[seq[b % 4]]
            if 'tuba' in layers and (ch != 9 or b % 4 < 2):
                for bt in (0, 2): add(buf, tuba(root - 12 + (7 if bt == 2 else 0), 0.34), t0 + bt * CB, 0.20, -0.1)
                for bt in (1, 3): add(buf, brass(tri[0] - 12, 0.18, 900) + brass(tri[1] - 12, 0.18, 900), t0 + bt * CB, 0.07, 0.2)
            if 'trom' in layers and b % 4 == 3: add(buf, trombone(tri[2] - 12, 1.2), t0, 0.07, 0.3)
            if 'acc' in layers and (ch != 9 or b % 4 >= 2):
                add(buf, cb_pizz(root - 12 if root > 40 else root, 0.6), t0, 0.15, 0)
                for bt in (1, 2, 3): add(buf, accordion(tri, CB * 0.8), t0 + bt * CB, 0.09, 0.25)
            if 'pizz' in layers and 'acc' not in layers:
                for bt, off in ((0, 0), (2, 7)): add(buf, cb_pizz(root + off - (12 if root > 40 else 0), 0.8), t0 + bt * CB, 0.17, 0.1)
            if 'brush' in layers:
                for bt in (1, 3): add(buf, brush(0.18), t0 + bt * CB, 0.5, -0.3)
            if 'timp' in layers and b % 2 == 0: add(buf, timpani(root if root < 40 else root - 12, 2.2), t0, 0.10, 0)
            if 'glock' in layers and b % 2 == 0:
                for j in range(4): add(buf, glock(GLOCK[(b // 2 * 4 + j) % 8] + (0 if j else 0), 1.4), t0 + j * CB * 2 / 2, 0.045, 0.35)
            if 'softstr' in layers and b % 2 == 0:
                add(buf, strings([root, root + 7, tri[0] - 12], CBAR * 2 + 1.2, 900), t0, 0.10, 0)
    ti = np.arange(len(buf)) / SR
    env = np.clip(ti / 1.2, 0, 1) * np.clip((L + 1.2 - ti) / 1.2, 0, 1)
    buf *= env[:, None].astype(np.float32)
    seg = int((L + 1.2) * SR)
    add(MUS, buf[:seg, 0], c0, 1.0, -1.0); add(MUS, buf[:seg, 1], c0, 1.0, 1.0)

# accents
ACC = np.zeros((N, 2), np.float32)
evs = sorted(EVJ['ev'] if isinstance(EVJ, dict) else EVJ, key=lambda e: e['t'])
title1 = T('s01_007') - 0.25 + 0.55
add(ACC, timpani(41, 3.5, roll=1.6), title1 - 1.6, 0.30, 0)                        # the film title slaps down
for j, m in enumerate((72, 77, 81, 84)): add(ACC, glock(m, 2.0), title1 + 0.12 * j, 0.06, 0.2)
add(ACC, timpani(38, 5.0, roll=2.2), T('s05_049') - 2.2, 0.36, 0)                  # 오판: the last card
add(ACC, timpani(38, 4.0), T('s06_007') + 1.6, 0.32, 0)                             # 4.1%
add(ACC, glock(84, 3.0), T('s06_009') + 1.1, 0.05, 0.2)                             # the one pin out of twenty-four
add(ACC, timpani(33, 4.0), T('s11_059') + 0.3, 0.30, 0)                             # the cliff
add(ACC, strings([26, 38], 7.0, 500), T('s14_016') + 0.5, 0.18, 0)
title2 = T('s14_018') - 0.2 + 0.55
add(ACC, timpani(29, 7.0, roll=1.3), title2 - 1.3, 0.36, 0)                         # the last title card
add(ACC, glock(72, 4.0), title2 + 0.4, 0.05, 0)

# automation
auto = np.ones(N, np.float32)
def dip(a, b, g, ramp=0.25):
    i0, i1 = max(0, int((a - ramp) * SR)), min(N, int((b + ramp) * SR) + 1)
    ti = np.arange(i0, i1) / SR
    m = np.clip(np.minimum((ti - (a - ramp)) / ramp, ((b + ramp) - ti) / ramp), 0, 1)
    auto[i0:i1] = np.minimum(auto[i0:i1], 1 - (1 - g) * m)
dip(TE('s05_048') + 0.1, T('s05_049') + 1.0, 0.1, 0.5)      # silence before 오판
dip(T('s06_007') - 0.5, T('s06_007') + 1.4, 0.25, 0.3)
dip(T('s11_059') - 0.4, T('s11_059') + 0.6, 0.3, 0.3)
MUS *= auto[:, None]

# ---------------- voice ----------------
VOX = np.zeros(N, np.float32)
for l in TL['lines']:
    x, sr = sf.read(f"voice/{l['id']}.wav", dtype='float32')
    if x.ndim > 1: x = x.mean(1)
    x = resample_poly(x, SR, sr).astype(np.float32)
    x = hp(x, 70).astype(np.float32)
    rms = np.sqrt(np.mean(x[np.abs(x) > 0.01] ** 2) + 1e-9)
    x *= 0.12 / rms
    i = int(round(l['t0'] * SR)); VOX[i:i + len(x)] += x[: N - i]
v = VOX.astype(np.float64); del VOX
lvl = np.abs(v); a_, r_ = np.exp(-1 / (0.005 * SR)), np.exp(-1 / (0.12 * SR))
envv = np.maximum(lfilter([1 - r_], [1, -r_], lvl), lfilter([1 - a_], [1, -a_], lvl)); del lvl
thr = 10 ** (-22 / 20)
v = v * np.where(envv > thr, (thr / np.maximum(envv, 1e-9)) ** (1 - 1 / 3), 1.0) * 1.6; del envv
v = v + 0.10 * bp(v, 2500, 5000)   # a touch of presence so the voice reads over the band
de = lfilter([1 - np.exp(-1 / (0.35 * SR))], [1, -np.exp(-1 / (0.35 * SR))], (np.abs(v) > 0.02).astype(np.float64))
duck = (1 - 0.5 * np.clip(de * 1.6, 0, 1)).astype(np.float32); del de
MUS *= duck[:, None]

# ---------------- foley from window.EV ----------------
FX = np.zeros((N, 2), np.float32)
COMIC = {'bubble', 'shout', 'popup', 'hatjump', 'puff', 'glow', 'hop', 'stomp', 'arms'}
SND = {
    'slide': (lambda e: swish(e.get('d', .55), 500, 4000), 0.10), 'drop': (lambda e: swish(e.get('d', .55), 300, 2500), 0.12),
    'pageout': (lambda e: swish(.8, 250, 2500), 0.12), 'pageslide': (lambda e: swish(.7, 400, 5000), 0.14), 'pagein': (lambda e: swish(.7, 300, 3000), 0.12),
    'pullout': (lambda e: swish(2.0, 200, 3000), 0.18), 'titleslap': (lambda e: f_slap(), 0.34), 'thump': (lambda e: f_thump(), 0.20),
    'slap': (lambda e: f_slap(), 0.22), 'slip': (lambda e: f_tap(1.0), 0.18), 'paper': (lambda e: swish(.35, 800, 5000), 0.14),
    'stamp': (lambda e: f_stamp(), 0.30), 'pin': (lambda e: f_pin(), 0.24), 'tick': (lambda e: f_tap(.6), 0.10), 'sheet': (lambda e: f_tap(.8), 0.12),
    'snip': (lambda e: f_snip(e.get('d', 1.2)), 0.16), 'print': (lambda e: swish(.4, 1500, 7000), 0.06), 'whoosh': (lambda e: swish(e.get('d', .6), 300, 3000), 0.16),
    'rip': (lambda e: f_rip(e.get('d', .4)), 0.30), 'peel': (lambda e: f_rip(.25), 0.14),
    'bubble': (lambda e: f_pop(1.0), 0.18), 'shout': (lambda e: f_pop(1.4), 0.22), 'popup': (lambda e: f_pop(0.8), 0.18),
    'hatjump': (lambda e: f_whistle(True), 0.22), 'puff': (lambda e: f_puff(), 0.20), 'glow': (lambda e: glock(84, 2.0) * .6, 0.10),
    'hop': (lambda e: f_tap(.5), 0.10), 'stomp': (lambda e: f_thump(), 0.14), 'arms': (lambda e: swish(.2, 1500, 6000), 0.04),
}
lastT = {}
for e in evs:
    ty, t = e['type'], e['t']
    if ty not in SND: continue
    if ty in lastT and t - lastT[ty] < 0.07: continue
    lastT[ty] = t
    if in_dark(t) and ty in COMIC: continue        # the dark pages keep no comic sounds
    f, g = SND[ty]
    if in_dark(t): g *= 0.6
    add(FX, f(e), t, g, float(np.clip((rng.random() - 0.5) * 0.6, -0.4, 0.4)))
room = lp(rng.standard_normal(N), 300) * 0.004
FX[:, 0] += room.astype(np.float32); FX[:, 1] += np.roll(room, 2400).astype(np.float32); del room

_sp = np.abs(v) > 0.02
_db = lambda x: 20 * np.log10(np.sqrt(np.mean(x ** 2)) + 1e-12)
print(f"voice {_db(v[_sp]):.1f} dB | music under voice {_db(MUS[_sp, 0]):.1f} dB | music in gaps {_db(MUS[~_sp, 0]):.1f} dB | fx {_db(FX[:, 0]):.1f} dB")
MIX = MUS; MIX += ACC; MIX += FX; del ACC, FX
MIX[:, 0] += v.astype(np.float32); MIX[:, 1] += v.astype(np.float32); del v
ti = np.arange(N) / SR
MIX *= np.clip((DUR - 0.2 - ti) / 2.0, 0, 1)[:, None].astype(np.float32); del ti
a, b = int(T_FROM * SR), int(float(T_TO) * SR) if T_TO else int(DUR * SR)
MIX = MIX[a:b]
# ---------------- master ----------------
def lufs(x):
    sf.write('_meas.wav', x, SR, subtype='FLOAT')
    o = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', '_meas.wav', '-af', 'ebur128=peak=true', '-f', 'null', '-'], capture_output=True, text=True).stderr
    os.remove('_meas.wav')
    return float(re.findall(r'I:\s+(-?[\d.]+) LUFS', o)[-1]), float(re.findall(r'Peak:\s+(-?[\d.inf]+) dBFS', o)[-1])

def limit(x, ceil_db=-1.5, hold=0.02):
    from scipy.ndimage import minimum_filter1d, uniform_filter1d
    c = 10 ** (ceil_db / 20); pk = np.empty(len(x)); step = SR * 30
    for i in range(0, len(x), step):
        seg = x[max(0, i - 64): i + step + 64]
        p = np.abs(resample_poly(seg, 4, 1, axis=0)).max(1).reshape(-1, 4).max(1)
        off = i - max(0, i - 64)
        pk[i:i + step] = p[off: off + min(step, len(x) - i)]
    need = np.minimum(1.0, c / np.maximum(pk, 1e-9)); w = int(hold * SR)
    g = uniform_filter1d(minimum_filter1d(need, 2 * w + 1), w + 1)
    return x * np.minimum(g, need)[:, None]

I0, _ = lufs(MIX)
MIX = (MIX * 10 ** ((-14 - I0) / 20)).astype(np.float32)
MIX = limit(MIX.astype(np.float64)).astype(np.float32)
I1, P1 = lufs(MIX)
sf.write(OUT, MIX, SR, subtype='FLOAT')
print(f'{OUT}: {len(MIX) / SR:.1f}s  loudness {I0:.1f} → {I1:.1f} LUFS, true peak {P1:.1f} dBFS')
