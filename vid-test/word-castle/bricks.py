"""Hurled words, the bricks they harden into, piles and splinters."""
import functools

import cv2

import r3d
from kit import *

WORDS = ["쓸모없어", "패배자", "실패작", "멍청이", "못난이", "한심해", "하찮아", "나약해", "바보", "꼴불견", "포기해", "넌 안돼", "주제넘어", "겁쟁이", "소용없어", "네가 뭘", "창피해", "형편없어"]
FONT = "EastSeaDokdo-Regular.ttf"
INKB = (22, 18, 18)


@functools.lru_cache(None)
def typeface(name=FONT):
    return skia.Typeface.MakeFromFile(str(HERE / "fonts" / name))


@functools.lru_cache(None)
def glyphs(text, font=FONT, res=200):
    """Outline points per glyph at size `res`, centred on the word. Returns [(contours, cx)], width."""
    f = skia.Font(typeface(font), res); out = []; x = 0
    for ch in text:
        g = f.textToGlyphs(ch); adv = f.getWidths(g)[0]
        if ch == " ":
            x += res * 0.22; continue
        p = f.getPath(g[0]); cs = []; pm = skia.PathMeasure(p, True)
        while True:
            L = pm.getLength()
            if L > 1:
                n = max(6, int(L / 4)); cs.append(np.array([(q.x(), q.y()) for q in (pm.getPosTan(L * i / n)[0] for i in range(n))]))
            if not pm.nextContour():
                break
        allp = np.concatenate(cs); w = allp[:, 0].max() - allp[:, 0].min(); cs = [q - [allp[:, 0].min(), 0] for q in cs]
        out.append((cs, x + w / 2)); x += w + res * 0.035
    ys = np.concatenate([np.concatenate(cs)[:, 1] for cs, _ in out]); cy = (ys.min() + ys.max()) / 2; r = []
    acc = []
    k = 0
    for cs, cx in out:
        lo = min(q[:, 0].min() for q in cs); hi = max(q[:, 0].max() for q in cs); acc.append(([q - [(lo + hi) / 2, cy] for q in cs], cx - x / 2))
    return acc, x, ys.max() - ys.min()


def word_path(text, size, seed=1, boil=0, rough=1.0, jitter=1.0, warp=None, font=FONT):
    gs, w, h = glyphs(text, font); r = rng(seed); k = size / 200.0; path = skia.Path(); path.setFillType(skia.PathFillType.kWinding)
    rb = np.random.default_rng(seed * 131 + boil)
    for cs, cx in gs:
        a = math.radians(r.normal(0, 3.2) * jitter); sc = 1 + r.normal(0, 0.05) * jitter; dy = r.normal(0, 5) * jitter
        for q in cs:
            n = len(q); d = np.stack([np.convolve(rb.standard_normal(n + 4), np.ones(3) / 3, "same")[2:-2], np.convolve(rb.standard_normal(n + 4), np.ones(3) / 3, "same")[2:-2]], 1) * 2.4 * rough
            p = (q + d) * sc; p = np.stack([p[:, 0] * math.cos(a) - p[:, 1] * math.sin(a) + cx, p[:, 0] * math.sin(a) + p[:, 1] * math.cos(a) + dy], 1) * k
            if warp is not None:
                p = warp(p, w * k, h * k)
            path.addPoly([skia.Point(float(u), float(v)) for u, v in p], True)
    return path


def word(c, text, x, y, size, rot=0, seed=1, boil=0, a=1.0, rough=1.0, warp=None, skew=None, rgb=INKB, smear=None, font=FONT):
    """A word in dry black brush. skew = (sx, kx, ky, sy) extra 2x2; smear = (dx, dy, n) ghost trail."""
    path = word_path(text, size, seed, boil, rough, 1.0, warp, font)
    c.save(); c.translate(x, y); c.rotate(rot)
    if skew:
        m = skia.Matrix(); m.setAll(skew[0], skew[1], 0, skew[2], skew[3], 0, 0, 0, 1); c.concat(m)
    if smear:
        for i in range(smear[2], 0, -1):
            c.save(); c.translate(smear[0] * i, smear[1] * i); c.drawPath(path, tex_paint("gap", rgb, a * 0.20 * (1 - i / (smear[2] + 1)), size / 200, 90, seed * 31 + i * 50, boil * 60)); c.restore()
    c.drawPath(path, skia.Paint(AntiAlias=True, Color=col(rgb, a * 0.50)))
    c.drawPath(path, tex_paint("gap", rgb, a, max(0.35, size / 230), 80 + seed % 20, seed * 57 + boil * 13, seed * 31)); c.restore()


