"""The villagers: gat, topknot, scholar's crown, straw hats, chignons. They face left, towards the girl."""
from kit import *
from girl import resample_n, strand_panel, HAIR, HAIR_L, WHITE, LINE

BLACK = (34, 30, 32)
STRAW = (204, 168, 100)
SK = [(238, 178, 146), (226, 152, 118), (244, 196, 168), (214, 138, 104), (240, 186, 158)]
RED = (208, 58, 44)


def _p(pts, s):
    return np.asarray(pts, float) * s


def gat(c, s, seed, tilt=0, brim=150, rgb=BLACK):
    """Horsehair hat: see-through wide brim and a tall crown."""
    c.save(); c.translate(6 * s, -92 * s); c.rotate(tilt)
    E = lambda rx, ry, y=0, n=60: np.stack([np.cos(np.linspace(0, 2 * np.pi, n, endpoint=False)) * rx, np.sin(np.linspace(0, 2 * np.pi, n, endpoint=False)) * ry + y], 1) * s
    b = E(brim, 24); c.drawPath(poly(b), skia.Paint(AntiAlias=True, Color=col(rgb, 0.80)))
    r = rng(seed); a = r.uniform(0, 6.28, 90); A = np.stack([np.cos(a) * 62, np.sin(a) * 9], 1) * s; B = np.stack([np.cos(a) * brim * 0.98, np.sin(a) * 23], 1) * s
    lines(c, A, B, (120, 110, 106), 0.35, 1.2)
    ink(c, b, 3.2 * s ** 0.6, (14, 10, 12), 0.95, seed, closed=True)
    cr = smooth(_p([(-60, 4), (-54, -84), (-30, -98), (30, -98), (54, -84), (60, 4), (0, 12)], s), True, 7)
    c.drawPath(poly(cr), skia.Paint(AntiAlias=True, Color=col(rgb, 0.88)))
    for k in range(9):
        x = lerp(-52, 52, k / 8); lines(c, _p([(x * 1.08, 2)], s), _p([(x, -90)], s), (124, 112, 108), 0.35, 1.3)
    for y in (-70, -50, -30, -12):
        ink(c, smooth(_p([(-57, y - 4), (0, y + 5), (57, y - 4)], s), False, 6), 1.2, (124, 112, 108), 0.35, seed + y)
    ink(c, cr, 2.6 * s ** 0.6, (14, 10, 12), 0.9, seed + 1, closed=True)
    ink(c, smooth(_p([(-60, 2), (0, 13), (60, 2)], s), False, 6), 6 * s, (60, 24, 24), 0.8, seed + 3, taper=False)
    c.restore()


def straw(c, s, seed, kind="paeraengi"):
    if kind == "satgat":                                    # wide conical rain hat
        Q = smooth(_p([(-176, -36), (-90, -104), (0, -176), (90, -104), (176, -36), (90, -14), (0, -8), (-90, -14)], s), True, 7, 0.4)
        fill(c, Q, STRAW, seed, dark=(118, 82, 42), line=2.6 * s ** 0.6, tooth=0.4)
        r = rng(seed); u = r.uniform(-1, 1, 70); lines(c, _p(np.stack([u * 6, np.full(70, -170.)], 1), s), _p(np.stack([u * 168, -36 + 20 * np.sqrt(1 - u ** 2)], 1), s), (130, 92, 48), 0.4, 1.4)
        for k in (0.35, 0.6, 0.85):
            ink(c, smooth(_p([(-176 * k, -176 + 140 * k), (0, -176 + 166 * k), (176 * k, -176 + 140 * k)], s), False, 7), 2 * s ** 0.6, (130, 92, 48), 0.6, seed)
        return
    b = smooth(_p([(-138, -84), (-60, -100), (60, -100), (138, -84), (60, -62), (-60, -62)], s), True, 8); fill(c, b, STRAW, seed, dark=(118, 82, 42), line=2.4 * s ** 0.6, hatch=80, hatch_dir=5, hatch_len=26 * s)
    d = smooth(_p([(-62, -84), (-56, -132), (-26, -156), (26, -156), (56, -132), (62, -84), (0, -74)], s), True, 7); fill(c, d, mix(STRAW, (230, 200, 140), 0.3), seed + 1, dark=(118, 82, 42), line=2.4 * s ** 0.6, hatch=60, hatch_dir=5, hatch_len=20 * s)
    ink(c, smooth(_p([(-62, -92), (0, -80), (62, -92)], s), False, 6), 8 * s, (86, 40, 34), 0.9, seed, taper=False)
    for x, y in ((-40, -134), (34, -144)):                    # cotton balls
        a = np.linspace(0, 2 * np.pi, 40, endpoint=False); q = 19 + 3.5 * np.abs(np.sin(a * 3)) * 1.6
        fill(c, np.stack([x + np.cos(a) * q, y + np.sin(a) * q], 1) * s, (246, 240, 224), seed + int(x), dark=(178, 160, 134), line=2 * s ** 0.6, dry=0.2, shade=0.35)


