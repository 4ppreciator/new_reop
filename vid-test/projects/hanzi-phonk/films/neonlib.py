"""네온 엔진. 간판을 '벽(반사율·굴곡) + 회로(켜고 끄는 유리관 묶음)'로 미리 구워 두고, 프레임마다 회로 밝기만 곱해 더한다.
빛은 더해지는 성질이라 회로별로 따로 구워도 결과가 정확하다. 1px = 1mm 로 본다. 좌표는 화면 좌표(1080×1920)이고 사방에 여백 M 이 더 있다."""
import math, hashlib, inspect, json
import numpy as np, cv2, numba as nb, scipy.signal as ss
from common import *
CACHE = ROOT / "local/cache"; M = 80; WW, WH = W + 2 * M, H + 2 * M; GY = 1742 + M

# ---- 빠른 계산 ----
@nb.njit(cache=True, fastmath=True, error_model="numpy")
def seg_dist(d, t, pts, arc, brk, R, x0, y0):
    h, w = d.shape
    for i in range(len(pts) - 1):
        if brk[i]: continue
        ax, ay, bx, by = pts[i, 0] - x0, pts[i, 1] - y0, pts[i + 1, 0] - x0, pts[i + 1, 1] - y0; dx, dy = bx - ax, by - ay; L = dx * dx + dy * dy + 1e-9
        for y in range(max(0, int(min(ay, by) - R)), min(h, int(max(ay, by) + R) + 2)):
            for x in range(max(0, int(min(ax, bx) - R)), min(w, int(max(ax, bx) + R) + 2)):
                u = ((x - ax) * dx + (y - ay) * dy) / L; u = 0. if u < 0 else 1. if u > 1 else u
                q = math.sqrt((x - ax - u * dx) ** 2 + (y - ay - u * dy) ** 2)
                if q < d[y, x]: d[y, x] = q; t[y, x] = arc[i] + (arc[i + 1] - arc[i]) * u
@nb.njit(cache=True, fastmath=True, error_model="numpy")
def add_wl(L, ya, xa, wl, cy, cx, k):
    x0, x1 = max(xa, cx), min(xa + L.shape[1], cx + wl.shape[1])
    if x1 <= x0: return
    for y in range(max(ya, cy), min(ya + L.shape[0], cy + wl.shape[0])):
        a = L[y - ya, x0 - xa:x1 - xa]; b = wl[y - cy, x0 - cx:x1 - cx]
        for i in range(len(a)): a[i] += b[i] * k
@nb.njit(cache=True, fastmath=True, error_model="numpy")
def add_sp(out, ya, xa, sp, tm, cy, cx, k, run):
    for y in range(max(ya, cy), min(ya + out.shape[0], cy + sp.shape[0])):
        for x in range(max(xa, cx), min(xa + out.shape[1], cx + sp.shape[1])):
            g = k
            if run < 1:
                t = tm[y - cy, x - cx] / 255.; q = (run - t) * 26 + .5; q = 0. if q < 0 else 1. if q > 1 else q; e = (t - run) * 22; g = k * q + 1.6 * math.exp(-e * e) * (1. if run > .01 else 0.)
            if g > 0:
                for c in range(3): out[y - ya, x - xa, c] += sp[y - cy, x - cx, c] * g
@nb.njit(cache=True, fastmath=True, error_model="numpy")
def fin(out, base, alb, LG, cols, ya, xa):
    h, w = out.shape[:2]; n = len(cols); t = np.empty((3, w), np.float32)
    for y in range(h):
        t[:] = 0
        for i in range(n):
            l = LG[i, y]
            for c in range(3):
                k = cols[i, c]; q = t[c]
                for x in range(w): q[x] += l[x] * k
        B, A, O = base[y + ya], alb[y + ya], out[y]
        for x in range(w):
            for c in range(3): O[x, c] = B[x + xa, c] + t[c, x] * A[x + xa, c]
@nb.njit(cache=True, fastmath=True, error_model="numpy")
def add_bl(out, bl, oy, ox, cb, cg, cr):
    for y in range(max(0, -oy), min(out.shape[0], bl.shape[0] - oy)):
        for x in range(max(0, -ox), min(out.shape[1], bl.shape[1] - ox)): v = bl[y + oy, x + ox]; out[y, x, 0] += v * cb; out[y, x, 1] += v * cg; out[y, x, 2] += v * cr
@nb.njit(cache=True, fastmath=True, error_model="numpy")
def grade(img, hz, ra, rb, vig, noise, ex, rk, out):
    """선형광 → 화면. 공기 중 번짐, 빛 받은 빗줄기, 비네트, 필름 곡선, 알갱이. (폭×3) 한 줄 배열"""
    for y in range(out.shape[0]):
        I, Z, A, B, V, G, O = img[y], hz[y], ra[y], rb[y], vig[y], noise[y], out[y]
        for i in range(len(O)):
            r = (np.float32(A[i]) + np.float32(B[i])) * rk; x = (I[i] + Z[i] * (np.float32(1) + r * np.float32(1.7)) + r * np.float32(.010)) * V[i] * ex * np.float32(1.15)
            x = x if x > 0 else np.float32(0); d = np.float32(1) + x * (np.float32(1) + x * (np.float32(.5) + x * (np.float32(.16667) + x * np.float32(.05)))); p = np.float32(255) * np.sqrt(np.float32(1) - np.float32(1) / d) + G[i]
            O[i] = np.uint8(p if p > 0 and p < 255 else np.float32(255) if p >= 255 else np.float32(0))
