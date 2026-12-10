"""Score, foley and final mix for 《서명하시겠습니까 — 사형 집행을 둘러싼 열네 장의 판화》 (woodcut version).
usage: python mix.py [--from SEC --to SEC] [--out mix.wav]
Reads timeline.json (voice lines) and events.json (window.EV from the page).
Everything is synthesised here. Palette: a print shop at night, scored for low strings.
  music  — bowed low strings (D minor, 66 BPM), contrabass pizzicato, frame drum heartbeat,
           woodblock clock, timpani, struck metal; one tam-tam in the whole film (오판).
  foley  — knife into wood, gouge, seal, nick, brayer, paper, baren, peel, impression, wash.
Writes a mastered float WAV (-14 LUFS integrated, true peak about -1.5 dBFS)."""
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

# ---------------- foley ----------------
def grains(d, rate, lo, hi, size=1.0):
    """Random clicks (wood fibres giving way) filtered through a band: the texture of every cut."""
    n = int(d * SR); x = np.zeros(n)
    k = rng.random(n) < rate / SR
    x[k] = rng.standard_normal(k.sum()) * size
    return bp(x, lo, hi)

def f_carve(d=0.5, soft=False):
    d = float(np.clip(d, 0.25, 1.6)); t = tt(d)
    e = np.minimum(1, t / 0.04) * np.clip((d - t) / 0.08, 0, 1) * (0.7 + 0.3 * np.sin(np.pi * t / d))
    s = grains(d, 380, 900, 4200, 3.0) + bp(noise(d), 1400, 5200) * 0.35
    s = s * e * (0.6 if soft else 1.0)
    end = np.zeros(len(t)); m = min(len(t), int(0.05 * SR))
    end[-m:] = bp(noise(m / SR), 600, 2400) * np.exp(-np.arange(m) / SR * 60)[::-1][::-1] * 0.8
    return s + end

def f_knife(d=0.6):
    d = float(np.clip(d, 0.25, 1.4)); t = tt(d)
    e = np.minimum(1, t / 0.02) * np.clip((d - t) / 0.06, 0, 1)
    sweep = np.zeros(len(t))
    for lo, hi in ((1500, 3500), (2500, 6000)):
        sweep += bp(noise(d), lo, hi) * 0.25
    return (grains(d, 600, 1200, 5000, 2.2) + sweep) * e

def f_gouge(d=0.8):
    d = float(np.clip(d, 0.4, 1.6)); t = tt(d)
    e = np.minimum(1, t / 0.03) * np.clip((d - t) / 0.1, 0, 1)
    chips = grains(d, 70, 300, 2200, 6.0)
    rasp = bp(noise(d), 350, 1800) * (0.6 + 0.4 * np.sin(2 * np.pi * 11 * t) ** 2) * 0.5
    return np.tanh((chips + rasp) * e * 1.5)

def f_seal():
    t = tt(0.5); f = 95 + 60 * np.exp(-t * 40)
    thud = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 16)
    knock = bp(noise(0.5), 500, 2200) * np.exp(-t * 70)
    return np.tanh((thud + knock * 0.8) * 1.6)

def f_tick():
    t = tt(0.07)
    return bp(noise(0.07), 1800, 7000) * np.exp(-t * 110) + np.sin(2 * np.pi * 2100 * t) * np.exp(-t * 90) * 0.25

def f_impression():
    """The plate meets paper: a wooden thunk, a breath of air, the sheet tightening."""
    t = tt(0.7); f = 72 + 70 * np.exp(-t * 30)
    thunk = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 11)
    body = lp(noise(0.7), 1100) * np.exp(-t * 28) * 0.6
    snap = hp(noise(0.7), 2500) * np.exp(-t * 80) * 0.25
    return np.tanh((thunk + body + snap) * 1.4)