def crown(c, s, seed):
    """Jeongjagwan, the scholar's three-tiered horsehair crown."""
    for k, (w, h, y) in enumerate(((92, 96, -60), (74, 74, -108), (54, 56, -146))):
        Q = _p([(-w, y), (-w * 1.12, y - h * 0.78), (-w * 0.62, y - h * 0.42), (-w * 0.30, y - h * 0.62), (0, y - h), (w * 0.30, y - h * 0.62), (w * 0.62, y - h * 0.42), (w * 1.12, y - h * 0.78), (w, y)], s)
        c.drawPath(poly(Q), skia.Paint(AntiAlias=True, Color=col(BLACK, 0.86))); r = rng(seed, k); x = r.uniform(-w, w, 34)
        lines(c, _p(np.stack([x, np.full(34, y + 0.)], 1), s), _p(np.stack([x * 1.02, np.full(34, y - h * 0.38)], 1), s), (128, 116, 110), 0.4, 1.2)
        ink(c, Q, 3 * s ** 0.6, (14, 10, 12), 0.95, seed + k)


def topknot(c, s, seed, hair=HAIR):
    cap = smooth(_p([(-92, -34), (-78, -96), (-20, -128), (52, -120), (100, -70), (104, -10), (70, -44), (0, -66), (-60, -52)], s), True, 7)
    fill(c, cap, hair, seed, light=HAIR_L, dark=(12, 8, 10), hatch=90, hatch_dir=-50, hatch_len=30 * s, line=2.2 * s ** 0.6, shade=0.2)
    kn = smooth(_p([(-14, -118), (-26, -150), (-14, -186), (12, -192), (28, -166), (24, -134), (16, -116)], s), True, 7); fill(c, kn, hair, seed + 1, light=HAIR_L, dark=(12, 8, 10), hatch=40, hatch_dir=80, hatch_len=26 * s, line=2.2 * s ** 0.6, shade=0.2)
    ink(c, smooth(_p([(-20, -128), (4, -122), (26, -130)], s), False, 5), 8 * s, (150, 44, 36), 0.95, seed, taper=False)
    band = smooth(_p([(-94, -30), (-50, -62), (10, -74), (70, -54), (104, -18)], s), False, 8); ink(c, band, 21 * s, BLACK, 0.92, seed, taper=False); ink(c, band, 2 * s, (120, 108, 104), 0.4, seed + 1)


