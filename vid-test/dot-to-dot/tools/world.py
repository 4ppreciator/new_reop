"""sprites/ → js/atlas.png + js/world.json. 편둘기 스프라이트의 도트 하나하나를 칸으로 펴고, 칸마다 생물 한 마리를 그 색으로 물들여 넣는다."""
import json, os, sys
import numpy as np
from PIL import Image
D = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); sys.path.insert(0, D+'/tools')
from draw import CAST
N, BG = 68, (20, 20, 22)
def load(k, slug):
    q = np.zeros((N, N, 4), np.uint8); q[6:62] = np.array(Image.open(f'{D}/sprites/{k}/{slug}.png').convert('RGBA')); return q
reg = [load('regular', s) for s, *_ in CAST]; bl = [load('blink', s) for s, *_ in CAST]
pal = [BG]
def grid(im):
    g = np.zeros((N, N), int)
    for y in range(N):
        for x in range(N):
            if im[y, x, 3]:
                c = tuple(int(v) for v in im[y, x, :3])
                if c not in pal: pal.append(c)
                g[y, x] = pal.index(c)
    return g
A, B = grid(reg[0]), grid(bl[0])
def tint(im, c):        # 밝기만 남기고 칸의 색 하나로 다시 칠한다
    o = im.copy(); L = (im[..., :3] @ np.array([.3, .59, .11]))/255; m = im[..., 3] > 0; lo, hi = np.percentile(L[m], [3, 97]); L = np.clip((L-lo)/(hi-lo), 0, 1)[..., None]
    c = np.array(c, float); lum = c @ np.array([.3, .59, .11])/255
    dark, light = c*(.62 if lum > .3 else .45), c+(255-c)*(.42 if lum > .3 else .26)
    if lum > .85: dark, light = c*.66, np.array([255, 255, 255.])
    o[..., :3] = np.where(L < .5, dark+(c-dark)*L*2, c+(light-c)*(L*2-1)).clip(0, 255); return o
rows = [np.concatenate(reg, 1), np.concatenate(bl, 1)]+[np.concatenate([tint(r, c) for r in reg], 1) for c in pal]
Image.fromarray(np.concatenate(rows, 0)).save(f'{D}/js/atlas.png', optimize=True)
json.dump(dict(n=N, pal=['#%02x%02x%02x' % c for c in pal], a=A.ravel().tolist(), b=B.ravel().tolist(), names=[k for _, k, _ in CAST], slugs=[s for s, *_ in CAST]), open(f'{D}/js/world.json', 'w'), ensure_ascii=False, separators=(',', ':'))
print(len(pal), 'colours;', int((A > 0).sum()), 'dots in the hero;', int((A != B).sum()), 'dots change in a blink')
if len(sys.argv) > 1:
    for y in range(32, 52): print(y, ' '.join('%2d' % v for v in A[y, 22:50]))
    print({i: p for i, p in enumerate(pal)})