r3 = lambda a: np.repeat(a[..., None], 3, -1).reshape(a.shape[0], -1)
NOISE = (np.random.default_rng(3).standard_normal((H + 256, (W + 256) * 3)) * 1.5 + .5).astype(np.float32)
_yy, _xx = np.mgrid[0:H, 0:W].astype(np.float32); VIG = r3(np.clip(1 - .34 * ((_xx / W - .5) ** 2 * 1.6 + (_yy / H - .5) ** 2 * 2.2), .3, 1).astype(np.float32))
def _rain(h, n, ln, wd, seed):                                # 위아래로 이어 붙는 빗줄기 (h+화면 높이까지 펼쳐 둔다)
    r = np.random.default_rng(seed); a = np.zeros((h * 3, W), np.uint8)
    for _ in range(n):
        x, y, l, b = r.uniform(4, W - 4), r.uniform(h, 2 * h), ln * r.uniform(.6, 1.2), int(r.uniform(60, 255)); cv2.line(a, (int(x * 16), int(y * 16)), (int((x + l * .035) * 16), int((y + l) * 16)), b, wd, cv2.LINE_AA, 4)
    t = np.maximum(a[h:2 * h], a[2 * h:]); return r3(np.concatenate([t, t])[:h + H])
RA, RB = _rain(2200, 210, 120, 2, 1), _rain(1950, 370, 62, 1, 2)

def lin(h, k=1.): c = np.array(hexc(h)) / 255.; return tuple(((c ** 2.2) * k)[::-1].astype(float))          # BGR 선형광
# 기체와 형광 도료 색. True 는 투명 유리(네온 주황, 아르곤 파랑만 가능)
GAS = {"neon": ("#ff3205", True), "argon": ("#3f74ff", True), "cyan": ("#12f5e2", False), "pink": ("#ff2f92", False), "green": ("#4dff70", False), "amber": ("#ffa61e", False), "violet": ("#a44cff", False), "white": ("#ffdcaa", False), "red": ("#ff1420", False)}

def noise2(h, w, cell, rng, oct=4):
    out = np.zeros((h, w), np.float32); a = 1.
    for o in range(oct):
        c = max(1, cell / 2 ** o); g = rng.standard_normal((int(h / c) + 3, int(w / c) + 3)).astype(np.float32); out += a * cv2.resize(g, (w, h), interpolation=cv2.INTER_CUBIC); a *= .5
    return out / 1.4

