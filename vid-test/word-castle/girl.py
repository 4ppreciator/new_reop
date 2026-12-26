"""The heroine: celadon jeogori, ivory skirt, a long braid tied with a red daenggi ribbon."""
from kit import *

SKIN = (243, 200, 172)
BLUSH = (216, 70, 54)
HAIR = (34, 26, 28)
HAIR_L = (96, 74, 70)
JADE = (122, 160, 142)
JADE_D = (70, 106, 96)
IVORY = (228, 214, 182)
RIBBON = (190, 44, 34)
GOLD = (226, 178, 92)
WHITE = (244, 238, 222)
LINE = (46, 28, 28)


def lashes(c, P, up, n, L, s, r, out=1, spread=0.95):
    """Fine curved lashes, longer towards the outer corner (out = +1 right, -1 left)."""
    k = np.linspace(0, len(P) - 1, n).astype(int)
    for j, i in enumerate(k):
        u = j / max(1, n - 1); o = u if out > 0 else 1 - u
        a = lerp(-spread, spread, u) + r.normal(0, 0.06); q = L * s * lerp(0.55, 1.15, o)
        x, y = P[i]; e = (x + math.sin(a) * q, y - math.cos(a) * q * up); m = (x + math.sin(a * 0.6) * q * 0.55, y - math.cos(a * 0.6) * q * 0.55 * up)
        T = smooth([(x, y), m, e], False, 5); w = np.linspace(1.5, 0.25, len(T)) * s ** 0.85
        c.drawPath(ribbon_path(T, w), skia.Paint(AntiAlias=True, Color=col(LINE, 0.88)))


