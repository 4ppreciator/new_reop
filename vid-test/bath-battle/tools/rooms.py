"""목욕탕 배경 두 장: js/hall.png (384x180, 전투) 와 js/pool.png (320x180, 결말). 문, 벽화, 배관까지 전부 코드로 그린다."""
import os, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFont
D = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); rng = np.random.default_rng(4)
hx = lambda s: tuple(int(s[i:i+2], 16) for i in (0, 2, 4)); B4 = np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]])/16+1/32
F = lambda n, b=True: ImageFont.truetype(f'{D}/fonts/Galmuri11{"-Bold" if b else ""}.ttf', n)
class G:
    def __init__(s, w, h, c='000000'): s.w, s.h = w, h; s.im = Image.new('RGB', (w, h), hx(c)); s.d = ImageDraw.Draw(s.im); s.d.fontmode = '1'
    def r(s, x, y, w, h, c): s.d.rectangle((x, y, x+w-1, y+h-1), fill=hx(c)); return s
    def l(s, pts, c, w=1): s.d.line(pts, fill=hx(c), width=w); return s
    def e(s, x, y, rx, ry, c): s.d.ellipse((x-rx, y-ry, x+rx, y+ry), fill=hx(c)); return s
    def p(s, pts, c): s.d.polygon(pts, fill=hx(c)); return s
    def t(s, x, y, str_, c, n=12, b=True): s.d.text((x, y), str_, fill=hx(c), font=F(n, b)); return s
    def grad(s, x, y, w, h, cs):                      # 세로 그러데이션: 섞지 않고 바이어 점으로만
        a = np.array(s.im); cs = [np.array(hx(c)) for c in cs]
        for j in range(h):
            v = j/max(1, h-1)*(len(cs)-1)
            for i in range(w): k = int(v); k += (v-k) > B4[(y+j) % 4, (x+i) % 4]; a[y+j, x+i] = cs[min(k, len(cs)-1)]
        s.im = Image.fromarray(a); s.d = ImageDraw.Draw(s.im); s.d.fontmode = '1'; return s
def tiles(g, x, y, w, h, n, base, grout, light, dark):
    g.r(x, y, w, h, grout)
    for j in range(y, y+h, n):
        for i in range(x, x+w, n):
            q = rng.random(); c = light if q < .10 else dark if q < .22 else base
            ww, hh = min(n-1, x+w-i), min(n-1, y+h-j)
            if ww > 0 and hh > 0: g.r(i, j, ww, hh, c); g.r(i, j, ww, 1, light) if c != light else None
def mural(g, x, y, w, h):                             # 타일 벽화: 해, 겹친 산, 소나무, 물결
    g.r(x-3, y-3, w+6, h+6, '5d3b22').r(x-2, y-2, w+4, h+4, 'a8733c').r(x-1, y-1, w+2, h+2, '3c2416')
    g.grad(x, y, w, int(h*.62), ['4aa8d8', '7cc8e4', 'b4e0e4', 'f4e6c0', 'f8cf9a'])
    m = G(w, h, 'ff00ff'); cx = w*.30
    m.e(cx, h*.33, h*.14, h*.14, 'fff3cf').e(cx, h*.33, h*.105, h*.105, 'f0522e')
    for px, py, pw, c, sc in ((w*.62, h*.16, w*.40, '5a86b8', 'f4f8fc'), (w*.36, h*.34, w*.30, '4a74a4', 'dfeaf4'), (w*.86, h*.36, w*.26, '4a74a4', 'dfeaf4')):
        m.p([(px, py), (px+pw, h*.72), (px-pw, h*.72)], c); s = h*.15; k = pw/(h*.72-py); m.p([(px, py), (px+s*k, py+s), (px+s*k*.45, py+s*.72), (px+s*k*.1, py+s*1.15), (px-s*k*.4, py+s*.75), (px-s*k, py+s)], sc)
        m.p([(px, py+s*1.1), (px+pw, h*.72), (px+pw*.35, h*.72)], '3f6794')
    m.p([(0, h*.62), (w*.18, h*.52), (w*.4, h*.66), (w*.6, h*.58), (w, h*.68), (w, h), (0, h)], '2f7d57').p([(0, h*.72), (w*.3, h*.62), (w*.55, h*.73), (w*.8, h*.65), (w, h*.74), (w, h), (0, h)], '226246')
    m.r(0, int(h*.76), w, h, '2f7fb8')
    for j, c in enumerate(('8fd0ea', '4a9fd0', 'bfe8f4', '3a8cc4')):
        yy = int(h*.79+j*h*.055)
        for i in range(-4+j*5 % 9, w, 14): m.r(i, yy, 7, 1, c).r(i+2, yy-1, 3, 1, c)
    tx, ty = int(w*.10), int(h*.80); m.l([(tx, ty), (tx+3, ty-int(h*.22)), (tx+1, ty-int(h*.42)), (tx+6, ty-int(h*.58))], '4a2c18', 2)
    for ox, oy, rx in ((5, .60, .055), (-2, .48, .05), (9, .42, .05), (0, .33, .045)): m.e(tx+ox, ty-h*oy, w*rx, h*.045, '1c5038').e(tx+ox-1, ty-h*oy-1, w*rx*.7, h*.025, '3d8f5c')
    q = np.array(m.im); k = (q != [255, 0, 255]).any(-1); a = np.array(g.im); a[y:y+h, x:x+w][k] = q[k]
    for j in range(y, y+h, 6): a[j, x:x+w] = (a[j, x:x+w]*.86).astype(int)          # 타일 줄눈
    for i in range(x, x+w, 6): a[y:y+h, i] = (a[y:y+h, i]*.86).astype(int)
    g.im = Image.fromarray(a); g.d = ImageDraw.Draw(g.im); g.d.fontmode = '1'
