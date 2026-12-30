"""먹 엔진. 붓질 하나 = 농도 지도(D) + 그려지는 순서 지도(T). 시간 p 가 T 를 지나면 그 자리에 먹이 앉는다.
획 모양은 해서체 획 윤곽(hanzi-writer-data)을 굵히고, 획 방향으로 길게 늘어난 결(갈필)과 번짐을 입혀 만든다."""
import json, math, hashlib, pickle
import numpy as np, cv2, numba as nb
from common import *
from neonlib import noise2                                        # 여러 겹 잡음
CACHE = ROOT / "local/cache"
nj = lambda f: nb.njit(cache=True, fastmath=True, error_model="numpy")(f)

@nj
def nearest(P, S_, Nx, Ny, h, w, x0, y0):
    """화소마다 가장 가까운 중심선 위치(호 길이 s 와 옆으로 벗어난 거리 v)"""
    s = np.empty((h, w), np.float32); v = np.empty((h, w), np.float32)
    for y in range(h):
        for x in range(w):
            best = 1e18; bs = 0.; bv = 0.; px, py = x + x0, y + y0
            for i in range(len(P) - 1):
                ax, ay, dx, dy = P[i, 0], P[i, 1], P[i + 1, 0] - P[i, 0], P[i + 1, 1] - P[i, 1]; L = dx * dx + dy * dy + 1e-9; u = ((px - ax) * dx + (py - ay) * dy) / L; c = 0. if u < 0 else 1. if u > 1 else u
                ex, ey = px - ax - c * dx, py - ay - c * dy; d = ex * ex + ey * ey
                if d < best: best = d; bs = S_[i] + (S_[i + 1] - S_[i]) * (u if (i == 0 and u < 0) or (i == len(P) - 2 and u > 1) else c); l = math.sqrt(L); bv = (ex * -dy + ey * dx) / l
            s[y, x] = bs; v[y, x] = bv
    return s, v
@nj
def lay(K, D, T, x0, y0, p, tone, soft):
    """먹 얹기: K = 1-(1-K)(1-ink). p 가 1 을 넘으면 다 그린 것"""
    h, w = K.shape
    for y in range(max(0, y0), min(h, y0 + D.shape[0])):
        for x in range(max(0, x0), min(w, x0 + D.shape[1])):
            d = D[y - y0, x - x0]
            if d == 0: continue
            k = d * np.float32(1 / 255) * tone
            if p < 1:
                r = (p * (1 + soft) - T[y - y0, x - x0] * np.float32(1 / 255)) / soft; r = 0. if r < 0 else 1. if r > 1 else r; k = k * r
            K[y, x] = 1 - (1 - K[y, x]) * (1 - k)
@nj
def wipe(K, D, x0, y0):                                              # 밀어내기: K *= 1-D
    h, w = K.shape
    for y in range(max(0, y0), min(h, y0 + D.shape[0])):
        for x in range(max(0, x0), min(w, x0 + D.shape[1])): K[y, x] *= 1 - D[y - y0, x - x0] * np.float32(1 / 255)
@nj
def press(Q, paper, red, ink, ex, out):
    """Q = (먹, 주홍, 뒤집힘, 돌 티) 4채널. 종이 × 먹 × 주홍 → 화면. 뒤집힌 곳은 탁본(검은 바탕에 흰 획)"""
    h, w = out.shape[:2]
    for y in range(h):
        q, a, o = Q[y], paper[y], out[y]
        for x in range(w):
            k, r, v, g = q[x, 0], q[x, 1], q[x, 2], q[x, 3]
            for c in range(3):
                p = np.float32(a[x, c]); n = p * (1 - k) + ink[c] * k; e = (ink[c] * np.float32(1.05) + g * p * np.float32(.30)) * (1 - k) + p * np.float32(.985) * k; z = n * (1 - v) + e * v; z = (z * (1 - r) + red[c] * (np.float32(.80) + np.float32(.26 / 235) * p) * r) * ex; o[x, c] = np.uint8(z if z < 255 else np.float32(255))

