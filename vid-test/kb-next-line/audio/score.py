"""다음 한 줄 · the score.   LIB=<library> <library>/.venv/bin/python audio/score.py [S0 S3 …]   → build/stems/mus_<section>.wav

The years are the melody: digits are read as degrees of the scale (1 the tonic, 8 its octave, 9 the ninth, 0 a rest).
  1963 = 1 9 6 3  the theme      1970 = 1 9 7 ·      1988 = 1 9 8 8      1995 = 1 9 9 5      1967 = 1 9 6 7 (the housing bank)
  2001 = 2 · · 1  two become one  2003 = 2 · · 3      2008 = 2 · · 8      2019 = 2 · 1 9      2022 = 2 · 2 2      2026 = 2 · 2 6  left hanging
Every year of the first half begins 1–9: that leap is '국민'. It answers the word whenever the narrator says it.
Parts: gayageum = the passbook · clarinet = 국민 씨 · horn = the bank · the printer (foley) = the drummer."""
import sys
from kit import *

MAJ, MIN = [0, 2, 4, 5, 7, 9, 11], [0, 2, 3, 5, 7, 8, 10]
def deg(d, root, sc=MAJ): return None if d == 0 else root + sc[(d - 1) % 7] + 12 * ((d - 1) // 7)
def year(y, root, sc=MAJ): return [deg(int(c), root, sc) for c in str(y)]
D4, G4, A4, B3, C4, E4, Fs4 = 62, 67, 69, 59, 60, 64, 66
OUT = {}
def section(f): OUT[f.__name__] = f; return f
def strike(job, col_t):   # the first pin of a printed line at or after a time
    return next(t for t, n in next(p for p in TL['prints'] if p['id'] == job)['s'] if t >= col_t - 1e-6)


# ───────────────────────── S0 · cover ─────────────────────────  D, the printer conducts: one character, one note
@section
def S0():
    s = Score('g', 'low', 'air'); r = rng('S0')
    th = year(1963, D4); on = [0, strike('S0A', (16 - 7) / 24), strike('S0A', (32 - 7) / 24), strike('S0A', (48 - 7) / 24)]          # 국 · 민 · 은 · 행 = 1 · 9 · 6 · 3
    for i, (t, m) in enumerate(zip(on, th)): s.x('g', gaya(m, [2.2, 2.0, 1.8, 3.4][i], [.95, .80, .74, .72][i], [.0, .26, .30, .50][i], onset=.30), t, 1.5, [-.12, .16, -.02, .08][i])
    s.x('g', gaya(D4 - 12, 2.6, .9, 0), 0, 0, -.2); s.n('low', 'contrabass_pizz', 0, 'D2', 1.6, .85, tight=True, g=2); s.n('low', 'frame_drum', 0, 'large', None, .75, g=1, tight=True)
    for t, v in zip(on[1:], (.35, .45, .40)): s.n('low', 'frame_drum', t, 'small', None, v, .25, -4, tight=True)
    for t, p in ((on[2], 'B1'), (on[3], 'D2')): s.n('low', 'contrabass_pizz', t, p, 1.0, .55, g=-1)
    # the carriage flies back over the strings
    run = [50, 52, 54, 57, 59, 62, 64, 66, 69]
    for i, m in enumerate(run): s.x('g', gaya(m, .5, .30 + .03 * i, 0, snap=.05), 3.22 + i * .062 - i * i * .0012, -5, -.35 + i * .08)
    # 김 국 민 님
    for tt, m, v, d in ((3.92, 57, .55, 1.0), (3.92 + 16 / 24, D4, .56, 1.2), (3.92 + 32 / 24, D4 + 14, .60, 1.8), (3.92 + 56 / 24, 69, .46, 2.0)): s.x('g', gaya(m, d, v, .32), strike('S0B', tt), -1.5, .1)
    for t, p, v in ((3.96, 'D2', .55), (5.29, 'B1', .45), (6.63, 'E2', .42), (7.33, 'A1', .5), (8.0, 'D2', .5), (8.67, 'F#2', .38), (9.33, 'G2', .42), (10.05, 'A1', .55)): s.n('low', 'contrabass_pizz', t, p, 1.1, v, -.05)
    for t, m, v in ((7.33, 54, .32), (7.34, 59, .30), (9.33, 59, .32), (9.34, 64, .30)): s.x('g', gaya(m, 1.4, v, .2), t, -4, -.2)
    # "…국민," and the same two notes again: "…국민."
    for t0, v in ((8.10, .66), (9.985, .0)):
        if v: s.x('g', gaya(D4, .7, v, 0), t0, -1, .05); s.x('g', gaya(D4 + 14, 1.3, v, .3, onset=.2), t0 + .167, -1, .15); s.n('air', 'glockenspiel', t0 + .167, D4 + 38, 1.2, .25, .2, -9)
    # 1963.02.01. at the speed of the head
    for i, c in enumerate('1963.02.01.'):
        m = deg(int(c), D4) if c.isdigit() else None
        if m: s.x('g', gaya(m, 1.6, .72, .25), strike('S0C', 10.05 + i * 8 / 150), 0, -.1 + i * .04)
    s.x('g', gaya('D3', 1.4, .85, 0), 10.62, 0); s.n('low', 'contrabass_pizz', 10.62, 'D2', 1.3, .8, g=1, tight=True); s.n('low', 'frame_drum', 10.62, 'large', None, .55, g=0, tight=True)
    # into the ink: a drone that opens downwards
    for p, v in (('D2', .55), ('A2', .4)): s.n('air', 'contrabass', 10.55, p, 1.42, v, attack=1.2, release=.05, g=-3)
    s.n('air', 'cellos', 10.7, 'D3', 1.28, .5, attack=1.1, release=.05, g=-5); s.n('air', 'sus_cymbal', 10.35, 'bow', 1.62, .5, .2, -8)
    dry = s.bus['g'].b + s.bus['low'].b; return dry + wet(dry, rt=.75, size=.22, pre=.006, bright=.55) * .55 + s.bus['air'].b + wet(s.bus['air'].b, rt=1.8, size=.6) * .5, s


# ───────────────────────── S1 · 1963 ─────────────────────────  D minor on an old record; the door opens and so does the sound
@section
def S1():
    B = lambda b: at('S1', b); old, new = Score('m'), Score('str', 'solo', 'sparkle', 'low')
    m63 = year(1963, 50, MIN)
    for i, m in enumerate(m63):   # the theme in the minor, one note a beat, cellos and bassoon
        d = 3.0 * .8333 if i == 3 else .88
        old.n('m', 'cellos', B(i), m, d, .62, .0, 1, attack=.06, release=.35); old.n('m', 'bassoon', B(i), m, d, .42, 0, -4, attack=.05)
    for p, d, v, g in (('D2', 2.5, .55, 0), ('A2', 1.6, .42, -2)): old.n('m', 'contrabass', B(0) + .02, p, d, v, attack=.5, g=g)
    old.ch('m', 'violas', B(0), ['F3', 'A3'], 1.66, .36, attack=.6, g=-3); old.n('m', 'violas', B(2), 'G3', .84, .4, attack=.12, g=-3); old.n('m', 'violas', B(3), 'Bb3', 1.68, .4, attack=.2, g=-3); old.n('m', 'violas', B(5), 'C#4', .85, .5, attack=.1, g=-2)
    old.n('m', 'contrabass', B(3), 'Bb1', 1.7, .5, attack=.15); old.n('m', 'contrabass', B(5), 'A1', .84, .6, attack=.05, g=1); old.n('m', 'violins', B(4), 'G4', .85, .4, attack=.3, g=-3); old.n('m', 'violins', B(5), 'G4', .84, .55, attack=.1, g=-1)
    for b, v, k in ((0, .7, 'lo'), (1, .35, 'hi'), (2, .45, 'lo'), (2.5, .3, 'hi'), (3, .6, 'lo'), (4, .4, 'hi'), (4.5, .4, 'lo'), (5, .55, 'lo'), (5.25, .4, 'hi'), (5.5, .5, 'lo'), (5.75, .55, 'hi')): old.n('m', 'log_drum', B(b), k, None, v, g=-4)
    n = 14
    for i in range(n): old.n('m', 'timpani', B(4) + i * 1.6667 / n, 'D3' if i < n / 2 else 'A2', .5, .15 + .5 * (i / n) ** 1.6, g=-3)
    o = old.bus['m'].b.mean(1); t = np.arange(N) / SR; wow = .0012 * np.sin(2 * np.pi * .9 * t) * SR / (2 * np.pi * .9) ; idx = np.arange(N) + wow; o = np.interp(idx, np.arange(N), o)
    o = peak(hp(lp(o, 3000, 3), 190, 2), 950, 4, .8); o = np.tanh(o * 2.6) / 2.2; o = np.stack([o, o], 1) * 1.35; o += wet(o, rt=.5, size=.15, bright=.2) * .3
    # ── the door ──
    b6 = B(6)
    for p, v in (('D2', .85), ('D3', .7)): new.n('low', 'timpani', b6, p, 1.6, v, g=2, tight=True)
    new.n('low', 'gran_cassa', b6, 'hit', None, .7, g=-1, tight=True); new.n('sparkle', 'sus_cymbal', b6 - .02, 'hit', None, .55, .1, -5)
    th = year(1963, D4); ch = [(['D2', 'A2'], ['D3', 'A3'], ['F#4', 'A4']), (['D2', 'A2'], ['E3', 'A3'], ['F#4', 'A4']), (['G1', 'G2'], ['D3', 'B3'], ['G4', 'D5'])]
    for i in range(3):
        cb, ce, vi = ch[i]; t = B(6 + i); d = .86
        new.ch('str', 'contrabass', t, cb, d, .7, 0, 0, attack=.03, release=.5); new.ch('str', 'cellos', t, ce, d, .68, .3, 0, attack=.03, release=.5); new.ch('str', 'violas', t, vi, d, .6, .12, -1, attack=.03, release=.5)
        new.n('solo', 'horn', t, th[i], d + .04, .78, -.25, 2.5, attack=.02, release=.4); new.n('str', 'violins', t, th[i] + 12, d + .05, .72, -.35, 1.5, attack=.03, release=.5); new.n('str', 'violins_trem', t, th[i] + 12, d, .42, -.4, -5)
        for k, q in enumerate(([62, 69, 74], [64, 69, 76], [67, 71, 79])[i]): new.n('sparkle', 'harp', t + k * .045, q + 12, 1.4, .55, .35, -2)
        new.n('sparkle', 'glockenspiel', t, th[i] + 24, 1.6, .42, .15, -6)
    # ── the child: only a violin, a harp, and the third of the scale ──
    t = B(9); new.n('solo', 'violin', t, 78, 1.70, .5, -.1, 1, attack=.10, release=.3); new.n('solo', 'violin', B(11), 76, .86, .46, -.1, 1, attack=.05, release=.35)
    for k, p in enumerate(('G2', 'D3', 'B3', 'D4', 'F#4')): new.n('sparkle', 'harp', t + k * .11, p, 2.4, .42, .25, 0)
    new.ch('str', 'cellos', t, ['G2', 'D3'], 1.7, .32, .25, -4, attack=.35, release=.6); new.n('str', 'violas', t, 'B3', 1.7, .30, .1, -4, attack=.35, release=.6)
    for k, p in enumerate(('A2', 'E3', 'A3', 'D4', 'G4')): new.n('sparkle', 'harp', B(11) + k * .075, p, 1.4, .38, .25, 0)
    new.ch('str', 'cellos', B(11), ['A2', 'E3'], .85, .34, .25, -4, attack=.15, release=.5); new.n('str', 'violas', B(11), 'D4', .85, .32, .1, -4, attack=.15, release=.5)
    # ── the gold plate comes down on the child ──
    t = B(12); new.n('solo', 'violin', t, 74, 1.9, .52, -.1, 1, attack=.05, release=.8); new.ch('str', 'cellos', t, ['D2', 'A2', 'F#3'], 1.75, .46, .25, -2, attack=.12, release=.6); new.ch('str', 'violas', t, ['A3', 'D4'], 1.75, .42, .1, -2, attack=.12, release=.6); new.n('str', 'violins', t, 81, 1.7, .34, -.35, -4, attack=.3, release=.7); new.n('solo', 'horn', t, 'D3', 1.7, .4, -.25, -3, attack=.1)
    for k, p in enumerate((62, 66, 69, 74, 78, 81, 86)): new.n('sparkle', 'harp', t + k * .06, p, 2.0, .5, -.1 + k * .08, 0)
    for k, (dt, p) in enumerate(((0, 86), (.21, 90), (.42, 93), (.83, 98), (1.04, 93), (1.46, 90))): new.n('sparkle', 'glockenspiel', t + dt, p, 1.4, .34 - .03 * k, .3 - .1 * k, -6)
    # up the harp and out of the door: G major is next
    for k, p in enumerate((55, 57, 59, 60, 62, 64, 66, 67, 69, 71, 74, 76, 79)): new.n('sparkle', 'harp', 24.08 + k * .031, p, .9, .28 + .022 * k, -.3 + .05 * k, -2)
    a = new.bus['str'].b + new.bus['solo'].b * 1.0 + new.bus['sparkle'].b; w = wet(a, rt=2.5, size=.8, pre=.02, bright=.6); lo = new.bus['low'].b
    n_ = a + w * .75 + lo + wet(lo, rt=1.8, size=.7, bright=.3) * .35; old.used |= new.used; old.log += new.log; return o * curve([(0, 1), (b6 - .01, 1), (b6 + .05, 0), (DUR, 0)])[:, None] + n_, old


# ───────────────────────── S2 · 1970 ─────────────────────────  G, six eight, a boy's band: ukulele, clarinet, bassoon, toys
@section
def S2():
    s = Score('uke', 'wind', 'toy', 'low', 'big'); T0 = SEC['S2']['t0']; e = lambda n: T0 + n * .25
    CH = {'G': (43, 50, [67, 71, 74, 79]), 'Em': (40, 47, [67, 71, 76, 79]), 'C': (48, 43, [67, 72, 76, 79]), 'D7': (38, 45, [66, 72, 74, 78]), 'Bm': (47, 42, [66, 71, 74, 78])}
    for bar, (c1, c2) in enumerate((('G', 'Em'), ('Bm', 'D7'))):
        for h, c in enumerate((c1, c2)):
            lo, lo2, ps = CH[c]; t = e(bar * 6 + h * 3); s.n('wind', 'bassoon_stac', t, lo, .3, .62, .3, 2)
            for k, v in ((1, .38), (2, .46)):
                for j, p in enumerate(ps if k == 2 else ps[::-1]): s.n('uke', 'ukulele', t + k * .25 + j * .011, p, .34, v, -.35, -1)
            s.n('uke', 'ukulele', t, ps[0] - 12, .5, .5, -.3, 0)
    m = year(1970, G4)   # 1 9 7 · : the rest is where the coin goes
    for k, (a, p, d) in enumerate(((0, m[0], .62), (3, m[1], .62), (6, m[2], .80))): s.n('wind', 'clarinet', e(a), p, d, .56, -.05, 1, attack=.01, release=.12); s.n('toy', 'glockenspiel', e(a), p + 12, .9, .34, .25, -7)
    for a, p, v in ((9, 74, .4), (10, 72, .4), (11, 71, .44)): s.n('wind', 'clarinet_stac', e(a), p, .2, v, -.05, 0)
    for k in range(12): s.n('toy', 'woodblock', e(k), 'a' if k % 3 == 0 else 'b', None, .34 if k % 3 == 0 else .18, .4, -9)
    # three coins, three sizes of pig: the chord climbs a semitone and the band gets fatter
    for i, (t, root) in enumerate(zip(K['coins'], (43, 44, 45))):
        for p in (root + 24, root + 28, root + 31, root + 36): s.n('toy', 'violins_pizz', t, p, .5, .55 + .12 * i, .1, -1 + i); s.n('uke', 'ukulele', t + .01 * (p % 5), p, .5, .55, -.3, -1)
        s.n('wind', 'bassoon_stac', t, root, .4, .8, .25, 3); s.n('toy', 'xylophone', t, root + 36, .5, .5, .3, -4); s.n('wind', 'clarinet_stac', t, root + 31, .3, .6 + .1 * i, -.1, 0)
        if i: s.n('big', 'trombone_stac', t, root, .4, .6 + .1 * i, -.2, 0); s.n('big', 'horn_stac', t, root + 12, .4, .55 + .1 * i, -.3, -1)
        if i == 2: s.n('big', 'tuba', t, root - 12, .55, .85, .2, 3, attack=.01); s.n('low', 'timpani', t, root, 1, .7, g=1); s.n('low', 'bass_drum', t, None, None, .6, g=-2)
        for k, (dt, iv) in enumerate(((.25, 24), (.375, 28), (.5, 31), (.625, 35))):
            if i < 2: s.n('toy', 'glockenspiel', t + dt, root + iv + 24, .4, .22 + .05 * i, .3, -9)
    # the run at the door
    sc = [57, 59, 61, 62, 64, 66, 67, 69, 71, 73, 74, 76, 78, 79, 81, 82]
    for k, p in enumerate(sc):
        t = 29.52 + (30.5 - 29.52) * (k / 16) ** .92; s.n('wind', 'clarinet_stac', t, p, .12, .42 + .022 * k, -.1, 0); s.n('toy', 'xylophone', t, p + 12, .2, .32 + .02 * k, .25, -4)
        if k % 2 == 0: s.n('low', 'snare2', t, 'taps', .1, .25 + .02 * k, .1, -8)
    # stuck: everybody lands on the wrong chord
    t = K['s2b']
    for inst, p, v, g in (('tuba_stac', 38, .9, 4), ('trombone_stac', 45, .85, 2), ('bassoon_stac', 39, .9, 3), ('horn_stac', 56, .7, 0), ('clarinet_stac', 68, .7, 0)): s.n('big', inst, t, p, .45, v, 0, g, tight=True)
    s.n('low', 'clash', t, 'short', .35, .5, .1, -8, tight=True); s.n('low', 'bass_drum', t, None, None, .7, g=0, tight=True)
    for k in range(6):   # heave … heave
        a = 30.75 + k * .2083; s.n('big', 'violins_trem', a, 69 + k, .24, .34 + .07 * k, -.2, -4, attack=.02, release=.06); s.n('wind', 'clarinet', a, 57 + k, .22, .34 + .06 * k, 0, -3, attack=.02, release=.04)
        s.n('big', 'tuba_stac', 30.75 + k * .2083, 38 + (k % 2), .2, .4 + .05 * k, .2, -1)
    for i in range(38): s.n('low', 'snare2', 30.72 + i * .0333, 'on', .06, .10 + .30 * (i / 38) ** 1.5, .1, -11, tight=True)
    # out it flies, and he has it
    for k, p in enumerate((67, 71, 74, 79, 83, 86, 91, 95)): s.n('toy', 'glockenspiel', 32.16 + k * .066, p, .6, .30 + .03 * k, -.4 + k * .1, -5); s.n('wind', 'flute_stac', 32.16 + k * .066, p - (12 if p > 84 else 0), .12, .5, -.2 + k * .05, -3)
    t = K['book']
    for p in (55, 59, 62, 67, 71, 74, 79): s.n('uke', 'ukulele', t + (p - 55) * .0012, p, .9, .7, -.25, 1); s.n('toy', 'violins_pizz', t, p + 12 if p < 67 else p, .5, .6, .15, -2)
    s.n('wind', 'bassoon_stac', t, 43, .4, .8, .25, 3); s.n('wind', 'clarinet', t, 79, .62, .62, -.1, 1, attack=.01, release=.08); s.n('toy', 'triangle', t, 'open', 1.2, .5, .3, -8); s.n('low', 'claps', t, 'group', None, .45, 0, -9); s.n('wind', 'bassoon_stac', t + .375, 50, .25, .5, .25, 1); s.n('toy', 'glockenspiel', t + .375, 86, .5, .35, .3, -6); s.n('toy', 'glockenspiel', t + .5, 91, .6, .4, .3, -6)
    x = sum(s.bus[k].b for k in s.bus); return x + wet(x, rt=.62, size=.25, pre=.005, bright=.5) * .62, s


# ───────────────────────── S3 · 1988 ─────────────────────────  A, city pop on a cassette: 1 9 8 8 is the brass riff
def kick80(v=.9): n = int(.32 * SR); t = np.arange(n) / SR; f = 47 + 120 * np.exp(-t * 42); return (np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 11) + .35 * bp(rng('k').standard_normal(n), 1500, 6000) * np.exp(-t * 260)) * .62 * v
def snare80(v=.8, seed=0):   # the gate: a big room that is shut after a sixth of a second
    n = int(.5 * SR); t = np.arange(n) / SR; r = rng('sn', seed); x = .55 * np.sin(2 * np.pi * (188 + 60 * np.exp(-t * 60)) * t) * np.exp(-t * 24) + .28 * np.sin(2 * np.pi * 331 * t) * np.exp(-t * 32) + .62 * hp(r.standard_normal(n), 1400) * np.exp(-t * 21) * .42
    y = stereo(x); w = wet(y, rt=1.5, size=.7, pre=.0, bright=.9) * 2.3 * np.where(t < .17, 1, np.exp(-(t - .17) * 60))[:, None]; return (y * .8 + w) * .62 * v
