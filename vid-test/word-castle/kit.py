"""Drawing kit: pencil, dry brush and hanji textures on Skia paths. All shapes are 1080x1920 px units."""
import functools
import math
import pathlib

import numpy as np
import skia

W, H = 1080, 1920
HERE = pathlib.Path(__file__).resolve().parent
LIN = skia.SamplingOptions(skia.FilterMode.kLinear, skia.MipmapMode.kLinear)


def rng(*seed):
    return np.random.default_rng([int(abs(s) * 1000) % (2 ** 31) for s in seed])


def lerp(a, b, t):
    return a + (b - a) * t


def clamp(x, a=0.0, b=1.0):
    return a if x < a else b if x > b else x


def ease(x):
    x = clamp(x); return x * x * (3 - 2 * x)


def ease_out(x, p=3):
    return 1 - (1 - clamp(x)) ** p


def ease_in(x, p=2):
    return clamp(x) ** p


def ramp(t, a, b):
    return clamp((t - a) / (b - a)) if b != a else float(t >= a)


def mix(a, b, t):
    return tuple(lerp(x, y, t) for x, y in zip(a, b))


def col(rgb, a=1.0):
    return skia.Color(*(int(clamp(v, 0, 255)) for v in rgb), int(255 * clamp(a)))


# ------------------------------------------------------------------ tileable textures
def fft_noise(n, seed, power=1.0, ax=1.0, ay=1.0, lo=0.0):
    """Tileable noise with a 1/f^power spectrum; ax/ay stretch it into streaks. Returned as 0..1 (rank normalised)."""
    r = np.random.default_rng(seed)
    f = np.fft.rfft2(r.standard_normal((n, n)))
    fy = np.fft.fftfreq(n)[:, None] * n * ay
    fx = np.fft.rfftfreq(n)[None] * n * ax
    d = np.sqrt(fx * fx + fy * fy); d[0, 0] = 1
    a = d ** -power
    a[d < lo] = 0
    a[0, 0] = 0
    x = np.fft.irfft2(f * a, (n, n))
    x = (x - x.mean()) / x.std()
    from math import sqrt
    return (0.5 + 0.5 * np.tanh(x * 0.9)).astype(np.float32)


@functools.lru_cache(None)
def field(name):
    if name == "blotch":
        return fft_noise(1024, 1, 1.7, lo=2)
    if name == "cloud":
        return fft_noise(1024, 9, 2.1, ax=1.0, ay=2.6, lo=1)
    if name == "dry":                                   # dry-brush streaks along x
        a = fft_noise(1024, 2, 1.0, ax=6.0, ay=0.7, lo=12)
        b = fft_noise(1024, 3, 0.6, lo=60)
        return np.clip((a * 0.75 + b * 0.4 - 0.5) * 3.2, 0, 1)
    if name == "tooth":                                 # paper tooth picked up by a pencil
        a = fft_noise(1024, 4, 0.55, lo=90)
        return np.clip((a - 0.5) * 2.6, 0, 1)
    if name == "grain":
        return fft_noise(1024, 5, 0.25, lo=40)
    if name == "weave":
        y, x = np.mgrid[0:1024, 0:1024]
        w = 0.5 + 0.25 * np.sin(x * 2 * np.pi / 6) + 0.25 * np.sin(y * 2 * np.pi / 6)
        return np.clip(w * 0.6 + fft_noise(1024, 6, 0.7, lo=20) * 0.7 - 0.25, 0, 1).astype(np.float32)
    if name == "gap":                                   # opaque ink with scratchy gaps
        a = fft_noise(1024, 7, 0.95, ax=5.0, ay=0.8, lo=10)
        b = fft_noise(1024, 8, 0.6, lo=50)
        return 1 - np.clip((a * 0.7 + b * 0.5 - 0.80) * 6, 0, 1)
    raise KeyError(name)


@functools.lru_cache(None)
def tex(name):
    a = (np.clip(field(name), 0, 1) * 255).astype(np.uint8)
    im = np.zeros((*a.shape, 4), np.uint8); im[..., 3] = a       # premultiplied black, alpha = texture
    img = skia.Image.fromarray(im, colorType=skia.ColorType.kRGBA_8888_ColorType).withDefaultMipmaps()
    return img.makeShader(skia.TileMode.kRepeat, skia.TileMode.kRepeat, LIN)      # makeShader copies: do it once per texture