_rng = np.random.default_rng(5)
FIB = noise2(2400, 1500, 5, np.random.default_rng(1), 3); CLOUD = noise2(2400, 1500, 170, np.random.default_rng(2), 4); GR = np.random.default_rng(4).standard_normal((2400, 1500)).astype(np.float32)
def _streak():                                                   # 가로로 긴 붓 결. 위아래·좌우가 이어 붙는다. 값은 0~1 고른 분포
    from scipy.ndimage import gaussian_filter as G; z = np.zeros((1024, 2048), np.float32)
    for i, (sy, sx, k) in enumerate(((.8, 46, 1.), (2.4, 90, 1.15), (6, 130, 1.1), (15, 60, .75))): n = G(np.random.default_rng(20 + i).standard_normal(z.shape).astype(np.float32), (sy, sx), mode="wrap"); z += k * n / n.std()
    return (np.argsort(np.argsort(z.ravel())) / z.size).reshape(z.shape).astype(np.float32)
STREAK = _streak(); SPECK = np.clip(cv2.GaussianBlur(np.random.default_rng(12).standard_normal((2100, 1260)).astype(np.float32), (0, 0), .9) * 3.4 - 2.05 + .42 * cv2.resize(np.random.default_rng(13).standard_normal((60, 36)).astype(np.float32), (1260, 2100), interpolation=cv2.INTER_CUBIC), 0, 1).astype(np.float32)

class Mark:                                                       # 붓질 하나(또는 글씨 한 줄)
    __slots__ = ("x", "y", "D", "T", "end")
    def __init__(s, x, y, D, T, end=(0, 0)): s.x, s.y, s.D, s.T, s.end = int(x), int(y), D, T, end

def _mir(i, n): i = i % (2 * n); return np.where(i < n, i, 2 * n - 1 - i)     # 끝에서 거울처럼 되돌아온다
def _tiles(h, w, seed): r = np.random.default_rng(seed); q = np.ix_(_mir(np.arange(h) + int(r.integers(0, 2400)), 2400), _mir(np.arange(w) + int(r.integers(0, 1500)), 1500)); return [n[q] for n in (FIB, CLOUD)]
_SW = cv2.copyMakeBorder(STREAK, 2, 2, 2, 2, cv2.BORDER_WRAP)
def _comb(s, v): return cv2.remap(_SW, np.float32(s % 2048) + 2, np.float32(v % 1024) + 2, cv2.INTER_LINEAR)       # 붓 결을 획 방향으로 입힌다
def _finish(sdf, s, v, wd, x0, y0, seed, dry, bleed, rough, tone=1., grain=1.):
    """안쪽 거리(sdf) + 획 좌표(s: 따라간 길이, v: 옆 거리, px) → 먹 농도. 첫머리는 흠뻑, 뒤로 갈수록 결이 드러나고, 바깥으로 살짝 번진다"""
    h, w = sdf.shape; f, c = _tiles(h, w, seed); L = max(1., float(np.max(s))); u = np.clip(s / L, 0, 1)
    if grain: vv = v + 2.6 * np.sin(s / 61. + seed) + 1.7 * np.sin(s / 23. + seed * 2.); q = _comb(np.clip(s, 0, 1e5) * .62 + seed * 391, vv + 512 + seed * 137)
    else: q = np.full_like(sdf, .5)
    d = sdf + (q - .5) * rough * 4.2 * (.35 + .65 * u) + c * rough * .8 + f * .55; cov = np.clip(d / 2.4 + .5, 0, 1); edge = np.clip(1 - sdf / (wd * .5 + 1e-3), 0, 1); dr = dry * (-.42 + 1.30 * u ** .85) + dry * .34 * edge ** 2 * (.3 + u) + .16 * c * dry; mark = np.clip((q - dr) / .10 + .5, 0, 1) if dry else 1.
    body = .975 + .02 * c + .01 * f + .03 * np.exp(-np.clip(d, 0, 99) / 5); D = cov * mark * np.clip(body, 0, 1); halo = bleed * np.exp(-np.clip(-d, 0, 99) / 8.) * np.clip(.5 + .5 * f + .3 * c, 0, 1.2) * (1 - cov); return np.clip((D + halo) * tone, 0, 1)
def _pack(D, t, x0, y0, end): return Mark(x0, y0, (D * 255).astype(np.uint8), (np.clip(t, 0, 1) * 255).astype(np.uint8), end)
def _sdf(m): a = (m > 127).astype(np.uint8); return cv2.GaussianBlur(cv2.distanceTransform(a, cv2.DIST_L2, 5) - cv2.distanceTransform(1 - a, cv2.DIST_L2, 5), (0, 0), 1.)     # 안쪽 +, 바깥 -. 살짝 흐려 계단을 없앤다

