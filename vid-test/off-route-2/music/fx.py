"""Every action has a sound: FX[type](event) → (signal, gain, pan). Two materials only, as in the picture: plastic bricks and printed paper; the navigator adds its chime.
Synthesised here, plus a few CC0 percussion samples (VSCO 2 CE, VCSL)."""
import os, sys, numpy as np
LIB = os.environ.get('LIB', os.path.expanduser('~/lemo-opuscar')); sys.path.insert(0, LIB)
from core.audio import sampler as S, sfx as X
from core.audio.sfx import SR, t_, bp, lp, hp, norm, env_exp
R = np.random.default_rng(1950); TAU = 2 * np.pi
nz = lambda d: R.standard_normal(int(round(d * SR)))
def mixs(*a): n = max(len(x) + int(o * SR) for x, o, _ in a); y = np.zeros(n); [y.__setitem__(slice(int(o * SR), int(o * SR) + len(x)), y[int(o * SR):int(o * SR) + len(x)] + x * g) for x, o, g in a]; return y
def fade(x, a=.005, b=.03): x = x.copy(); n = min(len(x), int(a * SR)); x[:n] *= np.linspace(0, 1, n); n = min(len(x), int(b * SR)); x[-n:] *= np.linspace(1, 0, n); return x
def sweep(f0, f1, d, tau=None): u = np.linspace(0, 1, int(round(d * SR))); y = np.sin(TAU * np.cumsum(f0 * (f1 / f0) ** u) / SR); return y * (np.exp(-u * d / tau) if tau else np.minimum(1, np.minimum(u * 40, (1 - u) * 14)))
def movbp(x, f0, f1, q=.35, mid=None):          # swept band-pass (state-variable)
    n = len(x); y = np.zeros(n); lo = bd = 0.0; u = np.linspace(0, 1, n); f = f0 * (f1 / f0) ** u if mid is None else np.where(u < .5, f0 * (mid / f0) ** (u * 2), mid * (f1 / mid) ** (u * 2 - 1)); k = 2 * np.sin(np.pi * np.minimum(f, 7000) / SR)
    for i in range(n): lo += k[i] * bd; h = x[i] - lo - q * bd; bd += k[i] * h; y[i] = bd
    return y
