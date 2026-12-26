"""A small software renderer for everything made of black brick: z-buffer, sun shadow, then a drawn-looking shader.

Triangles carry a flat normal, uv, a material id, a group id (for the building-up animation) and a per-object seed.
Materials: 0 brick wall (world-mapped courses), 1 roof tile, 2 timber, 3 opening / lattice, 4 single loose brick with
an engraved word, 5 ground (only receives shadow), 6 rafters under the eaves, 7 plain dark stone, 8 lit paper lattice.
"""
import math

import numpy as np
from numba import njit, prange

from kit import field


class Mesh:
    def __init__(self):
        self.P, self.UV, self.M, self.G, self.S, self.T = [], [], [], [], [], []

    def tri(self, a, b, c, ua=(0, 0), ub=(0, 0), uc=(0, 0), mat=0, grp=0, seed=0.0, txt=-1):
        self.P.append((a, b, c)); self.UV.append((ua, ub, uc)); self.M.append(mat); self.G.append(grp); self.S.append(seed); self.T.append(txt)

    def quad(self, a, b, c, d, uv=((0, 0), (1, 0), (1, 1), (0, 1)), **k):
        self.tri(a, b, c, uv[0], uv[1], uv[2], **k); self.tri(a, c, d, uv[0], uv[2], uv[3], **k)

    def box(self, x0, y0, z0, x1, y1, z1, mat=0, grp=0, seed=0.0, faces="xXyYzZ"):
        v = lambda i, j, k: (x1 if i else x0, y1 if j else y0, z1 if k else z0)
        dx, dy, dz = x1 - x0, y1 - y0, z1 - z0; kw = dict(mat=mat, grp=grp, seed=seed)
        if "Z" in faces: self.quad(v(0, 0, 1), v(1, 0, 1), v(1, 1, 1), v(0, 1, 1), ((0, 0), (dx, 0), (dx, dy), (0, dy)), **kw)
        if "z" in faces: self.quad(v(1, 0, 0), v(0, 0, 0), v(0, 1, 0), v(1, 1, 0), ((0, 0), (dx, 0), (dx, dy), (0, dy)), **kw)
        if "X" in faces: self.quad(v(1, 0, 1), v(1, 0, 0), v(1, 1, 0), v(1, 1, 1), ((0, 0), (dz, 0), (dz, dy), (0, dy)), **kw)
        if "x" in faces: self.quad(v(0, 0, 0), v(0, 0, 1), v(0, 1, 1), v(0, 1, 0), ((0, 0), (dz, 0), (dz, dy), (0, dy)), **kw)
        if "Y" in faces: self.quad(v(0, 1, 1), v(1, 1, 1), v(1, 1, 0), v(0, 1, 0), ((0, 0), (dx, 0), (dx, dz), (0, dz)), **kw)
        if "y" in faces: self.quad(v(0, 0, 0), v(1, 0, 0), v(1, 0, 1), v(0, 0, 1), ((0, 0), (dx, 0), (dx, dz), (0, dz)), **kw)

    def arrays(self):
        P = np.array(self.P, np.float32).reshape(-1, 3, 3); return P, np.array(self.UV, np.float32).reshape(-1, 3, 2), np.array(self.M, np.int32), np.array(self.G, np.int32), np.array(self.S, np.float32), np.array(self.T, np.int32)


def look_at(eye, target, up=(0, 1, 0)):
    e, t, u = (np.asarray(v, np.float64) for v in (eye, target, up))
    f = t - e; f /= np.linalg.norm(f); r = np.cross(f, u); r /= np.linalg.norm(r); u = np.cross(r, f)
    return np.stack([r, u, f]), e                              # rows: right, up, forward


def cam_space(P, R, e):
    return ((P.reshape(-1, 3).astype(np.float64) - e) @ R.T).reshape(P.shape)