def eye(c, x, y, s, w, op, look, flip, seed, smile=0.0, detail=1.0):
    """One eye centred at (x,y) local px. op 0..1 lid opening, look (-1..1, -1..1)."""
    r = rng(seed, 4); hw, hh = w * s * 0.5, 17.5 * s
    soft(c, x, y + 7 * s, hw * 1.65, 29 * s, (132, 104, 128), 0.36)                  # tired shadow round the eye
    if op < 0.12:
        d = 7 * s * (1 - 2 * smile)
        P = smooth([(x - hw * 1.05, y - d * 0.2), (x - hw * 0.4, y + d), (x + hw * 0.4, y + d), (x + hw * 1.05, y - d * 0.2)], False, 8)
        ink(c, P, 4.6 * s, LINE, 0.95, seed, jit=0.3 * s)
        lashes(c, P[2:-2], -1 if smile < 0.5 else 1, 9, 10, s, r, 1 if flip else -1)
        ink(c, P + [0, 9 * s], 1.5 * s, (150, 80, 84), 0.45, seed + 2)
        return
    top = hh * (0.28 + 0.92 * op); bot = hh * (0.95 - 0.55 * smile) * (0.55 + 0.45 * op)
    P = smooth([(x - hw, y + 3 * s), (x - hw * 0.62, y - top * 0.72), (x + 0.02 * hw, y - top), (x + hw * 0.66, y - top * 0.70), (x + hw, y + 1 * s), (x + hw * 0.55, y + bot * 0.86), (x, y + bot), (x - hw * 0.58, y + bot * 0.82)], True, 8)
    path = poly(P)
    c.save(); c.clipPath(path, skia.ClipOp.kIntersect, True)
    c.drawPath(path, skia.Paint(Color=col((250, 244, 232)), AntiAlias=True))
    ir = 14.2 * s; ix = x + look[0] * (hw - ir * 0.62); iy = y - 1.5 * s + look[1] * 9 * s
    c.drawCircle(ix, iy, ir, skia.Paint(AntiAlias=True, Color=col((92, 56, 38))))
    n = int(46 * detail); a = np.linspace(0, 2 * np.pi, n, endpoint=False) + r.normal(0, 0.05, n); q = r.uniform(0.55, 0.98, n)
    C = np.array([ix, iy]); D = np.stack([np.cos(a), np.sin(a)], 1)
    lines(c, C + D * ir * 0.35, C + D * ir * q[:, None], (168, 108, 64), 0.6, 1.1 * s); lines(c, C + D * ir * 0.7, C + D * ir * 0.99, (40, 22, 18), 0.5, 1.2 * s)
    c.drawCircle(ix, iy, ir, skia.Paint(AntiAlias=True, Color=col((36, 20, 18), 0.9), Style=skia.Paint.kStroke_Style, StrokeWidth=2.0 * s))
    c.drawCircle(ix, iy, ir * 0.50, skia.Paint(AntiAlias=True, Color=col((18, 12, 14))))
    c.drawCircle(ix - ir * 0.36, iy - ir * 0.42, ir * 0.21, skia.Paint(AntiAlias=True, Color=col((255, 252, 244), 0.95)))
    c.drawCircle(ix + ir * 0.34, iy + ir * 0.36, ir * 0.10, skia.Paint(AntiAlias=True, Color=col((255, 252, 244), 0.6)))
    p = skia.Paint(AntiAlias=True, Color=col((92, 60, 70), 0.34), Style=skia.Paint.kStroke_Style, StrokeWidth=7 * s); p.setMaskFilter(skia.MaskFilter.MakeBlur(skia.kNormal_BlurStyle, 3.2 * s))
    c.drawPath(poly(P[: len(P) // 2] + [0, 2 * s], False), p)
    c.restore()
    U = P[: len(P) // 2 + 1]
    ink(c, U, 5.0 * s, LINE, 0.96, seed, jit=0.15 * s)
    ink(c, P[len(P) // 2:], 1.8 * s, (120, 62, 62), 0.75, seed + 1)
    lashes(c, U[int(len(U) * 0.08): int(len(U) * 0.95)], 1, 11, 10, s, r, 1 if flip else -1)
    ink(c, U[3:-3] + [0, -6.5 * s], 1.4 * s, (140, 78, 78), 0.6, seed + 4)              # soft lid fold
    ink(c, P[len(P) // 2 + 3:-4] + [0, 7 * s], 1.3 * s, (130, 84, 104), 0.5, seed + 6)


def strand_panel(c, I, O, s, seed, n, base=HAIR):
    """Hair combed between an inner curve I and an outer curve O (same length)."""
    r = rng(seed, 1); poly_ = np.concatenate([I, O[::-1]])
    c.drawPath(poly(poly_), skia.Paint(AntiAlias=True, Color=col(base)))
    m = len(I); u = np.linspace(0, 1, m)[:, None]
    for rgb, a, frac, w in ((HAIR_L, 0.42, 0.45, 1.5), ((12, 8, 12), 0.75, 0.4, 1.9), ((140, 104, 88), 0.30, 0.15, 1.3)):
        cur = []
        for lam in r.random(int(n * frac)):
            l0 = clamp(lam + r.normal(0, 0.02)); l1 = clamp(lam + r.normal(0, 0.05)); L = l0 * (1 - u) + l1 * u
            P = I * (1 - L) + O * L; a0 = r.uniform(0, 0.35); a1 = r.uniform(0.6, 1.0); k0, k1 = int(a0 * m), int(a1 * m)
            if k1 - k0 > 3:
                cur.append(P[k0:k1] + r.normal(0, 0.5 * s, 2))
        strands(c, cur, rgb, a, w * max(0.7, s ** 0.6))
    ink(c, O, 2.6 * s ** 0.7, (16, 10, 12), 0.8, seed); ink(c, I, 2.0 * s ** 0.7, (16, 10, 12), 0.75, seed + 1)


def head(c, s, yaw=0.35, pitch=0.0, op=1.0, look=(0, 0), brow=0.6, smile=-0.4, mouth_open=0.0, eye_smile=0.0, seed=5, detail=1.0, wind=0.0, blush=1.0, freckles=True, ear=True):
    """Head in local px, face centre at the origin, face half-width = 100*s. yaw -1..1 (right positive)."""
    r = rng(seed, 11); S = lambda P: np.asarray(P, float) * s; yw = yaw; ay = abs(yaw); sg = 1 if yaw >= 0 else -1
    F = lambda pts: S([(px * sg, py) for px, py in pts])              # shapes are drawn facing right, mirrored for left
    pd = pitch * 16
    # back of the skull
    back = F([(-20 - 28 * ay, -150), (62, -140), (112 - 6 * ay, -78), (114 - 14 * ay, 0), (86, 60), (0, 96), (-88 - 12 * ay, 78), (-124 - 18 * ay, 6), (-120 - 20 * ay, -80)])
    c.drawPath(blob(back, 8), skia.Paint(AntiAlias=True, Color=col(HAIR)))
    bI = resample_n(smooth(F([(-70, -60), (-84, 20), (-70, 66), (-30, 92), (40, 96)]), False, 8), 30); bO = resample_n(smooth(F([(-118 - 18 * ay, -60), (-126 - 18 * ay, 8), (-104 - 12 * ay, 66), (-64, 92), (0, 98)]), False, 8), 30)
    strand_panel(c, bI, bO, s, seed + 25, int(110 * detail))
    # ear
    if ear:
        ex = -97 + 26 * ay
        fill(c, smooth(F([(ex + 10, -16), (ex - 10, -20), (ex - 19, 0), (ex - 12, 22), (ex + 2, 36), (ex + 12, 26)]), True, 6), mix(SKIN, BLUSH, 0.30), seed + 1, line=2.0 * s ** 0.7, tooth=0.3, dry=0.1, line_rgb=(120, 50, 44))
        ink(c, smooth(F([(ex + 4, -8), (ex - 9, -6), (ex - 9, 10), (ex, 20)]), False, 6), 1.8 * s, (150, 56, 48), 0.7, seed)
    # face
    fc = smooth(F([(0, -122), (60, -112), (94 - 2 * ay, -62), (97 - 7 * ay, -16), (92 + 3 * ay, 26), (76 + 10 * ay, 66), (44 + 22 * ay, 102), (10 + 34 * ay, 118), (-22 + 26 * ay, 112), (-62 + 10 * ay, 86), (-90 + 4 * ay, 44), (-100 + 2 * ay, -8), (-94, -64), (-58, -112)]), True, 10)
    lon = lambda l: 100 * math.sin(l + ay * 0.62)
    fs = lambda l: max(0.35, math.cos(l + ay * 0.62)) ** 0.75

    def flush(cc):
        for l in (-0.62, 0.62):
            x = lon(l) * sg * s; f = fs(l)
            soft(cc, x, (40 + pd) * s, 50 * s * f, 40 * s, BLUSH, 0.62 * blush); soft(cc, x, (42 + pd) * s, 30 * s * f, 24 * s, (204, 40, 34), 0.34 * blush)
            m = int(130 * detail); q = r.normal(0, 1, (m, 2)) * [19 * s * f, 14 * s] + [x, (36 + pd) * s]
            lines(cc, q, q + 0.1, (182, 34, 30), 0.38 * blush, 1.9 * s ** 0.6)
            if freckles:
                q = r.normal(0, 1, (int(16 * detail), 2)) * [18 * s * f, 9 * s] + [x, (30 + pd) * s]; lines(cc, q, q + 0.1, (150, 54, 40), 0.65, 3.3 * s ** 0.8)
        soft(cc, 0, 118 * s, 90 * s, 34 * s, mix(SKIN, BLUSH, 0.5), 0.45)
        soft(cc, 0, -100 * s, 120 * s, 40 * s, (150, 84, 74), 0.45)
    fill(c, fc, SKIN, seed + 2, light=(255, 226, 202), dark=(204, 122, 100), tooth=0.42, dry=0.16, blotch=0.22, shade=0.42, shade_w=22 * s, line=2.4 * s ** 0.7, line_rgb=(116, 52, 46), extra=flush, hatch=int(60 * detail), hatch_len=12 * s)
    # nose: a small soft button with a flushed tip
    nx = (14 + 40 * ay) * sg * s; ny = (34 + pd * 1.2) * s
    soft(c, nx, ny, 17 * s, 15 * s, (200, 40, 34), 0.62)
    N = smooth(np.array([(nx - 7 * s * sg, ny - 27 * s), (nx + 4 * s * sg, ny - 11 * s), (nx + 11 * s * sg, ny + 1 * s), (nx + 5 * s * sg, ny + 9 * s), (nx - 8 * s * sg, ny + 8 * s)]), False, 8)
    ink(c, N[6:], 2.8 * s ** 0.85, (150, 38, 36), 0.85, seed + 3)
    c.drawCircle(nx + 2 * s * sg, ny - 4 * s, 3 * s, skia.Paint(AntiAlias=True, Color=col((255, 226, 208), 0.7)))
    # eyes and brows
    for l in (-0.45, 0.45):
        x = lon(l) * sg * s; f = fs(l); y = (2 + pd) * s
        eye(c, x, y, s, 47 * f, op, look, l > 0, seed + int(l * 100) + 60, eye_smile, detail)
        inner = -1 if l * sg > 0 else 1                               # +x direction towards the nose
        bw = 23 * f * s; by = y - (37 + 3 * (1 - op)) * s
        B = smooth([(x - inner * bw, by + brow * 8 * s), (x, by - (3 + 4 * (1 - abs(brow))) * s), (x + inner * bw, by - brow * 10 * s)], False, 8)
        ink(c, B, 5.4 * s, (44, 28, 28), 0.88, seed + 7 + int(l * 9), jit=0.5 * s)
    # mouth
    mx = (8 + 34 * ay) * sg * s; my = (70 + pd * 1.1) * s; mw = 15 * s * (1 + 0.5 * max(0, smile))
    if mouth_open > 0.05:
        o = mouth_open * 13 * s
        M = smooth([(mx - mw, my), (mx, my - o * 0.7), (mx + mw, my), (mx + mw * 0.5, my + o), (mx - mw * 0.5, my + o)], True, 7)
        c.drawPath(poly(M), skia.Paint(AntiAlias=True, Color=col((110, 20, 26)))); ink(c, M, 2.6 * s, (110, 24, 26), 0.9, seed, closed=True)
    else:
        d = smile * 9 * s
        M = smooth([(mx - mw, my - d * 0.75), (mx - mw * 0.35, my + d * 0.5), (mx + mw * 0.4, my + d * 0.5), (mx + mw, my - d * 0.85)], False, 8)
        ink(c, M, 4.6 * s, (150, 26, 28), 0.95, seed + 9, jit=0.2 * s)
        soft(c, mx, my + 11 * s, 11 * s, 5 * s, (190, 60, 56), 0.35)
    # front hair: centre parting, combed back over the ears
    px = 58 * ay
    nI = 40
    Il = resample_n(smooth(F([(px, -100), (px - 40, -92), (-50 + 14 * ay, -66), (-80 + 10 * ay, -26), (-92 + 14 * ay, 14), (-84 + 12 * ay, 66)]), False, 10), nI)
    Ol = resample_n(smooth(F([(px - 6, -146), (-34, -156), (-92 - 14 * ay, -126), (-126 - 18 * ay, -62), (-130 - 16 * ay, 0), (-100 - 10 * ay, 78)]), False, 10), nI)
    Ir = resample_n(smooth(F([(px, -100), (px + (30 - 12 * ay), -90), (80 + 2 * ay, -62), (95 - 5 * ay, -26), (98 - 9 * ay, 12)]), False, 10), nI)
    Or = resample_n(smooth(F([(px - 6, -146), (px + 34 - 10 * ay, -144), (104 - 4 * ay, -104), (118 - 12 * ay, -50), (112 - 14 * ay, 20)]), False, 10), nI)
    n = int(230 * detail)
    strand_panel(c, Ir, Or, s, seed + 21, int(n * 0.6)); strand_panel(c, Il, Ol, s, seed + 22, n)
    ink(c, smooth(F([(px - 6, -147), (px, -99)]), False, 6), 2.6 * s, (206, 150, 128), 0.8, seed + 1, taper=False)
    # flyaways and loose side locks
    cur, fine = [], []
    for i in range(int(20 * detail)):
        k = int(r.integers(2, nI - 4)); src = (Ol if r.random() < 0.62 else Or)[k]; a = math.atan2(src[1], src[0]) + r.normal(0, 0.45) - 0.5 * wind * (1 if src[1] < 0 else -1); L = r.uniform(16, 46) * s; q = 16
        th = a + np.linspace(0, r.normal(0, 1.7), q) + 0.35 * np.sin(np.linspace(0, r.uniform(2, 5), q)); X = src[0] + np.cumsum(np.cos(th)) * L / q - wind * np.linspace(0, 1, q) ** 1.5 * 34 * s; Y = src[1] + np.cumsum(np.sin(th)) * L / q
        fine.append(np.stack([X, Y], 1))
    strands(c, fine, HAIR, 0.8, 1.15 * s ** 0.6)
    for base, ln in ((Il[-3], 74), (Il[-6], 58), (Ir[-2], 60), (Ir[-5], 46)):
        for j in range(3):
            L = ln * r.uniform(0.7, 1.15) * s; q = 12; t = np.linspace(0, 1, q)
            cur.append(np.stack([base[0] + np.sin(t * 3 + r.uniform(0, 2)) * 7 * s * t - wind * t ** 1.4 * 48 * s + r.normal(0, 2 * s), base[1] + t * L * (1 - 0.35 * abs(wind))], 1))
    strands(c, cur, HAIR, 0.88, 1.5 * s ** 0.6)
    return dict(nape=S([(-92 * sg, 74)])[0])


def resample_n(P, n):
    d = np.hypot(*np.diff(P, axis=0).T); q = np.concatenate([[0], np.cumsum(d)]); t = np.linspace(0, q[-1], n)
    return np.stack([np.interp(t, q, P[:, 0]), np.interp(t, q, P[:, 1])], 1)


def cloth_ribbon(c, P, w0, w1, s, rgb=RIBBON, seed=3, gold=True, notch=True):
    """A flat satin ribbon along P, half-width w0 -> w1, with a gold-stamped border."""
    P = resample_n(P, 44); u = np.linspace(0, 1, 44); N = normals(P); w = lerp(w0, w1, u)
    A, B = P + N * w[:, None], P - N * w[:, None]
    tip = P[-1] + (P[-1] - P[-3]) / (np.hypot(*(P[-1] - P[-3])) + 1e-6) * w1 * (1.1 if notch else 0.1)
    Q = np.concatenate([A, [tip], B[::-1]])
    fill(c, Q, rgb, seed, light=(224, 92, 70), dark=(110, 16, 20), dry=0.35, tooth=0.4, shade=0.4, shade_w=max(3, w1 * 0.5), line=2.0 * s ** 0.6, line_rgb=(74, 12, 14))
    if gold:
        for sgn in (1, -1):
            ink(c, P[3:-1] + N[3:-1] * (w[3:-1, None] * 0.68 * sgn), 1.8 * s ** 0.7, GOLD, 0.75, seed + 4, taper=False)
        for k in range(8, 42, 7):
            x, y = P[k]; q = w[k] * 0.34
            a = math.atan2(*(P[k + 1] - P[k - 1])[::-1]); D = xf([(-q, 0), (0, -q), (q, 0), (0, q)], x, y, 1, math.degrees(a))
            c.drawPath(poly(D), skia.Paint(AntiAlias=True, Color=col(GOLD, 0.8)))


def braid(c, P, s, w=21, seed=9, tail=None, tail_w=(15, 25)):
    """A three-strand plait along P (nape -> tip); tail = curve(s) for the daenggi ribbon."""
    P = resample_n(np.asarray(P, float), 60); d = np.hypot(*np.diff(P, axis=0).T).sum(); step = w * s * 0.74; n = max(6, int(d / step))
    r = rng(seed)
    if tail is not None:
        for i, T in enumerate(tail):
            cloth_ribbon(c, np.asarray(T, float), tail_w[0] * s, tail_w[1] * s, s, seed=seed + i)
    c.drawPath(ribbon_path(P, np.linspace(w * s * 0.8, w * s * 0.5, 60)), skia.Paint(AntiAlias=True, Color=col((14, 10, 12))))
    T = np.gradient(P, axis=0)
    for i in range(n):
        u = i / max(1, n - 1); k = min(59, int(u * 59)); x, y = P[k]; a = math.degrees(math.atan2(T[k, 1], T[k, 0])); ww = w * s * lerp(1.0, 0.62, u); f = 1 if i % 2 else -1
        L = xf([(-0.7, -0.05), (-0.2, 0.62), (0.55, 0.92), (1.05, 0.50), (0.9, -0.12), (0.15, -0.42)], x, y, ww, 0) if 0 else None
        pts = np.array([(-0.7, -0.15), (-0.25, 0.62), (0.5, 0.95), (1.05, 0.55), (0.85, -0.10), (0.1, -0.36)]) * [1, f]
        Q = smooth(xf(pts, x, y, ww, a), True, 5)
        c.drawPath(poly(Q), skia.Paint(AntiAlias=True, Color=col(mix(HAIR, (52, 40, 42), r.random()))))
        cur = []
        for j in range(5):
            v = lerp(-0.1, 0.8, j / 4); cur.append(smooth(xf(np.array([(-0.55 + 0.1 * j, v * 0.35), (0.15, v * 0.9), (0.85, v * 0.55 + 0.1)]) * [1, f], x, y, ww, a), False, 4))
        strands(c, cur[:3], HAIR_L, 0.55, 1.4 * s ** 0.6); strands(c, cur[3:], (150, 112, 96), 0.40, 1.3 * s ** 0.6)
        ink(c, Q, 1.8 * s ** 0.6, (10, 6, 8), 0.8, seed + i, closed=True)
    # knot
    x, y = P[-1]; a = math.degrees(math.atan2(T[-1, 1], T[-1, 0]))
    if tail is not None:
        fill(c, smooth(xf([(-12, -15), (12, -17), (14, 0), (12, 17), (-12, 15), (-14, 0)], x, y, s, a), True, 5), RIBBON, seed + 5, line=1.8 * s ** 0.6, light=(224, 92, 70), dark=(110, 16, 20))


def hand(c, x, y, ang, s, pose="open", flip=1, seed=2):
    """Small stylised hand; wrist at (x,y), fingers towards ang (degrees)."""
    c.save(); c.translate(x, y); c.rotate(ang)
    c.scale(1, flip)
    sk = mix(SKIN, BLUSH, 0.12)
    if pose == "open":
        F = [(34, -17, -26, 28), (41, -6, -8, 33), (41, 6, 8, 31), (35, 16, 24, 25), (12, -21, -66, 25)]
    elif pose == "grip":
        F = [(34, -14, 10, 17), (38, -4, 14, 18), (37, 6, 18, 17), (32, 14, 24, 14), (14, -19, -30, 22)]
    else:
        F = [(34, -13, -6, 25), (40, -4, 0, 28), (39, 5, 6, 26), (33, 13, 12, 20), (12, -19, -44, 21)]
    palm = smooth(np.array([(-8, -13), (12, -20), (35, -18), (43, 0), (35, 18), (12, 17), (-8, 12)]) * s, True, 6)
    for fx, fy, a, L in F:
        P = smooth(xf([(-8, 0), (L * 0.45, 0.5), (L, 0)], 0, 0, s, a) + np.array([fx * 0.86, fy * 0.9]) * s, False, 6)
        w = np.linspace(6.6, 4.4, len(P)) * s; N = normals(P); tip = P[-1] + (P[-1] - P[-2]) / np.hypot(*(P[-1] - P[-2])) * 4.4 * s
        Q = np.concatenate([P + N * w[:, None], [tip], (P - N * w[:, None])[::-1]])
        fill(c, Q, sk, seed, dark=(196, 96, 80), line=1.7 * s ** 0.6, line_rgb=(120, 48, 42), dry=0.1, tooth=0.3, shade=0.3)
        soft(c, *(P[-1]), 8 * s, 8 * s, (206, 44, 40), 0.55)
    fill(c, palm, sk, seed + 1, dark=(196, 96, 80), line=0, dry=0.1, tooth=0.3, shade=0.15)
    ink(c, palm[-14:], 1.7 * s ** 0.6, (120, 48, 42), 0.7, seed); ink(c, palm[:16], 1.7 * s ** 0.6, (120, 48, 42), 0.7, seed + 1)
    c.restore()


def sleeve(c, A, E, B, s, seed=4, w=(40, 60, 33), rgb=JADE, hand_pose="open", hand_flip=1, bulge=1, hand_ang=None, cuff=True, hs=1.0):
    """A jeogori sleeve from shoulder A via elbow E to wrist B, with the curved underside (baerae)."""
    A, E, B = (np.asarray(p, float) for p in (A, E, B))
    P = resample_n(smooth([A, (A + E) / 2 + (E - (A + B) / 2) * 0.12, E, (E + B) / 2 + (E - (A + B) / 2) * 0.12, B], False, 10), 40); N = normals(P); u = np.linspace(0, 1, 40)
    up = np.interp(u, [0, 0.5, 1], [w[0], (w[0] + w[2]) / 2 * 1.02, w[2]]) * s; lo = np.interp(u, [0, 0.25, 0.6, 0.85, 1], [w[0], w[0] * 1.15, w[1], w[1] * 0.80, w[2]]) * s
    a, b = (up, lo) if bulge > 0 else (lo, up)
    d = P[-1] - P[-4]; ang = math.degrees(math.atan2(d[1], d[0])) if hand_ang is None else hand_ang
    if hand_pose:
        hand(c, *(P[-1] + d / (np.hypot(*d) + 1e-6) * 2 * s), ang, s * 1.02 * hs, hand_pose, hand_flip, seed)
    d0 = (P[0] - P[2]) / (np.hypot(*(P[0] - P[2])) + 1e-6); th = np.linspace(0, np.pi, 9)[1:-1]
    cap = np.array([P[0] + N[0] * lerp(b[0], -a[0], (1 - math.cos(q)) / 2) + d0 * math.sin(q) * w[0] * 0.55 * s for q in th])
    Q = np.concatenate([P + N * a[:, None] * -1, (P + N * b[:, None])[::-1], cap])

    def folds(cc):
        r = rng(seed, 6); cur = []
        for k in range(9):
            i = int(r.integers(6, 32)); v = r.uniform(-0.9, 0.9); q = P[i] + N[i] * v * lo[i]; e = P[min(39, i + int(r.integers(4, 9)))] + N[i] * (v * 0.6) * lo[i]
            cur.append(smooth([q, (q + e) / 2 + N[i] * 5 * s, e], False, 5))
        strands(cc, cur[:5], JADE_D, 0.5, 2.0 * s ** 0.6); strands(cc, cur[5:], (176, 204, 184), 0.55, 1.8 * s ** 0.6)
    fill(c, Q, rgb, seed, light=(170, 200, 178), dark=(62, 92, 86), weave=0.18, hatch=70, hatch_dir=ang + 80, hatch_len=16 * s, line=2.6 * s ** 0.6, line_rgb=(36, 52, 50), shade=0.45, shade_w=20 * s, extra=folds)
    if cuff:
        i = 34; Q = np.concatenate([(P - N * a[:, None])[i:], (P + N * b[:, None])[i:][::-1]])
        fill(c, Q, WHITE, seed + 1, dark=(176, 160, 134), line=2.2 * s ** 0.6, line_rgb=(60, 50, 44), dry=0.2)
    return P[-1], ang


def goreum(c, x, y, s, sway=0.0, seed=8, L=(330, 270)):
    """The jeogori's two long ribbon ties and their bow loop."""
    for i, (ln, dx) in enumerate(((L[0], 14), (L[1], -12))):
        t = np.linspace(0, 1, 7); X = x + dx * s * t * 1.6 - sway * (t ** 1.5) * ln * 0.75 * s + np.sin(t * 5 + i) * 7 * s * t; Y = y + t * ln * s * (1 - 0.32 * abs(sway) * t)
        cloth_ribbon(c, smooth(np.stack([X, Y], 1), False, 6), 10 * s, 15 * s, s, seed=seed + i, gold=False, notch=False)
    lp = smooth(np.array([(0, -6), (-34, -26), (-66, -14), (-60, 10), (-26, 10)]) * s + [x, y], True, 7)
    fill(c, lp, RIBBON, seed + 3, light=(224, 92, 70), dark=(110, 16, 20), line=2.0 * s ** 0.6, line_rgb=(74, 12, 14))
    fill(c, smooth(np.array([(-13, -15), (13, -14), (13, 13), (-12, 14)]) * s + [x, y], True, 5), RIBBON, seed + 4, light=(224, 92, 70), dark=(110, 16, 20), line=2.0 * s ** 0.6, line_rgb=(74, 12, 14))


def skirt(c, s, L=700, w0=106, w1=330, sway=0.0, seed=12, y0=196, stain=0.0, hem=True):
    """High-waisted pleated chima, hung from under the jeogori."""
    n = 26; t = np.linspace(0, 1, n); prof = lerp(w0, w1, 1 - (1 - t) ** 1.8)
    Lx = -prof - sway * 60 * t; Rx = prof - sway * 60 * t; Y = y0 + t * L
    hemx = np.linspace(-1, 1, 25); hy = y0 + L + 16 * np.sqrt(np.clip(1 - hemx ** 2, 0, 1)) + 5 * np.sin(hemx * 21)
    Q = np.concatenate([np.stack([Lx, Y], 1), np.stack([hemx * w1 - sway * 60, hy], 1)[1:-1], np.stack([Rx, Y], 1)[::-1]]) * s
    r = rng(seed, 3)

    def pleats(cc):
        cur, cur2 = [], []
        for k in range(46):
            v = r.uniform(-0.97, 0.97); a = r.uniform(0, 0.12); b = r.uniform(0.45, 1.0); tt = np.linspace(a, b, 12)
            pr = np.interp(tt, t, prof); X = v * pr - sway * 60 * tt + np.sin(tt * 6 + k) * 3; (cur if k % 2 else cur2).append(np.stack([X, y0 + tt * L], 1) * s)
        strands(cc, cur, (150, 122, 88), 0.55, 2.2 * s ** 0.6); strands(cc, cur2, (250, 242, 220), 0.7, 2.6 * s ** 0.6)
        soft(cc, 0, (y0 + 10) * s, w0 * 1.5 * s, 50 * s, (120, 92, 74), 0.5)
        if stain:
            for _ in range(int(26 * stain)):
                soft(cc, r.uniform(-w1, w1) * s, (y0 + L * r.uniform(0.6, 1)) * s, r.uniform(10, 50) * s, r.uniform(8, 26) * s, (92, 66, 48), 0.25)
    fill(c, Q, IVORY, seed, light=(250, 242, 220), dark=(160, 130, 96), weave=0.16, hatch=170, hatch_dir=88, hatch_len=34 * s, line=2.8 * s ** 0.6, line_rgb=(70, 52, 42), shade=0.45, shade_w=34 * s, extra=pleats)


def torso(c, s, sway=0.0, seed=14, ties=True, lean=0.0):
    """Jeogori body: neck base at the origin."""
    B = smooth(np.array([(-40, -16), (-92, 14), (-128, 58), (-124, 140), (-116, 214), (0, 238), (116, 214), (124, 140), (128, 58), (92, 14), (40, -16)]) * s, True, 7)
    nk = smooth(np.array([(-33, -62), (33, -62), (36, 12), (6, 52), (-36, 14)]) * s, True, 5)
    fill(c, B, JADE, seed, light=(170, 200, 178), dark=(62, 92, 86), weave=0.18, hatch=130, hatch_dir=84, hatch_len=22 * s, line=2.6 * s ** 0.6, line_rgb=(36, 52, 50), shade=0.45, shade_w=26 * s)
    fill(c, nk, mix(SKIN, BLUSH, 0.16), seed + 1, dark=(190, 96, 80), line=2 * s ** 0.6, line_rgb=(116, 52, 46), shade=0.5, dry=0.1)
    for pts, rgb, sd in (([(-44, -26), (-30, -30), (30, 74), (14, 214), (-20, 214), (-2, 84)], JADE_D, 2), ([(44, -26), (30, -30), (-4, 40), (16, 80), (30, 72)], JADE_D, 3)):
        fill(c, np.array(pts, float) * s, rgb, seed + sd, dark=(34, 60, 56), line=2.2 * s ** 0.6, line_rgb=(28, 44, 42), dry=0.3)
    for pts, sd in (([(-42, -34), (-31, -37), (20, 62), (10, 68)], 5), ([(42, -34), (31, -37), (-2, 28), (8, 46)], 6)):
        fill(c, np.array(pts, float) * s, WHITE, seed + sd, dark=(180, 168, 148), line=1.7 * s ** 0.6, line_rgb=(80, 66, 58), dry=0.1)
    if ties:
        goreum(c, 34 * s, 128 * s, s, sway, seed + 8)


def chain(x, y, angs, L, n=12):
    """Curve from (x,y) following direction angles (degrees, interpolated), total length L."""
    t = np.linspace(0, 1, n * 3); a = np.radians(np.interp(t, np.linspace(0, 1, len(angs)), angs)); d = L / (n * 3)
    return np.stack([x + np.cumsum(np.cos(a)) * d, y + np.cumsum(np.sin(a)) * d], 1)


def braid_and_ribbon(c, x, y, s, angs, L=300, tail=(230, 200), tangs=None, seed=9, w=21, tw=(15, 25)):
    P = chain(x, y, angs, L * s); a = angs[-1]; tangs = tangs or [(a, a + 6, a - 6), (a, a - 10, a + 8)]
    T = [chain(*P[-1], ta, ln * s) for ta, ln in zip(tangs, tail)]
    braid(c, P, s, w, seed, T, tw)


def front(c, x, y, s, yaw=0.4, tilt=0, pitch=0, op=1.0, look=(0, 0), brow=0.6, smile=-0.4, mouth_open=0.0, eye_smile=0.0, arms="down", braid_angs=(150, 110, 95, 92), braid_len=330, tangs=None,
          sway=0.0, lean=0, skirt_sway=0.0, wind=0.0, seed=5, detail=1.0, armpts=None, blush=1.0, stain=0.0, tail=(240, 205)):
    """Standing figure seen from the front; (x,y) = base of the neck on screen."""
    c.save(); c.translate(x, y); c.rotate(lean)
    hx, hy = (6 * yaw) * s, -112 * s; sg = 1 if yaw >= 0 else -1
    # braid falls behind the shoulder
    a = math.radians(tilt); nx, ny = -80 * sg * s, 84 * s; bx = hx + nx * math.cos(a) - ny * math.sin(a); by = hy + nx * math.sin(a) + ny * math.cos(a)
    braid_and_ribbon(c, bx, by, s, list(braid_angs), braid_len, tail, tangs, seed)
    skirt(c, s, sway=skirt_sway, stain=stain)
    A = armpts or dict(down=(((-92, 62), (-142, 210), (-112, 350)), ((92, 62), (142, 210), (112, 350)))).get(arms)
    behind = armpts is None
    torso(c, s, sway, seed + 9, ties=False)
    if behind and A:
        for i, (p, e, w_) in enumerate(A):
            sleeve(c, np.array(p) * s, np.array(e) * s, np.array(w_) * s, s, seed + 31 + i, w=(46, 60, 34), hand_pose="rest", bulge=-1 if i == 0 else 1, hand_flip=1 if i else -1)
    goreum(c, 34 * s, 128 * s, s, sway, seed + 17)
    c.save(); c.translate(hx, hy); c.rotate(tilt)
    head(c, s, yaw, pitch, op, look, brow, smile, mouth_open, eye_smile, seed, detail, wind, blush); c.restore()
    if not behind:
        for i, (p, e, w_, *o) in enumerate(A):
            sleeve(c, np.array(p) * s, np.array(e) * s, np.array(w_) * s, s, seed + 31 + i, hand_pose=o[0] if o else "open", bulge=(1 if i else -1) * (o[1] if len(o) > 1 else 1), hand_flip=1 if i else -1)
    c.restore()


def shoe(c, x, y, s, ang=0, seed=3, flip=1, up=150, leg=True):
    """Side view of a foot: white beoseon sock in an embroidered silk shoe (kkotsin); (x,y) = heel on the ground."""
    c.save(); c.translate(x, y); c.rotate(ang); c.scale(flip, 1); S = lambda p: smooth(np.array(p, float) * s, True, 7)
    if leg:
        fill(c, S([(6, -30), (2, -90), (-2, -up), (58, -up), (62, -96), (92, -62), (150, -34), (150, -14), (20, -10)]), WHITE, seed, dark=(176, 160, 134), hatch=60, hatch_dir=84, hatch_len=26 * s, line=2.6 * s ** 0.6, line_rgb=(70, 56, 50), shade=0.4)
        ink(c, smooth(np.array([(34, -up + 6), (40, -96), (74, -58), (120, -38)]) * s, False, 8), 2 * s ** 0.6, (150, 130, 108), 0.7, seed)
    Q = S([(-4, -6), (-6, -40), (12, -56), (44, -36), (92, -28), (142, -40), (170, -58), (190, -70), (198, -58), (186, -30), (166, -8), (80, 2)])

    def flowers(cc):
        for fx, fy, q in ((150, -26, 10), (20, -28, 9), (110, -14, 6)):
            for k in range(5):
                a = k * 1.257; cc.drawCircle((fx + math.cos(a) * q * 0.7) * s, (fy + math.sin(a) * q * 0.7) * s, q * 0.55 * s, skia.Paint(AntiAlias=True, Color=col((232, 132, 140))))
            cc.drawCircle(fx * s, fy * s, q * 0.36 * s, skia.Paint(AntiAlias=True, Color=col(GOLD)))
    fill(c, Q, (176, 52, 44), seed + 1, light=(220, 104, 80), dark=(88, 18, 24), line=2.8 * s ** 0.6, line_rgb=(60, 14, 18), extra=flowers, shade=0.4)
    ink(c, smooth(np.array([(-6, -40), (12, -55), (44, -35), (92, -27), (142, -39), (190, -69)]) * s, False, 8), 5 * s ** 0.8, (84, 140, 122), 0.95, seed, taper=False)
    ink(c, smooth(np.array([(-6, -4), (80, 5), (166, -5), (192, -40)]) * s, False, 8), 6 * s ** 0.8, (70, 40, 34), 0.95, seed + 1, taper=False); c.restore()


def hem(c, x, y, s, w=300, top=-900, sway=0.0, seed=6, stain=0.4):
    """Lower part of the skirt hanging into frame; (x,y) = hem centre."""
    X = np.linspace(-1, 1, 27); hy = 14 * np.sin(X * 17 + 1) + 20 * (1 - X ** 2); Q = np.concatenate([np.stack([X * w + sway * 30, hy], 1), [(w * 0.72, top), (-w * 0.72, top)]]) * s; r = rng(seed, 3)
    c.save(); c.translate(x, y)
    # the dark inside of the hem
    c.drawPath(poly(np.concatenate([np.stack([X * w * 0.97 + sway * 30, hy + 2], 1), np.stack([X[::-1] * w * 0.9 + sway * 30, hy[::-1] + 26 * (1 - X ** 2)], 1)]) * s), skia.Paint(AntiAlias=True, Color=col((96, 74, 62))))

    def pleats(cc):
        cur = [np.stack([np.linspace(v * w + sway * 30, v * w * 0.8, 12) + 4 * np.sin(np.linspace(0, 5, 12) + v * 9), np.linspace(10, top * r.uniform(0.4, 1), 12)], 1) * s for v in r.uniform(-0.97, 0.97, 44)]
        strands(cc, cur[:22], (150, 122, 88), 0.55, 2.6 * s ** 0.6); strands(cc, cur[22:], (250, 242, 220), 0.7, 3.0 * s ** 0.6)
        for _ in range(int(20 * stain)):
            soft(cc, r.uniform(-w, w) * s, r.uniform(-120, 10) * s, r.uniform(20, 70) * s, r.uniform(10, 34) * s, (92, 66, 48), 0.28)
    fill(c, Q, IVORY, seed, light=(250, 242, 220), dark=(160, 130, 96), weave=0.16, hatch=220, hatch_dir=88, hatch_len=40 * s, line=3 * s ** 0.6, line_rgb=(70, 52, 42), extra=pleats, shade=0.4, shade_w=40 * s); c.restore()


def side_pose(c, x, y, s, lean=22, hand1=(230, -130), hand2=(215, -120), yaw=0.72, tilt=14, pitch=0.5, op=1.0, look=(0.5, 0.6), brow=0.6, smile=-0.4, eye_smile=0.0, seed=5, braid_angs=(120, 100, 95), sway=0.0, detail=1.0, hold=None, cover=False, blush=1.0,
              grip="rest", tail=(170, 140), tangs=None, stain=0.6, hand_ang=None, wind=0.0, blen=250):
    """Kneeling, facing right. (x,y) = where the knees meet the ground, under the waist."""
    c.save(); c.translate(x, y); a = math.radians(lean); wx, wy = -40, -170; ux, uy = math.sin(a), -math.cos(a); nx, ny = wx + ux * 215, wy + uy * 215; r = rng(seed, 9)
    A = np.array([nx - ux * 62 - uy * 6, ny - uy * 62 + ux * 6])

    def arm(h, sd, off, w=(44, 60, 34)):
        B = np.array(h, float); S0 = A + off; d = B - S0; L = np.hypot(*d); n = np.array([-d[1], d[0]]) / max(L, 1); E = S0 + d * 0.5 + (n * max(0.0, 300 - L) * 0.42 if n[1] > 0 else -n * max(0.0, 300 - L) * 0.42); sleeve(c, S0 * s, E * s, B * s, s, sd, w=w, hand_pose=grip, bulge=1, hand_flip=1, hand_ang=hand_ang)
    if not cover:
        arm(hand2, seed + 41, np.array([14, -6]))
        if hold: hold(c)
    # skirt: a big puffed dome
    Q = smooth(np.array([(wx - 62, wy - 6), (wx - 150, wy + 34), (-292, -64), (-318, -10), (-180, 14), (0, 18), (190, 12), (262, -14), (226, -86), (120, -142), (wx + 70, wy + 2)]) * s, True, 8)

    def folds(cc):
        cur = []
        for k in range(40):
            v = r.uniform(-1, 1); e = (v * 285 - 20, r.uniform(-20, 12)); m_ = (wx + v * 150, wy + 60 + 30 * abs(v)); cur.append(smooth(np.array([(wx + v * 52, wy + 6), m_, e]) * s, False, 8)[: int(r.uniform(12, 17))])
        strands(cc, cur[:20], (150, 122, 88), 0.6, 2.4 * s ** 0.6); strands(cc, cur[20:], (250, 242, 220), 0.7, 2.6 * s ** 0.6)
        for _ in range(int(18 * stain)):
            soft(cc, r.uniform(-280, 240) * s, r.uniform(-60, 10) * s, r.uniform(16, 56) * s, r.uniform(8, 24) * s, (92, 66, 48), 0.28)
    fill(c, Q, IVORY, seed + 3, light=(250, 242, 220), dark=(160, 130, 96), weave=0.16, hatch=150, hatch_dir=70, hatch_len=30 * s, line=2.8 * s ** 0.6, line_rgb=(70, 52, 42), extra=folds, shade=0.45, shade_w=32 * s)
    # torso along the leaning axis
    T = lambda u, v: (wx + ux * u - uy * v, wy + uy * u + ux * v)     # u up the spine, v towards the front
    B = smooth(np.array([T(-14, -74), T(60, -100), T(150, -96), T(212, -44), T(222, 10), T(196, 46), T(130, 74), T(50, 70), T(-10, 72)]) * s, True, 8)
    fill(c, B, JADE, seed + 9, light=(170, 200, 178), dark=(62, 92, 86), weave=0.18, hatch=120, hatch_dir=80 + lean, hatch_len=22 * s, line=2.6 * s ** 0.6, line_rgb=(36, 52, 50), shade=0.45, shade_w=26 * s)
    fill(c, smooth(np.array([T(262, -20), T(262, 34), T(206, 46), T(190, -20)]) * s, True, 5), mix(SKIN, BLUSH, 0.16), seed + 1, dark=(190, 96, 80), line=0, shade=0.5, dry=0.1)
    fill(c, np.array([T(236, -36), T(240, -22), T(190, 40), T(90, 82), T(84, 62), T(176, 16)]) * s, JADE_D, seed + 2, dark=(34, 60, 56), line=2.2 * s ** 0.6, line_rgb=(28, 44, 42)); fill(c, np.array([T(240, -30), T(243, -20), T(196, 42), T(186, 34)]) * s, WHITE, seed + 4, dark=(180, 168, 148), line=1.6 * s ** 0.6, line_rgb=(80, 66, 58), dry=0.1)
    kx, ky = T(120, 68); c.save(); goreum(c, kx * s, ky * s, s * 0.9, sway, seed + 17, (190, 150)); c.restore()
    hx, hy = T(312, 34 + 10 * pitch); ta = math.radians(tilt); bx, by = hx + (-88 * math.cos(ta) - 74 * math.sin(ta)), hy + (-88 * math.sin(ta) + 74 * math.cos(ta))
    c.save(); c.translate(hx * s, hy * s); c.rotate(tilt); head(c, s, yaw, pitch, op, look, brow, smile, 0.0, eye_smile, seed, detail, wind, blush); c.restore()
    braid_and_ribbon(c, bx * s, by * s, s, list(braid_angs), blen, tail, tangs, seed)
    if cover:                                                        # arms thrown over the head
        for i, (e, h) in enumerate((((hx - 130, hy - 60), (hx + 26, hy - 128)), ((hx + 40, hy + 120), (hx + 84, hy - 76)))):
            sleeve(c, (A + [i * 10, 0]) * s, np.array(e) * s, np.array(h) * s, s, seed + 51 + i, w=(46, 62, 35), hand_pose="rest", bulge=-1 if i == 0 else 1, hand_flip=1 if i else -1, hand_ang=[20, -150][i])
    else:
        if hold is None: pass
        arm(hand1, seed + 43, np.array([0, 0]))
    c.restore()


def tiny(c, x, y, s, phase=0.0, lean=8, arms="up", flip=1, seed=4, wind=1.0, still=False):
    """Small whole figure for the long shots; (x,y) = feet, height about 100*s px."""
    c.save(); c.translate(x, y); c.scale(flip * s, s); c.rotate(lean); L = skia.Paint(AntiAlias=True, Color=col((52, 34, 32)), StrokeWidth=3.4, Style=skia.Paint.kStroke_Style, StrokeCap=skia.Paint.kRound_Cap)
    st = 0 if still else math.sin(phase); w2 = 0 if still else math.sin(phase + 0.8)
    for sg in (-1, 1):
        fx = sg * st * 15; fy = -max(0, sg * math.cos(phase)) * 9 * (0 if still else 1); c.drawLine(sg * 3, -24, fx, fy - 3, L); c.drawOval(skia.Rect.MakeXYWH(fx - 4, fy - 5, 13, 6), skia.Paint(AntiAlias=True, Color=col((176, 52, 44))))
    # ribbon and braid streaming behind
    t = np.linspace(0, 1, 26); X = -10 - t * 58 * wind; Y = -76 + t * (54 * (1 - wind)) + np.sin(t * 6.5 + phase * 1.3) * 6 * t + t * 8; P = np.stack([X, Y], 1); c.drawPath(ribbon_path(P[:12], np.linspace(3.4, 2.4, 12)), skia.Paint(AntiAlias=True, Color=col(HAIR))); c.drawPath(ribbon_path(P[10:], np.linspace(3.2, 6.0, 16)), skia.Paint(AntiAlias=True, Color=col((204, 50, 36))))
    ink(c, P[10:] - [0, 4], 1.0, (92, 14, 16), 0.7, seed)
    sk = smooth([(-10, -52), (-20 - w2 * 5, -26), (-27 - w2 * 7, -10), (0, -6 + w2 * 2), (25 - w2 * 6, -11), (17, -30), (9, -52)], True, 6); fill(c, sk, IVORY, seed, dark=(150, 120, 88), line=1.5, hatch=22, hatch_dir=84, hatch_len=14, line_rgb=(60, 44, 38), shade=0.5)
    fill(c, smooth([(-11, -50), (-14, -64), (-8, -76), (7, -76), (13, -64), (11, -50)], True, 5), JADE, seed + 1, dark=(56, 86, 80), line=1.5, line_rgb=(32, 48, 46), shade=0.4)
    if arms == "up": H = [((-9, -70), (-18, -90 + w2 * 5)), ((9, -70), (20, -92 - w2 * 5))]
    elif arms == "carry": H = [((-6, -68), (14, -62)), ((8, -68), (22, -63))]
    elif arms == "reach": H = [((-6, -70), (16, -84)), ((9, -70), (29, -80))]
    else: H = [((-9, -68), (-20, -50 + w2 * 5)), ((9, -68), (21, -54 - w2 * 5))]
    for (ax, ay), (bx, by) in H:
        c.drawPath(ribbon_path(np.stack([np.linspace(ax, bx, 8), np.linspace(ay, by, 8) + np.sin(np.linspace(0, 3.14, 8)) * 3], 1), np.linspace(5.0, 5.6, 8)), skia.Paint(AntiAlias=True, Color=col(mix(JADE, (40, 60, 56), 0.12)))); c.drawCircle(bx, by, 3.0, skia.Paint(AntiAlias=True, Color=col(mix(SKIN, BLUSH, 0.3))))
    ink(c, np.array([(-2, -66), (-4 - 6 * wind, -50), (-9 - 9 * wind, -38)]), 3.2, (204, 50, 36), 0.95, seed, step=2, taper=False)
    c.drawPath(blob([(-15, -86), (-10, -102), (4, -106), (15, -97), (15, -84), (6, -75), (-9, -76)], 6), skia.Paint(AntiAlias=True, Color=col(HAIR))); f = smooth([(-3, -95), (8, -97), (15, -90), (14, -82), (6, -76), (-3, -80)], True, 6); fill(c, f, SKIN, seed + 2, dark=(204, 122, 100), line=1.1, line_rgb=(116, 52, 46), shade=0.3)
    soft(c, 5, -84, 5, 4, (216, 60, 50), 0.8); c.drawCircle(6, -89, 1.3, skia.Paint(AntiAlias=True, Color=col(LINE))); c.drawCircle(12, -89, 1.2, skia.Paint(AntiAlias=True, Color=col(LINE))); c.restore()


def big_hand(c, x, y, s, ang=-90, flip=1, curl=0.0, seed=3, spread=1.0, back=False):
    """Large detailed hand; (x,y) wrist, fingers towards ang. curl 0 open .. 1 wrapped."""
    c.save(); c.translate(x, y); c.rotate(ang); c.scale(1, flip); sk = mix(SKIN, BLUSH, 0.10); dk = (200, 104, 86); lc = (122, 46, 40)
    F = [((66, -40), -17, 74, 12.0), ((78, -14), -5, 86, 12.5), ((76, 13), 7, 80, 12.0), ((64, 37), 21, 62, 10.5)]

    def finger(px, py, a, L, w, sd):
        q = 16; t = np.linspace(0, 1, q); L2 = L * (1 - 0.42 * curl); th = np.radians(a * spread) + curl * t * 0.5; P = np.stack([px + np.cumsum(np.cos(th)) * L2 / q, py + np.cumsum(np.sin(th)) * L2 / q], 1) * s; ww = (w * (1 - 0.30 * t ** 2) + 1.5 * np.sin(t * 9)) * s; N = normals(P); d = P[-1] - P[-2]; d /= np.hypot(*d)
        tip = [P[-1] + N[-1] * ww[-1] * math.cos(v) + d * ww[-1] * 1.25 * math.sin(v) for v in np.linspace(0, np.pi, 9)[1:-1]]; Q = np.concatenate([[P[0] - d * 16 * s + N[0] * ww[0]], P + N * ww[:, None], tip, (P - N * ww[:, None])[::-1], [P[0] - d * 16 * s - N[0] * ww[0]]])

        def red(cc): soft(cc, *P[-1], 26 * s, 24 * s, (206, 40, 38), 0.75); soft(cc, *P[q // 2], 13 * s, 11 * s, (214, 90, 74), 0.35)
        fill(c, Q, sk, sd, light=(255, 222, 198), dark=dk, line=2.4 * s ** 0.6, line_rgb=lc, dry=0.12, tooth=0.4, shade=0.35, shade_w=9 * s, extra=red)
        for k in ((5, 6), (10, 11)):
            i = k[0]; ink(c, np.array([P[i] + N[i] * ww[i] * 0.62, P[i] + d * 1.5 * s, P[i] - N[i] * ww[i] * 0.62]), 1.6 * s ** 0.6, (170, 72, 62), 0.6, sd + i, step=2)
        if back:
            i = 13; n_ = smooth(np.array([P[i] + N[i] * ww[i] * 0.55, P[i] + d * 13 * s + N[i] * ww[i] * 0.45, P[i] + d * 13 * s - N[i] * ww[i] * 0.45, P[i] - N[i] * ww[i] * 0.55]), True, 5); c.drawPath(poly(n_), skia.Paint(AntiAlias=True, Color=col((240, 150, 140), 0.9))); ink(c, n_, 1.4 * s ** 0.6, lc, 0.6, sd, closed=True)
    finger(26, -44, -50 + 20 * curl, 62, 13.5, seed + 8)
    for i, ((px, py), a, L, w) in enumerate(F): finger(px, py, a, L, w, seed + i)
    palm = smooth(np.array([(-30, -24), (4, -34), (34, -50), (74, -50), (88, -10), (82, 30), (66, 48), (24, 40), (-30, 26)]) * s, True, 8)

    def lines_(cc):
        soft(cc, 40 * s, -26 * s, 30 * s, 22 * s, (222, 96, 82), 0.4); soft(cc, 50 * s, 26 * s, 26 * s, 18 * s, (222, 96, 82), 0.35)
        if not back:
            for P in ([(30, -44), (48, -14), (46, 22), (30, 38)], [(80, -26), (62, -2), (64, 24)], [(76, 8), (60, 20), (56, 42)]): ink(cc, smooth(np.array(P, float) * s, False, 8), 2.0 * s ** 0.6, (176, 78, 66), 0.55, seed)
        else:
            for yy in (-26, -4, 18): ink(cc, smooth(np.array([(20, yy * 0.6), (48, yy * 0.85), (72, yy)], float) * s, False, 6), 1.8 * s ** 0.6, (196, 110, 92), 0.45, seed + yy)
    fill(c, palm, sk, seed + 5, light=(255, 222, 198), dark=dk, line=0, dry=0.12, tooth=0.4, shade=0.2, extra=lines_); n = len(palm); ink(c, palm[int(n * .55):], 2.4 * s ** 0.6, lc, 0.7, seed); ink(c, palm[: int(n * .22)], 2.4 * s ** 0.6, lc, 0.7, seed)
    c.restore()


def forearm(c, A, B, s, seed=4, w=(74, 86, 62)):
    """Sleeve only, from A (off frame) to the wrist B, big scale."""
    A, B = np.array(A, float), np.array(B, float); sleeve(c, A, (A + B) / 2 + [0, 0], B, s, seed, w=w, hand_pose=None, bulge=1)
