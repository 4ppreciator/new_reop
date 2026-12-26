"""Original score and foley for 달팽이 등대. 120 BPM, D major, everything synthesised here: the band grows with the snail.
The picture's own events (events.json) place every sound.  python mix.py → out/mix.wav"""
import os, sys, json, collections, numpy as np, soundfile as sf
from scipy.signal import lfilter
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.environ.get('LIB', os.path.expanduser('~/lemo-opuscar')))
from core.audio import sfx as X
from core.audio.sfx import SR, bp, lp, hp, norm, t_
E = json.load(open(HERE + '/../events.json')); DUR, EV = E['dur'], E['ev']; TAU = 2 * np.pi; rng = np.random.default_rng(3)
for e in EV: e['t'] = np.ceil(e['t'] * 12 - 1e-3) / 12          # the bricks move on twos: a sound belongs to the drawing that shows it
new = lambda: np.zeros((int((DUR + 2) * SR), 2)); music, foley, room = new(), new(), new()
PC = {'C': 0, 'C#': 1, 'D': 2, 'E': 4, 'F': 5, 'F#': 6, 'G': 7, 'G#': 8, 'A': 9, 'B': 11}
midi = lambda n: 12 * (int(n[-1]) + 1) + PC[n[:-1]]
hz = lambda n: 440 * 2 ** (((midi(n) if isinstance(n, str) else n) - 69) / 12)
def put(b, at, x, g=1., pan=0.): X.add(b, x, at, g, pan)

# —— the band ——
def toy(n, v=.6):      # toy piano: struck rods and a clunky key
    f = hz(n); t = t_(1.4); y = sum(a * np.sin(TAU * f * k * t) * np.exp(-t / u) for k, a, u in ((1, 1, .45), (2.01, .35, .2), (3.9, .4, .09), (6.7, .18, .04)) if f * k < 20000)
    return (y + norm(bp(rng.standard_normal(len(t)), 900, 3800) * np.exp(-t / .006)) * .3) * np.minimum(1, t / .0015) * v * .42
def glock(n, v=.5, d=.7):
    f = hz(n); t = t_(1.8 if d < 1 else 4.5); return sum(a * np.sin(TAU * f * k * t) * np.exp(-t / u) for k, a, u in ((1, 1, d), (2.76, .4, d * .36), (5.4, .2, .08)) if f * k < 20000) * np.minimum(1, t / .001) * v * .35
def string(n, d, v=.6, bright=.5, seed=0):      # plucked string: noise burst round a damped loop
    f = hz(n); N = int(round(SR / f)); m = int(d * SR); x = np.zeros(m); b = np.random.default_rng(seed + N).uniform(-1, 1, N); x[:N] = lfilter([bright], [1, bright - 1], b)
    a = np.zeros(N + 2); a[0] = 1; a[N] = a[N + 1] = -.4985; y = lfilter([1.], a, x); return y / (np.abs(y).max() + 1e-9) * np.clip((d - np.arange(m) / SR) / .04, 0, 1) * v
def reed(n, d, v=.3):      # melodica: a few odd partials, breath and a slow vibrato
    f = hz(n); t = t_(d); ph = TAU * np.cumsum(f * (1 + .004 * np.sin(TAU * 5.2 * t) * np.clip(t / .4, 0, 1))) / SR
    y = sum(a * np.sin(k * ph) for k, a in ((1, 1), (2, .35), (3, .5), (4, .14), (5, .22), (7, .09)) if f * k < 16000) + .05 * bp(rng.standard_normal(len(t)), 1500, 6000)
    return y * np.clip(t / .035, 0, 1) * np.clip((d - t) / .09, 0, 1) * v * .3
def clap(v=.5): t = t_(.16); n = bp(rng.standard_normal(len(t)), 900, 5200); return n * sum(np.where(t >= o, np.exp(-(t - o) / k), 0) for o, k in ((0, .004), (.011, .004), (.022, .045))) * v * .35
def shake(v=.3): t = t_(.07); return hp(rng.standard_normal(len(t)), 6500) * np.minimum(1, t / .012) * np.exp(-t / .018) * v * .3
def kick(v=.8): t = t_(.3); return np.sin(TAU * np.cumsum(50 + 130 * np.exp(-t * 42)) / SR) * np.exp(-t / .1) * v * .8
UKE = {'D': ('A4', 'D4', 'F#4', 'A4'), 'G': ('G4', 'D4', 'G4', 'B4'), 'Em': ('G4', 'E4', 'G4', 'B4'), 'A': ('A4', 'C#4', 'E4', 'A4'), 'Bm': ('F#4', 'D4', 'F#4', 'B4')}
BASS = {'D': ('D3', 'A2'), 'G': ('G2', 'D3'), 'Em': ('E3', 'B2'), 'A': ('A2', 'E3'), 'Bm': ('B2', 'F#3')}
def strum(at, ch, v=.5, up=False, d=.42):
    for i, n in enumerate(UKE[ch][::-1] if up else UKE[ch]): put(music, at + i * .011, string(n, d, v, .55, i), .30, -.28 + i * .05)
