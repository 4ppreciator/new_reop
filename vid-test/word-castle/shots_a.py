"""Shots 1-12: the words are thrown, she is buried, she picks one up. k = drawing number (12 a second)."""
import functools

import bricks as B
import crowd as CR
import girl as G
import r3d
from world import *

_C = {}


def cached(name, fn, w=W, h=H):
    if name not in _C:
        s = surface(w, h); c = s.getCanvas(); c.clear(0); fn(c); _C[name] = s.makeImageSnapshot()
    return _C[name]


def bgA(c, hz=1010, seed=11, mh=250, vil=None, **k):
    """The everyday field behind the figures."""
    def f(q):
        sky(q, hz); mountains(q, hz, mh, seed=seed); field(q, hz, seed=seed % 5 + 3, **k)
        if vil: village(q, hz + 12, *vil)
    c.drawImage(cached(("bgA", hz, seed, mh, vil), f), 0, 0)


def zoom(c, z, x=W / 2, y=H / 2, dx=0, dy=0, rot=0):
    c.translate(x + dx, y + dy); c.rotate(rot); c.scale(z, z); c.translate(-x, -y)


def shake(k, amp, seed=1):
    r = rng(seed, k); return r.normal(0, amp), r.normal(0, amp)


# ------------------------------------------------------------------ 1 the crowd laughs
def s01(c, k):
    zoom(c, 1.0 + 0.0035 * k, 420, 1200)
    bgA(c, 860, 23, 230); c.save(); c.translate(0, 70); CR.crowd(c, "laugh", k); c.restore()
    if k >= 2:                                                       # the first word leaves his mouth and climbs into the open sky
        u = min(1, (k - 2) / 5.0); e = ease_out(u, 2); d = max(0, k - 7); B.word(c, "쓸모없어", lerp(330, 550, e) + 6 * d, lerp(1300, 250, e) - 3 * d, lerp(70, 380, e), rot=lerp(-24, -6, e), seed=3, boil=k, smear=(-10, 50, 3) if u < 1 else None)


# ------------------------------------------------------------------ 2 it hits her
def s02(c, k):
    if k == 4:
        c.translate(*shake(k, 14))
    zoom(c, 1.07, dx=[0, 0, 0, 0, -16, -26, -14, -6, 0, 0, 0, 0][k])
    bgA(c, 1080, 11, 250, vil=(200, 70))
    #        yaw   tilt  op   look        brow braid angles            sway wind lean
    P = {0: (.45, 0, 1.0, (.55, 0), .5, (150, 110, 95, 92), 0, 0, 0), 1: (.45, 0, 1.0, (.6, -.05), .6, (150, 110, 95, 92), 0, 0, 0), 2: (.45, 1, 1.12, (.75, -.05), .8, (150, 110, 95, 92), 0, 0, 0), 3: (.42, -2, 1.15, (.8, 0), .9, (152, 112, 97, 94), .1, .1, -1),
         4: (.05, -17, 0, (0, 0), .9, (196, 190, 184, 178), 1.0, 1.0, -5), 5: (-.15, -22, 0, (0, 0), 1, (200, 196, 188, 176), 1.1, 1.0, -6), 6: (-.10, -20, 0, (0, 0), 1, (190, 182, 170, 158), .95, .8, -5), 7: (.05, -14, .3, (-.2, .3), 1, (176, 160, 146, 130), .6, .5, -3),
         8: (.2, -8, .7, (.1, .4), .9, (164, 138, 118, 100), .3, .3, -1), 9: (.3, -3, .95, (.4, .5), .8, (156, 120, 100, 86), 0, .1, 0), 10: (.36, 0, 1.0, (.55, .65), .8, (150, 110, 90, 82), -.12, 0, 0), 11: (.40, 1, 1.0, (.6, .75), .8, (150, 108, 92, 88), -.05, 0, 0)}[k]
    a = P[5]; ta = [(a[-1], a[-1] - 6 * P[7], a[-1] + 14 * P[7]), (a[-1], a[-1] + 10, a[-1] - 8 * P[7])]
    G.front(c, 400, 1130, 1.42, yaw=P[0], tilt=P[1], op=P[2], look=P[3], brow=P[4], braid_angs=a, tangs=ta, sway=P[6], wind=P[7], lean=P[8], smile=-.4, skirt_sway=P[6] * .4, detail=1.3)
    # the word: flies in level, stops dead on her cheek, then drops
    if k >= 1:
        if k <= 4:
            x = [0, 1330, 1050, 852, 828][k]; B.word(c, "쓸모없어", x, 985, 205, seed=3, boil=k, smear=(34, 0, 4) if k < 4 else None, skew=(1, 0, 0, 1) if k < 4 else (.86, 0, 0, 1.06))
        else:
            u = k - 4; B.word(c, "쓸모없어", 835 + 16 * u, 985 + 9 * u * u * 2.6, 205, rot=min(86, 3 * u * u + 6 * u), seed=3, boil=k)


