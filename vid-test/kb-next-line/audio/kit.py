"""The sound workshop: one clock, a few busses, rooms, and the instruments no sample library has (a silk-string zither, an FM piano, a chip, a lamp's hum).
Everything returns mono float32 @ 48 kHz unless it says stereo. Nothing here is random without a seed."""
import os, sys, json
import numpy as np
from scipy.signal import butter, sosfilt, sosfiltfilt, fftconvolve, lfilter
from scipy.ndimage import maximum_filter1d, uniform_filter1d

HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
LIB = os.environ.get('LIB', '')
if not os.path.isfile(os.path.join(LIB, 'core/audio/sampler.py')): sys.exit('set LIB to the library folder')
sys.path.insert(0, LIB)
from core.audio import sampler as S, pluck as P          # noqa: E402
SR = 48000
TL = json.load(open(os.path.join(HERE, 'timeline.json'), encoding='utf-8'))
EV = json.load(open(os.path.join(HERE, 'events.json'), encoding='utf-8'))['ev']
K, SEC, DUR = TL['K'], TL['SEC'], TL['DUR']
N = int(round(DUR * SR))
BUILD = os.path.join(HERE, 'build', 'stems'); os.makedirs(BUILD, exist_ok=True)


def at(sec, beat=0.0): return SEC[sec]['t0'] + beat * SEC[sec]['spb']


def rng(*k):
    """A generator seeded by a name, the same in every run (Python's own hash() is not)"""
    h = 2166136261
    for c in '|'.join(map(str, k)).encode(): h = (h ^ c) * 16777619 & 0xffffffff
    return np.random.default_rng(h)


# —— small tools ——
def t_(d): return np.arange(int(round(d * SR))) / SR
def db(x): return 10 ** (x / 20)
def sos(kind, f, o=2): return butter(o, f, kind, fs=SR, output='sos')
def lp(x, f, o=2): return sosfilt(sos('low', min(f, SR * .49), o), x, axis=0)
def hp(x, f, o=2): return sosfilt(sos('high', f, o), x, axis=0)
def bp(x, a, b, o=2): return sosfilt(sos('band', [a, min(b, SR * .49)], o), x, axis=0)
def norm(x, p=1.0): m = np.abs(x).max(); return x * (p / m) if m > 0 else x
def fade(x, a=.004, b=.02):
    x = np.array(x, dtype=np.float64); n = len(x); i, j = min(n, int(a * SR)), min(n, int(b * SR))
    sh = (slice(None),) + (None,) * (x.ndim - 1)
    if i: x[:i] *= np.sin(np.linspace(0, np.pi / 2, i))[sh] ** 2
    if j: x[n - j:] *= np.cos(np.linspace(0, np.pi / 2, j))[sh] ** 2
    return x


def shelf(x, f, g, high=True, q=.707):   # RBJ shelf, g in dB
    A = 10 ** (g / 40); w = 2 * np.pi * f / SR; c, s = np.cos(w), np.sin(w); al = s / (2 * q); r = 2 * np.sqrt(A) * al; k = 1 if high else -1
    b = [A * ((A + 1) + k * (A - 1) * c + r), -2 * k * A * ((A - 1) + k * (A + 1) * c), A * ((A + 1) + k * (A - 1) * c - r)]
    a = [(A + 1) - k * (A - 1) * c + r, 2 * k * ((A - 1) - k * (A + 1) * c), (A + 1) - k * (A - 1) * c - r]
    return lfilter(np.array(b) / a[0], np.array(a) / a[0], x, axis=0)


def peak(x, f, g, q=1.0):   # RBJ bell, g in dB
    A = 10 ** (g / 40); w = 2 * np.pi * f / SR; c, al = np.cos(w), np.sin(w) / (2 * q)
    b, a = [1 + al * A, -2 * c, 1 - al * A], [1 + al / A, -2 * c, 1 - al / A]
    return lfilter(np.array(b) / a[0], np.array(a) / a[0], x, axis=0)


def sweep(x, f, q=1.2, kind='band', block=256):
    """State-variable filter with a cutoff that moves: f = array of Hz, one per sample (or a function of 0..1)"""
    n = len(x)
    if callable(f): f = f(np.linspace(0, 1, n))
    f = np.clip(np.broadcast_to(np.asarray(f, float), (n,)), 20, SR * .24); g = np.tan(np.pi * f / SR)
    return _svf(np.asarray(x, np.float64), g, 1 / q, {'low': 0, 'band': 1, 'high': 2}[kind])


