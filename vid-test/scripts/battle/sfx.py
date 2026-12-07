"""cues.json -> 효과음 + 배경 비트 합성 (numpy만 사용). 사용: python sfx.py <cues.json> <out.wav>"""
import json, sys, wave
import numpy as np

SR = 48000
rng = np.random.default_rng(7)
cues = json.load(open(sys.argv[1]))
TOTAL = cues['total']
N = int(TOTAL * SR) + SR
mus = np.zeros(N)
sfx = np.zeros(N)


def t_(d): return np.arange(int(d * SR)) / SR


def env(n, a=.002, r=.3, sus=0):
    t = np.arange(n) / SR
    e = np.minimum(1, t / max(a, 1e-4)) * np.exp(-t / max(r, 1e-4))
    return e if not sus else np.minimum(1, t / max(a, 1e-4))


def bandnoise(d, lo, hi):
    n = int(d * SR); x = rng.standard_normal(n); X = np.fft.rfft(x); f = np.fft.rfftfreq(n, 1 / SR)
    X[(f < lo) | (f > hi)] = 0; y = np.fft.irfft(X, n); return y / (np.abs(y).max() + 1e-9)


def lowpass(x, cut):
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR); X *= 1 / (1 + (f / cut) ** 4); return np.fft.irfft(X, len(x))


def put(buf, t0, x, g=1.0):
    i = int(t0 * SR)
    if i >= len(buf) or i + len(x) <= 0: return
    j = min(len(buf), i + len(x)); buf[max(i, 0):j] += g * x[max(0, -i):j - i]


# ---------- 효과음 ----------
def boom(d=1.2, f0=90, f1=35, g=1.0):
    t = t_(d); f = f1 + (f0 - f1) * np.exp(-t * 8); ph = 2 * np.pi * np.cumsum(f) / SR
    return g * (np.sin(ph) * env(len(t), .002, d / 3) + .5 * bandnoise(d, 40, 2000) * env(len(t), .001, .12))


def hit(g=.8):
    d = .35; t = t_(d); return g * (.8 * bandnoise(d, 800, 9000) * env(len(t), .001, .05) + np.sin(2 * np.pi * 120 * t * np.exp(-t * 4)) * env(len(t), .001, .1))


def whoosh(d=.35, up=True, g=.4):
    n = int(d * SR); x = bandnoise(d, 300, 6000); e = np.sin(np.linspace(0, np.pi, n)) ** 2
    return g * x * e


def metal(d=.6, base=900, g=.4):
    t = t_(d); x = sum(np.sin(2 * np.pi * base * r * t) * np.exp(-t * (6 + 4 * r)) for r in (1, 1.51, 2.37, 3.1, 4.4))
    return g * x / 3


def drum_tong(g=.9):  # 드럼통 '통' 울림
    d = 1.0; t = t_(d); x = sum(a * np.sin(2 * np.pi * 95 * r * t) * np.exp(-t * k) for r, a, k in ((1, 1, 4), (2.3, .5, 7), (3.9, .3, 10), (5.6, .2, 14)))
    return g * (x + .3 * bandnoise(d, 100, 3000) * env(len(t), .001, .02))


def gavel(g=.8):
    d = .4; t = t_(d); x = sum(np.sin(2 * np.pi * f * t) * np.exp(-t * 30) for f in (220, 540, 1150)) + bandnoise(d, 1000, 5000) * env(len(t), .001, .01)
    return g * x / 2


def ting(g=.35, f=3200):
    t = t_(1.0); return g * (np.sin(2 * np.pi * f * t) + .4 * np.sin(2 * np.pi * f * 2.01 * t)) * np.exp(-t * 4)


def riser(d=1.0, g=.4):
    t = t_(d); f = 200 + 1800 * (t / d) ** 2; ph = 2 * np.pi * np.cumsum(f) / SR
    return g * (np.sin(ph) * .4 + bandnoise(d, 500, 8000) * (t / d) ** 2) * (t / d)


def chord_hit(freqs, d=2.0, g=.35):
    t = t_(d); x = sum(np.sign(np.sin(2 * np.pi * f * t + i)) * .3 + np.sin(2 * np.pi * f * 2 * t) * .3 for i, f in enumerate(freqs))
    return g * lowpass(x, 2500) * env(len(t), .005, d / 2.5)


def click(g=.5):
    t = t_(.12); return g * bandnoise(.12, 2000, 9000) * env(len(t), .0005, .012)


def beep(f=880, d=.18, g=.4):
    t = t_(d); return g * np.sign(np.sin(2 * np.pi * f * t)) * .5 * env(len(t), .002, d / 2.5)


