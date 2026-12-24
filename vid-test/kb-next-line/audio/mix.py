"""다음 한 줄 · the mix.   LIB=<library> <library>/.venv/bin/python audio/mix.py   → build/mix.wav + build/mix_report.json
One narrator stands about 10 dB in front of everything; whatever is louder than that under a line steps back by exactly as much as it has to.
Between the lines the film may be loud. Twice it is silent."""
from kit import *
import soundfile as sf
from scipy.signal import resample_poly

VOICE = -17.0                                                              # LUFS of a spoken line in this domain; the master is levelled at the end
LINE = {'L09': -.5, 'L13': -1.0, 'L14': -1.5, 'L16': 1.0}
# how loud each part of the score is when nobody speaks (LUFS over the part): the story's own dynamics
PARTS = {'S0': [(0, 12.2, -20.0)], 'S1': [(11.9, 17.0, -23), (17.0, 19.45, -12.6), (19.45, 21.95, -23), (21.95, 24.6, -16)], 'S2': [(24.4, 27.4, -21), (27.4, 29.4, -17.0), (29.4, 34.6, -16.2)], 'S3': [(33.4, 37.0, -17.5), (37.0, 41.6, -14.2)],
         'S4': [(41.4, 48.6, -17.5), (48.6, 53.4, -24), (53.4, 57.4, -20)], 'S5': [(55.4, 61.4, -20.5), (61.4, 65.6, -14.0)], 'S6': [(65.4, 70.2, -18.5), (70.2, 74.4, -15.8)], 'S7': [(73.8, 79.1, -15.2), (79.1, 81.8, -14.0), (81.8, 84.6, -12.2)],
         'S9': [(92.4, 95.7, -24), (95.7, 100.7, -14.5), (100.7, 102.4, -12.8), (102.4, 108.8, -18.5)], 'S10': [(107.4, 112.3, -11.8), (112.3, 116.4, -24.5), (117.4, 122.5, -17.0)]}
CEIL = -2.1                                                                 # dBFS; keeps the peaks between samples under -1.2 dBTP, so the library's mux only turns the film up or down as a whole and never rides it
GAP, WORLD_GAP = 12.0, 12.0                                                # under a line the music, and the rest of the world, stay this far below it
MOST = {'L16': 10.5}                                                        # …except on the last hill, where the theme is what is being said


def lines():
    out = []
    for k, t in TL['VO'].items(): out.append((k, t, t + TL['VOLEN'][k]))
    return out