def chignon(c, s, seed, hair=HAIR, wig=False, light=HAIR_L):
    n = 30
    c.drawCircle(98 * s, 44 * s, 40 * s, skia.Paint(AntiAlias=True, Color=col(hair)))
    r = rng(seed); strands(c, [smooth(_p([(98 + math.cos(a) * q, 44 + math.sin(a) * q), (98 + math.cos(a + .8) * q, 44 + math.sin(a + .8) * q), (98 + math.cos(a + 1.6) * q, 44 + math.sin(a + 1.6) * q)], s), False, 5) for a, q in zip(r.uniform(0, 6.28, 26), r.uniform(8, 38, 26))], light, 0.55, 1.5)
    ink(c, _p([(60, 34), (150, 56)], s), 8 * s, (214, 186, 122), 0.98, seed, taper=False); c.drawCircle(152 * s, 57 * s, 8 * s, skia.Paint(AntiAlias=True, Color=col((84, 150, 122))))
    I = resample_n(smooth(_p([(-40, -92), (-74, -58), (-92, -14)], s), False, 8), n); O = resample_n(smooth(_p([(-34, -132), (-90, -104), (-108, -40)], s), False, 8), n); strand_panel(c, I, O, s, seed, 60, hair)
    I = resample_n(smooth(_p([(-40, -92), (10, -80), (52, -44), (70, 10)], s), False, 8), n); O = resample_n(smooth(_p([(-34, -132), (40, -138), (106, -84), (112, 40)], s), False, 8), n); strand_panel(c, I, O, s, seed + 1, 130, hair)
    if wig:
        W_ = smooth(_p([(-104, -96), (-60, -132), (10, -148), (80, -130), (112, -80)], s), False, 12); T = resample_n(W_, 12); ang = np.gradient(T, axis=0)
        for i, (x, y) in enumerate(T):
            a = math.degrees(math.atan2(ang[i, 1], ang[i, 0])); Q = smooth(xf(_p([(-24, 0), (-8, 24), (18, 17), (26, -4), (8, -25), (-16, -18)], s), x, y, 1, a + 24), True, 6); fill(c, Q, hair, seed + i, light=light, dark=(12, 8, 10), hatch=22, hatch_dir=a + 40, hatch_len=26 * s, line=2 * s ** 0.6, shade=0.25)


def kerchief(c, s, seed, rgb=WHITE):
    Q = smooth(_p([(-100, -34), (-92, -96), (-30, -140), (50, -134), (108, -86), (112, -6), (96, 26), (76, -28), (10, -70), (-56, -62)], s), True, 7)
    fill(c, Q, rgb, seed, dark=(168, 146, 122), line=2.4 * s ** 0.6, hatch=50, hatch_dir=-40, hatch_len=40 * s, weave=0.15)
    fill(c, smooth(_p([(94, 4), (130, 16), (150, 58), (118, 48), (104, 70), (90, 30)], s), True, 6), rgb, seed + 1, dark=(168, 146, 122), line=2.2 * s ** 0.6)


def beard(c, s, seed, rgb, kind):
    r = rng(seed, 2); L = {"long": 150, "full": 74, "goat": 86, "mous": 0}[kind]; cur = []
    if kind == "full":
        Q = smooth(_p([(-92, 30), (-80, 74), (-50, 122), (0, 142), (54, 118), (90, 56), (96, -6), (70, 40), (20, 52), (-40, 44)], s), True, 7)
        fill(c, Q, rgb, seed, light=mix(rgb, (220, 160, 120), 0.35), dark=mix(rgb, (0, 0, 0), 0.6), hatch=240, hatch_dir=82, hatch_len=26 * s, line=2 * s ** 0.6, dry=0.5)
    elif L:
        n = 120 if kind == "long" else 60; x = r.uniform(-1, 1, n)
        for v in x:
            x0 = -26 + v * (44 if kind == "long" else 20); y0 = 74 + 14 * (1 - v * v); q = L * (1 - 0.55 * v * v) * r.uniform(0.7, 1.08)
            cur.append(smooth(_p([(x0, y0), (x0 * 0.9 - 4 + v * 6, y0 + q * 0.5), (-30 + (x0 + 26) * 0.35 + r.normal(0, 4), y0 + q)], s), False, 6))
        k = len(cur) // 3
        strands(c, cur[:k], mix(rgb, (0, 0, 0), 0.4), 0.8, 2.6 * s ** 0.6); strands(c, cur[k:2 * k], rgb, 0.95, 2.6 * s ** 0.6); strands(c, cur[2 * k:], mix(rgb, (255, 255, 255), 0.45), 0.8, 1.8 * s ** 0.6)
    for sg in (-1, 1):                                        # moustache
        P = smooth(_p([(-40, 46), (-40 + sg * 26, 48), (-40 + sg * 50, 62), (-40 + sg * 60, 80)], s), False, 7); w = np.interp(np.linspace(0, 1, len(P)), [0, 0.35, 1], [5, 7.5, 1]) * s
        c.drawPath(ribbon_path(P, w), skia.Paint(AntiAlias=True, Color=col(rgb, 0.95))); ink(c, P + [0, -2 * s], 1.4, mix(rgb, (255, 255, 255), 0.4), 0.5, seed)


