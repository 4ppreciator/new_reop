"""Original score for 「경로를 이탈했습니다」, second version: 144 BPM, C major, one toy band from the first bar to the last.
Everyone in the band is somebody in the film: toy piano = the bank, tuba and toy snare = the government, the falling third E–C = the navigator, kick, brick clicks and plucked bass = the road.
python score.py [scene …] → out/music/<scene>.wav (stereo float, scene length + 1.5 s tail). Times inside a cue are beats (10 frames each)."""
import os, sys, json, numpy as np, soundfile as sf
HERE = os.path.dirname(os.path.abspath(__file__)); LIB = os.environ.get('LIB', os.path.expanduser('~/lemo-opuscar')); sys.path[:0] = [LIB, HERE]
from core.audio import sampler as S, sfx as X
from core.audio.sfx import SR, bp, lp, hp, norm, t_
B = 10 / 24; TAU = 2 * np.pi; TL = json.load(open(HERE + '/timeline.json')); SC = {s['name']: s for s in TL['scenes']}; OUT = os.path.join(HERE, '..', 'out', 'music')

# —— synthesised members of the band ——
hz = S.hz
def adsr(n, a, d, s, r): t = np.arange(n) / SR; T = n / SR; e = np.minimum(1, t / max(a, 1e-4)) * (s + (1 - s) * np.exp(-np.maximum(0, t - a) / d)); return e * np.clip((T - t) / r, 0, 1)
def toy(p, d=1, vel=.7):                       # toy piano: struck rods, clunky key
    f = hz(p); t = t_(1.3); y = sum(a * np.sin(TAU * f * k * t) * np.exp(-t / u) for k, a, u in ((1, 1, .42), (2.01, .35, .2), (3.9, .42, .09), (6.7, .2, .04)) if f * k < 20000)
    y += norm(bp(np.random.default_rng(int(f)).standard_normal(len(t)), 900, 3800) * np.exp(-t / .006)) * .3; e = np.minimum(1, t / .0015); h = d * B; r = np.clip(1 - (t - h - .1) / .25, 0, 1); return y * e * r * vel * .42
def sub(p, d, vel=.8): n = int(d * SR); t = np.arange(n) / SR; f = hz(p); return np.tanh(1.5 * np.sin(TAU * f * t) + .3 * np.sin(2 * TAU * f * t)) * adsr(n, .006, .5, .7, .03) * vel * .6
def kick(vel=.9, f=47, d=.34): t = t_(d); return (np.sin(TAU * np.cumsum(f + 170 * np.exp(-t * 45)) / SR) * np.exp(-t / .12) + .12 * hp(np.random.default_rng(1).standard_normal(len(t)), 3000) * np.exp(-t / .004)) * vel * .9
def bell(p, d=2.2, vel=.6): t = t_(d); f = hz(p); return sum(a * np.sin(TAU * f * k * t) * np.exp(-t / u) for k, a, u in ((1, 1, .7), (2, .3, .3), (3.01, .15, .12))) * np.minimum(1, t / .003) * vel * .35
CLK = [X.click(q) for q in (1., 1.12, .9, 1.25)]; CLA = [X.clack(q) for q in (1.05, .95, 1.1)]

# —— chords: name → ukulele fingering (first chord note at or above each open string), bass root and fifth ——
QUAL = {'': (0, 4, 7), 'm': (0, 3, 7), '7': (0, 4, 7, 10), 'dim': (0, 3, 6, 9), 'sus': (0, 5, 7)}
def chord(ch): r = 'C C#D D#E F F#G G#A A#B '.find(ch[0]) // 2; k = 1; (r, k) = ((r + 1, 2) if ch[1:2] == '#' else (r - 1, 2) if ch[1:2] == 'b' else (r, 1)); r %= 12; q = QUAL[ch[k:]]; pc = {(r + i) % 12 for i in q}; return [next(m for m in range(o, o + 12) if m % 12 in pc) for o in (67, 60, 64, 69)], 36 + r, (36 + r + (7 if q[2] == 7 else 6)) - (12 if r > 5 else 0), pc
def shift(notes, k): return ' '.join(x if x[0] == '-' else S.name(S.midi(x.replace('!', '').partition(':')[0]) + k) + ('!' if '!' in x else '') + (':' + x.partition(':')[2] if ':' in x else '') for x in notes.split())
THEME, REPLY = 'E5! C5 E5:.5 F5:.5 G5 D5! B4 D5:.5 E5:.5 F5', 'C5! E5 A5:.5 G5:.5 F5:.5 E5:.5 D5 G4:.5 B4:.5 C5:2'          # 8 beats each; the first two notes are the navigator's ding–dong