WORDS = json.load(open(os.path.join(HERE, 'voice/out/words.json'), encoding='utf-8'))
def heard():
    """Speech recognition is loose about where a line begins and ends (up to 0.6 s early): the first and last word times come from the sound itself, so that the first beat of a chapter is not turned down before anybody speaks"""
    for k, w in WORDS.items():
        x, fs = sf.read(os.path.join(HERE, 'voice/out', k + '.wav'), dtype='float64', always_2d=True); h = int(.01 * fs); e = 10 * np.log10((x.mean(1)[:len(x) // h * h].reshape(-1, h) ** 2).mean(1) + 1e-10); on = np.nonzero(e > np.percentile(e, 95) - 32)[0]; w[0][1] = on[0] * .01; w[-1][2] = (on[-1] + 1) * .01
heard()
def spoken(pre=.10, post=.16, join=.42):
    """The moments in which words are being said, small gaps closed"""
    iv = []
    for k, t, _ in lines():
        for w, a, b in WORDS[k]:
            if iv and t + a - pre - iv[-1][1] < join: iv[-1][1] = t + b + post
            else: iv.append([t + a - pre, t + b + post])
    return iv
def ramped(iv, att=.14, rel=.42):
    """0 … 1 around intervals, moving like a hand on a fader (it starts before the word)"""
    y = np.zeros(N); T = np.arange(N) / SR
    for a, b in iv:
        i, j = max(0, int((a - att) * SR)), min(N, int((b + rel) * SR)); t = T[i:j]; u = np.clip((t - (a - att)) / att, 0, 1); d = np.clip(1 - (t - b) / rel, 0, 1); e = np.minimum(u, d); y[i:j] = np.maximum(y[i:j], .5 - .5 * np.cos(np.pi * e))
    return y


def voice():
    out = np.zeros((N + 2 * SR, 2))
    for k, t, _ in lines():
        x, fs = sf.read(os.path.join(HERE, 'voice/out', k + '.wav'), dtype='float64', always_2d=True); x = x.mean(1); g = np.gcd(SR, fs); x = resample_poly(x, SR // g, fs // g); x = np.concatenate([x, np.zeros(int(.6 * SR))])
        x = hp(x, 78, 3); x = peak(x, 240, -2.2, 1.1); x = peak(x, 520, -1.0, 1.4); x = peak(x, 3300, 2.4, .8); x = shelf(x, 8200, 2.2)
        x = x * db(-18 - lufs(np.stack([x, x], 1))); s = bp(x, 5200, 9800, 2); e = np.sqrt(np.maximum(1e-12, uniform_filter1d(s * s, int(.004 * SR)))); x = x - s * (1 - np.minimum(1, (db(-33) / e)) ** .6)                                       # s-sounds
        x = comp(x, -19, 2.6, .006, .10); x = comp(x, -9, 6, .001, .05); y = np.stack([x, x], 1); x = x * db(VOICE + LINE.get(k, 0) - lufs(y)); n = len(x); u = t + np.arange(n) / SR
        if k == 'L13':                                                     # the narrator is in the drawer, and the drawer closes on him
            c = np.interp(u, [0, 88.55, 90.05, 200], [0, 0, 1, 1]); w = sweep(x, 12000 * (620 / 12000) ** c, .8, 'low'); w = w + .9 * c * bp(w, 210, 520); x = np.where(c > 0, w * (1 - .42 * c), x)
        if k == 'L14': c = np.clip((u - t) / 1.9, 0, 1) ** 1.4; x = sweep(x, 1500 * (12000 / 1500) ** c, .75, 'low') * (.92 + .08 * c)
        st = stereo(x, 0); rm = dict(L13=(.35, .12, .10), L14=(1.4, .6, .10), L15=(2.6, .9, .11), L16=(1.6, .6, .09), L17=(1.2, .45, .08)).get(k, (.32, .15, .055)); st = st + wet(st, rt=rm[0], size=rm[1], pre=.012, bright=.45) * rm[2] * 1.8; i = int(t * SR); out[i:i + n] += st[:len(out) - i]
    return out[:N]


def ride(name, x):
    """Section by section to its written loudness, joined with short crossfades"""
    T = np.arange(N) / SR; pts = []
    for a, b, lv in PARTS[name]: k = db(lv - lufs(x[int(max(0, a) * SR):int(min(b, DUR) * SR)])); pts += [(a, k), (b - .02, k)]
    t, v = zip(*pts); return x * np.interp(T, t, v)[:, None]


def duck(x, iv, gap, most):
    """Per line: how much must this bed step back to stay `gap` under the voice? No more than `most`"""
    g = np.zeros(N); info = {}
    for k, t, e in lines():
        a, b = t + WORDS[k][0][1], t + WORDS[k][-1][2]; m = lufs(x[int(a * SR):int(b * SR)]); need = np.clip(m - (VOICE + LINE.get(k, 0) - gap), 0, min(most, MOST.get(k, 99))); info[k] = (round(m, 1), round(float(need), 1)); mine = [i for i in iv if i[1] > a and i[0] < b]; g = np.maximum(g, ramped(mine) * need)
    return db(-g)[:, None], info


def main():
    V = voice(); iv = spoken(); mus = np.zeros((N, 2))
    for k in PARTS: mus += ride(k, read('mus_' + k)[:N])
    fx, pr, am = read('fx')[:N], read('print')[:N], read('amb')[:N]
    # one thump at a time: where the actions hit low, the music's low end makes room for 120 ms
    low = lp(fx.mean(1), 130, 2); e = np.sqrt(uniform_filter1d(low * low, int(.02 * SR)) + 1e-12); sc = 1 - .5 * np.clip((e - .05) / .25, 0, 1); ml = lp(mus, 120, 2); mus = mus - ml * (1 - lp(sc, 12, 1))[:, None]
    # speech and music share 1–4 kHz: the music's middle opens while words are said, and only then is it turned down
    A = ramped(iv)[:, None]; dip = peak(peak(mus, 2300, -4.0, .7), 420, -1.5, .9); mus = mus * (1 - A) + dip * A
    gm, im = duck(mus, iv, GAP, 15); world = fx + pr; gw, iw = duck(world, iv, WORLD_GAP, 15); ga, ia = duck(am, iv, 22, 8); mus, world, am = mus * gm, world * gw, am * ga
    x = V + mus + world + am
    # the master: the lowest octave held, the loud parts tied together, a ceiling
    x = shelf(peak(hp(x, 28, 2), 205, -1.6, .8), 5200, 1.2); x = comp(x, -9, 1.6, .025, .25); g = -14 - lufs(x)
    for _ in range(3): y = limit(x * db(g), db(CEIL)); g += -14 - lufs(y)
    y = limit(x * db(g), db(CEIL)); y[int(90.76 * SR):int(92.49 * SR)] = 0; y[-int(.02 * SR):] *= np.linspace(1, 0, int(.02 * SR))[:, None]
    sf.write(os.path.join(HERE, 'build/mix.wav'), y.astype(np.float32), SR, subtype='PCM_24')
    for n, s in (('v', V), ('m', mus), ('w', world), ('a', am)): write('bus_' + n, s)
    # ── report ──
    up = resample_poly(y, 4, 1, axis=0); rep = dict(lufs=round(lufs(y), 2), true_peak_db=round(20 * np.log10(np.abs(up).max()), 2)); tt, st = loud_blocks(y, 3.0, .5); k = st > -40; rep['LRA'] = round(float(np.percentile(st[k], 95) - np.percentile(st[k], 10)), 1); rows = []
    bed = mus + world + am
    for k, t, e in lines(): a, b = int((t + WORDS[k][0][1]) * SR), int((t + WORDS[k][-1][2]) * SR); rows.append((k, lufs(V[a:b]), lufs(bed[a:b]), lufs(mus[a:b]) if np.abs(mus[a:b]).max() > 1e-5 else -99, im[k][1], iw[k][1]))
    rep['lines'] = [dict(id=r[0], voice=round(r[1], 1), bed=round(r[2], 1), front=round(r[1] - r[2], 1), music=round(r[3], 1), music_down=r[4], world_down=r[5]) for r in rows]
    X = np.abs(np.fft.rfft(y.mean(1))) ** 2; f = np.fft.rfftfreq(len(y), 1 / SR); tot = X[f > 20].sum(); rep['bands_db'] = {n: round(10 * np.log10(X[(f >= a) & (f < b)].sum() / tot), 1) for n, a, b in (('20-60', 20, 60), ('60-120', 60, 120), ('120-250', 120, 250), ('250-500', 250, 500), ('500-1k', 500, 1000), ('1-2k', 1000, 2000), ('2-4k', 2000, 4000), ('4-8k', 4000, 8000), ('8-16k', 8000, 16000))}; rep['gain'] = round(float(g), 2)
    json.dump(rep, open(os.path.join(HERE, 'build/mix_report.json'), 'w'), ensure_ascii=False, indent=1)
    print(f"mix {rep['lufs']} LUFS   LRA {rep['LRA']}   true peak {rep['true_peak_db']} dBTP   master gain {rep['gain']:+} dB\nbands {rep['bands_db']}")
    for r in rep['lines']: print(f"  {r['id']}  voice {r['voice']:6.1f}  bed {r['bed']:6.1f}  → in front by {r['front']:4.1f} dB   (music −{r['music_down']}, world −{r['world_down']})")


if __name__ == '__main__': main()
