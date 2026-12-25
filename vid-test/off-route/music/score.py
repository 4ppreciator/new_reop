"""Original score for 「경로를 이탈했습니다」: 144 BPM, one motif (the navigator's falling third, E–C), a different band for every style.
python score.py [scene …] → out/music/<scene>.wav (stereo float, scene length + 1.5 s tail). Times inside a cue are beats (10 frames each)."""
import os, sys, json, numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt, lfilter
HERE = os.path.dirname(os.path.abspath(__file__)); LIB = os.environ.get('LIB', os.path.expanduser('~/lemo-opuscar')); sys.path[:0] = [LIB, HERE]
from core.audio import sampler as S
from core.audio.sfx import SR, bp, lp, hp, norm, env_exp, t_
B = 10 / 24; TAU = 2 * np.pi; TL = json.load(open(HERE + '/timeline.json')); WORDS = {k: v['words'] for k, v in json.load(open(HERE + '/../voices/meta.json')).items()}; SC = {s['name']: s for s in TL['scenes']}; OUT = os.path.join(HERE, '..', 'out', 'music')

class Cue:
    def __init__(c, name, tail=1.5, seed=7):
        c.s = SC[name]; c.name = name; c.len = c.s['len']; c.beats = c.len / B; c.buf = np.zeros((int((c.len + tail) * SR) + 1, 2)); c.r = np.random.default_rng(seed); c.sw = .5; S.seed(seed)
    def at(c, key): return (c.s['m'][key] if key in c.s['m'] else c.s['L'][key]['t']) / B          # landmark or line start, in beats
    def end(c, line): return c.s['L'][line]['e'] / B
    def word(c, line, key):
        L = c.s['L'][line]; return next((L['t'] + w[1]) / B for w in WORDS[line] if key in w[0])
    def put(c, beat, x, gain=1., pan=0., hum=.004):
        f = np.floor(beat); u = beat - f; u = u / .5 * c.sw if u <= .5 else c.sw + (u - .5) / .5 * (1 - c.sw)          # swing on the off-beat
        i = int(max(0, ((f + u) * B + c.r.normal(0, hum)) * SR)); x = x[:max(0, len(c.buf) - i)]
        if x.ndim == 1: a = (pan + 1) * np.pi / 4; x = np.stack([x * np.cos(a), x * np.sin(a)], 1) * 1.2
        c.buf[i:i + len(x)] += x * gain
    def n(c, beat, inst, p, d=1, vel=.7, pan=0., gain=1., **k):
        for q in (p if isinstance(p, (list, tuple)) else p.split('+') if isinstance(p, str) else [p]): c.put(beat, S.note(inst, q, d * B, float(np.clip(vel + c.r.normal(0, .035), .1, 1)), **k), gain, pan)
    def h(c, beat, inst, var=None, vel=.7, pan=0., gain=1., dur=None): c.put(beat, S.hit(inst, var, float(np.clip(vel + c.r.normal(0, .04), .1, 1)), dur), gain, pan)
    def mel(c, beat, play, notes, d=1, leg=.92, vel=.7, **k):          # "E5 C5:2 -:.5 …" note:length in beats, "-" rests, "!" accents
        for tok in notes.split():
            acc = '!' in tok; p, _, l = tok.replace('!', '').partition(':'); l = float(l or d)
            if p != '-': play(beat, p, l * leg, vel=min(1, vel + .18 * acc), **k) if callable(play) else c.n(beat, play, p, l * leg, min(1, vel + .18 * acc), **k)
            beat += l
        return beat
    def pat(c, beat, bars, steps, fn, step=.5, bar=4):                 # "x.X." drum patterns
        for b in range(bars):
            for i, q in enumerate(steps):
                if q != '.' and beat + b * bar + i * step < c.beats - 1e-6: fn(beat + b * bar + i * step, {'x': .55, 'X': .85, 'o': .35, '-': .22}[q])
    def cut(c, a, b=None, f=.012):                                     # the band stops dead from beat a to beat b
        i = int(a * B * SR); j = len(c.buf) if b is None else int(b * B * SR); n = int(f * SR); w = np.linspace(1, 0, n)[:, None]; c.buf[i:i + n] *= w[:len(c.buf[i:i + n])]; c.buf[i + n:j] = 0
    def tape(c, a, d):                                                 # tape stop: slows down to nothing over d beats
        i = int(a * B * SR); n = int(d * B * SR); u = np.linspace(0, 1, n); pos = i + np.cumsum((1 - u) ** 1.2); src = c.buf.copy(); c.buf[i:i + n] = np.stack([np.interp(pos, np.arange(len(src)), src[:, k]) for k in (0, 1)], 1) * (1 - u[:, None] ** 4); c.buf[i + n:] = 0

# —— synthesised voices ——
hz = lambda p: S.hz(p)
def adsr(n, a, d, s, r): t = np.arange(n) / SR; T = n / SR; e = np.minimum(1, t / max(a, 1e-4)) * (s + (1 - s) * np.exp(-np.maximum(0, t - a) / d)); return e * np.clip((T - t) / r, 0, 1)
def toy(p, d=1, vel=.7):                      # toy piano: struck rods, clunky key
    f = hz(p); t = t_(1.3); y = sum(a * np.sin(TAU * f * k * t) * np.exp(-t / u) for k, a, u in ((1, 1, .42), (2.01, .35, .2), (3.9, .42, .09), (6.7, .2, .04))); y += norm(bp(np.random.default_rng(int(f)).standard_normal(len(t)), 900, 3800) * np.exp(-t / .006)) * .28; return y * vel * .42 * np.minimum(1, t / .0015)
def pulse(p, d, duty=.25, vel=.6, vib=0, a=.002, dec=.25, sus=.55, slide=0):
    n = int(d * SR); t = np.arange(n) / SR; f = hz(p) * 2 ** ((slide * np.exp(-t / .03) + vib * np.sin(TAU * 6 * t) * np.clip((t - .12) / .1, 0, 1)) / 12); ph = np.cumsum(f) / SR % 1; e = adsr(n, a, dec, sus, .01); return (np.where(ph < duty, 1., -1.) - (2 * duty - 1)) * np.round(e * 15) / 15 * vel * .3
