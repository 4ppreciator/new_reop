"""배틀용 포즈와 큰 얼굴, 목욕 장면용 그림을 js/sheet.png + js/sheet.json 으로 만든다. 모든 도안은 새로 그린 것이다."""
import json, os, sys
import numpy as np
from PIL import Image
D = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); sys.path.insert(0, D+'/tools')
import cast as C
from cast import S, hx
K = 1
def scale(k):                    # 같은 도안을 k배 촘촘한 도트로 다시 그린다 (확대가 아니라 새로 그리기)
    global K; K = k; C.W, C.H = 68*k, 56*k; Y, X = np.mgrid[0:C.H, 0:C.W]; C.X, C.Y = (X+.5)/k, (Y+.5)/k
def px(s, col, *pts):
    for x, y in pts: s.c[y*K:y*K+K, x*K:x*K+K] = hx(col); s.a[y*K:y*K+K, x*K:x*K+K] = True; s.o[y*K:y*K+K, x*K:x*K+K] = hx(col)
    return s
S.px = px
def eyes(s, spots, mode, col='1b1c24'):          # spots: (x, y, w, h)
    for x, y, w, h in spots:
        cx, cy = x+w/2, y+h/2
        if mode == 'open':
            m = C.R(x, y, x+w, y+h) if K == 1 else C.R(x, y, x+w, y+h, 1.2); s.paint(m, col); s.paint(C.R(x+1, y+1, x+2, y+3) if K == 1 else C.E(x+1.4, y+1.6, .9, 1.1), 'ffffff')
            if K > 1: s.paint(C.E(x+w-1, y+h-1.1, .45), '8b90a2')
        elif mode == 'shut': s.paint(C.L(1, (x, cy), (x+w, cy)), col)
        elif mode == 'happy': s.paint(C.L(1, (x-.5, cy+1), (cx, cy-1), (x+w+.5, cy+1)), col)
        elif mode == 'hurt':
            d = 1 if cx < 34 else -1; s.paint(C.L(1, (cx-d*2, cy-2), (cx+d*1.5, cy), (cx-d*2, cy+2)), col)
        elif mode == 'angry':
            eyes(s, [(x, y, w, h)], 'open', col)
    return s
def towel(s, cx, y, r=9, k=1.):                  # 양머리 수건
    t = 'b8a890 ddd2bf fbf7ee ffffff ffffff'
    s.part(C.E(cx, y, r, 3.6*k), t); s.part(C.E(cx-r, y+.6, 3.3*k), t).part(C.E(cx+r, y+.6, 3.3*k), t)
    for d in (-1, 1): s.paint(C.E(cx+d*r, y+.6, 1.5*k) & ~C.E(cx+d*r, y+.6, .7*k), 'b8a890')
    s.paint(C.L(1, (cx-r*.55, y+1.6*k), (cx+r*.55, y+1.6*k)), 'e8806a'); return s

G = '3f5a1c 587a26 7fa338 a3c455 cfe38c'; BE = 'a88d4a cdb676 ecdfa9 f7efc9 fffbe6'; PT = '17181f 262831 3a3d49 5a5e6e 8b90a2'
def toad(eye='open', mouth='flat', pot=True, hot=0, bath=False):
    E, R, P, L = C.E, C.R, C.P, C.L; s = S()
    s.part(E(17, 45, 6, 3.6), G).part(E(51, 45, 6, 3.6), G)
    s.part(E(34, 38, 19, 10), G); s.part(E(34, 43, 13, 5), BE, line=False)
    s.part(E(24, 28.5, 5.6), G).part(E(44, 28.5, 5.6), G)
    if not pot: s.part(E(34, 29, 9, 5), G, line=False)
    if mouth == 'flat': s.paint(L(1.1, (19, 37), (26, 39.3), (34, 40), (42, 39.3), (49, 37)), '3f5a1c')
    if mouth == 'smile': s.paint(L(1.1, (20, 35.5), (26, 38.6), (34, 40), (42, 38.6), (48, 35.5)), '3f5a1c')
    if mouth in ('open', 'ouch'):
        ry = 5 if mouth == 'open' else 3; s.part(E(34, 38.5, 9 if mouth == 'open' else 5, ry), '3f1218 5e1a22 7a2430 7a2430 7a2430'); s.paint(E(34, 38.5+ry*.55, 5, ry*.4), 'e06a72')
        if hot: s.paint(E(34, 38.5, 6, 3), 'ffb03a').paint(E(34, 38.5, 3.4, 1.8), 'fff1b0')
    if pot:
        s.part(E(34, 14, 14, 7), 'b9b3a4 d8d3c4 f4f1e8 ffffff ffffff')
        s.part(E(31, 10.5, 5.2, 3.4), 'c9c9c9 e6e6e6 ffffff ffffff ffffff'); s.part(E(31, 10.3, 2.6, 1.8), 'd98a0c f2a516 ffc62e ffd95f ffeb9e', line=False)
        s.paint(R(38, 10, 43, 12), '4f8a2f').paint(R(40, 12, 45, 14), 'e2552f').paint(R(22, 11, 26, 13), '4f8a2f')
        p = ('5a1a12', '8a2a16 c2401c e8692a ff9d45 ffd27a')[1] if hot else PT
        s.part(P((15, 15), (53, 15), (49, 25), (43, 28), (25, 28), (19, 25)), p); s.part(R(13, 14, 55, 18, 1.5), p)
        s.part(R(9.5, 15, 14, 18.5, 1), p).part(R(54, 15, 58.5, 18.5, 1), p)
    eyes(s, [(22, 28, 4, 5), (42, 28, 4, 5)] if pot else [(22, 26, 4, 5), (42, 26, 4, 5)], eye)
    s.px('f0a080', (17, 34), (18, 34), (49, 34), (50, 34)).px('3f5a1c', (33, 35), (35, 35)) if mouth != 'open' else None
    if bath: towel(s, 34, 22, 9.5)
    return s
