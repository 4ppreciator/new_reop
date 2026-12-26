"""Korean countryside: celadon ridges, thatched village, pines, field, tall grass, sky."""
import functools

from kit import *

SKY_TOP, SKY_LOW = (228, 228, 212), (244, 238, 218)
FIELD = (126, 124, 56)
INKC = (30, 26, 24)


def sky(c, horizon, top=SKY_TOP, low=SKY_LOW, x0=0, y0=0, w=W, seed=3, cloud=0.5):
    sh = skia.GradientShader.MakeLinear([skia.Point(0, y0), skia.Point(0, horizon)], [col(top), col(low)])
    r = skia.Rect.MakeLTRB(x0, y0, x0 + w, horizon + 60)
    c.drawRect(r, skia.Paint(Shader=sh))
    c.drawRect(r, tex_paint("cloud", mix(top, (150, 165, 160), 0.6), 0.22 * cloud, 1.6, 0, seed * 91, 40))
    c.drawRect(r, tex_paint("cloud", (255, 252, 240), 0.5 * cloud, 1.3, 0, seed * 37, 300))
    c.drawRect(r, tex_paint("tooth", mix(top, (120, 110, 90), 0.5), 0.10, 1.0))


def ridge(seed, n=240, rough=1.0):
    """0..1 ridge line: rounded overlapping Korean hills."""
    r = np.random.default_rng(seed); x = np.linspace(0, 1, n); y = np.zeros(n)
    for _ in range(9):
        cx, s, a = r.uniform(-0.1, 1.1), r.uniform(0.06, 0.2), r.uniform(0.35, 1.0)
        y = np.maximum(y, a * np.exp(-np.abs((x - cx) / s) ** 1.7))
    for k, a in ((14, 0.05), (40, 0.022), (110, 0.010)):
        y += rough * a * np.interp(x, np.linspace(0, 1, k), r.standard_normal(k))
    return x, y


def mountains(c, horizon, height, layers=4, x0=0, w=W, seed=11, haze=SKY_LOW, near=(98, 140, 120), far=(176, 200, 184), pines=True):
    for i in range(layers):
        u = i / max(1, layers - 1)
        x, y = ridge(seed + i * 17)
        hh = height * lerp(1.0, 0.42, u)
        X = x0 - 20 + x * (w + 40); Y = horizon - hh * (0.35 + 0.65 * y) + 4
        P = np.concatenate([np.stack([X, Y], 1), [[x0 + w + 20, horizon + 30], [x0 - 20, horizon + 30]]])
        base = mix(far, near, u ** 1.1)
        path = poly(P)
        c.save(); c.clipPath(path, skia.ClipOp.kIntersect, True)
        r = skia.Rect.MakeLTRB(x0 - 20, horizon - height * 1.5, x0 + w + 20, horizon + 30)
        c.drawRect(r, skia.Paint(Color=col(base)))
        c.drawRect(r, tex_paint("blotch", mix(base, (40, 80, 80), 0.5), 0.45, 0.35, 10, seed * 31 + i * 99, 0))
        c.drawRect(r, tex_paint("dry", mix(base, (255, 255, 240), 0.55), 0.38, 0.4, 62 + i * 13, i * 77, 0))
        c.drawRect(r, tex_paint("tooth", mix(base, (30, 60, 60), 0.6), 0.35, 0.8, 0, i * 50, 0))
        sh = skia.GradientShader.MakeLinear([skia.Point(0, horizon - hh * 0.62), skia.Point(0, horizon + 4)], [col(haze, 0), col(haze, lerp(0.75, 0.35, u))])
        c.drawRect(r, skia.Paint(Shader=sh))
        c.restore()
        ink(c, np.stack([X, Y], 1), 1.6, mix(base, (40, 70, 70), 0.45), 0.5, seed + i, breaks=0.4)
        if pines and i >= layers - 2:                     # tiny pines riding the ridge
            rr = rng(seed, i)
            for k in rr.choice(len(X), 26, replace=False):
                h = height * rr.uniform(0.05, 0.10)
                pine(c, X[k], Y[k] + 2, h, mix(base, (28, 62, 56), 0.5), seed=int(k), far=True)


