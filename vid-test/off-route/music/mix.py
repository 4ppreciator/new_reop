"""Voices + effects + score → out/mix.wav at −14 LUFS, true peak ≤ −1 dBTP. Also writes stems to out/stems/ for checking.
python mix.py   (after score.py and core/render/events.mjs)"""
import os, sys, json, numpy as np, soundfile as sf, soxr
from scipy.signal import butter, sosfilt, lfilter, fftconvolve
from scipy.ndimage import maximum_filter1d, uniform_filter1d
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
from fx import FX, SR, bp, lp, hp, norm
from score import S, TL
P = os.path.join(HERE, '..'); N = int(round(TL['dur'] * SR)); SC = {s['name']: s for s in TL['scenes']}; WHO = {l[0]: l[1] for l in json.load(open(P + '/lines.json'))['lines']}
def lufs(x):                                   # BS.1770 integrated loudness
    y = lfilter([1.53512485958697, -2.69169618940638, 1.19839281085285], [1, -1.69065929318241, .73248077421585], x, axis=0); y = lfilter([1, -2, 1], [1, -1.99004745483398, .99007225036621], y, axis=0); h = int(.1 * SR); p = np.add.reduceat(y ** 2, np.arange(0, len(y) - h, h), axis=0).sum(1) / h; b = np.convolve(p, np.ones(4) / 4, 'valid'); L = -.691 + 10 * np.log10(b + 1e-12); k = L > -70
    if not k.any(): return -99.
    k &= L > -.691 + 10 * np.log10(b[k].mean()) - 10; return -.691 + 10 * np.log10(b[k].mean())
def stereo(x, pan=0.): a = (pan + 1) * np.pi / 4; return np.stack([x * np.cos(a), x * np.sin(a)], 1) * 2 ** .5
def put(buf, x, t, g=1.): i = int(round(t * SR)); x = x[max(0, -i):]; i = max(0, i); x = x[:max(0, len(buf) - i)]; buf[i:i + len(x)] += x * g
def echo(x, d, g, n=2): y = np.concatenate([x, np.zeros((int(d * n * SR) + 1, x.shape[1]))]); [put(y, x[:, ::(-1) ** k], d * k, g ** k) for k in range(1, n + 1)]; return y
# —— score: every cue at its own level, cut hard with the picture ——
LEVEL = dict(brick=-22, spy=-15.5, pixel=-23.5, mid=-22.5, hose=-22.5, silk=-22.5, quiz=-22, xray=-25, pop=-22, swiss=-22, rewind=-19, home=-23.5, end=-15.5); music = np.zeros((N, 2)); info = []
for s in TL['scenes']:
    x, _ = sf.read(f"{P}/out/music/{s['name']}.wav"); L = lufs(x[:int(s['len'] * SR)]); x = x * 10 ** ((LEVEL[s['name']] - L) / 20); e = int(s['len'] * SR); f = int((.9 if s['name'] in ('home', 'rewind') else .2) * SR); w = np.ones(len(x)); w[e:e + f] = np.linspace(1, 0, len(w[e:e + f])) ** 2; w[e + f:] = 0; put(music, x * w[:, None], s['t0']); info.append(f"{s['name']} {L:.1f}→{LEVEL[s['name']]}")
# —— voices: one small room or device per character ——
def dress(i, x):
    w = WHO[i]; x = hp(x, 95)
    if w == 'navi': x = x + .22 * bp(x, 2200, 5200); y = stereo(x); return S.room(y, .2, .05)
    if w == 'gov': x = x + .5 * lp(x, 170); return S.room(stereo(x, .12), .55, .16)
    if w == 'bok': return S.room(stereo(x + .15 * hp(x, 3000), -.12), .25, .07)
    if w == 'cand': y = np.tanh(bp(x, 300, 5200) * 2.4) * .4 + .3 * bp(x, 1800, 4200); return echo(S.room(stereo(y), .5, .09), .15, .18, 1)          # campaign megaphone, still easy to follow
    if w == 'byeon': y = np.tanh(bp(x, 260, 3900, 2) * 3.2) * .33; return S.room(stereo(y), .4, .1)
    if w == 'mc': return echo(S.room(stereo(x + .2 * hp(x, 2500)), .45, .13), .11, .16, 1)
    return S.room(stereo(x, {'invA': -.45, 'invB': .45, 'invC': .1, 'crowd': .3}.get(w, 0)), .3, .08)
