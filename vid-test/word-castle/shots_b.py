"""Shots 13-26: the words become a castle. k = drawing number (12 a second)."""
import castle
from shots_a import *

FL, TOP = castle.model()[1:]
K = dict(atlas=None, center=(0, 25, 0), shadow_r=80)
# light through the day: hour -> sun direction, ambient, sun colour, lit windows, colour laid over the landscape
DAY = [(0.00, (-.5, .7, .45), (1.25, 1.28, 1.35), (1.60, 1.45, 1.20), 0.0, (255, 255, 255)), (0.28, (-.8, .32, .35), (1.10, 1.02, 1.05), (2.00, 1.25, .70), .25, (255, 222, 176)), (0.42, (-.8, .25, .2), (.92, .88, 1.16), (1.15, .78, .62), .9, (190, 172, 204)), (0.52, (.4, .7, .4), (.62, .72, 1.12), (.50, .60, .86), 1.0, (104, 122, 176)),
       (0.66, (.4, .7, .4), (.66, .76, 1.14), (.50, .60, .86), 1.0, (110, 128, 180)), (0.80, (.8, .30, .3), (1.00, .98, 1.10), (1.55, 1.05, .85), .3, (240, 206, 196)), (1.00, (.5, .7, .45), (1.25, 1.28, 1.35), (1.60, 1.45, 1.20), 0.0, (255, 255, 255))]


def hour(h):
    """Blend the light table at hour h (0..1, wraps)."""
    h %= 1.0
    for a, b in zip(DAY, DAY[1:]):
        if h <= b[0]: break
    u = (h - a[0]) / (b[0] - a[0]); L = lambda p, q: tuple(lerp(x, y, u) for x, y in zip(p, q)); return dict(sun=L(a[1], b[1]), amb=L(a[2], b[2]), sunc=L(a[3], b[3]), lit=lerp(a[4], b[4], u)), L(a[5], b[5])


def she(c, x, y, s, rim=1.8, rgb=(246, 236, 208), **k):
    """The small figure with a pale paper edge, so black hair and braid still read against black brick."""
    p = skia.Paint(ImageFilter=skia.ImageFilters.ColorFilter(skia.ColorFilters.Blend(col(rgb, .72), skia.BlendMode.kSrcIn), skia.ImageFilters.Dilate(rim, rim))); c.saveLayer(None, p); G.tiny(c, x, y, s, **k); c.restore(); G.tiny(c, x, y, s, **k)


def rend(eye, tgt, fov, **k):
    q = dict(K); q["atlas"] = B.atlas(); q.update(k); return to_image(r3d.render(castle.model()[0], eye, tgt, fov, W, H, **q))


def tint(c, rgb):
    if min(rgb) < 254: c.drawPaint(skia.Paint(Color=col(rgb), BlendMode=skia.BlendMode.kMultiply))


def pj(p, cam): q, z = castle.project([p], *cam, W, H); return float(q[0, 0]), float(q[0, 1]), W and H / 2 / math.tan(math.radians(cam[2]) / 2) / float(z[0])


def horizon(cam):
    e, t = np.array(cam[0], float), np.array(cam[1], float); d = t - e; d[1] = 0; return pj(tuple(e + d / np.linalg.norm(d) * 1e5), cam)[1]


def land(c, hz, z=1.0, dx=0.0, seed=11, mh=210, top=SKY_TOP, low=SKY_LOW, curve=0.0, vil=True):
    """Sky for the whole frame, then the ridges and fields hung from the horizon line at scale z."""
    c.drawImage(cached(("skyB", top, low), lambda q: sky(q, H, top=top, low=low)), 0, 0)
    def f(q):
        q.translate(300, 0); mountains(q, 700, mh, seed=seed, x0=-300, w=W + 600, haze=low); field(q, 700, bottom=H + 500, x0=-300, w=W + 600, seed=4, curve=curve)
        if vil: village(q, 712, 150, 60); village(q, 706, 905, 40, 5)
    im = cached(("landB", seed, mh, low, curve, vil), f, W + 600, H + 500)
    if hz < H + 700 * z:
        c.save(); c.translate(W / 2 + dx, hz); c.scale(z, z); c.drawImage(im, -W / 2 - 300, -700, skia.SamplingOptions(skia.FilterMode.kLinear)); c.restore()