bass = lambda at, n, v=.8, d=.4: put(music, at, lp(string(n, d, v, .3), 900) + .5 * np.sin(TAU * hz(n) * t_(d)) * np.exp(-t_(d) / .16) * v, .55)
def tune(notes, v=.7, bell=.2):
    for at, n in notes: put(music, at, toy(n, v), 1., .12); bell and put(music, at, glock(n, bell), .7, .3)

# 0–6 s: small. Toy piano alone, one bell per finished row
SC = ['D3', 'E3', 'F#3', 'A3', 'B3', 'D4', 'E4', 'F#4', 'A4', 'B4', 'D5', 'E5', 'F#5', 'A5', 'B5', 'D6']
for e in EV:
    if e['type'] == 'row': n = SC[min(15, round(e['n'] * 15 / (e['of'] - 1)))]; put(music, e['t'], glock(midi(n) + 12, .3), .75, .25); e['s'] == 0 and put(music, e['t'], toy(n, .55), .9, -.1)
tune(((0, 'A4'), (.25, 'D5'), (1.0, 'F#4'), (1.25, 'A4')), .45, 0)
tune(((4.0, 'F#5'), (4.25, 'A5'), (4.5, 'D5'), (4.75, 'F#5'), (5.0, 'G5'), (5.25, 'E5'), (5.5, 'A5'), (5.75, 'C#5')), .62, .12)
for b, ch in ((2, 'D'), (3, 'G'), (4, 'D'), (5, 'A')): bass(b, BASS[ch][0], .55); bass(b + .5, BASS[ch][1], .42)
# 6–11 s: medium. Ukulele, bass and shaker join
for bar, chs in ((6, ('Bm', 'G')), (8, ('D', 'A')), (10, ('D',))):
    for h, ch in enumerate(chs):
        b = bar + h; bass(b, BASS[ch][0], .8); bass(b + .5, BASS[ch][1], .6)
        strum(b, ch, .5); strum(b + .25, ch, .35, True, .2); strum(b + .5, ch, .55); strum(b + .75, ch, .4, True, .22)
        for k in range(8): put(music, b + k * .125, shake((.45, .18, .3, .18)[k % 4]), .8, .35)
tune(((6, 'D5'), (6.5, 'F#5'), (6.75, 'B5'), (7, 'A5'), (7.5, 'G5'), (8, 'F#5'), (8.25, 'A5'), (8.5, 'D6'), (9, 'C#6'), (9.25, 'B5'), (9.5, 'A5'), (10, 'F#5'), (10.25, 'A5'), (10.5, 'D6')), .66, .16)
# 11–15 s: big. Drums and melodica, and the bass climbs
for b, ch in ((11, 'G'), (12, 'A'), (13, 'Bm'), (14, 'A')):
    bass(b, BASS[ch][0], .95); bass(b + .25, BASS[ch][0], .5, .2); bass(b + .5, BASS[ch][1], .8); bass(b + .75, BASS[ch][0], .55, .2)
    strum(b, ch, .55); strum(b + .25, ch, .42, True, .2); strum(b + .5, ch, .6); strum(b + .75, ch, .48, True, .22)
    put(music, b, kick(.9), .8); put(music, b + .5, clap(.8), 1., .05); b >= 13 and put(music, b + .75, kick(.6), .7)
    for k in range(8 if b < 14 else 16): put(music, b + k * (.125 if b < 14 else .0625), shake((.55, .22, .36, .22)[k % 4]), .8, .35)
for at, n, d in ((11, 'B4', .5), (11.5, 'D5', .5), (12, 'E5', .5), (12.5, 'C#5', .5), (13, 'F#5', .5), (13.5, 'D5', .5), (14, 'A5', .48), (14.5, 'C#6', .48)): put(music, at, reed(n, d, .75), 1., -.15); put(music, at, toy(n, .5), 1., .15)
n = int(15 * SR); f = int(.03 * SR); music[n:n + f] *= np.linspace(1, 0, f)[:, None]; music[n + f:] = 0          # the music stops dead: the lamp has a hole in it
# 16.5–22 s: the light, a slow bright chord and the first tune again
for at, v in ((16.5, .6), (18, .42), (20, .62)):
    for i, m in enumerate(('D3', 'A3', 'F#4', 'A4', 'D5', 'F#5', 'A5') if at != 18 else ('G3', 'D4', 'B4', 'D5', 'G5')): put(music, at + i * .02, toy(m, v), .9, -.25 + i * .08); put(music, at + i * .02, glock(m, .2, 1.6), .7, .3 - i * .08)