@njit(cache=True)
def clip_near(C, U, WP, near):
    """Clip triangles (camera space) against the near plane; returns packed arrays and the source index."""
    n = len(C); oC = np.empty((n * 2, 3, 3), np.float32); oU = np.empty((n * 2, 3, 2), np.float32); oW = np.empty((n * 2, 3, 3), np.float32); src = np.empty(n * 2, np.int32); m = 0
    pc = np.empty((5, 3)); pu = np.empty((5, 2)); pw = np.empty((5, 3))
    for i in range(n):
        z0, z1, z2 = C[i, 0, 2], C[i, 1, 2], C[i, 2, 2]
        if z0 < near and z1 < near and z2 < near:
            continue
        if z0 >= near and z1 >= near and z2 >= near:
            oC[m] = C[i]; oU[m] = U[i]; oW[m] = WP[i]; src[m] = i; m += 1; continue
        k = 0
        for a in range(3):
            b = (a + 1) % 3; za, zb = C[i, a, 2], C[i, b, 2]
            if za >= near:
                pc[k] = C[i, a]; pu[k] = U[i, a]; pw[k] = WP[i, a]; k += 1
            if (za >= near) != (zb >= near):
                t = (near - za) / (zb - za); pc[k] = C[i, a] + (C[i, b] - C[i, a]) * t; pu[k] = U[i, a] + (U[i, b] - U[i, a]) * t; pw[k] = WP[i, a] + (WP[i, b] - WP[i, a]) * t; k += 1
        for j in range(1, k - 1):
            oC[m, 0] = pc[0]; oC[m, 1] = pc[j]; oC[m, 2] = pc[j + 1]; oU[m, 0] = pu[0]; oU[m, 1] = pu[j]; oU[m, 2] = pu[j + 1]; oW[m, 0] = pw[0]; oW[m, 1] = pw[j]; oW[m, 2] = pw[j + 1]; src[m] = i; m += 1
    return oC[:m], oU[:m], oW[:m], src[:m]


@njit(cache=True)
def hsh(a, b, c):
    v = math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453
    return v - math.floor(v)


@njit(cache=True)
def kept(x, y, z, g, cut, jag, prog):
    """Is this point already built? Group g is built up to height cut[g], with a stepped brick edge; the outer wall also
    runs round its plan as prog grows."""
    if cut[g] < 900.0:
        bx = math.floor((x + z * 0.83) / 0.9); lim = cut[g] + (hsh(bx, g, 3.0) - 0.45) * jag[g]
        if y > lim:
            return False
    if prog < 1.0 and (g == 0):
        a = math.atan2(x, -z) / (2 * math.pi) + 0.5                 # runs clockwise from the back
        if a > prog:
            return False
    return True


@njit(parallel=True, cache=True)
def raster(S, Z, U, WP, src, G, M, w, h, cut, jag, prog, ortho):
    """S: (n,3,2) screen xy, Z: (n,3) depth. Returns depth, tri index, uv, world pos buffers."""
    depth = np.full((h, w), 1e9, np.float32); idx = np.full((h, w), -1, np.int32); uv = np.zeros((h, w, 2), np.float32); wp = np.zeros((h, w, 3), np.float32)
    nb = 24; bh = (h + nb - 1) // nb
    for b in prange(nb):
        y0b, y1b = b * bh, min(h, (b + 1) * bh)
        for t in range(len(S)):
            ax, ay, bx, by, cx, cy = S[t, 0, 0], S[t, 0, 1], S[t, 1, 0], S[t, 1, 1], S[t, 2, 0], S[t, 2, 1]
            ymin = max(y0b, int(math.floor(min(ay, by, cy)))); ymax = min(y1b - 1, int(math.ceil(max(ay, by, cy))))
            if ymin > ymax:
                continue
            xmin = max(0, int(math.floor(min(ax, bx, cx)))); xmax = min(w - 1, int(math.ceil(max(ax, bx, cx))))
            if xmin > xmax:
                continue
            area = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax)
            if abs(area) < 1e-6:
                continue
            ia = 1.0 / area; g = G[src[t]]; mt = M[src[t]]
            z0, z1, z2 = Z[t, 0], Z[t, 1], Z[t, 2]
            for y in range(ymin, ymax + 1):
                py = y + 0.5
                for x in range(xmin, xmax + 1):
                    px = x + 0.5
                    w0 = ((bx - px) * (cy - py) - (by - py) * (cx - px)) * ia; w1 = ((cx - px) * (ay - py) - (cy - py) * (ax - px)) * ia; w2 = 1.0 - w0 - w1
                    if w0 < 0 or w1 < 0 or w2 < 0:
                        continue
                    if ortho:
                        z = w0 * z0 + w1 * z1 + w2 * z2; q0, q1, q2 = w0, w1, w2
                    else:
                        iz = w0 / z0 + w1 / z1 + w2 / z2; z = 1.0 / iz; q0, q1, q2 = w0 / z0 * z, w1 / z1 * z, w2 / z2 * z
                    if z >= depth[y, x]:
                        continue
                    X = q0 * WP[t, 0, 0] + q1 * WP[t, 1, 0] + q2 * WP[t, 2, 0]; Y = q0 * WP[t, 0, 1] + q1 * WP[t, 1, 1] + q2 * WP[t, 2, 1]; ZZ = q0 * WP[t, 0, 2] + q1 * WP[t, 1, 2] + q2 * WP[t, 2, 2]
                    uu = q0 * U[t, 0, 0] + q1 * U[t, 1, 0] + q2 * U[t, 2, 0]; vv = q0 * U[t, 0, 1] + q1 * U[t, 1, 1] + q2 * U[t, 2, 1]
                    if mt == 3 or mt == 8:                       # shaped openings: arch (u 0..1, v 0..1) / disc
                        k = int(uu) // 10; fu = uu - 10 * k
                        if k == 2 and vv > 0.55 and ((fu - 0.5) / 0.5) ** 2 + ((vv - 0.55) / 0.45) ** 2 > 1:
                            continue
                        if k == 1 and (fu - 0.5) ** 2 + (vv - 0.5) ** 2 > 0.25:
                            continue
                    if mt != 5 and not kept(X, Y, ZZ, g, cut, jag, prog):
                        continue
                    depth[y, x] = z; idx[y, x] = src[t]; uv[y, x, 0] = uu; uv[y, x, 1] = vv; wp[y, x, 0] = X; wp[y, x, 1] = Y; wp[y, x, 2] = ZZ
    return depth, idx, uv, wp