# ---- 간판 만들기 ----
class World:
    def __init__(s, seed=1, ground=True, wall="brick"):
        h, w = s.h, s.w = WH, WW; s.G = GY if ground else None; rng = s.rng = np.random.default_rng(seed); s.C, s.tex = {}, []
        n1, n2 = noise2(h, w, 90, rng), noise2(h, w, 7, rng, 3); alb = np.empty((h, w, 3), np.float32); y, x = np.mgrid[0:h, 0:w]
        if wall == "brick":
            bw, bh, m = 232, 74, 9; row = y // bh; xo = x + (row % 2) * bw // 2; cx = xo // bw; u, v = xo % bw, y % bh
            e = np.minimum(np.minimum(u, bw - u), np.minimum(v, bh - v)).astype(np.float32) + n2 * 1.3; mort = np.clip((m - e) / 4., 0, 1); idh = ((cx * 7919 + row * 104729 + seed * 31) % 1000) / 1000.
            tilt = ((cx * 31 + row * 17) % 13 / 13. - .5); hgt = -mort * 7 + n2 * 1.5 + n1 * 1.2 + (1 - mort) * tilt * (u / bw - .5) * 7
            alb[:] = np.stack([.15 + .06 * idh, .17 + .06 * idh, .27 + .14 * idh], -1) * (1 + .16 * n1 + .15 * n2)[..., None]; alb = alb * (1 - mort[..., None]) + np.array([.15, .155, .165]) * mort[..., None] * (1 + .1 * n2)[..., None]
        elif wall == "tile":                                      # 작은 타일
            q = 64; u, v = x % q, y % q; e = np.minimum(np.minimum(u, q - u), np.minimum(v, q - v)).astype(np.float32); mort = np.clip((4 - e) / 2., 0, 1); idh = ((x // q * 7919 + y // q * 104729 + seed) % 1000) / 1000.; hgt = np.minimum(e, 7) * .8 + (idh - .5) * (u - q / 2) * .06 + n2 * .3
            alb[:] = (np.array([.24, .23, .20]) * (1 + .22 * (idh[..., None] - .5)) * (1 + .1 * n1)[..., None]); alb = alb * (1 - .6 * mort[..., None])
        else:                                                     # 셔터
            hgt = (np.sin((y % 58) / 58. * math.pi) ** .6 * 9).astype(np.float32) + n2 * .5; alb[:] = np.array([.25, .22, .21]) * (1 + .10 * n1 + .05 * n2)[..., None]; rust = np.clip(noise2(h, w, 60, rng) - 1.0, 0, 1)[..., None]; alb = alb * (1 - rust) + np.array([.06, .10, .22]) * rust
        alb *= np.clip(1 - .13 * np.clip(noise2(1, w, 26, rng, 3), 0, 2) - .1 * np.clip(n1, -1, 2), .4, 1.3)[..., None]
        s.alb = np.clip(alb, .01, 1).astype(np.float32); s.gloss = np.clip(.5 + .35 * n1 + .25 * n2, .05, 1.4) * (1.8 if wall == "tile" else 1); gy, gx = np.gradient(hgt.astype(np.float32)); s.nx, s.ny = -gx, -gy; s.sh = np.ones((h, w), np.float32)
    def _mask(s, fn):
        a = np.zeros((s.h, s.w, 4), np.uint8); sf = skia.Surface(a, skia.kBGRA_8888_ColorType); c = sf.getCanvas(); c.translate(M, M); fn(c, paint((255, 255, 255))); sf.flushAndSubmit(); return a[:, :, 0].astype(np.float32) / 255
    def _shadow(s, m, dy, sg, k=.72): A = np.float32([[1, 0, 10], [0, 1, dy]]); q = cv2.GaussianBlur(cv2.warpAffine(m, A, (s.w, s.h)), (0, 0), sg); s.sh = s.sh * (1 - k * q * (1 - m))
    def board(s, x, y, w, h, colr, r=26, rim="#22222a", rivets=True):
        m = s._mask(lambda c, p: c.drawRoundRect(skia.Rect(x, y, x + w, y + h), r, r, p)); s._shadow(m, 34, 24); n, f = noise2(s.h, s.w, 40, s.rng), noise2(s.h, s.w, 4, s.rng, 2)
        inner = s._mask(lambda c, p: c.drawRoundRect(skia.Rect(x + 9, y + 9, x + w - 9, y + h - 9), r - 7, r - 7, p)); a = m[..., None]; pc = np.array(lin(colr), np.float32) * np.clip(1 + .15 * n + .05 * f, .5, 1.5)[..., None]
        chip = np.clip(noise2(s.h, s.w, 34, s.rng) - 1.9, 0, .6)[..., None] * 1.6; pc = pc * (1 - chip) + np.array([.035, .06, .13], np.float32) * chip
        s.alb = s.alb * (1 - a) + (pc * inner[..., None] + np.array(lin(rim), np.float32) * (1 - inner[..., None])) * a
        hh = cv2.GaussianBlur(m, (0, 0), 3) * 10 - cv2.GaussianBlur(inner, (0, 0), 2) * 4 + f * .12; gy, gx = np.gradient(hh); s.nx, s.ny = s.nx * (1 - m) - gx * m, s.ny * (1 - m) - gy * m; s.gloss = s.gloss * (1 - m) + (.55 + .2 * n) * m
        if rivets: [s.dome(px, py, 7, (.2, .2, .22)) for px in (x + 24, x + w - 24) for py in (y + 24, y + h - 24)]
    def dome(s, px, py, r, col_):
        px += M; py += M; x0, y0 = int(px - r - 2), int(py - r - 2); n = 2 * int(r) + 5; Y, X = np.mgrid[y0:y0 + n, x0:x0 + n]; sl = np.s_[y0:y0 + n, x0:x0 + n]
        if s.alb[sl].shape[:2] != (n, n): return
        d = np.hypot(X - px, Y - py); k = np.clip(r - d + .5, 0, 1); q = np.clip(d / r, 0, .98); nz = np.sqrt(1 - q * q); s.alb[sl] = s.alb[sl] * (1 - k[..., None]) + np.array(col_) * k[..., None]; s.nx[sl] = s.nx[sl] * (1 - k) + (X - px) / r / nz * k; s.ny[sl] = s.ny[sl] * (1 - k) + (Y - py) / r / nz * k
    def rod(s, pts, r, col_=(.07, .075, .08), shadow=True):         # 배수관·전선
        P = np.asarray(pts, float) + M; d = np.full((s.h, s.w), 1e3); t = np.zeros_like(d); seg_dist(d, t, P, np.zeros(len(P)), np.zeros(len(P), bool), r + 3, 0, 0); m = np.clip(r - d + .5, 0, 1).astype(np.float32)
        if shadow: s._shadow(m, 8 + r, 5 + r * .6)
        u = np.clip(d / r, 0, .97); gy, gx = np.gradient(d); nz = np.sqrt(1 - u * u); s.alb = s.alb * (1 - m[..., None]) + np.array(col_, np.float32) * m[..., None]; s.nx = (s.nx * (1 - m) + gx * u / nz * m).astype(np.float32); s.ny = (s.ny * (1 - m) + gy * u / nz * m).astype(np.float32); s.gloss = s.gloss * (1 - m) + 1.2 * m
    def painted(s, path, colr, a=1.): m = s._mask(lambda c, p: c.drawPath(path, p))[..., None] * a; s.alb = s.alb * (1 - m) + np.array(lin(colr), np.float32) * m     # 판에 칠한 글자
    # ---- 유리관 ----
    def tube(s, name, lines, gas="cyan", R=13., k=1., ghost=1., caps=True, ties=True, seg=1, tm=None):
        """lines: 중심선 목록. seg>1 이면 여러 회로로 나눠 빛이 관을 따라 달린다"""
        lines = [np.asarray(l, float) for l in lines]
        if seg > 1:
            l = lines[0]; L = np.r_[0, np.cumsum(np.hypot(*np.diff(l, axis=0).T))]
            for i in range(seg):
                a, b = L[-1] * i / seg, L[-1] * (i + 1) / seg; q = np.r_[a, L[(L > a) & (L < b)], b]; s.tube(f"{name}#{i}", [np.stack([np.interp(q, L, l[:, 0]), np.interp(q, L, l[:, 1])], 1)], gas, R, k, ghost, False, ties)
            return
        lines = [l + M for l in lines]; pad = int(R + 5); P = np.concatenate(lines); brk = np.zeros(len(P), bool); arc = []; i = 0
        for l in lines: q = np.r_[0, np.cumsum(np.hypot(*np.diff(l, axis=0).T))]; arc.append(q / max(q[-1], 1e-6)); i += len(l); brk[i - 1] = True
        x0, y0, x1, y1 = int(P[:, 0].min()) - pad, int(P[:, 1].min()) - pad, int(P[:, 0].max()) + pad + 2, int(P[:, 1].max()) + pad + 2; d = np.full((y1 - y0, x1 - x0), 1e3); t = np.ones_like(d); seg_dist(d, t, P, np.concatenate(arc), brk, R + 3, x0, y0); blk, tie = [], []
        for l in lines:
            if caps and np.hypot(*(l[0] - l[-1])) > 2:
                for a, b in ((l[0], l[1]), (l[-1], l[-2])): v = (b - a) / (np.hypot(*(b - a)) + 1e-9); blk.append((a - v * R * .2, a + v * R * .35))
            if ties:
                L = np.r_[0, np.cumsum(np.hypot(*np.diff(l, axis=0).T))]
                for q in np.arange(70, L[-1] - 40, 190): i = np.searchsorted(L, q) - 1; u = (q - L[i]) / (L[i + 1] - L[i]); p = l[i] * (1 - u) + l[i + 1] * u; v = (l[i + 1] - l[i]) / (L[i + 1] - L[i]); n = np.array([-v[1], v[0]]); tie.append((p - n * (R + 3), p + n * (R + 3)))
        s._put(name, gas, R, d, tm(x0 - M, y0 - M, x1 - x0, y1 - y0) if tm else t, x0, y0, k, ghost, blk, tie)
    def path(s, name, pth, gas="white", R=7., k=1., ghost=1., tm=None):
        """가는 글꼴의 뼈대를 따라 관을 입힌다"""
        q = 3; b = pth.computeTightBounds(); pad = int(R + 5); x0, y0, x1, y1 = int(b.left()) - pad, int(b.top()) - pad, int(b.right()) + pad + 2, int(b.bottom()) + pad + 2; a = np.zeros(((y1 - y0) * q, (x1 - x0) * q, 4), np.uint8); sf = skia.Surface(a, skia.kBGRA_8888_ColorType); c = sf.getCanvas(); c.scale(q, q); c.translate(-x0, -y0); c.drawPath(pth, paint((255, 255, 255))); sf.flushAndSubmit()
        d = cv2.distanceTransform((a[:, :, 0] < 128).astype(np.uint8), cv2.DIST_L2, 5); d = cv2.resize(d, (x1 - x0, y1 - y0), interpolation=cv2.INTER_AREA).astype(float) / q + .9; t = np.repeat(np.linspace(0, 1, x1 - x0)[None], y1 - y0, 0)
        s._put(name, gas, R, d, tm(x0, y0, x1 - x0, y1 - y0) if tm else t, x0 + M, y0 + M, k, ghost)
    def text(s, name, t, x, y, size, gas="white", R=7., align="l", k=1., ghost=1., fn="T", track=0.): s.path(name, tpath(t, x, y, fn, size, align, track), gas, R, k, ghost); return twidth(t, fn, size, track)
    def fat(s, name, pth, gas, R, inset, face=None, k=1., ghost=1., tm=None, fa=1., glow=0.):
        """굵은 글자·획: 칠한 면 + 안쪽으로 들인 관 고리(한 곳이 트여 있고 양 끝은 검은 전극)"""
        if face: s.painted(pth, face, fa)
        q = skia.Path(); skia.Paint(Style=skia.Paint.kStroke_Style, StrokeWidth=inset * 2, StrokeJoin=skia.Paint.kMiter_Join).getFillPath(pth, q); L = []
        for o in outline(skia.Op(pth, q, skia.PathOp.kDifference_PathOp)):
            if len(o) < 14: continue
            n = len(o) - 1; e = np.exp(-(np.arange(-9, 10) / 2.6) ** 2 / 2); e /= e.sum(); z = np.stack([np.convolve(np.r_[o[n - 9:n, i], o[:n, i], o[:9, i]], e, "valid") for i in (0, 1)], 1); g = max(1, int(R * .9 / 4)); z = np.roll(z, -int(n * .5 / 4), 0) if n > 60 else z; L.append(z[g:-g] if n > 5 * g else np.r_[z, z[:1]])
        if glow:                                                     # 면발광: 켜졌을 때만 획 안쪽이 은은하게 찬다
            m = s._mask(lambda c, p: c.drawPath(pth, p)); ys, xs = np.where(m.any(1))[0], np.where(m.any(0))[0]; y0, y1, x0, x1 = ys[0], ys[-1] + 1, xs[0], xs[-1] + 1; t = tm(x0 - M, y0 - M, x1 - x0, y1 - y0) if tm else np.zeros((y1 - y0, x1 - x0)); s._c(name, gas)["sp"].append((y0, x0, (m[y0:y1, x0:x1, None] * np.array(lin(GAS[gas][0])) * glow).astype(np.float32), (np.clip(t, 0, 1) * 255).astype(np.uint8)))
        if L: s.tube(name, L, gas, R, k, ghost, tm=tm)
    def glyph(s, name, strokes, x, y, size, gas, R=12, inset=30, face=None, ghost=1., fa=1., k=1., glow=0.):
        """획마다 회로 하나. 달리는 빛은 획을 쓰는 방향으로 간다"""
        A = skia.Matrix(); A.setScaleTranslate(size / 1000, size / 1000, x, y)
        for i, st in enumerate(strokes):
            P = skia.Path(); stroke_path(st).transform(A, P); s.fat(f"{name}{i}", P, gas, R, inset, face, k, ghost, order(st, x, y, size), fa, glow)
    def bulbs(s, name, pts, gas="amber", r=8, k=1., phases=4):        # 테두리 전구. 번호대로 회로를 나눠 뛰게 한다
        colr = np.array(lin(GAS[gas][0]))
        for j, (px, py) in enumerate(pts):
            s.dome(px, py, r, (.36, .38, .4)); e = s._c(f"{name}{j % phases}", gas); n = int(r + 4); x0, y0 = int(px + M) - n, int(py + M) - n; m = 2 * n + 1
            if x0 < 0 or y0 < 0 or x0 + m > s.w or y0 + m > s.h: continue
            Y, X = np.mgrid[y0:y0 + m, x0:x0 + m]; d = np.hypot(X - px - M, Y - py - M); q = np.clip(r - d + .5, 0, 1); e["em"][y0:y0 + m, x0:x0 + m] += (q * .13 * k).astype(np.float32); e["sp"].append((y0, x0, (q[..., None] * (colr * 2.2 + np.exp(-(d / r * 1.6) ** 2)[..., None] * 2.5) * k).astype(np.float32), np.zeros((m, m), np.uint8)))
    def _c(s, name, gas): return s.C.setdefault(name, dict(gas=gas, em=np.zeros((s.h, s.w), np.float32), sp=[]))
    def _bar(s, sp, a, b, r, X0, Y0, colr, k, ghost):                   # 불빛 앞을 가리는 어두운 부품
        h, w = sp.shape[:2]; d = np.full((h, w), 1e3); t = np.zeros_like(d); seg_dist(d, t, np.array([a, b], float), np.zeros(2), np.array([False, True]), r + 3, X0, Y0); m = np.clip(r - d + .5, 0, 1).astype(np.float32) * k; sp *= (1 - m)[..., None]; sl = np.s_[Y0:Y0 + h, X0:X0 + w]; m = m * ghost
        u = np.clip(d / r, 0, .98); gy, gx = np.gradient(d); s.alb[sl] = s.alb[sl] * (1 - m[..., None]) + np.array(colr, np.float32) * m[..., None]; s.nx[sl] = s.nx[sl] * (1 - m) + gx * u * m; s.ny[sl] = s.ny[sl] * (1 - m) + gy * u * m
    def _put(s, name, gas, R, d, t, x0, y0, k, ghost, blk=(), tie=()):
        hx, clear = GAS[gas]; X0, Y0, X1, Y1 = max(0, x0), max(0, y0), min(s.w, x0 + d.shape[1]), min(s.h, y0 + d.shape[0])
        if X1 <= X0 or Y1 <= Y0: return
        d, t = d[Y0 - y0:Y1 - y0, X0 - x0:X1 - x0], t[Y0 - y0:Y1 - y0, X0 - x0:X1 - x0]; sl = np.s_[Y0:Y1, X0:X1]; cov = np.clip(R - d + .5, 0, 1).astype(np.float32); u = np.clip(d / R, 0, .985); gy, gx = np.gradient(d); g = np.sqrt(gx * gx + gy * gy) + 1e-6; nz = np.sqrt(1 - u * u); nx, ny = gx / g * u / nz, gy / g * u / nz; rim = np.exp(-((u - .9) / .07) ** 2) * cov
        if ghost > 0:                                                # 꺼져 있을 때의 유리관과 그림자
            full_ = np.zeros((s.h, s.w), np.float32); full_[sl] = cov * ghost; s._shadow(full_, 15, 7, .6); c = cov * ghost; A = np.array([.40, .42, .43] if not clear else [.10, .11, .12], np.float32)
            s.alb[sl] = s.alb[sl] * (1 - c[..., None]) + A * c[..., None]; s.nx[sl] = s.nx[sl] * (1 - c) + nx * c; s.ny[sl] = s.ny[sl] * (1 - c) + ny * c; s.gloss[sl] = s.gloss[sl] * (1 - c) + 1.6 * c; s.sh[sl] = s.sh[sl] * (1 - c) + c
            spec = np.exp(-(((gx / g * u) + .42) ** 2 + ((gy / g * u) + .5) ** 2) / .02) * cov; s.tex.append((sl, ((rim * .016 + spec * .13) * ghost).astype(np.float32)))
        if clear: glow = np.clip(1 - (u / .84) ** 2, 0, 1) ** .55 * 5.6 + rim * .35                      # 투명관: 유리 안쪽의 기체 기둥
        else: glow = np.clip((.93 - u) / .10, 0, 1) * (.72 + .28 * nz) * 4.4 + rim * .8                       # 도료관: 관 전체가 빛난다
        colr = np.array(lin(hx)); hot = np.exp(-(u / (.42 if clear else .55)) ** 2) * cov; sp = (glow * cov)[..., None] * colr + (hot * (1.15 if clear else 1.9))[..., None] * (colr * .45 + .33); em = np.clip(1.6 - d, 0, 1.6).astype(np.float32); Y, X = np.mgrid[Y0:Y1, X0:X1]
        for a, b in tie: s._bar(sp, a, b, 1.5, X0, Y0, (.11, .11, .12), .8, ghost)
        for a, b in blk: s._bar(sp, a, b, R * 1.12, X0, Y0, (.02, .02, .022), 1., ghost); em *= np.clip(np.hypot(X - (a[0] + b[0]) / 2, Y - (a[1] + b[1]) / 2) - R, 0, 1)
        e = s._c(name, gas); e["em"][sl] += em * k * (R / 13) ** .8; e["sp"].append((Y0, X0, sp.astype(np.float32) * k, (np.clip(t, 0, 1) * 255).astype(np.uint8)))
    # ---- 굽기: 회로마다 벽에 닿는 빛과 공기 중 번짐을 계산 ----
    def bake(s, d, h0=44., wall=1.):
        nz = 1 / np.sqrt(1 + s.nx ** 2 + s.ny ** 2); nx, ny = s.nx * nz, s.ny * nz; amb = np.array([.040, .0215, .0165], np.float32) * 1.15; sky = np.clip(.55 + .45 * nz - .25 * ny, 0, 2); base = s.alb * amb * sky[..., None] * s.sh[..., None]
        for sl, v in s.tex: base[sl] += v[..., None] * np.array([1., .72, .62], np.float32) * .55
        G = s.G or s.h
        if s.G: s._street(base); np.save(d / "pud.npy", s.pud); np.save(d / "agg.npy", s.agg)
        q = 4; w4, h4 = s.w // q, s.h // q; rad = 190; Y, X = np.mgrid[-rad:rad + 1, -rad:rad + 1].astype(np.float32); hh = h0 / q; r2 = hh * hh + X * X + Y * Y; norm = lambda k: k / k.sum(); kz, kx, ky = hh / r2 ** 1.5, -X / r2 ** 1.5, -Y / r2 ** 1.5
        far = norm(1 / (1 + (np.sqrt(X * X + Y * Y) / 46) ** 2.4)); g1 = norm(np.exp(-(X * X + Y * Y) / 2 / 3.2 ** 2)); g2 = norm(np.exp(-(X * X + Y * Y) / 2 / 13. ** 2)); sheen = norm(np.exp(-(X * X / 2 / 2.2 ** 2 + Y * Y / 2 / 7. ** 2))); KF = [np.fft.rfft2(np.pad(k, ((0, h4 - 1), (0, w4 - 1)))) for k in (kz, kx, ky, far, sheen, g1, g2)]; shp = (h4 + 2 * rad, w4 + 2 * rad)
        meta = {"G": s.G, "c": {}}; sp, tm, off = [], [], 0
        for i, (n, c) in enumerate(s.C.items()):
            m = cv2.resize(c["em"], (w4, h4), interpolation=cv2.INTER_AREA) * q * q; f = np.fft.rfft2(m, shp); r = [np.fft.irfft2(f * k, shp)[rad:rad + h4, rad:rad + w4].astype(np.float32) for k in KF]; U = lambda a: cv2.resize(a, (s.w, s.h), interpolation=cv2.INTER_LINEAR)
            E = np.maximum(0, U(r[0]) * nz + (U(r[1]) * nx + U(r[2]) * ny) * 1.2) * .085 + U(r[3]) * .62 * (.7 + .3 * nz) + U(r[4]) * s.gloss * .16; E = E * s.sh * wall; E[G:] = 0
            on = E > .004; ys, xs = np.where(on.any(1))[0], np.where(on.any(0))[0]; a, b, l, g = (ys[0], ys[-1] + 1, xs[0], xs[-1] + 1) if len(ys) else (0, 1, 0, 1); mx = max(1e-6, float(E.max())); np.save(d / f"wl{i}.npy", (np.maximum(E[a:b, l:g], 0) / mx * 65535).astype(np.uint16)); np.save(d / f"bl{i}.npy", np.maximum(r[5] * .050 + r[6] * .085 + r[3] * .15, 0).astype(np.float32)); at = []
            for y, x, v, t in c["sp"]: at.append([int(y), int(x), *t.shape, off]); sp.append(v.reshape(-1, 3)); tm.append(t.ravel()); off += t.size
            cl = np.array(lin(GAS[c["gas"]][0])); cl = cl * .9 + .1 * cl.max() * np.array([.8, .9, 1.]); meta["c"][n] = dict(i=i, gas=c["gas"], col=[float(v) for v in cl], wl=[int(a), int(l), mx / 65535], at=at)
        np.save(d / "sp.npy", np.concatenate(sp)); np.save(d / "tm.npy", np.concatenate(tm)); np.save(d / "base.npy", base.astype(np.float32)); np.save(d / "alb.npy", s.alb.astype(np.float32)); (d / "meta.json").write_text(json.dumps(meta))
    def _street(s, base):
        G, h, w = s.G, s.h - s.G, s.w; n = noise2(h, w, 170, s.rng, 3) + .35 * noise2(h, w, 40, s.rng, 2); f = noise2(h, w, 2.2, s.rng, 2); y = np.linspace(0, 1, h)[:, None]; s.pud = np.clip((n + .75 - .5 * np.abs(y - .4)) * 1.5, 0, 1).astype(np.float32); s.agg = np.clip(.72 + .32 * f, .2, 1.8).astype(np.float32); base[G:] = np.array([.0060, .0036, .0030]) * s.agg[..., None]; base[G - 30:G] *= .5; base[G:G + 14] *= 2.6

def outline(path, step=4.):                                       # skia 경로 → 닫힌 중심선들
    pm = skia.PathMeasure(path, True); out = []
    while True:
        L = pm.getLength()
        if L > 6: q = np.linspace(0, L, max(8, int(L / step))); a = np.array([(lambda p: (p.x(), p.y()))(pm.getPosTan(float(min(v, L - 1e-3)))[0]) for v in q]); a[-1] = a[0]; out.append(a)
        if not pm.nextContour(): break
    return out
def order(st, x, y, size):                                        # 획을 쓰는 순서(0~1) 지도
    def f(x0, y0, w, h):
        q = 4; t = np.ones((h // q + 1, w // q + 1), np.float32)
        for p in np.linspace(1, .04, 25):
            a = np.zeros((*t.shape, 4), np.uint8); sf = skia.Surface(a, skia.kBGRA_8888_ColorType); c = sf.getCanvas(); c.scale(1 / q, 1 / q); c.translate(x - x0, y - y0); c.scale(size / 1000, size / 1000); c.drawPath(stroke_path(st, p), paint((255, 255, 255))); sf.flushAndSubmit(); t[cv2.dilate(a[:, :, 0], np.ones((3, 3), np.uint8)) > 60] = p
        return cv2.resize(t, (w, h), interpolation=cv2.INTER_LINEAR)
    return f
def rnd(pts, r=26, n=9):                                          # 모서리를 둥글린 꺾은선
    P = [np.array(p, float) for p in pts]; out = [P[0]]
    for a, b, c in zip(P, P[1:], P[2:]):
        u, v = a - b, c - b; lu, lv = np.hypot(*u), np.hypot(*v); q = min(r, lu / 2.05, lv / 2.05); p0, p1 = b + u / lu * q, b + v / lv * q
        for t in np.linspace(0, 1, n): out.append(p0 * (1 - t) ** 2 + 2 * b * t * (1 - t) + p1 * t * t)
    return np.array(out + [P[-1]])
def rect_dots(x, y, w, h, step):                                  # 네모 테두리를 따라 고르게 놓인 점(시계 방향)
    nx, ny = max(2, round(w / step)), max(2, round(h / step)); return [(x + w * i / nx, y) for i in range(nx)] + [(x + w, y + h * i / ny) for i in range(ny)] + [(x + w - w * i / nx, y + h) for i in range(nx)] + [(x, y + h - h * i / ny) for i in range(ny)]

# ---- 구운 간판 읽기와 찍기 ----
def baked(name, build):
    """굽기 결과를 디스크에 두고 여러 프로세스가 같이 읽는다(코드가 바뀌면 다시 굽는다)"""
    key = hashlib.md5((inspect.getsource(build) + Path(__file__).read_text(encoding="utf8")).encode()).hexdigest()[:10]; d = CACHE / f"{name}-{key}"
    if not (d / "ok").exists():
        import shutil
        for o in CACHE.glob(f"{name}-*"): shutil.rmtree(o, ignore_errors=True)
        d.mkdir(parents=True, exist_ok=True); w = build(); w.bake(d); (d / "ok").touch()
    return d
WAVE = [noise2(WH - GY, WW, c, np.random.default_rng(i), 2) for i, c in ((5, 46), (6, 70), (7, 30))]
class Sign:
    def __init__(s, d):
        L = lambda n: np.load(d / n, mmap_mode="r"); m = json.loads((d / "meta.json").read_text()); s.G = m["G"]; s.base, s.alb, s.sp, s.tm, s.C = L("base.npy"), L("alb.npy"), L("sp.npy"), L("tm.npy"), m["c"]
        for n, c in s.C.items(): c["w"], c["b"] = L(f"wl{c['i']}.npy"), L(f"bl{c['i']}.npy")
        if s.G: s.pud, s.agg = np.array(L("pud.npy")), np.array(L("agg.npy"))
    def _lv(s, lv):
        for n, v in lv.items():
            k, run = v if isinstance(v, tuple) else (v, 1.)
            if k <= .003 or run <= 0: continue
            if n in s.C: yield s.C[n], k, run
            else:
                m = sum(1 for q in s.C if q.startswith(n + "#"))
                for i in range(m):
                    r = min(1., run * m - i)
                    if r > 0: yield s.C[f"{n}#{i}"], k, r
    def shot(s, lv, x0, y0, x1, y1, f=0, shake=0.):
        """간판 좌표 [y0:y1, x0:x1] 를 선형광으로. 바닥이 보이면 젖은 길에 비친 모습까지"""
        ref = s.G is not None and y1 > s.G; yb = min(y1, s.G) if s.G else y1; ya = min(y0, max(0, s.G - int((y1 - s.G) / .62) - 60)) if ref else y0; act = list(s._lv(lv)); gs = sorted({c["gas"] for c, _, _ in act}); LG = np.zeros((max(1, len(gs)), yb - ya, x1 - x0), np.float32); cols = np.zeros((max(1, len(gs)), 3), np.float32); out = np.empty((yb - ya, x1 - x0, 3), np.float32)
        for c, k, r in act: j = gs.index(c["gas"]); cols[j] = c["col"]; add_wl(LG[j], ya, x0, c["w"], c["wl"][0], c["wl"][1], np.float32(c["wl"][2] * k * r))
        fin(out, s.base, s.alb, LG, cols, ya, x0)
        for c, k, r in act:
            for y, x, h, w, o in c["at"]:
                if y < yb and y + h > ya and x < x1 and x + w > x0: add_sp(out, ya, x0, s.sp[o:o + h * w].reshape(h, w, 3), s.tm[o:o + h * w].reshape(h, w), y, x, k, r)
        if not ref: return out
        hg = y1 - s.G; src = out[::-1]; Y, X = np.mgrid[0:hg, 0:x1 - x0].astype(np.float32); A, B, C = [np.roll(w, (int(f * v), int(f * u)), (0, 1))[:hg, x0:x1] for w, v, u in zip(WAVE, (1.7, -1.1, 2.6), (.6, -.9, 1.3))]; dep = np.linspace(.35, 1.5, hg, dtype=np.float32)[:, None]
        my = Y / .62 + (A * 3.2 + B * 4 + C * (1.2 + 15 * shake)) * dep; mx = X + (B * 2.2 + A * 1.2 + C * 5 * shake) * dep; soft = cv2.blur(cv2.GaussianBlur(src[:int(hg / .62) + 90], (0, 0), 4), (11, 101)); R = lambda im: cv2.remap(im, mx.astype(np.float32), my.astype(np.float32), cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE); p = s.pud[:hg, x0:x1, None]; g = s.base[s.G:y1, x0:x1] + (R(src) * p * .70 + R(soft) * (.10 * p + .42 * (1 - p)) * s.agg[:hg, x0:x1, None]) * np.linspace(1, .7, hg, dtype=np.float32)[:, None, None]
        return np.concatenate([out[max(0, y0 - ya):], g.astype(np.float32)]) if y0 < s.G else g[y0 - s.G:].astype(np.float32)
    def haze(s, lv, out, oy, ox):                                    # 1/4 크기 지도 위에 이 간판의 번짐을 더한다
        for c, k, q in s._lv(lv): b, g, r = [np.float32(v * k * q) for v in c["col"]]; add_bl(out, c["b"], oy, ox, b, g, r)
