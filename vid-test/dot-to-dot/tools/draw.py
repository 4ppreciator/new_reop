"""도트 생물 12종을 그려 sprites/regular/*.png (68x56 투명 PNG) 와 js/atlas.png, js/world.json 으로 저장한다.
모든 도안은 이 영상을 위해 새로 만든 것이다."""
import json, os, sys, colorsys
import numpy as np
from PIL import Image
W, H = 68, 56
D = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
Y, X = np.mgrid[0:H, 0:W] + 0.5
hx = lambda s: tuple(int(s[i:i+2], 16) for i in (0, 2, 4))

def E(cx, cy, rx, ry=None, rot=0):
    ry = ry or rx; a = np.radians(rot); dx, dy = X-cx, Y-cy
    u, v = dx*np.cos(a)+dy*np.sin(a), -dx*np.sin(a)+dy*np.cos(a)
    return (u/rx)**2+(v/ry)**2 <= 1
def R(x0, y0, x1, y1, r=0):
    m = (X > x0) & (X < x1) & (Y > y0) & (Y < y1)
    if r:
        dx = np.maximum(np.maximum(x0+r-X, X-(x1-r)), 0); dy = np.maximum(np.maximum(y0+r-Y, Y-(y1-r)), 0)
        m &= dx*dx+dy*dy <= r*r
    return m
def P(*p):
    m = np.zeros((H, W), bool); n = len(p)
    for i in range(n):
        (x1, y1), (x2, y2) = p[i], p[(i+1) % n]
        if y1 == y2: continue
        m ^= ((y1 > Y) != (y2 > Y)) & (X < (x2-x1)*(Y-y1)/(y2-y1)+x1)
    return m
def L(w, *p):
    d = np.full((H, W), 1e9)
    for (x1, y1), (x2, y2) in zip(p, p[1:]):
        t = np.clip(((X-x1)*(x2-x1)+(Y-y1)*(y2-y1))/max(1e-6, (x2-x1)**2+(y2-y1)**2), 0, 1)
        d = np.minimum(d, np.hypot(X-x1-t*(x2-x1), Y-y1-t*(y2-y1)))
    return d <= w/2
def arc(cx, cy, r, a0, a1, w, n=24, ry=None):
    ry = ry or r
    return L(w, *[(cx+r*np.cos(np.radians(a)), cy+ry*np.sin(np.radians(a))) for a in np.linspace(a0, a1, n)])

class S:
    """ramp = (선, 그늘, 중간, 밝음, 하이라이트)"""
    def __init__(s): s.c = np.zeros((H, W, 3), int); s.a = np.zeros((H, W), bool); s.o = np.zeros((H, W, 3), int); s.eyes = []
    def part(s, m, ramp, line=True, lit=None, flat=False):
        r = [hx(q) for q in ramp.split()]
        if not m.any(): return s
        ys, xs = np.where(m); x0, x1, y0, y1 = xs.min(), xs.max()+1, ys.min(), ys.max()+1
        cx, cy, rx, ry = lit or ((x0+x1)/2, (y0+y1)/2, (x1-x0)/2+.5, (y1-y0)/2+.5)
        d = np.hypot((X-cx)/rx+.34, (Y-cy)/ry+.5)                       # 왼쪽 위에서 오는 빛
        tone = np.select([d > 1.24, d > .74, d > .3], [1, 2, 3], 4)
        if flat: tone[:] = 2
        for k in range(1, 5): s.c[m & (tone == k)] = r[k]
        if line:
            q = np.pad(m, 1); inner = q[:-2, 1:-1] & q[2:, 1:-1] & q[1:-1, :-2] & q[1:-1, 2:]
            p = np.pad(s.a & ~m, 1); touch = p[:-2, 1:-1] | p[2:, 1:-1] | p[1:-1, :-2] | p[1:-1, 2:]
            s.c[m & ~inner & touch] = r[0]
        s.a |= m; s.o[m] = r[0]
        return s
    def px(s, col, *pts):
        for x, y in pts: s.c[y, x] = hx(col); s.a[y, x] = True; s.o[y, x] = hx(col)
        return s
    def paint(s, m, col): s.c[m & s.a] = hx(col); return s
    def eye(s, x, y, w=3, h=4, col='1b1c24', lid=None): s.eyes.append((x, y, w, h, col)); return s
    def done(s, blink=False):
        c, a = s.c.copy(), s.a.copy()
        for x, y, w, h, col in s.eyes:
            if blink: c[y+h//2, x:x+w] = hx(col)
            else:
                c[y:y+h, x:x+w] = hx(col); g = hx('1b1c24') if col != '1b1c24' else (255, 255, 255)
                if g[0] == 255: c[y+1, x+1] = g; c[y+1:y+h-2, x+1] = g
                else: c[y+1:y+h, x:x+w-1] = g
        p = np.pad(a, 1); out = np.zeros((H, W, 4), np.uint8); ink = np.array(hx('16161d'))
        out[a, :3] = c[a]; out[a, 3] = 255
        for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0)):
            n = np.roll(a, (dy, dx), (0, 1)) & ~a & (out[..., 3] == 0)
            col = (np.roll(s.o, (dy, dx), (0, 1))*.45+ink*.55)
            out[n, :3] = col[n]; out[n, 3] = 255
        return out