# —— grooves on a grid of sixteenths, four beats long ——
KIT = {
 'walk':  dict(kick='X.......x.......', clap='....x.......x...', clk='x.-.o.-.x.-.o.-.', bass='r.......f.....a.', uke='....d.......d.u.'),
 'drive': dict(kick='X...X...X...X...', clap='....X.......X...', clk='x-o-x-o-x-o-x-oo', bass='r..r..r.f..f..a.', uke='..d...d...d...d.'),
 'think': dict(kick='x.......x.......', clap='................', clk='x.-.o.-.x.-.o.-o', bass='r.........f.....', uke='................'),
 'sneak': dict(kick='................', clap='................', clk='....x.......x.-.', bass='r...f...r...a...', uke='..m...m...m...m.'),
 'march': dict(kick='X.......X.......', snr='....X.......X.xx', clk='..-...-...-...-.', tuba='r.......f.......', uke='....d.......d...'),
 'half':  dict(kick='........-.......', clk='........o.......', bass='r...............', uke='1.2.3.4.3.2.3.4.'),
 'sea':   dict(kick='X.....x.x.....x.', clap='....x.......x...', clk='x.o.x.o.x.o.x.o.', bass='r.....f.r.....a.', uke='d...d.u...u.d.u.'),
}
VEL = {'X': .85, 'x': .58, 'o': .38, '-': .22}