def mouth(c, s, v, mood, m, seed):
    w = v.get("fw", 1.0); mx, my = -40 * w, 66
    if mood == "laugh" and m > 0.12:
        o = 16 + 46 * m; M = smooth(_p([(mx - 40, my - 6), (mx - 14, my - 12), (mx + 26, my - 10), (mx + 52, my - 18), (mx + 44, my + o * 0.55), (mx + 8, my + o), (mx - 28, my + o * 0.72)], s), True, 7)
        pt = poly(M); c.drawPath(pt, skia.Paint(AntiAlias=True, Color=col((96, 14, 22)))); c.save(); c.clipPath(pt, skia.ClipOp.kIntersect, True)
        soft(c, (mx + 10) * s, (my + o * 0.95) * s, 34 * s, 22 * s, (222, 84, 76), 1.0)
        n = 6
        for k in range(n):                                    # teeth, one of them missing for some
            if v.get("gap") == k:
                continue
            x0 = lerp(mx - 34, mx + 46, k / n); T = _p([(x0, my - 18), (x0 + 12, my - 19), (x0 + 11, my + 3), (x0 + 1, my + 4)], s); c.drawPath(poly(T), skia.Paint(AntiAlias=True, Color=col((250, 242, 222))))
        c.restore(); ink(c, M, 3.2 * s ** 0.7, (90, 20, 22), 0.9, seed + 2, closed=True)
        ink(c, smooth(_p([(mx + 60, my - 34), (mx + 74, my - 10), (mx + 64, my + 18)], s), False, 6), 2.4 * s ** 0.7, (150, 50, 42), 0.7, seed + 4)
    elif mood == "up":
        o = v.get("gape", 0.0) * 14
        M = smooth(_p([(mx - 12, my + 2 - o * 0.3), (mx + 2, my - 3 - o * 0.5), (mx + 18, my + 2 - o * 0.3), (mx + 12, my + 4 + o), (mx - 6, my + 4 + o)], s), True, 6); c.drawPath(poly(M), skia.Paint(AntiAlias=True, Color=col((104, 20, 26))))
        ink(c, smooth(_p([(mx - 14, my + 8 + o), (mx + 4, my + 12 + o), (mx + 22, my + 6 + o)], s), False, 5), 2 * s ** 0.7, (150, 54, 46), 0.6, seed)
    else:
        ink(c, smooth(_p([(mx - 20, my - 4), (mx + 4, my + 6), (mx + 32, my - 8)], s), False, 6), 4.4 * s ** 0.8, (120, 26, 28), 0.9, seed)