from numba import njit   # noqa: E402  (the music tier brings it)
@njit(cache=True, fastmath=True)
def _svf(x, g, k, m):
    y = np.zeros(len(x)); a = b = 0.0
    for i in range(len(x)):
        gi = g[i]; a1 = 1 / (1 + gi * (gi + k)); v3 = x[i] - b; v1 = a1 * a + gi * a1 * v3; v2 = b + gi * v1; a = 2 * v1 - a; b = 2 * v2 - b
        y[i] = v2 if m == 0 else v1 * k if m == 1 else x[i] - k * v1 - v2
    return y


@njit(cache=True, fastmath=True)
def _comp(x, thr, ratio, a, r):
    g = np.ones(len(x)); e = 0.0
    for i in range(len(x)):
        c = x[i]; e = a * e + (1 - a) * c if c > e else r * e + (1 - r) * c
        if e > thr: g[i] = (e / thr) ** (1 / ratio - 1)
    return g


def comp(x, thr=-18, ratio=3, att=.005, rel=.09, key=None, makeup=0):
    """Feed-forward compressor on the detector's peak-ish envelope; stereo linked"""
    k = x if key is None else key; d = np.abs(k).max(1) if k.ndim == 2 else np.abs(k)
    g = _comp(d.astype(np.float64), db(thr), ratio, np.exp(-1 / (att * SR)), np.exp(-1 / (rel * SR))) * db(makeup)
    return x * (g[:, None] if x.ndim == 2 else g)


def limit(x, ceil=.89, look=.004, rel=.06):
    n = int(look * SR); d = np.abs(x).max(1) if x.ndim == 2 else np.abs(x); m = maximum_filter1d(d, 2 * n + 1); g = np.minimum(1, ceil / np.maximum(m, 1e-9))
    g = uniform_filter1d(_release(g, np.exp(-1 / (rel * SR))), n)
    return x * (g[:, None] if x.ndim == 2 else g)


@njit(cache=True)
def _release(g, a):
    y = np.empty(len(g)); e = 1.0
    for i in range(len(g)):
        e = g[i] if g[i] < e else a * e + (1 - a) * g[i]; y[i] = e
    return y


def stereo(x, pan=0.0, width=0.0, seed=0):
    """Equal-power pan; width > 0 decorrelates a mono source slightly (short all-pass-ish smear), for things that are bigger than a point"""
    x = np.asarray(x, np.float64)
    if x.ndim == 2: L, R = x[:, 0], x[:, 1]
    elif width:
        r = rng('w', seed); h = np.zeros((int(.018 * SR), 2)); h[0] = 1
        for c in range(2):
            for i in r.integers(40, len(h), 14): h[i, c] += r.normal() * .22 * width * np.exp(-i / (.008 * SR))
        L, R = fftconvolve(x, h[:, 0])[:len(x)], fftconvolve(x, h[:, 1])[:len(x)]
    else: L = R = x
    a = (np.clip(pan, -1, 1) + 1) * np.pi / 4; return np.stack([L * np.cos(a) * 1.4142, R * np.sin(a) * 1.4142], 1)


class Bus:
    """The whole film's length in stereo. put(x, t, gain dB, pan); sends collect in named rooms"""
    def __init__(s, tail=0.0): s.b = np.zeros((N + int(tail * SR), 2)); s.used = set()
    def put(s, x, t, g=0.0, pan=0.0, width=0.0):
        y = stereo(x, pan, width, int(t * 1000)) * db(g); i = int(round(t * SR))
        if i < 0: y = y[-i:]; i = 0
        j = min(len(s.b), i + len(y))
        if j > i: s.b[i:j] += y[:j - i]
    def __iadd__(s, o): s.b += o.b if isinstance(o, Bus) else o; return s


def curve(pts, n=None):
    """Automation: [(t, value), …] → one value per sample of the film, straight lines between"""
    n = N if n is None else n; t, v = zip(*pts); return np.interp(np.arange(n) / SR, t, v)