class Cue:
    def __init__(c, name, tail=1.5, seed=7): c.s = SC[name]; c.name = name; c.len = c.s['len']; c.beats = round(c.len / B, 3); c.buf = np.zeros((int((c.len + tail) * SR) + 1, 2)); c.r = np.random.default_rng(seed); S.seed(seed)
    def at(c, key, i=None): v = c.s['m'][key]; return (v if i is None else v[i]) / B
    def on(c, line): return c.s['L'][line]['t'] / B
    def end(c, line): return c.s['L'][line]['e'] / B
    def put(c, beat, x, gain=1., pan=0., hum=.003):
        i = int(max(0, (beat * B + c.r.normal(0, hum)) * SR)); x = x[:max(0, len(c.buf) - i)]
        if x.ndim == 1: a = (pan + 1) * np.pi / 4; x = np.stack([x * np.cos(a), x * np.sin(a)], 1) * 1.2
        c.buf[i:i + len(x)] += x * gain
    def n(c, beat, inst, p, d=1, vel=.7, pan=0., gain=1., **k): c.put(beat, S.note(inst, p, d * B, float(np.clip(vel + c.r.normal(0, .03), .1, 1)), **k), gain, pan)
    def h(c, beat, inst, var=None, vel=.7, pan=0., gain=1., dur=None): c.put(beat, S.hit(inst, var, float(np.clip(vel + c.r.normal(0, .04), .1, 1)), dur), gain, pan)
    def mel(c, beat, play, notes, vel=.6, **k):    # "E5 C5:2 -:.5 …" note:length in beats, "-" rests, "!" accents
        for tok in notes.split():
            p, _, l = tok.replace('!', '').partition(':'); l = float(l or 1)
            if p != '-': play(beat, p, l * .92, min(1, vel + .16 * ('!' in tok)), **k)
            beat += l
        return beat
    def cut(c, a, b=None, f=.012): i = int(a * B * SR); j = len(c.buf) if b is None else int(b * B * SR); n = int(f * SR); w = np.linspace(1, 0, n)[:, None]; q = c.buf[i:i + n]; q *= w[:len(q)]; c.buf[i + n:j] = 0          # the band stops dead
    def tape(c, a, d):                             # the band is braked: slows down to nothing over d beats
        i = int(a * B * SR); n = int(d * B * SR); u = np.linspace(0, 1, n); pos = i + np.cumsum((1 - u) ** 1.2); src = c.buf.copy(); c.buf[i:i + n] = np.stack([np.interp(pos, np.arange(len(src)), src[:, k]) for k in (0, 1)], 1) * (1 - u[:, None] ** 4); c.buf[i + n:] = 0
    # the players
    def T(c, b, p, d=1, v=.6, g=1., pan=.08): c.put(b, toy(p, d, v), g, pan)
    def Bs(c, b, p, d=.9, v=.7, g=1.): c.n(b, 'contrabass_pizz', p, d, v, -.08, g); c.put(b, sub(p, min(.42, d * B * .8), v * .5), g * .8)
    def Tb(c, b, p, d=.5, v=.8, g=.85): c.n(b, 'tuba_stac' if d < 1.2 else 'tuba', p, d, v, -.18, g)
    def Uk(c, b, ch, v=.55, up=False, d=.7, g=.75): [c.n(b + i * .028, 'ukulele', p, d, v, .3, g) for i, p in enumerate(chord(ch)[0][::-1] if up else chord(ch)[0])]
    def Clk(c, b, v=.4, i=0): c.put(b, CLK[i % 4], v * .42, .45 * (-1) ** i, .002)
    def Clp(c, b, v=.6, who='solo'): c.h(b, 'claps', who, v, -.22, .55); c.put(b, CLA[int(b * 2) % 3], v * .28, -.12)
    def groove(c, a, b, prog, kind='walk', v=1., per=2., no=''):          # prog: chords, one every `per` beats
        P, prog = KIT[kind], prog.split(); N = int(round((b - a) * 4))
        for i in range(N):
            k = a + i * .25; s = i % 16; j = int(i * .25 // per); ch = prog[j % len(prog)]; u, r, f, _ = chord(ch); nx = chord(prog[(j + 1) % len(prog)])[1]; q = lambda part: '.' if part in no else P.get(part, '.' * 16)[s]
            if q('kick') != '.': c.put(k, kick(VEL[q('kick')]), v * .95, 0, .001)
            if q('clap') != '.': c.Clp(k, VEL[q('clap')] * v)
            if q('snr') != '.': c.h(k, 'snare', 'on', VEL[q('snr')] * .8, .2, .5 * v)
            if q('clk') != '.': c.Clk(k, VEL[q('clk')] * v, i)
            if q('bass') != '.': c.Bs(k, {'r': r, 'f': f, 'a': nx - 1 if nx > 36 else nx + 2}[q('bass')], .6 if q('bass') == 'a' else .95, .72 * v)
            if q('tuba') != '.': c.Tb(k, {'r': r, 'f': f}[q('tuba')], .6, .8 * v)
            z = q('uke')
            if z in 'du': c.Uk(k, ch, (.55 if z == 'd' else .42) * v, z == 'u')
            elif z == 'm': c.Uk(k, ch, .34 * v, False, .12, .6)
            elif z != '.': c.n(k, 'ukulele', u[int(z) - 1], 1.1, .46 * v, .28, .85)
    def run(c, a, b, p0, p1, step=.25, v0=.4, v1=.75, scale=(0, 2, 4, 5, 7, 9, 11), key=0, g=1.):          # toy piano run through a scale, ends just before beat b
        N = max(1, int(round((b - a) / step))); L = [m for m in range(20, 116) if (m - key) % 12 in scale]; i0, i1 = (min(range(len(L)), key=lambda i: abs(L[i] - S.midi(p))) for p in (p0, p1)); [c.T(a + i * step, L[int(round(i0 + (i1 - i0) * i / max(1, N - 1)))], step, v0 + (v1 - v0) * i / N, g) for i in range(N)]
    def fill(c, a, b, v=.7): N = int(round((b - a) * 4)); [(c.h(a + i * .25, 'snare', 'on', v * (.35 + .6 * i / N), .15, .55), c.Clk(a + i * .25, .3 + .5 * i / N, i)) for i in range(N)]
    def hit(c, b, ch, v=.9, big=False, top=None):          # everybody together
        u, r, f, _ = chord(ch); c.put(b, kick(1.), v, 0, 0); c.Tb(b, r, 1.1 if not big else 2.4, v); c.Bs(b, r, 1.6, v); c.Uk(b, ch, v * .8, d=1.8); [c.T(b, p + 12, 1.6, v * .62) for p in sorted(set(u))]; top and c.T(b, top, 2, v * .9); c.Clp(b, v, 'group')
        if big: c.h(b, 'clash', 'crash', .55 * v, .25, .3, 1.7)

# —— the scenes ——
def open_(c):                                      # Seoul on a desk: the bank's tune, then a very large hand
    m = c.at; c.mel(0, c.T, 'E5! C5 E5:.5 F5:.5 G5 D5! B4:.8', .58); c.groove(0, 6, 'C C G', 'walk')
    a, g, p, d, go = m('shadow'), m('cutB'), m('pop'), m('drop'), m('go'); c.n(a, 'tuba', 'F#2', g - a, .55, -.1, .8, attack=.2); c.h(a, 'snare', 'roll', .3, .2, .3, (g - a) * B); c.cut(g); c.Tb(g, 'C2', .5, .95, 1.); c.cut(g + .55)
    [c.T(g + .6 + i * .125, 62 + i, .2, .3 + .035 * i) for i in range(int((p - g - .6) / .125))]; [c.T(p, q, 1, .66) for q in ('C5', 'E5', 'A5', 'D6')]; c.Uk(p, 'Am', .8); c.Clp(p, .75, 'group')
    c.mel(p + .5, c.Bs, 'C2:.5 E2:.5 G2:.5 A2:.5 A#2:.5 B2:.4', .7); [c.Clk(p + .5 + i * .5, .5 + .1 * (i % 2), i) for i in range(6)]; c.run(d - .75, d, 'C6', 'A6', .125, .3, .5); c.cut(d); c.Tb(d, 'C2', .6, 1., 1.1); c.put(d, kick(1.), 1.)
    c.groove(d + .5, go, 'C C', 'march', .75, no='uke'); c.fill(go, m('a4') - .1, .8); c.run(go, m('a4') - .1, 'G4', 'G5', .125, .45, .7); c.cut(m('a4') - .1)          # and then nothing: 「경로를 이탈했습니다」
    e, L = m('cutE') + .1, m('launch'); c.mel(e, c.Tb, 'C3 G2 D#3 G2:.8', .62, g=.8); [c.Clk(e + .5 + i, .45, i) for i in range(4)]
    c.fill(L, c.beats, 1.); c.run(L, c.beats, 'G4', 'B5', .125, .4, .75); c.n(L, 'tuba', 'G2', c.beats - L, .75, -.1, .7); [c.Uk(L + i * .25, 'G7', .4 + .05 * i, i % 2 == 1, .3) for i in range(8)]

def title(c):                                      # nine letters land in nine sixteenths; two of them jump out of line
    m = c.at; a, j, t = m('let'), m('jump'), m('thud'); c.groove(0, j, 'C C', 'drive', no='bass'); [c.Bs(i * .5, 'G2' if i % 2 else 'C2', .4, .75) for i in range(int(j * 2))]; [c.T(a + i * .25, p, .5, .55 + .04 * i, 1.1) for i, p in enumerate('C5 D5 E5 G5 A5 C6 D6 E6 G6'.split())]
    c.cut(j); c.run(j + .25, j + .75, 'C6', 'G6', .125, .5, .7); c.hit(t, 'C', 1., True, 'E6'); c.groove(t, c.beats, 'C C G G7', 'drive'); [c.T(t + i, p, 1.2, .8) for i, p in enumerate(('E5', 'C5'))]; c.T(t + 1, 'C6', 1.5, .75); c.put(t + 1, kick(1.), .6)
    c.mel(t + 2, c.T, 'E5!:.5 F5:.5 G5 D5! B4 D5:.5 E5:.5 F5:.9', .72, g=1.1); c.fill(c.beats - 1, c.beats, .8)

def wall(c):                                       # three blocks, each one a whole tone higher; then one is pulled out
    m = c.at; a, b, d = (m('sh', i) for i in (0, 1, 2)); p = m('pull'); c.groove(0, 6, 'C C C', 'march', .9)
    c.groove(6, a, 'C', 'walk', .9); c.groove(a, b - .5, 'C Am', 'walk'); c.mel(a, c.T, 'E5! C5 E5:.5 G5:.5', .52); c.run(b - .5, b, 'E5', 'G#5', .125); c.groove(b, d - .5, 'D Bm', 'walk'); c.mel(b, c.T, shift('E5! C5 E5:.5 G5:.5', 2), .56); c.run(d - .5, d, 'F#5', 'A#5', .125, key=2); c.groove(d, 21, 'E C#m', 'walk'); c.mel(d, c.T, shift('E5! C5 E5:.5 G5:.5 E5', 4), .6)
    [c.hit(q, k, .6) for q, k in ((a, 'C'), (b, 'D'), (d, 'E'))]; c.cut(21, None, .08); c.mel(21, c.Tb, 'G2 G2 C3', .7); c.cut(p)
    [c.T(p + i * .125, 83 - i * 2, .15, .62 - .03 * i) for i in range(10)]; c.Tb(p + 1.5, 'C2', .7, .95, 1.); c.put(p + 1.5, kick(1.), .9)
    q = m('dig', 0); c.groove(p + 2, q, 'Am Am', 'sneak'); g = m('go'); c.fill(q, g, 1.); [c.put(q + i * .5, kick(.55 + .05 * i), 1.) for i in range(int((g - q) * 2))]; [(c.Tb(m('dig', i), k, .6, .95, 1.), c.T(m('dig', i), k2, 1, .7)) for i, (k, k2) in enumerate((('G2', 'G5'), ('A2', 'A5'), ('B2', 'B5')))]
    c.groove(g, m('crash'), 'G7', 'drive'); c.run(g, m('crash'), 'C5', 'G6', .125, .5, .85); c.cut(m('crash') + .06)          # silence, flash
    k = m('paper') + .5; c.mel(k, c.Tb, 'A#2 A2 G#2 G2:1.6', .7); [c.Uk(k + .5 + i, 'Cdim', .4, False, .15) for i in range(4)]; [c.Clk(k + i * .5, .35, i) for i in range(int((c.beats - 1.5 - k) * 2))]; c.mel(k + 5, c.Tb, 'C2:.5 -:.5 C2:.4', .75); c.fill(c.beats - 1.5, c.beats, .6); c.mel(c.beats - 1.5, c.Bs, 'G2:.5 A2:.5 B2:.5', .7)

def lesson(c):                                     # the driving school
    m = c.at; r, v, g, b, h, s, t = m('car'), m('vote'), m('gas'), m('boil'), m('hot'), m('stage'), m('turnaway'); w = m('why'); c.groove(0, r, 'Am Am F', 'think'); [(c.T(w + i * .5, p, 1, .62), c.T(w + i * .5, q, 1, .5)) for i, (p, q) in enumerate((('E5', 'A4'), ('C5', 'G4')))]; c.run(r - .5, r, 'G4', 'B4', .125)
    c.groove(r, v - .5, 'C C G G', 'walk'); c.mel(r, c.T, 'E5! C5 E5:.5 F5:.5 G5 D5! B4 D5:.4', .5); c.groove(v - .5, g, 'C C', 'march'); c.mel(v, c.T, 'G4:.5 C5:.5 E5:.5 G5:.5 E5:.5 G5:.5', .55)
    K = 'C C# D D# E F'.split(); c.groove(g, b, ' '.join(K), 'drive', per=1, no='uke'); [c.T(g + i * .25, (72, 76, 79, 84)[i % 4] + i // 4, .25, .45 + .008 * i) for i in range(int((b - g) * 4))]; [c.Uk(g + i * .5 + .25, K[min(5, i // 2)], .5) for i in range(int((b - g) * 2))]          # faster and higher, one semitone a beat
    n = int((s - b) * 4); [(c.put(b + i * .25, kick(.45 + .012 * i), .9) if i % 2 == 0 else None, c.Clk(b + i * .25, .3 + .015 * i, i), c.Bs(b + i * .25, 41 + min(6, i // 4), .3, .5) if i % 2 == 0 else None) for i in range(n)]; [c.T(b + i * .25, 77 + min(12, i // 2) + (i % 2), .2, .36 + .008 * i, .9) for i in range(n - 1)]; c.cut(s - .25, s)
    c.groove(s, t, 'G G C G', 'march'); c.mel(s, c.T, 'G4:.5 C5:.5 E5! C5:.5 E5:.5 G5!:2 E5 C5', .55); c.cut(t); c.mel(t, c.Tb, 'G2 F#2 F2:.8', .6); c.mel(t, c.T, 'G4 F#4 F4:1.4', .4); c.cut(m('school') - .5, m('school') - .02, .1)
    k, p, te, st, ind = m('school'), m('put'), m('teach'), m('stomp'), m('indep'); c.groove(k, te, 'F F C C G', 'walk'); c.mel(k + 1, c.T, 'A5:.5 G5:.5 F5:.5', .45); [c.T(p, q, 2, .6) for q in ('C5', 'E5', 'C6')]; c.mel(p + 1.5, c.T, 'G4:.5 B4:.5 C5 E5:.5 D5:.5 G4:.5 D5:.5', .45)
    c.groove(te, st, 'Am Am', 'think'); [c.h(te + i, 'woodblock', 'a' if i % 2 else 'b', .45, .3, .4) for i in range(4)]; c.tape(st, .55); c.cut(st + .55); c.hit(ind, 'C', .75, False, 'E6'); c.T(ind + 1, 'C6', 2, .7); c.groove(ind + 1, m('graph'), 'C F', 'walk', .9)
    G, l = m('graph'), m('low'); c.groove(G, l, 'Am F C G', 'drive', .85, no='uke clap'); T1 = m('tilt') - .35 / B; [c.T(T1 + i * (l - T1) / 15, 96 - round(i * 24 / 15), .5, .5) for i in range(16)]; c.hit(l, 'C', .6); c.groove(l, c.beats, 'C G', 'walk'); c.mel(l + 1, c.T, 'E5:.5 D5:.5 C5 -:1', .5); c.fill(c.beats - 1, c.beats, .5)

def past(c):                                       # an old photograph, in A minor
    m = c.at; b, ch, si, sg, fl, st, bl, y = (m(k) for k in ('born', 'chair', 'sit', 'sign', 'flip', 'storm', 'blow', 'y97')); c.groove(0, ch, 'Am F Am E7', 'half'); c.mel(1, c.T, 'A4:1 C5:.5 E5:1.5 D5', .42); [c.T(b + i * .125, p, .6, .55) for i, p in enumerate(('C5', 'E5', 'G5', 'C6', 'E6'))]
    c.groove(ch, sg, 'Am Dm E7 Am', 'sneak'); c.Tb(si, 'A1', 1., 1., 1.1); c.put(si, kick(1.), .9); c.mel(si + 1, c.Tb, 'E2:.5 A2:.5', .65); c.groove(sg, st, 'Am E7 Am E7', 'march', .85); c.mel(fl, c.T, 'E5:.5 D#5:.5 E5:.5 C5:.5 A4', .5)
    [(c.Uk(st + i * .25, 'Dm' if i < 10 else 'E7', .2 + .012 * i, i % 2 == 1, .3), c.put(st + i * .25, kick(.3 + .02 * i), .8) if i % 2 == 0 else None) for i in range(int((y - st) * 4 - 1))]; c.n(st, 'tuba', 'D2', bl - st, .5, -.1, .6, attack=.3); c.n(bl, 'tuba', 'E2', y - bl - .3, .65, -.1, .7); c.run(bl, y - .25, 'E4', 'E6', .125, .3, .6, key=9, scale=(0, 2, 3, 5, 7, 8, 11)); c.cut(y - .2, y)
    c.hit(y, 'C', .7, False, 'E6'); c.T(y + 1, 'C6', 2, .7); c.groove(y + 1, c.beats, 'C G', 'walk'); c.mel(y + 2, c.T, 'E5:.5 F5:.5 G5 A5:.5 B5:.5', .5); c.fill(c.beats - 1, c.beats, .6)

def turn(c):                                       # the same tune for every place he chooses; a march for the one he doesn't
    m = c.at; r1, r2, x, tab, wh, who = (m(k) for k in ('r1', 'r2', 'x', 'tab', 'where', 'who')); c.groove(0, r1, 'F F C C F', 'sea'); c.mel(1, c.T, shift(THEME, 5), .46); c.groove(r1, r2, 'G G D D G', 'sea'); c.mel(r1 + 1, c.T, shift(THEME, 7), .48); c.T(r1 + 9, 'G5', 1, .5)
    c.cut(r2 - .1, r2, .03); c.groove(r2, x, 'Cm Cm Gm G7', 'march'); c.mel(r2 + .5, c.T, 'C5:.5 D#5:.5 G4:1.5 C5:.5 D#5:.5 D5:1.5', .45); c.cut(x); c.Tb(x, 'C2', .8, 1., 1.1); c.put(x, kick(1.), 1.); c.Tb(x + .5, 'F#2', .6, .9, .9); c.cut(x + 1.4, None, .05)
    q = c.on('g3'); c.groove(np.ceil(q * 2) / 2, tab - 1, 'Cm', 'march', .75, no='uke'); c.fill(tab - 1, tab, .6); c.groove(tab, c.beats, 'C C Am F G', 'drive', .95); [(c.hit(b, 'C', .55), c.T(b, p, 1.5, .75)) for b, p in ((wh, 'E5'), (who, 'C5'))]; c.mel(who + 1, c.T, 'E5:.5 F5:.5 G5 A5:.5 G5:.5 F5:.5 E5:.5 D5', .5); c.fill(c.beats - 1, c.beats, .6)

def load(c):                                       # the weighbridge: very little music
    m = c.at; s, f, a, o = (m(k) for k in ('scan', 'find', 'alarm', 'out')); c.groove(0, s, 'Am Am F E7', 'think'); [(c.T(m('it', i), p, 1.4, .58), c.T(m('it', i), q, 1.4, .42)) for i, (p, q) in enumerate((('E5', 'C5'), ('G5', 'E5'), ('B5', 'G5')))]
    n = int((f - s) * 4); [(c.Clk(s + i * .25, .2 + .04 * i, i), c.put(s + i * .25, bell(76 + i // 2, .3, .16 + .015 * i), .8, .2) if i % 2 == 0 else None) for i in range(n)]; c.Bs(s, 'E2', 2, .6); c.cut(f - .1, f, .03); c.put(f, kick(1.), .9); [c.T(f, p, 2.5, .6) for p in ('E5', 'B5', 'F#6')]; c.Tb(f, 'E2', 1.4, .7)
    c.groove(f + 1.5, a, 'Em Em', 'think', .8); K = [a + i * .5 for i in range(int((o - a) * 2))] + [o + i * .25 for i in range(int((c.beats - o - .5) * 4))]; [(c.Bs(b, 40 + i % 2, .35, .55 + .012 * i), c.Clk(b, .3 + .02 * i, i)) for i, b in enumerate(K)]; [c.put(a + i, kick(.7), .9) for i in range(int(c.beats - a))]; c.run(o, o + 2, 'E6', 'E5', .25, .55, .4, key=9, scale=(0, 2, 3, 5, 7, 8, 11)); c.cut(c.beats - .4, None, .03)

def eyes(c):                                       # tiptoe
    m = c.at; a, b, p, k, o = (m(q) for q in ('a', 'b', 'press', 'c', 'coin')); c.groove(0, p, 'Am Am Dm E7 Am E7', 'sneak'); c.mel(1, c.T, 'A4:.5 C5:.5 E5:1.5', .42); c.mel(a + .5, c.T, 'D5:.5 F5:.5 A5:1', .4); c.mel(b, c.T, 'E5:.5 G#5:.5 B5:1', .42)
    [(c.T(p + i * .11 / B, q, .5, .6), c.Bs(p + i * .11 / B, 52 - i * 2, .3, .55)) for i, q in enumerate(('B5', 'A5', 'G#5', 'F5', 'E5', 'D5'))]; c.groove(p + 2, k, 'Am E7', 'sneak'); c.cut(k - .1, k, .03); c.Tb(k, 'E2', .8, .8); c.T(k, 'G#5', 1.5, .55); c.T(k, 'D6', 1.5, .5); [c.Clk(k + 1 + i * .5, .4, i) for i in range(int((o - k - 1) * 2))]
    N = int((c.beats - o) * 6); [c.T(o + i / 6, (88, 86, 84, 81, 79, 76, 74, 72, 69, 67)[i % 10] - 12 * (i // 10), .2, .5) for i in range(N)]; [c.put(o + i, kick(.6 + .1 * i), .9) for i in range(int(c.beats - o))]

def count(c):                                      # three numbers
    m = c.at; a, b, z, h, k, w = (m(q) for q in ('n36', 'n2', 'zero', 'hit', 'cost', 'won')); c.run(.35, 3, 'C5', 'C7', .125, .3, .5); c.groove(0, z, 'Am F C G', 'drive', .9); c.hit(a, 'F', .55); [c.T(b + i, p, 1.6, .75) for i, p in enumerate(('E6', 'C6'))]; c.mel(a + 1, c.T, 'A5:.5 G5:.5 F5:.5 E5:.5', .45); c.cut(z, None, .03)
    n = int((h - z - .5) * 4); [c.Clk(z + i * .25, .22 + .5 * i / n, i) for i in range(n)]; [c.put(z + i, sub('A1', .35, .45 + .06 * i), .9) for i in range(int(h - z))]; c.h(h - 2, 'snare', 'roll', .5, .1, .4, 1.6 * B); c.cut(h - .3, h); c.hit(h, 'Am', 1., True); c.put(h, sub('A0', 1.5, 1.), 1.); c.T(h + 1.5, 'E5', 1.5, .5); c.T(h + 2.5, 'C5', 1.5, .45); c.cut(k - .2, k, .08)
    c.groove(k, w, 'F G', 'drive', .9, no='clap'); [c.T(k + i * .25, p, .3, .34 + .012 * i) for i, p in enumerate((np.array([53, 57, 60, 65, 69, 72, 77, 81, 55, 59, 62, 67, 71, 74, 79, 83, 86, 91]) + 12)[:int((w - k) * 4)])]; c.hit(w, 'C', .85, True, 'E6'); c.T(w + 1, 'C6', 2, .7); c.groove(w + 1, c.beats, 'C F G7 G7', 'drive', .9); c.mel(w + 2, c.T, 'E5:.5 F5:.5 G5 D5:.5 E5:.5', .5); c.fill(c.beats - 1.5, c.beats, 1.); c.run(c.beats - 1, c.beats, 'G5', 'G6', .125, .5, .8)

def brake(c):                                      # full speed with the whole band, then the brake. The way back is added by medley()
    s = c.at('stomp'); c.groove(0, np.ceil(s), 'C C G', 'drive', 1.); c.groove(0, np.ceil(s), 'C C G', 'march', .9, no='uke kick clk'); c.mel(0, c.T, THEME, .82, g=1.15); c.mel(0, c.T, shift(THEME, 12), .5); c.hit(0, 'C', .9, True); c.tape(s, 1.); c.cut(s + 1.)
def medley(c, y):                                  # the film's own music, station by station, backwards
    b = c.at('back') * B * SR; step = 5 / 24; pick = [('count', 11.7), ('count', 1.4), ('eyes', 5.0), ('load', 4.8), ('turn', 16.3), ('turn', 5.3), ('past', 11.5), ('lesson', 23.8), ('lesson', 8.3), ('wall', 7.1), ('wall', 3.7), ('title', 2.9)]
    for i, (k, t0) in enumerate(pick):
        z, _ = sf.read(f'{OUT}/{k}.wav'); n = int(step * SR); a = int(t0 * SR); q = z[a:a + int(n * 1.6) + 2][::-1]; pos = np.linspace(0, len(q) - 2, n); q = np.stack([np.interp(pos, np.arange(len(q)), q[:, j]) for j in (0, 1)], 1); q *= .2 / (np.sqrt(np.mean(q ** 2)) + 1e-9); f = 240; q[:f] *= np.linspace(0, 1, f)[:, None]; q[-f:] *= np.linspace(1, 0, f)[:, None]; j = int(b + i * step * SR); y[j:j + n] += q[:max(0, len(y) - j)]
    return y

def home(c):                                       # back in Seoul: first the toy piano alone, then its friends
    m = c.at; h, l, k4, k5, k6, w, o = (m(q) for q in ('hop', 'land', 'k4', 'k5', 'k6', 'wide', 'off')); c.run(h, h + .75, 'G4', 'G5', .125, .4, .6); [c.T(l, p, 1.2, .6) for p in ('C5', 'E5', 'C6')]; c.Uk(l, 'C', .7, d=1.2); c.Clp(l, .6, 'group'); c.Bs(l, 'C2', 1, .75)
    c.groove(4, 10, 'C Am G', 'half', .9); c.mel(4, c.T, 'E5 C5:1.5 D5:.5 E5:.5 G4:1 C5:.5 B4', .44); c.groove(10, k6 - .5, 'F G C G', 'walk', .95); c.mel(10, c.T, 'A5!:.5 G5:.5 F5:.5 E5:.5 D5 G4:.5 B4:.5 C5!:1 E5:1 G5:.5 F5:.5 D5:.6', .52); c.cut(k6 - .3, None, .12)
    c.groove(k6, w, 'C F G', 'half', .8); c.mel(k6 + 2, c.T, 'A5:1 F5:1 D5:1 B4:.8', .36); [c.T(w + i * .25, p, 2, .44 + .02 * i) for i, p in enumerate(('C5', 'E5', 'G5', 'C6', 'E6'))]; c.Uk(w, 'C', .55, d=2.2); c.Bs(w, 'C2', 1.8, .7); c.groove(w + 2, c.beats, 'F G7', 'walk', .8); c.run(c.beats - 1.5, c.beats, 'G4', 'B5', .125, .4, .8); c.fill(c.beats - 1.5, c.beats, .9)

def end(c):                                        # the whole tune, everybody, in the right order
    m = c.at; a, b, d = m('l1'), m('l2'), m('dot'); c.put(0, kick(1.), .9); c.groove(0, d, 'C C G7', 'drive'); [(c.hit(q, k, .75), c.T(q, p, 1, .8), c.T(q + 1, p2, 1, .7)) for q, k, p, p2 in ((a, 'C', 'E5', 'C5'), (b, 'G', 'D5', 'B4'))]; c.run(d - .5, d, 'D5', 'B5', .125, .5, .8)
    c.hit(d, 'C', 1., True, 'E6'); c.T(d, 'C6', 2, .8); c.groove(d, 13, 'C F Dm G', 'drive'); c.mel(d + 2, c.T, 'A5!:.5 G5:.5 F5:.5 E5:.5 D5 F5 G5:.5 A5:.5 B5', .74, g=1.1); c.cut(13, None, .02); c.hit(13, 'C', 1., True, 'C6'); c.T(14, 'E6', 1, .72); c.T(15, 'C6', 2, .72); c.Clk(15.5, .7)

ALL = dict(open=open_, title=title, wall=wall, lesson=lesson, past=past, turn=turn, load=load, eyes=eyes, count=count, brake=brake, home=home, end=end)
def make(k): c = Cue(k); ALL[k](c); y = np.nan_to_num(S.room(c.buf, .28, .11))[:int((c.len + 1.5) * SR)]; sf.write(f'{OUT}/{k}.wav', y.astype(np.float32), SR, subtype='FLOAT'); r = np.sqrt(np.mean(y[:int(c.len * SR)] ** 2)); return f'{k}: {c.len:.2f} s, peak {np.abs(y).max():.2f}, rms {20 * np.log10(r + 1e-9):.1f} dB'
if __name__ == '__main__':
    from multiprocessing import Pool
    os.makedirs(OUT, exist_ok=True); ks = sys.argv[1:] or list(ALL)
    with Pool(int(os.environ.get('JOBS', 3))) as p: [print(r, flush=True) for r in p.imap_unordered(make, ks)]
    if 'brake' in ks and all(os.path.exists(f'{OUT}/{k}.wav') for k in ALL): y, _ = sf.read(f'{OUT}/brake.wav'); sf.write(f'{OUT}/brake.wav', medley(Cue('brake'), y).astype(np.float32), SR, subtype='FLOAT'); print('the way back added')
