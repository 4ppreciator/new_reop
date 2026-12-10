# Narration + score + foley for 오지라퍼 (Stick-figure Explainer). Run from the library root (build.sh does):
#   "$LIB/.venv/bin/python" <project>/audio.py <project>      → <project>/out/mix.wav
# Score: 84 bpm, D major, light and plucked. A pizzicato bass and a soft harp figure carry each chapter;
# every handshake is a kalimba note, a run along joined arms a short harp rise, a lift a harp strum,
# a tally a marimba step, the narrator's entrances a glockenspiel. Voice sits ~10 dB over the music.
import sys, os, json, subprocess, re
import numpy as np, soundfile as sf
from scipy.signal import resample_poly
sys.path.insert(0, '.')
from core.audio import sampler as S
from core.audio.sfx import SR, add, limit, lp, hp, bp, noise, brown, t_, click, thump, whoosh, pop

P = sys.argv[1]
EV = json.load(open(os.path.join(P, 'events.json')))['ev']
TL = next(e for e in EV if e['type'] == 'timeline'); VO, CARD, DUR = TL['VO'], TL['CARD'], TL['DUR']
N = int(round(DUR * SR))
S.seed(7)
ev = lambda kind: [e for e in EV if e['type'] == kind]
v = lambda n, d=0: VO[n - 1] + d

# ---------------- narration ----------------
vo = np.zeros(N, np.float32); VLEN = {}
for e in ev('vo'):
    x, sr = sf.read(os.path.join(P, 'out', 'vo', e['id'] + '.wav'), dtype='float32')
    if x.ndim > 1: x = x.mean(1)
    if sr != SR: x = resample_poly(x, SR, sr).astype(np.float32)
    VLEN[e['id']] = len(x) / SR
    a = int(e['t'] * SR); b = min(N, a + len(x)); vo[a:b] += x[:b - a]
vo = vo + .2 * hp(vo, 2500); vo /= np.abs(vo).max() + 1e-9
act = np.zeros(N, np.float32)
for e in ev('vo'): act[int(max(0, e['t'] - .12) * SR):int(min(DUR, e['t'] + VLEN[e['id']] + .05) * SR)] = 1
k = int(.45 * SR); duck = np.convolve(act, np.ones(k) / k, 'same').clip(0, 1)
music_gain = 10 ** (-7 * duck / 20)

# ---------------- score ----------------
sc = []
def n(t, inst, p, d, vel, pan=0): sc.append((max(0, t), inst, p, d, vel, pan, 1))
CH = {'D': ('D2', ['D4', 'F#4', 'A4', 'D5']), 'Bm': ('B1', ['B3', 'D4', 'F#4', 'B4']), 'G': ('G1', ['G3', 'B3', 'D4', 'G4']),
      'A': ('A1', ['A3', 'C#4', 'E4', 'A4']), 'Em': ('E2', ['G3', 'B3', 'E4', 'G4']), 'F#m': ('F#2', ['F#3', 'A3', 'C#4', 'F#4'])}
BEAT = 60 / 84; BAR = 4 * BEAT
CHORD_AT = []                                       # (t0, t1, chord) for the event notes to follow
def section(t0, t1, prog, harp=True, bass=True, pad=.08, hv=.12):
    t, i = t0, 0
    while t < t1 - .4:
        c = prog[i % len(prog)]; e = min(t1, t + 2 * BAR); CHORD_AT.append((t, e, c)); root, up = CH[c]
        n(t, 'cellos', root.replace('1', '2') if root.endswith('1') else root, e - t + .3, pad, -.1)
        n(t, 'violas', up[1], e - t + .3, pad * .8, .15)
        if bass:
            for b in range(int((e - t) / BEAT + .01)):
                if b % 4 in (0, 2): n(t + b * BEAT, 'contrabass_pizz', root if b % 4 == 0 else S.name(S.midi(root) + 7), .6, .42 if b % 4 == 0 else .32, -.05)
        if harp:
            for b in range(int((e - t) / (BEAT / 2) + .01)):
                if b % 8 in (1, 3, 5, 6): n(t + b * BEAT / 2, 'harp', up[[0, 1, 2, 3, 2, 1, 3, 2][b % 8]], .9, hv * (1.1 if b % 8 == 1 else .85), .2)
        t = e; i += 1
def chord_at(t):
    for a, b, c in CHORD_AT:
        if a <= t < b: return c
    return 'D'