def hat80(v=.5, op=False, seed=0): n = int((.26 if op else .055) * SR); t = np.arange(n) / SR; x = sum(np.sign(np.sin(2 * np.pi * f * t + i)) for i, f in enumerate((5310, 6220, 7340, 8420, 9870, 11050))) / 6 * .5 + rng('hh', seed).standard_normal(n) * .5; return hp(x, 7200, 3) * np.exp(-t * (13 if op else 75)) * .30 * v
def tom80(m, v=.8): n = int(.42 * SR); t = np.arange(n) / SR; f = hz(m) * (1 + .5 * np.exp(-t * 18)); x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 7.5) + .18 * lp(rng('tm', m).standard_normal(n), 3000) * np.exp(-t * 60); y = stereo(x); return (y + wet(y, rt=1.3, size=.6, pre=0, bright=.8) * 1.5 * np.where(t < .22, 1, np.exp(-(t - .22) * 40))[:, None]) * .5 * v


@section
def S3():
    B = lambda b: at('S3', b); s = Score('dr', 'bass', 'ep', 'syn', 'lead'); t1 = SEC['S3']['t1']
    prog = [(0, 45, [61, 64, 68, 71]), (2, 42, [57, 61, 64, 68]), (4, 47, [62, 66, 69, 73]), (6, 40, [62, 66, 69, 73]), (8, 38, [61, 66, 69, 76]), (10, 38, [61, 66, 69, 76]), (12, 37, [59, 64, 68, 71]), (14, 42, [57, 61, 64, 68])]   # Amaj9 F#m9 Bm9 E13sus | Dmaj9 (the riff) C#m7 F#m9 → Bm next door
    for b, root, ps in prog:
        for k, (o, d, v) in enumerate(((0, .62, .62), (.75, .18, .5), (1.5, .42, .56))): [s.x('ep', fmep(p, d, v * (1 + .05 * j)), B(b + o) + j * .006, -1.5, -.25 + .16 * j) for j, p in enumerate(ps)]
        s.x('syn', pad([ps[0], ps[1], ps[2], ps[3] + (12 if b >= 8 else 0)], .96, .55, 2300 if b >= 8 else 1500, .12, .35, b), B(b), -4.5 if b >= 8 else -8)
        L = root; pat = ((0, 0, .34, .86, 0), (.75, 12, .12, .8, 1), (1, 0, .14, .62, 0), (1.25, 7, .10, .5, 0), (1.5, 12, .20, .84, 1), (1.75, 10 if root in (42, 47, 37) else 9, .10, .6, 1)) if b not in (6,) else ((0, 0, .3, .86, 0), (.75, 12, .12, .8, 1), (1, 0, .1, .7, 0), (1.25, 2, .1, .6, 0), (1.5, 4, .1, .7, 0), (1.75, 7, .1, .8, 1))
        for o, iv, d, v, pop in pat: s.x('bass', slap(L + iv if L + iv >= 28 else L + iv + 12, d, v, bool(pop)), B(b + o) + (.004 if pop else 0), 0)
    # drums: half a groove under the voice, all of it once the city opens
    for b in range(16):
        full = b >= 6
        if b in (0, 2, 4, 8, 10, 12, 14) or b in (9.5,): s.x('dr', kick80(.95 if full or b == 0 else .72), B(b), 0)
        if b in (3, 8, 11): s.x('dr', kick80(.6), B(b + .75), -1)
        if b % 2 == 1 and b != 7: s.x('dr', snare80(.9 if full else .55, b), B(b), 0 if full else -4)
        for q in range(4):
            if b == 7: break
            s.x('dr', hat80([.5, .26, .40, .3][q] * (1 if full else .6), q == 2 and b % 2 == 0 and full, b * 4 + q), B(b + q * .25) + (.006 if q % 2 else 0), -3, .3)
    for q, (o, m) in enumerate(((0, 57), (.25, 57), (.5, 52), (.75, 52))): s.x('dr', tom80(m - 5, .75 + .06 * q), B(7 + o), 0, -.4 + .27 * q)
    s.x('dr', snare80(.7, 71), B(7.25), -3); s.x('dr', snare80(.9, 72), B(7.75), -1)
    for q in range(3): s.x('dr', tom80([57, 52, 47][q] - 5, .8), B(15 + q * .25), -1, -.35 + .35 * q)
    s.x('dr', snare80(.9, 75), B(15.75), -1)
    cr = lambda t, v: s.n('dr', 'crash', t, None, 2.2, v, .2, -9, tight=True); cr(B(0), .6); cr(B(8), .7)
    # hit on the cut; sixteenth of brass into the wide shot; then 1 9 8 8
    for p in (57, 64, 68, 73, 76): s.x('syn', brass80(p, .34, .85, cut=4200, att=.008), B(0), 1.0, (p - 66) / 22)
    y = year(1988, A4)
    def riff(t, ps, v=.8):
        for (o, d), p in zip(((0, .22), (.5, .34), (1.5, .20), (2.0, .62)), ps):
            for iv, g, pn in ((0, 1.5, -.22), (-12, -2.5, .22)): s.x('syn', brass80(p + iv, d * .5 + .02, v, cut=4600, att=.010), t + o * .5, g, pn)
            s.x('lead', fmep(p + 12, d * .5, .55), t + o * .5, -6, .3)
    for o, p in ((6, 64), (6.25, 66), (6.5, 68)): [s.x('syn', brass80(q, .1, .7, cut=3600, att=.008), B(o), -1, 0) for q in (p, p - 5)]
    riff(B(8), y); [s.x('syn', brass80(p, d, .72, cut=3800, att=.012), B(b), .5, -.1) for b, p, d in ((11, 80, .20), (11.5, 76, .2))]
    # the saxophone answers over the train
    for b, p, d, v in ((12, 80, .46, .72), (13, 76, .22, .6), (13.5, 78, .46, .74), (14.5, 76, .10, .58), (14.75, 73, .10, .56), (15, 71, .5, .7)): s.n('lead', 'alto_sax', B(b), p, d * .98, v, .12, 3.5, attack=.012, release=.12)
    for i in range(8): s.x('lead', fmep([88, 85, 81, 85, 88, 90, 93, 97][i], .3, .42), B(8 + i * .25) + 1.0, -11, .5 - i * .12)
    dr, ba, ep, sy, le = (s.bus[k].b for k in ('dr', 'bass', 'ep', 'syn', 'lead'))
    ep = _chorus(ep, .5); sy = _chorus(sy, .35); ba = comp(ba, -20, 4, .004, .08) * 1.35; le = le + _echo(le, .375, .30, .28)
    x = dr * 1.0 + ba * .82 + ep * 1.0 + sy + le; x += wet(sy + le + ep * .7, rt=1.7, size=.6, pre=.02, bright=.75) * .5
    t = np.arange(N) / SR; w = (.00045 * np.sin(2 * np.pi * .55 * t) + .00016 * np.sin(2 * np.pi * 6.1 * t)) * SR; x = np.stack([np.interp(np.arange(N) + w, np.arange(N), x[:, c]) for c in range(2)], 1)   # cassette
    x = np.tanh(x * 1.25) / 1.15; return x * curve([(0, 1), (t1 - .33, 1), (t1 + .02, .0), (DUR, 0)])[:, None], s