def face(c, s, v, mood, m, seed):
    """Three-quarter face looking left. m = mouth opening 0..1."""
    sk = v["skin"]; w, h = v.get("fw", 1.0), v.get("fh", 1.0); lit = mix(sk, (255, 238, 214), 0.45); dk = mix(sk, (130, 34, 30), 0.5)
    jaw = 10 * m if mood == "laugh" else 0
    F = smooth(_p([(0, -118 * h), (-60 * w, -106 * h), (-92 * w, -52 * h), (-97 * w, 0), (-94 * w, 42 * h), (-76 * w, 92 * h + jaw), (-22 * w, 122 * h + jaw), (40 * w, 112 * h + jaw), (86 * w, 66 * h), (102 * w, 0), (90 * w, -66 * h), (50 * w, -110 * h)], s), True, 8)

    def flush(cc):
        for x in (-66 * w, 26 * w):
            soft(cc, x * s, 34 * s, 38 * s, 32 * s, RED, 0.62)
        r = rng(seed, 3); q = r.normal(0, 1, (80, 2)) * [36 * s, 14 * s] + [-14 * s, 32 * s]; lines(cc, q, q + 0.1, (180, 44, 36), 0.4, 1.8 * s ** 0.6)
    # ear
    fill(c, smooth(_p([(86 * w, -14), (108 * w, -22), (118 * w, 2), (108 * w, 30), (90 * w, 34)], s), True, 6), mix(sk, RED, 0.25), seed + 1, line=2 * s ** 0.6, line_rgb=(110, 44, 38), dry=0.1)
    fill(c, F, sk, seed, light=lit, dark=dk, tooth=0.42, dry=0.16, shade=0.4, shade_w=20 * s, line=2.4 * s ** 0.6, line_rgb=(104, 44, 38), extra=flush)
    if v.get("beard") != "full":
        mouth(c, s, v, mood, m, seed)
    # nose: big, soft, reddish
    nt = v.get("nose", 1.0); nl = v.get("nlen", 1.0)
    N = smooth(_p([(-44, -26), (-62 - 18 * nl, 4), (-74 - 30 * nl, 24), (-70 - 18 * nl, 24 + 20 * nt), (-44, 26 + 16 * nt), (-28, 20)], s), True, 7)
    fill(c, N, mix(sk, RED, 0.45), seed + 5, light=mix(lit, (255, 200, 180), 0.3), dark=(186, 40, 34), line=0, shade=0.35, dry=0.12, tooth=0.4); ink(c, N[: int(len(N) * 0.78)], 2.8 * s ** 0.7, (120, 34, 32), 0.85, seed + 6)
    # eyes
    for x, f in ((-70 * w, 0.75), (8 * w, 1.0)):
        y = -20
        if mood == "laugh" or mood == "calm":
            up = 13 if mood == "laugh" else -3
            ink(c, smooth(_p([(x - 20 * f, y + 5), (x, y - up), (x + 20 * f, y + 5)], s), False, 7), 5 * s ** 0.85, LINE, 0.95, seed + 8)
            if mood == "laugh":
                for q in (-1, 0, 1):
                    ink(c, _p([(x + 26 * f, y + q * 5), (x + 40 * f, y + q * 11 - 2)], s), 1.8 * s ** 0.7, (130, 50, 42), 0.6, seed + q + 9, step=2)
        else:
            E = smooth(_p([(x - 17 * f, y), (x, y - 17), (x + 17 * f, y), (x, y + 13)], s), True, 7); c.drawPath(poly(E), skia.Paint(AntiAlias=True, Color=col((250, 244, 230)))); c.save(); c.clipPath(poly(E), skia.ClipOp.kIntersect, True)
            c.drawCircle((x - 5 * f) * s, (y - 8) * s, 7.5 * s, skia.Paint(AntiAlias=True, Color=col((30, 20, 20)))); c.restore(); ink(c, E, 2.8 * s ** 0.7, LINE, 0.95, seed + 9, closed=True)
        br = v.get("brow", HAIR); by = y - (34 if mood == "up" else 28)
        ink(c, smooth(_p([(x - 24 * f, by + 7), (x - 2, by - 5), (x + 24 * f, by + 3)], s), False, 6), v.get("bw", 7) * s, br, 0.95, seed + 11)


HATS = dict(gat=lambda c, s, sd, v: gat(c, s, sd, v.get("ht", -3), v.get("brim", 150)), satgat=lambda c, s, sd, v: straw(c, s, sd, "satgat"), paeraengi=lambda c, s, sd, v: straw(c, s, sd), crown=lambda c, s, sd, v: crown(c, s, sd),
            topknot=lambda c, s, sd, v: topknot(c, s, sd, v.get("hair", HAIR)), chignon=lambda c, s, sd, v: chignon(c, s, sd, v.get("hair", HAIR), v.get("wig", False), v.get("hairl", HAIR_L)), kerchief=lambda c, s, sd, v: kerchief(c, s, sd, v.get("kr", WHITE)))