def wallpos(a, y, r=castle.AX):
    """Point on the square outer wall; a = 0..1 runs from the gate round the back and home again."""
    t = (a - .5) * 2 * math.pi; x, z = math.sin(t), -math.cos(t); m = max(abs(x), abs(z)); return (x / m * r, y, z / m * r)


def flying(c, k, t0, dur, a, b, text, z0, z1, seed, arc=160, rot0=26, rgb=B.INKB, halo=False):
    """A word sails from a to b, arriving at drawing t0 + dur. Returns drawings since landing."""
    u = (k - t0) / dur
    if 0 <= u < 1:
        x, y = lerp(a[0], b[0], u), lerp(a[1], b[1], u) - arc * math.sin(math.pi * u); z = lerp(z0, z1, u); ro = lerp(rot0, 0, u) * (1 if seed % 2 else -1)
        if halo: soft(c, x, y, z * .30 * len(text) + 40, z * .50, (252, 244, 220), .42)
        B.word(c, text, x, y, z, rot=ro, seed=seed, boil=k, rgb=rgb)
    return k - t0 - dur


# ------------------------------------------------------------------ 13 days and nights go by
def s13(c, k):
    th = math.radians(30 - 18 * ease(k / 71)); R = lerp(178, 160, k / 71); cam = ((R * math.sin(th), lerp(124, 104, ease(ramp(k, 16, 71))), R * math.cos(th)), (0, lerp(4, 11, ease(ramp(k, 24, 71))), 0), 40); L, cm = hour(k / 34 + .02)
    def bg(q): sky(q, 330); mountains(q, 330, 190, seed=11, x0=-200, w=W + 400); field(q, 330, x0=-200, w=W + 400, seed=4, curve=30, flecks=3400); village(q, 352, 160, 60); village(q, 346, 930, 40, 5)
    def wide(q): q.translate(200, 0); bg(q)
    c.drawImage(cached("aerial", wide, W + 400, H), -200 + 130 - 3.4 * k, 0); tint(c, cm); prog = min(1, max(.004, ease(ramp(k, 1, 25)))); up = lambda a, b, h: h * ramp(k, a, b) ** .9 if k > a else -9
    cut = np.full(16, 1000.0); cut[0] = lerp(1.3, 2.6, ramp(k, 0, 24)) if k < 26 else lerp(2.6, 9.4, ramp(k, 26, 46)); cut[1] = up(30, 54, 20); cut[2] = up(32, 58, 27); cut[3] = up(38, 60, 13); cut[4] = up(24, 71, 24); cut[5] = up(46, 71, 19); cut[6] = up(42, 71, 17); jag = np.full(16, 1.7); jag[0] = .9
    if k < 27:                                                       # the heap she started from, in the middle of the plan
        px, py, u = pj((0, 0, 0), cam); hp = cached("heap", lambda q: (lambda m: ([B.brick(m, p, r_, txt=-1, seed=i) for i, (p, r_) in enumerate(B.pile_layout(150, (-8, 8), (-6, 6), seed=3, bump=1))], q.drawImage(B.layer(m, 13, (300, 300), w=600, h=600, pitch=36), 0, 0)))(r3d.Mesh()), 600, 600)
    c.drawImage(rend(*cam, cut=cut, jag=jag, prog=prog, **L), 0, 0)
    if k < 27: c.save(); c.translate(px, py); q = 1 - ease(ramp(k, 14, 26)); c.scale(q, q); c.drawImage(hp, -300, -300); c.restore()
    # she runs at the head of the course, then on along the top as it climbs, and at last up on the keep
    if k < 26: p = wallpos(prog, cut[0] + .2)
    elif k < 46: p = wallpos((k - 26) * .010, cut[0] + .3)
    else: h = half_at(cut[4]); u = (k - 46) / 25; p = (lerp(-h, h, u), cut[4] + .4, h)
    x, y, u = pj(p, cam); night = L["amb"][2] > 1.1 and L["amb"][0] < .8; ink_ = (226, 230, 240) if night else B.INKB
    for i in range(24):                                              # words keep streaming in from beyond the frame
        t0 = -3 + i * 3.1; r = rng(i, 13); tx, ty_, _ = pj((r.uniform(-30, 30), 3 + .2 * k, r.uniform(-10, 40)), cam); sd = 1 if r.random() < .7 else 0; flying(c, k, t0, 7, (1200 if sd else -140, r.uniform(120, 900)), (tx, ty_), B.WORDS[(i * 5 + 2) % 18], 140, 44, i, rgb=ink_)
        qx, qy, _ = pj((r.uniform(-34, 34), 2, r.uniform(10, 42)), cam); flying(c, k, t0 + 1.4, 7, (r.uniform(60, 1020), 2060), (qx, qy), B.WORDS[(i * 7 + 5) % 18], 300, 50, i + 40, arc=-40, rgb=ink_)
    soft(c, x, y - 14, 34, 34, (255, 246, 214), .5 if night else .25); she(c, x, y + 4, .72, rim=1.6, phase=k * 1.5, arms="carry" if k < 26 else "up", flip=-1 if k < 13 or 25 < k < 46 else 1, wind=.9)


