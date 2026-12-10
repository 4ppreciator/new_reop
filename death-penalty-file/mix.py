"""Score, foley and final mix for 《사형 집행 검토 파일》.
usage: python mix.py [--from SEC --to SEC] [--out mix.wav]
Reads timeline.json (voice lines), events.json (window.EV from the page) and cardtimes.json (cards, chapters).
Everything is synthesised here: synth pop-print palette played grave, 84 BPM, D minor.
Writes a mastered float WAV (-14 LUFS integrated, true peak about -1.5 dBFS)."""
import json, sys, subprocess, re, os
import numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt, resample_poly

SR = 48000
args = sys.argv[1:]
def opt(k, d):
    return args[args.index(k) + 1] if k in args else d
T_FROM, T_TO = float(opt('--from', 0)), opt('--to', None)
OUT = opt('--out', 'mix.wav')

TL = json.load(open('timeline.json'))
EVJ = json.load(open('events.json'))
CT = json.load(open('cardtimes.json'))
DUR = TL['dur']
N = int(DUR * SR) + SR
LINE = {l['id']: l for l in TL['lines']}
def T(i, d=0.0): return LINE[i]['t0'] + d
rng = np.random.default_rng(11)

# ---------------- helpers ----------------
def sos(kind, f, o=2): return butter(o, f, kind, fs=SR, output='sos')
def lp(x, f, o=2): return sosfilt(sos('low', f, o), x)
def hp(x, f, o=2): return sosfilt(sos('high', f, o), x)
def bp(x, lo, hi, o=2): return sosfilt(sos('band', [lo, hi], o), x)
def tt(d): return np.arange(int(d * SR)) / SR
def mtof(m): return 440.0 * 2 ** ((m - 69) / 12)

def add(buf, sig, t0, gain=1.0, pan=0.0):
    i = int(round(t0 * SR))
    if i < 0: sig = sig[-i:]; i = 0
    if i >= len(buf): return
    sig = sig[: len(buf) - i] * gain
    l, r = np.cos((pan + 1) * np.pi / 4) * 1.414, np.sin((pan + 1) * np.pi / 4) * 1.414
    buf[i:i + len(sig), 0] += (sig * l).astype(np.float32)
    buf[i:i + len(sig), 1] += (sig * r).astype(np.float32)

# ---------------- instruments ----------------
def pad(ms, dur):
    t = tt(dur); s = np.zeros(len(t))
    for m in ms:
        f = mtof(m)
        for det in (-0.09, 0.11):
            s += 2 / np.pi * np.arcsin(np.sin(2 * np.pi * f * (1 + det / 100) * t + rng.random() * 6))
    s = lp(s / (len(ms) * 2), 1600)
    a = np.minimum(1, t / 0.9); r = np.clip((dur - t) / 1.2, 0, 1)
    return s * a * r

def bass(m, dur):
    t = tt(dur); f = mtof(m); ph = 2 * np.pi * f * t
    s = np.sin(ph) + 0.35 * np.sin(2 * ph) + 0.18 * np.sin(3 * ph)
    e = np.minimum(1, t / 0.006) * np.exp(-t / (dur * 0.9))
    return lp(s, 700) * e

def pluck(m, dur=0.9, bright=1.0):
    t = tt(dur); f = mtof(m)
    s = (np.sin(2 * np.pi * f * t) * np.exp(-t * 5)
         + 0.3 * bright * np.sin(2 * np.pi * f * 3.99 * t) * np.exp(-t * 26)
         + 0.1 * np.sin(2 * np.pi * f * 2 * t) * np.exp(-t * 10))
    return s * np.minimum(1, t / 0.002)

def pizz(m, dur=0.3):
    t = tt(dur); f = mtof(m)
    s = lp(np.sign(np.sin(2 * np.pi * f * t)) * 0.5 + np.sin(2 * np.pi * f * t), 1300)
    return s * np.exp(-t * 14) * np.minimum(1, t / 0.003)