def pine(c, x, y, h, rgb=(44, 72, 58), seed=1, far=False, lean=None):
    """Korean red pine: a bent trunk with flat cloud-like needle pads."""
    r = rng(seed, 5); ln = lean if lean is not None else r.uniform(-0.25, 0.25)
    T = smooth([(x, y), (x + ln * h * 0.35, y - h * 0.4), (x + ln * h * 0.15 + h * 0.08, y - h * 0.7), (x + ln * h * 0.5, y - h)], False, 8)
    trunk = mix(rgb, (128, 72, 52), 0.0 if far else 0.8)
    c.drawPath(ribbon_path(T, np.linspace(h * 0.04, h * 0.014, len(T))), skia.Paint(AntiAlias=True, Color=col(trunk)))
    pads = [(0.0, 1.0, 0.30), (-0.22, 0.80, 0.24), (0.26, 0.74, 0.27), (-0.12, 0.60, 0.17), (0.2, 0.52, 0.14)]
    for dx, dy, s in pads:
        px = x + ln * h * dy * 0.5 + dx * h; py = y - h * dy
        P = smooth([(px - s * h, py + s * h * 0.12), (px - s * h * 0.55, py - s * h * 0.28), (px, py - s * h * 0.42), (px + s * h * 0.6, py - s * h * 0.22), (px + s * h, py + s * h * 0.14), (px, py + s * h * 0.2)], True, 6)
        if far:
            c.drawPath(poly(P), skia.Paint(AntiAlias=True, Color=col(rgb)))
        else:
            fill(c, P, rgb, seed=seed * 3 + int(dy * 10), hatch=int(h * 0.7), hatch_dir=-70, hatch_len=h * 0.07, line=1.2, shade=0.35, tooth=0.5)


def choga(c, x, y, s, seed=1, smoke=False):
    """Thatched-roof house, s = width in px."""
    wall = smooth([(x - s * 0.36, y - s * 0.24), (x + s * 0.36, y - s * 0.24), (x + s * 0.35, y), (x - s * 0.35, y)], True, 1, 0.0)
    fill(c, np.array([(x - s * 0.36, y - s * 0.24), (x + s * 0.36, y - s * 0.24), (x + s * 0.35, y), (x - s * 0.35, y)]), (206, 182, 140), seed, line=1.2, shade=0.4)
    for dx, w in ((-0.2, 0.10), (0.02, 0.13), (0.22, 0.09)):
        fill(c, np.array([(x + dx * s - w * s / 2, y - s * 0.19), (x + dx * s + w * s / 2, y - s * 0.19), (x + dx * s + w * s / 2, y - 1), (x + dx * s - w * s / 2, y - 1)]), (92, 70, 52), seed + 3, line=0.8, shade=0.2)
    R = smooth([(x - s * 0.5, y - s * 0.17), (x - s * 0.42, y - s * 0.36), (x - s * 0.2, y - s * 0.5), (x + s * 0.2, y - s * 0.51), (x + s * 0.42, y - s * 0.36), (x + s * 0.5, y - s * 0.17), (x, y - s * 0.215)], True, 6)
    fill(c, R, (190, 158, 92), seed + 1, hatch=int(s * 1.2), hatch_dir=88, hatch_len=s * 0.09, line=1.4, shade=0.45, side=(0.3, 0.8, 0.4))