def half_at(y):
    for (y0, h, bh), nx in zip(FL, FL[1:] + [(200, 0, 0)]):
        if y < nx[0]: return h - .25
    return 1.0


# ------------------------------------------------------------------ 14-19 she runs on the rising edge
def climb(c, k, n, Y0, Y1, eye, tgt, fov, run, words, L, cm=(255, 255, 255), rest=None, bg="land", mhz=1.2, s=1.0, night=False, follow=.55, z0=190, mdx=9):
    """She runs along the front edge of the keep while words land ahead of her as fresh bricks."""
    u = k / (n - 1); Y = lerp(Y0, Y1, math.floor(k / 3) * 3 / n); h = half_at(Y); x = lerp(run[0], run[1], u); d = 1 if run[1] > run[0] else -1; cam = (tuple(np.array(eye, float) + [x * follow, Y, 0]), tuple(np.array(tgt, float) + [x * follow, Y, 0]), fov)
    if bg == "land": land(c, horizon(cam), mhz, dx=-x * mdx)
    else: c.drawImage(cached("ground", lambda q: field(q, -500, seed=4, flecks=4200)), 0, 0)
    tint(c, cm)
    if night:
        r = rng(77)
        for _ in range(70): q = r.uniform(1.0, 2.6); c.drawCircle(r.uniform(0, W), r.uniform(0, 760), q, skia.Paint(AntiAlias=True, Color=col((255, 250, 226), r.uniform(.35, .95))))
        soft(c, 250, 300, 190, 190, (210, 222, 250), .45); c.drawCircle(250, 300, 66, skia.Paint(AntiAlias=True, Color=col((248, 244, 222))))
    cut = np.full(16, 1000.0); [cut.__setitem__(g, v) for g, v in (rest or {}).items()]; cut[4] = Y + .3; jag = np.full(16, 1.7); jag[4] = 1.0; c.drawImage(rend(*cam, cut=cut, jag=jag, shadow_r=60, **L), 0, 0); pos = lambda q, dy=0: pj((q, Y + .35 + dy, h), cam); front, back_ = [], []
    for i, (t, t0, ahead, sy, side) in enumerate(words):             # each word lands just ahead of her and turns to brick
        tx = min(max(lerp(run[0], run[1], min(1, (t0 + 6) / (n - 1))) + ahead * d, -h + 1.0), h - 1.0); bx, by, u1 = pos(tx, .5)
        if k - t0 - 6 >= 0 and k - t0 - 6 < 9:
            a = k - t0 - 6; e = u1 * .92 / 104; c.save(); c.translate(bx, by + (10 if a == 0 else 0) - .12 * u1); c.scale(e, e); c.drawImage(held(-10, 0, 0, 104, B.WORDS.index(t), i + 70), -300, -300, skia.SamplingOptions(skia.FilterMode.kLinear)); c.restore()
            if a < 5: B.splinters(c, bx, by, (a + .6) / 12, i, n=60, speed=560, size=1.2, w=100, h=34, life=.42, rgb=(226, 226, 232) if night else B.INKB)
    px, py, u1 = pos(x); j = max(0, math.sin(k * math.pi / 5.0)) * 34 * s
    if night: soft(c, px, py - 90, 170, 170, (255, 214, 140), .42)
    she(c, px, py + 2 - j, u1 * 2.35 / 100 * s, phase=k * 1.35, arms=["up", "reach", "up", "carry"][(k // 3) % 4], flip=d, wind=1.0, lean=9)
    for i, (t, t0, ahead, sy, side) in enumerate(words):
        tx = min(max(lerp(run[0], run[1], min(1, (t0 + 6) / (n - 1))) + ahead * d, -h + 1.0), h - 1.0); bx, by, u1 = pos(tx, .5); flying(c, k, t0, 6, (1260 if side > 0 else -180, sy), (bx, by - 20), t, z0, z0 * .66, i * 2 + 1, arc=130, rot0=18, rgb=(236, 236, 240) if night else B.INKB, halo=not night)


def s14(c, k): climb(c, k, 18, 19.9, 23.3, (5, 6.5, 41), (2.5, .6, 11), 40, (-9.5, 8.5), [("패배자", -4, 4.0, 420, 1), ("겁쟁이", 0, 3.0, 300, 1), ("소용없어", 5, 3.0, 520, 1), ("못난이", 10, 1.0, 330, 1)], dict(sun=(-.5, .6, .75), amb=(1.5, 1.52, 1.6), sunc=(1.9, 1.7, 1.4)), rest={5: 34, 6: 1000})


def s15(c, k): L, cm = hour(.27); climb(c, k, 18, 35.0, 38.4, (-21, 9, 30), (1, -1.0, 7), 42, (8.6, -7.8), [("바보", -4, 3.0, 420, -1), ("실패작", 0, 2.5, 560, -1), ("한심해", 5, 2.5, 330, -1), ("네가 뭘", 10, 1.0, 460, -1)], L, cm, rest={5: 46}, follow=.35)


def s16(c, k): L, cm = hour(.58); climb(c, k, 12, 48.6, 51.4, (9, 6, 34), (1, 1.0, 7), 40, (-6.2, 5.0), [("나약해", -3, 2.6, 420, 1), ("포기해", 1, 2.0, 560, 1), ("꼴불견", 6, 1.0, 380, 1)], L, cm, rest={5: 60}, night=True)


def s17(c, k):
    """From the court below: the round window, the storeys going up, a red ribbon at the very edge."""
    Y = lerp(54.5, 62, math.floor(k / 3) * 3 / 11); cam = ((lerp(7, 3, k / 11), 4.5, 52), (0, 35.5, 0), 66); land(c, horizon(cam), 1.4); cut = np.full(16, 1000.0); cut[4] = Y; cut[5] = Y - 12; cut[2] = cut[0] = cut[1] = -9; c.drawImage(rend(*cam, cut=cut, sun=(-.5, .55, .8), amb=(1.6, 1.62, 1.7), sunc=(2.1, 1.9, 1.5)), 0, 0); h = half_at(Y)
    for i in range(7):
        r = rng(i, 17); bx, by, _ = pj((r.uniform(-h, h), Y + .6, h), cam); a = flying(c, k, -5 + i * 2.1, 6, (r.choice([-120, 1200]), r.uniform(60, 760)), (bx, by), B.WORDS[(i * 7 + 3) % 18], 230, 90, i, arc=40)
        if 0 <= a < 5: B.splinters(c, bx, by, (a + .5) / 12, i, n=34, speed=380, w=50, h=20, life=.42)
    x, y, u = pj((lerp(-h * .7, h * .7, k / 11), Y + .5, h), cam); she(c, x, y, .72, rim=1.4, phase=k * 1.4, arms="up", wind=1.0)


def s18(c, k): climb(c, k, 12, 61.9, 63.8, (9, 25, 27), (1, -13, 1), 46, (4.6, -4.2), [("창피해", -3, 1.6, 300, -1), ("주제넘어", 1, 1.6, 200, -1), ("넌 안돼", 6, .8, 420, 1)], dict(sun=(-.6, .8, .35), amb=(1.4, 1.42, 1.5), sunc=(1.9, 1.7, 1.4)), bg="ground", follow=.3)


def s19(c, k):
    """The last storey: the spire goes on, she reaches up beside it."""
    Y = lerp(72.5, 84, math.floor(k / 2) * 2 / 11); cam = ((lerp(-15, -9, k / 11), 80, 37), (0, 77.0, 0), 40); L, cm = hour(.86); land(c, horizon(cam), 1.1, dx=-40 + 4 * k); tint(c, cm); cut = np.full(16, 1000.0); cut[4] = Y; jag = np.full(16, 1.0); c.drawImage(rend(*cam, cut=cut, jag=jag, center=(0, 70, 0), shadow_r=40, **L), 0, 0)
    for i in range(5):
        r = rng(i, 19); bx, by, _ = pj((r.uniform(-1, 1), Y, 0), cam); a = flying(c, k, -4 + i * 2.4, 5, (r.choice([-140, 1220]), r.uniform(80, 700)), (bx, by), ["한심해", "네가 뭘", "꼴불견", "넌 안돼", "멍청이"][i], 220, 100, i, arc=60)
        if 0 <= a < 5: B.splinters(c, bx, by, (a + .5) / 12, i, n=40, speed=420, w=50, h=24, life=.42)
    x, y, u = pj((3.6, 71.6, 4.4), cam); she(c, x, y, u * 2.6 / 100, phase=.6 + .3 * math.sin(k), arms="up", wind=1.0, flip=-1, still=True)


# ------------------------------------------------------------------ 20, 21 the last word
def grab(c, x, y, half, s, k, open_=0.0, ybase=2150):
    """Her two hands holding something `half` px wide, centred at (x,y); open_ 0..1 spreads them."""
    for sg in (-1, 1):
        wx, wy = x + sg * (half + 104 + 130 * open_), y + 318 + 30 * open_; G.forearm(c, (x + sg * (half + 330), ybase + 200), (wx, wy), 2.8, seed=6 + sg); G.big_hand(c, wx, wy, s * .86, ang=-90 - sg * (9 - 14 * open_), flip=sg, curl=.30 * (1 - open_), seed=3 + sg, back=True, spread=.8 + .45 * open_)


def s20(c, k):
    zoom(c, 1.06)
    if k == 5: c.translate(*shake(k, 12))
    cam = ((26, 62, 40), (0, 83.5, 0), 46); land(c, 9999); im = cached("s20bg", lambda q: q.drawImage(rend(*cam, center=(0, 70, 0), shadow_r=40, sun=(-.6, .5, .5)), 0, 0)); c.drawImage(im, -300, 300)
    c.drawPaint(skia.Paint(Color=col(SKY_LOW, .18))); y1 = 960
    if k < 5:
        y = [-60, 210, 470, 700, 880][k]; z = [0, 0, 0, .10, .34][k]; grab(c, 540, y1 + [120, 90, 60, 30, 10][k], 330, 3.5, k, open_=[.9, .9, .8, .55, .2][k]); B.word(c, "하찮아", 540, y, 400, rot=[-14, -10, -7, -4, 0][k], seed=9, boil=k, warp=B.crumple(z, 4) if z else None, smear=(0, -56, 3) if k < 4 else None)
    else:
        j = k - 5; dy = [70, 40, 14, 0, 0, 0, 0][j]; put(c, held_big((-7, 5, [-5, -2, 0, 0, 0, 0, 0][j])), 540, y1 + dy); grab(c, 540, y1 + dy, 350, 3.5, k); B.splinters(c, 540, y1, (j + .7) / 12, 8, n=170, speed=1050, size=2.0, w=420, h=130, life=.6)


def held_big(rot, ppu=262):
    def f(q): m = r3d.Mesh(); B.brick(m, (0, 0, 0), rot, txt=6, seed=77); q.drawImage(B.layer(m, ppu, (500, 300), w=1000, h=600, pitch=3), 0, 0)
    return _big(("hb", rot, ppu), f)


class _Im:
    def __init__(s, im): s.im = im


def _big(key, f): return _Im(cached(key, f, 1000, 600))


def put(c, im, x, y): c.drawImage(im.im, x - 500, y - 300)


def s21(c, k):
    ppu = 262; X, Y = 540, 900
    def wall_(q):
        m = r3d.Mesh(); n = 0
        for r_ in range(-5, 5):
            for i in range(-2, 3):
                x = i * 2.68 + (1.34 if r_ % 2 else 0); n += 1
                if r_ == 0 and i == 0: continue
                B.brick(m, (x, r_ * 1.13, 0), (0, 0, 0), txt=(n * 7 + 2) % 18 if (n * 7 + 2) % 18 != 6 else 8, seed=n + 200)
        q.drawColor(col((20, 14, 14))); q.drawImage(B.layer(m, ppu, (X, Y), pitch=1.5, dist=40, sun=(-.6, .7, .75)), 0, 0)
    if k == 5: c.translate(*shake(k, 9))
    zoom(c, 1.05 - .003 * k); c.drawImage(cached("w21", wall_), 0, 0); a = [1.0, .85, .6, .32, .10, 0, 0, 0, 0, 0, 0, 0][k]; z = 1 + .26 * a
    c.save(); c.translate(X, Y + 230 * a); c.scale(z, z); soft(c, 10, 60 * a, 420, 190, (10, 6, 6), .5 * min(1, a * 3)); put(c, held_big((-6 * a, 5 * a, 0)), 0, 0); c.restore()
    if 5 <= k < 11: B.splinters(c, X, Y, (k - 4.4) / 12, 21, n=90, speed=620, size=1.5, w=720, h=280, life=.5, rgb=(96, 84, 74))
    o = ease(ramp(k, 6, 11)); grab(c, X, Y + 230 * a + 520 * o, 350 * z + 70 * o, 3.5, k, open_=o)


# ------------------------------------------------------------------ 22 all of it at once
def birds(c, k, x, y, n=7, s=1.0, rgb=(60, 58, 60), seed=2):
    r = rng(seed)
    for i in range(n):
        bx, by = x + (i - n / 2) * 46 * s + r.uniform(-20, 20) + k * 7, y + abs(i - n / 2) * 22 * s + r.uniform(-10, 10) - k * 2.2; w = 17 * s * r.uniform(.8, 1.1); f = math.sin(k * 1.5 + i * 1.3) * 9 * s; ink(c, smooth([(bx - w, by - f), (bx - w * .4, by - 3 * s), (bx, by), (bx + w * .4, by - 3 * s), (bx + w, by - f)], False, 5), 3.0 * s, rgb, .9, i)


def hero(c, cam, L, cm=(255, 255, 255), z=1.0, dx=0.0, key=None, **g):
    land(c, horizon(cam), z, dx=dx, **g); tint(c, cm); c.drawImage(rend(*cam, **L), 0, 0)


def s22(c, k):
    e = ease(ramp(k, 0, 15)); t = lerp(77, 36.5, e); f = lerp(17, 32, e); cam = ((lerp(52, 38, e), lerp(16, 9, e), 190), (0, t, 0), f); hero(c, cam, dict(sun=(-.5, .55, .75), amb=(1.65, 1.67, 1.75), sunc=(2.2, 1.95, 1.55)), z=math.tan(math.radians(16)) / math.tan(math.radians(f / 2)) * .95, dx=-30 * (1 - e)); birds(c, k, 170, lerp(900, 330, e), s=lerp(1.5, 1, e))
    q = lerp(2300, 1812, e); c.save(); zc = lerp(1.9, 1.0, e); c.translate(540, q); c.scale(zc, zc); c.drawImage(cached("cb", lambda d: (soft(d, 540, 1000, 330, 16, (40, 46, 20), .6), crowd_far(d, "back", 0, 540, 1000, .165, 3, seed=9))), -540, -1000); c.restore()


# ------------------------------------------------------------------ 23 nobody laughs
def s23(c, k):
    zoom(c, 1.02 + .003 * k, 540, 900); bgA(c, 860, 23, 230); c.save(); c.translate(0, 70); CR.crowd(c, "up", k); c.restore()
    # the shadow of the castle has reached them
    c.drawPaint(skia.Paint(Shader=skia.GradientShader.MakeLinear([skia.Point(0, 200), skia.Point(W, 1500)], [col((255, 252, 240)), col((150, 156, 178))]), BlendMode=skia.BlendMode.kMultiply))


# ------------------------------------------------------------------ 24 on the balcony
def s24(c, k):
    zoom(c, 1.0 + .0026 * k, 560, 900); top, low = (238, 214, 176), (250, 232, 196)
    def f(q):
        land(q, 1330, 1.0, top=top, low=low, mh=230, vil=False); tint(q, (255, 236, 206)); m = r3d.Mesh(); n = 0
        for r_ in range(0, 17):
            for i in range(0, 6):
                x = -11.2 + i * 2.66 + (1.33 if r_ % 2 else 0); n += 1
                if x > 1.4: continue
                B.brick(m, (x, r_ * 1.12 - 6.2, -1.2), (0, 0, 0), txt=(n * 5 + 3) % 18, seed=n + 300)
        q.save(); q.clipRect(skia.Rect.MakeLTRB(0, 0, 545, H)); q.drawImage(B.layer(m, 112, (700, 930), pitch=2, sun=(.75, .55, .6), sunc=(2.0, 1.45, .95)), 0, 0); q.restore()
        m = r3d.Mesh(); m.box(-.62, -9, -1.9, .02, 9, -.5, mat=2, grp=1, seed=.2); q.drawImage(B.layer(m, 112, (560, 930), pitch=2, sun=(.8, .5, .5), sunc=(2.0, 1.45, .95)), 0, 0)
    c.drawImage(cached("bal", f), 0, 0); birds(c, k, 830, 560, n=5, s=.8, rgb=(96, 80, 76), seed=5)
    b = math.sin(k * .55); e = ease(ramp(k, 8, 14)); ph = k * .62; A = [188 + 7 * math.sin(ph), 184 + 16 * math.sin(ph - .9), 178 + 22 * math.sin(ph - 1.9), 184 + 24 * math.sin(ph - 2.9)]; tg = [(A[-1], A[-1] + 26 * math.sin(ph - 3.7), 182 + 30 * math.sin(ph - 4.7)), (A[-1] - 6, A[-1] + 24 * math.sin(ph - 4.1) - 10, 176 + 30 * math.sin(ph - 5.3))]
    G.front(c, 600, 1130 + 2 * b, 1.62, yaw=.42, tilt=2 + 1.5 * b - 3 * e, pitch=-.05, op=[1, 1, 1, .1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, .1, .9, 1, 1, 1, 1][k], look=(.55, lerp(.35, -.1, e)), brow=lerp(.1, -.25, e), smile=lerp(.25, 1.0, e), eye_smile=.35 * e, detail=1.6, braid_angs=A, tangs=tg, tail=(250, 215), braid_len=170, sway=-.9 - .25 * math.sin(ph), wind=0, skirt_sway=-.3, blush=.9,
            armpts=(((-88, 62), (-150, 190), (-70, 292), "rest", 1), ((88, 62), (150, 190), (74, 296), "rest", 1)))
    def rail(q):
        m = r3d.Mesh(); m.box(-9, .55, 1.0, 9, 1.05, 1.5, mat=2, grp=1, seed=.1); m.box(-9, -1.5, 1.05, 9, -1.15, 1.4, mat=2, grp=1, seed=.4); [m.box(x - .22, -6, .95, x + .22, 1.5, 1.45, mat=2, grp=1, seed=.3 + x) for x in (-4.6, 0.0, 4.6)]; [m.box(x - .10, -1.3, 1.1, x + .10, .6, 1.3, mat=2, grp=1, seed=.5) for x in np.arange(-6, 6.1, .92)]; q.drawImage(B.layer(m, 118, (600, 1690), pitch=8, sun=(.7, .7, .7), sunc=(2.0, 1.45, .95)), 0, 0)
    c.drawImage(cached("rail", rail), 0, 0)
    # eave with a wind chime
    def eave(q):
        E = smooth([(-40, -20), (1140, -20), (1140, 96), (900, 142), (560, 168), (200, 176), (-40, 178)], True, 8); fill(q, E, (58, 46, 46), 8, dark=(24, 18, 22), hatch=300, hatch_dir=88, hatch_len=60, line=4, line_rgb=(20, 14, 16))
        X = np.linspace(-20, 1110, 22); Y = np.interp(X, [-40, 200, 560, 900, 1140], [178, 176, 168, 142, 96])
        for x, y in zip(X, Y): q.drawCircle(x, y - 6, 21, skia.Paint(AntiAlias=True, Color=col((78, 64, 62)))); q.drawCircle(x, y - 6, 21, skia.Paint(AntiAlias=True, Color=col((22, 16, 18)), Style=skia.Paint.kStroke_Style, StrokeWidth=4)); q.drawCircle(x, y - 6, 8, skia.Paint(AntiAlias=True, Color=col((40, 30, 32))))
    c.drawImage(cached("eave", eave), 0, 0); sw = 11 * math.sin(k * .8) - 8; c.save(); c.translate(880, 146); c.rotate(-sw); ink(c, np.array([(0, 0), (0, 40), (0, 84)]), 3, (40, 30, 30), .95, 3, taper=False); fill(c, smooth([(-10, 82), (10, 82), (24, 118), (38, 164), (0, 172), (-38, 164), (-24, 118)], True, 5), (112, 132, 104), 5, dark=(52, 62, 52), light=(176, 186, 140), line=3, line_rgb=(30, 30, 26)); c.translate(0, 168); c.rotate(-sw * 1.2); ink(c, np.array([(0, 0), (0, 26), (0, 50)]), 2.4, (40, 30, 30), .95, 4, taper=False)
    fill(c, smooth([(0, 48), (20, 72), (12, 104), (24, 132), (0, 122), (-24, 132), (-12, 104), (-20, 72)], True, 5), (168, 128, 66), 6, dark=(98, 66, 34), line=2.6, line_rgb=(44, 28, 20)); c.restore()
    c.drawPaint(skia.Paint(Color=col((255, 238, 206)), BlendMode=skia.BlendMode.kMultiply))


# ------------------------------------------------------------------ 25 evening
def s25(c, k):
    e = k / 29; cam = ((-46, 13, lerp(196, 216, e)), (0, lerp(35.5, 37.5, e), 0), 31); hz = horizon(cam); top, low = (214, 150, 128), (252, 214, 150)
    c.drawImage(cached(("skyB", top, low), lambda q: sky(q, H, top=top, low=low)), 0, 0); sx, sy = 268 + 14 * e, hz - 330 + 40 * e; soft(c, sx, sy, 330, 330, (255, 226, 150), .75); soft(c, sx, sy, 150, 150, (255, 240, 190), .9); c.drawCircle(sx, sy, 74, skia.Paint(AntiAlias=True, Color=col((255, 246, 214))))
    def f(q):
        q.translate(300, 0); mountains(q, 700, 215, seed=11, x0=-300, w=W + 600, haze=(250, 206, 150), near=(110, 110, 104), far=(224, 172, 138)); field(q, 700, bottom=H + 500, x0=-300, w=W + 600, seed=4, base=(142, 118, 58)); village(q, 712, 150, 60); village(q, 706, 905, 40, 5)
    c.save(); z = lerp(1.0, .955, e); c.translate(W / 2 + 60, hz); c.scale(z, z); c.drawImage(cached("landS", f, W + 600, H + 500), -W / 2 - 300, -700, skia.SamplingOptions(skia.FilterMode.kLinear)); c.restore()
    c.drawImage(rend(*cam, sun=(-.85, .30, .35), amb=(.80, .70, .82), sunc=(2.3, 1.25, .62), lit=lerp(.35, 1.0, e)), 0, 0); x, y, u = pj((5.0, FL[4][0] + .5, FL[4][1] + 1.0), cam); she(c, x, y, .33, rim=1.0, arms="down", still=True, wind=1.0, phase=k * .5)
    birds(c, k, 560, 300, n=6, s=.9, rgb=(110, 70, 66), seed=9); c.drawImage(cached("cbs", lambda d: (soft(d, 540, 1000, 300, 14, (60, 40, 20), .6), crowd_far(d, "back", 0, 540, 1000, .125, 3, seed=9), d.drawPaint(skia.Paint(Color=col((240, 178, 130)), BlendMode=skia.BlendMode.kModulate)))), 0, 1840 - 1000)
    c.drawPaint(skia.Paint(Color=col((255, 236, 214)), BlendMode=skia.BlendMode.kMultiply))


# ------------------------------------------------------------------ 26 title
def s26(c, k):
    def f(q):
        q.drawColor(col((30, 24, 26))); q.drawRect(skia.Rect.MakeWH(W, H), tex_paint("dry", (92, 70, 62), .35, 1.4)); q.drawRect(skia.Rect.MakeWH(W, H), tex_paint("blotch", (120, 92, 78), .22, 2.2)); m = r3d.Mesh(); n = 0
        for r_ in range(-9, 10):
            for i in range(-3, 4): n += 1; B.brick(m, (i * 2.68 + (1.34 if r_ % 2 else 0), r_ * 1.13, 0), (0, 0, 0), txt=(n * 7 + 2) % 18, seed=n + 400)
        q.drawImage(B.layer(m, 128, (540, 960), pitch=1.5, dist=40, sun=(-.6, .7, .75)), 0, 0); q.drawPaint(skia.Paint(Color=col((14, 10, 14), .70))); soft(q, 540, 930, 620, 420, (10, 6, 10), .55)
    c.drawImage(cached("end", f), 0, 0); a = ease(ramp(k, 1, 6)); r = ease(ramp(k, 5, 12))
    if a > 0: B.word(c, "말로 지은 성", 540, 900, 300, seed=4, boil=k // 2, a=a, rough=.6, rgb=(244, 234, 210))
    if r > 0:
        t = np.linspace(0, 1, 60); X = 250 + 580 * t * r; Y = 1090 + 12 * np.sin(t * 7 + k * .35) * t + 6 * np.sin(t * 13); c.drawPath(ribbon_path(np.stack([X, Y], 1), np.interp(t, [0, .06, .9, 1], [3, 11, 14, 17])), skia.Paint(AntiAlias=True, Color=col((190, 44, 34)))); ink(c, np.stack([X, Y - 5], 1), 2, (236, 170, 90), .7, 3)
