#!/usr/bin/env python3
"""The living pictures of chapter 10: short loops cut from this film's own finished frames.
   python3 tools/live.py   (after S0-S9 are rendered, before S10)   build/seg/*.mp4 -> assets/live/<id>_NN.jpg + index.json"""
import json, pathlib, shutil, subprocess, sys
HERE = pathlib.Path(__file__).resolve().parent.parent; SEG = HERE / 'build/seg'; OUT = HERE / 'assets/live'
FPS, STEP, N = 24, 2, 20   # every second frame, 20 pictures: played there and back they breathe for three seconds
START = {'s1': 21.4, 's2': 27.75, 's3': 39.4, 's4': 51.2, 's5': 60.95, 's6': 67.2, 's7a': 74.8, 's7b': 76.95, 's7c': 79.75}
pieces = sorted((int(p.stem.split('_')[0]), int(p.stem.split('_')[1]), p) for p in SEG.glob('*_*.mp4') if p.stem.replace('_', '').isdigit())
def cut(name, t0):
    want = [round(t0 * FPS) + i * STEP for i in range(N)]; tmp = OUT / '.tmp'; shutil.rmtree(tmp, ignore_errors=True); tmp.mkdir(parents=True); k = 0
    for a, b, p in pieces:
        idx = [f - a for f in want if a <= f < b]
        if not idx: continue
        sel = '+'.join(f'eq(n\\,{i})' for i in idx)
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', str(p), '-vf', f"select='{sel}',crop=1653:930:133:0,scale=800:450:flags=lanczos", '-fps_mode', 'passthrough', '-q:v', '3', '-start_number', str(k), str(tmp / '%02d.jpg')], check=True); k += len(idx)
    got = sorted(tmp.glob('*.jpg'))
    if len(got) != N: sys.exit(f'{name}: {len(got)} of {N} frames; render that chapter first')
    for old in OUT.glob(f'{name}_*.jpg'): old.unlink()
    for i, f in enumerate(got): f.rename(OUT / f'{name}_{i:02d}.jpg')
    shutil.rmtree(tmp); return N
OUT.mkdir(parents=True, exist_ok=True); index = {k: cut(k, t) for k, t in START.items()}
(OUT / 'index.json').write_text(json.dumps(index)); print('living pictures:', index)