def arm(c, A, E, B, s, rgb, seed, w=(44, 66, 40), point=False, line_rgb=None, fist=True):
    P = resample_n(smooth(_p([A, E, B], s), False, 14), 36); N = normals(P); u = np.linspace(0, 1, 36); ww = np.interp(u, [0, 0.55, 1], w)[:, None] * s
    d = P[-1] - P[-4]; d = d / np.hypot(*d); sk = SK[seed % 5]; h = P[-1] + d * 12 * s; a = math.degrees(math.atan2(d[1], d[0]))
    if point:
        fill(c, smooth(xf(_p([(0, -10), (30, -9), (62, -5), (64, 4), (30, 8), (0, 10)], s), *(h + d * 14 * s), 1, a), True, 5), mix(sk, RED, 0.15), seed, line=2 * s ** 0.6, line_rgb=(110, 44, 38), dry=0.1)
    if fist:
        fill(c, smooth(xf(_p([(-18, -22), (12, -26), (30, -8), (28, 16), (6, 26), (-18, 20)], s), *h, 1, a), True, 6), mix(sk, RED, 0.15), seed, line=2 * s ** 0.6, line_rgb=(110, 44, 38), dry=0.1)
        for k in (-8, 2, 12):
            ink(c, xf(_p([(12, k), (28, k - 1)], s), *h, 1, a), 1.6 * s ** 0.6, (130, 52, 44), 0.7, seed + k, step=2)
    d0 = P[0] - P[2]; d0 = d0 / np.hypot(*d0); th = np.linspace(0, np.pi, 11)[1:-1]
    cap = np.array([P[0] + N[0] * lerp(-ww[0, 0], ww[0, 0], (1 - math.cos(q)) / 2) + d0 * math.sin(q) * w[0] * 0.7 * s for q in th])
    Q = outline(np.concatenate([P + N * ww, (P - N * ww)[::-1], cap])); fill(c, Q, rgb, seed + 1, hatch=80, hatch_dir=a + 78, hatch_len=22 * s, line=2.6 * s ** 0.6, line_rgb=line_rgb, weave=0.15, shade=0.5, shade_w=18 * s)