def _chorus(x, k):
    t = np.arange(len(x)) / SR; out = x * (1 - .3 * k)
    for c, ph in ((0, 0), (1, np.pi / 2)): d = (.0095 + .0028 * np.sin(2 * np.pi * .62 * t + ph)) * SR; out[:, c] += np.interp(np.arange(len(x)) - d, np.arange(len(x)), x[:, c]) * k
    return out
def _echo(x, d, fb, mix, cut=3800, n=5):
    y = np.zeros_like(x); k = int(d * SR); z = x
    for i in range(n): z = lp(np.concatenate([np.zeros((k, 2)), z[:-k]])[:, ::-1], cut, 1) * (1 if i == 0 else fb); y += z
    return y * mix


# ───────────────────────── S4 · 1995 ─────────────────────────  B minor, a two-part invention for a draughtsman; it empties like the account
@section
def S4():
    B = lambda b: at('S4', b); s = Score('hc', 'wind', 'str', 'home'); y = year(1995, B3 + 0, MIN)
    subj = [(0, y[0], .5), (.5, y[1], .5), (1, y[2], .5), (1.5, y[3], .5), (2, 67, .25), (2.25, 66, .25), (2.5, 64, .25), (2.75, 62, .25), (3, 61, .25), (3.25, 62, .25), (3.5, 64, .25), (3.75, 61, .25)]   # 1 9 9 5, then the pen runs
    ans = [(0, 62, .25), (.25, 66, .25), (.5, 71, .25), (.75, 66, .25), (1, 64, .25), (1.25, 67, .25), (1.5, 71, .25), (1.75, 67, .25), (2, 66, .5), (2.5, 69, .25), (2.75, 67, .25), (3, 66, .5), (3.5, 65, .5)]
    def hc(t, p, d, v=.66, pan=-.1, g=0): s.n('hc', 'harpsichord', t, p, d * .5 * .94, v, pan, g)
    for o, p, d in subj: hc(B(o), p, d); hc(B(4 + o), p - 12, d, .64, .15)
    for o, p, d in ans: hc(B(4 + o), p, d, .60)
    for o, p, d in subj: s.n('wind', 'bassoon_stac' if d < .5 else 'bassoon', B(4 + o), p - 12, d * .5 * .8, .52, .25, 0)
    for b, p in ((0, 47), (1, 47), (2, 43), (3, 42), (3.5, 42)): hc(B(b), p, .9, .55, .15, -1)
    # three rooms: a storey of the chord for each
    for i, (t, ps) in enumerate(zip(K['rooms'], ((59, 66), (62, 67, 71), (66, 69, 74)))):
        for p in ps: s.n('str', 'cellos_spic', t, p - 12, .3, .72 + .05 * i, .3, 0); s.n('str', 'violins_spic', t, p + 12, .3, .66 + .05 * i, -.3, -1); hc(t, p, .8, .6)
        s.n('str', 'cellos_pizz', t, 47 + (0, -4, -5)[i], .6, .7, .2, 1)
    # the walls go up; the money goes down
    up = [47, 49, 50, 52, 54, 55, 57, 59, 61, 62, 64, 66]
    for k, p in enumerate(up): t = B(9) + k * .125; s.n('str', 'cellos_spic' if p < 57 else 'violins_spic', t, p + (0 if p < 57 else 12), .2, .5 + .025 * k, -.3 + .05 * k, 0); s.n('str', 'violins_spic', t, p + 24, .2, .40 + .025 * k, -.4, -3)
    dn = [78, 76, 74, 73, 74, 73, 71, 69, 71, 69, 67, 66, 67, 66, 64, 62, 61, 59, 57, 55, 54, 50, 49, 47]
    for k, p in enumerate(dn): u = k / len(dn); hc(B(8) + 2.5 * (1 - (1 - u) ** 1.25), p, .4, .62 - .10 * u, -.2 + .4 * u)
    for b, p, d in ((8, 47, 1), (9, 47, .5), (9.5, 50, .5), (10, 55, 1), (11, 52, .5), (11.5, 54, .5), (12, 54, .5), (12.5, 42, .5)): s.n('wind', 'bassoon_stac', B(b), p, d * .4, .56, .25, 0)
    s.n('str', 'contrabass_pizz', K['zero'], 'B1', 1.0, .72, 0, 2, tight=True); hc(K['zero'], 47, .7, .5)   # nothing left
    m = curve([(0, 1), (K['mute'] - .06, 1), (K['mute'], 0), (K['mute'] + .5, 0), (K['mute'] + .55, 1), (DUR, 1)])[:, None]
    # one lamp. The same 1 9 9 5, in the major, slowly, on 국민 씨's clarinet
    t = K['lamp']; z = year(1995, D4)
    for i, (dt, ps, v) in enumerate(((.16, ('D3', 'A3', 'E4', 'F#4'), .40), (2.0, ('G2', 'D3', 'B3', 'F#4'), .36), (3.0, ('A2', 'E3', 'G3', 'D4'), .34))):
        for k, p in enumerate(ps): s.n('home', 'harp', t + dt + k * .07, p, 2.6, v, .2, 0)
    s.x('home', pad(['D3', 'A3', 'F#4'], 1.8, .5, 700, .9, 1.0, 41), t + .12, -9); s.x('home', pad(['G3', 'B3', 'F#4'], 1.4, .5, 700, .5, 1.0, 42), t + 2.0, -10)
    for dt, p, d, v in ((1.0, z[0], .95, .36), (2.0, z[1], .72, .40), (2.75, z[2], .40, .38), (3.25, z[3], .72, .40)): s.n('home', 'clarinet', t + dt, p, d, v, -.1, 1, attack=.06, release=.25)
    # the seal rings on the second degree, across the cut, until the next bar makes it a first
    t = K['stamp']
    for p, v, g in ((50, .8, 2), (62, .6, -1)): s.n('home', 'tubular_bells', t + .004, p + 12, 3.6, v * .8, 0, g - 7, tight=True)
    s.n('home', 'gong2', t, 'small', 3.0, .4, 0, -12, tight=True); s.n('home', 'hang', t, 'D4', 3.0, .7, .05, -2, tight=True); s.n('home', 'timpani', t, 'D3', 2.2, .8, 0, 0, tight=True)
    a = s.bus['hc'].b * 1.0 + s.bus['wind'].b + s.bus['str'].b; a = (a + wet(a, rt=.9, size=.35, pre=.008, bright=.65) * .5) * m * curve([(0, 1), (K['mute'] - .01, 1), (K['mute'], 0), (DUR, 0)])[:, None]
    h = s.bus['home'].b; return a + h + wet(h, rt=1.9, size=.5, pre=.015, bright=.45) * .6, s