INK = '16161d 22222c 2f303c 454757 6a6d80'
def pyeondulgi():
    s = S(); wht = '9aa0b2 c4c9d6 f3f3f1 ffffff ffffff'; org = 'b4490f d9641a f28a24 ffad4a ffc878'
    for d in (-1, 1):
        f = lambda x: 34+d*x
        s.part(P((f(16), 24), (f(27), 14), (f(28), 20), (f(26), 27), (f(16), 35)), wht)
        s.paint(L(1, (f(18), 28), (f(26), 21)), 'c4c9d6').paint(L(1, (f(18), 32), (f(25), 27)), 'c4c9d6')
        s.part(R(34+d*7-1.5, 41, 34+d*7+1.5, 47), org, flat=True); s.part(R(34+d*7-3-(d < 0), 46, 34+d*7+3-(d < 0), 48), org, flat=True)
    s.part(R(16, 18, 52, 43, 2), wht, line=True)
    s.paint(R(17, 41, 51, 43), 'c4c9d6')
    s.paint(L(1.3, (16, 43), (29, 32)) | L(1.3, (52, 43), (39, 32)), 'c4c9d6')
    s.paint(L(1.9, (17, 19), (34, 33.5), (51, 19)), '9aa0b2')
    s.part(P((31, 24), (37, 24), (34, 28.5)), org, line=False)
    s.eye(25, 20, 4, 5).eye(39, 20, 4, 5)
    s.px('ff9d9d', (23, 26), (24, 26), (43, 26), (44, 26))
    s.part(E(34, 34, 5.6), 'a3170c b81f10 e6321e e6321e ff6a52'); s.px('a3170c', (32, 32), (35, 32), (31, 33), (32, 33), (33, 33), (34, 33), (35, 33), (36, 33), (32, 34), (33, 34), (34, 34), (35, 34), (33, 35), (34, 35))
    return s
def sikppang():
    s = S(); cr = '6e3a14 94551f c47a33 dc9a4d efbb74'; cm = 'c79a5a e6c58c f8e3b6 fff0cd fff8e4'
    s.part(L(5, (50, 42), (57, 38), (57, 29), (53, 26)), cr)
    s.part(P((16, 22), (17, 9), (28, 17)), cr).part(P((40, 17), (48, 9), (50, 22)), cr)
    s.paint(P((19, 19), (19, 13), (24, 17)), 'f3a59b').paint(P((44, 17), (47, 13), (48, 19)), 'f3a59b')
    b = E(23, 23, 10.5, 8.5) | E(43, 23, 10.5, 8.5) | R(16, 21, 50, 48, 3) | R(23, 15, 43, 30)
    s.part(b, cr)
    i = E(24, 24, 8.5, 6.5) | E(42, 24, 8.5, 6.5) | R(18.5, 23, 47.5, 45.5, 2) | R(24, 18, 42, 30)
    s.part(i, cm, line=False)
    s.eye(24, 28, 3, 4).eye(39, 28, 3, 4)
    s.px('d9706a', (32, 32), (33, 32)).px('94551f', (31, 34), (32, 33), (33, 33), (34, 34), (30, 33), (35, 33))
    s.px('f7a98f', (21, 33), (22, 33), (43, 33), (44, 33))
    s.part(E(25, 46.5, 4, 2.6), cm).part(E(41, 46.5, 4, 2.6), cm)
    return s
