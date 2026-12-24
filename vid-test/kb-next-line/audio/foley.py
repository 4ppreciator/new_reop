"""다음 한 줄 · every sound that is not music: the printer pin by pin, what the hands do, the air of each room.
   LIB=<library> <library>/.venv/bin/python audio/foley.py [print|fx|amb …]   → build/stems/{print,fx,amb}.wav
Everything is synthesised here except a few struck woods, skins and metals from the CC0 packs. LV below is the balance: how loud each action is, in dB."""
import sys
from kit import *

# ───────────── materials ─────────────
def modes(fs, ds, amps, d, seed=0, jit=.0):
    """A struck body: every mode a dying sine"""
    t = t_(d); r = rng('md', seed); x = np.zeros(len(t))
    for f, k, a in zip(fs, ds, amps): x += a * np.sin(2 * np.pi * f * (1 + jit * r.normal()) * t + .0) * np.exp(-t / k)
    return x * np.clip(t / .0003, 0, 1)
def nz(seed, d): return rng('nz', seed).standard_normal(int(d * SR))
def burst(seed, d, a, b, dec, o=2): return bp(nz(seed, d), a, b, o) * np.exp(-t_(d) / dec)
def bell(d, p=.5, k=1.6):
    """0 → 1 at the point p of the way → 0"""
    u = np.linspace(0, 1, int(d * SR)); return np.where(u < p, np.sin(np.pi / 2 * np.clip(u / p, 0, 1)), np.cos(np.pi / 2 * np.clip((u - p) / (1 - p), 0, 1))) ** k