def crumple(amount, seed=1):
    """Warp that folds a falling word into a heap: squashes along x (the falling axis once turned 90 degrees)."""
    r = np.random.default_rng(seed); ph = r.uniform(0, 6.28, 6)

    def f(p, w, h):
        u = p[:, 0] / w; q = p.copy(); z = amount
        q[:, 0] = p[:, 0] * (1 - 0.80 * z) + np.sin(p[:, 1] * 0.05 + ph[0]) * h * 0.16 * z + np.sin(p[:, 1] * 0.13 + ph[1] + u * 9) * h * 0.10 * z
        q[:, 1] = p[:, 1] * (1 + 0.55 * z * np.cos(u * 11 + ph[2])) + np.sin(u * 21 + ph[3]) * h * 0.34 * z + np.sin(p[:, 0] * 0.09 + ph[4]) * h * 0.14 * z
        return q
    return f


@functools.lru_cache(None)
def atlas():
    """Word masks used as engraving on brick faces."""
    H_, W_ = 150, 420; out = []
    for i, t in enumerate(WORDS):
        gs, w, h = glyphs(t); s = min((W_ - 24) / (w), (H_ - 20) / h * 1.0); s = min(s, (H_ - 16) / (h * 1.02)); path = word_path(t, 200 * s, i + 3, 0, 0.6, 0.6)
        # stretch short words so the engraving fills the brick
        sx = min(1.45, (W_ - 26) / (w * s)); sf = surface(W_, H_); c = sf.getCanvas(); c.clear(0); c.translate(W_ / 2, H_ / 2); c.scale(sx, 1.0)
        c.drawPath(path, skia.Paint(AntiAlias=True, Color=0xFFFFFFFF)); m = to_array(sf)[..., 3].astype(np.float32) / 255; out.append(cv2.GaussianBlur(m, (0, 0), 1.0))
    return np.stack(out).astype(np.float32)


def rot3(yaw, pitch, roll):
    a, b, g = map(math.radians, (yaw, pitch, roll)); Y = np.array([[math.cos(a), 0, math.sin(a)], [0, 1, 0], [-math.sin(a), 0, math.cos(a)]]); X = np.array([[1, 0, 0], [0, math.cos(b), -math.sin(b)], [0, math.sin(b), math.cos(b)]])
    Z = np.array([[math.cos(g), -math.sin(g), 0], [math.sin(g), math.cos(g), 0], [0, 0, 1]]); return Y @ X @ Z


def brick(m, pos, rot=(0, 0, 0), size=(2.6, 1.05, 1.25), txt=-1, seed=1, grp=1, scale=1.0):
    """One rough hand-made brick; word on its two long faces. rot = yaw, pitch, roll."""
    r = np.random.default_rng(seed); R = rot3(*rot); hx, hy, hz = (v / 2 * scale for v in size); V = np.array([(i, j, k) for i in (-1, 1) for j in (-1, 1) for k in (-1, 1)], float) * [hx, hy, hz]
    V = V * (1 + r.normal(0, 0.028, V.shape)) @ R.T + np.asarray(pos, float); v = lambda i, j, k: tuple(V[i * 4 + j * 2 + k]); sd = float(r.random() * 9)
    kw = dict(mat=4, grp=grp, seed=sd); uv = ((0, 0), (1, 0), (1, 1), (0, 1)); e = ((0, 0), (0.45, 0), (0.45, 1), (0, 1))
    m.quad(v(0, 0, 1), v(1, 0, 1), v(1, 1, 1), v(0, 1, 1), uv, txt=txt, **kw); m.quad(v(1, 0, 0), v(0, 0, 0), v(0, 1, 0), v(1, 1, 0), uv, txt=txt, **kw)
    m.quad(v(1, 0, 1), v(1, 0, 0), v(1, 1, 0), v(1, 1, 1), e, **kw); m.quad(v(0, 0, 0), v(0, 0, 1), v(0, 1, 1), v(0, 1, 0), e, **kw)
    m.quad(v(0, 1, 1), v(1, 1, 1), v(1, 1, 0), v(0, 1, 0), uv, **kw); m.quad(v(0, 0, 0), v(1, 0, 0), v(1, 0, 1), v(0, 0, 1), uv, **kw)