def danchu():
    s = S(); sk = '6b7d1e 8ea82c b9cf46 d5e36f ecf3a6'; sh = '0b5a5c 11787a 1a9f9c 3cc4ba 8be6d8'
    s.part(E(24, 45, 4.5, 4), sk).part(E(47, 45, 4.5, 4), sk).part(P((51, 40), (60, 43), (51, 46)), sk)
    s.part(E(15, 34, 8, 7), sk).part(L(6, (18, 38), (26, 40)), sk, line=False)
    s.part(E(37, 28, 17, 16), sh); s.paint(E(37, 28, 13.5, 12.5) & ~E(37, 28, 12, 11), '0b5a5c')
    s.part(E(37, 28, 12, 11), sh, line=False)
    for x in (32, 42):
        for y in (23.5, 32.5): s.paint(E(x, y, 2.4), '083c40')
    s.paint(L(1.7, (32, 23.5), (42, 32.5)) | L(1.7, (42, 23.5), (32, 32.5)), 'ffcf3f'); s.paint(L(1, (37, 28), (38, 28)), 'd99a12')
    s.eye(10, 31, 3, 4); s.px('6b7d1e', (9, 38), (10, 39), (11, 39), (12, 39)); s.px('f29a76', (15, 36), (16, 36))
    return s
def tteugae():
    s = S(); y = '56307f 7343a6 9b63d0 bd8ae8 dcb9f7'; f = 'a5754c cf9f70 f0cb9c fbe2bf fff2dc'; w = '8a5a20 b07b34 d9a653 efc67c f9e0ae'
    s.part(L(2, (46, 22), (58, 6)), w, flat=True).part(L(2, (38, 20), (45, 3)), w, flat=True)
    s.part(E(58, 6, 2.6), '9c1c4a c22a5f ec4a80 ff7fa6 ffc0d4').part(E(45, 4, 2.6), '9c1c4a c22a5f ec4a80 ff7fa6 ffc0d4')
    s.part(L(1.6, (50, 43), (56, 47), (61, 45), (64, 47)), y, flat=True)
    s.part(E(26, 46, 3.6, 2.6), f).part(E(42, 46.5, 3.6, 2.6), f)
    s.part(E(39, 30, 16.5, 16), y)
    for k in range(4): s.paint(arc(33-k*1.5, 44+k*2, 14+k*4.6, -95, -15, 1.1) & E(39, 30, 16, 15.5), '7343a6')
    for k in range(3): s.paint(arc(56, 14, 13+k*5, 95, 170, 1.1) & E(39, 30, 16, 15.5), 'dcb9f7')
    s.part(E(22, 36, 9.5, 8.5) | E(14, 38.5, 5, 4), f)
    s.paint(E(10.5, 37, 2.2, 1.8), '2a1a1c'); s.eye(19, 32, 3, 4); s.px('a5754c', (13, 41), (14, 42), (15, 42), (16, 41)); s.px('f59a86', (24, 38), (25, 38))
    s.part(E(29, 27, 3.6, 3.6), f)
    return s