# —— rooms: early reflections from a box, then a diffuse tail whose highs die first ——
_IR = {}
def room_ir(rt=1.6, size=.5, pre=.012, bright=.5, low=1.15, er=.6, seed=1):
    k = (rt, size, pre, bright, low, er, seed)
    if k in _IR: return _IR[k]
    r = rng('ir', *k); n = int((rt * 1.15 + pre) * SR); t = np.arange(n) / SR; out = np.zeros((n, 2))
    bands = [(None, 220, low), (220, 1400, 1.0), (1400, 5200, .55 + .35 * bright), (5200, None, .22 + .38 * bright)]
    for c in range(2):
        for i, (a, b, m) in enumerate(bands):
            w = r.standard_normal(n); w = lp(w, b, 3) if a is None else hp(w, a, 3) if b is None else bp(w, a, b, 2)
            out[:, c] += w / (np.std(w) + 1e-9) * [.9, 1, .8 + .2 * bright, .35 + .45 * bright][i] * np.exp(-6.9 * t / (rt * m))
        g = 1 - np.exp(-t / (.010 + .035 * size)); out[:, c] *= g                                       # the tail builds up, it does not start
    e = np.zeros((n, 2))
    for i in range(26):
        d = .0025 + r.random() ** 1.5 * (.012 + .075 * size); j = int(d * SR); a = np.exp(-d / (.02 + .05 * size)) * (.5 + .5 * r.random()) * (1 if r.random() < .5 else -1); p = r.random(); e[j, 0] += a * np.cos(p * np.pi / 2); e[j, 1] += a * np.sin(p * np.pi / 2)
    e = lp(e, 5000 + 9000 * bright, 1); out = out / np.sqrt((out ** 2).sum(0).mean()) + e / np.sqrt((e ** 2).sum(0).mean() + 1e-12) * er
    out = np.concatenate([np.zeros((int(pre * SR), 2)), out]); out = fade(out / np.sqrt((out ** 2).sum(0).mean()), 0, .05); _IR[k] = out; return out


def wet(x, **kw):
    """The room only, no direct sound"""
    h = room_ir(**kw); x = x if x.ndim == 2 else np.stack([x, x], 1); m = x.mean(1); y = np.zeros_like(x)
    for c in range(2): y[:, c] = fftconvolve(x[:, c] * .7 + m * .3, h[:, c])[:len(x)]
    return y * .32


def verb(x, mix=.2, **kw): x = x if x.ndim == 2 else np.stack([x, x], 1); return x + wet(x, **kw) * mix


# —— oscillators ——
def saw(f, n=None, ph=0.0):
    """Band-limited (polyBLEP) saw; f = Hz or an array"""
    f = np.broadcast_to(np.asarray(f, float), (n,)) if n else np.asarray(f, float); dt = f / SR; p = (np.cumsum(dt) + ph) % 1; y = 2 * p - 1; return y - _blep(p, dt)


def pulse(f, n=None, w=.5, ph=0.0):
    f = np.broadcast_to(np.asarray(f, float), (n,)) if n else np.asarray(f, float); dt = f / SR; p = (np.cumsum(dt) + ph) % 1; y = np.where(p < w, 1.0, -1.0) + _blep(p, dt) - _blep((p - w) % 1, dt); return y - (2 * w - 1)


def _blep(p, dt):
    a = p < dt; b = p > 1 - dt; y = np.zeros_like(p); x = p[a] / dt[a]; y[a] = x + x - x * x - 1; x = (p[b] - 1) / dt[b]; y[b] = x * x + x + x + 1; return y


def adsr(n, a, d, s, r, hold=None):
    """hold = seconds until the key goes up (default: n - r)"""
    t = np.arange(n) / SR; h = n / SR - r if hold is None else hold; e = np.where(t < a, t / max(a, 1e-4), s + (1 - s) * np.exp(-(t - a) / max(d, 1e-4) * 3)); k = np.interp(h, t, e); return np.where(t < h, e, k * np.exp(-(t - h) / max(r, 1e-4) * 4.5)) * np.clip((n - np.arange(n)) / 96, 0, 1)


hz, midi = S.hz, S.midi


# —— instruments of our own ——
_played = []
def own(f):
    """Remember what a home-made instrument was asked to play, so that the score's log is complete"""
    def g(p, d=2.4, *a, **k): _played.append((f.__name__, [midi(q) for q in (p if isinstance(p, (list, tuple)) else [p])], d)); return f(p, d, *a, **k)
    return g