# ───────────────────────── S5 · 2001 ─────────────────────────  C, mallets: two ostinatos that differ only in their last note; 2 falls, 1 stays
@section
def S5():
    B = lambda b: at('S5', b); s = Score('mal', 'dots', 'low', 'hit', 'new'); a, b_ = year(1963, C4), year(1967, C4)
    s.n('low', 'marimba', B(0), 36, 1.2, .9, 0, 4, tight=True); s.n('low', 'cellos_pizz', B(0), 'C2', .8, .8, 0, 2, tight=True)
    for k in range(7): s.n('mal', 'marimba', 56.0 + k * .07, 48 + [0, 2, 4, 7, 9, 12, 14][k], .3, .36, -.3 + .05 * k, 0)
    s.n('hit', 'violins_pizz', B(2), 'G4', .4, .75, .3, 0, tight=True); s.n('hit', 'cellos_pizz', B(2), 'G2', .5, .75, .3, 1, tight=True)
    def ost(b0, b1, ps, inst, pan, v, g=0, off=0):
        k = 0; b = b0
        while b < b1 - 1e-6: s.n('mal', inst, B(b), ps[k % 4] + off, .5, v * (1.12 if k % 4 == 0 else .92), pan, g); k += 1; b += .5
    ost(3, 11.5, a, 'marimba', -.35, .50, 1); ost(7, 11.5, b_, 'vibraphone_hard', .35, .42, -2)                     # 국민 left, 주택 right
    for b, p in ((3, 48), (5, 43), (7, 45), (9, 41), (10, 43), (11, 43)): s.n('low', 'cellos_pizz', B(b), p - 12 if p > 43 else p, .8, .55, 0, 0)
    pent = [60, 62, 64, 67, 69, 72, 74, 76, 79, 81, 84, 86, 88, 91, 93]
    for (t0, t1), n, inst, pan, ps, g in ((K['run38'], 38, 'marimba', -.3, pent, -2), (K['run34'], 34, 'vibraphone_hard', .3, [67, 69, 71, 74, 76, 79, 81, 83, 86, 88], -8)):   # every year of a bank's life is a dot, every dot a note
        for i in range(n): s.n('dots', inst, t0 + (t1 - t0) * i / n, ps[int(i / n * len(ps))], .16, .34 + .30 * i / n, pan, g, tight=True)
        s.n('hit', 'harp', t1 + .02, ps[-1], .9, .55, pan, -1); s.n('hit', 'glockenspiel', t1 + .02, ps[-1], .6, .35, pan, -9)
    # wind back, then the two of them become one: 2 over the dominant, 1 over the tonic
    for k, p in enumerate((86, 84, 81, 79, 76, 74, 72, 69, 67)): s.n('dots', 'harp', 61.0 + k * .026, p, .3, .4, 0, -4)
    for k, p in enumerate((55, 59, 62, 65, 67, 71, 74, 77, 79, 83, 86)): s.n('dots', 'harp', 61.25 + k * .0225, p, .4, .45 + .03 * k, -.2 + .04 * k, -1)
    t = K['clash']
    for inst, p, v, g in (('gran_cassa', 'hit', .85, 2), ('clash', 'crash', .55, -8), ('claps', 'group', .7, -6)): s.n('hit', inst, t, p, None, v, 0, g, tight=True)
    s.n('hit', 'timpani', t, 'G2', 1.4, .9, 0, 2, tight=True)
    for p in (43, 55, 62, 65, 69, 74): s.n('hit', 'marimba', t, p, 1.0, .85, (p - 60) / 30, 1, tight=True); s.n('hit', 'violins_pizz' if p > 55 else 'cellos_pizz', t, p, .6, .85, -(p - 60) / 30, 0, tight=True)
    for p, v in ((50, .72), (62, .7), (74, .62)): s.n('hit', 'horn' if p < 74 else 'trumpet', t, p, .92, v, -.2, -1, attack=.01, release=.10)
    for k, p in enumerate((74, 67, 73, 65)): s.n('hit', 'marimba', t + .12 + k * .1, p, .12, .34 + .05 * k, -.35, -2)   # the 2 teeters,
    s.n('hit', 'marimba', K['thud'], 43, .4, .8, -.5, 1, tight=True); s.n('hit', 'gran_cassa', K['thud'], 'hit', None, .42, -.4, -3, tight=True)   # and lies down
    for k, p in enumerate((62, 64, 65, 67, 69, 71, 74)): s.n('hit', 'violins_pizz' if k % 2 else 'marimba', 62.08 + k * .05, p, .1, .34 + .055 * k, .05 + .05 * k, -1)   # the branches add up to the downbeat
    t = K['one']
    for p in (36, 48, 55, 60, 64, 67, 72): s.n('hit', 'marimba', t, p, 1.2, .82, (p - 56) / 34, 1, tight=True)
    for p, v in ((48, .7), (60, .68), (72, .62)): s.n('hit', 'horn' if p < 72 else 'trumpet', t, p, .85, v, -.2, -1, attack=.01, release=.2)
    s.n('hit', 'timpani', t, 'C3', 1.4, .85, 0, 1, tight=True); s.n('hit', 'gran_cassa', t, 'hit', None, .6, 0, 0, tight=True); s.n('hit', 'glockenspiel', t, 84, 1.2, .5, .2, -5)
    k = 0; b = 14.5
    while b < 19.9:   # both tunes at once, now as one figure, and hands to clap it
        for ps, inst, pan, v, g, o in ((a, 'marimba', -.3, .60, 1, 0), (b_, 'vibraphone_hard', .3, .5, -1, 0), (a, 'xylophone', .15, .36, -7, 12)): s.n('new', inst, B(b), ps[k % 4] + o, .5, v * (1.1 if k % 4 == 0 else .92), pan, g)
        if k % 2: s.n('new', 'claps', B(b), 'solo', None, .4 if k % 4 == 1 else .55, .1, -9)
        b += .5; k += 1
    for b, p in ((15, 36), (15.75, 43), (16, 45), (17, 41), (17.75, 48), (18, 43), (19, 43), (19.5, 47)): s.n('low', 'cellos_pizz', B(b), p if p >= 36 else p + 12, .5, .72, 0, 1); s.n('low', 'marimba', B(b), p + 12, .5, .5, 0, -1)
    for b, p in ((15, 76), (15.5, 79), (16.5, 81), (17, 79), (17.5, 76), (18, 74)): s.n('new', 'harp', B(b), p, .8, .55, -.1, 0)
    x = sum(s.bus[k].b for k in ('mal', 'dots', 'low', 'hit', 'new')); x = x + wet(x, rt=.95, size=.35, pre=.01, bright=.7) * .5
    # the last third of a second turns to squares with the picture
    t1 = SEC['S5']['t1']; i0, i1 = int(65.2 * SR), int((t1 + .02) * SR); seg = x[i0:i1].copy(); n = i1 - i0
    for j in range(4):
        q = [3, 5, 8, 11][j]; a0, a1 = n * j // 4, n * (j + 1) // 4; z = seg[a0:a1]; z = np.repeat(z[::q], q, 0)[:len(z)]; lv = [48, 24, 12, 8][j] / .5; seg[a0:a1] = np.round(z * lv) / lv
    x[i0:i1] = seg; return x * curve([(0, 1), (t1 - .01, 1), (t1 + .03, 0), (DUR, 0)])[:, None], s