def bell(m, dur=3.0):
    t = tt(dur); f = mtof(m)
    s = (np.sin(2 * np.pi * f * t) * np.exp(-t * 1.6)
         + 0.35 * np.sin(2 * np.pi * f * 2.76 * t) * np.exp(-t * 4)
         + 0.15 * np.sin(2 * np.pi * f * 5.4 * t) * np.exp(-t * 9))
    return s * np.minimum(1, t / 0.001)

def kick(g=1.0):
    t = tt(0.4); f = 46 + 90 * np.exp(-t * 26)
    s = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 8)
    return np.tanh(s * 1.4) * g

def hat():
    t = tt(0.05); return hp(rng.standard_normal(len(t)), 7000) * np.exp(-t * 90) * 0.3

def clock():
    t = tt(0.05)
    return (bp(rng.standard_normal(len(t)), 2500, 6000) * np.exp(-t * 160) + np.sin(2 * np.pi * 1800 * t) * np.exp(-t * 120) * 0.4) * 0.6

def drone(m, dur):
    t = tt(dur); f = mtof(m)
    s = np.sin(2 * np.pi * f * t) + 0.4 * np.sin(2 * np.pi * 2 * f * t + 0.3) + 0.15 * np.sin(2 * np.pi * 3 * f * t)
    lfo = 0.75 + 0.25 * np.sin(2 * np.pi * 0.07 * t)
    a = np.minimum(1, t / 3); r = np.clip((dur - t) / 3, 0, 1)
    return s * lfo * a * r

# ---------------- foley ----------------
def s_stamp(big=False):
    t = tt(1.0); f = 38 + 95 * np.exp(-t * 18)
    boom = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * (3.5 if big else 7))
    click = lp(rng.standard_normal(len(t)), 3200) * np.exp(-t * 55)
    s = np.tanh((boom * 1.4 + click * 0.9) * 1.5)
    if big: s += hp(rng.standard_normal(len(t)), 3500) * np.exp(-t * 3) * 0.3
    return s

def s_paper():
    d = 0.32; t = tt(d); n = rng.standard_normal(len(t))
    e = np.sin(np.pi * np.clip(t / d, 0, 1)) ** 2
    return bp(n, 900, 6000) * e * (0.6 + 0.4 * np.sin(2 * np.pi * 23 * t))

def s_whoosh():
    d = 0.55; t = tt(d); n = rng.standard_normal(len(t))
    e = np.sin(np.pi * t / d) ** 2
    lo = lp(n, 1800) * e
    return lo * 0.9 + hp(n, 3000) * e * 0.15

def s_thud():
    t = tt(0.35); f = 70 + 40 * np.exp(-t * 30)
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 12) + lp(rng.standard_normal(len(t)), 600) * np.exp(-t * 40) * 0.4

def s_pop():
    t = tt(0.1); fr = 700 * (1 + 1.0 * np.exp(-t * 60))
    return np.sin(2 * np.pi * np.cumsum(fr) / SR) * np.exp(-t * 38)

def s_tick():
    t = tt(0.08)
    return bp(rng.standard_normal(len(t)), 1500, 7000) * np.exp(-t * 90) + np.sin(2 * np.pi * 1200 * t) * np.exp(-t * 70) * 0.4

def s_tear():
    d = 0.45; t = tt(d); n = rng.standard_normal(len(t))
    crackle = (rng.random(len(t)) > 0.985) * rng.standard_normal(len(t)) * 3
    return bp(n * 0.5 + crackle, 1200, 7000) * np.exp(-t * 6) * np.minimum(1, t / 0.01)

def s_shutter():
    out = np.zeros(int(0.18 * SR))
    for off in (0, 0.06):
        i = int(off * SR); m = len(out) - i; t = np.arange(m) / SR
        out[i:] += bp(rng.standard_normal(m), 1200, 6000) * np.exp(-t * 110)
    return out

def s_pen():
    d = 0.7; t = tt(d); n = rng.standard_normal(len(t))
    return bp(n, 2000, 6000) * (0.5 + 0.5 * np.sin(2 * np.pi * 9 * t)) ** 2 * np.sin(np.pi * t / d) * 0.5