tR = v(38, -.4)
section(.4, v(4, 1.2), ['D', 'Bm', 'G', 'A'], harp=False, pad=.07)
section(v(4, 1.2), CARD['C1'] - .3, ['D', 'G'], hv=.14)
section(CARD['C1'], v(10, 0), ['Bm', 'G', 'D', 'A'], hv=.11)
section(v(10, 0), v(11, 0), ['Bm', 'Em'], harp=False, bass=False, pad=.07)        # alone, late: the band drops out
section(v(11, 0), CARD['C2'] - .3, ['G', 'D', 'A', 'D'], hv=.12)
section(CARD['C2'], v(18, 0), ['G', 'D', 'Em', 'A'], harp=False, pad=.07)
section(v(18, 0), CARD['C3'] - .3, ['G', 'D', 'Em', 'A', 'G', 'A', 'D'], hv=.13)
section(CARD['C3'], v(30, -.5), ['D', 'A', 'Bm', 'G'], hv=.12)
section(v(30, -.5), CARD['C4'] - .3, ['G', 'A'], harp=False, pad=.1)
section(CARD['C4'], tR, ['G', 'A', 'F#m', 'Bm'], hv=.12)
section(tR, CARD['C5'] - .3, ['D', 'G', 'Bm', 'A'], hv=.16, pad=.1)
section(CARD['C5'], v(44, 0), ['G', 'A', 'Bm', 'G', 'A', 'D', 'G', 'A'], hv=.13)
# the last line: D held to the end, the strings open up
end_t = v(44, 0); root, up = CH['D']
for p, vel in [('D2', .16), ('A2', .12)]: n(end_t, 'cellos', p, DUR - end_t + .5, vel, -.1)
for p in ['F#4', 'A4', 'D5']: n(end_t + .1, 'violins', p, DUR - end_t + .3, .11, .15)
for j, p in enumerate(['D4', 'F#4', 'A4', 'D5', 'F#5', 'A5']): n(end_t + .05 + j * .09, 'harp', p, 2.5, .2, .2)

# events → notes
KAL = {c: [S.name(S.midi(p) + 12) for p in CH[c][1]] for c in CH}
kc = 0
for e in sorted(ev('clasp') + ev('clasp_soft'), key=lambda e: e['t']):
    c = chord_at(e['t']); n(e['t'], 'kalimba', KAL[c][kc % 4], 1.2, .34 if e['type'] == 'clasp' else .18, .2); kc += 1
for e in ev('letgo'): n(e['t'], 'kalimba', S.name(S.midi(CH[chord_at(e['t'])][1][0]) + 2), .9, .2, -.2); n(e['t'] + .18, 'kalimba', CH[chord_at(e['t'])][1][0], 1.1, .18, -.2)
for e in ev('run'):
    up = CH[chord_at(e['t'])][1]; seq = [S.name(S.midi(p) + 12) for p in up]; d = e.get('d', .6)
    for j, p in enumerate(seq): n(e['t'] + j * d / 4, 'harp', p, 1.0, .2, .25)
for e in ev('lift'):
    up = CH[chord_at(e['t'])][1]
    for j, p in enumerate(up + [S.name(S.midi(up[1]) + 12)]): n(e['t'] + j * .045, 'harp', p, 2.0, .26, .1)
for e in ev('pop_me'): n(e['t'], 'glockenspiel', S.name(S.midi(CH[chord_at(e['t'])][1][0]) + 24), 1.4, .2, .15)
for e in ev('pop_small'): n(e['t'], 'glockenspiel', 'A6', .8, .1, .3)
for e in ev('title'):
    n(e['t'], 'vibraphone', 'D5', 3, .32, .1); n(e['t'], 'vibraphone', 'A4', 3, .26, -.1); n(e['t'] + .02, 'glockenspiel', 'F#6', 2, .2, .2)
for e in ev('card'): n(e['t'], 'vibraphone', S.name(S.midi(CH[chord_at(e['t'] + .5)][1][2]) + 12), 2.2, .22, .1)
for e in ev('bars'): n(e['t'], 'marimba', 'D4', .5, .2, -.1); n(e['t'] + .2, 'marimba', 'A4', .5, .2, -.1)
for e in ev('wrong'): n(e['t'], 'vibraphone', 'C5', 1.4, .18, -.15); n(e['t'] + .03, 'vibraphone', 'C#5', 1.4, .16, .15)
for e in ev('fixed'): n(e['t'], 'glockenspiel', 'D6', 1.2, .16, .2); n(e['t'] + .14, 'glockenspiel', 'A6', 1.2, .14, .2)
for e in ev('tick'): n(e['t'], 'glockenspiel', 'B5', .8, .1, .2)
for e in ev('ripple'):
    for j in range(7): n(e['t'] + j * .11, 'marimba', ['B4', 'A4', 'F#4', 'D4', 'B3', 'A3', 'F#3'][j], .6, .24 - j * .02, (-1) ** j * .3)
for e in ev('card_pop'): n(e['t'], 'marimba', 'F#5', .6, .16, .2)
for e in ev('leave'): n(e['t'], 'harp', 'E3', 1.5, .2, -.2); n(e['t'] + .15, 'harp', 'B2', 1.5, .18, -.2)
for e in ev('idea'):
    for j, p in enumerate(['A5', 'D6']): n(e['t'] + j * .35, 'glockenspiel', p, .8, .12, .25)
for e in ev('ask'): n(e['t'], 'marimba', ['D5', 'E5', 'F#5', 'A5', 'F#5', 'A5'][int(round(e['t'] * 3)) % 6], .4, .14, .1)
for e in ev('tally'): n(e['t'], 'marimba', ['D5', 'E5', 'F#5', 'A5', 'B5'][e['k']], .6, .22, .15)
for e in ev('crowd'):
    for p in ['G3', 'B3', 'D4']: n(e['t'], 'violins', p, 3.5, .09, .1)