def field(c, horizon, bottom=H, base=FIELD, x0=0, w=W, seed=7, flecks=2600, paddies=True, curve=0.0, sprigs=0.5):
    """Meadow and paddy in perspective, down from the horizon. curve bows the horizon for high views."""
    X = np.linspace(x0 - 10, x0 + w + 10, 80); u = (X - x0 - w * 0.55) / w
    Y = horizon + curve * u * u * 4 + np.interp(np.linspace(0, 1, 80), np.linspace(0, 1, 12), rng(seed).standard_normal(12)) * 2.5
    path = poly(np.concatenate([np.stack([X, Y], 1), [[x0 + w + 10, bottom + 10], [x0 - 10, bottom + 10]]]))
    r = rng(seed, 2)
    c.save(); c.clipPath(path, skia.ClipOp.kIntersect, True)
    R = skia.Rect.MakeLTRB(x0 - 10, horizon - 4, x0 + w + 10, bottom + 10)
    sh = skia.GradientShader.MakeLinear([skia.Point(0, horizon), skia.Point(0, bottom)], [col(mix(base, (178, 176, 104), 0.35)), col(base), col(mix(base, (70, 74, 36), 0.35))], [0, 0.35, 1])
    c.drawRect(R, skia.Paint(Shader=sh))
    c.drawRect(R, tex_paint("blotch", (78, 88, 40), 0.55, 0.9, 0, seed * 17, 0))
    c.drawRect(R, tex_paint("cloud", (166, 158, 74), 0.5, 1.1, 0, seed * 57, 80))
    c.drawRect(R, tex_paint("dry", (186, 178, 98), 0.32, 0.6, 4, 0, seed * 9))
    c.drawRect(R, tex_paint("dry", (70, 78, 34), 0.36, 0.55, -5, 99, seed * 9))
    if paddies:                                           # ridges between paddies
        D = bottom - horizon
        for k in range(7):
            yy = horizon + D * (0.035 + 0.55 * (k / 6) ** 2.1)
            wob = smooth([(x0 - 20, yy + r.uniform(-1, 1) * D * 0.012), (x0 + w * 0.3, yy + r.uniform(-1, 1) * D * 0.014), (x0 + w * 0.7, yy + r.uniform(-1, 1) * D * 0.014), (x0 + w + 20, yy + r.uniform(-1, 1) * D * 0.012)], False, 14)
            ink(c, wob, 1.5 + 5 * (k / 6), (86, 90, 42), 0.35, seed + k, breaks=0.25)
            ink(c, wob + [0, 2 + 3 * k / 6], 1 + 2.5 * (k / 6), (196, 188, 112), 0.35, seed + k + 9, breaks=0.4)
    n = flecks; v = r.random(n) ** 1.35; y = horizon + 4 + v * (bottom - horizon); x = r.uniform(x0, x0 + w, n)
    L = 2 + 15 * v; ang = np.radians(-68 + r.normal(0, 26, n))
    A = np.stack([x, y], 1); B = A + np.stack([np.cos(ang) * L, np.sin(ang) * L], 1); pick = r.random(n)
    for lo, hi, rgb, a in ((0, 0.40, (214, 204, 134), 0.55), (0.40, 0.72, (74, 82, 34), 0.5), (0.72, 0.9, (158, 160, 76), 0.6), (0.9, 1, (232, 224, 180), 0.6)):
        k = (pick >= lo) & (pick < hi)
        for q0, q1, wd in ((0, 0.3, 1.0), (0.3, 0.7, 1.6), (0.7, 1.01, 2.3)):
            kk = k & (v >= q0) & (v < q1); lines(c, A[kk], B[kk], rgb, a, wd)
    c.drawRect(R, tex_paint("tooth", (60, 60, 26), 0.28, 0.9))
    c.restore()
    if sprigs:
        for k in range(int(9 * sprigs)):
            sprig(c, r.uniform(x0, x0 + w), bottom - r.uniform(-10, 60), r.uniform(90, 190), seed + k)


def sprig(c, x, y, h, seed=1, rgb=(142, 86, 52), sway=0.0):
    """A reddish seed-head grass stem."""
    r = rng(seed, 3); l = r.uniform(-0.3, 0.3) + sway
    P = smooth([(x, y), (x + l * h * 0.3, y - h * 0.5), (x + l * h, y - h)], False, 10)
    ink(c, P, 2.4, rgb, 0.85, seed)
    n = 16; t = np.linspace(0.55, 1, n); idx = (t * (len(P) - 1)).astype(int); A = P[idx]
    s = np.where(np.arange(n) % 2, 1, -1); B = A + np.stack([s * h * 0.045, np.full(n, -h * 0.05)], 1)
    lines(c, A, B, rgb, 0.8, 2.4); lines(c, A, A * 0.4 + B * 0.6, (200, 150, 96), 0.6, 1.4)