def tri(p, d, vel=.8): n = int(d * SR); t = np.arange(n) / SR; y = np.abs((hz(p) * t % 1) * 4 - 2) - 1; return np.round(y * 7.5) / 7.5 * adsr(n, .002, 9, 1, .012) * vel * .5
def noise8(d, tau, r, vel=.5, seed=3): n = int(d * SR); q = np.random.default_rng(seed).choice([-1., 1.], n // r + 2); return np.repeat(q, r)[:n] * np.round(np.exp(-np.arange(n) / SR / tau) * 15) / 15 * vel * .4
def kick8(vel=.8): t = t_(.16); return np.sign(np.sin(TAU * np.cumsum(45 + 190 * np.exp(-t * 38)) / SR)) * np.exp(-t / .055) * vel * .45
def saws(p, d, vel=.7, cut=(700, 5200), tau=.18, a=.008, det=.09, r=.04):   # synth brass
    n = int(d * SR); t = np.arange(n) / SR; f = hz(p); y = sum(2 * ((f * 2 ** (k * det / 12) * t + k * .37) % 1) - 1 for k in (-1, 0, 1)) / 3; lo, hi = lp(y, cut[0]), lp(y, cut[1]); e = np.exp(-t / tau); return (lo * (1 - e) + hi * e) * adsr(n, a, .3, .75, r) * vel * .55
def sub(p, d, vel=.8): n = int(d * SR); t = np.arange(n) / SR; f = hz(p); return np.tanh(1.5 * np.sin(TAU * f * t) + .3 * np.sin(2 * TAU * f * t)) * adsr(n, .006, .5, .7, .03) * vel * .6
def kick(vel=.9, f=47, d=.34): t = t_(d); return (np.sin(TAU * np.cumsum(f + 170 * np.exp(-t * 45)) / SR) * np.exp(-t / .12) + .12 * hp(np.random.default_rng(1).standard_normal(len(t)), 3000) * np.exp(-t / .004)) * vel * .9
def hat(vel=.5, tau=.022, seed=5): t = t_(tau * 7); return hp(np.random.default_rng(seed).standard_normal(len(t)), 7500) * np.exp(-t / tau) * vel * .35
def brush(d=.22, vel=.5, seed=9): n = int(d * SR); u = np.linspace(0, 1, n); return bp(np.random.default_rng(seed).standard_normal(n), 1800, 7000) * np.sin(np.pi * u) ** 1.4 * vel * .22
def tap(vel=.5, seed=11): t = t_(.12); return (bp(np.random.default_rng(seed).standard_normal(len(t)), 900, 6000) * np.exp(-t / .022) + .4 * np.sin(TAU * 190 * t) * np.exp(-t / .03)) * vel * .5
def bell(p, d=2.2, vel=.6): t = t_(d); f = hz(p); return sum(a * np.sin(TAU * f * k * t) * np.exp(-t / u) for k, a, u in ((1, 1, .7), (2, .3, .3), (3.01, .15, .12))) * np.minimum(1, t / .003) * vel * .35
def snap(vel=.6): t = t_(.07); return bp(np.random.default_rng(21).standard_normal(len(t)), 1500, 3600) * (np.exp(-t / .006) + .4 * np.exp(-np.abs(t - .012) / .004)) * vel * .8

def brick(c):                                 # a toy-box band
    T = lambda b, p, d, vel, **k: c.put(b, toy(p, d, vel), **k)
    c.mel(0, T, 'E5! C5 E5:.5 F5:.5 G5 D5! B4 D5:.5 E5:.5 F5:.5', vel=.62)
    uk = {'C': 'G4+C4+E4+C5', 'G': 'G4+D4+F4+B4'}
    for b, k in ((1, 'C'), (3, 'C'), (5, 'G'), (7, 'G')): c.n(b, 'ukulele', uk[k], .8, .5, .3, .7); c.h(b, 'claps', 'solo', .4, -.25, .3)
    for b, p in ((0, 'C2'), (2, 'G2'), (4, 'D2'), (6, 'G2')): c.n(b, 'contrabass_pizz', p, .9, .7, -.1, 1.1)
    c.pat(0, 2, '-o-o-o-o', lambda b, v: b < 7 and c.h(b, 'world_perc', 'egg_shaker_soft', v, .4, .5))
    a = c.at('shadow'); g = c.at('cutB'); c.n(a, 'cellos', 'F#2+C3', g - a, .5, 0, .6, attack=.25); c.h(a, 'timpani', None, .3, 0, .4, (g - a) * B)
    c.n(g, 'tuba_stac', 'C2', .5, .9, -.1, .9); c.n(g, 'trombone_stac', 'F#2', .5, .8, .2, .7); c.cut(g + .9)
    p = c.at('pop'); [c.n(g + 1 + i * .125, 'violins_pizz', 59 + i, .2, .4 + i * .04, .2, .6) for i in range(int((p - g - 1) / .125))]
    [T(p, q, 1, .7, pan=.1) for q in ('C5', 'E5', 'A5', 'D6')]; c.n(p, 'ukulele', 'G4+C4+E4+A4', 1, .8, .3, .8); c.h(p, 'claps', 'group', .7, 0, .5)
    d = c.at('drop'); k = c.mel(p + .5, 'contrabass_pizz', 'C2:.5 E2:.5 G2:.5 A2:.5 Bb2:.5 B2:.5', vel=.65, pan=-.1); [c.n(p + 1 + i, 'xylophone', q, .3, .5, .25, .5) for i, q in enumerate(('G5', 'A5')) if p + 1 + i < d - .3]
    [c.n(d - 1.5 + i * .125, 'flute_stac', q, .15, .5, .3, .55) for i, q in enumerate((72, 74, 76, 77, 79, 81, 83, 84, 86, 88, 89))]
    c.cut(d); c.n(d, 'tuba_stac', 'C2', .6, 1, 0, 1); c.h(d, 'clash', 'short', .6, .2, .35)
    go = c.at('go'); c.mel(d + 1, 'bassoon_stac', 'C3:.5 G2:.5 C3:.5 G2:.5', vel=.6, pan=.1, gain=.6); c.mel(go, 'trumpet_stac', 'G4:.25 C5:.25 E5:.25 G5:.25', vel=.7, pan=.2, gain=.6); c.h(go, 'snare', 'roll', .4, -.1, .4, .4)
    c.cut(c.at('a4') - .12)                    # silence for 「경로를 이탈했습니다」
    e = c.at('cutE') + .1; c.mel(e, 'bassoon_stac', 'C3 G2 Eb3 G2', vel=.62, pan=.1, gain=.62); L = c.at('launch')
    for i in range(int((c.beats - L) * 4)): c.h(L + i * .25, 'drum_kit', 'snare_1' if i % 4 < 3 else 'tom_1', .35 + .6 * i / ((c.beats - L) * 4), -.1, .75)
    c.n(L, 'trombone', 'G2', c.beats - L, .75, .2, .55); c.n(L, 'violins_trem', 'G4+B4+F5', c.beats - L, .7, -.2, .4, attack=.3); c.cut(c.beats - .02)
    return S.room(c.buf, .3, .12)

def big(c, b, notes, d, vel=.9, gain=1.):      # big-band hit: trumpets, trombones, tuba, kit
    for inst, p, pan in notes: c.n(b, inst + ('_stac' if d < .7 and inst in ('trumpet', 'trombone', 'tuba') else ''), p, d, vel, pan, .62 * gain)
    c.h(b, 'drum_kit', 'crash_left', .7, .4, .42 * gain, 1.7); c.h(b, 'drum_kit', 'kick_drum_left', .95, 0, 1.5 * gain); c.h(b, 'drum_kit', 'snare_1', .8, -.05, .9 * gain)
def spy(c):                                    # title: big-band spy jazz, C minor
    c.sw = .62; big(c, 0, [('trumpet', 'Eb5+G5+B5', .25), ('trombone', 'G3+D4', -.25), ('tuba', 'C2', 0)], .45); big(c, 2, [('trumpet', 'D5+F5+Ab5', .25), ('trombone', 'F3+B3', -.25), ('tuba', 'G2', 0)], .45); big(c, 6, [('trumpet', 'Eb5+A5+D6', .25), ('trombone', 'G3+C4+Eb4', -.25), ('tuba', 'C2', 0)], 2.2, .95)
    c.mel(0, 'jazz_bass', 'C2 Eb2 F2 F#2 G2 Bb2 C2 Eb2 F2 F#2 G2 B2', vel=.8, gain=1.1); c.mel(0, 'contrabass_pizz', 'C2 Eb2 F2 F#2 G2 Bb2 C2 Eb2 F2 F#2 G2 B2', vel=.7, gain=.6)
    c.pat(0, 3, 'x.xxx.xx', lambda b, v: c.h(b, 'drum_kit', 'ride_left', v, .35, .8, .5)); c.pat(0, 3, '..o...o.', lambda b, v: c.h(b, 'hihat', 'pedal', .5, -.3, .5))
    c.pat(0, 3, 'x-oxX-oXx-oxX-Xo', lambda b, v: c.h(b, 'world_perc', 'bongo_high' if int(b * 4) % 4 in (0, 3) else 'bongo_low_low_velocity', v, -.45, 1.0), .25)
    G = dict(vel=.7, pan=.35, gain=.8); c.mel(2.5, 'electric_guitar', 'Eb4:.5 C4 Eb4:.5 F4:.5 F#4:.5', **G); c.mel(7, 'electric_guitar', 'Eb4 C4 Eb4:.5 F4:.5 F#4:.5 G4:1', **G); c.mel(8.5, 'tenor_sax_stac', 'G4:.5 Ab4:.5 G4:.5 F#4:.5 G4!', vel=.75, pan=-.3, gain=.62)
    c.cut(c.beats - .55); return S.room(c.buf, .5, .16)

def pixel(c):                                  # chiptune battle, A minor
    N = lambda b, p, d, vel=.5, duty=.25, pan=0., gain=1., **k: c.put(b, pulse(p, d * B, duty, vel, **k), gain, pan, 0); slam = c.at('slam'); tr = c.at('truck'); fl = c.at('flash')
    [N(.25 + i * .125, 81 - i, .12, .5, .5, .2) for i in range(12)]
    ch = [('A2', (57, 60, 64, 69)), ('F2', (57, 60, 65, 69)), ('D2', (57, 62, 65, 69)), ('E2', (56, 59, 64, 68)), ('A2', (57, 60, 64, 69)), ('F2', (57, 60, 65, 69)), ('E2', (56, 62, 64, 68))]; b0 = 2
    for i, (r, cs) in enumerate(ch):
        for q in range(8):
            b = b0 + i * 4 + q * .5
            if b < slam: c.put(b, tri(S.midi(r) + (12 if q % 2 else 0), .4 * B, .9), .95, 0, 0)
        for q in range(16):
            b = b0 + i * 4 + q * .25
            if b < slam: N(b, cs[(q * 3) % 4] + 12 * (q % 8 > 5), .22, .3, .125, .45 * (-1) ** q, .55, dec=.05, sus=.2)
        for q, (k, s, hh) in enumerate(zip('x..x.x..', '..x...x.', 'xxxxxxxx')):
            b = b0 + i * 4 + q * .5
            if b < slam: k == 'x' and c.put(b, kick8(), 1.05, 0, 0); s == 'x' and c.put(b, noise8(.16, .05, 9, .8), .8, .1, 0); c.put(b, noise8(.05, .012, 3, .4), .45, .3, 0)
    M = lambda b, p, d, vel=.55, **k: b < slam and N(b, p, d, vel, .5, -.15, .8, vib=.25, dec=.4, sus=.6); c.mel(b0, M, 'E5:.5 C5:.5 E5 A5 G5:.5 E5:.5 F5:.5 C5:.5 F5 A5:1.5 -:.5 F5:.5 D5:.5 F5 A5 G5:.5 F5:.5 E5:.5 G#5:.5 B5:1 E5:1 -:1 E5:.5 C5:.5 E5 A5 C6 B5:.5 A5:.5 F5 A5 G#5:2 B5:2', vel=.55)
    c.cut(slam); k = c.at('c7'); steps = [c.word('c7', w) for w in ('삼', '이', '일')]
    for i, b in enumerate(steps):               # the countdown winds up
        nx = steps[i + 1] if i < 2 else tr; m = int((nx - b) / .125); [N(b + q * .125, 45 + i * 5 + (12 if q % 2 else 0) + (q // 4), .11, .34 + .05 * i, .5, .3 * (-1) ** q, .7) for q in range(m)]; [c.put(b + q * .25, noise8(.05, .02, 8 - 2 * i, .35 + .12 * i), .6, 0, 0) for q in range(m // 2)]
    for q in range(int((fl - .75 - tr) / .125)): N(tr + q * .125, [57, 60, 64, 69, 72, 76, 81, 84][q % 8] + q // 8, .12, .5, .25, .3 * (-1) ** q, .8); q % 4 == 0 and c.put(tr + q * .125, kick8(), 1, 0, 0); q % 4 == 2 and c.put(tr + q * .125, noise8(.12, .04, 8, .7), .7, 0, 0)
    c.cut(fl - .72); [N(fl + .75 + i * .5, p, .9, .5, .5, .2, .55, dec=.3, sus=.1) for i, p in enumerate(('E6', 'C6'))]
    e = c.end('c8') - .1; [N(e + i * .5, p, .48 if i < 3 else .9, .5, .5, 0, .8, slide=.8, vib=.4 * (i == 3), dec=.6, sus=.6) for i, p in enumerate(('Eb4', 'D4', 'Db4', 'C4')) if e + i * .5 < c.beats]; c.cut(c.beats - .02)
    y = np.stack([lp(c.buf[:, 0], 9500), lp(c.buf[:, 1], 9500)], 1); return y

VC = {'Dm9': 'F4+A4+C5+E5', 'G13': 'F4+A4+B4+E5', 'Cmaj9': 'E4+G4+B4+D5', 'A7': 'G4+Bb4+C#5+E5', 'Em7': 'G4+B4+D5', 'F7': 'Eb4+A4+C5+F5', 'G7': 'F4+B4+D5+G5', 'Fmaj7': 'E4+A4+C5', 'Am7': 'G4+C5+E5'}
def jazz(c, a, b, bass, chords, lead=True):    # bass + brushes + vibraphone comp from beat a to b
    bs = bass.split(); k = a; i = 0
    while k < b - 1e-6:
        c.n(k, 'contrabass_pizz', bs[i % len(bs)], .92, .7, -.05, .8); d = int(round(k - a)) % 4; c.put(k, brush(.3, .55, i + 3) if d % 2 == 0 else tap(.5, i + 5), 1., .2 * (-1) ** i); k + .5 < b and d % 2 == 1 and c.put(k + .5, tap(.28, i + 9), 1., .1); c.h(k, 'drum_kit', 'ride_right', .32 + .12 * (d % 2), .4, .5, .6); d % 2 == 1 and k + .5 < b and c.h(k + .5, 'drum_kit', 'ride_right', .28, .4, .5, .5); d % 2 == 1 and c.h(k, 'hihat', 'pedal', .4, -.35, .35); k += 1; i += 1
    k = a
    for nm, l in chords:
        for o in ((.5, 1.0) if l > 2 else (.5,)): k + o < b and c.n(k + o, 'vibraphone', VC[nm], .55, .42, .3, .34)
        l > 3 and k + 2.5 < b and c.n(k + 2.5, 'vibraphone', VC[nm], .8, .36, .3, .3); k += l
def mid(c):                                    # cool cartoon jazz
    c.sw = .64; car, gas, boil, stage, sch, tea, gr, ir = (c.at(k) for k in ('car', 'gas', 'boil', 'stage', 'school', 'teach', 'graph', 'iris'))
    c.mel(.5, 'vibraphone', 'E5:.5! C5 -:.5 D5:.5 E5:.5 G5! E5', vel=.6, pan=.25, gain=.6); [c.put(b, snap(.6), .8, -.2) for b in (1, 3, 5)]; c.mel(3.5, 'contrabass_pizz', 'G2:.5 A2 B2', vel=.7, gain=1.1)
    jazz(c, car, gas, 'D2 F2 A2 Ab2 G2 F2 D2 B1 C2 E2 A2 Ab2', [('Dm9', 4), ('G13', 4), ('Cmaj9', 4)]); c.mel(car + 4.5, 'flute', 'E5:.5! C5 D5:.5 G4:1.5', vel=.5, pan=-.3, gain=.42)
    # free money: the band doubles up
    n = int(round(boil - gas))
    for i in range(n): c.n(gas + i, 'contrabass_pizz', ['F2', 'A2', 'C3', 'G2', 'B2', 'D3', 'A2'][i % 7], .5, .85, 0, .85); c.h(gas + i, 'drum_kit', 'kick_drum_left' if i % 2 == 0 else 'snare_1', .7, 0, .9); [c.h(gas + i + o, 'drum_kit', 'ride_left', .5, .35, .7, .5) for o in (0, .5)]; c.h(gas + i + .5, 'tambourine', None, .5, -.4, .45)
    for i, (b, p, q) in enumerate(((1, 'A4+C5+Eb5', 'F3+Eb4'), (2.5, 'A4+C5+F5', 'F3+Eb4'), (4, 'B4+D5+F5', 'G3+F4'), (5, 'B4+D5+G5', 'G3+F4'))): gas + b < boil and (c.n(gas + b, 'trumpet_stac', p, .45, .8, .3, .42), c.n(gas + b, 'trombone_stac', q, .45, .8, -.3, .42))
    [c.n(boil - 1.5 + i * .25, 'clarinet_stac', 67 + 2 * i, .22, .6, -.2, .5) for i in range(6)]
    # prices boil: everything creeps up by semitones
    m = int(round(stage - boil))
    for i in range(m): p = 36 + i // 2 + (i // 2) * (i > 5); c.n(boil + i, 'contrabass_pizz', p + 12 * (i % 2), .5, .8, 0, .85); c.n(boil + i, 'vibraphone', [p + 24, p + 28, p + 34], .4, .4 + .04 * i, .3, .32); [c.h(boil + i + o, 'hihat', 'closed', .35 + .05 * i, .3, .5) for o in ((0, .5) if i < m - 3 else (0, .25, .5, .75))]
    c.n(boil, 'violins_trem', 'G4+Bb4', (stage - boil) / 2, .5, -.2, .32, attack=.4); c.n(boil + (stage - boil) / 2, 'violins_trem', 'B4+D5+F5', (stage - boil) / 2, .75, -.2, .36, attack=.2); c.cut(stage - .1, stage)
    # campaign stage: a pompous little march, then nobody believes it
    d6 = c.at('d6'); c.sw = .5; c.mel(stage, 'trumpet_stac', 'G4:.5 C5:.25 C5:.25 E5:.5 C5:.5 G5!', vel=.85, pan=.2, gain=.55); c.mel(stage + 2, 'trumpet', 'G5:1.2', vel=.75, pan=.2, gain=.4)
    for i in range(int(d6 - stage)): c.n(stage + i, 'tuba_stac', 'C2' if i % 2 == 0 else 'G2', .4, .8, 0, .8); c.n(stage + i + .5, 'trombone_stac', 'E3+G3+C4', .3, .6, -.25, .34); c.h(stage + i, 'snare', 'on', .5, -.1, .45); c.h(stage + i + .5, 'snare', 'on', .35, -.1, .4); c.h(stage + i + .75, 'snare', 'on', .35, -.1, .4); i % 2 == 0 and c.h(stage + i, 'bass_drum', None, .7, 0, .6, .6)
    c.cut(d6 - .25, sch); c.sw = .64
    # the instructor's brake
    jazz(c, sch, tea, 'D2 F2 A2 D3 G2 D2 F2 G2 E2 G2 A2', [('Dm9', 4), ('G13', 4), ('Em7', 2)]); c.mel(sch, 'vibraphone', 'A5:.5! F5 E5:.5 D5:1', vel=.6, pan=.25, gain=.55)
    jazz(c, tea, gr, 'C2 E2 G2 B2 A2 G2 E2 C#2 D2 F2 G2 G1', [('Cmaj9', 4), ('A7', 4), ('G13', 3)]); w = c.word('d8', '그게'); c.mel(tea + .5, 'flute', 'G5:.5! E5 C5:.5 D5:.5 E5:1', vel=.5, pan=-.3, gain=.4); c.n(w, 'vibraphone', 'C5+E5+G5+C6', 2, .75, .2, .4)
    jazz(c, gr, ir, 'C3 B2 A2 G2 F2 E2 D2 G2 C2', [('Cmaj9', 1), ('Em7', 1), ('Am7', 2), ('Fmaj7', 2), ('Dm9', 1), ('G13', 2)]); c.mel(gr + 5, 'flute', 'E5 D5 C5:.5 B4:.5 A4:.5 B4:.5', vel=.45, pan=-.3, gain=.36)
    c.cut(ir - .05, ir); c.n(ir, 'contrabass_pizz', 'C2', 2, .8, 0, 1.3); c.n(ir, 'vibraphone', 'E4+G4+B4+D5', 2.5, .55, .2, .4); c.mel(ir + .5, 'vibraphone', 'E6:.5! C6:1.5', vel=.65, pan=.3, gain=.6); return S.room(c.buf, .42, .15)

def hose(c):                                   # 1930s two-step on an old print
    ch, sg, st, ir = (c.at(k) for k in ('chair', 'sign', 'storm', 'iris')); K = {'C': ('C2', 'G2', 'E3+G3+C4'), 'A': ('A2', 'E2', 'E3+G3+C#4'), 'D': ('D2', 'A2', 'F#3+A3+C4'), 'G': ('G2', 'D2', 'F3+G3+B3')}
    def oom(a, b, prog):
        k = a; i = 0
        while k < b - 1e-6:
            r, f, q = K[prog[min(len(prog) - 1, i // 2)]]; c.n(k, 'tuba_stac', r if i % 2 == 0 else f, .45, .75, -.15, .8); c.n(k, 'upright', r if i % 2 == 0 else f, .5, .6, -.2, .55); k + .5 < b and (c.n(k + .5, 'upright', q, .35, .55, -.1, .5), c.h(k + .5, 'woodblock', 'b' if i % 2 else 'c', .4, .4, .3), c.put(k + .5, brush(.14, .5, i), .8, .3)); k += 1; i += 1
    lead = lambda a, s: (c.mel(a, 'clarinet', s, vel=.72, pan=.15, gain=.62), c.mel(a, 'upright', s, vel=.66, pan=.1, gain=.42))
    c.n(0, 'upright', 'G4+B4+F5', .4, .7, 0, .5); oom(.5, ch, 'CCAAD'); lead(.5, 'E5:.5! C5:.5 E5 C5:.5 D5:.5 E5:.5 G5:1 A5:.5! E5:.5 C#5:.5 E5 A5')
    c.n(ch, 'trombone_stac', 'D3+F#3', .4, .9, -.3, .5); oom(ch, sg, 'DDGG'); lead(ch + .5, 'F#5:.5 D5:.5 F#5:1! D5:.5 A5:.5 F#5:.5 G5:.5! F5:.5 D5:.5 B4:.5')
    oom(sg, st, 'CCADG'); lead(sg, 'E5:.5! C5:.5 E5:.5 G5:1! E5:.5 C5:.5 A5:1! G5:.5 F#5:.5 A5:.5 G5:.5 F5:.5 D5:.5'); c.cut(st - .05, st)
    y = c.word('e4', '천구백구십칠'); d = y - st; c.n(st, 'violins_trem', 'B4+D5+F5+Ab5', d, .7, .2, .42, attack=.1); c.n(st, 'cellos', 'B2+F3', d, .6, -.2, .5, attack=.2); c.h(st, 'timpani', None, .5, 0, .6, 2.); [c.n(st + 1 + i * .5, 'upright', [38 + i, 44 + i], .5, .5, -.3, .5) for i in range(int((d - 1) * 2))]; c.n(st + 1.5, 'clarinet', 'F5', 1.2, .55, .3, .4, attack=.15)
    c.cut(y - .12, y); c.mel(y, 'trumpet_stac', 'G4:.25 C5:.25 E5:.25 G5:.25 C6!:1', vel=.85, pan=.2, gain=.55); c.n(y + 1, 'trumpet', 'E5+G5+C6', 1.4, .75, .2, .36); oom(y, ir, 'CGCGCC'); lead(y + 2, 'E5:.5 C5:.5 D5:.5 E5:.5 G5:1')
    c.cut(ir - .04, ir); tag = 'C5:.5 G4:.25 G4:.25 A4:.5 G4:.5 B4:.5 C5!:.5'; lead(ir, tag); c.mel(ir, 'tuba_stac', 'C2:.5 -:.5 F2:.5 C2:.5 G2:.5 C2!:.5', vel=.85, gain=.85); c.h(ir + 2.5, 'clash', 'short', .6, .2, .4)
    y = S.room(c.buf, .3, .1).mean(1); y = bp(y, 230, 4200, 2); t = np.arange(len(y)) / SR; pos = np.arange(len(y)) + 26 * np.sin(TAU * .75 * t) + 5 * np.sin(TAU * 5.3 * t); y = np.interp(pos, np.arange(len(y)), y); y = np.tanh(y * 3.2) / 2.2; r = np.random.default_rng(4); ck = np.zeros(len(y)); ck[r.integers(0, len(y), int(len(y) / SR * 22))] = r.uniform(-1, 1, int(len(y) / SR * 22)) * .5; ck = lp(ck, 6000) + bp(r.standard_normal(len(y)), 1500, 6000) * .004
    i = int(c.len * SR); ck[i:] *= 0; return np.stack([y, y], 1) * 1.1 + ck[:, None] * .5

def bossa(c, a, b, prog, shift=0):
    k = a
    for (root, fifth, q), l in prog:
        for o, p, v in ((0, root, .7), (1.5, fifth, .5), (2, fifth, .62), (3.5, root, .5)): o < l and k + o < b and c.n(k + o, 'guitar_nylon', p, .9, v, -.15, .95)
        for o in (.5, 1, 2.5, 3): o < l and k + o < b and c.n(k + o, 'guitar_nylon', q, .42, .5 + .08 * (o == 1), -.15, .6)
        k += l
    k = a; i = 0
    while k < b - 1e-6: c.h(k, 'shaker', 'down' if i % 2 == 0 else 'up', .5 if i % 2 == 0 else .3, .35, .5); i % 8 in (0, 3, 6) and c.h(k, 'claves', None, .35, -.4, .22); k += .5; i += 1
def silk(c):                                   # two lazy travel posters
    mt = c.at('mt'); bossa(c, 0, mt, [(('C3', 'G2', 'E3+B3+D4'), 4), (('A2', 'E2', 'G3+C4+E4'), 4), (('G2', 'D3', 'F3+B3+E4'), 2)]); c.mel(0, 'flute', '-:.5 E5! C5:1.5 D5:.5 G4:1.5 -:.5 C5:.5 E5:.5 A5:1.5 G5:.5 D5', vel=.55, pan=.25, gain=.5); c.n(0, 'vibraphone', 'E5+B5', 2, .35, .4, .25)
    [c.n(mt - .75 + i * .09, 'harp', p, 1.5, .5, .3 - i * .08, .5) for i, p in enumerate((63, 67, 70, 74, 75, 79, 82, 86, 87))]
    bossa(c, mt, c.beats, [(('Eb3', 'Bb2', 'G3+D4+F4'), 4), (('C3', 'G2', 'Eb3+Bb3+D4'), 4), (('F2', 'C3', 'Ab3+C4+Eb4'), 2), (('Bb2', 'F2', 'Ab3+D4+G4'), 2)]); c.mel(mt, 'ocarina', '-:.5 G5! Eb5:1.5 F5:.5 Bb4:1.5 -:.5 C5:.5 Eb5:.5 G5:1.5 F5:.5 Eb5:1 D5', vel=.6, pan=-.25, gain=.45); c.cut(c.beats - .3, None, .1); return S.room(c.buf, .5, .16)

def quiz(c):                                   # quiz-show pop
    r, x, tn = (c.at(k) for k in ('roll', 'x', 'turn')); G = [('F2', 'A4+C5+F5'), ('F2', 'A4+C5+F5'), ('Db2', 'Ab4+Db5+F5'), ('Eb2', 'Bb4+Eb5+G5')]
    def groove(a, b, vel, chords, light=False):
        k = a; i = 0
        while k < b - 1e-6:
            bs, q = chords[int((k - a) // 2) % len(chords)]
            if i % 2 == 0: c.put(k, kick(.75 * vel), 1, 0, 0)
            if i % 4 == 2: c.h(k, 'claps', 'group' if not light else 'solo', .75, 0, .6 * vel); not light and c.h(k, 'drum_kit', 'snare_2', .6, 0, .5 * vel)
            c.put(k, sub(bs, .2, .75) if i % 2 else sub(S.midi(bs) + 12, .13, .5), .8 * vel, 0, 0); c.put(k + (.25 if k + .25 < b else 0), hat(.5), .7 * vel, .3, 0)
            if i % 8 in (0, 3, 6): [(c.put(k, saws(p, .17, .5), .62 * vel, .35 * (j - 1), 0) if not light else c.n(k, 'marimba', p, .3, .5, .3 * (j - 1), .42)) for j, p in enumerate(q.split('+'))]
            k += .5; i += 1
    groove(0, r, 1., G); c.mel(.5, lambda b, p, d, vel, **k: c.put(b, saws(p, d * B, vel, (900, 7000)), .5, .1, 0), 'A5:.5! F5:.5 A5:.5 C6!:1.5 Bb5:.5 G5:.5', vel=.6)
    c.cut(r); c.n(r, 'timpani', 'C3', x - r, .6, 0, .5); [c.put(r + i * .25, saws(48 + i, .1, .3, (400, 1800)), .5, 0, 0) for i in range(int((x - r) * 4))]; c.cut(x - .04)
    g3 = c.at('g3'); c.mel(g3 - .3, 'contrabass_pizz', 'F2:.75 C2:.75 F2:.75 C2:.75', vel=.6, gain=.9)
    c.cut(tn - .05); groove(tn, c.beats, .7, [('Bb1', 'F4+Bb4+D5'), ('F2', 'F4+A4+C5'), ('Eb2', 'G4+Bb4+Eb5'), ('F2', 'A4+C5+Eb5')], True); w = c.word('g4', '누가') - .22 / B; [c.put(w, saws(p, .5, .6), .55, .2 * (i - 1), 0) for i, p in enumerate(('Bb3', 'D4', 'F4', 'Bb4'))]; c.cut(c.beats - .2, None, .05); return S.room(c.buf, .22, .08)

def xray(c):                                   # the scanner: almost no music, a drone and a pulse
    st, fi, al = (c.at(k) for k in ('stop', 'find', 'alarm')); t = np.arange(int(c.len * SR)) / SR
    def drone(a, b, f, g): i, j = int(a * B * SR), int(b * B * SR); u = t[:j - i]; y = sum(np.sin(TAU * q * u + k) for k, q in enumerate((f, f * 1.003, f * 1.5, f * 2.01))) / 4 + .25 * lp(2 * (f * 2 * u % 1) - 1, 300); y *= np.clip(u / .15, 0, 1) * np.clip((u[-1] - u) / .03, 0, 1); c.buf[i:j] += np.stack([y, y], 1) * g
    drone(0, st, 41.2, .34); drone(al, c.beats, 43.65, .4)
    for i in range(int(st)): c.put(i, bell('E6' if i % 4 == 0 else 'C6' if i % 4 == 1 else 'B5', .5, .22), .8, .5 * (-1) ** i, 0); c.put(i, kick(.4, 44), .8, 0, 0); c.put(i + .5, hat(.25), .6, -.3, 0)
    c.cut(st); c.n(fi, 'cellos_pizz', 'E2', 1, .8, 0, .9); c.n(fi + .1, 'violins_trem', 'F5+B5', al - fi - .15, .45, .3, .26, attack=.6)
    for i in range(int(c.beats - al)): c.n(al + i, 'trombone_stac', 'F2+B2', .4, .75 + .03 * i, -.2, .5); c.n(al + i, 'tuba_stac', 'F1', .4, .8, 0, .7); c.put(al + i, kick(.7, 44), .9, 0, 0); c.put(al + i + .5, hat(.4), .7, .3, 0)
    c.n(al, 'violins_trem', 'F4+B4+E5', c.beats - al, .6, .3, .34, attack=1.); c.cut(c.beats - .05); return S.room(c.buf, .6, .2)

def pop(c):                                    # sixties organ twist
    a, b, w, co = (c.at(k) for k in ('a', 'b', 'c', 'coin')); K = {'G': ('G2', 'G4+B4+D5'), 'C': ('C3', 'G4+C5+E5'), 'D': ('D3', 'A4+D5+F#5'), 'A': ('A2', 'A4+C#5+E5'), 'E': ('E3', 'G#4+B4+E5'), 'Dm': ('D3', 'A4+D5+F5')}
    def twist(s, e, prog):
        k = s; i = 0
        while k < e - 1e-6:
            r, q = K[prog[int((k - s) // 2) % len(prog)]]; m = S.midi(r); c.n(k, 'electric_bass', [m, m, m + 4, m + 7][i % 4], .45, .8, 0, 1.); i % 2 == 0 and c.h(k, 'drum_kit', 'kick_drum_left' if i % 4 == 0 else 'snare_1', .75, 0, 1.); c.h(k, 'drum_kit', 'tom_2' if i % 8 in (3, 6) else 'hi_hat_closed', .5, .25, .65); c.h(k, 'tambourine', None, .55 if i % 2 else .3, -.4, .42); i % 2 == 1 and c.n(k, 'organ', q, .3, .7, .25, .34); k += .5; i += 1
    twist(0, a, ['G', 'C', 'D']); c.mel(0, 'organ', 'B5:.5! G5:.5 B5:.5 D6:1 B5:.5 G5:.5 A5:1.5', vel=.75, pan=.1, gain=.42); twist(a, b, ['G', 'C', 'D']); c.h(a, 'drum_kit', 'crash_right', .6, .4, .35, 1.2)
    twist(b, w, ['A', 'Dm', 'E', 'A']); c.mel(b, 'electric_guitar', 'C#5:.5! A4:.5 C#5:.5 E5:1! C#5:.5 F5:1 E5:1 G#4:.5 B4:.5', vel=.7, pan=-.3, gain=.45); c.cut(w - .05)
    c.mel(w, 'electric_bass', 'A2 - E2 -', vel=.75, gain=1.); [c.put(w + i, snap(.75), .9, .25) for i in (1, 3)]; c.h(co, 'triangle', 'roll', .4, .3, .35, .7); c.cut(c.beats - .05, None, .03); return S.room(c.buf, .3, .12)

def swiss(c):                                  # grid techno
    z, zh, co = c.at('zero'), c.at('zeroHit'), c.at('cost')
    def floor(a, b, v=1.):
        for i in range(int(np.ceil((b - a) * 4 - 1e-6))):
            k = a + i * .25; i % 4 == 0 and c.put(k, kick(.95), v, 0, 0); i % 4 == 2 and c.put(k, hat(.7, .05), v * .9, .15, 0); c.put(k, hat(.28 + .14 * (i % 3 == 0), .012, i % 5), v * .8, .5 * np.sin(i), 0); i % 4 in (2, 3) and c.put(k, sub('A1' if (i // 16) % 2 == 0 else 'F1', .085, .8), v, 0, 0); i % 16 in (0, 6, 12) and [c.put(k, saws(p, .09, .4, (500, 2600), .05), v * .45, .4 * (-1) ** (i // 6), 0) for p in ('E4', 'A4', 'C5')]
    floor(0, z); [c.put(b, bell(p, 1.6, .55), .8, q, 0) for b, p, q in ((0, 'E6', -.3), (1, 'C6', .3), (4, 'E6', -.3), (5, 'C6', .3), (8, 'E6', -.3), (9, 'G6', .3), (12, 'A5', 0))]; c.cut(z)
    n = int((zh - z - .5) * 4)
    for i in range(n): c.put(z + i * .25, hat(.25 + .5 * i / n, .014, i % 7), 1., .6 * (-1) ** i, 0); i % 4 == 0 and c.put(z + i * .25, sub('A1', .3, .45), .8, 0, 0)
    t = t_((zh - z - .5) * B); u = t / t[-1]; c.put(z, hp(np.random.default_rng(2).standard_normal(len(t)), 2500) * u ** 2.4 * .09, 1, 0, 0); c.cut(zh - .5, zh); c.put(zh, sub('A0', 1.5, 1.), 1.1, 0, 0); c.put(zh, bell('E6', 2, .5), .7, -.2, 0); c.put(zh + 1, bell('C6', 2.4, .5), .7, .2, 0)
    floor(co, c.beats); [c.put(co + i * .5, saws(p, .12, .35, (600, 3000), .06), .4, .35 * (-1) ** i, 0) for i, p in enumerate(('A4', 'C5', 'E5', 'A5', 'C5', 'E5', 'A5', 'C6', 'E5', 'A5', 'C6', 'E6', 'A5', 'C6', 'E6', 'A6')) if co + i * .5 < c.beats]; c.cut(c.beats - .03); return S.room(c.buf, .25, .06)

def rewind(c):                                 # triumphant arrival, brake, silence; the tape medley is added by medley()
    k2 = c.at('k2'); br = c.at('brake'); c.mel(0, 'trumpet', 'G4:.25 C5:.25 E5:.5 G5!:1 E5:.5 G5:1.5', vel=.85, pan=.2, gain=.45); c.mel(0, 'trombone', 'C3 G3 C4:2', vel=.8, pan=-.25, gain=.45)
    for i in range(int(np.ceil(k2 * 2))): c.h(i * .5, 'snare', 'on', .6 if i % 2 == 0 else .4, -.1, .5); i % 2 == 0 and (c.n(i * .5, 'tuba_stac', 'C2' if i % 4 == 0 else 'G2', .4, .85, 0, .8), c.h(i * .5, 'bass_drum', None, .7, 0, .6, .5))
    c.h(0, 'clash', 'crash', .6, .3, .3, 1.5); c.cut(k2, None, .04); [c.n(k2 + .1 + i * .125, 'violins_trem', 72 + i, .15, .7, .2, .35) for i in range(int((br - k2) * 8))]; c.cut(br + .02, None, .02); return S.room(c.buf, .4, .12)
def medley(c, y):                              # the film's own music, scene by scene, backwards
    b = int(c.s['m']['back'] * SR); step = 5 / 24; order = ['pop', 'xray', 'quiz', 'silk', 'hose', 'mid', 'pixel', 'spy']; pick = dict(pop=5.0, xray=8.2, quiz=1.6, silk=2.2, hose=2.4, mid=8.4, pixel=3.4, spy=3.2)
    for i, k in enumerate(order):
        z, _ = sf.read(f'{OUT}/{k}.wav'); n = int(step * SR); a = int(pick[k] * SR); q = z[a:a + int(n * 1.6) + 2][::-1]; pos = np.linspace(0, len(q) - 2, n); q = np.stack([np.interp(pos, np.arange(len(q)), q[:, j]) for j in (0, 1)], 1); q *= .11 / (np.sqrt(np.mean(q ** 2)) + 1e-9); f = 240; q[:f] *= np.linspace(0, 1, f)[:, None]; q[-f:] *= np.linspace(1, 0, f)[:, None]; j = b + int(i * step * SR); y[j:j + n] += q[:max(0, len(y) - j)] * 1.0
    return y

def home(c):                                   # back at the start: one toy piano, then its friends
    T = lambda b, p, d, vel, **k: c.put(b, toy(p, d, vel), **k); a = c.at('cut2'); k5 = c.at('k5'); k6 = c.at('k6'); w = c.at('wide'); c.sw = .5
    c.mel(a, T, 'E5:1 C5:1.5 D5:.5 G4:1 C5:.5 D5:.5 E5', vel=.5); [c.n(b, 'ukulele', p, 1.4, .42, .3, .6) for b, p in ((a, 'C4'), (a + .5, 'E4'), (a + 1, 'G4'), (a + 2, 'B3'), (a + 2.5, 'D4'), (a + 3, 'G4'), (a + 4, 'A3'), (a + 4.5, 'C4'), (a + 5, 'E4'))]
    k = np.ceil(k5 * 2) / 2; e = np.floor(k6 * 2) / 2; c.mel(k, T, 'E5!:.5 C5:.5 E5:.5 F5:.5 G5:1 A5:.5 G5:.5 F5:.5 E5:.5 D5:1 G4:.5 C5:1', vel=.56); pr = [('F2', 'A3+C4+F4+A4'), ('G2', 'G4+D4+F4+B4'), ('C2', 'G4+C4+E4+C5'), ('G2', 'G4+D4+F4+B4')]; i = 0
    while k + i * .5 < e - 1e-6: b = k + i * .5; r, q = pr[(i // 4) % 4]; i % 4 == 0 and c.n(b, 'contrabass_pizz', r, .9, .7, -.1, 1.); i % 4 == 2 and (c.n(b, 'ukulele', q, .7, .55, .3, .7), c.h(b, 'claps', 'solo', .45, -.25, .35)); c.h(b, 'world_perc', 'egg_shaker_soft', .4, .4, .45); i += 1
    c.mel(k6, T, '-:.5 G5:1 E5:1 C5:1 -:.5', vel=.42); c.n(k6, 'ukulele', 'C4+E4+G4', 2.5, .4, .3, .5); [T(w + i * .5, p, 2, .42, pan=.1) for i, p in enumerate(('G4', 'C5', 'E5', 'G5')) if w + i * .5 < c.beats]; return S.room(c.buf, .35, .16)

def end(c):                                    # the title band, now in the major
    c.sw = .62; big(c, 0, [('trumpet', 'E5+G5+B5', .25), ('trombone', 'G3+D4', -.25), ('tuba', 'C2', 0)], .45); big(c, 2, [('trumpet', 'D5+F5+A5', .25), ('trombone', 'F3+B3', -.25), ('tuba', 'G2', 0)], .45)
    c.mel(0, 'jazz_bass', 'C2 E2 G2 A2 Bb2 A2 G2 E2 F2 F#2 G2 B2 C2:3', vel=.8, gain=1.1); c.pat(0, 3, 'x.xxx.xx', lambda b, v: c.h(b, 'drum_kit', 'ride_left', v, .35, .8, .5)); c.pat(0, 3, 'x-oxX-oXx-oxX-Xo', lambda b, v: c.h(b, 'world_perc', 'bongo_high' if int(b * 4) % 4 in (0, 3) else 'bongo_low_low_velocity', v, -.45, .9), .25)
    c.mel(4, 'trumpet', 'E5:1! C5:1 E5:.5 F5:.5 G5:1', vel=.8, pan=.2, gain=.55); c.mel(4, 'tenor_sax', 'C5:1 G4:1 C5:.5 D5:.5 E5:1', vel=.7, pan=-.2, gain=.45); c.mel(8, 'trumpet', 'A5:.5 G5:.5 F5:.5 E5:.5 D5:1 G5:.5 B5:.5', vel=.85, pan=.2, gain=.55); c.n(8, 'trombone', 'F3+A3+D4', 1.9, .7, -.25, .36); c.n(10, 'trombone', 'F3+B3+D4', 1.6, .75, -.25, .36)
    big(c, 12, [('trumpet', 'E5+G5+C6', .25), ('trombone', 'G3+C4+E4', -.25), ('tuba', 'C2', 0)], 2.6, .95, 1.05); T = lambda b, p, v: c.put(b, toy(p, 1, v), 1., .1); T(13, 'E6', .6); T(14, 'C6', .6); c.n(12, 'vibraphone', 'E5+G5+D6', 3, .5, .3, .3); return S.room(c.buf, .5, .16)

ALL = dict(brick=brick, spy=spy, pixel=pixel, mid=mid, hose=hose, silk=silk, quiz=quiz, xray=xray, pop=pop, swiss=swiss, rewind=rewind, home=home, end=end)
def make(k): c = Cue(k); y = np.nan_to_num(np.asarray(ALL[k](c), float))[:int((c.len + 1.5) * SR)]; sf.write(f'{OUT}/{k}.wav', y.astype(np.float32), SR, subtype='FLOAT'); r = np.sqrt(np.mean(y[:int(c.len * SR)] ** 2)); return f'{k}: {c.len:.2f} s, peak {np.abs(y).max():.2f}, rms {20 * np.log10(r + 1e-9):.1f} dB'
if __name__ == '__main__':
    from multiprocessing import Pool
    os.makedirs(OUT, exist_ok=True); ks = sys.argv[1:] or list(ALL)
    with Pool(3) as p: [print(r, flush=True) for r in p.imap_unordered(make, ks)]
    if 'rewind' in ks and all(os.path.exists(f'{OUT}/{k}.wav') for k in ALL): c = Cue('rewind'); y, _ = sf.read(f'{OUT}/rewind.wav'); sf.write(f'{OUT}/rewind.wav', medley(c, y).astype(np.float32), SR, subtype='FLOAT'); print('medley added')