P.PRESETS['gayageum'] = dict(t60=4.4, damp=.27, pos=.15, exc='finger', nap=1, ap=-.04, bright=.85, body=[(118, 5, .9), (236, 5, 1), (430, 5, .75), (790, 4, .5), (1450, 4, .32), (2700, 3, .16)], bmix=.50, noise=.035, slide_noise=.30)   # twelve silk strings over a paulownia box
@own
def gaya(p, d=2.4, vel=.7, nong=.42, bend=None, rate=4.9, onset=.24, snap=.12):
    """Gayageum: the finger plucks, then the left hand works the string (nonghyeon = the slow wide shake). The first moment of the pluck is
    borrowed from a sampled zither (dan tranh), the string that follows is the model, because only the model can be bent."""
    m = midi(p); x = P.pluck('gayageum', m, d, vel, vib=(rate, nong, onset) if nong else None, bend=bend).astype(np.float64); r = rng('gaya', m, d, vel); n = int(.03 * SR)
    x[:n] += snap * vel * bp(r.standard_normal(n), 900, 5200) * np.exp(-np.arange(n) / (.0035 * SR)) * .5 + .10 * vel * np.sin(2 * np.pi * 172 * np.arange(n) / SR) * np.exp(-np.arange(n) / (.008 * SR))
    y = S.note('dan_tranh', m, .5, vel).astype(np.float64); k = min(len(x), len(y)); x[:k] += lp(y[:k], 5200, 1) * np.exp(-np.arange(k) / (.085 * SR)) * .62; return x


@own
def fmep(p, d, vel=.7):
    """An 80s FM electric piano: a body with a slow wobble and a tine that is gone in a moment"""
    f = hz(p); rel = .35; n = int((d + rel) * SR); t = np.arange(n) / SR; k = np.clip(1.6 - (midi(p) - 60) / 48, .5, 2.0); v = vel ** 1.4
    body = np.sin(2 * np.pi * f * t + (1.35 * v + .25) * np.exp(-t * 2.2) * np.sin(2 * np.pi * f * 1.0008 * t)); tine = np.sin(2 * np.pi * f * t * 1.0015 + (2.4 * v + .3) * np.exp(-t * 9) * np.sin(2 * np.pi * f * 14 * t)) * np.exp(-t * 3.5)
    e = np.exp(-t / (1.9 * k)) * np.where(t < d, 1, np.exp(-(t - d) / rel * 5)) * np.clip(t / .002, 0, 1); return (body * .72 + tine * .42) * e * .24 * (.35 + .65 * vel)


@own
def slap(p, d, vel=.8, pop=False):
    """Slapped electric bass: string through the frets, plus the thumb"""
    x = P.pluck('acoustic_guitar', p, d, vel, t60=2.2, damp=.12 if pop else .22, pos=.07 if pop else .11, bright=1.0, bmix=.18, buzz=.45, thr=.25, release=.05).astype(np.float64); n = int(.02 * SR); r = rng('slap', midi(p), d); x[:n] += bp(r.standard_normal(n), 1500, 7000) * np.exp(-np.arange(n) / (.002 * SR)) * .28 * vel
    x = np.tanh(x * 2.4) * .55; return peak(peak(shelf(x, 110, 3.5, False), 750, -4, .9), 2600, 3.5, .8)


@own
def brass80(p, d, vel=.7, voices=3, cut=3200, att=.03):
    """Analogue poly-synth brass: detuned saws, the filter opens with the attack"""
    f = hz(p); n = int((d + .25) * SR); t = np.arange(n) / SR; x = sum(saw(f * 2 ** (c / 1200) * (1 + .0012 * np.sin(2 * np.pi * (4.7 + i * .3) * t + i)), None, i * .37) for i, c in enumerate(np.linspace(-9, 9, voices))) / voices
    e = adsr(n, att, .5, .72, .18, d); return _svf(x, np.tan(np.pi * np.clip(260 + cut * vel * (np.clip(t / (att * 1.6), 0, 1) * (.45 + .55 * np.exp(-t * 3.2))) * np.where(t < d, 1, np.exp(-(t - d) * 14)), 80, 11000) / SR), .75, 0) * e * .22


