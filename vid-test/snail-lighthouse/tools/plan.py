"""Reads the sprites and decides which brick goes where. Every brick of one stage is used again in the next: same colour, nearest place.
Bricks still missing come from the next drawing.  python plan.py → js/plan.json"""
import os, sys, glob, json, collections, numpy as np
from PIL import Image
from scipy.optimize import linear_sum_assignment
D = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); stages = []
for f in sorted(glob.glob(D + '/sprites/*.png')):
    im = Image.open(f).convert('RGBA'); assert im.size == (68, 56), f'{f}: 68x56 expected'
    x0, y0, x1, y1 = im.getbbox(); a = np.array(im)
    stages.append(dict(w=x1 - x0, h=y1 - y0, cells=[[int(x - x0), int(y - y0), '#%02x%02x%02x' % tuple(a[y, x, :3])] for y in range(y0, y1) for x in range(x0, x1) if a[y, x, 3] > 127]))
bricks = [dict(born=0, home=[i], color=c[2]) for i, c in enumerate(stages[0]['cells'])]; bad = False
xy = lambda s, i: np.array([s['cells'][i][0] - s['w'] / 2, (s['h'] - s['cells'][i][1]) * 1.2])
for n, (a, b) in enumerate(zip(stages, stages[1:])):
    have, want, taken = collections.defaultdict(list), collections.defaultdict(list), set()
    for k, q in enumerate(bricks): have[q['color']].append(k)
    for i, c in enumerate(b['cells']): want[c[2]].append(i)
    for col, ks in have.items():
        if len(ks) > len(want[col]): print(f'stage {n + 1}->{n + 2}: {len(ks)} bricks of {col}, only {len(want[col])} places'); bad = True; continue
        A = np.array([xy(a, bricks[k]['home'][-1]) for k in ks]); B = np.array([xy(b, i) for i in want[col]])
        for p, q in zip(*linear_sum_assignment(((A[:, None] - B[None]) ** 2).sum(-1))): bricks[ks[p]]['home'].append(int(want[col][q])); taken.add(want[col][q])
    for i, c in enumerate(b['cells']):
        if i not in taken: bricks.append(dict(born=n + 1, home=[None] * (n + 1) + [i], color=c[2]))
if bad: sys.exit('a later stage needs at least as many dots of every colour')
json.dump(dict(stages=stages, bricks=bricks), open(D + '/js/plan.json', 'w'), separators=(',', ':'))
print([len(s['cells']) for s in stages], 'dots ·', len(bricks), 'bricks · new per stage', collections.Counter(q['born'] for q in bricks))