# ───────────────────────── S6 · 2003 ─────────────────────────  C, a phone from 2003 sings: two pulses, a triangle, noise. 2 · · 3 = he levels up
@section
def S6():
    B = lambda b: at('S6', b); s = Score('p1', 'p2', 'tri', 'nz'); q = SEC['S6']['spb']
    bass = [(0, 48), (.5, 48), (1, 55), (1.5, 48), (2, 45), (2.5, 45), (3, 52), (3.5, 45), (4, 41), (4.5, 41), (5, 48), (5.5, 41), (6, 43), (6.5, 43), (7, 50), (7.5, 55)]
    for b, p in bass: s.x('tri', tri4(p, q * .44, .85), B(b), 0)
    for b in range(0, 7):
        c = [(60, 64, 67, 72), (60, 64, 67, 72), (57, 60, 64, 69), (57, 60, 64, 69), (53, 57, 60, 65), (53, 57, 60, 65), (55, 59, 62, 67)][b]
        for k in range(4): s.x('p2', chip(c[k] + 12, q * .22, .34, .125, dec=.10), B(b + k * .25), -3, .25)
        s.x('nz', nz8(.03, .4, 22000, .012, seed=b), B(b + .5), -4); s.x('nz', nz8(.07, .5, 6000, .03, seed=b + 50), B(b), -5) if b % 2 else None
    for i, p in enumerate((76, 79, 81)): s.x('p1', chip(p, q * .5, .6, .25, dec=.18), B(4 + i), -1, -.15)                          # one note a key
    s.x('p1', chip(62, q * .95, .62, .5, slide=[(0, 0), (q, 26)]), B(7), -1, 0); s.x('nz', nz8(q, .55, 9000, .5, seed=8), B(8) - .02, -2)
    for k in range(8): s.x('p2', chip(84 + [0, 4, 7, 12][k % 4], q * .12, .34, .125), B(8) + k * q / 8, -5, .2)
    # 2 · · 3
    t = K['learned']; T = q / 3
    for k in range(3):
        for p, w, g, pn in ((74, .5, 1, -.12), (67, .25, -2, .18)): s.x('p1' if w == .5 else 'p2', chip(p, T * .72, .85, w), t + k * T, g, pn)
        s.x('tri', tri4(43, T * .7, .9), t + k * T, 0); s.x('nz', nz8(.06, .6, 9000, .03, seed=k), t + k * T, -2)
    for p, w, g, pn in ((76, .5, 1.5, -.12), (72, .25, -1, .18), (67, .25, -3, .3)): s.x('p1' if w == .5 else 'p2', chip(p, q * 1.7, .85, w, vib=.22, dec=.9), t + q, g, pn)
    s.x('tri', tri4(48, q * .9, .95), t + q, 0); s.x('tri', tri4(36, q * .8, .95), t + q * 2, 0); s.x('nz', nz8(.32, .8, 12000, .14, seed=9), t + q, -1)
    # a tune for the way home: eight beats, C Am F G and a door up to A
    tune = [(12, 79, .5), (12.5, 81, .5), (13, 84, .75), (13.75, 83, .25), (14, 79, .5), (14.5, 76, .5), (15, 81, .9), (16, 81, .5), (16.5, 79, .5), (17, 77, .5), (17.5, 81, .5), (18, 83, .5), (18.5, 86, .5), (19, 85, .9)]
    for b, p, d in tune: s.x('p1', chip(p, d * q * .92, .82, .25, vib=.12 if d > .6 else 0, dec=.6), B(b), 0, -.1); s.x('p2', chip(p - (3 if p in (84, 79, 81, 86) else 4), d * q * .9, .5, .125, dec=.35), B(b), -3.5, .28)
    for b0, r in ((12, 48), (14, 45), (16, 41), (18, 43), (19, 45)):
        for k in range(4 if b0 < 18 else 2): s.x('tri', tri4(r + (12 if k % 2 else 0), q * .42, .95), B(b0 + k * .5), 0)
    for b in np.arange(11, 20, .5):
        i = int(b * 2); s.x('nz', nz8(.10, .72, 7000, .045, seed=i), B(b), -1) if i % 4 == 2 else s.x('nz', nz8(.03, .45, 20000, .014, seed=i), B(b), -3)
        if i % 4 == 0: s.x('tri', tri4(60, .07, .9, slide=[(0, 0), (.07, -30)]), B(b), 0)
    x = s.bus['p1'].b + s.bus['p2'].b * .9 + s.bus['tri'].b * 1.05 + s.bus['nz'].b * .85; e = _echo(s.bus['p1'].b + s.bus['p2'].b * .4, q * .75, .42, .30, 5200, 4)
    return (x + e) * curve([(0, 1), (SEC['S6']['t1'] - .02, 1), (SEC['S6']['t1'] + .35, 0), (DUR, 0)])[:, None], s