def onsen(g, x, y, c):                                # 김 세 줄과 그릇
    g.l([(x-6, y+2), (x-6, y+6), (x-3, y+9), (x+3, y+9), (x+6, y+6), (x+6, y+2)], c, 2)
    for d in (-3, 0, 3): g.l([(x+d, y-6), (x+d+1, y-4), (x+d-1, y-1), (x+d, y+3)], c)
W1, W2, W3, W4 = '9fd0c8', '6fa8a4', 'c4e8de', '88bdb8'
def hall():
    g = G(384, 180); tiles(g, 0, 14, 384, 90, 8, W1, W2, W3, W4)
    g.r(0, 0, 384, 14, '6a4a34').r(0, 0, 384, 3, '4a3022').r(0, 12, 384, 2, '3a2418').r(0, 4, 384, 1, '8a6444')
    for x in range(20, 384, 58): g.r(x, 0, 6, 13, '4a3022').r(x, 0, 1, 13, '7a563c')
    tiles(g, 0, 96, 384, 8, 4, '2f6f92', '1f4c6a', '5aa0c0', '275f80')
    mural(g, 124, 26, 138, 60)
    # 미닫이문
    g.r(20, 30, 62, 76, '4a2f1e').r(22, 32, 58, 74, '7a5236')
    for x in (24, 52):
        g.r(x, 34, 26, 70, 'a87848').r(x+2, 36, 22, 44, 'd8ece8').r(x+2, 82, 22, 20, '8a5f3a').r(x+2, 82, 22, 1, 'c0905c')
        g.r(x+2, 50, 22, 1, 'a87848').r(x+2, 65, 22, 1, 'a87848').r(x+12, 36, 1, 44, 'a87848')
        for i, j in ((4, 39), (5, 40), (6, 41), (15, 54), (16, 55)): g.r(x+i, j, 1, 5, 'f6fffc')
    g.r(47, 62, 2, 10, '3a2418').r(54, 62, 2, 10, '3a2418')
    g.r(16, 20, 70, 3, '3a2418')                                                       # 무명 가리개
    for i in range(3): g.p([(19+i*22, 22), (39+i*22, 22), (38+i*22, 42), (19+i*22, 42)], 'c23a2a').r(19+i*22, 22, 1, 20, 'e0604a').r(38+i*22, 22, 1, 20, '8f2418')
    onsen(g, 51, 31, 'fff6e4')
    # 거울과 꼭지, 고장 난 배관
    g.r(276, 18, 3, 78, 'b06a3a').r(276, 18, 1, 78, 'e09a60').r(276, 24, 108, 4, 'b06a3a').r(276, 24, 108, 1, 'e09a60').r(274, 40, 7, 4, '8a4a24').r(274, 72, 7, 4, '8a4a24')
    for x in (292, 324, 356):
        g.r(x-1, 38, 24, 26, '8a9aa8').r(x, 39, 22, 24, 'bfe0ea').p([(x+3, 60), (x+15, 41), (x+18, 41), (x+6, 60)], 'e6f7fb').r(x+1, 40, 20, 1, 'e6f7fb')
        g.r(x+9, 72, 5, 3, 'c8d0d8').r(x+7, 75, 9, 2, '8a9aa8').r(x+10, 77, 3, 4, 'c8d0d8').r(x+4, 72, 3, 3, 'd84a3a').r(x+16, 72, 3, 3, '3a74c8')
    g.r(286, 86, 98, 3, 'dfe8ea').r(286, 89, 98, 2, '7f979c')
    g.l([(300, 28), (303, 32)], '3a2418').l([(322, 28), (319, 32)], '3a2418').r(296, 31, 31, 16, '3a2418').r(297, 32, 29, 14, 'f4e2b0').t(300, 33, '고장', 'c22a1e', 12)
    for i, (bx, by) in enumerate(((352, 80), (366, 80), (359, 73))): g.p([(bx, by), (bx+13, by), (bx+11, by+6), (bx+2, by+6)], 'f2c02e').r(bx, by, 13, 1, 'ffe27a').r(bx+2, by+5, 10, 1, 'c08a14')
    # 바닥: 원근 타일
    vx, vy, a = 192, 52, None; g.r(0, 104, 384, 76, '7f9fb0')
    ys = [104, 107, 111, 116, 123, 132, 144, 160, 181]
    for j in range(len(ys)-1):
        for i in range(-22, 23):
            f = lambda y, i: vx+i*22*(y-vy)/(104-vy)*.8; c = ('a9c4cc', '8fb0bc')[(i+j) % 2]
            g.p([(f(ys[j], i), ys[j]), (f(ys[j], i+1), ys[j]), (f(ys[j+1], i+1), ys[j+1]-1), (f(ys[j+1], i), ys[j+1]-1)], c)
        g.r(0, ys[j], 384, 1, '6d8f9e')
    g.r(0, 104, 384, 2, '4a6a7a')
    g.e(192, 128, 9, 3, '5a7a88').e(192, 128, 7, 2, '3a5560'); [g.r(x, 126, 1, 5, '8aa4ae') for x in range(187, 199, 3)]
    for x, y in ((8, 150), (352, 152)): g.e(x+12, y+16, 15, 3, '6d8f9e').r(x+2, y+4, 20, 12, 'd8a868').r(x+2, y+4, 3, 12, 'f0c88c').r(x+19, y+4, 3, 12, 'a87840').e(x+12, y+4, 12, 4, 'f0d0a0').e(x+12, y+4, 8, 2, 'c89858')
    return g.im