@njit(cache=True)
def tx(T, u, v):
    n = T.shape[0]; u = u - math.floor(u); v = v - math.floor(v); x = u * n; y = v * n; i = int(x) % n; j = int(y) % n; fx = x - int(x); fy = y - int(y); i1 = (i + 1) % n; j1 = (j + 1) % n
    return (T[j, i] * (1 - fx) + T[j, i1] * fx) * (1 - fy) + (T[j1, i] * (1 - fx) + T[j1, i1] * fx) * fy


@njit(cache=True)
def atl(A, k, u, v):
    if u <= 0 or v <= 0 or u >= 1 or v >= 1:
        return 0.0
    h, w = A.shape[1], A.shape[2]; x = u * (w - 1.01); y = v * (h - 1.01); i, j = int(x), int(y); fx, fy = x - i, y - j; B = A[k]
    return (B[j, i] * (1 - fx) + B[j, i + 1] * fx) * (1 - fy) + (B[j + 1, i] * (1 - fx) + B[j + 1, i + 1] * fx) * fy


@njit(cache=True)
def sm(a, b, x):
    t = (x - a) / (b - a); t = 0.0 if t < 0 else 1.0 if t > 1 else t
    return t * t * (3 - 2 * t)


@njit(parallel=True, cache=True)
def shade(depth, idx, uv, wp, N, M, G, SD, TXT, eye, sun, amb, sunc, SM, SR, se, ss, focal, T1, T2, T3, A, wall_words, hazec, haze, lit, bscale, warm):
    h, w = depth.shape; out = np.zeros((h, w, 4), np.float32); smh, smw = SM.shape
    for y in prange(h):
        for x in range(w):
            i = idx[y, x]
            if i < 0:
                continue
            X, Y, Z = wp[y, x, 0], wp[y, x, 1], wp[y, x, 2]; nx, ny, nz = N[i, 0], N[i, 1], N[i, 2]; m = M[i]
            vx, vy, vz = eye[0] - X, eye[1] - Y, eye[2] - Z; back = nx * vx + ny * vy + nz * vz < 0
            if back:
                nx, ny, nz = -nx, -ny, -nz
            # sun shadow, 5 taps
            lam = nx * sun[0] + ny * sun[1] + nz * sun[2]; dx, dy, dz = X + nx * 0.06 - se[0], Y + ny * 0.06 - se[1], Z + nz * 0.06 - se[2]
            sx = (SR[0, 0] * dx + SR[0, 1] * dy + SR[0, 2] * dz) * ss + smw * 0.5; sy = -(SR[1, 0] * dx + SR[1, 1] * dy + SR[1, 2] * dz) * ss + smh * 0.5; sz = SR[2, 0] * dx + SR[2, 1] * dy + SR[2, 2] * dz
            vis = 0.0
            for q in range(5):
                ox = (0.0, 1.6, -1.6, 0.0, 0.0)[q]; oy = (0.0, 0.0, 0.0, 1.6, -1.6)[q]; a, b = int(sx + ox), int(sy + oy)
                if a < 0 or b < 0 or a >= smw or b >= smh or SM[b, a] > sz - 0.25:
                    vis += 0.2
            if m == 5:
                s_ = (1 - vis)
                out[y, x, 3] = s_ * 0.62; out[y, x, 0] = 0.10 * s_ * 0.62; out[y, x, 1] = 0.12 * s_ * 0.62; out[y, x, 2] = 0.09 * s_ * 0.62
                continue
            d = depth[y, x]; px = d / focal                            # world size of one pixel
            u, v = uv[y, x, 0], uv[y, x, 1]; sd = SD[i]; r = 0.205; g = 0.172; b_ = 0.168; k = 1.0; spec = 0.0
            f1 = 1.0; ax, ay, az = abs(nx), abs(ny), abs(nz)
            if m == 0 or m == 7:                                       # courses of black brick
                if ay > 0.8: a, b = X, Z
                elif ax > az: a, b = Z * (1 if nx < 0 else -1), Y
                else: a, b = X * (1 if nz > 0 else -1), Y
                BW, BH = (1.55, 0.62) if m == 0 else (3.2, 1.3); BW *= bscale; BH *= bscale
                n1 = tx(T1, a * 0.061, b * 0.061); n2 = tx(T2, a * 0.23, b * 0.23)
                a += (n1 - 0.5) * 0.12 * bscale; b += (n2 - 0.5) * 0.07 * bscale
                row = math.floor(b / BH); ca = a / BW + 0.5 * (row % 2) + 0.13 * hsh(row, 1.0, 2.0); colm = math.floor(ca); fu = ca - colm; fv = b / BH - row
                hh = hsh(colm, row, 7.0 + sd); mw = 0.055 * BW; eu = min(fu, 1 - fu) * BW; ev = min(fv, 1 - fv) * BH; e = min(eu, ev)
                fade = 1 - sm(0.10, 0.42, px / BH)                     # let the courses melt away far off
                mort = (1 - sm(mw * 0.35, mw * 1.0 + px, e)) * fade
                k = 1 + (hh - 0.5) * 0.62 * fade
                k *= 1 + fade * 0.30 * (sm(0.62, 0.95, fv) - sm(0.55, 0.95, 1 - fv) * 0.9)    # lit top edge, dark lower edge
                rust = sm(0.52, 0.88, tx(T1, a * 0.19 + hh, b * 0.21 + 0.3)) * (0.35 + 0.65 * hh)
                r += 0.055 * rust; g += 0.022 * rust; b_ += 0.008 * rust; r *= 0.95; g *= 0.97
                if m == 0 and wall_words > 0 and hsh(colm, row, 3.3) < wall_words and px < BH * 0.05:
                    t_ = int(hsh(colm, row, 9.1) * A.shape[0]) % A.shape[0]; lu = (fu - 0.12) / 0.76; lv = 1 - (fv - 0.14) / 0.72
                    c0 = atl(A, t_, lu, lv); c1 = atl(A, t_, lu - 0.012, lv - 0.05); k *= 1 - 0.62 * c0; k += 0.55 * max(0.0, c1 - c0) * (1 - c0)
                k *= 1 - 0.80 * mort
                if back: k *= 0.42
            elif m == 1:                                               # curved roof tiles: ribs down the slope, courses across
                rib = u * 1.0; fu = rib - math.floor(rib); s_ = math.cos((fu - 0.5) * 2 * math.pi); fade = 1 - sm(0.16, 0.55, px)
                fv = v * 1.15 - math.floor(v * 1.15); r, g, b_ = 0.185, 0.178, 0.186
                k = 1 + fade * (0.55 * s_ - 0.35 * (1 - sm(0.0, 0.16, fv))) + (hsh(math.floor(rib), math.floor(v * 1.15), sd) - 0.5) * 0.30 * fade
                moss = sm(0.60, 0.9, tx(T1, X * 0.05 + 0.2, Z * 0.05)); g += 0.028 * moss; r += 0.02 * moss
                if back: k *= 0.4
            elif m == 6:                                               # rafters in the shade of the eaves
                fu = u * 0.75 - math.floor(u * 0.75); k = 0.62 * (0.45 + 0.75 * sm(0.25, 0.42, min(fu, 1 - fu) * 2)); r, g, b_ = 0.215, 0.15, 0.125
            elif m == 9:                                               # lime-plastered ridge, weathered
                r, g, b_ = 0.47, 0.455, 0.42; k = 0.70 + 0.5 * tx(T2, (X + Z) * 0.2, Y * 0.2)
                if back: k *= 0.5
            elif m == 2:                                               # timber
                r, g, b_ = 0.225, 0.150, 0.125; k = 0.8 + 0.5 * tx(T2, (X + Z) * 0.3, Y * 0.08)
            elif m == 3 or m == 8:                                     # doors, lattices, moon window
                kind = int(u) // 10; fu = u - 10 * kind; fv = v; bar = 0.0
                if kind == 1:                                          # lotus wheel
                    dx_, dy_ = fu - 0.5, fv - 0.5; rr = math.sqrt(dx_ * dx_ + dy_ * dy_) * 2; an = math.atan2(dy_, dx_); lw = 0.026 + px * 0.10
                    for (cr, np_, am, ph) in ((0.30, 8, 0.10, 0.0), (0.56, 16, 0.09, 0.2), (0.80, 16, 0.07, 0.0)):
                        bar = max(bar, 1 - sm(lw * 0.6, lw * 1.5, abs(rr - cr - am * abs(math.sin(an * np_ * 0.5 + ph)))))
                    sp = abs(math.sin(an * 8)) * rr; bar = max(bar, (1 - sm(lw * 1.3, lw * 3.0, sp)) * (1.0 if rr > 0.2 else 0.0)); bar = max(bar, sm(0.90, 0.93, rr)); bar = max(bar, 1 - sm(0.10, 0.13, rr))
                elif kind == 2:                                        # gate arch: dark mouth with a timber door
                    fu2 = fu * 6 - math.floor(fu * 6); bar = 0.30 * sm(0.08, 0.02, min(fu2, 1 - fu2)) if False else 0.18 * (1 if min(fu2, 1 - fu2) > 0.07 else 0)
                    q = ((fu - 0.5) / 0.5) ** 2 + (max(0.0, fv - 0.55) / 0.45) ** 2
                    if q > 0.72: bar = 1.0
                else:                                                  # lattice panels
                    nu, nv = 8.0, 6.0; a = fu * nu - math.floor(fu * nu); b = fv * nv - math.floor(fv * nv); bar = 1.0 if (min(a, 1 - a) < 0.13 or min(b, 1 - b) < 0.11 or min(fu, 1 - fu) < 0.035 or min(fv, 1 - fv) < 0.04) else 0.0
                    fad = 1 - sm(0.05, 0.25, px); bar = bar * fad + 0.4 * (1 - fad)
                if m == 8 and lit > 0:
                    gl = lit * (0.65 + 0.35 * hsh(math.floor(X * 0.2), math.floor(Y * 0.2), sd))
                    r = 0.12 + (1 - bar) * 0.98 * gl; g = 0.09 + (1 - bar) * 0.60 * gl; b_ = 0.08 + (1 - bar) * 0.22 * gl
                    out[y, x, 0] = min(1.0, r); out[y, x, 1] = min(1.0, g); out[y, x, 2] = min(1.0, b_); out[y, x, 3] = 1; continue
                r, g, b_ = 0.05 + 0.17 * bar, 0.042 + 0.115 * bar, 0.045 + 0.10 * bar; k = 1.0
                if kind == 2 and bar == 1.0:                           # voussoirs round the arch
                    an = math.atan2(max(0.0, fv - 0.55), fu - 0.5) * 7 if fv > 0.55 else fv * 9; an -= math.floor(an); r, g, b_ = 0.27, 0.25, 0.245; k = 0.35 if min(an, 1 - an) < 0.07 else 1.0
            elif m == 4:                                               # one loose brick, uv 0..1 on each face
                n1 = tx(T1, u * 0.35 + sd * 0.37, v * 0.22 + sd * 0.71); n2 = tx(T2, u * 0.9 + sd * 0.13, v * 0.5 + sd * 0.53); n3 = tx(T3, u * 0.6 + sd, v * 0.6)
                rust = sm(0.55, 0.92, n1); r += 0.062 * rust; g += 0.024 * rust; b_ += 0.008 * rust; r *= 0.94; g *= 0.95; b_ *= 0.96
                e = min(min(u, 1 - u) * 2.2, min(v, 1 - v)); edge = 1 - sm(0.0, 0.10, e + (n2 - 0.5) * 0.10)
                k = 0.72 + 0.62 * n2 + 0.22 * (n3 - 0.5); k *= 1 + 0.55 * edge * (1 if v > 0.5 else -0.6)
                cr = abs(n1 - 0.47); k *= 1 - 0.50 * (1 - sm(0.0, 0.014, cr)) * n3
                t_ = TXT[i]
                if t_ >= 0:
                    lu = (u - 0.07) / 0.86; lv = 1 - (v - 0.12) / 0.76; c0 = atl(A, t_, lu, lv); c1 = atl(A, t_, lu - 0.010, lv - 0.035); c2 = atl(A, t_, lu + 0.010, lv + 0.035)
                    k *= 1 - 0.78 * c0; k += 0.62 * max(0.0, c1 - c0) * (1 - 0.6 * c0); k -= 0.22 * max(0.0, c2 - c0)
            pen = tx(T3, (x * 0.0011 + y * 0.0003), y * 0.0011); k *= 0.86 + 0.28 * pen                       # pencil tooth fixed to the page
            li = max(0.0, lam) * vis if not back else 0.0; hemi = 0.55 + 0.45 * ny
            lr = amb[0] * hemi + sunc[0] * li; lg = amb[1] * hemi + sunc[1] * li; lb = amb[2] * hemi + sunc[2] * li
            r *= k * lr; g *= k * lg; b_ *= k * lb; hz = haze * sm(40.0, 260.0, d)
            if back and m != 5:                                       # the raw inside of a half-built wall: pale dust so she and the words read against it
                r = r * 1.5 + 0.125 * amb[0]; g = g * 1.5 + 0.105 * amb[1]; b_ = b_ * 1.5 + 0.090 * amb[2]
            out[y, x, 0] = min(1.0, max(0.0, r * (1 - hz) + hazec[0] * hz)); out[y, x, 1] = min(1.0, max(0.0, g * (1 - hz) + hazec[1] * hz)); out[y, x, 2] = min(1.0, max(0.0, b_ * (1 - hz) + hazec[2] * hz)); out[y, x, 3] = 1.0
    return out