def tex_paint(name, rgb, a=1.0, scale=1.0, rot=0.0, ox=0.0, oy=0.0, mode=None):
    m = skia.Matrix(); m.setScale(scale, scale); m.postRotate(rot); m.postTranslate(ox, oy)
    sh = tex(name).makeWithLocalMatrix(m)
    # the shader goes in through the constructor: Paint.setShader() copies the whole texture (0.3 s a call)
    p = skia.Paint(AntiAlias=True, Shader=sh, ColorFilter=skia.ColorFilters.Blend(col(rgb), skia.BlendMode.kSrcIn), Alphaf=clamp(a))
    if mode:
        p.setBlendMode(mode)
    return p


# ------------------------------------------------------------------ curves
def smooth(pts, closed=True, n=10, tension=0.5):
    """Catmull-Rom through pts -> dense (N,2) array."""
    P = np.asarray(pts, np.float64)
    m = len(P)
    if m < 3:
        t = np.linspace(0, 1, n * 2)[:, None]
        return P[0] * (1 - t) + P[-1] * t
    if closed:
        idx = lambda i: P[i % m]; segs = m
    else:
        idx = lambda i: P[min(max(i, 0), m - 1)]; segs = m - 1
    t = np.linspace(0, 1, n, endpoint=False)[:, None]
    out = []
    for i in range(segs):
        p0, p1, p2, p3 = idx(i - 1), idx(i), idx(i + 1), idx(i + 2)
        m1, m2 = (p2 - p0) * tension, (p3 - p1) * tension
        out.append((2 * t ** 3 - 3 * t ** 2 + 1) * p1 + (t ** 3 - 2 * t ** 2 + t) * m1 + (-2 * t ** 3 + 3 * t ** 2) * p2 + (t ** 3 - t ** 2) * m2)
    if not closed:
        out.append(P[-1:])
    return np.concatenate(out)


def poly(arr, closed=True):
    p = skia.Path()
    p.addPoly([skia.Point(float(x), float(y)) for x, y in arr], closed)
    return p


def blob(pts, n=10, closed=True):
    return poly(smooth(pts, closed, n), closed)


def resample(P, step):
    d = np.hypot(*np.diff(P, axis=0).T); s = np.concatenate([[0], np.cumsum(d)])
    if s[-1] < 1e-6:
        return P[:1]
    n = max(2, int(s[-1] / step) + 1)
    q = np.linspace(0, s[-1], n)
    return np.stack([np.interp(q, s, P[:, 0]), np.interp(q, s, P[:, 1])], 1)


def normals(P):
    d = np.gradient(P, axis=0); l = np.hypot(d[:, 0], d[:, 1]) + 1e-9
    return np.stack([-d[:, 1] / l, d[:, 0] / l], 1)


def wobble(n, amp, seed, freq=0.12):
    r = np.random.default_rng(int(seed) % (2 ** 31))
    k = max(4, int(n * freq) + 3)
    v = r.standard_normal(k); x = np.linspace(0, k - 1.001, n); i = x.astype(int); f = x - i; f = f * f * (3 - 2 * f)
    return (v[i] * (1 - f) + v[i + 1] * f) * amp


def ribbon_path(P, w):
    """Closed polygon around polyline P with half-width w (scalar or per-point)."""
    N = normals(P); w = np.broadcast_to(w, (len(P),))[:, None]
    return poly(np.concatenate([P + N * w, (P - N * w)[::-1]]))