HZ = {}
def hanzi(ch):
    if ch not in HZ: HZ[ch] = json.loads((ROOT / f"shared/hanzi/{ch}.json").read_text())
    return HZ[ch]
def smooth(P, k=3.):                                              # 끝점은 두고 모서리만 둥글린다
    P = np.asarray(P, float); n = len(P); e = np.exp(-(np.arange(-12, 13) / k) ** 2 / 2); e /= e.sum(); Q = np.concatenate([2 * P[:1] - P[12:0:-1], P, 2 * P[-1:] - P[-2:-14:-1]]); return np.stack([np.convolve(Q[:, i], e, "valid") for i in (0, 1)], 1)
def resample(P, n): P = np.asarray(P, float); L = np.r_[0, np.cumsum(np.hypot(*np.diff(P, axis=0).T))]; q = np.linspace(0, L[-1], n); return np.stack([np.interp(q, L, P[:, i]) for i in (0, 1)], 1), q
def strokes(ch, x, y, size, bold=.016, dry=.5, bleed=.10, rough=None, seed=0, squash=1.):
    """글자를 획마다 Mark 하나로. (x, y) = 글자 상자 왼쪽 위"""
    d = hanzi(ch); k = size / 1024; out = []; rough = rough if rough is not None else max(1.2, size / 260)
    for i, (sv, md) in enumerate(zip(d["strokes"], d["medians"])):
        A = skia.Matrix(); A.setAll(k, 0, x, 0, -k * squash, y + 900 * k * squash, 0, 0, 1); P = skia.Path(); skia.ParsePath.FromSVGString(sv).transform(A, P) if hasattr(skia, "ParsePath") else svgpath(sv).transform(A, P)
        b = P.computeTightBounds(); pad = int(size * bold * 2 + 34); x0, y0, x1, y1 = int(b.left()) - pad, int(b.top()) - pad, int(b.right()) + pad, int(b.bottom()) + pad; a = np.zeros((y1 - y0, x1 - x0, 4), np.uint8); sf = skia.Surface(a, skia.kBGRA_8888_ColorType); c = sf.getCanvas(); c.translate(-x0, -y0); c.drawPath(P, paint((255, 255, 255))); sf.flushAndSubmit()
        M_, S_ = resample([(x + p[0] * k, y + (900 - p[1]) * k * squash) for p in md], 64); M_, S_ = resample(smooth(M_), 64); s, v = nearest(M_, S_, None, None, y1 - y0, x1 - x0, x0, y0); sd = _sdf(a[:, :, 0]) + size * bold; wd = max(8, float(np.percentile(sd[sd > 0], 97))); out.append(_pack(_finish(sd, np.clip(s, 0, S_[-1]), v, wd, x0, y0, seed * 13 + i * 5 + ord(ch) % 97, dry, bleed, rough), np.clip(s, 0, S_[-1]) / S_[-1], x0, y0, (float(M_[-1, 0]), float(M_[-1, 1]))))
    return out