# ───────────────────────── S7 · 2008 2019 2022 ─────────────────────────  D E F# G: every shot a step up, every shot one more layer, then the page
@section
def S7():
    B = lambda b: at('S7', b); q = SEC['S7']['spb']; s = Score('mar', 'low', 'br', 'gl', 'neon', 'str', 'pc')
    roots = [62, 64, 66, 67]
    for seg in range(4):                                        # the engine: sixteenths on marimba, the year's leap in the accents
        r = roots[seg]
        for k in range(32 if seg < 3 else 16):
            p = r + [0, 7, 14, 12, 7, 9, 14, 7][k % 8] - 12; s.n('mar', 'marimba', B(seg * 8 + k * .25), p, .15, (.56 if k % 4 == 0 else .38) + .02 * seg, -.25 + .5 * (k % 2), 0 if seg != 1 else -5)
        for b in range(0, 8 if seg < 3 else 4):
            s.n('low', 'contrabass_pizz', B(seg * 8 + b), r - 24 + (0 if b % 4 < 3 else 7), .28, .72, 0, 1.5); s.n('low', 'log_drum', B(seg * 8 + b + .5), 'hi' if b % 2 else 'lo', None, .34, .3, -8)
            if b % 2 == 0: s.x('pc', kick80(.8), B(seg * 8 + b), -3)
            else: s.n('pc', 'claps', B(seg * 8 + b), 'solo', None, .5, .15, -10); s.n('pc', 'snare2', B(seg * 8 + b), 'on', .16, .42, 0, -8)
    def stab(t, r, v=.8):
        for inst, p, g in (('trombone_stac', r - 12, 1), ('horn_stac', r - 5, 0), ('trumpet_stac', r + 12, -2), ('tuba_stac', r - 24, 1)): s.n('br', inst, t, p, .3, v, (p - 60) / 60, g, tight=True)
    for b, r in ((0, 62), (8, 64), (16, 66), (24, 67)): stab(B(b), r, .72 + b * .006); s.n('pc', 'crash', B(b), None, 1.6, .42 + b * .008, .15, -11, tight=True)
    # 2008 = 2 · · 8, a horn call: the group stands on the bank's shoulders
    m = year(2008, 62)
    for b0 in (0, 4): s.n('br', 'horn', B(b0), m[0], q * 2.6, .66, -.2, 1, attack=.02, release=.12); s.n('br', 'horn', B(b0 + 3), m[3], q * .95, .72, -.2, 1.5, attack=.01, release=.12); s.n('br', 'trombone', B(b0), m[0] - 12, q * 2.6, .5, .15, -2, attack=.02, release=.12)
    for k in range(16): s.x('gl', chip([74, 81, 86, 78][k % 4], .07, .3, .125), B(k * .5), -12, .35) if k % 2 else None
    # 2019 = 2 · 1 9, glass
    m = year(2019, 64)
    for b0 in (8, 12):
        for o, i in ((0, 0), (2, 2), (3, 3)): s.x('gl', glassy(m[i] + 12, .9, .7, .004), B(b0 + o), 1, -.1); s.n('gl', 'vibraphone_hard', B(b0 + o), m[i] + 12, .9, .62, .1, -2); s.n('gl', 'glockenspiel', B(b0 + o), m[i] + 24, .8, .36, .2, -8)
    s.x('gl', pad([64, 71, 78], q * 8 - .2, .6, 2600, .05, .3, 77), B(8), -6)
    for k in range(32): s.n('gl', 'glockenspiel', B(8 + k * .25), 88 + [0, 7, 2, 11, 7, 14, 11, 2][k % 8], .3, .16 + .06 * (k % 4 == 0), .5 - (k % 5) * .22, -11)
    # 2022 = 2 · 2 2, neon: a saw bass and a gated snare come back from 1988, plugged into the wall
    m = year(2022, 66)
    for k in range(16): t = B(16 + k * .5); s.x('neon', lp(np.tanh(brass80(42 + (12 if k % 2 else 0), .10, .9, 2, 2600, .004) * 6) * .16, 5200), t, 2.0)
    for b0 in (16, 20):
        for o, i in ((0, 0), (2, 2), (3, 3)): [s.x('neon', brass80(m[i] + iv, q * (1.7 if o == 0 else .8), .8, cut=5200, att=.006), B(b0 + o), g, pn) for iv, g, pn in ((0, 1, -.25), (12, -3, .25))]
    for b in (18, 22): s.x('pc', snare80(.8, b), B(b), -3)
    s.x('neon', pad([66, 73, 80], q * 8 - .1, .6, 2100, .05, .2, 78), B(16), -7)
    # the page: one note a row, twice, four, eight times as fast; the pitch climbs with the paper
    rows = [t for p in TL['prints'] if p['kind'] == 'page' and p['id'] != 'jamrow' for t in [p['s'][0][0]]]
    for i, t in enumerate(rows):
        t = K['page'] + round((t - K['page']) / (q / 8)) * q / 8; p = 55 + i * .95; v = .5 + .4 * i / len(rows)
        for iv, inst, pan in ((0, 'cellos_spic', .3), (7, 'violas_pizz', .1), (12, 'violins_spic', -.3), (19, 'violins_spic', -.45)): s.n('str', inst, t, round(p) + iv, .16, v, pan, 0 if iv < 12 else -1, tight=True)
        if i > 5: s.n('str', 'xylophone', t, round(p) + 24, .12, .3 + .3 * i / len(rows), .2, -6, tight=True)
    n = 44
    for i in range(n): u = i / n; t = B(26) + (K['jam'] - B(26)) * u; s.n('pc', 'timpani', t, 43, .4, .12 + .75 * u ** 1.7, 0, -1, tight=True); s.n('pc', 'snare2', t, 'on', .08, .08 + .5 * u ** 1.8, .1, -8, tight=True)
    for k, r in enumerate((67, 68, 70, 73)): b0 = 24 + k * 2; [s.n('br', inst, B(b0), r + iv, q * 1.95, .42 + .13 * k, pn, g, attack=.05, release=.05) for inst, iv, pn, g in (('horn', -12, -.25, 0), ('trombone', -19, .15, 0), ('trumpet', 0, .1, -2), ('tuba', -24, .2, 0))]
    s.n('pc', 'sus_cymbal', K['jam'] - 1.6, 'cresc', 1.6, .8, .1, -3, tight=True)
    x = sum(s.bus[k].b for k in ('mar', 'low', 'br', 'pc', 'str')); y = s.bus['gl'].b + s.bus['neon'].b; z = x + wet(x, rt=1.1, size=.4, pre=.01, bright=.65) * .42 + y + wet(y, rt=1.9, size=.6, pre=.015, bright=.9) * .5
    return z * curve([(0, 1), (K['jam'] - .004, 1), (K['jam'] + .004, 0), (DUR, 0)])[:, None], s                                  # and not one note more