@njit(parallel=True, cache=True)
def edges(depth, idx, N, M, SD, out, r):
    """Dark pen lines where depth, facing or object changes; soft contact shade in creases."""
    h, w = depth.shape; e = np.zeros((h, w), np.float32)
    for y in prange(r * 7, h - r * 7):
        for x in range(r * 7, w - r * 7):
            i = idx[y, x]
            if i < 0 or M[i] == 5:
                continue
            d = depth[y, x]; v = 0.0
            for q in range(4):
                ox, oy = ((r, 0), (-r, 0), (0, r), (0, -r))[q]; j = idx[y + oy, x + ox]
                if j < 0 or M[j] == 5:
                    v = max(v, 0.8); continue
                dd = depth[y + oy, x + ox]
                if d - dd > d * 0.006 + 0.12: v = max(v, 1.0)
                elif j != i:
                    c = N[i, 0] * N[j, 0] + N[i, 1] * N[j, 1] + N[i, 2] * N[j, 2]
                    if c < 0.80 or (SD[i] != SD[j]): v = max(v, 0.62)
            oc = 0.0
            for q in range(8):
                a = q * 0.785; ox, oy = int(math.cos(a) * r * 6), int(math.sin(a) * r * 6); dd = depth[y + oy, x + ox]; k = d - dd
                if k > 0.05 and k < 6.0: oc += 0.125
            e[y, x] = 1 - (1 - 0.74 * v) * (1 - 0.55 * oc)
    for y in prange(h):
        for x in range(w):
            k = 1 - e[y, x]
            for q in range(3): out[y, x, q] *= k
    return out