def ribbon(pts, wid, dry=.5, seed=0, bleed=.10, rough=3., smooth=True, tone=1.):
    """점들을 잇는 붓질. wid: 굵기(반지름) 값들(획을 따라 고르게 놓인 것으로 본다)"""
    P = np.asarray(pts, float)
    if smooth and len(P) > 2:
        q = []
        for i in range(len(P) - 1):
            a, b, c, d = P[max(i - 1, 0)], P[i], P[i + 1], P[min(i + 2, len(P) - 1)]
            for t in np.linspace(0, 1, 13)[:-1]: q.append(.5 * ((2 * b) + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
        P = np.array(q + [P[-1]])
    P, S_ = resample(P, max(24, min(160, int(np.hypot(*np.diff(P, axis=0).T).sum() / 14)))); W_ = np.atleast_1d(np.asarray(wid, float)); mx = W_.max(); pad = int(mx + 34); x0, y0, x1, y1 = int(P[:, 0].min()) - pad, int(P[:, 1].min()) - pad, int(P[:, 0].max()) + pad, int(P[:, 1].max()) + pad
    s, v = nearest(P, S_, None, None, y1 - y0, x1 - x0, x0, y0); L = S_[-1]; r = np.interp(np.clip(s, 0, L), np.linspace(0, L, len(W_)), W_).astype(np.float32); over = np.maximum(0, np.maximum(-s, s - L)); sd = r - np.sqrt(v ** 2 + (over * 1.15) ** 2)
    return _pack(_finish(sd, np.clip(s, 0, L), v, mx, x0, y0, seed + 3, dry, bleed, rough, tone), np.clip(s, 0, L) / L, x0, y0, (float(P[-1, 0]), float(P[-1, 1])))
BF = "EastSeaDokdo-Regular.ttf"; ZF = "MaShanZheng-Regular.ttf"
PINYIN = {c: (b, t + 1) for b, m in {"a": "āáǎà", "e": "ēéěè", "i": "īíǐì", "o": "ōóǒò", "u": "ūúǔù"}.items() for t, c in enumerate(m)}
def tonemark(P, x, top, w, size, t):
    """글자 머리 위에 성조 부호를 굵은 붓으로 얹는다 (1 평평, 2 오르고, 3 꺾이고, 4 내리고)"""
    y = top - size * .105; h = size * .062; q = {1: [(-.52, 0), (.52, -.10)], 2: [(-.34, 1), (.36, -1)], 3: [(-.42, -.9), (0, 1), (.42, -.9)], 4: [(-.36, -1), (.34, 1)]}[t]; m = skia.Path(); [(m.moveTo if i == 0 else m.lineTo)(x + w / 2 + a * w, y + b * h) for i, (a, b) in enumerate(q)]
    o = skia.Path(); skia.Paint(Style=skia.Paint.kStroke_Style, StrokeWidth=size * .074, StrokeCap=skia.Paint.kRound_Cap, StrokeJoin=skia.Paint.kRound_Join).getFillPath(m, o); P.addPath(o)
def bfont(ch): return ZF if "一" <= ch <= "鿿" else BF
def bwidth(t, size): t = "".join(PINYIN.get(c, (c,))[0] for c in t); return sum(font(bfont(c), size * (.80 if bfont(c) == ZF else 1)).getWidths([font(bfont(c), 10).unicharToGlyph(ord(c))])[0] if c != "車" else size * .74 for c in t)
def writing(t, x, y, size, align="l", seed=0, dry=.12, bold=.004, bleed=.10, tone=1.):
    """붓글씨 한 줄. 왼쪽부터 써진다. 車 처럼 붓 글꼴에 없는 글자는 획 데이터로 그린다"""
    P = skia.Path(); w = bwidth(t, size); x -= {"l": 0, "c": w / 2, "r": w}[align]; q = x
    for c in t:
        if c == "車":
            k = size * .74 / 1024; [P.addPath(_tf_svg(s, k, q, y - size * .60)) for s in hanzi("車")["strokes"]]; q += size * .74; continue
        c, tn = PINYIN.get(c, (c, 0)); fo = font(bfont(c), size * (.80 if bfont(c) == ZF else 1)); g = fo.unicharToGlyph(ord(c)); p = fo.getPath(g)
        if not g and c != " ": raise ValueError(f"붓 글꼴에 없는 글자: {c}")
        if p: P.addPath(p, q, y)
        if tn: gb = p.computeTightBounds(); tonemark(P, q + gb.left(), y + gb.top(), gb.width(), size, tn)
        q += fo.getWidths([g])[0]
    b = P.computeTightBounds(); pad = 26; x0, y0, x1, y1 = int(b.left()) - pad, int(b.top()) - pad, int(b.right()) + pad, int(b.bottom()) + pad; a = np.zeros((y1 - y0, x1 - x0, 4), np.uint8); sf = skia.Surface(a, skia.kBGRA_8888_ColorType); c = sf.getCanvas(); c.translate(-x0, -y0); P.setFillType(skia.PathFillType.kWinding); c.drawPath(P, paint((255, 255, 255))); sf.flushAndSubmit()
    sd = _sdf(a[:, :, 0]) + size * bold; X = np.repeat(np.linspace(0, 1, x1 - x0, dtype=np.float32)[None], y1 - y0, 0); h = _tiles(*X.shape, 1)[0]; return _pack(_finish(sd, X, X, size * .06, x0, y0, seed + len(t), 0., bleed, .8, tone, 0.), X + .03 * h, x0, y0, (x1, y))
def _tf_svg(s, k, x, y): A = skia.Matrix(); A.setAll(k, 0, x, 0, -k, y + 900 * k * .82, 0, 0, 1); P = skia.Path(); svgpath(s).transform(A, P); return P
def svgpath(d):
    """M L Q C Z 만 쓰는 획 데이터용 읽개"""
    import re; t = re.findall(r"[MLQCZ]|-?\d+\.?\d*", d); P = skia.Path(); i = 0
    while i < len(t):
        c = t[i]; i += 1; n = {"M": 2, "L": 2, "Q": 4, "C": 6, "Z": 0}[c]; v = [float(q) for q in t[i:i + n]]; i += n; {"M": P.moveTo, "L": P.lineTo, "Q": P.quadTo, "C": P.cubicTo, "Z": P.close}[c](*v)
    return P
def splash(x, y, n, reach, size, seed, ang=None, spread=math.pi, gush=0, hole=.10, keep=()):
    """먹 튐: 큰 방울은 가까이, 작은 방울은 멀리. 날아온 쪽으로 꼬리가 달린다. ang 이 있으면 그쪽으로 뿌린다. hole: 비워 둘 가운데, keep: 방울이 앉지 않을 네모(글씨 자리)"""
    r = np.random.default_rng(seed); R = int(reach * 1.25 + size * 2); a = np.zeros((2 * R, 2 * R), np.uint8); I = lambda *v: tuple(int(q * 16) for q in v)
    for i in range(n):
        th = r.uniform(0, 2 * math.pi) if ang is None else ang + r.normal(0, spread / 2.2); q = r.random() ** 1.5; d = reach * (hole + (1 - hole) * q) * r.uniform(.7, 1.1); s = size * (1 - .72 * q) * r.random() ** 3.2 + 1.5; c, z = math.cos(th), math.sin(th); cx, cy = R + c * d, R + z * d; t = s * r.uniform(2.5, 9) * (.45 + q) if r.random() < .62 else 0; g = s + t * .5 + 12
        if any(a0 - g < cx - R + x < a1 + g and b0 - g < cy - R + y < b1 + g for a0, b0, a1, b1 in keep): continue
        cv2.ellipse(a, I(cx, cy), I(s * r.uniform(1, 1.5), s), math.degrees(th), 0, 360, 255, -1, cv2.LINE_AA, 4)
        if t: w = s * .86; cv2.fillPoly(a, [np.int32([I(cx - z * w, cy + c * w), I(cx + z * w, cy - c * w), I(cx - c * t + z * .5, cy - z * t - c * .5), I(cx - c * t - z * .5, cy - z * t + c * .5)])], 255, cv2.LINE_AA, 4)
        if s > size * .5: [cv2.circle(a, I(cx + r.normal(0, s * 1.5), cy + r.normal(0, s * 1.5)), int(s * r.uniform(.12, .4) * 16), 255, -1, cv2.LINE_AA, 4) for _ in range(4)]
    for i in range(gush): th = r.uniform(0, 2 * math.pi); d = r.uniform(0, reach * .16); s = size * r.uniform(1.2, 2.6); cv2.circle(a, I(R + math.cos(th) * d, R + math.sin(th) * d), int(s * 16), 255, -1, cv2.LINE_AA, 4)
    a = np.maximum(a, ((cv2.GaussianBlur(a, (0, 0), max(1.2, size * .12)) > 118) * 255).astype(np.uint8)); sd = _sdf(a); Y, X = np.mgrid[0:2 * R, 0:2 * R]; return _pack(_finish(sd, np.zeros_like(sd), Y.astype(np.float32), 12, 0, 0, seed, 0., .16, .8, 1., 0.), np.hypot(X - R, Y - R) / R, int(x) - R, int(y) - R, (x, y))
def halo(m, r=17):                                                # 글씨 둘레의 빈자리(뒤의 먹을 밀어낸다)
    p = r + 14; D = cv2.dilate(cv2.copyMakeBorder(m.D, p, p, p, p, cv2.BORDER_CONSTANT), cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * r + 1, 2 * r + 1))); return Mark(m.x - p, m.y - p, cv2.GaussianBlur(D, (0, 0), 4), np.zeros_like(D))