@own
def pad(ps, d, vel=.6, cut=1500, att=.8, rel=1.4, seed=0, move=.25):
    """Stereo string-machine pad: each note slightly out with itself, left and right on different phases"""
    n = int((d + rel) * SR); t = np.arange(n) / SR; out = np.zeros((n, 2)); r = rng('pad', seed)
    for p in ps:
        for c in range(2):
            for k in (-7, 6): out[:, c] += saw(hz(p) * 2 ** ((k + r.normal() * 1.5) / 1200) * (1 + .0011 * np.sin(2 * np.pi * (.6 + r.random() * .7) * t + r.random() * 6)), None, r.random()) * .5
    e = np.clip(t / att, 0, 1) ** 1.3 * np.where(t < d, 1, np.exp(-(t - d) / rel * 4)); cu = cut * (1 + move * np.sin(2 * np.pi * .11 * t + 1)) * (.55 + .45 * np.clip(t / (att * 1.4), 0, 1))
    for c in range(2): out[:, c] = _svf(out[:, c], np.tan(np.pi * np.clip(cu, 60, 12000) / SR), 1.1, 0)
    return fade(out * e[:, None] / np.sqrt(len(ps)) * .11 * vel / .6, .002, .05)


@own
def glassy(p, d, vel=.6, att=.05):
    """Struck and bowed glass: near-harmonic partials, each beating with its twin"""
    f = hz(p); n = int((d + 1.6) * SR); t = np.arange(n) / SR; r = rng('gl', p, d); x = 0
    for h, a, dec in [(1, 1, 1), (2.01, .20, .8), (2.76, .10, .5), (5.4, .045 * vel, .25)]: x = x + a * (np.sin(2 * np.pi * f * h * t + r.random() * 6) + .5 * np.sin(2 * np.pi * f * h * 1.0016 * t + r.random() * 6)) * np.exp(-t / (2.4 * dec))
    return x * np.clip(t / att, 0, 1) ** 1.5 * np.where(t < d, 1, np.exp(-(t - d) / .7)) * .10 * vel / .6


# —— chip: two pulses, a triangle, noise; 8-bit levels ——
@own
def chip(p, d, vel=.7, w=.25, vib=0, slide=None, dec=0.0):
    n = int(d * SR); t = np.arange(n) / SR; m = midi(p) + (vib * np.sin(2 * np.pi * 6.2 * t) * np.clip((t - .12) * 6, 0, 1) if vib else 0)
    if slide: m = m + np.interp(t, *zip(*slide))
    x = pulse(440 * 2 ** ((np.broadcast_to(m, (n,)) - 69) / 12), None, w); e = np.ceil((np.exp(-t / dec) if dec else np.ones(n)) * vel * 15) / 15 * np.clip((n - np.arange(n)) / 60, 0, 1) * np.clip(np.arange(n) / 24, 0, 1); return x * e * .16


@own
def tri4(p, d, vel=.8, slide=None):
    n = int(d * SR); t = np.arange(n) / SR; m = midi(p) + (np.interp(t, *zip(*slide)) if slide else 0); ph = np.cumsum(np.broadcast_to(440 * 2 ** ((m - 69) / 12), (n,))) / SR % 1; x = np.round((4 * np.abs(ph - .5) - 1) * 7.5) / 7.5; return lp(x, 9000, 1) * np.clip((n - np.arange(n)) / 90, 0, 1) * np.clip(np.arange(n) / 30, 0, 1) * .26 * vel


def nz8(d, vel=.6, rate=11000, dec=.05, short=False, seed=0):
    n = int(d * SR); k = int(n * rate / SR) + 2; r = rng('nz8', seed, short); a = r.choice([-1.0, 1.0], 93 if short else k); s = np.resize(a, k)[(np.arange(n) * rate / SR).astype(int)]; t = np.arange(n) / SR; return s * np.ceil(np.exp(-t / dec) * 15 * vel) / 15 * .15 * np.clip((n - np.arange(n)) / 40, 0, 1)