def door():                                           # 열린 문: 밤하늘과 복도의 불빛
    g = G(62, 76, '4a2f1e'); g.grad(3, 3, 56, 60, ['12183a', '1c2856', '2c3c74', '4a4c80']).r(3, 63, 56, 13, '2a2438')
    for x, y in ((10, 9), (22, 18), (47, 8), (38, 24), (14, 33), (52, 30)): g.r(x, y, 1, 1, 'f4f0d0')
    g.p([(3, 48), (14, 38), (26, 48), (40, 36), (58, 50), (58, 63), (3, 63)], '161a34'); g.r(20, 52, 3, 4, 'f4c05a').r(44, 50, 3, 4, 'f4c05a'); g.r(1, 1, 5, 75, 'a87848').r(56, 1, 5, 75, 'a87848'); return g.im
def pool():
    g = G(320, 180); tiles(g, 0, 10, 320, 70, 8, W1, W2, W3, W4)
    g.r(0, 0, 320, 10, '6a4a34').r(0, 8, 320, 2, '3a2418').r(0, 3, 320, 1, '8a6444')
    mural(g, 52, 16, 216, 52)
    for x in (10, 282):
        g.r(x, 18, 28, 30, '4a2f1e').r(x+2, 20, 24, 26, '16204a').r(x+13, 20, 2, 26, '4a2f1e').r(x+2, 32, 24, 2, '4a2f1e')
        for i, j in ((5, 23), (20, 28), (9, 39), (22, 42)): g.r(x+i, j, 1, 1, 'f4f0d0')
    g.e(289, 26, 4, 4, 'fff2b8').e(291, 25, 3, 3, '16204a')
    g.r(0, 72, 320, 3, 'f4fbfa').r(0, 75, 320, 4, 'cfe2e4').r(0, 79, 320, 3, '6f98a4')
    g.grad(0, 82, 320, 72, ['2c8f98', '3aa6a8', '4fbcb6', '64ccc0', '7ad8c8'])
    g.r(0, 154, 320, 3, 'f4fbfa').r(0, 157, 320, 8, 'cfe2e4').r(0, 165, 320, 15, '8fb0bc')
    for x in range(0, 320, 16): g.r(x, 157, 1, 8, '9fbcc2').r(x, 165, 1, 15, '6d8f9e')
    g.r(0, 164, 320, 1, '6f98a4'); return g.im
if __name__ == '__main__':
    a, b, c = hall(), pool(), door(); a.save(D+'/js/hall.png'); b.save(D+'/js/pool.png'); c.save(D+'/js/door.png')
    if len(sys.argv) > 1: q = Image.new('RGB', (384, 364)); q.paste(a, (0, 0)); q.paste(b, (0, 184)); q.paste(c, (322, 184)); q.resize((384*4, 364*4), 0).save(sys.argv[1])