def sotkkeobi():
    s = S(); g = '3f5a1c 587a26 7fa338 a3c455 cfe38c'; b = 'a88d4a cdb676 ecdfa9 f7efc9 fffbe6'; p = '17181f 262831 3a3d49 5a5e6e 8b90a2'
    s.part(E(17, 45, 6, 3.6), g).part(E(51, 45, 6, 3.6), g)
    s.part(E(34, 38, 19, 10), g); s.part(E(34, 43, 13, 5) , b, line=False)
    s.part(E(24, 28.5, 5.6), g).part(E(44, 28.5, 5.6), g)
    s.paint(L(1.1, (19, 37), (26, 39.3), (34, 40), (42, 39.3), (49, 37)), '3f5a1c')
    s.part(E(34, 14, 14, 7), 'b9b3a4 d8d3c4 f4f1e8 ffffff ffffff')
    s.part(E(31, 10.5, 5.2, 3.4), 'c9c9c9 e6e6e6 ffffff ffffff ffffff', line=True); s.part(E(31, 10.3, 2.6, 1.8), 'd98a0c f2a516 ffc62e ffd95f ffeb9e', line=False)
    s.paint(R(38, 10, 43, 12), '4f8a2f').paint(R(40, 12, 45, 14), 'e2552f').paint(R(22, 11, 26, 13), '4f8a2f')
    s.part(P((15, 15), (53, 15), (49, 25), (43, 28), (25, 28), (19, 25)), p); s.part(R(13, 14, 55, 18, 1.5), p)
    s.part(R(9.5, 15, 14, 18.5, 1), p).part(R(54, 15, 58.5, 18.5, 1), p)
    s.eye(22, 28, 4, 5).eye(42, 28, 4, 5); s.px('f0a080', (17, 34), (18, 34), (49, 34), (50, 34)).px('3f5a1c', (33, 35), (35, 35))
    return s
def yeonpil():
    s = S(); g = '17603f 1f8053 2fa66c 5cc88c a3e6bd'; y = 'b5730a d99512 f9bd22 ffd658 ffeb9c'; wd = 'a8794a d0a06a eec596 f8dcb8 fff0dc'
    s.part(L(6, (52, 38), (59, 33), (60, 24)), g); s.part(R(56.5, 18, 63.5, 23), '7d8494 a3aaba ccd2de e9edf4 ffffff', flat=False); s.part(R(56.5, 11, 63.5, 18, 2), 'b44a66 d8637f f48fa5 ffb4c3 ffd9e0')
    for x in (29, 49): s.part(R(x-3.5, 40, x+3.5, 48, 1.5), g)
    s.part(E(41, 36, 15, 9), g); s.paint(E(39, 41, 12, 3), 'cfe9a8')
    for x in (38, 44, 50): s.part(P((x-3, 28.5), (x, 23.5), (x+3, 28.5)), g)
    s.part(R(13, 30, 33, 40), y, lit=(23, 35, 40, 5.5)); s.paint(R(13, 33, 32, 34), 'ffeb9c').paint(R(13, 37, 32, 38), 'd99512')
    s.part(P((13.5, 30), (13.5, 40), (3, 35.6)), wd); s.paint(P((7.5, 32), (7.5, 39), (2, 35.6)), '2a2b36')
    s.part(E(31, 31, 6.5, 6), g); s.eye(28, 27, 3, 5)
    s.paint(L(1, (14, 38.6), (31, 38.6)), 'b5730a')
    for x in (17, 22, 27): s.px('ffffff', (x, 39), (x+1, 39))
    return s
