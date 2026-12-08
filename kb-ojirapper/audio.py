# Narration + score + foley for 오지라퍼. Run from the library root (build.sh does):
#   "$LIB/.venv/bin/python" <project>/audio.py <project>      → <project>/out/mix.wav
# The narration sits on top; the music ducks about 16 dB under it and comes back up between lines.
import sys, os, json, subprocess, re
import numpy as np, soundfile as sf
from scipy.signal import resample_poly
sys.path.insert(0, '.')
from core.audio import sampler as S
from core.audio.sfx import SR, add, limit, lp, hp, bp, noise, brown, t_, env_exp, click, clack, thump, whoosh

P = sys.argv[1]
EV = json.load(open(os.path.join(P, 'events.json')))['ev']
TL = next(e for e in EV if e['type'] == 'timeline'); SH, VO, DUR = TL['S'], TL['VO'], TL['DUR']
N = int(round(DUR * SR))
S.seed(7)
ev = lambda kind: [e for e in EV if e['type'] == kind]
st = lambda i, d=0: SH[i - 1][0] + d
end = lambda i: SH[i - 1][1]

# ---------------- narration ----------------
vo = np.zeros(N, np.float32); VLEN = {}
for e in ev('vo'):
    x, sr = sf.read(os.path.join(P, 'out', 'vo', e['id'] + '.wav'), dtype='float32')
    if sr != SR: x = resample_poly(x, SR, sr).astype(np.float32)
    VLEN[e['id']] = len(x) / SR
    a = int(e['t'] * SR); b = min(N, a + len(x)); vo[a:b] += x[:b - a]
vo = vo + .2 * hp(vo, 2500); vo /= np.abs(vo).max() + 1e-9
act = np.zeros(N, np.float32)
for e in ev('vo'): act[int(max(0, e['t'] - .12) * SR):int(min(DUR, e['t'] + VLEN[e['id']] + .05) * SR)] = 1
k = int(.45 * SR); duck = np.convolve(act, np.ones(k) / k, 'same').clip(0, 1)
music_gain = 10 ** (-16 * duck / 20)

# ---------------- score: B-flat major, soft upright piano and vibraphone, pizzicato when people walk ----------------
sc = []
def n(t, inst, p, d, v, pan=0): sc.append((t, inst, p, d, v, pan, 1))
CH = {'Bb': (['Bb1', 'F2'], ['D4', 'F4', 'Bb4', 'C5']), 'Gm': (['G1', 'D2'], ['Bb3', 'D4', 'F4', 'A4']), 'Eb': (['Eb2', 'Bb2'], ['G3', 'Bb3', 'D4', 'F4']),
      'F': (['F1', 'C2'], ['A3', 'C4', 'F4', 'G4']), 'Cm': (['C2', 'G2'], ['Eb4', 'G4', 'Bb4', 'D5']), 'Dm': (['D2', 'A2'], ['F3', 'A3', 'C4', 'E4']),
      'BbD': (['D2', 'Bb2'], ['F3', 'Bb3', 'D4', 'F4'])}
def bar(t, name, d, v=.32, inst='upright'):
    b, u = CH[name]
    for i, p in enumerate(b): n(t, inst, p, d, v + .06, -.1)
    for i, p in enumerate(u): n(t + .03 + i * .035, inst, p, d, v, .12)
def root(t, name, d, v=.15): n(max(0, t - .15), 'cellos', CH[name][0][1], d + .4, v, 0)
BEAT = 60 / 76
# 1 the office opens: one vibraphone line over a cello root
root(0, 'Bb', end(1))
for j, p in enumerate(['F4', 'Bb4', 'D5', 'C5', 'Bb4']): n(.3 + j * BEAT, 'vibraphone', p, 2.0, .26, .15)
bar(st(1, 1.6), 'Bb', 3.0, .26)
# 2 night: piano, one note at a time, minor
root(st(2), 'Gm', end(2) - st(2))
for j, p in enumerate(['D4', 'Bb3', 'A3', 'G3']): n(st(2, .2) + j * BEAT * 1.3, 'upright', p, 1.6, .24, -.1)
# 3 the team comes in: chords return, one per teammate's screen
root(st(3), 'Eb', end(3) - st(3))
for e in ev('screen'):
    if e.get('k', 0) < 4: n(e['t'], 'vibraphone', ['Bb4', 'D5', 'F5', 'Bb5'][e['k']], 1.2, .22, .25)