def beam_snd(d=1.7, g=1.0):  # 빔: 저역 굉음 + 고역 지글거림 + 위상 흔들림
    t = t_(d); f = 55 + 15 * np.sin(2 * np.pi * 7 * t); ph = 2 * np.pi * np.cumsum(f) / SR
    body = np.tanh(3 * np.sin(ph)) * .5 + bandnoise(d, 2000, 9000) * .35 * (1 + .5 * np.sin(2 * np.pi * 23 * t))
    return g * body * np.minimum(1, t / .03) * np.clip((d - t) / .35, 0, 1)


for e in cues['events']:
    s, h, ty = e['start'], e['start'] + e['hit'], e['type']
    if ty == 'intro':
        for k, o in enumerate((0, .8, 1.6)): put(sfx, s + o, beep(660, .2, .45)); put(sfx, s + o, boom(.5, 90, 50, .35))
        put(sfx, s + 2.4, beep(1320, .45, .5)); put(sfx, s + 2.4, boom(1.4, 120, 30, 1.0)); put(sfx, s + 2.4, drum_tong(.7)); put(sfx, h, hit(.6))
    elif ty == 'attack':
        if e['style'] == 'chain':
            put(sfx, s + .2, whoosh(.4, g=.5)); put(sfx, h - .3, metal(.8, 700, .5)); put(sfx, h, metal(.5, 500, .7)); put(sfx, h, hit(.7))
        else:
            n = 4 * e['n'] + 3 if e['style'] == 'doc' else 7
            for i in range(n): put(sfx, h - .32 + i * .055, click(.18)); put(sfx, h - .02 + i * .055, hit(.25))
            put(sfx, h, boom(.5, 100, 50, .4))
            if e['style'] == 'aides': put(sfx, h + .1, metal(.6, 800, .35))
    elif ty == 'judge':
        put(sfx, h, gavel(.9)); put(sfx, h + .02, boom(.6, 80, 50, .5))
        if e['verdict'] == 'bad': put(sfx, h, boom(1.5, 60, 28, .9)); [put(sfx, h + .3 + k * .25, ting(.18, 880)) for k in range(3)]
        else: put(sfx, h + .1, ting(.25, 1760))
    elif ty == 'erase':
        put(sfx, h - .15, beam_snd(.5, .6)); put(sfx, h, drum_tong(.5)); put(sfx, h, hit(.6))
    elif ty == 'classchange':
        put(sfx, s, boom(1.2, 120, 40, .8)); put(sfx, h, chord_hit([146.8, 220, 293.7], 1.4, .3)); put(sfx, h, ting(.3, 2349))
    elif ty == 'glint':
        put(sfx, s + .15, ting(.45, 4200)); put(sfx, h - .1, ting(.25, 6100)); [put(sfx, h + k * .022, click(.15)) for k in range(16)]
    elif ty == 'shield':
        put(sfx, s + .05, riser(.35, .3)); put(sfx, h, metal(.9, 600, .6)); put(sfx, h, drum_tong(.5))
    elif ty == 'stamp':
        if e['n'] == 1: put(sfx, h - .4, whoosh(.4, g=.5)); put(sfx, h, boom(1.3, 120, 35, 1.0)); put(sfx, h, drum_tong(.9))
        else: [put(sfx, s + o, drum_tong(.6)) or put(sfx, s + o, boom(.5 if o < .9 else 1.2, 100, 40, .5 if o < .9 else .9)) for o in (.45, .6, .75, .9)]
    elif ty == 'president':
        put(sfx, s + .15, boom(2.5, 140, 25, 1.2)); put(sfx, s + .15, chord_hit([73.4, 110, 146.8, 220], 2.6, .35)); put(sfx, s + .15, whoosh(.5, g=.5))
        put(sfx, s + .8, riser(.8, .35))
        for i in range(5): put(sfx, s + 1.4 + i * .24, ting(.25, 1175 * 2 ** (i / 6)))
        put(sfx, s + 2.5, metal(.6, 450, .6)); put(sfx, s + 2.5, boom(.9, 90, 40, .7))
    elif ty == 'freeze':
        put(sfx, h, gavel(.6))
        for i in range(5): put(sfx, s + .1 + i * .06, click(.4)); put(sfx, s + .1 + i * .06, ting(.1, 2600))
    elif ty == 'decree':
        put(sfx, s + .15, whoosh(.5, g=.4)); put(sfx, h - .1, beam_snd(.8, .8)); put(sfx, h, boom(2.0, 130, 25, 1.1)); put(sfx, h, chord_hit([73.4, 110, 146.8], 1.8, .35))
    elif ty == 'hypernova':
        put(sfx, s, whoosh(.4, g=.4))
        for o in (.35, .6, .85): put(sfx, s + o, click(.9)); put(sfx, s + o, metal(.3, 1200, .3))
        put(sfx, s + 1.0, riser(.9, .55))
        put(sfx, s + 2.0, beam_snd(1.7, 1.0)); put(sfx, s + 2.0, boom(4.0, 160, 22, 1.6))
        put(sfx, s + 2.0, chord_hit([55, 82.4, 110, 164.8], 3.4, .45))
        for o in (2.4, 3.0): put(sfx, s + o, boom(1.0, 120, 40, .8))
        put(sfx, s + 3.3, metal(1.2, 330, .5)); put(sfx, s + 4.1, ting(.3, 1760))
    elif ty == 'hydrogen':
        put(sfx, s + .1, ting(.4, 2093)); put(sfx, s + .6, boom(3.0, 130, 25, 1.3)); put(sfx, s + .6, bandnoise(2.2, 30, 3000) * env(int(2.2 * SR), .01, .7) * .8)
        put(sfx, s + 2.0, click(.9)); put(sfx, s + 2.0, ting(.3, 3136))
    elif ty == 'wins':
        put(sfx, s, boom(2.0, 140, 30, 1.1)); put(sfx, s, chord_hit([146.8, 185, 220, 293.7], 2.6, .4)); put(sfx, s + 1.2, drum_tong(.6))