for e in ev('mark'): n(e['t'], 'kalimba', ['D6', 'E6', 'F#6', 'A6', 'B6'][e['k'] % 5], .7, .14, (e['k'] % 3 - 1) * .3)
for e in ev('know'): n(e['t'], 'vibraphone', ['F#5', 'A5', 'D6'][len([x for x in ev('know') if x['t'] < e['t']])], 1.4, .22, .15)
for e in ev('loop'):
    up = CH[chord_at(e['t'])][1]; seq = [S.name(S.midi(p) + 12) for p in up] * 2
    for j, p in enumerate(seq): n(e['t'] + j * e['d'] / 8, 'harp', p, 1.0, .16, -.3 + .6 * j / 7)
for e in ev('pull'):
    for p in ['D4', 'F#4', 'A4']: n(e['t'], 'violins', p, e['d'] + 1.5, .1, .1)
for e in ev('turn'): n(e['t'], 'vibraphone', 'A4', 3, .24, -.1); n(e['t'], 'vibraphone', 'D5', 3, .26, .1)
for e in ev('end'): n(e['t'], 'glockenspiel', 'D6', 2.5, .2, .15); n(e['t'], 'vibraphone', 'D5', 3.5, .24, 0)

mus = S.render(sc, dur=DUR + 3)
mus = S.room(mus, size=.45, mix=.2)
mus = mus[:N] if len(mus) >= N else np.pad(mus, ((0, N - len(mus)), (0, 0)))

# ---------------- foley: paper-quiet; pops for appearances, a pizzicato-like tick per step when walking ----------------
fx = np.zeros((N, 2), np.float32)
def put(x, t, gn=1., pan=0.): add(fx, np.asarray(x, np.float32), t, gn, pan)
def nz(x): m = np.abs(x).max(); return x / m if m > 0 else x
air = nz(lp(brown(DUR + 1), 400))
a = air[:N]; fx[:, 0] += a * .012; fx[:, 1] += np.roll(a, 977) * .012
for e in ev('pop'): put(pop(1.0), e['t'], .05, .1)
for e in ev('pop_small'): put(pop(1.3), e['t'], .04, .2)
for e in ev('pop_me'): put(pop(.9), e['t'], .06, 0)
for e in ev('walk'):
    t = e['t']; i = 0
    while t < e['t'] + e['d']: put(thump(.1, 190 + 20 * (i % 2)) * .6, t, .014, -.1 + .2 * (i % 2)); t += BEAT / 2; i += 1
for e in ev('card'): put(whoosh(.5, .4), e['t'] - .2, .02, 0)
for e in ev('pull'): put(whoosh(1.6, .9), e['t'], .03, 0)
for e in ev('crowd'): put(whoosh(.6, .5), e['t'] - .2, .02, 0)
for e in ev('card_pop'): put(click(.9, .6), e['t'], .02, .2)
for e in ev('bars'): put(click(.6, .5), e['t'], .015, -.1)

# ---------------- mix + loudness: voice about 10 dB over the music ----------------
m = act[:N] > 0
vr = 20 * np.log10(np.sqrt(np.mean((vo[m] * .9) ** 2)) + 1e-9); mr0 = 20 * np.log10(np.sqrt(np.mean((mus[m] * music_gain[m, None]) ** 2)) + 1e-9)
MG = 10 ** ((vr - 10 - mr0) / 20)
music = mus * music_gain[:, None] * MG + fx * (1 - .45 * duck[:, None])
mix = np.stack([vo, vo], 1) * .9 + music
fade = int(2.0 * SR); mix[-fade:] *= np.linspace(1, 0, fade)[:, None]
def measure(x):
    tmp = os.path.join(P, 'out', '.measure.wav'); sf.write(tmp, x.astype(np.float32), SR)
    out = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', tmp, '-af', 'ebur128=peak=true', '-f', 'null', '-'], capture_output=True, text=True).stderr
    os.remove(tmp)
    return float(re.findall(r'I:\s+(-?[\d.]+) LUFS', out)[-1]), float(re.findall(r'Peak:\s+(-?[\d.]+) dBFS', out)[-1])
raw = mix.copy(); ceil = -2.4
for _ in range(6):
    I, tp = measure(raw); mix = limit(raw * 10 ** ((-16 - I) / 20), 10 ** (ceil / 20)); I, tp = measure(mix)
    if tp <= -1.6: break
    ceil -= .5
mix = mix[:N].astype(np.float32)
sf.write(os.path.join(P, 'out', 'mix.wav'), mix, SR)
mr = 20 * np.log10(np.sqrt(np.mean((mus[m] * music_gain[m, None] * MG) ** 2)) + 1e-9)
print(f'mix.wav {len(mix) / SR:.2f}s  integrated {I:.1f} LUFS  true peak {tp:.1f} dBFS  music under voice {vr - mr:.1f} dB')
open(os.path.join(P, 'out', 'instruments.txt'), 'w').write('\n'.join(S.credits(sorted({e[1] for e in sc}))))