bar(st(3, 1.6), 'Eb', 2.0, .28); bar(st(3, 3.4), 'Bb', 1.6, .3)
for e in ev('fixed'): n(e['t'], 'glockenspiel', 'F6', 1.2, .2, .3)
# 4 the camera, then everyone: a pizzicato walk under the huddle
root(st(4), 'F', end(4) - st(4))
bar(st(4), 'F', 2.4, .28); bar(st(4, 2.4), 'Bb', 2.6, .28)
# 4–5: pizzicato walk while the narrator crosses to the lobby (J-cut: the lobby air starts before we arrive)
t, i, walk = st(4, 1.2), 0, ['Bb4', 'D5', 'F5', 'D5', 'C5', 'Eb5', 'G5', 'Eb5']
while t < end(5) - .1:
    n(t, 'violins_pizz', walk[i % 8], .3, .26 if i % 2 else .34, -.25)
    if i % 2 == 0: n(t, 'contrabass_pizz', ['Bb1', 'G1', 'Eb2', 'F1'][(i // 4) % 4], .5, .38, -.05)
    if t > st(5): sc.append((t, 'shaker', 'down' if i % 2 == 0 else 'up', None, .12, .35, 1))
    t += BEAT / 2; i += 1
root(st(5), 'Eb', end(5) - st(5))
# 6–10 the lobby: one chord per group of people, the vibraphone on every landing word
for shot, chords in [(6, ['Bb', 'Eb']), (7, ['Eb', 'Bb']), (8, ['Cm', 'F']), (9, ['Gm', 'F']), (10, ['Eb', 'F'])]:
    a, b = st(shot), end(shot); h = (b - a) / 2
    bar(a, chords[0], h + .3, .28); bar(a + h, chords[1], h + .3, .27); root(a, chords[0], b - a)
for e in ev('ticket'): n(e['t'], 'vibraphone', 'F5', .5, .1, .35)
for e in ev('mark'): n(e['t'], 'glockenspiel', 'D6', .9, .16, .3)
# 11 silence, then the word: glockenspiel on 오, a soft Bb under the rest
for e in ev('char'):
    if e['p'] == 't11' and e['i'] == 0: n(e['t'], 'glockenspiel', 'Bb5', 2.0, .32, .2); n(e['t'], 'vibraphone', 'Bb4', 2.5, .3, .1); bar(e['t'] + .05, 'Bb', end(11) - e['t'] + .2, .24); root(e['t'], 'Bb', end(11) - e['t'])
# 12 the family: three chairs light (glock), Eb → BbD
for e in ev('light'): n(e['t'], 'glockenspiel', ['D6', 'F6', 'Bb6'][e['k']], 1.0, .18, .3)
bar(st(12), 'Eb', 2.4, .28); bar(st(12, 2.4), 'BbD', end(12) - st(12) - 2.2, .28); root(st(12), 'Eb', end(12) - st(12))
# 13 the whole building: Bb held long, the melody of shot 1 answered an octave up
bar(st(13), 'Bb', DUR - st(13) + .5, .3); root(st(13), 'Bb', DUR - st(13), .18)
for j, p in enumerate(['F5', 'Bb5', 'D6', 'C6', 'Bb5']): n(st(13, 1.0) + j * BEAT, 'vibraphone', p, 2.4, .24, .15)
for e in ev('char'):
    if e['p'] == 't11': continue
    n(e['t'], 'vibraphone', ['D5', 'F5', 'Bb4', 'C5', 'F4', 'G4'][e['i'] % 6], .9, .2 if e['big'] else .13, .2)
    if e['acc']: n(e['t'], 'glockenspiel', 'F6', 1.0, .13, .25)
mus = S.render(sc, dur=DUR + 3)
mus = S.room(mus, size=.45, mix=.2)
mus = mus[:N] if len(mus) >= N else np.pad(mus, ((0, N - len(mus)), (0, 0)))
# the hush before shot 11's word: the music fades to nothing over 0.5 s and stays out until the glockenspiel
hush0 = st(11); w0 = next(e['t'] for e in ev('char') if e['p'] == 't11')
g = np.ones(N, np.float32); a, b = int(hush0 * SR), int((hush0 + .5) * SR); g[a:b] = np.linspace(1, 0, b - a); g[b:int((w0 - .02) * SR)] = 0
mus *= g[:, None]

# ---------------- foley ----------------
fx = np.zeros((N, 2), np.float32)
def put(x, t, gn=1., pan=0.): add(fx, np.asarray(x, np.float32), t, gn, pan)
def nz(x): m = np.abs(x).max(); return x / m if m > 0 else x
def bed(t0, t1, x, gn, fade=.6):
    a, b = int(t0 * SR), min(N, int(t1 * SR)); L = b - a
    if L <= 0: return
    y = x[:L]; e = np.minimum(1, np.minimum(np.arange(L) / (fade * SR), (L - np.arange(L)) / (fade * SR)))
    fx[a:b, 0] += (y * e * gn).astype(np.float32); fx[a:b, 1] += (np.roll(y, 977)[:L] * e * gn).astype(np.float32)
room = nz(lp(brown(DUR + 1), 500))
murmur = nz(bp(noise(DUR + 1), 250, 1400)) * (1 + .5 * np.sin(2 * np.pi * .37 * t_(DUR + 1)) * np.sin(2 * np.pi * .11 * t_(DUR + 1)))
bed(0, st(5, 2.5), room, .035)                                    # office air
bed(st(5, 1.2), st(11, .4), nz(murmur), .022, fade=1.2)           # lobby murmur comes in under the walk (J-cut)
bed(st(11, .4), st(11, 1.4), room, .02)                           # near silence
bed(st(12, -.2), DUR, nz(murmur), .016, fade=1.0)
# keyboard clicks at the narrator's desk in shots 1–2
kt = .9
while kt < st(3):
    put(click(1.4 + .2 * np.sin(kt * 7), .4), kt, .012, -.2); kt += .11 + .25 * (np.sin(kt * 13) ** 2)
for e in ev('lid_open'): s = nz(bp(noise(1.2), 500, 4000)) * np.sin(np.pi * t_(1.2) / 1.2); put(s, e['t'], .045, -.2)
for e in ev('lid_rest'): put(thump(.5, 90), e['t'], .04, -.3)
for e in ev('wrong'): tt = t_(.25); put(np.sin(2 * np.pi * 660 * tt) * np.minimum(1, (.25 - tt) / .03), e['t'], .02, -.2)
for e in ev('stand'): put(thump(.3, 150) * .7, e['t'], .03, -.2)
for e in ev('screen'): put(click(1.0, .6), e['t'], .025, .2)
for e in ev('tripod'): put(clack(.9, 1), e['t'], .04, .1)
for e in ev('click'): put(click(.7, 1.0), e['t'], .06, .1); put(click(1.3, .6), e['t'] + .06, .04, .1)
for e in ev('door'): put(whoosh(.5, .5), e['t'], .03, .1)
def chime(f1, f2):
    d = 1.6; tt = t_(d); a = np.sin(2 * np.pi * f1 * tt) * np.exp(-tt / .5); b = np.sin(2 * np.pi * f2 * tt) * np.exp(-tt / .7)
    return nz(a + np.pad(b, (int(.32 * SR), 0))[:len(tt)] + .2 * np.sin(2 * np.pi * 2 * f1 * tt) * np.exp(-tt / .2))
for e in ev('chime'): put(chime(1174.7, 932.3), e['t'], .05, .3)
for e in ev('ticket'): put(nz(bp(noise(.45), 1200, 5000)) * np.sin(np.pi * t_(.45) / .45) ** 2, e['t'], .02, .35)
for e in ev('sit'): put(thump(.25, 130), e['t'], .025, 0)
for e in ev('path'): s = nz(bp(noise(.8), 900, 4000)) * np.sin(np.pi * t_(.8) / .8); put(s, e['t'], .025, .2)
for e in ev('cut'): put(whoosh(.4, .4), e['t'], .02, 0)
for e in ev('pull'): put(whoosh(1.4, .9), e['t'], .05, 0)
for e in ev('step'): put(thump(.12, 210 if e.get('child') else 170) * .5, e['t'], .008, 0)

# ---------------- mix + loudness ----------------
m = act[:N] > 0
vr = 20 * np.log10(np.sqrt(np.mean((vo[m] * .9) ** 2)) + 1e-9); mr0 = 20 * np.log10(np.sqrt(np.mean((mus[m] * music_gain[m, None]) ** 2)) + 1e-9)
MG = 10 ** ((vr - 16 - mr0) / 20)
music = mus * music_gain[:, None] * MG + fx * (1 - .45 * duck[:, None])
mix = np.stack([vo, vo], 1) * .9 + music
fade = int(1.2 * SR); mix[-fade:] *= np.linspace(1, 0, fade)[:, None]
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