B = '1d4a86 2a66b0 3f8bdc 6fb2f2 b3dbff'; TB = '9aa0b2 c4c9d6 eceef2 ffffff ffffff'; O = '9a6a14 c08a22 e6b33c f7d06a ffeaa8'; FO = 'a9c4dc cfe6f4 f2fbff ffffff ffffff'
def whale(eye='open', mouth='flat', tub=True, bath=False, brow=False):
    E, R, P, L = C.E, C.R, C.P, C.L; s = S()
    s.part(L(5, (50, 32), (57, 26), (58, 18)), B).part(E(53, 13.5, 5.4, 3.2, 25), B).part(E(62, 13.5, 4.6, 3.2, -30), B)
    s.part(E(32, 28, 19, 14), B)
    s.part(E(30, 35, 17.6, 7), 'a9c4dc cadff0 eef7ff ffffff ffffff', line=False)
    s.paint(E(33, 15.6, 2.6, 1), '1d4a86')
    if mouth == 'flat': s.paint(L(1, (13.5, 29.5), (16.5, 31.2), (20, 31.6)), '1d4a86')
    if mouth == 'smile': s.paint(L(1, (14, 28.5), (16.5, 31.4), (21, 31.2)), '1d4a86')
    if mouth in ('ouch', 'puff'): s.part(E(17 if mouth == 'ouch' else 15, 30.5, 2.6, 2.2), '12294e 1b3a6b 1b3a6b 1b3a6b 1b3a6b')
    eyes(s, [(20, 24, 4, 5)], eye); brow and s.paint(L(1.3, (18.6, 23.6), (25.4, 21.2)), '12294e'); s.px('f59aa8', (25, 30), (26, 30), (25, 31), (26, 31))
    if tub:
        for x in (16, 50): s.part(E(x, 47, 3, 2.4), O)
        s.part(P((10, 35), (58, 35), (53, 44), (48, 46.5), (20, 46.5), (15, 44)), TB); s.part(R(7, 33, 61, 37, 2), TB)
        for x, y, r in ((28, 32.4, 2.4), (43, 32, 3.8), (48.5, 31.5, 2.6)): s.part(E(x, y, r), FO)
        s.paint(R(20, 40, 47, 41), 'c4c9d6')
    if bath: towel(s, 31, 14.5, 9)
    return s
def tub():
    E, R, P = C.E, C.R, C.P; s = S()
    for x in (16, 50): s.part(E(x, 47, 3, 2.4), O)
    s.part(P((10, 35), (58, 35), (53, 44), (48, 46.5), (20, 46.5), (15, 44)), TB); s.part(R(7, 33, 61, 37, 2), TB); s.paint(R(20, 40, 47, 41), 'c4c9d6'); return s