# ------------------------------------------------------------------ 3 and 7 low angle: feet in the grass
GY = 1560


def low_bg(c):
    def f(q):
        sky(q, 1480); mountains(q, 1500, 210, seed=31); field(q, 1492, seed=6, paddies=False, sprigs=0)
        blades(q, GY - 20, 130, 420, seed=3, width=6)
    c.drawImage(cached("low", f), 0, 0)


def low_fg(c, sway=0.0, name="lowfg"):
    def f(q):
        for i in range(9): sprig(q, [40, 110, 190, 690, 800, 900, 980, 1040, 330][i], GY + 250, [560, 420, 500, 330, 430, 600, 520, 400, 300][i], i + 3, sway=sway)
        blades(q, GY + 120, 120, 420, seed=5, width=7, spread=34); blades(q, GY + 260, 210, 620, seed=6, width=10, spread=70); blades(q, GY + 420, 300, 520, seed=7, width=12, spread=110)
    c.drawImage(cached(name, f), 0, 0)


def s03(c, k):
    zoom(c, 1.05)
    if k == 6: c.translate(*shake(k, 12))
    low_bg(c); st = 0 if k < 6 else -14 * ease_out((k - 5) / 3)
    G.shoe(c, 95 + st * .4, GY + 22, 1.45, up=420, seed=4); G.shoe(c, 215 + st, GY + 40, 1.5, up=420, seed=3, ang=0 if k < 6 else -3); G.hem(c, 235, 1215, 1.5, w=235, top=-900, sway=.1 * math.sin(k))
    x = 770
    if k <= 5:
        y = [-180, 420, 1010, 1330, 1445, 1475][k]; z = [0, 0, 0.12, 0.55, 0.9, 1.0][k]
        B.word(c, "쓸모없어", x, y, 230, rot=88, seed=3, boil=k, warp=B.crumple(z, 2) if z else None, smear=(-60, 0, 3) if k < 3 else None)
        if k >= 3: B.splinters(c, x, GY - 40, (k - 2) / 12, 5, n=26, speed=260, size=1.0, w=150, h=20)
    else:
        j = k - 6; y = [1.15, .85, .28, .05, 0, 0][j]; ro = [(-20, 8, -8), (-18, 5, -5), (-15, 2, 3), (-15, 0, 1), (-15, 0, 0), (-15, 0, 0)][j]
        def f(q):
            m = r3d.Mesh(); B.brick(m, (0, .55 + y, 0), ro, txt=0, seed=5, scale=1.06); q.drawImage(B.layer(m, 198, (x, GY + 24), pitch=9), 0, 0)
        c.drawImage(cached(("hero", j), f), 0, 0)
        B.splinters(c, x, GY - 90, (j + 1) / 12, 6, n=150, speed=900, size=1.7, w=230, h=80, life=.62); B.splinters(c, x, GY - 60, (j + .5) / 12, 9, n=70, speed=600, size=1.2, w=230, h=60, life=.62)
    low_fg(c)