def air(d, a=350, b=2600, mid=None): e = np.sin(np.pi * np.linspace(0, 1, int(round(d * SR)))) ** 2; return norm(movbp(nz(d), a, b, .5, mid) * e)
def thud(f=62, d=.4, h=.5): t = t_(d); return norm(np.sin(TAU * np.cumsum(f * (1 + 1.4 * np.exp(-t * 40))) / SR) * np.exp(-t * 11) + lp(nz(d), 700) * np.exp(-t * 45) * h)
def paper(d=.09, f=1500): return norm(bp(nz(d), f * .5, f * 4) * env_exp(d, d * .22) + X.thump(.35, 110)[:int(d * SR)])
def sheet(d=.26, lo=900, hi=6000): return norm(bp(nz(d), lo, hi) * np.sin(np.pi * np.linspace(0, 1, int(round(d * SR)))) ** 1.5)          # a sheet sliding over paper
def rattle(d, r0, r1, p0=1., p1=1., v0=.5, v1=1., f=X.click):          # a chain of clicks, from r0 to r1 per second: ratchets, wind-up motors, falling bricks
    out = [(np.zeros(int(d * SR) + SR // 10), 0, 1)]; t = 0.
    while t < d - .01: u = t / d; out.append((f(p0 * (p1 / p0) ** u * R.uniform(.95, 1.05)), t, (v0 + (v1 - v0) * u) * R.uniform(.7, 1))); t += 1 / (r0 * (r1 / r0) ** u)
    return norm(mixs(*out))
def motor(d, r0=60, r1=60, load=.5):            # the pull-back motor of a toy car: a hum of tiny gear teeth
    u = np.linspace(0, 1, int(round(d * SR))); r = r0 * (r1 / r0) ** u; p = np.cumsum(r) / SR; tooth = np.exp(-(p % 1) * 7); y = bp(tooth - tooth.mean(), 260, 3400) + .5 * bp(nz(d) * tooth, 1500, 6000) + load * .5 * lp(np.sign(np.sin(TAU * p / 4)), 420); return fade(norm(y), .03, .08)
def scatter(d, n, f0=.8, f1=1.5, decay=1.6): return norm(mixs((np.zeros(int(d * SR) + SR // 5), 0, 1), *[(X.clack(R.uniform(f0, f1)), d * q ** decay, R.uniform(.25, 1) * (1 - .6 * q)) for q in np.linspace(0, 1, n)]))          # bricks going everywhere
def squeal(d): t = t_(d + .1); u = np.minimum(1, t / d); f = 1450 - 420 * u ** 1.6 + 50 * np.sin(TAU * 31 * t); a = np.sin(TAU * np.cumsum(f) / SR) + .6 * np.sin(TAU * np.cumsum(f * 1.34) / SR); return fade(norm(np.tanh(a * (1 + 4 * lp(nz(d + .1), 180))) + bp(nz(d + .1), 1000, 4500) * .8) * np.minimum(1, t / .02), .004, .05)          # rubber tyres on plastic
def chime(*notes, gap=.4167, tau=.5, d=1.7): return norm(mixs(*[((np.sin(TAU * f * t_(d)) + .32 * np.sin(TAU * f * 2 * t_(d)) * np.exp(-t_(d) / .16) + .14 * np.sin(TAU * f * 3 * t_(d)) * np.exp(-t_(d) / .07)) * np.exp(-t_(d) / tau) * np.minimum(1, t_(d) / .003), i * gap, 1) for i, f in enumerate(notes)]))
C6, E6, G6, C7 = 1046.5, 1318.5, 1568., 2093.
H = lambda i, v=None, vel=.8, dur=None: S.hit(i, v, vel, dur)
I = lambda e: int(e.get('i', 0)); LEN = lambda e, d: max(.12, float(e.get('len', d))); G = lambda e: float(e.get('g', 1)); side = lambda e, k=.16: ((I(e) * 5) % 7 - 3) * k
SCALE = [1., 1.12, 1.26, 1.5, 1.68, 2., 2.24, 2.52, 3.]
FX = {
 # the navigator
 'dingdong': lambda e: (chime(E6, C6), .34, 0), 'offroute': lambda e: (chime(E6, C6, gap=.1667, tau=.3, d=1.), .36, 0), 'ok': lambda e: (chime(C6, E6 if I(e) == 0 else G6, gap=.125, tau=.4, d=1.2), .28, .3), 'no': lambda e: (norm(lp(np.concatenate([np.sign(np.sin(TAU * f * t_(q))) * np.linspace(1, .7, int(round(q * SR))) for f, q in ((196, .14), (0, .05), (147, .34))]), 1900)), .24, .3),
 'alarm': lambda e: (mixs(*[(fade(np.sin(TAU * f * t_(.11)), .004, .03), i * 5 / 24 + o, .8) for i in range(max(1, int(LEN(e, 2) / (5 / 24)))) if i % 4 < 3 for f, o in ((1318.5, 0),)]), .085, .35), 'scan': lambda e: (fade(mixs((np.sin(TAU * 420 * t_(LEN(e, 1))) * (.55 + .45 * np.sin(TAU * 12 * t_(LEN(e, 1)))) * .5, 0, 1), (rattle(LEN(e, 1), 14, 30, 1.2, 1.5, .4, .8), 0, .7)), .1, .1), .12, 0),
 # plastic: single bricks
 'click': lambda e: (X.click(SCALE[I(e) % 9] * .8), .3, side(e)), 'tick': lambda e: (norm(X.click(1.5) + np.pad(X.step(.4), (0, max(0, len(X.click(1.)) - len(X.step(1.)))))[:len(X.click(1.))]), .17, -.3), 'stud': lambda e: (mixs(*[(X.click(1.7), q, v) for q, v in ((0, 1), (.19, .7), (.31, .5), (.385, .35), (.43, .22), (.46, .12))]), .3, .35),
 'brick': lambda e: (norm(mixs((thud((92, 82, 74, 64)[I(e) % 4], .3, .4), 0, .9), (X.clack(1.0 - .07 * (I(e) % 4)), 0, .9), (X.click(.8), .03, .5))), .52, side(e, .08)), 'thud': lambda e: (norm(mixs((thud((66, 80, 52, 58)[I(e) % 4], (.4, .3, .6, .5)[I(e) % 4]), 0, 1), (X.clack(.8), 0, (.5, .5, .7, .2)[I(e) % 4]))), (.5, .42, .74, .4)[I(e) % 4], 0),
 'snapin': lambda e: (norm(mixs((X.click(.75), 0, 1), (X.click(1.05), .022, .9), (thud(96, .25, .3), .01, .9), (X.clack(1.2), .03, .4))), .6, 0), 'pop': lambda e: (norm(mixs((sweep(330, 1080, .1, .04), 0, 1), (X.click(1.2), 0, .6))), .36, side(e)), 'uproot': lambda e: (norm(mixs((sweep(210, 1250, .14, .055), 0, 1), (X.click(1.2), 0, .8), (X.clack(.9), .03, .6), (scatter(.5, 9, 1.1, 1.8), .1, .35))), .66, 0),
 'hop': lambda e: (norm(mixs((sweep(290, 1150, .3, .3), 0, .8), (X.clack(.8), 0, .5))), .34, -.1), 'snap': lambda e: (norm(mixs((X.click(.9), 0, 1), (air(.18, 1200, 5000), 0, .35))), .3, 0), 'grab': lambda e: (norm(mixs((X.clack(.7), 0, 1), (X.click(.8), .02, .8), (thud(80, .2, .3), 0, .6))), .56, 0), 'creak': lambda e: (X.creak(), .3, 0), 'strike': lambda e: (norm(mixs((thud(110, .2, .4), 0, 1), (X.clack(.75), 0, .8))), .44, 0),
 'stomp': lambda e: (norm(mixs((thud(96 + 7 * (I(e) % 3), .16, .4), 0, 1), (X.click(.6), 0, .5), (X.creak(), .02, .25))), .3, .15), 'press': lambda e: (norm(mixs((X.clack(1.3 - .1 * I(e)), 0, 1), (thud(130 - 10 * I(e), .12, .3), 0, .8))), .38, 0), 'count': lambda e: (norm(mixs((thud(58 + 7 * I(e), .4), 0, 1), (X.clack(.8 + .1 * I(e)), 0, .7), (X.click(.7 + .15 * I(e)), .02, .5))), .62, 0),
 # plastic: many bricks
 'crash': lambda e: (norm(mixs((X.crash(), 0, 1), (scatter(.9, 26), .03, .8), (thud(56, .45), 0, .9))), .74, 0), 'rain': lambda e: (rattle(LEN(e, 1.4), 26, 9, .8, 1.3, 1, .3, X.clack), .34, 0), 'burst': lambda e: (norm(mixs((sweep(300, 1100, .1, .04), 0, .8), (scatter(.6, 15, 1.1, 2.), .02, .6), (chime(C6, E6, G6, gap=.0833, tau=.25, d=.8), .02, .5))), .42, 0), 'turnall': lambda e: (norm(mixs(*[(X.click(R.uniform(.7, 1.3)), R.uniform(0, .07), R.uniform(.4, 1)) for _ in range(14)], (sheet(.2, 600, 3500), 0, .4))), .42, 0),
 'climb': lambda e: (rattle(LEN(e, 1.3), 16, 34, .7, 1.7, .5, 1), .26, .1), 'studs': lambda e: (rattle(LEN(e, .9), 30, 90, 1., 2., .25, 1), .32, 0), 'doors': lambda e: (norm(mixs((X.clack(.7), 0, 1), (X.creak(), .02, .5), (X.clack(.8), .1, .8))), .42, 0), 'coins': lambda e: (norm(mixs(*[(norm(sum(a * np.sin(TAU * f * k * t_(.3)) * np.exp(-t_(.3) / u) for k, a, u in ((1, 1, .07), (1.51, .6, .05), (2.38, .5, .04)))), q, v) for q, v, f in zip(np.cumsum(np.linspace(.03, .16, 12)), np.linspace(1, .3, 12), R.uniform(2300, 3300, 12))], (motor(max(.4, LEN(e, 1.3) - .2), 40, 18, 0), 0, .35))), .24, .3),
 'roll': lambda e: (norm(motor(LEN(e, .9), 20, 34, .9) * np.linspace(.4, 1, int(round(LEN(e, .9) * SR)))), .2, -.3), 'bigroll': lambda e: (norm(mixs((norm(motor(LEN(e, .9), 24, 44, 1.) * np.linspace(.15, 1, int(round(LEN(e, .9) * SR))) ** 1.6), 0, 1), (norm(lp(nz(LEN(e, .9)), 260)) * np.linspace(.05, 1, int(round(LEN(e, .9) * SR))) ** 2, 0, .8))), .38, 0),
 'pull': lambda e: (norm(mixs((X.creak(), 0, .7), (sheet(.42, 500, 3000), .02, .8), (X.creak(), .2, .6), (sweep(260, 760, .1, .05), .42, 1))), .44, .1), 'turn': lambda e: (norm(mixs((rattle(.52, 40, 16, .9, .7, .8, .5), 0, .8), (air(.55, 300, 1600), 0, .6), (X.clack(.7), .53, 1))), .36, 0), 'servo': lambda e: (norm(mixs((motor(LEN(e, .5), 90, 50, .4), 0, .5), (air(LEN(e, .5), 200, 1100), 0, .8))), .24, 0),
 # vehicles: toy cars with a pull-back motor
 'skid': lambda e: (norm(mixs((squeal(.2), 0, .5), (motor(.34, 90, 26, .4), 0, .8), (X.clack(.9), .33, .5))), .24, 0), 'zoom': lambda e: (norm(mixs((motor(.6, 50, 230, .5) * np.linspace(1, .1, int(round(.6 * SR))), 0, .9), (air(.6, 500, 2600, 3400), 0, .7))), .34, .2), 'rev': lambda e: (motor(max(.3, LEN(e, 1)), 34, 120, 1.) * np.linspace(.5, 1, int(round(max(.3, LEN(e, 1)) * SR))), .24, 0), 'race': lambda e: (motor(max(.3, LEN(e, 1)), 88, 150, .8), .17, 0),
 'carin': lambda e: (norm(mixs((motor(.55, 150, 44, .5), 0, .8), (X.clack(.8), .52, .7))), .28, -.2), 'brakes': lambda e: (norm(mixs((squeal(.42), 0, .8), (rattle(.4, 60, 14, 1., .7, 1, .5, X.clack), 0, .6), (thud(56, .45), .4, 1))), .56, 0), 'backing': lambda e: (norm(mixs((motor(max(.2, LEN(e, .5)), 120, 30, .5), 0, .7), (squeal(max(.12, LEN(e, .5) - .2)), .12, .35))), .24, -.2),
 # paper, print and air
 'whoosh': lambda e: (air(max(.24, LEN(e, .5)), 300, 700, 2600), .3, 0), 'flip': lambda e: (norm(mixs((paper(.07, 1900 + 180 * (I(e) % 5)), 0, 1), (X.click(1.1 + .08 * (I(e) % 5)), .015, .5))), .3, side(e)), 'paper': lambda e: (norm(mixs((sheet(.3), 0, 1), (paper(.08, 1300), .28, .6))), .32, .2), 'stamp': lambda e: (norm(mixs((thud(72, .3, .8), 0, 1), (paper(.08, 1100), 0, .9), (X.clack(.7), .01, .4))), .56, 0),
 'money': lambda e: (norm(mixs(*[(paper(.06, R.uniform(1500, 3200)), q, R.uniform(.3, 1)) for q in np.sort(R.uniform(0, LEN(e, 2) - .1, int(LEN(e, 2) * 13)))])), .2, 0), 'shutter': lambda e: (norm(mixs((X.click(.55), 0, 1), (X.clack(1.3), .012, .8), (X.click(.7), .085, .8), (sweep(2400, 5200, .5, .2) * .12, .02, 1), (thud(90, .15, .3), 0, .5))), .62, 0),
 'wind': lambda e: ((lambda d: fade(norm(movbp(nz(d), 260, 420, .3, 900) * (1 + .5 * np.sin(TAU * 1.1 * t_(d)))), .3, .4))(max(.8, LEN(e, 2))), .2, 0), 'boil': lambda e: ((lambda d: fade(norm(mixs((np.zeros(int(d * SR)), 0, 1), *[(sweep(f, f * R.uniform(1.4, 2.2), .07, .025), q, R.uniform(.3, 1)) for q, f in zip(np.sort(R.uniform(0, d - .08, int(d * 22)) ** 1.), R.uniform(260, 800, int(d * 22)))], (hp(nz(d), 3000) * np.linspace(.02, .22, int(round(d * SR))), 0, 1))), .05, .06))(max(.4, LEN(e, 1))), .24, .1),
 'rewind': lambda e: ((lambda d: fade(norm(mixs((motor(d, 90, 260, .3), 0, .5), (air(d, 900, 1500, 4200), 0, .5), (rattle(d, 24, 46, 1.4, 1.9, .6, 1), 0, .6))), .02, .06))(max(.6, LEN(e, 2.5))), .22, 0), 'screenoff': lambda e: (norm(mixs((X.click(.8), 0, 1), (sweep(1300, 420, .16, .07), .02, .6))), .28, 0),
}
if __name__ == '__main__':
    import time; out = {}
    for k, f in FX.items(): t0 = time.time(); y, g, p = f({'len': 1.2, 'i': 2}); assert np.isfinite(y).all() and len(y) and np.abs(y).max() > 0, k; out[k] = (round(len(y) / SR, 2), round(time.time() - t0, 2))
    print(len(out), 'effects ok; slow:', [k for k, v in out.items() if v[1] > .5])