GAIN = dict(navi=0, gov=.5, bok=.5, cand=2, byeon=1, mc=0, crowd=.5, invA=.5, invB=.5, invC=1.); voice = np.zeros((N, 2))
for s in TL['scenes']:
    for i, l in s['L'].items(): x, _ = sf.read(f'{P}/voices/{i}.flac'); y = dress(i, x); y *= 10 ** ((-17.5 + GAIN[WHO[i]] - lufs(y[:len(x)])) / 20); put(voice, y, s['t0'] + l['t'])
# —— effects ——
E = [e for e in json.load(open(P + '/events.json'))['ev'] if e['type'] != 'silence']; fx = np.zeros((N, 2)); miss = sorted({e['type'] for e in E} - set(FX)); assert not miss, miss; cache = {}
for e in E:
    y, g, pan = FX[e['type']](e); y = np.nan_to_num(y); f = min(96, len(y)); y = y.copy(); y[-f:] *= np.linspace(1, 0, f); put(fx, stereo(y, float(np.clip(pan, -.9, .9))), e['t'], g * .5)
wet = S.room(fx, .35, .1)[:N]; fx = wet
# —— mix: voice opens a hole in the music, a little one in the effects ——
v = np.sqrt(np.maximum(0, uniform_filter1d((voice ** 2).mean(1), int(.03 * SR)))); act = maximum_filter1d((v > .012).astype(float), int(.16 * SR)); k = np.exp(-1 / (.05 * SR)), np.exp(-1 / (.22 * SR)); d = np.zeros(N // 48 + 1); a = act[::48]; g = 0.
for i in range(len(a)): q = a[i]; c = (k[0] if q > g else k[1]) ** 48; g = c * g + (1 - c) * q; d[i] = g
duck = np.interp(np.arange(N), np.arange(len(d)) * 48, d)[:, None]; music *= 10 ** (-7 * duck / 20); fx *= 10 ** (-4.5 * duck / 20)
mix = music + fx + voice; mix = np.stack([hp(mix[:, i], 28) for i in (0, 1)], 1)
e = np.sqrt(uniform_filter1d((mix ** 2).mean(1), int(.012 * SR))); over = np.maximum(0, 20 * np.log10(e + 1e-9) + 15); gr = uniform_filter1d(maximum_filter1d(over * .33, int(.02 * SR)), int(.06 * SR)); mix *= 10 ** (-gr[:, None] / 20)      # 1.5:1 glue
def limit(x, ceil):                            # look-ahead limiter on the 4x oversampled peak
    pk = np.abs(soxr.resample(x, SR, SR * 4)).max(1); pk = pk[:len(x) * 4].reshape(-1, 4).max(1) if len(pk) >= len(x) * 4 else np.abs(x).max(1); g = np.minimum(1, ceil / np.maximum(pk, 1e-9)); w = int(.004 * SR); g = -maximum_filter1d(-g, 2 * w + 1); return x * uniform_filter1d(g, w)[:, None]
G = 1.
for _ in range(4): y = limit(mix * G, 10 ** (-1.4 / 20)); G *= 10 ** ((-14 - lufs(y)) / 20)
y = limit(mix * G, 10 ** (-1.4 / 20)); f = int(.35 * SR); y[-f:] *= np.linspace(1, 0, f)[:, None]
os.makedirs(P + '/out/stems', exist_ok=True); sf.write(P + '/out/mix.wav', y.astype(np.float32), SR, subtype='PCM_24'); [sf.write(f'{P}/out/stems/{n}.wav', (q * G).astype(np.float32), SR, subtype='PCM_16') for n, q in (('music', music), ('fx', fx), ('voice', voice))]
print(' | '.join(info)); print(f'mix {lufs(y):.2f} LUFS, gain {20 * np.log10(G):+.1f} dB, stems: music {lufs(music * G):.1f}, fx {lufs(fx * G):.1f}, voice {lufs(voice * G):.1f}, length {len(y) / SR:.3f} s, {len(E)} effects')
def rms(x, a, b): return 20 * np.log10(np.sqrt(np.mean(x[int(a * SR):int(b * SR)] ** 2)) + 1e-6)
for s in TL['scenes']:                         # is every line clearly above the band?
    r = [(i, rms(voice * G, s['t0'] + l['t'], s['t0'] + l['e']) - rms((music + fx) * G, s['t0'] + l['t'], s['t0'] + l['e'])) for i, l in s['L'].items()]; r and print(s['name'], ' '.join(f'{i}:{q:+.0f}' for i, q in r))