# —— writing music ——
def speak(x, d, vel, attack=0.0):
    """Sampled players are neither equally loud nor equally prompt: bring each note to the level its velocity asks for, and make it speak on the beat
    (part of a slow bow or breath is skipped, the rest is started early). Returns the note and how many seconds early to start it."""
    k = int(min(len(x) / SR, max(.12, min(d, .5))) * SR); y = hp(x[:k], 110, 1); w = int(.04 * SR); e = np.sqrt(np.convolve(y * y, np.ones(w) / w, 'same')); m = e.max() + 1e-9
    x = x * np.clip((.1 * (vel / .8) ** 1.25 / m) ** .85, .2, 5.0)
    w = int(.010 * SR); e = np.sqrt(np.convolve(y * y, np.ones(w) / w, 'same')); lag = max(0.0, np.argmax(e > e.max() * .4) / SR - .022)
    if attack >= .12: return x, min(.10, lag * .5)
    cut = min(.30, lag * .62); i = int(cut * SR)
    if i: x = x[i:].copy(); j = min(len(x), int(.012 * SR)); x[:j] *= np.linspace(0, 1, j) ** 1.5
    return x, min(.06, lag - cut)


class Score:
    """Notes on named busses. n(bus, inst, t, pitch, dur, vel, pan, g) plays a sampled instrument; x(bus, sound, t, …) anything else.
    Hands are not machines: every note moves a few ms and a few % unless tight=True, always the same way."""
    def __init__(s, *names): s.bus = {k: Bus() for k in names}; s.used = set(); s.i = 0; s.log = []
    def hum(s, t, vel, tight):
        s.i += 1
        if tight: return t, vel
        r = rng('hum', s.i, round(t, 3)); return t + float(np.clip(r.normal(0, .005), -.011, .011)), float(np.clip(vel * (1 + r.normal(0, .045)), .05, 1))
    def n(s, bus, inst, t, p, d, vel=.6, pan=0.0, g=0.0, tight=False, w=0.0, **kw):
        s.used.add(inst); t, vel = s.hum(t, vel, tight); I = S.load(inst)
        if I.kind == 'hit': x = S.hit(I, p, vel, d); s.log.append((t, inst, None, d, vel))
        else:
            x = np.asarray(S.note(I, p, d, vel, **kw), np.float64); s.log.append((t, inst, midi(p), d, vel)); x, lead = speak(x, d, vel, kw.get('attack', 0)); t -= lead
        s.bus[bus].put(x, t, g, pan, w)
    def x(s, bus, snd, t, g=0.0, pan=0.0, w=0.0):
        s.bus[bus].put(snd, t, g, pan, w)
        if _played: name, ps, d = _played[-1]; s.log += [(t, name, p, d, .6) for p in ps]; _played.clear()
    def ch(s, bus, inst, t, ps, d, vel=.6, pan=0.0, g=0.0, roll=0.0, spread=0.0, **kw):
        for i, p in enumerate(ps): s.n(bus, inst, t + i * roll, p, d - i * roll, vel * (1 - .02 * i), pan + spread * (i / max(1, len(ps) - 1) - .5) * 2, g, **kw)


# —— loudness, ITU-R BS.1770 at 48 kHz ——
def kw(x):
    y = lfilter([1.53512485958697, -2.69169618940638, 1.19839281085285], [1, -1.69065929318241, .73248077421585], x, axis=0)
    return lfilter([1., -2., 1.], [1, -1.99004745483398, .99007225036621], y, axis=0)


def loud_blocks(x, win=.4, hop=.1):
    """Momentary loudness (win .4) or short-term (win 3) as [(t centre, LUFS)]"""
    p = np.cumsum(np.concatenate([[0.0], np.square(kw(x)).sum(1)])); w, h = int(win * SR), int(hop * SR); i = np.arange(0, len(x) - w + 1, h); e = (p[i + w] - p[i]) / w; return (i + w / 2) / SR, -.691 + 10 * np.log10(e + 1e-12)


def lufs(x):
    if len(x) < .4 * SR: x = np.pad(x, ((0, int(.4 * SR) - len(x) + 1), (0, 0)))
    _, l = loud_blocks(x); e = 10 ** ((l + .691) / 10); k = l > -70
    if not k.any(): return -99.0
    k &= l > -.691 + 10 * np.log10(e[k].mean()) - 10; return float(-.691 + 10 * np.log10(e[k].mean()))


def rms_db(x): return 20 * np.log10(np.sqrt(np.mean(np.square(x))) + 1e-12)
def write(name, x):
    import soundfile as sf
    sf.write(os.path.join(BUILD, name + '.wav'), np.asarray(x, np.float32), SR, subtype='FLOAT')
def read(name):
    import soundfile as sf
    return sf.read(os.path.join(BUILD, name + '.wav'), dtype='float64', always_2d=True)[0]