def blades(c, y, h, n, x0=0, w=W, seed=1, cols=None, sway=0.0, width=5.5, spread=26):
    """A row of grass blades standing on line y."""
    r = rng(seed, 8); cols = cols or [(94, 104, 40), (120, 126, 52), (70, 82, 32), (150, 150, 74), (56, 66, 28)]
    x = r.uniform(x0 - 20, x0 + w + 20, n); hh = h * r.uniform(0.45, 1.1, n); ln = r.normal(0.02, 0.22, n) + sway
    yy = y + r.uniform(-spread, spread, n); k = r.integers(0, len(cols), n); wd = width * r.uniform(0.5, 1.2, n)
    order = np.argsort(yy)
    groups = np.array_split(order, max(1, n // 60))
    for g in groups:
        for ci in range(len(cols)):
            p = skia.Path()
            for i in g[k[g] == ci]:
                tx, ty = x[i] + ln[i] * hh[i], yy[i] - hh[i]; mx, my = x[i] + ln[i] * hh[i] * 0.28, yy[i] - hh[i] * 0.55; q = wd[i] / 2
                p.addPoly([skia.Point(*map(float, a)) for a in ((x[i] - q, yy[i]), (mx - q * 0.8, my), (tx, ty), (mx + q * 0.8, my), (x[i] + q, yy[i]))], True)
            c.drawPath(p, skia.Paint(AntiAlias=True, Color=col(cols[ci], 0.96)))
    A = np.stack([x, yy], 1); B = np.stack([x + ln * hh * 0.5, yy - hh * 0.75], 1); q = r.random(n) < 0.4
    lines(c, A[q], B[q], (190, 188, 110), 0.45, 1.2); lines(c, A[~q] + [wd[~q].mean() * 0.4, 0], B[~q], (42, 50, 20), 0.35, 1.2)


def jangseung(c, x, y, h, seed=1):
    """Village guardian post."""
    w = h * 0.13
    fill(c, smooth([(x - w, y), (x - w * 1.05, y - h * 0.6), (x - w * 0.8, y - h * 0.97), (x + w * 0.8, y - h), (x + w * 1.05, y - h * 0.6), (x + w, y)], True, 4, 0.3), (120, 84, 58), seed, line=1.5, hatch=60)
    for s in (-1, 1):
        c.drawCircle(x + s * w * 0.42, y - h * 0.76, w * 0.24, skia.Paint(AntiAlias=True, Color=col((236, 226, 200))))
        c.drawCircle(x + s * w * 0.42, y - h * 0.76, w * 0.10, skia.Paint(AntiAlias=True, Color=col(INKC)))
    ink(c, np.array([(x - w * 0.5, y - h * 0.60), (x, y - h * 0.585), (x + w * 0.5, y - h * 0.60)]), 3, (60, 30, 24), 0.9, seed, step=2)


def sotdae(c, x, y, h, seed=1, flip=1):
    """Tall pole with a carved duck on top."""
    ink(c, smooth([(x, y), (x + h * 0.01, y - h * 0.5), (x - h * 0.01, y - h)], False, 8), h * 0.022 + 1, (92, 70, 54), 0.95, seed, taper=False)
    P = xf([(-0.09, 0), (-0.02, -0.035), (0.05, -0.025), (0.075, -0.06), (0.11, -0.05), (0.075, -0.03), (0.06, 0.01), (0, 0.018)], x, y - h, h, 0, sx=h * flip)
    c.drawPath(blob(P, 5), skia.Paint(AntiAlias=True, Color=col((74, 56, 46))))


def village(c, horizon, x, s, seed=2):
    """A small hamlet sitting on the horizon line."""
    r = rng(seed)
    pine(c, x - s * 1.5, horizon + 2, s * 1.0, seed=seed + 1); pine(c, x + s * 1.55, horizon + 2, s * 1.2, seed=seed + 4, lean=-0.2)
    for dx, dy, k in ((-0.75, 0.0, 0.7), (0.7, 0.0, 0.75), (0.0, 0.10, 0.9)):
        choga(c, x + dx * s, horizon + dy * s + 3, s * k, seed + int(dx * 10) + 20)


def paper(c, a=1.0):
    """Hanji finish: long mulberry fibres and tooth over the whole frame."""
    r = np.random.default_rng(77); cur = []
    for _ in range(170):
        x, y, t, L = r.uniform(0, W), r.uniform(0, H), r.uniform(0, 6.28), r.uniform(20, 90)
        k = 7; th = t + np.cumsum(r.normal(0, 0.22, k)); cur.append(np.stack([x + np.cumsum(np.cos(th)) * L / k, y + np.cumsum(np.sin(th)) * L / k], 1))
    strands(c, cur[:85], (255, 250, 232), 0.20 * a, 1.0); strands(c, cur[85:], (90, 76, 56), 0.13 * a, 1.0)