def splinters(c, x, y, age, seed=1, n=70, speed=520, g=900, size=1.0, w=160, h=60, up=0.6, rgb=INKB, life=0.7):
    """Black slivers thrown off when a word hardens; age in seconds."""
    if age < 0 or age > life:
        return
    r = rng(seed, 7); a = r.uniform(0, 2 * np.pi, n); v = speed * r.uniform(0.25, 1.0, n); x0 = x + r.uniform(-w, w, n); y0 = y + r.uniform(-h, h, n); vx = np.cos(a) * v + (x0 - x) * 1.4; vy = np.sin(a) * v - speed * up
    X = x0 + vx * age * (1 - 0.35 * age); Y = y0 + vy * age + 0.5 * g * age * age; L = r.uniform(4, 19, n) * size * (1 - 0.5 * age / life); th = r.uniform(0, 6.28, n) + r.normal(0, 9, n) * age; wd = L * r.uniform(0.10, 0.34, n)
    p = skia.Path()
    for i in range(n):
        ca, sa = math.cos(th[i]), math.sin(th[i]); q = np.array([(-L[i], 0), (-L[i] * .1, -wd[i]), (L[i], wd[i] * .3), (L[i] * .1, wd[i])]); p.addPoly([skia.Point(float(X[i] + u * ca - v_ * sa), float(Y[i] + u * sa + v_ * ca)) for u, v_ in q], True)
    c.drawPath(p, skia.Paint(AntiAlias=True, Color=col(rgb, clamp((life - age) / life * 2.2) * 0.95)))


def pile_layout(n, xr, zr, seed=1, size=(2.6, 1.05, 1.25), bump=0.0, hole=None, cell=0.25):
    """Greedy settling onto a height map: returns [(pos, rot)] in stacking order. bump makes a mound; hole=(x,z,r) stays clear."""
    r = np.random.default_rng(seed); gx = np.arange(xr[0] - 2, xr[1] + 2, cell); gz = np.arange(zr[0] - 2, zr[1] + 2, cell); Hm = np.zeros((len(gz), len(gx))); out = []; cx, cz = (xr[0] + xr[1]) / 2, (zr[0] + zr[1]) / 2
    XX, ZZ = np.meshgrid(gx, gz)
    for i in range(n):
        best = None
        for _ in range(10):
            if bump:
                a, q = r.uniform(0, 6.28), abs(r.normal(0, 0.5)); x, z = cx + math.cos(a) * q * (xr[1] - xr[0]) / 2, cz + math.sin(a) * q * (zr[1] - zr[0]) / 2
            else:
                x, z = r.uniform(*xr), r.uniform(*zr)
            if hole and math.hypot(x - hole[0], (z - hole[1]) * hole[3] if len(hole) > 3 else z - hole[1]) < hole[2]:
                continue
            j, k = int((z - gz[0]) / cell), int((x - gx[0]) / cell)
            if not (0 <= j < len(gz) and 0 <= k < len(gx)):
                continue
            s = Hm[j, k] + (0 if not bump else 0.35 * math.hypot(x - cx, z - cz))
            if best is None or s < best[0]:
                best = (s, x, z)
        if best is None:
            continue
        _, x, z = best; yaw = r.normal(0, 34); a = math.radians(yaw); dx, dz = XX - x, ZZ - z; u = dx * math.cos(a) - dz * math.sin(a); v = dx * math.sin(a) + dz * math.cos(a)
        foot = (np.abs(u) < size[0] / 2) & (np.abs(v) < size[2] / 2); L = foot & (u < 0); Rr = foot & (u > 0); hl = Hm[L].max() if L.any() else 0; hr = Hm[Rr].max() if Rr.any() else 0
        roll = math.degrees(math.atan2(hr - hl, size[0] * 0.62)); roll = clamp(roll, -30, 30) * 0.8 + r.normal(0, 4); y = (hl + hr) / 2 + size[1] / 2 * 0.90; Hm[foot] = np.maximum(Hm[foot], y + size[1] / 2 + u[foot] * math.tan(math.radians(roll)) - 0.06)
        out.append(((x, y, z), (yaw, r.normal(0, 7), roll)))
    return out


def cam_px(px_per_unit, w=W, h=H, dist=26.0):
    """Camera facing -z where 1 unit at z=0 is px_per_unit pixels; returns (eye distance, fov)."""
    return dist, 2 * math.degrees(math.atan(h / 2 / (px_per_unit * dist)))


def layer(m, ppu, origin, w=W, h=H, pitch=8.0, dist=26.0, **k):
    """Render mesh m so world (0,0,0) lands at `origin` px with ppu px per unit, camera tilted down by pitch degrees."""
    d, fov = cam_px(ppu, w, h, dist); a = math.radians(pitch); eye = (0, d * math.sin(a), d * math.cos(a)); kw = dict(sun=(-0.45, 0.8, 0.55), shadow_r=16.0, atlas=atlas(), rough=1.4); kw.update(k)
    return to_image(r3d.render(m.arrays(), eye, (0, 0, 0), fov, w, h, shift=(origin[0] - w / 2, origin[1] - h / 2), **kw))