def f_brayer(d=1.0):
    d = float(np.clip(d, 0.4, 1.6)); t = tt(d)
    e = np.sin(np.pi * np.clip(t / d, 0, 1)) ** 0.6
    tack = grains(d, 900, 600, 3500, 1.2)
    roll = lp(noise(d), 220) * 1.2 * (0.8 + 0.2 * np.sin(2 * np.pi * 7 * t))
    return (tack + roll + bp(noise(d), 300, 1400) * 0.2) * e

def f_paper_lay():
    d = 0.4; t = tt(d); e = np.sin(np.pi * t / d) ** 2
    return (lp(noise(d), 1500) * 0.8 + bp(noise(d), 2000, 7000) * 0.15) * e

def f_paper_land():
    t = tt(0.25)
    return lp(noise(0.25), 500) * np.exp(-t * 35) + bp(noise(0.25), 1500, 6000) * np.exp(-t * 25) * 0.3

def f_baren(d=0.65):
    d = float(np.clip(d, 0.3, 1.5)); t = tt(d)
    circles = np.abs(np.sin(2 * np.pi * 3.2 * t)) ** 1.5
    return bp(noise(d), 350, 2600) * circles * env_ar(t, d, 0.05, 0.1) * 0.9

def f_peel(d=0.65):
    d = float(np.clip(d, 0.3, 1.5)); t = tt(d)
    n = int(d * SR); x = np.zeros(n)
    k = rng.random(n) < (300 + 2500 * (t / d) ** 2) / SR
    x[k] = rng.standard_normal(k.sum()) * 2.5
    s = bp(x, 1200, 7500) + bp(noise(d), 800, 3000) * 0.15 * (t / d)
    return s * env_ar(t, d, 0.05, 0.03)

def f_rays(d=1.4):
    d = float(np.clip(d, 0.6, 2.0)); t = tt(d)
    return hp(noise(d), 4500) * np.sin(np.pi * t / d) ** 2 * 0.35

def f_wash(d=3.2):
    d = float(d) + 1.5; t = tt(d)
    flow = bp(noise(d), 250, 1600) * (0.6 + 0.4 * np.sin(2 * np.pi * 0.7 * t) ** 2)
    bub = np.zeros(len(t))
    for k in rng.uniform(0, d - 0.1, int(d * 24)):
        i = int(k * SR); m = min(len(t) - i, int(0.06 * SR)); tk = np.arange(m) / SR
        f0 = rng.uniform(350, 1300)
        bub[i:i + m] += np.sin(2 * np.pi * np.cumsum(f0 * (1 + 3 * tk)) / SR) * np.exp(-tk * 70) * rng.uniform(.2, .6)
    return (flow * 0.7 + bub) * env_ar(t, d, 0.6, 1.5)

# ---------------- score ----------------
BEAT = 60 / 66; BAR = BEAT * 4
# voicings sit low: the section is violas, cellos and basses only
CH = {
    'Dm': [38, 45, 50, 53, 57], 'Bb': [34, 46, 50, 53, 58], 'Gm': [31, 43, 50, 55, 58],
    'A': [33, 45, 49, 52, 57], 'Asus': [33, 45, 50, 52, 57], 'F': [29, 41, 48, 53, 57],
    'C': [36, 43, 48, 52, 55], 'Eb': [27, 39, 46, 51, 55], 'Gm/D': [38, 43, 50, 55, 58],
}
PROG = {
    'grave': ['Dm', 'Bb', 'Gm', 'Asus'],
    'pro':   ['F', 'C', 'Dm', 'Bb'],
    'con':   ['Dm', 'Gm/D', 'Bb', 'A'],
    'dark':  ['Dm', 'Eb', 'Dm', 'A'],
    'open':  ['Bb', 'F', 'Gm', 'Dm'],
}
MOOD = {   # chapter → (progression, layers)
    1:  ('grave', {'str', 'drone', 'metal'}),
    2:  ('grave', {'str', 'pizz'}),
    3:  ('grave', {'str', 'heart', 'pizz'}),
    4:  ('pro',   {'str', 'pizz', 'frame'}),
    5:  ('con',   {'str', 'pizz', 'frame'}),
    6:  ('dark',  {'str', 'drone', 'heart', 'metal'}),
    7:  ('grave', {'str', 'pizz'}),
    8:  ('dark',  {'str', 'clock'}),
    9:  ('grave', {'str', 'heart'}),
    10: ('grave', {'str', 'pizz', 'drone'}),
    11: ('open',  {'str', 'pizz', 'frame'}),
    12: ('grave', {'str', 'metal'}),
    13: ('con',   {'str', 'pizz', 'clock'}),
    14: ('grave', {'str', 'drone'}),
}
evs = sorted(EVJ['ev'], key=lambda e: e['t'])
brayers = [e['t'] for e in evs if e['type'] == 'brayer']
chaps = [(0.0, 1)]
for n in range(2, 15):
    t1 = T(f's{n:02d}_001') + 0.1
    chaps.append((max(b for b in brayers if b <= t1), n))