# ------------------------------------------------------------------ marks
def ink(c, P, width, rgb=(38, 28, 26), a=0.8, seed=1, closed=False, step=3.5, jit=0.6, taper=True, breaks=0.0):
    """An uneven hand-drawn line along polyline P."""
    P = np.asarray(P, np.float64)
    if closed:
        P = np.concatenate([P, P[:1]])
    P = resample(P, step)
    if len(P) < 3:
        return
    n = len(P)
    P = P + normals(P) * wobble(n, jit, seed)[:, None]
    w = width * 0.5 * np.clip(0.88 + wobble(n, 0.24, seed + 1, min(0.14, 4.0 / max(6.0, width * 1.5))), 0.35, 1.5)
    if taper and not closed:
        e = np.minimum(np.arange(n), np.arange(n)[::-1]) / max(3, n * 0.30)
        w = w * np.sin(np.clip(e, 0.08, 1) * np.pi / 2)
    p = skia.Paint(AntiAlias=True, Color=col(rgb, a))
    if breaks > 0:
        r = np.random.default_rng(seed + 5); i = 0
        while i < n - 2:
            L = int(r.integers(8, 30)); j = min(n, i + L)
            if j - i > 2:
                c.drawPath(ribbon_path(P[i:j], w[i:j]), p)
            i = j - 1 + (int(r.integers(1, 4)) if r.random() < breaks else 0)
    else:
        c.drawPath(ribbon_path(P, w), p)


def lines(c, A, B, rgb, a=0.4, width=1.2):
    """Many straight pencil ticks from A[i] to B[i]."""
    if not len(A):
        return
    p = skia.Paint(AntiAlias=True, Color=col(rgb, a), StrokeWidth=width, Style=skia.Paint.kStroke_Style, StrokeCap=skia.Paint.kRound_Cap)
    pts = np.empty((len(A) * 2, 2)); pts[0::2] = A; pts[1::2] = B
    c.drawPoints(skia.Canvas.kLines_PointMode, [skia.Point(float(x), float(y)) for x, y in pts], p)


def strands(c, curves, rgb, a=0.6, width=1.3):
    """Many polylines (hair, thread) in one paint."""
    path = skia.Path()
    for P in curves:
        path.addPoly([skia.Point(float(x), float(y)) for x, y in P], False)
    c.drawPath(path, skia.Paint(AntiAlias=True, Color=col(rgb, a), StrokeWidth=width, Style=skia.Paint.kStroke_Style,
                                StrokeCap=skia.Paint.kRound_Cap, StrokeJoin=skia.Paint.kRound_Join))


def bounds(P):
    P = np.asarray(P); return P[:, 0].min(), P[:, 1].min(), P[:, 0].max(), P[:, 1].max()