for at, n, d, v in ((16.5, 'D4', 1.5, .5), (16.5, 'A4', 1.5, .5), (18, 'D4', 1, .5), (18, 'B4', 1, .5), (19, 'C#4', 1, .5), (19, 'A4', 1, .5), (20, 'D4', 1.6, .55), (20, 'F#4', 1.6, .5), (20, 'A4', 1.6, .5)): put(music, at, reed(n, d, v), .8, .2 if n > 'B' else -.2)
for b, n in ((16.5, 'D3'), (18, 'G2'), (19, 'A2'), (20, 'D3')): bass(b, n, .85, 1.0)
tune(((17.0, 'F#5'), (17.25, 'A5'), (17.5, 'D6'), (18, 'B5'), (18.5, 'D6'), (18.75, 'B5'), (19, 'A5'), (19.25, 'C#6'), (19.5, 'E6'), (20, 'D6')), .6, .26)
for b in (18, 19): strum(b, 'G' if b == 18 else 'A', .45); strum(b + .5, 'G' if b == 18 else 'A', .45); put(music, b, kick(.6), .7); put(music, b + .5, clap(.5), .8)
strum(20, 'D', .7, d=1.4); put(music, 20, kick(.9), .9)

# —— foley ——
hits = collections.defaultdict(list)
for e in EV: e['type'] in ('pop', 'click') and hits[e['t'], e['type']].append(e)
for (t, k), es in hits.items():                                 # hundreds of bricks: at most five clicks a drawing, louder when more land together
    pick = [es[i] for i in rng.permutation(len(es))[:5]]; g = min(1.5, 1 + .06 * len(es)) / len(pick) ** .6
    for j, e in enumerate(pick):
        at = t + j * .011; pan = e.get('x', 0) * .5
        if k == 'pop': put(foley, at, X.pop(1.), .34 if e['first'] else .09 * g, pan)
        else: put(foley, at, X.click(.82 + .012 * min(e['r'], 40) + .1 * rng.random()), (.16 if e['move'] else .4) * g * (.85 if e['s'] else 1), pan)
for e in EV:
    t, k = e['t'], e['type']
    if k == 'swirl':
        put(foley, t, X.whoosh(e['d'] + .3), .34); put(foley, t + .25, X.whoosh(e['d']), .22, .3)
        for i in range(26): put(foley, t + .02 + .55 * rng.random(), X.click(.8 + .5 * rng.random()), .12, rng.uniform(-.6, .6))
    elif k == 'jump': put(foley, t, X.whoosh(.25), .10)
    elif k == 'land': put(foley, t, X.thump(1., 85), .42); put(foley, t, X.clack(.95), .36)
    elif k == 'last': put(foley, t, X.click(1.25), .85); put(foley, t, X.clack(1.1), .3); put(foley, t - .45, X.whoosh(.45), .10)
    elif k == 'light': put(foley, t, X.click(.7), .5); put(foley, t, X.thump(1., 60), .5); put(foley, t, glock('D7', .5, 1.6), .5, .1)
    elif k == 'ray': put(foley, t, X.pop(1.), .16); [put(foley, t + i / 12, X.click(1.2 + .12 * i), .14, .15 * (i - 2)) for i in range(6 if e['i'] < 2 else 0)]
    elif k == 'pill': put(foley, t, X.pop(1.), .3)
air = lp(X.brown(DUR + 2), 500) * .012 + hp(rng.standard_normal(int((DUR + 2) * SR)), 4000) * .0006; room[:len(air)] += air[:, None]          # a quiet room, and a clock on the wall
for s in range(int(DUR)): put(room, s + .5 - .02, X.step(1.), .045 if 15 <= s < 16 else .01, -.6)
put(room, 15.02, X.step(1.), .045, -.6)

m = music * .62 + foley * .62 + room; m = m[:int(DUR * SR)]; w = int(.5 * SR); m[-w:] *= np.linspace(1, 0, w)[:, None] ** 1.5; m /= max(1., np.abs(m).max() / .9)
os.makedirs(HERE + '/../out', exist_ok=True); sf.write(HERE + '/../out/mix.wav', m.astype('float32'), SR)
db = lambda x: 20 * np.log10(np.sqrt((x ** 2).mean()) + 1e-9); P = lambda b, a, c: db(b[int(a * SR):int(c * SR)])
for a, c in ((0, 1.5), (1.5, 4), (4, 6), (6, 7.4), (7.4, 9.5), (9.5, 11), (11, 12.4), (12.4, 15), (15.1, 15.5), (15.95, 16.3), (16.5, 18), (18, 20), (20, 21.5)): print(f'{a:5.2f}-{c:5.2f}s  music {P(music * .62, a, c):6.1f}  foley {P(foley * .62, a, c):6.1f}  mix {P(m, a, c):6.1f} dB')
print('peak', round(float(np.abs(m).max()), 3))