# ---------------- score ----------------
BEAT = 60 / 84; BAR = BEAT * 4
CH = {
    'Dm': [50, 57, 62, 65], 'Bb': [53, 58, 62, 65], 'Gm': [55, 58, 62, 67], 'A': [52, 57, 61, 64],
    'F': [53, 57, 60, 65], 'C': [52, 55, 60, 64], 'Asus': [52, 57, 62, 64], 'Eb': [55, 58, 63, 67],
}
ROOT = {'Dm': 38, 'Bb': 46, 'Gm': 43, 'A': 45, 'F': 41, 'C': 48, 'Asus': 45, 'Eb': 39}
PROG = {
    'grave': ['Dm', 'Bb', 'Gm', 'Asus'],
    'pro': ['F', 'C', 'Dm', 'Bb'],
    'con': ['Dm', 'F', 'C', 'Gm'],
    'dark': ['Dm', 'Eb', 'Dm', 'A'],
}
# chapter → (progression, layers)
MOOD = {
    1: ('grave', {'pad', 'drone', 'bell'}),
    2: ('grave', {'pad', 'pluck'}),
    3: ('grave', {'pad', 'pulse', 'pluck'}),
    4: ('pro', {'pad', 'pluck', 'kick'}),
    5: ('con', {'pad', 'pizz', 'kick'}),
    6: ('dark', {'pad', 'drone', 'pulse', 'bell'}),
    7: ('grave', {'pad', 'pluck'}),
    8: ('dark', {'pad', 'clock', 'pizz'}),
    9: ('grave', {'pad', 'pulse'}),
    10: ('grave', {'pad', 'pluck', 'drone'}),
    11: ('pro', {'pad', 'pluck', 'kick'}),
    12: ('grave', {'pad', 'bell'}),
    13: ('con', {'pad', 'pluck', 'kick'}),
    14: ('grave', {'pad', 'drone'}),
}
chaps = [(a, ch) for a, b, ch in CT if ch]
chaps.sort()
MUS = np.zeros((N, 2), np.float32)
MOTIF = [(0, 2), (1.5, 1), (2, 3), (3, 1)]   # (beat, chord-tone index) for the pluck figure