# ───────────────────────── S9 · 2026 ─────────────────────────  D, glass in a very large dark: 2 · 2 6, the count 1 4 7 8, 국민 = 1 9 on the flash, and the cradle from 1963
@section
def S9():
    B = lambda b: at('S9', b); s = Score('gl', 'harp', 'pad', 'wind', 'low'); y = year(2026, D4)
    def glass(t, p, d, v, pan=0, g=0): s.x('gl', glassy(p, d, v, .012), t, g, pan); s.n('gl', 'glass', t, p, d + 1.0, v * .9, -pan, g - 2, tight=True) if 70 <= p <= 89 else None
    glass(B(0), y[0] + 12, 1.9, .62, .1, 2); glass(B(2), y[2] + 12, 1.0, .50, -.1, 1)
    for t, p, pn in zip(K['dots'], (71, 74, 79), (-.25, 0, .25)): glass(t, p, 1.4, .58, pn, 1.5); s.n('gl', 'glockenspiel', t, p + 12, 1.2, .26, pn, -8, tight=True)
    # back, back, back
    t = K['pull']; G = [43, 50, 55, 57, 59, 62, 64, 67, 69, 71, 74, 76, 79, 81, 83, 86, 88, 91, 93]
    for k, p in enumerate(G): s.n('harp', 'harp', t + 1.35 * (k / len(G)) ** 1.15, p, 2.2, .36 + .018 * k, -.5 + k * .045, 0)
    chords = [(4, 2, ('G1', 'D2', 'B2'), ('G3', 'D4', 'E4', 'A4', 'B4'), .62), (6, 2, ('F#1', 'D2', 'A2'), ('A3', 'D4', 'E4', 'F#4', 'A4'), .66), (8, 2, ('E1', 'B1', 'G2'), ('G3', 'B3', 'D4', 'F#4', 'B4'), .60), (10, 1.2, ('B1', 'F#2', 'D3'), ('F#3', 'B3', 'D4', 'E4', 'C#5'), .74), (11.2, .8, ('A1', 'E2'), ('G3', 'A3', 'D4', 'E4', 'B4'), .56)]
    for b, d, lo, hi, v in chords:
        s.x('pad', pad(hi, d * .8333 + .1, v, 1700, .30 if b > 4 else .7, 1.3, b), B(b), -1.5); s.n('low', 'contrabass', B(b), lo[0] if midi(lo[0]) >= 30 else midi(lo[0]) + 12, d * .8333, .5 * v / .62, 0, -1, attack=.25, release=.6)
        for i, p in enumerate(lo[1:]): s.n('low', 'cellos', B(b), p, d * .8333, .42 * v / .62, .25 - .5 * i, -3, attack=.3, release=.6)
        s.ch('pad', 'violins', B(b), [midi(hi[-1]), midi(hi[-2]) + 12], d * .8333, .32 * v / .62, -.2, -5, attack=.4, release=.8, spread=.3)
    s.n('low', 'gran_cassa', t, 'hit', None, .42, 0, -5)
    for t, d in zip((96.62, 96.90, 97.24, 97.54), (1, 4, 7, 8)): p = deg(d, 74); L = 1.8 if d == 8 else .55; s.n('gl', 'glockenspiel', t, p + 12, L, .42, -.2 + d * .05, -3); s.n('harp', 'harp', t, p, L, .55, .1, -1); s.x('gl', glassy(p, L * .6, .5, .012)[:int((L * .6 + .25) * SR)], t, -1, .1)     # 1,478
    for k in range(20): b = 6 + k * .25 * .8; r = rng('tw', k); s.n('gl', 'hand_chimes' if k % 3 == 0 else 'glockenspiel', 97.8 + k * .142 + r.random() * .05, [81, 86, 90, 93, 88, 98][k % 6], 1.0, .14 + .08 * r.random(), r.random() * 1.6 - .8, -9)
    # "…국민의 손안에": 1 9, and every light in the country answers
    s.n('wind', 'flute', B(9), 74, .86, .52, -.05, 1, attack=.04, release=.12); s.n('wind', 'flute', B(10), 88, 1.5, .62, -.05, 1.5, attack=.05, release=.4); s.x('harp', gaya(D4, .9, .5, 0), B(9), -5, .1); s.x('harp', gaya(D4 + 14, 1.8, .62, .3), B(10), -3, .15)
    t = K['flash']
    for k, p in enumerate((50, 54, 57, 59, 62, 64, 66, 69, 71, 74, 76, 78, 81, 83, 86, 88, 90, 93)): s.n('harp', 'harp', t - .16 + k * .019, p, 2.6, .5 + .012 * k, -.6 + k * .07, 1)
    for p, pn in ((86, -.4), (90, .4), (93, -.1), (98, .2)): s.n('gl', 'glockenspiel', t, p, 2.0, .45, pn, -5)
    s.n('gl', 'triangle', t, 'open', 2.4, .4, .3, -11); s.n('low', 'gran_cassa', t, 'hit', None, .5, 0, -4)
    # they come together: the arpeggio climbs into the chord the child was born on
    arp = [55, 59, 62, 66, 67, 71, 74, 78, 79, 83, 86, 90]
    for k, p in enumerate(arp): s.n('harp', 'harp', 101.5 + k * .0833, p, 1.6, .30 + .02 * k, .5 - k * .085, -2); s.x('gl', glassy(p + 12 if p < 80 else p, .5, .3, .01), 101.5 + k * .0833, -9, -.5 + k * .09)
    for b, d, lo, hi, v in ((12, 2, ('G2', 'D3'), ('B3', 'D4', 'F#4'), .46), (14, 1.94, ('A2', 'E3'), ('A3', 'D4', 'G4'), .46), (16, 2.6, ('D2', 'A2', 'F#3'), ('A3', 'D4', 'F#4', 'A4'), .5)):
        s.ch('low', 'cellos', B(b), lo, d * .8333, v, .2, -2, attack=.3, release=.7); s.ch('low', 'violas', B(b), hi[:2], d * .8333, v * .9, .05, -3, attack=.3, release=.7); s.x('pad', pad(hi, d * .8333, .5, 900, .5, 1.2, b), B(b), -6)
        for k, p in enumerate(lo + hi): s.n('harp', 'harp', B(b) + k * .10, p, 2.6, .42, .25, 0)
    # the same three notes as in 1963, on 국민 씨's own instrument; the violin of that day is behind it
    for b, p, d, v in ((12, 78, 1.62, .46), (14, 76, 1.62, .44), (16, 74, 2.3, .46)): s.n('wind', 'clarinet', B(b), p - 12, d, v, -.1, 2, attack=.08, release=.35); s.n('wind', 'violin', B(b), p, d, v * .72, .15, -3, attack=.14, release=.5)
    for t in (104.52, 106.18): glass(t, 81 if t < 105 else 86, 1.5, .34, .2, -3); s.n('gl', 'glockenspiel', t + .05, 93, 1.4, .2, .3, -8)
    glass(107.15, 90, 2.0, .42, 0, 0)                                                                                     # one glass note goes over the cut
    g = s.bus['gl'].b + s.bus['harp'].b * .9 + s.bus['wind'].b; p = s.bus['pad'].b + s.bus['low'].b
    return g + wet(g, rt=4.6, size=1.0, pre=.035, bright=.8) * .85 + p + wet(p, rt=3.2, size=.9, pre=.03, bright=.4) * .45, s