for L in cues.get('levels', []):  # 각성(아우라 진화) 순간
    if L['lv'] < 4: put(sfx, L['t'], riser(.4, .25)); put(sfx, L['t'] + .05, chord_hit([110 * L['lv'] / 2 + 110, 220 * L['lv'] / 2 + 165], 1.2, .25)); put(sfx, L['t'], ting(.3, 1568 + 200 * L['lv']))

# ---------- 배경 비트 ----------
pres = next(e for e in cues['events'] if e['type'] == 'president')
hn = next(e for e in cues['events'] if e['type'] == 'hypernova')
dis = next(e for e in cues['events'] if e['type'] == 'disclaimer')
P0, BPM = pres['start'], 100
beat = 60 / BPM


def kick(g=.9):
    t = t_(.4); f = 45 + 110 * np.exp(-t * 30); return g * np.sin(2 * np.pi * np.cumsum(f) / SR) * env(len(t), .001, .15)


def tom(f=110, g=.5):
    t = t_(.5); return g * np.sin(2 * np.pi * f * t * (1 - .2 * t)) * env(len(t), .001, .14)


tb = .0; i = 0
while tb < dis['start'] + 1.0:
    epic = tb >= P0 + .2
    silent = (P0 - .05 < tb < P0 + .15) or (hn['start'] + 1.85 < tb < hn['start'] + 2.0) or tb < 2.4
    if not silent:
        if i % 4 == 0 or (epic and i % 2 == 0) or tb >= P0 + .2: put(mus, tb, kick(.85 if epic else .7))
        if i % 4 == 2 and not epic: put(mus, tb, tom(98, .45))
        if i % 8 == 7: put(mus, tb + beat / 2, tom(130, .4))
        put(mus, tb + beat / 2, bandnoise(.05, 6000, 12000) * env(int(.05 * SR), .001, .015) * (.12 if not epic else .18))
    tb += beat; i += 1
# 드론: 전반은 D 저음 펄스, 후반은 장엄한 화음 패드
t = np.arange(N) / SR
drone = np.sin(2 * np.pi * 36.7 * t) * .25 + np.sin(2 * np.pi * 73.4 * t) * .15 * (.6 + .4 * np.sin(2 * np.pi * t * BPM / 60 / 2))
pad = np.zeros(N)
prog = [[73.4, 110, 146.8, 174.6], [58.3, 116.5, 146.8, 174.6], [87.3, 130.8, 174.6, 220], [65.4, 130.8, 164.8, 196]]
bar = beat * 4; k = 0; tb = P0 + .2
while tb < dis['start'] + 2:
    seg = t_(bar * 1.02); ch = prog[k % 4]
    x = sum(np.sin(2 * np.pi * f * seg + .3 * np.sin(2 * np.pi * 5 * seg)) + .4 * np.sin(2 * np.pi * f * 2.005 * seg) for f in ch) / len(ch)
    put(pad, tb, x * np.minimum(1, seg / .3) * np.minimum(1, (bar * 1.02 - seg) / .2)); tb += bar; k += 1
gate = np.ones(N)
for a, b in ((P0 - .05, P0 + .15), (hn['start'] + 1.85, hn['start'] + 2.0)): gate[int(a * SR):int(b * SR)] = 0
gate = np.convolve(gate, np.ones(480) / 480, mode='same')
pre = (t < P0).astype(float)
mus += drone * gate * (.7 * pre + .5 * (1 - pre)) + pad * gate * (1 - pre) * .45
mus *= np.clip((dis['start'] + 3.0 - t) / 2.5, 0, 1)

mix = .55 * mus + sfx
mix = np.tanh(mix * 1.2) / np.tanh(1.2)
mix = mix[:int(TOTAL * SR)]
mix /= np.abs(mix).max() / .95
st = np.stack([mix, np.roll(mix, 24) * .98], 1)
with wave.open(sys.argv[2], 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((st * 32767).astype('<i2').tobytes())
print('wrote', sys.argv[2], f'{len(mix) / SR:.2f}s')