def subak():
    s = S(); g = '0e4a2a 146338 209250 47b970 93e0a8'; k = INK
    for x in (25, 36, 47): s.part(L(2.4, (x, 42), (x-3, 48)), k, flat=True)
    s.part(L(1.4, (14, 31), (9, 21), (6, 21)), k, flat=True).part(L(1.4, (19, 30), (18, 19), (15, 18)), k, flat=True)
    s.part(E(18, 37, 8.5, 8), k)
    cl = Y < 44.5
    s.part(E(41, 35, 20, 19) & cl, g)
    for a in (0, 1, 2, 3):
        x = 30+a*8.2; pts = [(x+(a-1.4)*(-3.4+t*.95)+(1.3 if t % 2 else -1.3), 16+t*4.2) for t in range(8)]
        s.paint(L(2.6, *pts) & E(41, 35, 19.2, 18.2) & cl, '146338')
    w = P((38, 14), (62, 50), (31, 50)) & E(41, 35, 17.6, 16.8) & cl
    s.part(P((38, 12), (64, 50), (30, 50)) & E(41, 35, 19.5, 18.5) & cl, 'e8f3c8 e8f3c8 f4fadf ffffff ffffff', line=True)
    s.part(w, 'b3182b cf2438 f0414e ff6d70 ff9c98', line=False)
    for x, y in ((38, 25), (43, 28), (37, 33), (43, 36), (49, 36), (36, 40), (42, 42), (50, 42)): s.px('2a1418', (x, y), (x, y+1))
    s.eye(12, 34, 4, 5, 'ffffff'); s.px('f26d7a', (18, 41), (19, 41)).px('8b90a2', (12, 42), (13, 42), (14, 42))
    return s
def yokjo():
    s = S(); b = '1d4a86 2a66b0 3f8bdc 6fb2f2 b3dbff'; t = '9aa0b2 c4c9d6 eceef2 ffffff ffffff'; o = '9a6a14 c08a22 e6b33c f7d06a ffeaa8'
    s.part(L(5, (50, 32), (57, 26), (58, 18)), b).part(E(53, 13.5, 5.4, 3.2, 25), b).part(E(62, 13.5, 4.6, 3.2, -30), b)
    s.part(E(32, 28, 19, 14), b)
    s.part(E(30, 34, 17, 7), 'a9c4dc cadff0 eef7ff ffffff ffffff', line=False)
    s.part(L(2, (32, 13), (32, 8)), '6fc3ea 8fd6f5 b8ebff e0f8ff ffffff', flat=True).part(arc(28, 8, 4, 180, 360, 2), '6fc3ea 8fd6f5 b8ebff e0f8ff ffffff', flat=True).part(arc(36, 8, 4, 180, 360, 2), '6fc3ea 8fd6f5 b8ebff e0f8ff ffffff', flat=True)
    s.eye(19, 25, 4, 5); s.px('f59aa8', (18, 31), (19, 31)); s.paint(L(1, (13, 30), (16, 31.5)), '1d4a86')
    for x in (16, 50): s.part(E(x, 47, 3, 2.4), o)
    s.part(P((10, 35), (58, 35), (53, 44), (48, 46.5), (20, 46.5), (15, 44)), t); s.part(R(7, 33, 61, 37, 2), t)
    for x, y, r in ((22, 32, 3.6), (28, 31, 2.8), (43, 32, 3.8), (48.5, 31.5, 2.6)): s.part(E(x, y, r), 'a9c4dc cfe6f4 f2fbff ffffff ffffff')
    s.paint(R(20, 40, 47, 41), 'c4c9d6')
    return s
