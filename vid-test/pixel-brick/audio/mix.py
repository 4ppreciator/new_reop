"""Original score and foley for the pixel-brick sample. 120 BPM, F major, everything synthesised here.
The picture's own events (events.json) place every sound.  python mix.py → out/mix.wav"""
import os, sys, json, numpy as np, soundfile as sf
from scipy.signal import lfilter
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.environ.get('LIB', os.path.expanduser('~/lemo-opuscar')))
from core.audio import sfx as X
from core.audio.sfx import SR, bp, lp, hp, norm, t_
E = json.load(open(HERE + '/../events.json')); DUR, EV = E['dur'], E['ev']; TAU = 2 * np.pi; rng = np.random.default_rng(3)
for e in EV: e['t'] = np.ceil(e['t'] * 12 - 1e-3) / 12          # the bricks move on twos: a sound belongs to the drawing that shows it
new = lambda: np.zeros((int((DUR + 2) * SR), 2)); music, foley, room = new(), new(), new()
PC = dict(C=0, D=2, E=4, F=5, G=7, A=9, B=11)
def midi(n): return 12 * (int(n[-1]) + 1) + PC[n[0]] + (-1 if 'b' in n[1:-1] else 0)
hz = lambda n: 440 * 2 ** (((midi(n) if isinstance(n, str) else n) - 69) / 12)

# —— the band ——
def toy(n, v=.6):      # toy piano: struck rods and a clunky key
    f = hz(n); t = t_(1.4); y = sum(a * np.sin(TAU * f * k * t) * np.exp(-t / u) for k, a, u in ((1, 1, .45), (2.01, .35, .2), (3.9, .4, .09), (6.7, .18, .04)) if f * k < 20000)
    return (y + norm(bp(rng.standard_normal(len(t)), 900, 3800) * np.exp(-t / .006)) * .3) * np.minimum(1, t / .0015) * v * .42
def glock(n, v=.5):
    f = hz(n); t = t_(1.8); return sum(a * np.sin(TAU * f * k * t) * np.exp(-t / u) for k, a, u in ((1, 1, .7), (2.76, .4, .25), (5.4, .2, .08)) if f * k < 20000) * np.minimum(1, t / .001) * v * .35
def string(n, d, v=.6, bright=.5, seed=0):      # plucked string: noise burst round a damped loop
    f = hz(n); N = int(round(SR / f)); m = int(d * SR); x = np.zeros(m); b = np.random.default_rng(seed + N).uniform(-1, 1, N); x[:N] = lfilter([bright], [1, bright - 1], b)
    a = np.zeros(N + 2); a[0] = 1; a[N] = a[N + 1] = -.4985; y = lfilter([1.], a, x); return y / (np.abs(y).max() + 1e-9) * np.clip((d - np.arange(m) / SR) / .04, 0, 1) * v
def clap(v=.5): t = t_(.16); n = bp(rng.standard_normal(len(t)), 900, 5200); return n * sum(np.where(t >= o, np.exp(-(t - o) / k), 0) for o, k in ((0, .004), (.011, .004), (.022, .045))) * v * .35
def shake(v=.3): t = t_(.07); return hp(rng.standard_normal(len(t)), 6500) * np.minimum(1, t / .012) * np.exp(-t / .018) * v * .3
def kick(v=.8): t = t_(.3); return np.sin(TAU * np.cumsum(50 + 130 * np.exp(-t * 42)) / SR) * np.exp(-t / .1) * v * .8
def put(b, at, x, g=1., pan=0.): X.add(b, x, at, g, pan)
UKE = {'F': ('A4', 'C4', 'F4', 'A4'), 'Bb': ('Bb4', 'D4', 'F4', 'Bb4'), 'Gm': ('G4', 'D4', 'G4', 'Bb4'), 'C7': ('G4', 'C4', 'E4', 'Bb4')}
def strum(at, ch, v=.5, up=False, d=.42):
    for i, n in enumerate(UKE[ch][::-1] if up else UKE[ch]): put(music, at + i * .011, string(n, d, v, .55, i), .30, -.28 + i * .05)
BASS = {'F': ('F2', 'C3'), 'Bb': ('Bb2', 'F2'), 'Gm': ('G2', 'D3'), 'C7': ('C3', 'G2'), 'Dm': ('D3', 'A2')}
bass = lambda at, n, v=.8, d=.4: put(music, at, lp(string(n, d, v, .3), 900) + .5 * np.sin(TAU * hz(n) * t_(d)) * np.exp(-t_(d) / .16) * v, .55)

# 0–6 s: the build. One bell per finished row, climbing; the pulse doubles as the bricks speed up
SCALE = ['F3', 'G3', 'A3', 'C4', 'D4', 'F4', 'G4', 'A4', 'C5', 'D5', 'F5', 'G5', 'A5', 'C6', 'D6', 'F6']
for e in EV:
    if e['type'] == 'row': put(music, e['t'], toy(SCALE[e['n']], .62), .9, -.1); put(music, e['t'], glock(midi(SCALE[e['n']]) + 12, .34), .8, .25)
for at, n in ((0, 'C5'), (.25, 'F5'), (1.0, 'A4'), (1.25, 'C5'), (1.75, 'G4')): put(music, at, toy(n, .45), .8, .1)
for i, ch in enumerate(('F', 'Dm', 'Bb', 'C7')):
    b = 2 + i; bass(b, BASS[ch][0], .7); bass(b + .5, BASS[ch][1], .55)
    if i > 1: bass(b + .25, BASS[ch][0], .4, .2); bass(b + .75, BASS[ch][1], .45, .2)
    for k in range(4 if i < 2 else 8): put(music, b + k * (.25 if i < 2 else .125), shake(.35 + .15 * (k % 2 == 0)), .8, .35)
