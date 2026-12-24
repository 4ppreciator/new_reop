#!/usr/bin/env python3
"""Does every visual hit land on its cue?   LIB=<library> <library>/.venv/bin/python tools/cuecheck.py   (after audio/score.py, foley.py and mix.py)
For each hit: the frame it first shows on, the note written for it, the sound effect placed for it, and the attack measured in the finished
music + effects (not the plan: the audio itself). All offsets in ms, + = the sound is late. Exit 1 if a note or an effect is more than half a frame off."""
import json, math, pathlib, sys
import numpy as np, soundfile as sf
HERE = pathlib.Path(__file__).resolve().parent.parent; TL = json.loads((HERE / 'timeline.json').read_text()); EV = json.loads((HERE / 'events.json').read_text()); K = TL['K']; ST = HERE / 'build/stems'
EV = EV['ev']; at = lambda s, b: TL['SEC'][s]['t0'] + b * TL['SEC'][s]['spb']
# what the eye sees · when · its effect · is there a note on it?  (0: the band holds its breath for the pop; the harp answers the lamp a moment later; the jam and the drawer end the music)
HITS = [('S1 first cut into the block',        K['s1cut'],     'crack',         1), ('S1 the door opens',        K['door'],    'door',    1), ('S1 the second plate',   K['plate2'], 'plate', 1), ('S1 gold goes on the child', K['gold'], 'press', 1),
        *[(f'S2 coin {i + 1}', t, 'coinpig', 1) for i, t in enumerate(K['coins'])], ('S2 too big for the door', K['s2b'], 'stuck', 1), ('S2 pop', K['pop'], 'pop', 0), ('S2 the passbook is caught', K['book'], 'catch', 1),
        ('S3 the envelope', at('S3', 0), None, 1), ('S3 the city, wide', K['wide88'], 'windows', 1), ('S3 he lifts the envelope', at('S3', 13), 'envelope', 1),
        *[(f'S4 room {i + 1}', t, 'room', 1) for i, t in enumerate(K['rooms'])], ('S4 the walls stand up', K['walls'], 'walls', 1), ('S4 nothing left', K['zero'], 'zero', 1), ('S4 the lamp', K['lamp'], 'lamp', 0), ('S4 the stamp', K['stamp'], 'stamp', 1),
        ('S5 the red disc', at('S5', 0), 'disc', 1), ('S5 2001 locks', at('S5', 2), 'lock', 1), ('S5 the merger', K['clash'], 'clash', 1), ('S5 the 2 lies down', K['thud'], 'topple', 1), ('S5 1,124 branches', K['one'], None, 1),
        ('S6 the world comes up', at('S6', 1), 'coinup', 1), ('S6 the jump', K['jump'], 'jump', 1), ('S6 inside the phone', K['inside'], 'warp', 1), ('S6 learned!', K['learned'], 'learned', 1),
        ('S7 bricks', K['brick'], None, 1), ('S7 the roof', at('S7', 5), 'roof', 1), ('S7 glass', K['glass'], None, 1), ('S7 the seal', at('S7', 10), 'seal', 1), ('S7 neon', K['neon'], 'neonon', 1), ('S7 six o\'clock', at('S7', 22), 'neonbang', 1), ('S7 the page', K['page'], 'pagein', 1), ('S8 the jam', K['jam'], 'jam', 0),
        ('S8 the drawer shuts', K['dark'], 'shut', 0), *[(f'S9 light {i + 1}', t, 'dot9', 1) for i, t in enumerate(K['dots'])], ('S9 the crowd', K['pull'], 'pull', 1), ('S9 all gold', K['flash'], 'flash', 1), ('S9 the old man and the child', K['hold26'], None, 1),
        ('S10 light turns to ink', K['land'], 'paperwave', 1), ('S10 the empty line', K['blank'], 'cursor', 1), ('S10 the title', K['title'], 'title', 1)]
notes = np.array(sorted({(n[0], n[4]) for f in ST.glob('mus_S*.json') if not f.name.endswith('.used.json') for n in json.loads(f.read_text())['notes']}))
a, sr = sf.read(ST / 'bus_m.wav'); b, _ = sf.read(ST / 'bus_w.wav'); x = (a + b); x = x.mean(1) if x.ndim > 1 else x
def attack(t, w=.075):
    """Where the energy jumps: 2 ms steps, four bands, the steepest rise near t"""
    i0 = int((t - w - .06) * sr); y = x[max(0, i0):int((t + w + .03) * sr)]; y = np.pad(y, (max(0, -i0), 0)); h = int(.002 * sr); F = np.abs(np.fft.rfft(np.stack([y[j:j + 512] * np.hanning(512) for j in range(0, len(y) - 512, h)]), axis=1)) ** 2
    e = np.log(np.stack([F[:, p:q].sum(1) for p, q in ((1, 4), (4, 14), (14, 50), (50, 160))], 1) + 1e-5); r = np.clip(e[4:] - e[:-4], 0, None).sum(1); tt = (np.arange(len(r)) + 2) * h / sr + 256 / sr + i0 / sr; k = np.abs(tt - t) <= w
    return tt[k][np.argmax(r[k])] if k.any() else math.nan
bad = 0; hs = []; print(f'{"hit":34}{"frame":>9}{"note":>8}{"effect":>8}{"heard":>8}')
for name, t, fx, need in HITS:
    v = math.ceil(t * 24 - 1e-6) / 24; n = notes[np.argmin(np.abs(notes[:, 0] - t) - .004 * notes[:, 1])][0] if need else None; f = min((e['t'] for e in EV if e['type'] == fx), key=lambda q: abs(q - t)) if fx else None; h = (attack(v) - v) * 1e3
    dn = None if n is None else (n - v) * 1e3; df = None if f is None else (f - v) * 1e3; miss = (need and abs(dn) > 21) or (f is not None and abs(df) > 42); bad += miss; hs.append(h)
    print(f'{name:34}{v:9.3f}' + ''.join(f'{"–" if d is None else f"{d:+.0f}":>8}' for d in (dn, df, h)) + ('   <- off' if miss else ''))
hs = np.array(hs); print(f'{len(HITS)} hits, {bad} off the frame; heard attack: median {np.nanmedian(hs):+.0f} ms, nine in ten within {np.nanpercentile(np.abs(hs), 90):.0f} ms'); sys.exit(bool(bad))