def udong():
    s = S(); k = 'a02c58 c9416f ee6b92 ff98b3 ffc9d6'; bw = '14265c 1d3780 2e52b2 5379d8 90aef0'; n = 'c79a4e e0bd77 f8e2a8 fff1cc fffbe8'
    for x, y in ((17, 43), (51, 43), (25, 46), (43, 46), (34, 47)): s.part(E(x, y-1.5, 5.4, 4.2), k)
    s.part(E(34, 32, 15, 13), k); s.part(R(21, 34, 47, 43, 4), k, line=False, lit=(34, 30, 18, 14))
    s.part(L(1.8, (45, 14), (60, 3)), 'b4490f d9641a e8842e f6a95c ffd0a0', flat=True).part(L(1.8, (42, 13), (53, 2)), 'b4490f d9641a e8842e f6a95c ffd0a0', flat=True)
    s.part(E(34, 14, 14, 5.6), n)
    for r in (3, 6.5, 10): s.paint(arc(33, 16, r, 180, 360, 1, ry=r*.42+1) & (Y < 16), 'e0bd77')
    s.part(E(26, 11.5, 4, 3), 'c9c9d2 e8e8ee ffffff ffffff ffffff'); s.px('ee6b92', (25, 11), (26, 10), (27, 11), (26, 12))
    s.part(P((15, 15), (53, 15), (49, 24), (43, 27.5), (25, 27.5), (19, 24)), bw); s.part(R(13.5, 13.5, 54.5, 17, 1.5), bw)
    for x in range(18, 50, 6): s.paint(L(1, (x, 22), (x+2, 20), (x+4, 22)), 'ffffff')
    s.part(L(2.4, (20, 16), (19, 24), (20, 29)), n, flat=True).part(L(2.4, (48, 16), (48, 22)), n, flat=True)
    s.eye(26, 31, 3, 5).eye(39, 31, 3, 5); s.part(E(34, 37, 2.6, 2.2), 'a02c58 7d1f42 7d1f42 7d1f42 7d1f42')
    s.px('ffc9d6', (23, 37), (24, 37), (44, 37), (45, 37))
    return s
def usan():
    s = S(); c = '1c2a5e 27397c 3a55ac 5f7ed2 9db6f0'; b = '2c2140 40305c 5c4782 7d66a8 ab97d0'; m = '7d5418 a87426 d39a3e eabb68 f8dca0'
    s.part(L(2.4, (34, 40), (34, 48), (36, 50.5), (39, 50.5), (41, 48)), m, flat=True)
    s.part(L(2, (34, 4), (34, 9)), m, flat=True)
    can = (E(34, 28, 27, 21.5) & (Y < 28))
    for x in (12, 23, 34, 45, 56): can &= ~E(x, 29.5, 5.2, 4.2)
    s.part(can, c, lit=(34, 24, 27, 18))
    for x, q in ((17.6, -11), (28.5, -4), (39.5, 4), (50.4, 11)): s.paint(L(1.1, (34, 7), (34+(x-34)*.62, 14), (x, 28)) & can, '1c2a5e')
    for x0, x1 in ((23, 28), (40, 45)): s.paint(P((34, 8), (17.6 if x0 < 30 else 50.4, 28), (28.5 if x0 < 30 else 39.5, 28)) & can & ~E(34, 28, 27, 9), 'e6b83c')
    s.part(P((26, 32), (24, 20), (32, 27)), b).part(P((42, 32), (44, 20), (36, 27)), b)
    s.part(E(34, 34, 9.5, 8.5), b); s.part(E(34, 37, 5.5, 4), 'a99ac0 c7bbda e6def2 f5f0fb ffffff', line=False)
    s.eye(27, 31, 4, 4, 'ffe27a').eye(37, 31, 4, 4, 'ffe27a'); s.px('2c2140', (33, 36), (34, 36), (32, 37), (33, 37), (34, 37), (35, 37)); s.px('ffffff', (32, 38), (35, 38))
    return s
def gimbap():
    s = S(); r = 'b0aa9c d3cec0 f5f2e9 ffffff ffffff'; k = '10201a 18302a 234238 35604f 5b8f78'; q = 'b0aa9c d3cec0 f5f2e9 ffffff ffffff'
    s.part(E(26, 46, 5, 3), r).part(E(42, 46, 5, 3), r)
    s.part(E(22, 15, 5.2), r).part(E(46, 15, 5.2), r); s.paint(E(22, 15.5, 2.3), 'f3a59b').paint(E(46, 15.5, 2.3), 'f3a59b')
    tri = E(34, 16, 9, 7) | P((25.5, 13), (42.5, 13), (55, 38), (13, 38)) | R(12.5, 32, 55.5, 46, 6)
    s.part(tri, r)
    for x, y in ((20, 29), (30, 13), (39, 14), (47, 29), (17, 36), (50, 38), (24, 25), (44, 24)): s.px('d3cec0', (x, y), (x+1, y))
    s.part(R(23, 32, 45, 46), k); s.paint(R(25, 34, 26, 45) | R(32, 34, 33, 45) | R(39, 34, 40, 45), '18302a')
    s.part(E(14, 34, 3.6, 5, 25), r).part(E(54, 34, 3.6, 5, -25), r)
    s.eye(27, 21, 3, 4).eye(38, 21, 3, 4); s.part(E(34, 25.5, 2, 1.5), '2a1a1c 2a1a1c 2a1a1c 2a1a1c 2a1a1c', line=False); s.px('8f887a', (32, 28), (33, 29), (34, 29), (35, 28))
    s.px('f7a98f', (24, 26), (25, 26), (42, 26), (43, 26)); s.part(E(34, 39, 3.2), 'c23a1a e0522c ff7a4a ffa27c ffd0b8')
    return s