def ring(x, y, rx, ry, w, a0=-60, sweep=375, dry=.7, seed=0, tilt=0., bleed=.08, rough=3.):   # 일원상: 한 붓에 그린 동그라미
    t = np.radians(np.linspace(a0, a0 + sweep, 40)); g = 1 + .035 * np.linspace(-1, 1, 40); ct, st = math.cos(tilt), math.sin(tilt); p = np.stack([rx * np.cos(t) * g, ry * np.sin(t) * g], 1); return ribbon(np.stack([x + p[:, 0] * ct - p[:, 1] * st, y + p[:, 0] * st + p[:, 1] * ct], 1), w * np.array([.75, 1.05, 1, .95, .85, .8, .7, .5]), dry, seed, bleed, rough, False)
def solid(P, seed=0, dry=.45, bleed=.10, rough=2.4, grow=0.):          # 속을 채운 그림(수레·기차): 가로로 쓸어 칠한다
    b = P.computeTightBounds(); pad = 26; x0, y0, x1, y1 = int(b.left()) - pad, int(b.top()) - pad, int(b.right()) + pad, int(b.bottom()) + pad; a = np.zeros((y1 - y0, x1 - x0, 4), np.uint8); sf = skia.Surface(a, skia.kBGRA_8888_ColorType); c = sf.getCanvas(); c.translate(-x0, -y0); c.drawPath(P, paint((255, 255, 255))); sf.flushAndSubmit(); sd = _sdf(a[:, :, 0]) + grow
    X, Y = [q.astype(np.float32) for q in np.meshgrid(np.arange(x1 - x0), np.arange(y1 - y0))]; return _pack(_finish(sd, X, Y, 60, x0, y0, seed, dry, bleed, rough), X / (x1 - x0), x0, y0, (x1, y1))