def render(arr, eye, target, fov, w, h, sun=(0.5, 0.75, 0.45), amb=(1.25, 1.28, 1.35), sunc=(1.6, 1.45, 1.2), cut=None, jag=None, prog=1.0, ss=1.5, shift=(0, 0), atlas=None, wall_words=0.0, up=(0, 1, 0),
           haze=0.0, hazec=(0.9, 0.88, 0.80), lit=0.0, bscale=1.0, rough=2.0, shadow_r=70.0, center=(0, 0, 0), near=0.3, warm=0.0, smres=2048, line=1.0):
    """Returns a premultiplied uint8 RGBA (h, w, 4). fov = vertical degrees; shift moves the principal point (px)."""
    import cv2
    P, UV, M, G, SD, TXT = arr
    n = np.cross(P[:, 1] - P[:, 0], P[:, 2] - P[:, 0]).astype(np.float64); n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-12; n = n.astype(np.float32)
    ng = 16; cut = np.full(ng, 1000.0) if cut is None else np.asarray(cut, np.float64); jag = np.full(ng, 1.6) if jag is None else np.asarray(jag, np.float64)
    WW, HH = int(w * ss), int(h * ss); R, e = look_at(eye, target, up); C = cam_space(P, R, e).astype(np.float32)
    C, U, W3, src = clip_near(C, UV, P, near); f = HH / 2 / math.tan(math.radians(fov) / 2)
    S = np.stack([C[..., 0] / C[..., 2] * f + WW / 2 + shift[0] * ss, -C[..., 1] / C[..., 2] * f + HH / 2 + shift[1] * ss], -1).astype(np.float32)
    depth, idx, uv, wp = raster(S, C[..., 2], U, W3, src, G, M, WW, HH, cut, jag, prog, False)
    s = np.asarray(sun, np.float64); s /= np.linalg.norm(s); ctr = np.asarray(center, np.float64); SR, se = look_at(ctr + s * 200, ctr, (0, 1, 0.01)); sc = smres / 2 / shadow_r
    keep = M != 5; Pk = P[keep]; Cs = cam_space(Pk, SR, se).astype(np.float32); Ss = np.stack([Cs[..., 0] * sc + smres / 2, -Cs[..., 1] * sc + smres / 2], -1).astype(np.float32)
    SM, _, _, _ = raster(Ss, Cs[..., 2], UV[keep], Pk, np.arange(len(Pk), dtype=np.int32), G[keep], M[keep], smres, smres, cut, jag, prog, True)
    A = np.zeros((1, 4, 4), np.float32) if atlas is None else atlas
    out = shade(depth, idx, uv, wp, n, M, G, SD, TXT, np.asarray(eye, np.float64), s, np.asarray(amb, np.float64), np.asarray(sunc, np.float64), SM, SR, se, sc, f, field("blotch"), field("grain") * 0.35 + field("dry") * 0.45 + field("blotch") * 0.2,
                field("tooth"), A, wall_words, np.asarray(hazec, np.float64), haze, lit, bscale, warm)
    if line:
        edges(depth, idx, n, M, SD, out, max(1, int(round(ss * line))))
    out[..., :3] *= out[..., 3:] * (idx[..., None] >= 0) if False else 1.0
    if rough:                                                        # wobble the whole layer so no edge is ruler-straight
        yy, xx = np.mgrid[0:HH, 0:WW].astype(np.float32); t = field("blotch"); g = field("dry"); n1 = np.tile(t, (HH // 1024 + 1, WW // 1024 + 1))[:HH, :WW]; q = 5
        sm_ = 0.45 * cv2.resize(field("grain")[:200, :200], (1024, 1024), interpolation=cv2.INTER_CUBIC) + 0.55 * cv2.resize(field("grain")[300:370, 300:370], (1024, 1024), interpolation=cv2.INTER_CUBIC); n2 = np.tile(sm_, (HH // 1024 + 1, WW // 1024 + 1))[:HH, :WW]; n3 = np.roll(n2, (311, 97), (0, 1))
        out = cv2.remap(out, xx + (n2 - 0.5) * 2 * rough * ss, yy + (n3 - 0.5) * 2 * rough * ss, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
    out = cv2.resize(out, (w, h), interpolation=cv2.INTER_AREA)
    return (np.clip(out, 0, 1) * 255 + 0.5).astype(np.uint8)