n = int(6 * SR); f = int(.03 * SR); music[n:n + f] *= np.linspace(1, 0, f)[:, None]; music[n + f:] = 0          # the music stops dead: one eye is missing
put(music, 7.5, glock('C6', .55), 1., .2); put(music, 7.5, glock('F6', .5), 1., .2)
for at, m in ((7.667, 'A5'), (7.917, 'C6')): put(music, at, toy(m, .42), .8, .1)                                   # blink, blink

# 8–14.5 s: the whole band
for bar, chs in ((8, ('F', 'F')), (10, ('Bb', 'Bb')), (12, ('Gm', 'C7'))):
    for h, ch in enumerate(chs):
        b = bar + h; bass(b, BASS[ch][0], .9); bass(b + .5, BASS[ch][1], .7); bass(b + .75, BASS[ch][0], .45, .2)
        strum(b, ch, .55); strum(b + .25, ch, .4, True, .2); strum(b + .5, ch, .6); strum(b + .75, ch, .45, True, .22)
        put(music, b, kick(.85), .8); put(music, b + .5, clap(.75), 1., .05)
        for k in range(8): put(music, b + k * .125, shake((.55, .22, .36, .22)[k % 4]), .8, .35)
MEL = [(8, 'A5'), (8.5, 'F5'), (8.75, 'G5'), (9, 'A5'), (9.25, 'C6'), (9.5, 'D6'), (9.75, 'C6'), (10, 'D5'), (10.5, 'F5'), (10.75, 'Bb5'), (11, 'A5'), (11.25, 'G5'), (11.5, 'F5'), (11.75, 'D5'),
       (12, 'G5'), (12.5, 'Bb5'), (12.75, 'A5'), (13, 'G5'), (13.25, 'E5'), (13.5, 'G5'), (13.75, 'Bb5'), (14, 'C6')]
for at, m in MEL: put(music, at, toy(m, .72 if at % 1 == 0 else .58), 1., .12); put(music, at, glock(midi(m), .2), .7, .3)
strum(14, 'C7', .6); bass(14, 'C3', .85); put(music, 14, kick(.8), .8)
for i, m in enumerate(('F3', 'C4', 'A4', 'C5', 'F5', 'A5', 'F6')): put(music, 14.5 + i * .012, toy(m, .6), .95, -.2 + i * .07)
strum(14.5, 'F', .75, d=1.3); bass(14.5, 'F2', 1., 1.1); put(music, 14.5, kick(1.), .9); put(music, 14.5, clap(.8), 1.); put(music, 14.5, glock('C7', .4), .9, .3)

# —— foley: every brick, hop and step the picture shows ——
for e in EV:
    t, k = e['t'], e['type']; pan = e.get('x', 0) * .5
    if k == 'pop': put(foley, t, X.pop(1.), .34 if e['i'] == 0 else .05 + .05 * rng.random(), pan)
    elif k == 'click': d = np.clip((t - 2) / 3.5, 0, 1); put(foley, t, X.click(.85 + .018 * (15 - e['r']) + .1 * rng.random()), .42 - .24 * d + .06 * rng.random(), pan)
    elif k == 'eye': put(foley, t, X.click((.95, 1.05, 1.15, 1.35)[e['k']]), .62, .2); put(foley, t - .3, X.whoosh(.3), .10, 0)
    elif k == 'hop': put(foley, t, X.clack(1.), .4); put(foley, t, X.thump(1., 95), .3)
    elif k == 'whoosh': put(foley, t, X.whoosh(.66), .28)
    elif k == 'land': put(foley, t, X.thump(1., 72), .75); put(foley, t, X.clack(.8), .5); [put(foley, t + .02 + .03 * i, X.click(.9 + .1 * i), .16, .2 * (i - 2)) for i in range(5)]
    elif k == 'step': put(foley, t, X.step(1.), .34, .15 if round(t * 4) % 2 else -.15); put(foley, t, X.clack(1.15), .14)
    elif k == 'pill': put(foley, t, X.pop(1.), .3)
    elif k == 'up': put(foley, t, X.whoosh(.4), .16)
    elif k == 'final': put(foley, t, X.thump(1., 80), .55); put(foley, t, X.clack(.9), .4)
air = lp(X.brown(DUR + 2), 500) * .012 + hp(rng.standard_normal(int((DUR + 2) * SR)), 4000) * .0006; room[:len(air)] += air[:, None]          # a quiet room, and a clock on the wall
for s in range(0, 16): put(room, s + .5 - .02, X.step(1.), .035 if 6 <= s < 8 else .012, -.6)

m = music * .62 + foley * .62 + room; m = m[:int(DUR * SR)]; w = int(.35 * SR); m[-w:] *= np.linspace(1, 0, w)[:, None] ** 1.5; m /= max(1., np.abs(m).max() / .9)
os.makedirs(HERE + '/../out', exist_ok=True); sf.write(HERE + '/../out/mix.wav', m.astype('float32'), SR)
db = lambda x: 20 * np.log10(np.sqrt((x ** 2).mean()) + 1e-9); P = lambda b, a, c: db(b[int(a * SR):int(c * SR)])
for a, c in ((0, 2), (2, 4), (4, 6), (6.05, 6.45), (7.05, 7.15), (8, 10), (10, 12), (12, 14.4), (14.5, 15.5)): print(f'{a:5.2f}-{c:5.2f}s  music {P(music * .62, a, c):6.1f}  foley {P(foley * .62, a, c):6.1f}  mix {P(m, a, c):6.1f} dB')
print('peak', round(float(np.abs(m).max()), 3))