def person(c, v, mood="laugh", m=1.0, bob=0.0, tilt=0.0, detail=True):
    s = v["s"]; sd = v["seed"]; rgb = v["coat"]; bw = v.get("bw_", 1.0); lr = mix(rgb, (20, 12, 18), 0.72)
    c.save(); c.translate(v["x"], v["y"])
    L = v.get("len", 760); sh = 128 * bw
    B = smooth(_p([(-40, -20), (-sh * 0.8, 18), (-sh * 1.12, 90), (-sh * 1.30 * v.get("belly", 1), 280), (-sh * 1.34, L), (sh * 1.34, L), (sh * 1.30, 280), (sh * 1.12, 90), (sh * 0.8, 18), (40, -20)], s), True, 7)
    r = rng(sd, 5)

    def pat(cc):
        cur = [smooth(_p([(x, y), (x + r.normal(0, 10), y + 60), (x * 1.06 + r.normal(0, 12), y + r.uniform(100, 220))], s), False, 6) for x, y in zip(r.uniform(-sh * 1.2, sh * 1.2, 26), r.uniform(60, 460, 26))]
        strands(cc, cur[:13], mix(rgb, (20, 12, 18), 0.5), 0.4, 2.2 * s ** 0.6); strands(cc, cur[13:], mix(rgb, (255, 250, 235), 0.45), 0.45, 2.2 * s ** 0.6)
        if v.get("pat") == "dots":
            q = np.stack([r.uniform(-sh * 1.4, sh * 1.4, 150), r.uniform(20, L, 150)], 1) * s; lines(cc, q, q + [0, 9 * s], mix(rgb, (20, 20, 50), 0.6), 0.6, 4 * s ** 0.7)
    fill(c, B, rgb, sd, hatch=360, hatch_dir=v.get("hd", 82), hatch_len=30 * s, line=2.8 * s ** 0.6, line_rgb=lr, weave=0.15, shade=0.5, shade_w=30 * s, dry=0.45, extra=pat)
    if v.get("vest"):
        for sg in (-1, 1):
            fill(c, smooth(_p([(sg * 26, 10), (sg * sh * 0.72, 22), (sg * sh * 1.0, 120), (sg * sh * 1.14, 330), (sg * sh * 1.0, 470), (sg * 20, 480), (sg * 8, 200)], s), True, 6), v["vest"], sd + 3 + sg, hatch=160, hatch_len=26 * s, line=2.6 * s ** 0.6, dry=0.5)
    # neck, white collar, tie
    fill(c, smooth(_p([(-36, -60), (40, -60), (42, 10), (0, 48), (-40, 10)], s), True, 5), mix(v["skin"], RED, 0.2), sd + 1, line=0, shade=0.4)
    for pts in ([(-46, -24), (-30, -30), (26, 70), (10, 84)], [(48, -24), (32, -30), (-8, 44), (6, 66)]):
        fill(c, _p(pts, s), v.get("collar", WHITE), sd + 2, dark=(170, 154, 134), line=2 * s ** 0.6, line_rgb=(70, 56, 50), dry=0.15)
    if v.get("tie") is not None:
        for k, dx in enumerate((-8, 12)):
            ink(c, smooth(_p([(8, 92), (8 + dx, 170), (8 + dx * 2.2, 270 - 30 * k)], s), False, 8), 17 * s, v["tie"], 0.95, sd + k, taper=False)
        c.drawCircle(8 * s, 92 * s, 13 * s, skia.Paint(AntiAlias=True, Color=col(v["tie"])))
    # arms
    ac = v.get("sleeve", rgb); a = v.get("arms", "fold")
    if a == "fold":
        arm(c, (sh * 0.95, 100), (sh * 1.45, 300), (-sh * 0.35, 296), s, ac, sd + 4, line_rgb=lr, w=(46, 66, 40)); arm(c, (-sh * 0.95, 100), (-sh * 1.5, 320), (sh * 0.45, 262), s, ac, sd + 5, line_rgb=lr, w=(46, 66, 40))
    elif a == "point":
        arm(c, (sh * 0.95, 100), (sh * 1.35, 330), (sh * 0.5, 420), s, ac, sd + 4, line_rgb=lr)
        k = 0 if mood == "laugh" else 1
        if mood == "laugh":
            arm(c, (-sh * 0.8, 110), (-sh * 1.7, 190 + bob * 2), (-sh * 2.35, 70 + bob * 3), s, ac, sd + 5, point=True, line_rgb=lr, w=(44, 60, 34))
        else:
            arm(c, (-sh * 0.9, 110), (-sh * 1.3, 320), (-sh * 0.9, 480), s, ac, sd + 5, line_rgb=lr)
    elif a == "belly":
        arm(c, (sh * 0.95, 100), (sh * 1.5, 330), (sh * 0.35, 400), s, ac, sd + 4, line_rgb=lr); arm(c, (-sh * 0.95, 100), (-sh * 1.5, 340), (-sh * 0.35, 390), s, ac, sd + 5, line_rgb=lr)
    # head
    c.translate(v.get("hx", -8) * s, (-112 - bob) * s); c.rotate(tilt + (13 if mood == "up" else 0)); fs = v.get("hs", 1.0)
    hat = v["hat"]
    if hat in ("chignon", "kerchief", "topknot"):
        c.drawPath(blob(_p([(-60, -120), (30, -132), (100, -84), (112, 0), (92, 60), (0, 80), (-60, 0)], s * fs), 7), skia.Paint(AntiAlias=True, Color=col(v.get("hair", HAIR))))
    if mood == "back": c.drawPath(blob(_p([(-78, -60), (0, -112), (78, -60), (84, 20), (50, 84), (-50, 84), (-84, 20)], s * fs), 7), skia.Paint(AntiAlias=True, Color=col(v.get("hair", HAIR))))
    else: face(c, s * fs, v, mood, m, sd)
    if hat in ("gat", "satgat", "paeraengi", "crown"):
        ink(c, smooth(_p([(-90, -44), (-40, -72), (30, -76), (92, -46)], s * fs), False, 8), 22 * s, BLACK, 0.95, sd, taper=False)
    if v.get("beard") and mood != "back":
        beard(c, s * fs, sd, v.get("bc", HAIR), v["beard"])
        if v["beard"] == "full":
            mouth(c, s * fs, v, mood, m, sd)
    HATS[hat](c, s * fs, sd + 8, v)
    if hat == "gat":
        for sg in (-1, 1):
            q = resample_n(smooth(_p([(sg * 88, -40), (sg * 74, 60), (6, 150)], s * fs), False, 8), 13)
            for x, y in q:
                c.drawCircle(x, y, 4.6 * s, skia.Paint(AntiAlias=True, Color=col((206, 128, 60) if sg < 0 else (120, 66, 36))))
    c.restore()