for k, (c0, ch) in enumerate(chaps):
    c1 = chaps[k + 1][0] if k + 1 < len(chaps) else DUR
    if ch == 14: c1 = min(c1, T('s14_017') + 2.5)
    prog, layers = MOOD[ch]
    seq = PROG[prog]
    buf = np.zeros((int((c1 - c0 + 4) * SR), 2), np.float32)
    nbars = int(np.ceil((c1 - c0) / BAR)) + 1
    for b in range(nbars):
        t0 = b * BAR
        name = seq[(b // 2) % len(seq)]
        chord = CH[name]; root = ROOT[name]
        if b % 2 == 0 and 'pad' in layers:
            add(buf, pad(chord, BAR * 2 + 1.0), t0, 0.16, 0)
        if 'pulse' in layers:
            for e in range(8):
                if e in (0, 3, 4, 6) or ch in (6,):
                    add(buf, bass(root, BEAT * 0.45), t0 + e * BEAT / 2, 0.20 if e % 4 == 0 else 0.13, 0)
        if 'pluck' in layers and b % 2 == 1:
            for bt, ci in MOTIF:
                add(buf, pluck(chord[ci] + 12, 1.0), t0 + bt * BEAT, 0.075, -0.3 + 0.2 * ci)
        if 'pizz' in layers:
            for bt, ci in ((0, 0), (1, 2), (2, 1), (3, 3)):
                add(buf, pizz(chord[ci] + (0 if bt % 2 else 12), 0.35), t0 + bt * BEAT, 0.07, 0.3 - 0.2 * bt)
        if 'bell' in layers and b % 4 == 0:
            add(buf, bell(chord[-1] + 12, 3.5), t0 + BEAT * 0.5, 0.06, 0.25)
        if 'kick' in layers:
            add(buf, kick(), t0, 0.16, 0); add(buf, kick(), t0 + 2 * BEAT, 0.11, 0)
            for e in range(8): add(buf, hat(), t0 + e * BEAT / 2, 0.05 if e % 2 else 0.03, 0.25)
        if 'clock' in layers:
            for e in range(4): add(buf, clock(), t0 + e * BEAT, 0.1 if e % 2 == 0 else 0.07, -0.2 if e % 2 else 0.2)
    if 'drone' in layers:
        add(buf, drone(38, c1 - c0 + 1.5), 0, 0.09, 0)
    # chapter envelope: 1.0 s in, 1.4 s out (the wipe whoosh covers the seam)
    L = int((c1 - c0 + 1.4) * SR)
    env = np.ones(len(buf), np.float32)
    ti = np.arange(len(buf)) / SR
    env *= np.clip(ti / 1.0, 0, 1)
    env *= np.clip((c1 - c0 + 1.4 - ti) / 1.4, 0, 1)
    buf *= env[:, None]
    add(MUS, buf[:L, 0], c0 - 0.3, 1.0, -1.0); add(MUS, buf[:L, 1], c0 - 0.3, 1.0, 1.0)

# music automation: silences before verdicts
auto = np.ones(N, np.float32)
def dip(a, b, g, ramp=0.25):
    i0, i1 = max(0, int((a - ramp) * SR)), min(N, int((b + ramp) * SR) + 1)
    ti = np.arange(i0, i1) / SR
    m = np.clip(np.minimum((ti - (a - ramp)) / ramp, ((b + ramp) - ti) / ramp), 0, 1)
    auto[i0:i1] = np.minimum(auto[i0:i1], 1 - (1 - g) * m)
dip(T('s05_048', 1.0), T('s05_049') + 2.2, 0.0, 0.5)     # 오판: the stamp lands alone
dip(T('s11_057') - 0.4, T('s11_057') + 1.4, 0.15)        # 불가
dip(T('s14_013') - 0.5, T('s14_016') + 4.0, 0.55, 1.0)   # final question: thin out
evs = sorted(EVJ['ev'], key=lambda e: e['t'])
for e in evs:
    if e['type'] == 'stamp':
        dip(e['t'] - 0.45, e['t'] + 0.15, 0.25 if e.get('big') else 0.6, 0.15)
MUS *= auto[:, None] * 1.2

# ---------------- voice ----------------
VOX = np.zeros((N, 1), np.float32)
for l in TL['lines']:
    x, sr = sf.read(f"voice/{l['id']}.wav", dtype='float32')
    if x.ndim > 1: x = x.mean(1)
    x = resample_poly(x, SR, sr).astype(np.float32)
    x = hp(x, 70).astype(np.float32)
    rms = np.sqrt(np.mean(x[np.abs(x) > 0.01] ** 2) + 1e-9)
    x *= 0.12 / rms                                       # level every line to the same body
    i = int(round(l['t0'] * SR)); VOX[i:i + len(x), 0] += x[: N - i]
v = VOX[:, 0].astype(np.float64)
# gentle compressor (3:1 above -22 dBFS, 5 ms / 120 ms)
lvl = np.abs(v); a_, r_ = np.exp(-1 / (0.005 * SR)), np.exp(-1 / (0.12 * SR))
from scipy.signal import lfilter
envv = lfilter([1 - r_], [1, -r_], lvl)                  # release-smoothed level (attack folded in by peak hold below)
envv = np.maximum(envv, lfilter([1 - a_], [1, -a_], lvl))
thr = 10 ** (-22 / 20)
g = np.where(envv > thr, (thr / np.maximum(envv, 1e-9)) ** (1 - 1 / 3), 1.0)
v = v * g * 1.6
# ducking: music sits ~9 dB under speech
duck_env = lfilter([1 - np.exp(-1 / (0.35 * SR))], [1, -np.exp(-1 / (0.35 * SR))], (np.abs(v) > 0.02).astype(np.float64))
duck = 1 - 0.55 * np.clip(duck_env * 1.6, 0, 1)
MUS *= duck[:, None].astype(np.float32)

# ---------------- foley from window.EV ----------------
FX = np.zeros((N, 2), np.float32)
last = {}
GAIN = {'stamp': 0.42, 'paper': 0.10, 'whoosh': 0.22, 'thud': 0.20, 'pop': 0.07, 'tick': 0.14, 'tear': 0.20, 'shutter': 0.22, 'pen': 0.14}
for e in evs:
    ty, t = e['type'], e['t']
    if ty in last and t - last[ty] < 0.12: continue      # stacked events (one per redaction bar) play once
    last[ty] = t
    gsel = GAIN.get(ty, 0.1)
    if ty == 'stamp': snd = s_stamp(e.get('big', False)); gsel *= 1.5 if e.get('big') else 1.0
    elif ty == 'paper': snd = s_paper()
    elif ty == 'whoosh': snd = s_whoosh()
    elif ty == 'thud': snd = s_thud()
    elif ty == 'pop': snd = s_pop()
    elif ty == 'tick': snd = s_tick()
    elif ty == 'tear': snd = s_tear()
    elif ty == 'shutter': snd = s_shutter()
    elif ty == 'pen': snd = s_pen()
    else: continue
    add(FX, snd, t, gsel, (rng.random() - 0.5) * 0.4)
# room tone so the final silence is a room, not a dropout
room = lp(rng.standard_normal(N), 400) * 0.004
FX[:, 0] += room.astype(np.float32); FX[:, 1] += np.roll(room, 2400).astype(np.float32)

_sp = np.abs(v) > 0.02
_db = lambda x: 20 * np.log10(np.sqrt(np.mean(x ** 2)) + 1e-12)
print(f"voice {_db(v[_sp]):.1f} dB | music under voice {_db(MUS[_sp, 0]):.1f} dB | music in gaps {_db(MUS[~_sp, 0]):.1f} dB | fx {_db(FX[:, 0]):.1f} dB")
MIX = MUS + FX
MIX[:, 0] += v.astype(np.float32); MIX[:, 1] += v.astype(np.float32)
# tail fade with the picture
ti = np.arange(N) / SR
MIX *= np.clip((DUR - 0.2 - ti) / 2.0, 0, 1)[:, None].astype(np.float32)

a, b = int(T_FROM * SR), int(float(T_TO) * SR) if T_TO else int(DUR * SR)
MIX = MIX[a:b]

# ---------------- master: loudness via ffmpeg ebur128, then a true-peak-ish limiter ----------------
def lufs(x):
    sf.write('_meas.wav', x, SR, subtype='FLOAT')
    o = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', '_meas.wav', '-af', 'ebur128=peak=true', '-f', 'null', '-'], capture_output=True, text=True).stderr
    os.remove('_meas.wav')
    I = float(re.findall(r'I:\s+(-?[\d.]+) LUFS', o)[-1]); P = float(re.findall(r'Peak:\s+(-?[\d.inf]+) dBFS', o)[-1])
    return I, P

def limit(x, ceil_db=-1.5, hold=0.02):
    from scipy.ndimage import minimum_filter1d, uniform_filter1d
    c = 10 ** (ceil_db / 20)
    pk = np.empty(len(x))
    step = SR * 30
    for i in range(0, len(x), step):                     # 4x oversampled peaks, in chunks
        seg = x[max(0, i - 64): i + step + 64]
        up = resample_poly(seg, 4, 1, axis=0)
        p = np.abs(up).max(1).reshape(-1, 4).max(1)
        off = i - max(0, i - 64)
        pk[i:i + step] = p[off: off + min(step, len(x) - i)]
    need = np.minimum(1.0, c / np.maximum(pk, 1e-9))
    w = int(hold * SR)
    g = uniform_filter1d(minimum_filter1d(need, 2 * w + 1), w + 1)
    return x * np.minimum(g, need)[:, None]

I0, _ = lufs(MIX)
MIX = MIX * 10 ** ((-14 - I0) / 20)
MIX = limit(MIX.astype(np.float64)).astype(np.float32)
I1, P1 = lufs(MIX)
sf.write(OUT, MIX, SR, subtype='FLOAT')
print(f'{OUT}: {len(MIX) / SR:.1f}s  loudness {I0:.1f} → {I1:.1f} LUFS, true peak {P1:.1f} dBFS')