def fill(c, P, base, seed=1, light=None, dark=None, tooth=0.35, dry=0.3, blotch=0.35, dryrot=80, shade=0.5, shade_w=None,
         line=2.2, line_rgb=None, line_a=0.75, hatch=0, hatch_dir=80, hatch_len=26, weave=0.0, closed=True, tscale=1.0, extra=None, side=None):
    """Fill polygon P like gouache with coloured pencil over it: colour drift, dry streaks, tooth, edge shade, hatching, outline."""
    P = np.asarray(P, np.float64)
    light = light or mix(base, (255, 250, 235), 0.35)
    dark = dark or mix(base, (30, 18, 30), 0.42)
    path = poly(P); r = rng(seed)
    x0, y0, x1, y1 = bounds(P); w, h = x1 - x0, y1 - y0; size = max(w, h)
    ox, oy = r.random(2) * 1000
    c.save(); c.clipPath(path, skia.ClipOp.kIntersect, True)
    rect = skia.Rect.MakeLTRB(x0 - 4, y0 - 4, x1 + 4, y1 + 4)
    c.drawRect(rect, skia.Paint(Color=col(base)))
    if blotch:
        c.drawRect(rect, tex_paint("blotch", dark, blotch * 0.8, 0.55 * tscale, 20, ox, oy))
        c.drawRect(rect, tex_paint("blotch", light, blotch * 0.7, 0.45 * tscale, 200, oy, ox))
    if dry:
        c.drawRect(rect, tex_paint("dry", light, dry, 0.55 * tscale, dryrot, ox, oy))
        c.drawRect(rect, tex_paint("dry", dark, dry * 0.7, 0.5 * tscale, dryrot + 4, oy, ox))
    if weave:
        c.drawRect(rect, tex_paint("weave", dark, weave, 0.8 * tscale, 3, ox, oy))
    if side:                                            # broad form shadow from one side: (dx, dy, alpha)
        dx, dy, sa = side
        sh = skia.GradientShader.MakeLinear([skia.Point(x0 + w * (0.5 - dx * 0.5), y0 + h * (0.5 - dy * 0.5)), skia.Point(x0 + w * (0.5 + dx * 0.5), y0 + h * (0.5 + dy * 0.5))],
                                            [col(dark, 0), col(dark, 0), col(dark, sa)], [0, 0.35, 1])
        c.drawRect(rect, skia.Paint(Shader=sh))
    if shade:
        sw = shade_w or clamp(size * 0.10, 4, 60)
        p = skia.Paint(AntiAlias=True, Color=col(dark, shade), Style=skia.Paint.kStroke_Style, StrokeWidth=sw)
        p.setMaskFilter(skia.MaskFilter.MakeBlur(skia.kNormal_BlurStyle, sw * 0.42))
        c.drawPath(path, p)
    if hatch:
        n = int(hatch)
        A = np.stack([r.uniform(x0, x1, n), r.uniform(y0, y1, n)], 1)
        ang = np.radians(hatch_dir + r.normal(0, 7, n)); L = hatch_len * r.uniform(0.4, 1.3, n)
        B = A + np.stack([np.cos(ang) * L, np.sin(ang) * L], 1)
        k = r.random(n) < 0.5
        lines(c, A[k], B[k], dark, 0.30, 1.3); lines(c, A[~k], B[~k], light, 0.34, 1.3)
    if tooth:
        c.drawRect(rect, tex_paint("tooth", dark, tooth * 0.55, 0.8, 0, oy, ox))
        c.drawRect(rect, tex_paint("tooth", light, tooth * 0.5, 0.8, 90, ox, oy))
    if extra:
        extra(c)
    c.restore()
    if line:
        ink(c, P, line, line_rgb or mix(dark, (25, 15, 15), 0.55), line_a, seed * 7 + 3, closed=True, jit=line * 0.3)
    return path


def xf(P, dx=0, dy=0, s=1, rot=0, sx=None):
    P = np.asarray(P, np.float64); a = math.radians(rot); ca, sa = math.cos(a), math.sin(a)
    X = P[:, 0] * (sx if sx is not None else s); Y = P[:, 1] * s
    return np.stack([X * ca - Y * sa + dx, X * sa + Y * ca + dy], 1)


def soft(c, x, y, rx, ry, rgb, a, power=None):
    """Airbrushed ellipse."""
    c.save(); c.translate(x, y); c.scale(rx, ry)
    sh = skia.GradientShader.MakeRadial(skia.Point(0, 0), 1.0, [col(rgb, a), col(rgb, a * 0.62), col(rgb, 0)], [0, 0.45, 1])
    c.drawCircle(0, 0, 1, skia.Paint(Shader=sh, AntiAlias=True)); c.restore()


def surface(w=W, h=H):
    return skia.Surface.MakeRaster(skia.ImageInfo.Make(int(w), int(h), skia.ColorType.kRGBA_8888_ColorType, skia.AlphaType.kPremul_AlphaType))


def to_image(arr):
    """Straight-alpha uint8 RGBA (or premultiplied if premul) -> skia.Image."""
    return skia.Image.fromarray(np.ascontiguousarray(arr), colorType=skia.ColorType.kRGBA_8888_ColorType)


def to_array(surf):
    return surf.makeImageSnapshot().toarray(colorType=skia.ColorType.kRGBA_8888_ColorType)


def outline(P, step=5.0):
    """Outer contour of a possibly self-crossing polygon (removes the little loops at tight bends)."""
    p = poly(P); p.setFillType(skia.PathFillType.kWinding)
    q = skia.Simplify(p)
    if q is None or q.isEmpty():
        return np.asarray(P)
    pm = skia.PathMeasure(q, True); best = None
    while True:
        L = pm.getLength()
        if best is None or L > len(best) * step:
            n = max(8, int(L / step)); best = np.array([(lambda pt: (pt.x(), pt.y()))(pm.getPosTan(L * i / n)[0]) for i in range(n)])
        if not pm.nextContour():
            break
    return best