# x, y = neck base on a 1080x1920 frame; drawn back to front
CAST = [
    dict(x=1010, y=640, s=0.80, seed=21, skin=SK[3], hat="satgat", coat=(120, 110, 96), beard="goat", arms="fold", nlen=0.7),
    dict(x=585, y=610, s=0.80, seed=22, skin=SK[2], hat="chignon", coat=(196, 150, 70), arms="fold", tie=(150, 40, 60), nlen=0.3, nose=0.8, collar=(150, 60, 70)),
    dict(x=800, y=530, s=0.92, seed=23, skin=SK[4], hat="gat", coat=(66, 58, 74), beard="mous", arms="fold", nlen=1.0, tie=(120, 40, 44), gape=1),
    dict(x=318, y=640, s=0.92, seed=24, skin=SK[1], hat="crown", coat=(108, 62, 58), beard="long", bc=(196, 188, 176), brow=(170, 160, 150), arms="belly", nlen=1.1),
    dict(x=930, y=860, s=1.02, seed=25, skin=SK[0], hat="chignon", wig=True, coat=(92, 70, 112), arms="fold", tie=(196, 164, 70), nlen=0.4, nose=0.7, collar=(170, 60, 70), gape=1),
    dict(x=600, y=880, s=1.02, seed=26, skin=SK[2], hat="kerchief", coat=(222, 176, 74), arms="point", tie=(150, 48, 44), nlen=0.5, nose=0.9, gap=2, sleeve=(222, 176, 74)),
    dict(x=210, y=1010, s=1.16, seed=27, skin=SK[0], hat="gat", coat=(118, 134, 140), beard="goat", arms="point", tie=(60, 74, 84), nlen=1.2),
    dict(x=880, y=1190, s=1.36, seed=28, skin=SK[3], hat="paeraengi", coat=(214, 196, 160), vest=(142, 72, 42), sleeve=(214, 196, 160), beard="full", bc=(52, 30, 26), arms="belly", nlen=1.2, nose=1.3, bw_=1.15),
    dict(x=430, y=1350, s=1.55, seed=29, skin=SK[4], hat="topknot", coat=(70, 120, 190), pat="dots", arms="fold", nlen=0.8, nose=1.5, bw_=1.22, fw=1.10, fh=0.94, gap=3, gape=0),
]


def crowd(c, mood="laugh", f=0, cast=CAST):
    """f = drawing index: mouths and heads bounce out of step."""
    for v in cast:
        r = v["seed"]; m = 0.55 + 0.45 * math.sin(f * 2.1 + r * 1.7) if mood == "laugh" else 0
        person(c, v, mood, m, bob=6 * math.sin(f * 2.1 + r) if mood == "laugh" else 0, tilt=(3 * math.sin(f * 1.3 + r) + 6) if mood == "laugh" else 0)