def jujeonko():
    s = S(); w = '8096b4 b3c4d8 e4edf5 fbfdff ffffff'; b = '1f4f9a 2d68bd'; g = '9a6a14 c08a22 e6b33c f7d06a ffeaa8'
    s.part(arc(54, 28, 8, -100, 100, 3.4), w)
    for x in (30, 48): s.part(R(x-4, 40, x+4, 48, 1.5), w)
    s.part(L(6.4, (24, 34), (14, 33), (10, 26), (8, 18)), w); s.part(R(3.5, 14, 12, 18, 1), w)
    s.part(E(39, 30, 17, 14.5), w)
    s.part(E(39, 16, 9, 3.6), w).part(E(39, 11, 2.8), g)
    for x, y in ((47, 33), (40, 39)):
        for dx, dy in ((0, -2), (0, 2), (2, 0), (-2, 0)): s.paint(E(x+.5+dx, y+.5+dy, 1.5), '2d68bd')
        s.px('ffcf3f', (x, y))
    s.paint(arc(39, 30, 14.6, 20, 75, 1), '8fb0dc')
    s.part(E(36, 26, 7.5, 8.5, 12), w); s.paint(E(36.4, 26.5, 4.4, 5.4, 12), 'f3b8b8')
    s.eye(24, 25, 3, 4); s.px('f59aa8', (24, 31), (25, 31)); s.paint(L(1, (13, 28), (15.5, 26.5)) | L(1, (12, 24), (14, 23)), '8096b4')
    s.part(E(8, 8.5, 3.4, 2.6), 'a9c4dc cfe6f4 f2fbff ffffff ffffff').part(E(5, 4, 2.2, 1.9), 'a9c4dc cfe6f4 f2fbff ffffff ffffff')
    return s
CAST = [('pyeondulgi', '편둘기', pyeondulgi), ('sikppangnyang', '식빵냥', sikppang), ('danchubuk', '단추북', danchu), ('tteugaedochi', '뜨개도치', tteugae),
        ('sotkkeobi', '솥꺼비', sotkkeobi), ('yeonpirak', '연필악어', yeonpil), ('subakbeolle', '수박벌레', subak), ('yokjogorae', '욕조고래', yokjo),
        ('udongmuneo', '우동문어', udong), ('usanjwi', '우산쥐', usan), ('gimbapgom', '김밥곰', gimbap), ('jujeonko', '주전코', jujeonko)]
if __name__ == '__main__':
    os.makedirs(f'{D}/sprites/regular', exist_ok=True); os.makedirs(f'{D}/sprites/blink', exist_ok=True)
    for slug, ko, f in CAST:
        s = f(); 
        for k, bl in (('regular', False), ('blink', True)): Image.fromarray(s.done(bl)).save(f'{D}/sprites/{k}/{slug}.png')
    if len(sys.argv) > 1:
        im = Image.new('RGB', (4*68*6, 3*56*6), (214, 212, 205))
        for i, (slug, *_ ) in enumerate(CAST):
            q = Image.open(f'{D}/sprites/regular/{slug}.png').resize((68*6, 56*6), 0); im.paste(q, (i % 4*408, i//4*336), q)
        im.save(sys.argv[1])