def grains(seed, d, rate, a, b, env=None, g=(.0008, .004), tail=.0):
    """Crackle: snow, splinters, paper, coins of light. rate = grains a second"""
    r = rng('gr', seed); n = int((d + tail) * SR); x = np.zeros(n + SR // 10); ts = r.random(max(1, int(rate * d))) * d
    for u in ts:
        am = min(5, r.pareto(2.4) + .25) * (env(u / d) if env else 1); L = max(8, int(r.uniform(*g) * SR)); i = int(u * SR); x[i:i + L] += r.standard_normal(L) * np.exp(-np.arange(L) / (L / 4)) * am
    return bp(x[:n], a, b)
def scrape(seed, d, a, b, rough=.7, rate=90, env=None, move=None, q=.9):
    """Something dragged over something: noise that sticks and slips"""
    r = rng('sc', seed); n = int(d * SR); x = bp(r.standard_normal(n), a, b); m = np.abs(lp(r.standard_normal(n), rate, 1)); m /= np.percentile(m, 96) + 1e-9; x = x * (1 - rough + rough * np.clip(m, 0, 1.4))
    if move is not None: x = sweep(x, np.interp(np.linspace(0, 1, n), np.linspace(0, 1, len(move)), move), q) * 1.6
    return x * (bell(d, .35, .8) if env is None else env)
def whoosh(seed, d, f0, f1, p=.55, q=1.3, k=2.0):
    n = int(d * SR); u = np.linspace(0, 1, n); f = np.where(u < p, f0 + (f1 - f0) * (u / p) ** 1.4, f1 + (f0 - f1) * np.clip((u - p) / (1 - p), 0, 1) ** .8); x = sweep(nz(('wh', seed), d), f, q); return x * bell(d, p, k)
def gliss(f, d, dec=None, w=None):
    """A sine (or a pulse of width w) whose pitch follows the list f"""
    n = int(d * SR); u = np.linspace(0, 1, n); h = np.exp(np.interp(u, np.linspace(0, 1, len(f)), np.log(f))); x = np.sin(2 * np.pi * np.cumsum(h) / SR) if w is None else pulse(h, None, w); return x * (np.exp(-t_(d)[:n] / dec) if dec else 1)
def thud(f=70, d=.5, dec=.12, drop=2.2, click=.25, seed=0): t = t_(d); h = f * (1 + (drop - 1) * np.exp(-t * 45)); return np.sin(2 * np.pi * np.cumsum(h) / SR) * np.exp(-t / dec) + click * burst(('th', seed), d, 500, 3500, .004)
def wood(f=300, d=.4, k=.05, seed=0, bright=1.0): return modes([f, f * 2.32, f * 4.05, f * 6.3, f * 8.9], [k, k * .6, k * .38, k * .22, k * .15], [1, .62, .40 * bright, .24 * bright, .14 * bright], d, seed, .03) + .22 * bright * burst(('wd', seed), d, 1200, 7000, .0025)
def metal(f=2400, d=.9, k=.25, seed=0): return modes([f, f * 1.51, f * 2.24, f * 2.91, f * 3.87, f * 4.6], [k, k * .8, k * .6, k * .5, k * .35, k * .25], [1, .7, .55, .45, .3, .2], d, seed, .02)
def paper(seed, d=.25, dens=900, a=900, b=7500): return .6 * scrape(('pp', seed), d, a, b, .8, 60) + grains(('pq', seed), d, dens, a * 1.2, b, lambda u: np.sin(np.pi * u))
def mix(*parts):
    """(sound, start s, gain) … → one mono sound"""
    n = max(int(t * SR) + len(x) for x, t, g in parts); y = np.zeros(n)
    for x, t, g in parts: i = int(t * SR); y[i:i + len(x)] += np.asarray(x) * g
    return y
def rev(x): return np.asarray(x)[::-1]
def hot(x):
    """How loud a sound is at its loudest 50 ms, K-weighted, dB"""
    x = np.asarray(x, float); x = np.concatenate([x, np.zeros((2400,) + x.shape[1:])]); y = np.square(kw(x)); y = y.sum(1) if y.ndim == 2 else y * 2     # (a mono sound sits in both ears)
    c = np.cumsum(np.concatenate([[0.0], y])); w = 2400; return 10 * np.log10((c[w:] - c[:-w]).max() / w + 1e-12) - .691


# ───────────── the printer ─────────────
def pin(seed, size):
    r = rng('pin', size, seed); v = 1 + .035 * r.normal()
    if size == 'macro':      # the head as large as a house
        d = .30; t = t_(d); n = len(t)
        return (.95 * np.sin(2 * np.pi * np.cumsum(64 * v * (1 + 1.4 * np.exp(-t * 70))) / SR) * np.exp(-t / .060) + modes([212 * v, 388 * v, 715, 1240 * v, 2130, 3350], [.034, .022, .013, .009, .006, .004], [.55, .50, .45, .40, .34, .22], d)
                + .55 * bp(r.standard_normal(n), 1100, 7000) * np.exp(-t / .0030) + .10 * bp(r.standard_normal(n), 500, 3000) * np.exp(-t / .030))
    d = .040; t = t_(d); n = len(t); k = {'close': 1.0, 'small': 1.25}[size]
    return (.80 * bp(r.standard_normal(n), 1700 * k, 9500) * np.exp(-t / .00045) + modes([2350 * k * v, 3620 * k * v, 5150 * k], [.0021, .0014, .0009], [.42, .30, .18], d) + modes([300 * v, 655 * v, 1180 * v], [.0065, .0045, .0030], [.44, .32, .26], d) * (1 if size == 'close' else .55) + .22 * bp(r.standard_normal(n), 900, 4200) * np.exp(-t / .0045))


KIND = {'macro': ('macro', -8.0), 'close': ('close', -15.0), 'title': ('close', -13.0), 'page': ('close', -14.0), 'cell': ('small', -25.0), 'strip': ('small', -33.0), 'fine': ('small', -27.0)}
def printer():
    bank = {s: [pin(i, s) for i in range(24)] for s in ('macro', 'close', 'small')}; out = np.zeros((N + 3 * SR, 2))
    for k, (size, lv) in KIND.items():
        jobs = [p for p in TL['prints'] if p['kind'] == k]; T0 = min(p['s'][0][0] for p in jobs); T1 = max(p['s'][-1][0] for p in jobs); o = int(T0 * SR); x = np.zeros((int((T1 - T0 + 1.6) * SR), 2)); spans = []
        for p in jobs:
            s = p['s']; t0, t1 = s[0][0], s[-1][0]; big = max(a[1] for a in s); r = rng('pr', p['id']); last = -9
            for t, n in s:
                y = bank[size][r.integers(24)]; u = (t - t0) / max(t1 - t0, .01); pan = {'macro': 0, 'strip': -.25 + .5 * u, 'cell': .25, 'title': -.6 + 1.2 * u, 'close': -.4 + .8 * u, 'page': -.6 + 1.2 * u, 'fine': -.2 + .4 * u}[k]
                a = (.30 + .70 * n / big) * (1 + .10 * r.normal()) * (1.25 if size == 'macro' and t - last > .06 else 1) * 1.414; last = t; i = int(t * SR) - o; th = (pan + 1) * np.pi / 4; x[i:i + len(y), 0] += y * (a * np.cos(th)); x[i:i + len(y), 1] += y * (a * np.sin(th))
            i = int(t0 * SR) - o; spans.append((max(0, i - 200), int((t1 + .1) * SR) - o))
            if size != 'macro' and t1 - t0 > .05:                             # the carriage motor sings while the head travels
                d = t1 - t0 + .05; f = np.clip(t1 - t0, .08, 2) ** -.35 * 420; w = bp(gliss([f * .55, f, f * 1.02, f * .98, f * .6], d, w=.5), 300, 3800) * bell(d, .15, .5) * .05; x[i:i + len(w)] += w[:, None]
        x = np.tanh(x * 1.2) / 1.2; m = max(hot(x[a:b]) for a, b in spans); x = x * db(lv - m)
        rt, sz, w = dict(macro=(1.1, .5, .30), close=(.6, .25, .22), title=(.9, .35, .30), page=(.7, .3, .20), cell=(.4, .15, .12), strip=(.3, .12, .08), fine=(.5, .2, .2))[k]; x = x + wet(x, rt=rt, size=sz, pre=.004, bright=.6) * w; j = min(len(x), len(out) - o); out[o:o + j] += x[:j]; print(f'   print {k:6s} {len(jobs):2d} lines  loudest 50 ms {m:6.1f} → {lv:.0f} dB')
    return out[:N]


# ───────────── actions ─────────────
FX, LV, PAN = {}, {}, {}
def fx(name, level, pan=0.0):
    def deco(f): FX[name] = f; LV[name] = level; PAN[name] = pan; return f
    return deco
G = lambda e, k, d=0: e.get(k, d) or d

# S0 · the cover
fx('slam', -4)(lambda e: mix((thud(52, 1.6, .42, 2.6, .0), 0, 1.0), (wood(148, .5, .09, 1), 0, .55), (metal(1180, .5, .05, 2), 0, .22), (burst('slam', .4, 400, 6000, .018), 0, .8), (lp(nz('sl', 1.4), 180, 2) * np.exp(-t_(1.4) / .35), .01, 1.6)))
fx('paperslide', -27, -.2)(lambda e: scrape('ps', e['d'], 1400, 8200, .5, 45, bell(e['d'], .3, 1.0)))
fx('headstop', -21, .3)(lambda e: mix((wood(260, .2, .022, 3), 0, .8), (metal(1900, .15, .014, 4), .002, .3), (wood(340, .15, .016, 5), .052, .4)))
def _carriage(e):
    d = e['d']; n = int(d * SR); u = np.linspace(0, 1, n); v = np.sin(np.pi * np.clip(u * 1.06, 0, 1)) ** .6; f = 190 + 640 * v; w = pulse(f, None, .5) * .30 + saw(f * 2.003, None) * .12; w = bp(w, 260, 4200) * v; roll = scrape(('cr', e['t']), d, 500, 5200, .5, 160, v) * .55; x = (w * .5 + roll) * np.clip((1 - u) * 14, 0, 1); a, b = (.1, .9) if G(e, 'away') else (.8, 0) if G(e, 'in') else (.7, -.6); pan = a + (b - a) * u
    if G(e, 'away'): x = x * (1 - .75 * u)
    if G(e, 'in'): x = x * (.25 + .75 * u)
    y = np.stack([x * np.cos((pan + 1) * np.pi / 4), x * np.sin((pan + 1) * np.pi / 4)], 1) * 1.414; hit = wood(230, .22, .026, 6) + .4 * metal(1500, .22, .02, 7)
    if not G(e, 'away'): y = np.concatenate([y, np.zeros((len(hit), 2))]); y[n - 200:n - 200 + len(hit)] += hit[:, None] * .5
    return y
fx('carriage', -21)(_carriage)
def _ratchet(e): n, d = G(e, 'n', 8), e['d']; return mix(*[(wood(900 + 40 * (i % 3), .05, .006, i) + .5 * metal(2900, .05, .006, i), d * (i / n) ** .92, .6 + .4 * (i % 2)) for i in range(n)], (scrape('rt', d, 900, 5000, .5, 60), 0, .35))
fx('ratchet', -24, .4)(_ratchet)
fx('dive', -17)(lambda e: mix((whoosh('dv', e['d'], 260, 2100, .82, 1.0, 2.2), 0, 1.0), (gliss([150, 120, 78, 46], e['d']) * bell(e['d'], .9, 2.2), 0, .55), (rev(burst('dr', e['d'], 200, 1600, .35)), 0, .35)))
fx('plunge', -10)(lambda e: mix((thud(44, .9, .22, 2.0, 0), 0, 1), (lp(burst('pl', .5, 80, 700, .09), 700), 0, .9), (gliss([520, 170, 90], .18, .05), .005, .2)))
# S1 · the block
def _crack(e): return mix(*[(wood(420 + 170 * i, .25, .020, 10 + i, 1.5) + burst(('ck', i), .25, 900, 8500, .004), t, g) for i, (t, g) in enumerate(((0, 1), (.018, .7), (.047, .85), (.060, .5), (.11, .6), (.19, .25)))], (thud(82, .5, .10, 1.8, 0), 0, .8), (grains('ckg', .5, 160, 900, 7000, lambda u: (1 - u) ** 2), .01, .5))
fx('crack', -11)(_crack)
def _gouge(e):
    d, k, deep = e['d'], e['k'], G(e, 'deep'); lo, hi = (260, 2300) if deep else (620, 4300); body = scrape(('gg', k), d, lo, hi, .92, 210 if not deep else 130, bell(d, .7, .7), [900, 1500, 2300] if not deep else [420, 700, 1100], .7); r = rng('ggr', k)
    rip = grains(('gr', k), d, 260, lo * 1.4, hi * 1.5, lambda u: .3 + u); snap = wood(r.uniform(520, 760) * (.6 if deep else 1), .12, .010, k, 1.4); flick = mix(*[(burst(('fl', k, j), .03, 2200, 9000, .0016), .012 + j * r.uniform(.02, .05), .5 / (j + 1)) for j in range(3)])
    return mix((wood(330 if not deep else 190, .1, .012, k + 30), 0, .5), (body, .004, 1.0), (rip, .004, .7), (snap, d, .8), (flick, d + .01, .8))
fx('gouge', -19)(_gouge)
def _creak(d, f0, f1, res, seed, wob=.12):
    """Stick-slip: a train of little snaps whose rate slides, ringing a wooden body"""
    r = rng('cr', seed); n = int((d + .1) * SR); x = np.zeros(n); t = 0
    while t < d: u = t / d; f = (f0 + (f1 - f0) * u) * (1 + wob * r.normal()); x[int(t * SR)] = (.5 + .5 * r.random()) * np.sin(np.pi * min(1, u * 1.05 + .04)) ** .6; t += 1 / max(8, f)
    y = np.zeros(n)
    for q, (f, a) in enumerate(res): y += a * sweep(x, np.linspace(f * .94, f * 1.10, n), 14)
    return norm(y, .9)
fx('hinge', -15, .1)(lambda e: mix((_creak(e['d'], 26, 74, [(410, 1), (760, .9), (1180, .8), (1930, .55), (2750, .3)], 1), 0, 1), (_creak(.22, 60, 38, [(520, 1), (980, .7)], 2), e['d'] * .72, .35)))
def _door(e): d = 1.3; return mix((thud(58, 1.0, .20, 2.4, .1, 3), 0, 1.0), (wood(118, .6, .11, 40), 0, .8), (wood(174, .5, .07, 41), .045, .55), (whoosh('door', d, 240, 1500, .16, .8, 1.3), .0, .9), (grains('dsn', 1.2, 240, 2400, 9000, lambda u: (1 - u) ** 1.5), .06, .16))
fx('door', -9)(_door)
fx('snowstep', -25)(lambda e: mix((grains(('ss', e['k']), .11, 1500, 380, 3300, lambda u: np.sin(np.pi * u ** .7)), 0, 1), (grains(('st', e['k']), .09, 800, 700, 5200, lambda u: 1 - u), .085, .55), (thud(95, .12, .025, 1.5, 0), .0, .35)))
fx('plate', -13)(lambda e: mix((thud(74, .6, .10, 1.8, .2, 5), 0, 1), (wood(196, .5, .06, 42), 0, .9), (wood(265, .3, .04, 43), .031, .45), (paper('pl', .16), .02, .35)))
def _baren(e): d = e['d']; t = t_(d); return scrape('br', d, 420, 3600, .45, 40, (.35 + .65 * np.abs(np.sin(np.pi * 3.35 * t)) ** 1.2) * np.clip(t / .05, 0, 1) * np.clip((d - t) / .12, 0, 1), [900, 1300, 1000, 1500, 1100, 1700], .5)
fx('baren', -25, -.1)(_baren)
fx('presscreak', -21, .15)(lambda e: _creak(e['d'], 34, 96, [(300, 1), (610, .8), (1040, .5)], 5))
def _press(e): return mix((thud(56, 1.0, .20, 2.0, .1, 6), 0, 1), (wood(132, .5, .09, 44), 0, .7), (paper('pr', .2), 0, .35), (sum(metal(f, 1.6, .5, i) * a for i, (f, a) in enumerate(((3520, .5), (4430, .35), (5274, .3)))), .02, .10), (grains('gold', 1.5, 120, 6000, 15000, lambda u: (1 - u) ** 1.3, (.001, .006)), .05, .30))
fx('press', -11)(_press)
# S2 · wax crayon
def _feed(e): d = e['d']; n = 7; return mix(*[(wood(820, .05, .006, i) + .5 * metal(2700, .05, .007, i), d * i / n, .7) for i in range(n)], (scrape('fd', d, 1200, 7200, .55, 70, bell(d, .5, .7)), 0, .9), (wood(250, .2, .02, 50), d, .8))
fx('feed', -20)(_feed)
fx('scribble', -24)(lambda e: mix((scrape(('sb', e['k']), e['d'], 480, 4600, .75, 120, bell(e['d'], .4, .6), [900 + 160 * (e['k'] % 5), 1500 + 120 * (e['k'] % 3)], .6), 0, 1), (wood(210, .06, .012, e['k']), 0, .22)))
def _cointoss(e): d = e['d']; t = t_(d); s = 24 + 6 * e['k']; x = (np.sin(2 * np.pi * 4100 * t) + .7 * np.sin(2 * np.pi * 6230 * t)) * (.5 + .5 * np.sin(2 * np.pi * s * t)) ** 2; return mix((x * bell(d, .4, .8), 0, .35), (whoosh(('ct', e['k']), d, 700, 2600, .7, 1.4), 0, .7), (metal(3900, .3, .07, 60), 0, .4))
fx('cointoss', -25, .2)(_cointoss)
def _coin(seed, f=3300, k=.10): r = rng('coin', seed); return metal(f * r.uniform(.94, 1.07), .5, k, seed) + .35 * burst(('cn', seed), .5, 3000, 12000, .002)
def _coinpig(e): k = e['k']; c = [1.0, .78, .60][k]; return mix((_coin(70 + k, 3400), 0, .7), (modes([610 * c, 1240 * c, 1980 * c, 3010 * c], [.09, .06, .04, .03], [1, .7, .5, .3], .5), .006, .9), (_coin(75 + k, 2900, .05), .075, .35), (modes([560 * c, 1130 * c], [.05, .03], [1, .6], .3), .080, .4), (thud(120 * c, .3, .06, 1.6, 0), .0, .5))
fx('coinpig', -14)(_coinpig)
def _inflate(e): k, d = e['k'], e['d']; c = [1.0, .80, .62][k]; t = t_(d); return mix((gliss([230 * c, 330 * c, 520 * c, 640 * c], d, w=.5) * bell(d, .6, .8) * (.6 + .4 * np.sin(2 * np.pi * 31 * t)), 0, .35), (whoosh(('inf', k), d, 300 * c, 1300 * c, .7, 2.2, 1.0), 0, .9), (thud(105 * c, .35, .07, .6, 0), d * .8, .6))
fx('inflate', -20)(_inflate)
fx('patter', -20)(lambda e: mix((thud(180 + 12 * (e['k'] % 2), .12, .022, 1.7, .5, e['k']), 0, 1), (wood(420 + 50 * (e['k'] % 2), .1, .012, e['k']), 0, .4)))
def _stuck(e): t = t_(.9); w = np.sin(2 * np.pi * np.cumsum(92 * (1 + .30 * np.sin(2 * np.pi * 11.5 * t) * np.exp(-t * 5)) * (1 + .8 * np.exp(-t * 40))) / SR) * np.exp(-t / .16); return mix((w, 0, 1), (wood(165, .4, .05, 80), 0, .9), (burst('stk', .2, 300, 2600, .012), 0, .6), (gliss([240, 420, 210, 330, 230], .5, .16), .03, .22), (_coin(81, 3000, .06), .05, .16), (_coin(82, 3300, .05), .13, .10))
fx('stuck', -9)(_stuck)
def _strain(e): d = e['d']; k = e['k']; return mix((_creak(d, 40 + 20 * k, 120 + 50 * k, [(380, 1), (820, .7), (1420, .4)], 9 + k), 0, .9), (gliss([190, 230, 300 + 60 * k, 420 + 120 * k], d, w=.35) * bell(d, .85, 1.2) * (.7 + .3 * np.sin(2 * np.pi * 27 * t_(d))), 0, .16), (scrape(('sn', k), d, 300, 2400, .8, 45, bell(d, .8, 1.0)), 0, .4))
fx('strain', -19)(_strain)
def _pop(e): d = .16; return mix((gliss([260, 900, 1500], .045, .02), 0, 1.0), (gliss([700, 420], .12, .030), .012, .8), (burst('pop', d, 500, 9000, .005), 0, .8), (thud(110, .4, .07, 1.5, 0), .004, .9))
fx('pop', -8)(_pop)
def _spill(e): r = rng('spill'); return mix(*[(_coin(100 + i, r.uniform(2300, 4300), r.uniform(.03, .10)), .02 + .62 * (i / 30) ** 1.25 + r.random() * .03, r.uniform(.25, .9) * (1 - i / 44)) for i in range(30)])
fx('spill', -16, .15)(_spill)
def _flutter(e): d = e['d']; t = t_(d); return scrape('flt', d, 900, 7800, .35, 60, bell(d, .5, .6) * (.15 + .85 * np.abs(np.sin(np.pi * 17 * t * (1 - .25 * t / d))) ** 2.2))
fx('flutter', -20, -.1)(_flutter)
fx('catch', -12)(lambda e: mix((burst('cat', .2, 500, 5200, .010), 0, 1), (burst('ca2', .2, 700, 6500, .008), .014, .8), (thud(140, .25, .04, 1.6, 0), 0, .7), (paper('cat', .16, 700), .02, .5)))
# S3 · cel
fx('glint', -24, .3)(lambda e: mix((modes([2637, 3951, 5274, 7902], [.5, .4, .3, .2], [1, .6, .5, .3], 1.2) * np.clip(t_(1.2) / .02, 0, 1), 0, .6), (gliss([2200, 5200], .12) * bell(.12, .8), -0, .25)))
def _pansweep(x, a, b): u = np.linspace(a, b, len(x)); return np.stack([x * np.cos((u + 1) * np.pi / 4), x * np.sin((u + 1) * np.pi / 4)], 1) * 1.414
fx('sweep', -21)(lambda e: _pansweep(mix((whoosh('swp', e['d'], 320, 1900, .5, .9, 1.4), 0, 1), (grains('swg', e['d'], 90, 1500, 6000, lambda u: np.sin(np.pi * u)), 0, .3)), -.8, .8))
fx('windows', -29)(lambda e: mix((wood(1050, .06, .007, 120 + e['k']), 0, .8), (metal(3100 + 220 * (e['k'] % 4), .25, .03, 3), .001, .28)))
def _train(e):
    d = e['d']; n = int(d * SR); t = t_(d); u = t / d; near = np.exp(-((u - .46) / .24) ** 2); r = lp(nz('trn', d), 230, 2) * 2.4 + bp(nz('tr2', d), 500, 2600) * .30; r = r * (.10 + .90 * near); x = r.copy()
    for i in range(int(d / .25)):                                     # ta-tack, ta-tack: on the eighths of the song
        for off, g in ((0, 1.0), (.085, .75)):
            tt = K['train'] - e['t'] + (i - 2) * .5 + off
            if 0 < tt < d - .4: w = mix((wood(300, .2, .020, i % 5), 0, .7), (metal(1300, .2, .03, i % 3), 0, .30), (thud(88, .25, .04, 1.4, 0), 0, .8)); j = int(tt * SR); x[j:j + len(w)] += w * g * (.12 + near[j]) * .55
    f = 1.02 - .04 * u; idx = np.clip(np.cumsum(f), 0, n - 1); x = np.interp(idx, np.arange(n), x); return _pansweep(x * np.clip(u * 8, 0, 1) * np.clip((1 - u) * 5, 0, 1), .75, -.75)
fx('train', -18)(_train)
fx('envelope', -20, -.1)(lambda e: mix((paper('env', .34, 1100), 0, 1), (burst('ev', .1, 700, 6000, .006), 0, .7), (paper('en2', .18, 700), .30, .5)))
# S4 · blueprint
fx('pen', -29)(lambda e: mix((burst(('pn', e['k']), .04, 1800, 9000, .0018), 0, 1), (scrape(('pe', e['k']), e['d'], 2100, 9500, .35, 55, bell(e['d'], .3, .5)), .004, .55), (burst(('px', e['k']), .03, 1600, 8000, .0014), e['d'], .6)))
fx('room', -14)(lambda e: mix((thud(78 - 6 * e['k'], .5, .085, 1.7, .1, e['k']), 0, 1), (wood(210 - 18 * e['k'], .3, .035, 130 + e['k']), 0, .7), (burst(('rm', e['k']), .2, 1500, 8000, .004), 0, .4), (scrape(('rs', e['k']), .22, 2200, 9000, .4, 60), .02, .25)))
def _roll(e):    # the balance runs out: a counter, quick and then slower and slower
    d = e['d']; ts, t, r = [], 0.0, 46.0
    while t < d - .03: ts.append(t); u = t / d; t += 1 / (46 * (1 - u) ** .75 + 5)
    return mix(*[(wood(1240 - 480 * tt / d, .045, .005, i % 7) + .35 * metal(2600, .045, .005, i % 5), tt, .5 + .5 * tt / d) for i, tt in enumerate(ts)])
fx('roll', -24, .35)(_roll)
def _walls(e): d = e['d']; t = t_(d); return mix((scrape('wl', d, 240, 2600, .5, 38, bell(d, .7, .9), [420, 620, 900, 1500], .7), 0, .9), (gliss([82, 110, 164], d) * bell(d, .75, 1.6), 0, .35), *[(wood(250 + 40 * i, .2, .02, 140 + i), d * (.22 + .26 * i), .5) for i in range(4)])
fx('walls', -20)(_walls)
fx('zero', -17, .2)(lambda e: mix((wood(182, .4, .05, 150, .6), 0, 1), (thud(92, .4, .08, 1.3, 0), 0, .7)))
def _lamp(e): return mix((metal(2300, .08, .008, 160) + wood(700, .08, .008, 161), 0, .8), (metal(2900, .10, .010, 162) + wood(920, .1, .010, 163), .062, 1.0), (modes([120, 240, 360], [.9, .7, .4], [.5, .35, .15], 1.4) * np.clip(t_(1.4) / .05, 0, 1), .07, .10))
fx('lamp', -15, .1)(_lamp)
def _pennote(e): r = rng('pnn'); d = e['d']; n = 13; return mix(*[(scrape(('pnn', i), r.uniform(.035, .07), 1500, 7200, .5, 80), d * i / n + r.random() * .012, r.uniform(.5, 1)) for i in range(n)], *[(wood(520, .03, .004, i), d * i / n, .25) for i in range(0, n, 2)])
fx('pennote', -27, .3)(_pennote)
fx('stamplift', -28, .1)(lambda e: mix((whoosh('slf', e['d'], 300, 1200, .5, 1.1), 0, .8), (scrape('sll', e['d'], 700, 4000, .4, 30), 0, .5)))
fx('stamp', -8)(lambda e: mix((thud(62, .8, .15, 2.0, .2, 8), 0, 1), (wood(138, .6, .08, 170), 0, .9), (wood(205, .3, .05, 171), .004, .5), (paper('stm', .12, 500), .003, .4), (burst('stp', .15, 900, 5200, .006), 0, .5), (scrape('stk', .10, 900, 5000, .5, 70), .22, .16)))
# S5 · wooden shapes
fx('disc', -14, -.2)(lambda e: mix((wood(176, .5, .07, 180), 0, 1), (thud(84, .4, .08, 1.5, 0), 0, .7)))
def _rolldisc(e): d = e['d']; t = t_(d); return mix((lp(scrape('rd', d, 90, 1300, .5, 26, bell(d, .5, .6)), 1300) * (.55 + .45 * np.sin(2 * np.pi * 9 * t)), 0, 1), (_creak(d, 28, 44, [(190, 1), (420, .5)], 17), 0, .4))
fx('rolldisc', -23, .2)(_rolldisc)
fx('lock', -13, .3)(lambda e: mix((wood(248, .4, .045, 185, 1.2), 0, 1), (wood(186, .4, .05, 186), .012, .6), (thud(96, .3, .05, 1.5, 0), 0, .5)))
fx('label', -25)(lambda e: mix(*[(wood(760 + 90 * (i % 3), .06, .008, 190 + i), i * .047, .8 - .06 * i) for i in range(6)]))
fx('windback', -21)(lambda e: mix((_creak(e['d'], 60, 170, [(260, 1), (560, .7), (1010, .5)], 21), 0, .8), (whoosh('wb', e['d'], 300, 900, .7, 1.2), 0, .6)))
fx('rush', -17)(lambda e: whoosh('rsh', e['d'], 260, 2400, .92, .9, 1.6))
fx('clash', -6)(lambda e: mix((thud(50, 1.1, .24, 2.2, 0), 0, 1), (wood(152, .7, .10, 200, 1.2), 0, 1.0), (wood(231, .6, .07, 201, 1.3), .003, .8), (burst('cls', .3, 500, 7500, .010), 0, .8), (grains('clg', .6, 110, 500, 5200, lambda u: (1 - u) ** 2), .02, .5)))
fx('banner', -21)(lambda e: mix((burst('bnr', .2, 300, 3000, .020), 0, .8), (scrape('bn2', .30, 500, 4200, .6, 24, bell(.30, .3, .7)), .0, .8)))
fx('slide', -23, .3)(lambda e: scrape('sld', e['d'], 200, 2600, .6, 60, bell(e['d'], .4, .7), [420, 900, 600], .8))
fx('topple', -14, .5)(lambda e: mix(*[(wood(205 + 25 * i, .4, .05 - .006 * i, 210 + i, 1.1), t, g) for i, (t, g) in enumerate(((0, 1), (.13, .62), (.215, .38), (.27, .22)))], (thud(80, .4, .07, 1.5, 0), 0, .7)))
def _count(e): d = e['d']; n = 18; return mix(*[(wood(1100 + 22 * i, .04, .005, i % 6) + burst(('cnt', i), .04, 1500, 7000, .002) * .5, d * (i / n) ** .9, .5 + .5 * i / n) for i in range(n)], (wood(620, .15, .02, 220), d, 1.0))
fx('count', -22, .2)(_count)
def _coinspin(e): d = e['d']; t = t_(d); u = t / d; ph = 2 * np.pi * np.cumsum(9 + 21 * u ** 1.4) / SR; a = np.abs(np.sin(ph / 2)) ** 3; return ((np.sin(2 * np.pi * 2310 * t) + .7 * np.sin(2 * np.pi * 3490 * t) + .5 * np.sin(2 * np.pi * 5180 * t)) * .4 + bp(nz('csp', d), 1500, 8000) * .35) * a * np.clip(t / .03, 0, 1)
fx('coinspin', -23, .0)(_coinspin)
fx('mosaic', -26)(lambda e: mix(*[(nz8(.06, .8, 1400 * 1.55 ** i, .05, i % 2 == 1, 230 + i), e['d'] * i / 5, .9) for i in range(5)]))
# S6 · pixels
fx('step8', -29, -.1)(lambda e: nz8(.030, .7, 5200 if e['k'] % 2 else 4300, .016, False, e['k']))
fx('coinup', -22)(lambda e: mix((chip(79, .055, .8, .5), 0, 1), (chip(83, .055, .8, .5), .055, 1), (chip(90, .30, .85, .5, dec=.13), .110, 1)))
fx('hop', -24)(lambda e: chip(58 + e['k'] * 2, .15, .8, .5, slide=[(0, 0), (.15, 13)]))
fx('land8', -23)(lambda e: mix((tri4(45, .08, 1, slide=[(0, 0), (.08, -16)]), 0, 1), (nz8(.05, .7, 3600, .022, seed=240 + e['k']), 0, .8)))
fx('jump', -20)(lambda e: chip(53, .40, .85, .25, slide=[(0, 0), (.30, 26), (.40, 29)]))
fx('warp', -19)(lambda e: mix(*[(chip(48 + [0, 7, 12, 19, 24, 31, 36, 43][i], .055, .8, .5 if i % 2 else .125), i * .048, 1) for i in range(8)], (nz8(.42, .6, 9000, .22, seed=250), 0, .5)))
fx('learned', -24)(lambda e: mix(*[(chip(96 + [0, 4, 7, 12][i % 4], .03, .5, .125), i * .06, 1 - i / 14) for i in range(12)]))
fx('blip', -28)(lambda e: chip(84 if e['k'] % 3 else 88, .016, .8, .5))
fx('window8', -23)(lambda e: mix((chip(72, .05, .8, .25), 0, 1), (chip(79, .09, .8, .25, dec=.06), .05, 1)))
fx('tick8', -26)(lambda e: chip(76, .022, .8, .5))
fx('block', -16)(lambda e: mix((tri4(50 - 2 * e['k'], .10, 1, slide=[(0, 0), (.1, -14)]), 0, .8), (nz8(.05, .9, 4200, .02, seed=260 + e['k']), 0, .7), (_brick(e['k'], 1.0 - .05 * e['k']), 0, .25 * e['k'])))
# S7 · bricks, glass, neon, the page
def _brick(seed, c=1.0): return modes([1650 * c, 2720 * c, 4180 * c, 6050 * c], [.012, .009, .006, .004], [.9, .8, .5, .35], .12, seed, .04) + modes([330 * c, 610 * c], [.014, .010], [.8, .5], .12) + .5 * burst(('bk', seed), .12, 2000, 10000, .0014)
fx('brick', -17)(lambda e: mix((_brick(e['row'] * 9 + e['k'], .84 + .075 * e['row']), 0, 1), (_brick(e['row'] * 9 + e['k'] + 50, 1.12), .016, .38)))
fx('roof', -13)(lambda e: mix((_brick(301, .66), 0, 1), (_brick(302, .9), .018, .6), (thud(110, .3, .05, 1.6, 0), 0, .8)))
fx('figure', -17)(lambda e: mix((_brick(303, 1.25), 0, 1), (_brick(304, 1.45), .045, .5)))
def _glass(f, d=1.6, k=.45, seed=0): return modes([f, f * 2.32, f * 4.25, f * 6.63, f * 9.38], [k, k * .6, k * .35, k * .2, k * .12], [1, .55, .32, .18, .10], d, seed, .008)
fx('glassin', -20)(lambda e: mix((whoosh('gli', e['d'], 900, 6500, .85, 1.6, 1.4), 0, .8), (rev(_glass(1760, e['d'], .12, 5)), 0, .3)))
fx('sealdown', -23)(lambda e: whoosh('sdn', e['d'], 1600, 500, .75, 1.4, 1.2))
fx('seal', -11)(lambda e: mix((thud(66, .7, .13, 1.9, .1, 11), 0, 1), (_glass(1318, 1.8, .5, 6), 0, .38), (_glass(1976, 1.6, .4, 7), .004, .24), (burst('sea', .1, 2500, 11000, .003), 0, .4)))
fx('glassring', -25)(lambda e: _glass([2637, 3136, 3951, 4699, 5274][e['k'] % 5], 1.2, .30, 320 + e['k']) * np.clip(t_(1.2) / .004, 0, 1))
fx('seallift', -27)(lambda e: mix((whoosh('slt', e['d'], 700, 4200, .5, 1.3), 0, .8), (_glass(3520, e['d'], .25, 9) * bell(e['d'], .3), 0, .2)))
def _buzz(d, seed=0, dirt=.35): t = t_(d); r = rng('bz', seed); x = sum(np.sin(2 * np.pi * 120 * k * t + k * k) / k ** .8 for k in (1, 2, 3, 4, 5, 7, 9, 12, 16)); a = 1 - dirt * np.clip(lp(r.standard_normal(len(t)), 40, 1) * 9, -1, 1); return hp(np.tanh(x * 1.4), 160) * a
fx('neonon', -14)(lambda e: mix((burst('nn0', .06, 1500, 12000, .004), 0, 1), (_buzz(.10, 1), .004, .45), (burst('nn1', .05, 1800, 12000, .003), .118, .7), (_buzz(.34, 2) * np.exp(-t_(.34) / .12), .122, .55), (_glass(3300, .5, .07, 12), .0, .2)))
fx('clockstep', -23, .25)(lambda e: mix((metal(1750 + 160 * (e['k'] % 2), .1, .012, 330 + e['k']), 0, .8), (wood(480 + 60 * (e['k'] % 2), .1, .012, 331 + e['k']), 0, .8)))
fx('flicker', -21, -.2)(lambda e: mix((burst(('fk', e['k']), .05, 1500, 11000, .003), 0, .8), (_buzz(.075, 340 + e['k'], .6), .0, .5), (burst(('fj', e['k']), .04, 2000, 12000, .002), .06, .5)))
fx('neonbang', -11)(lambda e: mix((burst('nb', .3, 900, 12000, .016), 0, 1), (_buzz(.42, 5, .5) * np.exp(-t_(.42) / .10), 0, .7), (thud(88, .5, .08, 2.0, 0), 0, .7), (_glass(2480, .8, .12, 13), .004, .3), (grains('nbg', .6, 60, 2500, 12000, lambda u: (1 - u) ** 2), .02, .5)))
fx('pagein', -12)(lambda e: mix((burst('pgi', .3, 300, 6000, .014), 0, .8), (paper('pgi', .3, 1200), 0, .8), (thud(90, .4, .07, 1.7, 0), 0, .7)))
def _jam(e):
    g = _creak(.62, 92, 17, [(240, 1), (520, .9), (1130, .8), (2260, .5)], 31, .25); return mix((burst('jm', .5, 250, 8000, .030), 0, 1), (thud(61, .8, .12, 2.0, .3, 12), 0, .9), (metal(740, .7, .09, 350), .0, .35), (metal(1130, .5, .06, 351), .028, .28), (g, .02, .75), (paper('jm', .40, 1500, 700, 6500), .03, .9), (wood(168, .4, .05, 352), .34, .55), (wood(150, .4, .06, 353), .61, .45))
fx('jam', -6)(_jam)
def _humdie(e): d = e['d']; n = int(d * SR); u = np.linspace(0, 1, n); f = 178 * (1 - u) ** 1.7 + 26; x = lp(saw(f, None) * .5 + pulse(f * 2.01, None, .4) * .22, 900, 2); return x * (1 - u) ** 1.1
fx('humdie', -19)(_humdie)
fx('lampflicker', -27, .35)(lambda e: mix((burst(('lf', e['t']), .03, 2000, 9000, .0018), 0, .9), (_buzz(.05, e['t'], .7), .002, .35)))
# S8 · the drawer
def _days(e):   # three days in two seconds: the clock on the wall runs, each noon a wash of the street, sparrows, then dusk
    d = e['d'] + 1.0; n = int(d * SR); t = t_(d); x = np.zeros((n, 2)); tt, i = 0.0, 0
    while tt < 2.7: u = tt / 2.7; w = (wood(1500 if i % 2 else 1780, .05, .006, i % 4) + .4 * metal(3300, .05, .005, i % 3)) * .40; j = int(tt * SR); x[j:j + len(w)] += w[:n - j, None] * np.array([.8, 1.1]); tt += 1 / (17 if u < .5 else 17 * (1 - (u - .5) * 1.86) + .9); i += 1
    for q in range(3): a = q * .70; L = .70 if q < 2 else 1.7; b = bell(L, .5, 1.3); w = bp(nz(('day', q), L), 280, 1500, 1) * b * .30; j = int(a * SR); w = w[:n - j]; x[j:j + len(w)] += _pansweep(w, -.8, .8)
    for q, (at_, f) in enumerate(((.20, 3900), (.34, 4400), (.92, 4100), (1.03, 3700), (1.62, 3900))): c = _chirp(('dch', q), f); j = int(at_ * SR); c = c[:max(0, n - j)]; x[j:j + len(c)] += c[:, None] * np.array([.10, .16])
    return x
def _chirp(seed, f=3900, n=2):
    r = rng('chp', seed); parts = []
    for i in range(n): d = r.uniform(.035, .06); parts.append((gliss([f * r.uniform(.9, 1.05), f * r.uniform(1.15, 1.35), f * r.uniform(.85, 1.0)], d) * bell(d, .4, .8), i * r.uniform(.07, .10), 1))
    return mix(*parts)
fx('days', -29)(_days)
def _drawer(e):
    d = e['d']; t = t_(d); u = t / d; v = np.sin(np.pi * u ** .8) ** .8; run = scrape('drw', d, 120, 1500, .55, 34, v, [220, 380, 300, 430], .6); r = rng('dw'); return mix((run, 0, 1.0), (_creak(d * .9, 16, 30, [(180, 1), (390, .7), (700, .3)], 41, .2), 0, .45), (lp(nz('dwl', d), 130, 2) * v, 0, 1.3), *[(wood(r.uniform(500, 1200), .06, .008, 360 + i), r.random() * d, .10) for i in range(7)], *[(_coin(370 + i, 3100, .03), r.random() * d, .035) for i in range(4)])
fx('drawer', -21)(_drawer)
fx('shut', -9)(lambda e: mix((thud(54, .9, .15, 1.8, 0), 0, 1), (wood(112, .6, .09, 380, .5), 0, 1.0), (wood(171, .4, .05, 381, .5), .007, .5), (_coin(382, 2900, .04), .03, .05), (wood(640, .1, .012, 383), .05, .08)))
# S9 · fireflies: mostly the music's; here the air that moves, and the pins that light them
fx('ember', -34)(lambda e: grains('emb', 1.4, 26, 2500, 9000, lambda u: (1 - u), (.001, .005)))
fx('dot9', -22)(lambda e: mix((pin(e['k'], 'close'), 0, 1), (modes([2960, 4440], [.10, .07], [.3, .2], .4), 0, .25)))
fx('pull', -15)(lambda e: stereo(mix((whoosh('pul', e['d'], 170, 1150, .28, .7, 1.2), 0, 1.0), (lp(nz('pu2', e['d']), 150, 2) * bell(e['d'], .2, 1.2), 0, 1.5), (grains('pu3', e['d'], 80, 4000, 13000, lambda u: np.sin(np.pi * u), (.001, .004)), 0, .15)), 0, .9, 3))
def _sparkle(seed, d, n, lo, hi, env):
    r = rng('spk', seed); L = int((d + .9) * SR); x = np.zeros((L, 2))
    for i in range(n): u = r.random(); f = r.uniform(lo, hi); w = modes([f, f * 2.7], [r.uniform(.05, .22), .04], [1, .3], .8) * env(u) * r.uniform(.2, 1) ** 2; j = int(u * d * SR); p = r.uniform(0, np.pi / 2); w = w[:L - j]; x[j:j + len(w), 0] += w * np.cos(p); x[j:j + len(w), 1] += w * np.sin(p)
    return x
fx('sparks', -27)(lambda e: _sparkle('a', e['d'], 90, 3200, 11000, lambda u: .3 + .7 * u))
def _flash(e): s = _sparkle('b', 1.6, 220, 2600, 12000, lambda u: (1 - u) ** 1.6 + .05); b = stereo(mix((thud(47, 1.6, .40, 1.8, 0), 0, 1), (whoosh('fla', 1.5, 300, 5200, .10, .7, 1.3), 0, .75)), 0, .8, 4); n = max(len(s), len(b)); y = np.zeros((n, 2)); y[:len(s)] += s * .8; y[:len(b)] += b; return y
fx('flash', -12)(_flash)
def _gather(e): d = e['d']; s = _sparkle('c', d, 160, 2600, 9000, lambda u: .15 + .85 * u ** 1.5)[:int((d + .15) * SR)]; w = stereo(whoosh('gth', d, 240, 1500, .88, .8, 1.8), 0, .9, 5); y = s * .55; y[:len(w)] += w; return y
fx('gather', -20)(_gather)
fx('swell', -26)(lambda e: stereo(whoosh(('swl', e['k']), 1.3, 170, 620, .45, .7, 1.5), 0, .9, 6 + e['k']))
# S10 · the next line
def _paperwave(e): d = e['d']; return stereo(mix((grains('pw', d, 2600, 900, 7200, lambda u: .2 + .8 * np.sin(np.pi * min(1, u * 1.1)), (.0006, .0022)), 0, 1), (paper('pw2', d, 400), 0, .4), (thud(70, .7, .12, 1.7, 0), 0, .8)), 0, .8, 8)
fx('paperwave', -14)(_paperwave)
def _pullback(e):   # the pages of a life riffled backwards, slower towards the first
    d = e['d']; n = 16; r = rng('pb'); return mix(*[(paper(('pbk', i), .13 + .05 * i / n, 700, 800 - 25 * i, 7000 - 180 * i) * bell(.13 + .05 * i / n, .25, .6)[:int((.13 + .05 * i / n) * SR)], d * (i / n) ** 1.18, .9 - .03 * i) for i in range(n)], (whoosh('pb', d, 240, 900, .3, .7, 1.2), 0, .5))
fx('pullback', -21)(_pullback)
fx('travel', -28)(lambda e: mix((scrape('trv', e['d'], 700, 5200, .4, 34, bell(e['d'], .4, .9)), 0, .8), *[(wood(860, .04, .005, i), e['d'] * i / 9, .3) for i in range(9)]))
fx('cursor', -30, .0)(lambda e: mix((wood(1320 if e['k'] % 2 else 1180, .07, .008, 390 + e['k'] % 2), 0, 1), (metal(2600, .07, .008, 392), 0, .25)))
fx('headin', -23)(lambda e: _pansweep(mix((scrape('hdi', e['d'], 400, 4200, .5, 150, bell(e['d'], .6, .8)), 0, .7), (bp(gliss([170, 520, 560, 240], e['d'], w=.5), 300, 3600) * bell(e['d'], .6, .7), 0, .28), (wood(250, .18, .024, 395), e['d'] - .02, .9)), -.9, -.55))
fx('pass', -19)(lambda e: _pansweep(mix((bp(gliss([300, 760, 780, 420], .165, w=.5), 320, 4200) * bell(.165, .4, .5), 0, .5), (scrape(('pss', e['k']), .165, 500, 5000, .5, 170, bell(.165, .5, .5)), 0, .6)), -.7, .7))
fx('title', -8.5)(lambda e: mix((thud(50, 1.6, .36, 2.0, 0), 0, 1), (wood(126, .7, .10, 400), 0, .8), (metal(1050, .5, .05, 401), 0, .16), (burst('ttl', .3, 400, 6000, .012), 0, .6), (paper('ttl', .2, 700), 0, .3)))
fx('lampdown', -27, .2)(lambda e: mix((metal(2500, .08, .008, 402) + wood(760, .08, .009, 403), .0, .9), (metal(2100, .1, .010, 404) + wood(620, .1, .010, 405), .058, .7)))

ROOM = {'S0': dict(rt=.7, size=.3, pre=.006, bright=.5, w=.22), 'S1': dict(rt=1.5, size=.7, pre=.02, bright=.35, w=.20), 'S2': dict(rt=.5, size=.2, pre=.004, bright=.5, w=.20), 'S3': dict(rt=1.4, size=.9, pre=.03, bright=.4, w=.14), 'S4': dict(rt=.45, size=.2, pre=.004, bright=.5, w=.16),
        'S5': dict(rt=1.0, size=.45, pre=.01, bright=.6, w=.26), 'S6': None, 'S7': dict(rt=.9, size=.35, pre=.008, bright=.7, w=.20), 'S8': dict(rt=.55, size=.25, pre=.005, bright=.35, w=.24), 'S9': dict(rt=3.2, size=1.0, pre=.03, bright=.6, w=.40), 'S10': dict(rt=.8, size=.35, pre=.008, bright=.5, w=.24)}
def actions():
    bus = {k: Bus() for k in ROOM}; miss = set()
    for i, e in enumerate(EV):
        k = e['type']
        if k not in FX: miss.add(k); continue
        x = np.nan_to_num(np.asarray(FX[k](e), np.float64)); x = fade(x, .0004, .012); h = hot(x); sec = next((s for s in ROOM if SEC[s]['t0'] <= e['t'] + .02 < SEC[s]['t1']), 'S10'); v = 1.2 * rng('lv', i).normal() if k in ('gouge', 'snowstep', 'scribble', 'pen', 'brick', 'patter', 'step8') else 0
        bus[sec].put(x, e['t'], LV[k] - h + v, e.get('pan', PAN[k]) if x.ndim == 1 else 0, .35 if x.ndim == 1 and k in ('slam', 'plunge', 'door', 'press', 'stamp', 'clash', 'jam', 'shut', 'title', 'dive', 'crack') else 0)
    if miss: sys.exit(f'no sound for {miss}')
    out = np.zeros((N, 2))
    for k, b in bus.items():
        x = b.b
        if ROOM[k]: r = dict(ROOM[k]); w = r.pop('w'); x = x + wet(x, **r) * w
        out += x
    return out


# ───────────── the air ─────────────
def slow(seed, f, n=N):
    """A lazy random curve 0..1"""
    r = rng('slow', seed); k = int(n / SR * f) + 4; v = r.random(k); return np.interp(np.arange(n) / SR * f, np.arange(k), v)
def span(a, b, i=.3, o=.3): return curve([(0, 0), (a, 0), (a + i, 1), (b - o, 1), (b, 0), (DUR + 1, 0)]) if a > 0 else curve([(0, 1), (b - o, 1), (b, 0), (DUR + 1, 0)])
def noise2(seed, a, b, o=1): return np.stack([bp(rng('n2', seed, c).standard_normal(N), a, b, o) for c in range(2)], 1)
def lev(x, target, a, b): """Bring a bed to a loudness (LUFS) measured between a and b"""; return x * db(target - lufs(x[int(a * SR):int(b * SR)]))
def air():
    T = np.arange(N) / SR; out = np.zeros((N, 2)); L = {}
    def bed(name, x, target, a, b, i=.3, o=.3): y = lev(x, target, a + i, b - o) * span(a, b, i, o)[:, None]; L[name] = (target, a, b); out.__iadd__(y)
    hum = lambda f0, seed: np.stack([sum(np.sin(2 * np.pi * f0 * k * T + c * .7 + k) / k ** 1.3 for k in (1, 2, 3, 4, 6, 8)) for c in range(2)], 1)
    # S0, S10: the banking hall after hours: air, a transformer, very far away a door
    hall = noise2('hall', 90, 900) + .5 * noise2('ha2', 900, 4200) + .10 * hum(120, 1); bed('hall', hall, -47, 0, 10.9, .01, .8); bed('hall again', hall, -48, 107.6, DUR, 1.2, .5)
    # S1: winter. It is heard from inside the ink before it is seen, and it stays outside when the door is open
    g = slow('gust', 1.1) * .65 + slow('gu2', 3.3) * .35; w = np.stack([sweep(rng('wind', c).standard_normal(N), 260 + 620 * np.roll(g, c * 2600) ** 1.6, 2.6) + .5 * sweep(rng('win2', c).standard_normal(N), 620 + 900 * np.roll(g, c * 3700) ** 1.4, 7.0) for c in range(2)], 1) * (.25 + .75 * g[:, None] ** 1.5); bed('winter', w, -29, 10.35, 17.4, 1.5, .5); bed('winter outside', w, -36, 16.9, 24.3, .4, .5)
    # S2: a yard: sparrows, the afternoon
    yard = noise2('yard', 200, 2400); bed('yard', yard, -46, 24.3, 33.6, .2, .15); b = Bus(); r = rng('birds')
    for t in (24.75, 25.02, 26.05, 26.9, 28.75, 29.9, 31.35, 32.62, 33.05): b.put(_chirp(('y', t), r.uniform(3400, 4700), int(r.integers(2, 5))), t, -31, r.uniform(-.8, .8))
    out += b.b[:N] + wet(b.b[:N], rt=1.2, size=.9, bright=.6) * .5
    # S3: a city twelve floors below, and the tape
    city = noise2('city', 45, 420) * (.7 + .3 * slow('car', .8))[:, None] + .22 * noise2('cit2', 500, 1800); bed('city', city, -38, 33.45, 41.55, .1, .1); bed('tape', noise2('tape', 3500, 14000), -47, 33.45, 41.52, .02, .02)
    # S4: a room at night, with nothing in it but a clock two rooms away
    room = noise2('room', 70, 600) + .25 * noise2('roo2', 900, 5200); bed('night room', room, -50, 41.45, 55.55, .1, .2); b = Bus()
    for i in range(6): b.put(lp(wood(1450 if i % 2 else 1700, .06, .007, i % 2), 2600, 1), 48.62 + i * .8, -46 - hot(wood(1450, .06, .007, 0)), -.5)
    out += b.b[:N] + wet(b.b[:N], rt=.9, size=.4, bright=.3) * .8
    # S6: the wind of a small screen
    w8 = np.repeat(rng('w8').choice([-1., 1.], N // 6 + 1), 6)[:N]; w8 = sweep(w8, 900 + 1500 * slow('w8', 2.0), 3.0) * np.ceil(slow('w8b', 2.5) * 5) / 5; bed('screen', np.stack([w8, w8], 1), -44, 65.5, 73.6, .05, .4)
    # S7: the machine the four pictures run on; it starts under the last pixels (J) and is what dies at the jam
    tick = np.zeros(N); r = rng('mach'); q = SEC['S7']['spb'] / 2; t = 72.6
    while t < K['jam'] - .02: i = int(t * SR); w = (wood(150, .1, .018, i % 3) * .9 + metal(980, .1, .008, i % 4) * .25) * (1 if round((t - 73.8333) / q) % 2 == 0 else .55); w = w[:N - i]; tick[i:i + len(w)] += w; t += q if t > 73.80 else (73.8333 - 72.6) / 8
    m = np.stack([tick, np.roll(tick, 210)], 1) + .05 * hum(89, 2) + .18 * noise2('mach', 120, 1500); ramp = curve([(0, .15), (72.6, .15), (73.8, .5), (76.5, .55), (79.1, .6), (81.8, .7), (82.0, 1), (K['jam'], 1), (K['jam'] + .002, 0), (DUR + 1, 0)])[:, None]; x = lev(m, -29, 82, 84.4) * ramp * span(72.5, 84.52, .9, .01)[:, None]; out += x
    nb = _buzz(3.0, 'bed', .25); y = np.zeros((N, 2)); i = int(79.14 * SR); y[i:i + len(nb)] += nb[:, None]; on = np.ones(N)
    for t in (80.45, 80.62, 80.8333, 81.0): a = int(t * SR); on[a:a + int(.055 * SR)] = .08
    out += lev(y * on[:, None], -37, 79.3, 80.4) * span(79.13, 81.84, .02, .02)[:, None]
    # S8: the lamp that will not settle, a room nobody is in; the drawer takes even that away
    die = curve([(0, 0), (84.5, 0), (84.55, 1), (86.1, 1), (86.33, .0), (DUR + 1, 0)]); fl = (slow('fl', 13) > .42) * .8 + .2; out += lev(np.stack([_bz(T), _bz(T)], 1) * (die * fl)[:, None], -45, 84.6, 86.0)
    b = Bus()
    for i, t in enumerate((85.0, 85.62, 86.24)): b.put(wood(1500 if i % 2 else 1780, .05, .006, i % 2), t, -38 - hot(wood(1500, .05, .006, 0)), .3)
    out += b.b[:N] + wet(b.b[:N], rt=.7, size=.3, bright=.35) * .5
    empty = noise2('empty', 80, 700) + .3 * noise2('emp2', 900, 5000); close = curve([(0, 1), (88.6, 1), (90.2, .16), (90.24, .05), (90.75, 0), (DUR + 1, 0)])[:, None]; dull = lp(empty, 260, 1); mixx = curve([(0, 0), (88.6, 0), (90.2, 1), (DUR + 1, 1)])[:, None]; out += lev(empty * (1 - mixx) + dull * mixx * 1.2, -45, 86.5, 88.5) * span(84.4, 90.76, .3, .5)[:, None] * close
    # S9: a summer night over a whole country: crickets near, crickets far, the air
    ck = np.zeros((N, 2)); r = rng('ck')
    for v in range(9):
        f, rate, p, a = r.uniform(4100, 5300), r.uniform(1.6, 2.7), r.uniform(-1, 1), r.uniform(.25, 1); t = 92.9 + r.random()
        while t < 108: n = int(r.integers(3, 5)); c = mix(*[(np.sin(2 * np.pi * f * t_(.022)) * bell(.022, .4, .8), j * .034, 1) for j in range(n)]); i = int(t * SR); th = (p + 1) * np.pi / 4; c = c[:N - i]; ck[i:i + len(c), 0] += c * a * np.cos(th); ck[i:i + len(c), 1] += c * a * np.sin(th); t += 1 / rate * r.uniform(.95, 1.06)
    ck = ck + wet(ck, rt=2.0, size=1, bright=.7) * .8; bed('crickets', ck, -43, 93.2, 107.5, 2.2, .35); bed('night air', noise2('night', 120, 700) * (.6 + .4 * slow('na', .7))[:, None], -44, 92.6, 107.5, 2.0, .3)
    # the two silences are silences
    hush = curve([(0, 1), (K['mute'] - .02, 1), (K['mute'] + .03, .35), (K['lamp'] - .01, .35), (K['lamp'] + .02, 1), (90.70, 1), (90.75, 0), (92.49, 0), (92.5, 1), (DUR + 1, 1)])[:, None]; return out * hush
def _bz(T): return hp(np.tanh(sum(np.sin(2 * np.pi * 120 * k * T + k * k) / k ** .8 for k in (1, 2, 3, 5, 7, 9, 12)) * 1.2), 200)


if __name__ == '__main__':
    import time
    for w in sys.argv[1:] or ['print', 'fx', 'amb']:
        t = time.time(); x = {'print': printer, 'fx': actions, 'amb': air}[w](); write(w, x); print(f'{w:6s} {time.time() - t:5.1f} s  {lufs(x):6.1f} LUFS  peak {np.abs(x).max():.2f}', flush=True)