def bloom(x, y, r, seed=0, tone=.6, soft=.16, wob=.24):             # 물 먹은 먹이 번진 자리: 가장자리에 진한 테
    R = int(r * 1.45); f, c = _tiles(2 * R, 2 * R, seed); Y, X = np.mgrid[-R:R, -R:R].astype(np.float32); d = np.hypot(X, Y) / r + (c * .8 + f * .10) * wob; k = np.clip((1 - d) / soft + .5, 0, 1); D = k * (tone * (.72 + .16 * c)) + tone * .55 * np.exp(-((d - 1) / .035) ** 2); return _pack(np.clip(D, 0, 1), np.clip(d, 0, 1), int(x) - R, int(y) - R, (x, y))
def ridge(pts, base, tone=.42, seed=0):                             # 능선 아래로 옅어지는 산. 옆과 아래는 물에 풀린 듯 흐려진다
    p, _ = resample(pts, 80); x0, x1 = int(p[:, 0].min()) - 8, int(p[:, 0].max()) + 8; y0, y1 = int(p[:, 1].min()) - 8, int(base) + 40; Y, X = np.mgrid[y0:y1, x0:x1].astype(np.float32); f, c = _tiles(*Y.shape, seed); c2 = noise2(*Y.shape, 46, np.random.default_rng(seed), 3); top = np.interp(X[0], p[:, 0], p[:, 1])[None]; u = (Y - top) / np.maximum(40, base - top) + c2 * .16; side = np.minimum(X - x0, x1 - X) - np.clip(Y - top, 0, 1e4) * .30 + c2 * 16
    D = np.clip((Y - top) / 5, 0, 1) * tone * np.clip(1 - u, 0, 1) ** 1.1 * (1 + .30 * c2 + .1 * f) * np.clip(side / 60 + .35, 0, 1) ** 1.3; return _pack(np.clip(D, 0, 1), (X - x0) / (x1 - x0), x0, y0, (x1, y1))