# ───────────────────────── S10 · the next line ─────────────────────────  D: the theme with everyone who has been in it; then 2 · 2 6, a rest, and the tonic
@section
def S10():
    B = lambda b: at('S10', b); s = Score('str', 'br', 'pl', 'mem', 'low', 'last'); th = year(1963, D4)
    ch = [(0, 1, ('D2', 'A2'), ('D3', 'A3'), ('F#4', 'A4')), (1, 1, ('F#1', 'D2'), ('D3', 'A3'), ('F#4', 'A4')), (2, 1, ('G1', 'G2'), ('D3', 'B3'), ('G4', 'D5')), (3, 1, ('B1', 'F#2'), ('D3', 'A3'), ('F#4', 'D5')), (4, 1, ('G1', 'G2'), ('D3', 'B3'), ('F#4', 'B4')), (5, 1, ('A1', 'E2'), ('D3', 'A3'), ('E4', 'G4'))]
    for b, d, cb, ce, vi in ch:
        t = B(b); D = d * .8333 + .03; v = .72 if b < 3 else .60
        s.ch('low', 'contrabass', t, [p if midi(p) >= 30 else midi(p) + 12 for p in cb], D, v, 0, 0, attack=.03, release=.5); s.ch('str', 'cellos', t, ce, D, v * .95, .3, 0, attack=.03, release=.5); s.ch('str', 'violas', t, vi, D, v * .85, .1, -1, attack=.03, release=.5)
    mel = [(0, th[0], 1, .82), (1, th[1], 1, .84), (2, th[2], 1, .78), (3, th[3], 1.5, .74), (4.5, 69, .5, .6), (5, 71, .5, .62), (5.5, 74, .55, .62)]
    for b, p, d, v in mel:
        t = B(b); D = d * .8333 + .04; s.n('str', 'violins', t, p + 12, D, v, -.35, 2, attack=.03, release=.5); s.n('br', 'horn', t, p, D, v * .92, -.2, 2, attack=.02, release=.4); s.n('br', 'clarinet', t, p + 12, D, v * .7, .1, -1, attack=.03, release=.3)
        s.x('pl', gaya(p, max(1.0, D), v, .3), t, 1.5, .05); s.x('pl', gaya(p - 12, 1.0, v * .7, 0), t, -2, -.1)
        if b < 4: s.n('pl', 'glockenspiel', t, p + 24, 1.6, .36, .2, -6)
    s.n('low', 'timpani', B(0), 'D3', 1.8, .8, 0, 0, tight=True); s.n('low', 'gran_cassa', B(0), 'hit', None, .6, 0, -2, tight=True); s.n('br', 'sus_cymbal', B(0) - .02, 'hit', None, .42, .1, -8)
    for k in range(24): p = [50, 57, 62, 66, 69, 74, 78, 81][k % 8] + (0 if k < 16 else 5 if k % 8 < 4 else 5); s.n('pl', 'harp', B(0) + k * .1042, p if k < 16 else [55, 59, 62, 67, 71, 74, 79, 83][k % 8], 1.2 if k < 9 else .95 if k < 16 else .80 - .09 * (k - 16) if k < 23 else .2, .42, .4 - .1 * (k % 8), -2)
    # the pages go by, each with the sound it had: 2022 2019 2008 2003 2001 1995 1988 1970 1963, further and further off
    q = lambda k: 107.98 + 1.72 * (k / 9) ** .82
    mem = [lambda: brass80(78, .16, .7, cut=4200, att=.006), lambda: glassy(88, .5, .6, .005), lambda: S.note('marimba', 74, .4, .7), lambda: np.concatenate([chip(p, .055, .7, .25) for p in (74, 78, 81)]), lambda: S.note('kalimba', 69, .6, .7), lambda: S.note('harpsichord', 66, .3, .7), lambda: fmep(81, .4, .7), lambda: S.chord('ukulele', [62, 66, 69, 74], .4, .7, .012), lambda: S.hit('log_drum', 'hi', .6)]
    for k, f in enumerate(mem):
        x = np.asarray(f(), float); far = k / 8; t = q(k); s.x('mem', lp(x, 9000 - 6200 * far, 1), t, -1.5 - 9 * far, (-1) ** k * (.65 - .4 * far)); s.x('mem', lp(x, 7000 - 5000 * far, 1), t + .25, -8 - 8 * far, (-1) ** (k + 1) * (.6 - .4 * far))
    s.used |= {'marimba', 'kalimba', 'harpsichord', 'ukulele', 'log_drum'}
    # a blank line. 2 · 2 6, and nobody answers
    y = year(2026, D4)
    for b, p, v in ((6, y[0], .60), (8, y[2], .56), (9, y[3], .60)): s.x('last', gaya(p, 1.5 if b < 9 else 2.0, v, .34, onset=.3), B(b), 0, .0)
    s.x('low', pad(['E3', 'B3', 'D4', 'G4'], 1.5, .5, 750, .25, .9, 101), B(6), -8); s.x('low', pad(['A2', 'E3', 'B3', 'D4'], 1.35, .5, 620, .6, .5, 102), B(8) + .2, -9); s.n('low', 'contrabass', B(6), 'E2', 1.5, .34, 0, -4, attack=.3, release=.6); s.n('low', 'contrabass', B(8), 'A1', 1.6, .34, 0, -4, attack=.4, release=.5)
    # the name is struck; the tonic at last, and the first four notes of the film again, one for each character
    t = K['title']; s.x('last', gaya(D4 - 12, 3.2, .95, 0), t, 1, -.1); s.x('last', gaya(D4, 2.8, .9, .22, onset=.5), t, 1.5, .05); s.n('low', 'contrabass_pizz', t, 'D2', 2.0, .85, 0, 2, tight=True); s.n('low', 'frame_drum', t, 'large', None, .7, 0, 0, tight=True); s.n('low', 'timpani', t, 'D3', 2.4, .5, 0, -3, tight=True)
    for b, p, v, d in ((13, th[1], .74, 2.2), (14, th[2], .68, 2.0), (15, th[3], .66, 3.2)): s.x('last', gaya(p, d, v, .40, onset=.32), B(b), 1, [.15, -.05, .08][b - 13])
    for b, d, lo, hi, v in ((12, 2, ('D2', 'A2', 'F#3'), ('A3', 'D4', 'F#4'), .44), (14, 1, ('G2', 'D3'), ('B3', 'D4', 'G4'), .40), (15, 2.6, ('D2', 'A2', 'F#3'), ('A3', 'D4', 'E4'), .40)):
        s.ch('str', 'cellos', B(b), lo, d * .8333, v, .25, -2, attack=.25, release=1.0); s.ch('str', 'violas', B(b), hi[:2], d * .8333, v, .1, -3, attack=.25, release=1.0); s.n('str', 'violins', B(b), midi(hi[2]) + 12, d * .8333, v * .85, -.3, -4, attack=.35, release=1.1); s.n('br', 'horn', B(b), hi[1], d * .8333, v * .8, -.2, -4, attack=.2, release=.8)
    for k, (dt, p) in enumerate(((0, 74), (.06, 78), (.12, 81), (.18, 86), (.24, 90))): s.n('pl', 'harp', t + dt, p, 2.6 if p % 12 != 6 else 1.4, .5, -.2 + .1 * k, -1)
    s.n('pl', 'glockenspiel', t, 86, 2.2, .4, .2, -6); s.x('last', gaya(D4 + 12, 1.6, .34, 0), 121.67, -3, 0)
    a = (s.bus['str'].b + s.bus['br'].b) * curve([(0, 1), (120.2, 1), (121.3, .45), (122.3, .06), (DUR, 0)])[:, None] + s.bus['pl'].b; w = wet(a, rt=2.7, size=.8, pre=.022, bright=.6); m = s.bus['mem'].b; l = s.bus['last'].b
    return (a + w * .72 + m + wet(m, rt=2.6, size=.9, pre=.03, bright=.6) * 1.1 + s.bus['low'].b + wet(s.bus['low'].b, rt=1.8, size=.7, bright=.3) * .3 + l + wet(l, rt=1.5, size=.45, pre=.012, bright=.55) * .5) * curve([(0, 1), (116.0, 1), (116.45, 0), (117.4, 0), (117.45, 1), (DUR - .35, 1), (DUR, 0)])[:, None], s


if __name__ == '__main__':
    import time, multiprocessing as mp
    names = [n for n in sys.argv[1:] if n in OUT] or list(OUT)
    def one(n): t = time.time(); x, s = OUT[n](); write('mus_' + n, x); json.dump(dict(used=sorted(s.used), notes=sorted([(round(float(a), 4), b, c if c is None else round(float(c), 2), d if d is None else round(float(d), 3), round(float(e), 2)) for a, b, c, d, e in s.log], key=lambda q: q[0])), open(os.path.join(BUILD, f'mus_{n}.json'), 'w')); a, b = int(SEC[n]['t0'] * SR), int(SEC[n]['t1'] * SR); return f'{n:4s} {time.time() - t:5.1f} s   rms in section {rms_db(x[a:b]):6.1f} dB   peak {np.abs(x).max():.2f}   notes {len(s.log)}'
    if len(names) == 1: print(one(names[0]))
    else:   # a new process for every chapter: the sampler's dice and caches start fresh, so a chapter sounds the same whether it is made alone or with the others
        with mp.get_context('fork').Pool(min(3, len(names)), maxtasksperchild=1) as pool:
            for line in pool.imap(one, names, chunksize=1): print(line, flush=True)