# ------------------------------------------------------------------ 4 the whole field
def crowd_far(q, mood, f, x, y, s, rows=3, seed=5):
    """The crowd as small full figures; (x,y) = middle of the front row's feet."""
    r = rng(seed); L = []
    for j in range(rows):
        n = [6, 7, 8, 9][rows - 1 - j] if rows <= 4 else 8
        for i in range(n):
            v = dict(CR.CAST[(i * 5 + j * 3 + 2) % 9]); v["s"] = s * r.uniform(.9, 1.08) * (v["s"] / 1.05) ** .25; v["seed"] = v["seed"] + 10 * j + i; L_ = 590; v["len"] = L_; v["arms"] = "fold" if (i + j) % 4 else v["arms"]
            if (i + j) % 3 == 0: v["coat"] = mix(v["coat"], [(150, 70, 56), (70, 86, 110), (206, 196, 170), (120, 128, 96)][(i + j) % 4], .8)
            if v.get("vest"): v["sleeve"] = v["coat"]
            v["x"] = x + (i - (n - 1) / 2) * 200 * s + r.uniform(-16, 16) * s + (j % 2) * 80 * s; v["y"] = y - (rows - 1 - j) * 78 * s - (L_ - 20) * v["s"]; L.append(v)
    for v in L:
        sd = v["seed"]; CR.person(q, v, mood, .55 + .45 * math.sin(f * 2.1 + sd * 1.7) if mood == "laugh" else 0, bob=7 * math.sin(f * 2.1 + sd) if mood == "laugh" else 0, tilt=6 if mood == "laugh" else 0)