def seal(t, x, y, z, seed=0):                                        # 도장: 붉은 네모에 글자를 파낸다. 인주가 덜 묻은 티까지
    P = skia.Path(); P.addRoundRect(skia.Rect(x, y, x + z, y + z), z * .05, z * .05); w = bwidth(t, z * 1.02); T_ = skia.Path(); q = x + z / 2 - w / 2
    for c in t: fo = font(bfont(c), z * 1.02); g = fo.unicharToGlyph(ord(c)); p = fo.getPath(g); T_.addPath(p, q, 0) if p else None; q += fo.getWidths([g])[0]
    b = T_.computeTightBounds(); A = skia.Matrix(); k = min(.84 * z / b.width(), .80 * z / b.height()); A.setScaleTranslate(k, k, x + z / 2 - (b.left() + b.right()) / 2 * k, y + z / 2 - (b.top() + b.bottom()) / 2 * k); T2 = skia.Path(); T_.transform(A, T2); T2.setFillType(skia.PathFillType.kWinding); m = solid(skia.Op(P, T2, skia.PathOp.kDifference_PathOp), seed, 0, 0, 1.2); f, c = _tiles(*m.D.shape, seed + 5); m.D = (m.D * np.clip(1.25 - .55 * (f > 1.25) - .5 * (c + f * .5 > 1.7), 0, 1) * .97).clip(0, 255).astype(np.uint8); m.T[:] = 0; return m
def merge(items):                                                 # 여러 붓질을 한 장으로 (차례대로 그려지는 순서 유지)
    x0, y0 = min(m.x for m, _ in items), min(m.y for m, _ in items); x1, y1 = max(m.x + m.D.shape[1] for m, _ in items), max(m.y + m.D.shape[0] for m, _ in items); K = np.zeros((y1 - y0, x1 - x0), np.float32); T = np.ones_like(K); n = len(items)
    for i, (m, tn) in enumerate(items): lay(K, m.D, m.T, m.x - x0, m.y - y0, np.float32(2), np.float32(tn), np.float32(.1)); sl = np.s_[m.y - y0:m.y - y0 + m.D.shape[0], m.x - x0:m.x - x0 + m.D.shape[1]]; T[sl] = np.where(m.D > 20, np.minimum(T[sl], (i + m.T / 255.) / n), T[sl])
    return _pack(K, T, x0, y0, items[-1][0].end)
def paper_tex(h, w, seed=8):
    """화선지: 따뜻한 흰색, 구름 얼룩, 긴 섬유, 티"""
    r = np.random.default_rng(seed); c, f = noise2(h, w, 260, r, 4), noise2(h, w, 3, r, 2); p = np.array([221, 236, 242], np.float32) + (c * 2.6 + f * 2.2)[..., None]; a = np.zeros((h, w), np.uint8)
    for _ in range(1500): x, y, t, l = r.uniform(0, w), r.uniform(0, h), r.uniform(0, math.pi), r.uniform(20, 90); k = r.uniform(-.02, .02); q = [(x + math.cos(t + k * i) * l * i / 8, y + math.sin(t + k * i) * l * i / 8) for i in range(9)]; cv2.polylines(a, [np.int32(np.array(q) * 16)], False, int(r.uniform(30, 120)), 1, cv2.LINE_AA, 4)
    p -= (a.astype(np.float32) / 255 * 15)[..., None]; s = np.zeros((h, w), np.uint8)
    for _ in range(260): cv2.circle(s, (int(r.uniform(0, w)), int(r.uniform(0, h))), int(r.uniform(1, 3)), int(r.uniform(40, 130)), -1, cv2.LINE_AA)
    p -= (cv2.GaussianBlur(s, (0, 0), .8).astype(np.float32) / 255)[..., None] * np.array([70, 50, 40], np.float32); return p.astype(np.float32)
def cached(name, fn, ver=""):
    """만든 붓질 묶음을 저장해 두고 다시 쓴다"""
    import inspect; key = hashlib.md5((inspect.getsource(fn) + Path(__file__).read_text(encoding="utf8") + ver).encode()).hexdigest()[:10]; p = CACHE / f"ink-{name}-{key}.pkl"
    if not p.exists():
        CACHE.mkdir(parents=True, exist_ok=True); [o.unlink(missing_ok=True) for o in CACHE.glob(f"ink-{name}-*.pkl")]; v = fn(); t = p.with_suffix(f".{hashlib.md5(name.encode()).hexdigest()[:4]}.tmp"); t.write_bytes(pickle.dumps([[(k, (m.x, m.y, m.D, m.T, m.end)) for k, m in v.items()]])); t.replace(p)
    return {k: Mark(*m) for k, m in pickle.loads(p.read_bytes())[0]}