END_MUSIC = T('s14_017') + 3.0

MUS = np.zeros((N, 2), np.float32)
for k, (c0, ch) in enumerate(chaps):
    c1 = chaps[k + 1][0] if k + 1 < len(chaps) else END_MUSIC
    prog, layers = MOOD[ch]; seq = PROG[prog]
    L = c1 - c0
    buf = np.zeros((int((L + 6) * SR), 2), np.float32)
    nbars = int(np.ceil(L / BAR)) + 1
    for b in range(nbars):
        t0 = b * BAR; name = seq[(b // 2) % len(seq)]; chord = CH[name]
        if b % 2 == 0 and 'str' in layers:
            add(buf, strings(chord[1:], BAR * 2 + 1.4), t0, 0.20, -0.25)
            add(buf, strings(chord[:2], BAR * 2 + 1.4, 700), t0, 0.16, 0.3)
        if 'pizz' in layers:
            for bt, ci in ((0, 0), (2, 1), (3.5, 0)):
                if b % 4 == 3 and bt == 3.5: continue
                add(buf, cb_pizz(chord[ci] + (12 if ci else 0), 1.1), t0 + bt * BEAT, 0.16, 0.15)
        if 'heart' in layers:
            add(buf, frame_drum(), t0, 0.22, 0); add(buf, frame_drum(0.7), t0 + BEAT * 0.42, 0.18, 0)
        if 'frame' in layers and b % 2 == 1:
            add(buf, frame_drum(), t0, 0.18, -0.1); add(buf, frame_drum(0.6), t0 + 2.5 * BEAT, 0.12, 0.1)
        if 'clock' in layers:
            for e in range(4): add(buf, woodblock(e % 2 == 0), t0 + e * BEAT, 0.07, -0.35 if e % 2 else 0.35)
        if 'metal' in layers and b % 4 == 0:
            add(buf, metal(chord[-1] + 12, 4.0), t0 + BEAT * 1.5, 0.05, 0.3)
    if 'drone' in layers:
        add(buf, drone(26, L + 3), 0, 0.10, 0)
    ti = np.arange(len(buf)) / SR
    env = np.clip(ti / 1.6, 0, 1) * np.clip((L + 1.6 - ti) / 1.6, 0, 1)
    buf *= env[:, None].astype(np.float32)
    seg = int((L + 1.6) * SR)
    add(MUS, buf[:seg, 0], c0, 1.0, -1.0); add(MUS, buf[:seg, 1], c0, 1.0, 1.0)

# accents (percussion that marks the oxblood moments)
ACC = np.zeros((N, 2), np.float32)
t_title = max(b for b in brayers if b <= T('s02_001'))
add(ACC, timpani(38, 4.5, roll=2.6), t_title + 2.8 - 2.6, 0.32, 0)          # the film title lands with the peel
add(ACC, tamtam(10.0), T('s05_049'), 0.42, 0)                                # 오판 — the only tam-tam
add(ACC, timpani(38, 4.0), T('s06_007'), 0.38, 0)                            # 4.1%
add(ACC, metal(86, 3.5), T('s06_009') + 0.4, 0.09, 0.2)                      # the one in twenty-four turns red
add(ACC, timpani(33, 4.0), T('s11_059'), 0.32, 0)                            # 집행은 되돌릴 수 없습니다
add(ACC, metal(74, 5.0), T('s14_016') + 1.2, 0.10, 0)                        # 그 대가는 누가
last = [e['t'] for e in evs if e['type'] == 'last'][0]
add(ACC, timpani(26, 7.0), last, 0.40, 0)                                    # the last line left on the block
add(ACC, strings([26, 38], 9.0, 500), last - 0.2, 0.22, 0)

# automation: silences
auto = np.ones(N, np.float32)
def dip(a, b, g, ramp=0.25):
    i0, i1 = max(0, int((a - ramp) * SR)), min(N, int((b + ramp) * SR) + 1)
    ti = np.arange(i0, i1) / SR
    m = np.clip(np.minimum((ti - (a - ramp)) / ramp, ((b + ramp) - ti) / ramp), 0, 1)
    auto[i0:i1] = np.minimum(auto[i0:i1], 1 - (1 - g) * m)
dip(TE('s05_048') + 0.1, T('s05_049') + 4.0, 0.0, 0.6)       # before 오판: nothing but the knife
dip(T('s06_007') - 0.6, T('s06_007') + 0.4, 0.2, 0.3)        # a breath before 4.1%
dip(T('s11_059') - 0.5, T('s11_059') + 0.6, 0.25, 0.3)
dip(T('s14_013') - 0.5, T('s14_016') + 5.0, 0.5, 1.0)        # the final question thins out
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
# a little warmth: low-mid lift so the voice sits inside the room, not on top of it
v = v + 0.12 * bp(v, 180, 450)
# ducking: music sits ~8 dB under speech
de = lfilter([1 - np.exp(-1 / (0.35 * SR))], [1, -np.exp(-1 / (0.35 * SR))], (np.abs(v) > 0.02).astype(np.float64))
duck = (1 - 0.6 * np.clip(de * 1.6, 0, 1)).astype(np.float32); del de
MUS *= duck[:, None]

# ---------------- foley from window.EV ----------------
FX = np.zeros((N, 2), np.float32)
lastT = {}
GAIN = {'carve': 0.11, 'knife': 0.09, 'gouge': 0.16, 'seal': 0.30, 'tick': 0.10, 'impression': 0.26,
        'brayer': 0.20, 'paper_lay': 0.14, 'baren': 0.16, 'peel': 0.15, 'paper_land': 0.16, 'rays': 0.05, 'wash': 0.30}
MINGAP = {'carve': 0.18, 'knife': 0.14, 'tick': 0.06}
for e in evs:
    ty, t = e['type'], e['t']
    if ty in lastT and t - lastT[ty] < MINGAP.get(ty, 0.12): continue
    lastT[ty] = t
    d = e.get('dur', 0.5)
    snd = {'carve': lambda: f_carve(d, e.get('soft')), 'knife': lambda: f_knife(d), 'gouge': lambda: f_gouge(d),
           'seal': f_seal, 'tick': f_tick, 'impression': f_impression, 'brayer': lambda: f_brayer(d),
           'paper_lay': f_paper_lay, 'paper_land': f_paper_land, 'baren': lambda: f_baren(d),
           'peel': lambda: f_peel(d), 'rays': lambda: f_rays(d), 'wash': lambda: f_wash(d)}.get(ty)
    if snd is None: continue
    g = GAIN[ty]
    if ty in ('carve', 'knife') and t > TE('s05_048') and t < T('s05_049') + 1.0: g *= 2.2   # 오판 is carved in silence
    add(FX, snd(), t, g, float(np.clip((rng.random() - 0.5) * 0.6, -0.4, 0.4)))
# the print shop: a low room, a clock somewhere far off
room = lp(rng.standard_normal(N), 380) * 0.005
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