def s04(c, k):
    def f(q):
        sky(q, 1090); mountains(q, 1090, 300, seed=11); field(q, 1090, seed=7); village(q, 1106, 175, 64); sotdae(q, 1010, 1190, 230); jangseung(q, 955, 1196, 130); jangseung(q, 1052, 1202, 120, 7)
    zoom(c, 1.0 + .002 * k, 540, 1300); c.drawImage(cached("wide", f), 0, 0)
    for j in range(2):
        c.drawImage(cached(("cf", k % 4), lambda q: crowd_far(q, "laugh", k % 4, 800, 1470, .25, 4)), 0, 0); break
    soft(c, 172, 1530, 70, 12, (50, 56, 22), .6); G.tiny(c, 170, 1530, 2.35, lean=-2, arms="down", still=True, wind=.15 + .05 * math.sin(k))
    im = cached("brk", lambda q: (lambda m: (B.brick(m, (0, .5, 0), (-14, 0, 0), txt=0, seed=5), q.drawImage(B.layer(m, 28, (262, 1532), pitch=12), 0, 0)))(r3d.Mesh())); c.drawImage(im, 0, 0)
    # words pour out of the crowd and arch over the tall sky towards her, lane under lane, so each can be read
    for ln, (R, n, z, st) in enumerate(((1010, 9, 132, 0), (800, 7, 122, 2), (600, 6, 108, 1), (415, 4, 92, 3))):
        for i in range(n):
            u = (k - st - i * 17 / n) / 17
            if not 0 <= u <= 1: continue
            e = u ** .82; th = math.radians(lerp(8, -196, e)); r = R * (1 - .42 * max(0, .16 - e) / .16) * (1 - .55 * max(0, e - .84) / .16); x = 520 + r * .60 * math.cos(th); y = 1320 + r * 1.06 * math.sin(th); tw = math.degrees(math.atan2(-1.06 * math.cos(th), .60 * math.sin(th))); tw = (tw + 90) % 180 - 90
            B.word(c, B.WORDS[(i * 5 + ln * 4 + 1) % 18], x, y, z * min(1, .35 + e * 6) * (1 - .35 * max(0, e - .8) / .2), rot=max(-38, min(38, tw * .55)), seed=i + ln * 10 + 1, boil=k // 2)


# ------------------------------------------------------------------ 5 riding with the words
def s05(c, k):
    def f(q):
        sky(q, 1120); mountains(q, 1120, 230, seed=41); field(q, 1120, seed=4, curve=26, flecks=3400)
    c.translate(*shake(k, 2.5 + k * .35, 3)); zoom(c, 1.04 + .012 * k, 540, 1090); c.drawImage(cached("pov", f), 0, 0)
    G.tiny(c, 540, 1146, .74, lean=0, arms="down", still=True, wind=.2)
    W_ = [("패배자", 60, 520, 1.0, 0), ("나약해", -520, 60, .8, 1.5), ("못난이", 330, -520, .95, 2.6), ("실패작", -330, 620, 1.1, 4.0), ("멍청이", -330, -680, 1.0, 5.2), ("한심해", 560, 260, .9, 6.4), ("바보", -640, -260, .95, 7.4), ("형편없어", 330, -900, 1.0, 8.2), ("꼴불견", -420, 330, .9, 9.2),
          ("포기해", 420, 760, 1.0, 9.8), ("겁쟁이", -300, -1150, 1.05, 10.8), ("소용없어", 460, -330, 1.0, 11.6), ("넌 안돼", -470, 820, 1.1, 12.2), ("창피해", 520, -1300, 1.1, 12.8), ("하찮아", 0, -60, 1.7, 13.4)]
    L = []
    for i, (t, ox, oy, s, t0) in enumerate(W_):
        a = k - t0
        if a >= 0: L.append((.42 + .0 + a * .30 + a * a * .035, t, ox, oy, s, i))
    for z, t, ox, oy, s, i in sorted(L, reverse=True):
        x, y = 540 + ox / z * .8, 1050 + oy / z * .8; q = 330 * s / z; sk = (1, -.32 * (ox / 700), 0, .62 + .1 * abs(oy) / 700) if oy > 380 else (1, -.10 * ox / 600, .06 * ox / 600, 1)
        B.word(c, t, x, y, q, rot=(ox / 600) * 7, seed=i + 20, boil=k, skew=sk, rough=min(1.0, .35 + .5 * z))


# ------------------------------------------------------------------ 6 beaten from every side
FL = [  # yaw tilt op look brow lean | left elbow, left hand | right elbow, right hand | sway
    (.35, 2, 1.1, (.6, -.3), .8, 0, (-150, 200), (-60, 330), (150, 200), (70, 330), 0), (.35, 4, 1.15, (.5, -.6), 1, 1, (-215, 90), (-120, -60), (225, 70), (130, -90), .1), (.15, 8, 0, (0, 0), 1, 5, (-220, -40), (-40, -245), (245, -60), (95, -265), .5),
    (-.25, -10, 0, (0, 0), 1, -7, (-240, -70), (-105, -262), (220, -20), (30, -240), -.6), (-.35, -14, .6, (-.6, -.3), 1, -9, (-250, -40), (-130, -235), (215, 10), (55, -215), -.8), (.35, 13, 0, (0, 0), 1, 8, (-215, -30), (0, -250), (255, -50), (130, -262), .9),
    (.45, 9, .8, (.6, -.4), 1, 6, (-225, 0), (-30, -225), (250, -20), (140, -235), .6), (-.1, -5, 0, (0, 0), 1, -3, (-235, -80), (-60, -268), (235, -80), (70, -268), -.2), (.1, 3, 0, (0, 0), 1, 2, (-225, -40), (-35, -235), (225, -40), (45, -235), .3)]


def s06(c, k):
    seq = [0, 1, 2, 2, 3, 3, 4, 5, 5, 6, 3, 3, 7, 7, 5, 8, 3, 7]; P = FL[seq[k]]; hit = seq[k] != seq[max(0, k - 1)]
    if hit and k > 1: c.translate(*shake(k, 9))
    zoom(c, 1.10 - .003 * k, 540, 1000); bgA(c, 1080, 11, 250, vil=(200, 70)); b = 9 * math.sin(k * 2.4)
    # words rain in from the right and above; each lands, breaks and drops
    r = rng(61); T = ["패배자", "한심해", "못난이", "바보", "실패작", "네가 뭘", "꼴불견", "겁쟁이", "포기해", "멍청이", "창피해", "하찮아"]
    near = []
    for i, t in enumerate(T):
        t0 = 1.0 + i * 1.32; a = k - t0; tx, ty = 540 + r.uniform(-150, 190), 850 + r.uniform(-120, 330); sx, sy = 1250 + r.uniform(-120, 200), r.uniform(-260, 700); z = r.uniform(150, 215); sg = r.choice([-1, 1])
        if a < 0: continue
        if a <= 2: u = a / 2; near.append((t, lerp(sx, tx, u), lerp(sy, ty, u), z, 18 * sg + 10 * u, i, None, (24, -16, 3)))
        else:
            v = a - 2; near.append((t, tx + sg * 95 * v, ty - 60 * v + 26 * v * v, z, 18 * sg + sg * 27 * v, i, B.crumple(min(.55, v * .13), i), None))
            B.splinters(c, tx, ty, v / 12, i, n=40, speed=620, size=1.4, w=90, h=50, life=.5)
    for t, x, y, z, ro, i, wp, sm_ in near[::2]: B.word(c, t, x, y, z, rot=ro, seed=i + 2, boil=k, warp=wp, smear=sm_)
    ang = (150 + 30 * P[10], 112 + 34 * P[10] + b, 95 + 44 * P[10] - b, 92 + 55 * P[10]); arms = (((-88, 62), P[6], (P[7][0], P[7][1] + b * .6), "open", 1), ((88, 62), P[8], (P[9][0], P[9][1] - b * .6), "open", 1))
    down = P[7][1] > 100
    G.front(c, 540, 1130, 1.30, yaw=P[0], tilt=P[1], op=P[2], look=P[3], brow=P[4], lean=P[5], armpts=arms, braid_angs=ang, sway=P[10], wind=P[10] * .8, skirt_sway=P[10] * .7, smile=-.7, detail=1.2, stain=.3)
    for t, x, y, z, ro, i, wp, sm_ in near[1::2]: B.word(c, t, x, y, z, rot=ro, seed=i + 2, boil=k, warp=wp, smear=sm_)


# ------------------------------------------------------------------ 7 the bricks pile up round her feet
PILE = None


def s07(c, k):
    global PILE
    if PILE is None: PILE = B.pile_layout(84, (-4.6, 4.8), (-1.6, 1.9), seed=14)
    zoom(c, 1.04)
    if k > 3 and k % 2 == 0: c.translate(*shake(k, 6))
    low_bg(c); st = math.sin(k * 1.5) * 20; fr = min(1, k / 9)
    ppu = 118; org = (560, GY + 26); back, front = r3d.Mesh(), r3d.Mesh(); land = []
    for i, (p, q) in enumerate(PILE):
        t0 = 1.0 + 15.5 * (i / len(PILE)) ** .72; a = k - t0
        if a < 0: continue
        r = rng(i, 3); fall = 4.0; u = min(1, a / fall); hgt = (1 - u * u) * r.uniform(9, 13) if u < 1 else 0; bo = .35 * math.exp(-(a - fall)) if 0 <= a - fall < 3 and a - fall > .4 else 0; sp = (1 - u) * r.uniform(-160, 160)
        if u < .45 and i % 3 == 0: land.append(("w", i, p, hgt)); continue
        B.brick(back if p[2] < .1 else front, (p[0], p[1] + hgt + bo, p[2]), (q[0] + sp, q[1] + sp * .6, q[2] + sp), txt=i % 18, seed=i + 9)
        if 0 <= a - fall < 5: land.append(("s", i, p, a - fall))
    if back.P: c.drawImage(B.layer(back, ppu, org, pitch=12), 0, 0)
    G.shoe(c, 300 + (st if k < 9 else 8), GY + 6, 1.36, up=420, seed=4, ang=-6 * math.sin(k * 1.5) * (1 - fr)); G.shoe(c, 445 - (st if k < 9 else 8), GY + 26, 1.42, up=420, seed=3, ang=6 * math.sin(k * 1.5) * (1 - fr)); G.hem(c, 480, 1190, 1.5, w=235, top=-900, sway=.9 * math.sin(k * 1.4), stain=.9)
    if front.P: c.drawImage(B.layer(front, ppu, org, pitch=12), 0, 0)
    for kind, i, p, a in land:
        x, y = org[0] + p[0] * ppu, org[1] - (p[1] + (a if kind == "w" else 0)) * ppu
        if kind == "w": B.word(c, B.WORDS[i % 18], x, y, 185, rot=(i * 37) % 80 - 40, seed=i, boil=k, warp=B.crumple(.12, i))
        else: B.splinters(c, x, y, a / 12, i, n=34, speed=520, size=1.4, w=110, h=40, life=.42)
    low_fg(c)


# ------------------------------------------------------------------ 8 buried
def s08(c, k):
    zoom(c, 1.0 + .004 * k, 540, 1250)
    def bed(front):
        m, L = r3d.Mesh(), B.pile_layout(340, (-7.8, 7.8), (-4.6, 4.4), seed=8, hole=(-.2, .3, 3.0, 1.15))
        for i, (p, r_) in enumerate(L):
            top = (.95 + .30 * max(0, abs(p[0]) - 3.0)) if p[2] >= .6 else 3.5 + .30 * abs(p[0] + .5)
            if (p[2] >= .6) == front and p[1] < top: B.brick(m, p, r_, txt=i % 18, seed=i + 3)
        if front:
            for i, (p, r_) in enumerate(B.pile_layout(46, (-4.4, 4.6), (2.7, 4.6), seed=31)):
                if p[1] < 1.9: B.brick(m, p, r_, txt=(i * 5 + 2) % 18, seed=i + 60)
        return B.layer(m, 82, (560, 1470), pitch=24, shadow_r=14)
    def f(q):
        sky(q, 760); mountains(q, 760, 230, seed=11); field(q, 760, seed=8); crowd_far(q, "laugh", 1, 215, 862, .115, 3); soft(q, 540, 1500, 480, 150, (40, 46, 18), .7); q.drawImage(bed(False), 0, 0)
    def g(q): q.drawImage(bed(True), 0, 0)
    c.drawImage(cached("b8", f), 0, 0); j = 3 * math.sin(k * 2.6)
    G.side_pose(c, 530, 1452 + j * .5, 1.32, lean=50 + j * .5, cover=True, tilt=32 + j, op=0, yaw=.6, brow=1, smile=-.8, braid_angs=(110, 96, 92)); c.drawImage(cached("f8", g), 0, 0)
    r = rng(88)
    for i in range(17):
        t0 = r.uniform(-7, 9); a = (k - t0) / 7; x, y1 = r.uniform(90, 990), r.uniform(1080, 1500); s_ = r.uniform(70, 120)
        if 0 <= a <= 1: B.word(c, B.WORDS[(i * 5) % 18], x + (1 - a) * 160, lerp(-100, y1, a ** 1.4), s_, rot=r.uniform(-60, 60) + 40 * a, seed=i, boil=k)
        elif 1 < a < 1.5: B.splinters(c, x, y1, (a - 1) * .58, i, n=26, speed=360, w=50, h=20, life=.4)


# ------------------------------------------------------------------ 9 her eyes open
def s09(c, k):
    def f(q): sky(q, 1700); mountains(q, 1750, 330, seed=51); field(q, 1740, seed=5, paddies=False)
    zoom(c, 1.0 + .0022 * k, 540, 950); c.drawImage(cached("cl9", f), 0, 0)
    op = [0, 0, 0, 0, 0, .35, .8, 1.02, 1.05, 1.05, 1.0, 1.0, .1, .9, 1.0, 1.0, 1.0, 1.0][k]; d = ease(ramp(k, 7, 11)); look = (lerp(.2, .72, ease(ramp(k, 7, 10))), lerp(.1, .85, ease(ramp(k, 7, 10)))); s = 3.05; tl = 13 + 1.0 * math.sin(k * .7)
    hands = (((-88, 62), (lerp(-250, -260, d), lerp(-70, 260, d)), (lerp(-95, -160, d), lerp(-262, 480, d)), "open", 1), ((88, 62), (lerp(235, 250, d), lerp(-30, 280, d)), (lerp(66, 170, d), lerp(-205, 500, d)), "rest", 1))
    G.front(c, 500, 1500, s, yaw=.48, tilt=tl, pitch=.35, op=op, look=look, brow=1.0 - .15 * d, smile=-.55, armpts=hands, braid_angs=(150, 112, 96), detail=2.4, seed=5, blush=1.1, stain=0)


# ------------------------------------------------------------------ 10, 12 kneeling in the bricks
KG = 1500


def kneel_bg(c, which, built=0):
    """which: back or front half of the brick bed she kneels in."""
    def mk(front):
        def f(q):
            m, L = r3d.Mesh(), B.pile_layout(150, (-5.6, 5.8), (-3.0, 2.2), seed=22, hole=(-1.6, .2, 1.7, 1.0))
            for i, (p, r_) in enumerate(L):
                if (p[2] > .55) == front and p[1] < (1.0 if p[0] > .6 else 1.0 + 1.05 * max(0, -.2 - p[0])): B.brick(m, p if not front else (p[0], min(p[1], .62), p[2]), r_, txt=i % 18, seed=i + 5)
            if not front:
                sky(q, 1470); mountains(q, 1490, 200, seed=61); field(q, 1484, seed=9, paddies=False, sprigs=0)
            q.drawImage(B.layer(m, 104, (560, KG + 34), pitch=9), 0, 0)
            if front: blades(q, KG + 210, 130, 520, seed=15, width=7, spread=30); blades(q, KG + 330, 200, 520, seed=16, width=9, spread=60); blades(q, KG + 470, 240, 400, seed=17, width=11, spread=80)
        return f
    c.drawImage(cached(("kn", which), mk(which == "front")), 0, 0)


def held(yaw, pitch, roll, ppu=104, txt=0, seed=5):
    """A single brick drawn round its own centre."""
    def f(q):
        m = r3d.Mesh(); B.brick(m, (0, 0, 0), (yaw, pitch, roll), txt=txt, seed=seed); q.drawImage(B.layer(m, ppu, (300, 300), w=600, h=600, pitch=9), 0, 0)
    return cached(("held", yaw, pitch, roll, ppu, txt, seed), f, 600, 600)


def put(c, im, x, y): c.drawImage(im, x - 300, y - 300)


def s10(c, k):
    kneel_bg(c, "back"); s = 1.22; X, Y = 400, KG - 6; u = ease(ramp(k, 1, 5)); v = ease(ramp(k, 7, 12)); r = 4 * round(v * 6)
    hx, hy = lerp(lerp(205, 262, u), 212, v), lerp(lerp(-120, -46, u), -262, v); lean = lerp(lerp(20, 40, u), 14, v); hold = None
    G_ = lambda cc: put(cc, held(-16, 0, r), (hx + 62) * s, (hy - 4) * s)
    G.side_pose(c, X, Y, s, lean=lean, hand1=(hx, hy), hand2=(hx + 12, hy - 14), yaw=.72, tilt=lerp(lerp(12, 24, u), 15, v), pitch=.5, look=(.55, lerp(.85, .7, v)), brow=.75, smile=-.35, hold=G_ if k >= 6 else None, grip="grip", braid_angs=(116, 98, 94), detail=1.2, op=.12 if k == 13 else .95)
    if k >= 14: B.word(c, "멍청이", 1180 - (k - 14) * 120, 420 + (k - 14) ** 2 * 60, 170, rot=16 + 9 * (k - 14), seed=4, boil=k)
    kneel_bg(c, "front")


# ------------------------------------------------------------------ 11 the idea
def s11(c, k):
    def f(q): sky(q, 2300); q.drawRect(skia.Rect.MakeWH(W, H), tex_paint("cloud", (255, 255, 245), .3, 2.0))
    c.drawImage(cached("sk11", f), 0, 0); zoom(c, 1.0 + .003 * k, 560, 980)
    a = ease(ramp(k, 4, 6)); b = ease(ramp(k, 10, 12)); sm_ = ease(ramp(k, 11, 14)); look = (lerp(lerp(.45, .72, a), .5, b), lerp(lerp(.85, -.75, a), .55, b)); op = .1 if k in (4, 10) else lerp(1.0, 1.12, a) - .12 * b
    G.front(c, 478, 1598, 5.25, yaw=.42, tilt=8 - 3 * sm_, pitch=.2, op=op, look=look, brow=lerp(.95, -.1, max(a * .45, sm_)), smile=lerp(-.45, .95, sm_), eye_smile=.35 * sm_, detail=4.0, seed=5, blush=1.1, braid_angs=(150, 112, 96))


# ------------------------------------------------------------------ 12 the first course of the wall
WALL = [(3.05, .10, 0, 0, 5, 0), (5.66, .10, 0, 3, 41, 8), (4.35, 1.15, 0, 1, 42, 15), (6.96, 1.15, 0, 7, 43, 19), (5.66, 2.20, 0, 5, 44, 22)]   # x, y, -, word, seed, drawing it lands


def s12(c, k):
    kneel_bg(c, "back"); s = 1.22; X, Y = 330, KG - 6; ppu = 104; w2p = lambda x, y: (560 + (x - 2.2) * ppu, KG - 96 - y * ppu)
    m = r3d.Mesh()
    for x, y, _, t, sd, t0 in WALL:
        lt = {0: 5, 8: 9, 15: 16, 19: 20, 22: 22}[t0]
        if k >= lt: B.brick(m, (x - 2.2, y + .53, .1), (-7, 0, 0), txt=t, seed=sd, scale=1.0)
    if m.P: c.drawImage(cached(("w12", len(m.P)), lambda q: q.drawImage(B.layer(m, ppu, (560, KG - 96), pitch=9), 0, 0)), 0, 0)
    a = ease(ramp(k, 0, 4)); b = ease(ramp(k, 6, 9)); d = ease(ramp(k, 11, 15)); e = ease(ramp(k, 17, 20))
    #  carry first brick to its place -> reach back -> carry the second -> sit up and watch the words land by themselves
    P1, P2, P3, P4, P5 = (212, -262), (238, -118), (150, -40), (330, -210), (235, -150); hx, hy = P1
    for q, (p, n_) in zip((a, b, d, e), ((P1, P2), (P2, P3), (P3, P4), (P4, P5))):
        if q > 0: hx, hy = lerp(p[0], n_[0], q), lerp(p[1], n_[1], q)
    lean = lerp(lerp(lerp(lerp(14, 30, a), 12, b), 34, d), 14, e); txt, sd = (0, 5) if k < 5 else (1, 42); carrying = k < 5 or 10 <= k < 16
    G.side_pose(c, X, Y, s, lean=lean, hand1=(hx, hy), hand2=(hx + 12, hy - 14), yaw=.72, tilt=lerp(14, 6, e), pitch=lerp(.5, .1, e), look=(.6, lerp(.75, .1, e)), brow=lerp(.2, -.1, e), smile=.7, eye_smile=.2, grip="grip" if carrying else "rest", hold=(lambda cc: put(cc, held(-8, 0, 0, 104, txt, sd), (hx + 62) * s, (hy - 4) * s)) if carrying else None, braid_angs=(116, 98, 94), detail=1.2)
    for x, y, _, t, sd, t0 in WALL:                                 # words that arrive on their own harden above their slot
        if t0 in (8, 19, 22):
            lt = {8: 9, 19: 20, 22: 22}[t0]; px, py = w2p(x, y + .53); a_ = lt - k
            if 0 < a_ <= 4: B.word(c, B.WORDS[t], px + a_ * 95, py - a_ * a_ * 48, 165, rot=a_ * 9, seed=t + 1, boil=k, smear=(26, -26, 2))
            elif -5 <= a_ <= 0: B.splinters(c, px, py, (1 - a_) / 12, t, n=80, speed=640, size=1.4, w=130, h=50, life=.45)
    kneel_bg(c, "front")