def potboat():
    E, R, P = C.E, C.R, C.P; s = S()
    s.part(E(26, 34, 5, 6), 'c9b79a e3d3b8 fbf1df ffffff ffffff').part(E(40, 34.5, 5, 5.6), 'c9b79a e3d3b8 fbf1df ffffff ffffff')
    s.part(P((15, 36), (53, 36), (49, 46), (43, 49), (25, 49), (19, 46)), PT); s.part(R(13, 35, 55, 39, 1.5), PT); return s
def nurung(a):                                   # 누룽지 부메랑: 도는 원반
    E = C.E; s = S(); w = max(.16, abs(np.cos(a))); s.part(E(34, 28, 13*w, 13), '7a4210 a8641c d99632 f2bd5c ffe09a')
    for x, y in ((-6, -5), (3, -7), (6, 2), (-3, 4), (0, -1), (4, 8), (-7, 3), (-1, 9)): s.paint(E(34+x*w, 28+y, 1.5*w+.3, 1.1), 'a8641c'); s.paint(E(34+x*w-1, 28+y-1.4, 1*w+.2, .7), 'fff0c0')
    return s
def fin(s): return s.done(False)

if __name__ == '__main__':
    items, big = {}, {}
    T = dict(idle={}, blink=dict(eye='shut'), hurt=dict(eye='hurt', mouth='ouch'), fire=dict(eye='open', mouth='open', hot=1), charge=dict(hot=1), smile=dict(eye='happy', mouth='smile'), bath=dict(eye='happy', mouth='smile', pot=False, bath=True))
    Q = dict(idle={}, blink=dict(eye='shut'), fight=dict(brow=True), hurt=dict(eye='hurt', mouth='ouch'), puff=dict(mouth='puff', brow=True), smile=dict(eye='happy', mouth='smile'), bath=dict(eye='happy', mouth='smile', tub=False, bath=True))
    for k, v in T.items(): items['toad_'+k] = fin(toad(**v))
    for k, v in Q.items(): items['whale_'+k] = fin(whale(**v))
    items['tub'], items['potboat'] = fin(tub()), fin(potboat())
    for i in range(4): items[f'nurung{i}'] = fin(nurung(i*np.pi/4))
    TW = dict(pyeondulgi=(34, 17, 9, .9), sikppangnyang=(33, 14, 9, 1), danchubuk=(15, 27, 5, .7), yeonpirak=(32, 25, 5, .7), gimbapgom=(34, 9.5, 8, 1), subakbeolle=(18, 29, 5, .7), tteugaedochi=(21, 28, 5, .7))
    for slug, ko, f in C.CAST:
        if slug in ('sotkkeobi', 'yokjogorae'): continue
        s = f(); slug in TW and towel(s, *TW[slug]); items['c_'+slug] = s.done(False); items['b_'+slug] = s.done(True)
    scale(3)
    for k, a in (('idle', {}), ('blink', dict(eye='shut')), ('charge', dict(hot=1)), ('smile', dict(eye='happy', mouth='smile'))): big['TOAD_'+k] = fin(toad(**a))
    for k, a in (('idle', {}), ('fight', dict(brow=True)), ('blink', dict(eye='shut')), ('smile', dict(eye='happy', mouth='smile'))): big['WHALE_'+k] = fin(whale(**a))
    scale(5); eye = dict(EYE_toad=fin(toad(hot=1)), EYE_whale=fin(whale(brow=True))); scale(1)
    J = {}; n = 8; rows = (len(items)+n-1)//n; W = max(n*68, 4*204); im = np.zeros((rows*56+2*168+280, W, 4), np.uint8)
    for i, (k, v) in enumerate(items.items()): x, y = i % n*68, i//n*56; im[y:y+56, x:x+68] = v; J[k] = [x, y, 68, 56]
    for i, (k, v) in enumerate(big.items()): x, y = i % 4*204, rows*56+i//4*168; im[y:y+168, x:x+204] = v; J[k] = [x, y, 204, 168]
    for i, (k, v) in enumerate(eye.items()): y = rows*56+336; im[y:y+280, i*340:i*340+340] = v; J[k] = [i*340, y, 340, 280]
    os.makedirs(D+'/js', exist_ok=True); Image.fromarray(im).save(D+'/js/sheet.png', optimize=True); json.dump(J, open(D+'/js/sheet.json', 'w'), separators=(',', ':')); print(len(J), 'sprites', im.shape)
    if len(sys.argv) > 1: b = Image.new('RGB', (W, im.shape[0]), (120, 150, 160)); q = Image.fromarray(im); b.paste(q, (0, 0), q); b.resize((W*2, im.shape[0]*2), 0).save(sys.argv[1])
