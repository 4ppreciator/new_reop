"""The castle: a Joseon fortress wall, a gate pavilion and a nine-storey pagoda keep, all in black brick and tile.

Groups (for the building-up animation): 0 outer wall, 1 corner pavilions, 2 gate, 3 inner halls, 4 keep, 5 tall side pagodas, 6 small pagodas.
"""
import functools
import math

import numpy as np

import r3d

AX, AZ = 40.0, 40.0                                          # half size of the outer wall


def face(m, pts, want, uv=((0, 0), (1, 0), (1, 1), (0, 1)), **k):
    a, b, c, d = (np.asarray(p, float) for p in pts); n = np.cross(b - a, c - a)
    if np.dot(n, want) < 0 or (abs(np.dot(n, want)) < 1e-9 and np.dot(np.cross(c - a, d - a), want) < 0):
        a, b, c, d = d, c, b, a; uv = uv[::-1]
    m.quad(tuple(a), tuple(b), tuple(c), tuple(d), tuple(uv), **k)


def roof(m, cx, cz, y0, inn, out, rise, lift, grp, seed=0.0, ns=12, nt=5, thick=0.38, ridge=True):
    """Curved tile roof from an inner rectangle (hx,hz) at y0+rise down to an eave rectangle at y0, corners swept up by lift."""
    ix, iz = inn; ox, oz = out
    for side in range(4):
        def pt(s, t, dy=0.0):
            hx, hz = ix + (ox - ix) * t, iz + (oz - iz) * t; fl = 1 + 0.055 * abs(s) ** 3 * t; y = y0 + rise * (1 - t) ** 1.55 + lift * abs(s) ** 3.2 * t * t + dy
            if side == 0: return (cx + s * hx * fl, y, cz + hz * fl)
            if side == 1: return (cx + hx * fl, y, cz - s * hz * fl)
            if side == 2: return (cx - s * hx * fl, y, cz - hz * fl)
            return (cx - hx * fl, y, cz + s * hz * fl)
        span = (ox if side % 2 == 0 else oz); L = math.hypot((oz - iz) if side % 2 == 0 else (ox - ix), rise); nrm = [(0, 1, 1), (1, 1, 0), (0, 1, -1), (-1, 1, 0)][side]; dn = tuple(-v if i == 1 else 0 for i, v in enumerate(nrm)); S = np.linspace(-1, 1, ns + 1); T = np.linspace(0, 1, nt + 1)
        for i in range(ns):
            for j in range(nt):
                s0, s1, t0, t1 = S[i], S[i + 1], T[j], T[j + 1]; hs = lambda s, t: s * ((ix + (ox - ix) * t) if side % 2 == 0 else (iz + (oz - iz) * t))
                uv = ((hs(s0, t0), t0 * L), (hs(s1, t0), t0 * L), (hs(s1, t1), t1 * L), (hs(s0, t1), t1 * L)); face(m, (pt(s0, t0), pt(s1, t0), pt(s1, t1), pt(s0, t1)), nrm, uv, mat=1, grp=grp, seed=seed)
                if j >= nt - 3:
                    face(m, (pt(s0, t0, -thick), pt(s1, t0, -thick), pt(s1, t1, -thick), pt(s0, t1, -thick)), (0, -1, 0), uv, mat=6, grp=grp, seed=seed)
            a, b = pt(S[i], 1), pt(S[i + 1], 1); a2, b2 = pt(S[i], 1, -thick), pt(S[i + 1], 1, -thick); face(m, (a, b, b2, a2), (nrm[0], 0, nrm[2]), ((S[i] * span, 0), (S[i + 1] * span, 0), (S[i + 1] * span, .4), (S[i] * span, .4)), mat=1, grp=grp, seed=seed + 0.3)
        if ridge:                                              # hip ridge: lime-plastered (yangseong) band with a row of little guardian figures (japsang)
            w = 0.13 + 0.010 * ox; tt = np.linspace(0, 0.97, 9); kw = dict(mat=9, grp=grp, seed=seed + 0.6)
            for t0, t1 in zip(tt, tt[1:]):
                a, b = np.array(pt(1, t0)), np.array(pt(1, t1)); d = b - a; q = np.cross(d, (0, 1, 0)); q = q / (np.linalg.norm(q) + 1e-9) * w; up = np.array((0, w * 2.6, 0))
                face(m, (a - q + up, b - q + up, b + q + up, a + q + up), (0, 1, 0), **kw); face(m, (a - q, b - q, b - q + up, a - q + up), -q, **kw); face(m, (a + q, b + q, b + q + up, a + q + up), q, **kw)
            e = np.array(pt(1, 0.97)); g = w * 0.9; m.box(e[0] - g, e[1], e[2] - g, e[0] + g, e[1] + w * 3.4, e[2] + g, mat=7, grp=grp, seed=seed + 0.6)
            if ox > 6:
                for t0 in (0.60, 0.69, 0.78, 0.87):
                    c0 = np.array(pt(1, t0)); g2 = w * 0.55; m.box(c0[0] - g2, c0[1] + w * 2.4, c0[2] - g2, c0[0] + g2, c0[1] + w * 5.0, c0[2] + g2, mat=7, grp=grp, seed=seed + 0.9)


def ridge_beam(m, cx, cz, y, hx, hz, grp, h=0.9, w=0.45):
    if hx >= hz:
        m.box(cx - hx, y - 0.3, cz - w, cx + hx, y + h, cz + w, mat=9, grp=grp, seed=.7)
        for s in (-1, 1): m.box(cx + s * hx - 0.6, y, cz - w * 1.2, cx + s * hx + 0.6, y + h * 2.5, cz + w * 1.2, mat=7, grp=grp, seed=.8)      # chimi
    else:
        m.box(cx - w, y - 0.3, cz - hz, cx + w, y + h, cz + hz, mat=9, grp=grp, seed=.7)
        for s in (-1, 1): m.box(cx - w * 1.2, y, cz + s * hz - 0.6, cx + w * 1.2, y + h * 2.5, cz + s * hz + 0.6, mat=7, grp=grp, seed=.8)


def openings(m, cx, cz, hx, hz, y0, y1, n, grp, mat=8, kind=0, gap=0.28, seed=0.0, post=True):
    """n lattice bays on each of the four walls, with timber posts between them."""
    for side in range(4):
        hs, hd = (hx, hz) if side % 2 == 0 else (hz, hx); nn = n if side % 2 == 0 else max(1, round(n * hz / hx)); bw = 2 * hs / nn; o = 0.07
        def P(u, y, off=o):
            if side == 0: return (cx + u, y, cz + hz + off)
            if side == 1: return (cx + hx + off, y, cz - u)
            if side == 2: return (cx - u, y, cz - hz - off)
            return (cx - hx - off, y, cz + u)
        out = [(0, 0, 1), (1, 0, 0), (0, 0, -1), (-1, 0, 0)][side]
        for i in range(nn):
            a, b = -hs + i * bw + gap, -hs + (i + 1) * bw - gap; k = kind * 10; face(m, (P(a, y0), P(b, y0), P(b, y1), P(a, y1)), out, ((k + 0.001, 0), (k + 0.999, 0), (k + 0.999, 1), (k + 0.001, 1)), mat=mat, grp=grp, seed=seed + i * .37 + side)
        if post:
            for i in range(nn + 1):
                u = -hs + i * bw; p0 = np.array(P(u, 0, 0)); g = 0.20; m.box(p0[0] - g, y0 - 0.6, p0[2] - g, p0[0] + g, y1 + 0.7, p0[2] + g, mat=2, grp=grp, seed=.2)


def brackets(m, cx, cz, hx, hz, y, n, grp, d=1.0):
    """Gongpo: stepped bracket sets carrying the eaves."""
    for side in range(4):
        hs = hx if side % 2 == 0 else hz; nn = n if side % 2 == 0 else max(2, round(n * hz / hx))
        for i in range(nn):
            u = -hs + (i + 0.5) * 2 * hs / nn
            for k in range(2):
                e = d * (k + 1) * 0.5; w = 0.22 + 0.14 * k; h0, h1 = y - 0.9 + 0.45 * k, y - 0.45 + 0.45 * k
                if side == 0: m.box(cx + u - w, h0, cz + hz, cx + u + w, h1, cz + hz + e, mat=2, grp=grp, seed=.4, faces="xXyZ")
                elif side == 1: m.box(cx + hx, h0, cz - u - w, cx + hx + e, h1, cz - u + w, mat=2, grp=grp, seed=.4, faces="zZyX")
                elif side == 2: m.box(cx - u - w, h0, cz - hz - e, cx - u + w, h1, cz - hz, mat=2, grp=grp, seed=.4, faces="xXyz")
                else: m.box(cx - hx - e, h0, cz + u - w, cx - hx, h1, cz + u + w, mat=2, grp=grp, seed=.4, faces="zZyx")


def railing(m, cx, cz, hx, hz, y, h, grp, step=1.5):
    for zz in (-hz, hz):
        for yy in (h * 0.45, h * 0.92): m.box(cx - hx, y + yy, cz + zz - .09, cx + hx, y + yy + .16, cz + zz + .09, mat=2, grp=grp, seed=.1)
        for u in np.arange(-hx, hx + .01, step): m.box(cx + u - .09, y, cz + zz - .09, cx + u + .09, y + h, cz + zz + .09, mat=2, grp=grp, seed=.1, faces="xXzZ")
    for xx in (-hx, hx):
        for yy in (h * 0.45, h * 0.92): m.box(cx + xx - .09, y + yy, cz - hz, cx + xx + .09, y + yy + .16, cz + hz, mat=2, grp=grp, seed=.1)
        for u in np.arange(-hz, hz + .01, step): m.box(cx + xx - .09, y, cz + u - .09, cx + xx + .09, y + h, cz + u + .09, mat=2, grp=grp, seed=.1, faces="xXzZ")


def finial(m, cx, cz, y, h, r, grp):
    """Sangnyunbu: the ringed spire on a pagoda."""
    m.box(cx - r * 1.5, y, cz - r * 1.5, cx + r * 1.5, y + h * .10, cz + r * 1.5, mat=7, grp=grp); m.box(cx - r * .28, y, cz - r * .28, cx + r * .28, y + h * .92, cz + r * .28, mat=7, grp=grp)
    n = 8
    for i in range(7):
        rr = r * (1.15 - .10 * i); yy = y + h * (.18 + .085 * i)
        for k in range(n):
            a, b = 2 * math.pi * k / n, 2 * math.pi * (k + 1) / n; p = lambda q, yv: (cx + math.cos(q) * rr, yv, cz + math.sin(q) * rr); mid = (a + b) / 2
            face(m, (p(a, yy), p(b, yy), p(b, yy + h * .035), p(a, yy + h * .035)), (math.cos(mid), 0, math.sin(mid)), mat=7, grp=grp, seed=i * .1); face(m, (p(a, yy + h * .035), p(b, yy + h * .035), (cx, yy + h * .05, cz), (cx, yy + h * .05, cz)), (0, 1, 0), mat=7, grp=grp, seed=i * .1)
    m.tri((cx - r * .3, y + h * .9, cz + r * .3), (cx + r * .3, y + h * .9, cz + r * .3), (cx, y + h * 1.12, cz), mat=7, grp=grp); m.tri((cx + r * .3, y + h * .9, cz + r * .3), (cx + r * .3, y + h * .9, cz - r * .3), (cx, y + h * 1.12, cz), mat=7, grp=grp); m.tri((cx - r * .3, y + h * .9, cz - r * .3), (cx - r * .3, y + h * .9, cz + r * .3), (cx, y + h * 1.12, cz), mat=7, grp=grp)


def pagoda(m, cx, cz, y, half, tiers, body, grp, k=0.90, over=0.34, bays=3, rise=0.42, lift=0.16, fin=0.75, detail=True, moon=None, tall=None):
    """Square storeys shrinking by k, each with brackets, a swept roof and a railing. Returns (tier floor heights, top)."""
    h = half; floors = []; ov = half * over
    for i in range(tiers):
        bh = body * (0.955 ** i) * ((tall or {}).get(i, 1.0)); floors.append((y, h, bh)); m.box(cx - h, y - 0.4, cz - h, cx + h, y + bh + 0.6, cz + h, mat=0, grp=grp, seed=i * .5)
        if moon is not None and i == moon:
            d = bh * 0.42; yc = y + bh * 0.52
            for side, out in ((0, (0, 0, 1)), (1, (1, 0, 0)), (3, (-1, 0, 0))):
                P = (lambda u, v, o=0.12: (cx + u, v, cz + h + o)) if side == 0 else (lambda u, v, o=0.12: (cx + h + o, v, cz - u)) if side == 1 else (lambda u, v, o=0.12: (cx - h - o, v, cz + u))
                face(m, (P(-d, yc - d), P(d, yc - d), P(d, yc + d), P(-d, yc + d)), out, ((10.001, 0), (10.999, 0), (10.999, 1), (10.001, 1)), mat=8, grp=grp, seed=.9)
                for q in range(28):                             # raised brick ring
                    a, b = 2 * math.pi * q / 28, 2 * math.pi * (q + 1) / 28; r0, r1 = d * 1.0, d * 1.17; pp = lambda r, t: P(r * math.cos(t), yc + r * math.sin(t), 0.30)
                    face(m, (pp(r0, a), pp(r0, b), pp(r1, b), pp(r1, a)), out, mat=7, grp=grp, seed=q * .1)
                sl = h - d * 1.25
                if sl > 1.2:
                    for sg in (-1, 1):
                        u0 = sg * (d * 1.25 + sl / 2); w = sl * .30; face(m, (P(u0 - w, y + bh * .22), P(u0 + w, y + bh * .22), P(u0 + w, y + bh * .82), P(u0 - w, y + bh * .82)), out, ((0.001, 0), (0.999, 0), (0.999, 1), (0.001, 1)), mat=8, grp=grp, seed=sg + 2.)
        else:
            openings(m, cx, cz, h, h, y + bh * .16, y + bh * .80, max(1, round(bays * (0.93 ** i))), grp, seed=i * 1.7)
        ov_i = ov * (0.93 ** i); nh = h * k; rs = max(0.8, ov_i * rise + (h - nh) * .5)
        if detail: brackets(m, cx, cz, h, h, y + bh, max(3, int(h * 1.1)), grp, ov_i * .5)
        last = i == tiers - 1; inn = (0.35, 0.35) if last else (nh, nh); rs2 = ov_i * 1.9 + h * .35 if last else rs
        roof(m, cx, cz, y + bh, inn, (h + ov_i, h + ov_i), rs2, half * lift * (0.94 ** i), grp, seed=i * .21, ns=12 if detail else 8)
        y = y + bh + rs2
        if not last and detail: railing(m, cx, cz, nh + .9, nh + .9, y - rs2 * .18, 1.05, grp)
        h = nh
    finial(m, cx, cz, y - .4, half * fin, max(.28, half * .055), grp)
    return floors, y + half * fin


def hall(m, cx, cz, y, hx, hz, bh, grp, bays=5, storeys=1, over=2.2):
    for i in range(storeys):
        m.box(cx - hx, y - .4, cz - hz, cx + hx, y + bh + .5, cz + hz, mat=0, grp=grp, seed=i * .3); openings(m, cx, cz, hx, hz, y + bh * .12, y + bh * .80, bays, grp, seed=i * 2.3); brackets(m, cx, cz, hx, hz, y + bh, int(hx * 1.0), grp, over * .5); last = i == storeys - 1
        nx, nz = hx * .86, hz * .80; rs = 4.2 if last else 1.5; inn = (hx * .72, .3) if last else (nx, nz)
        roof(m, cx, cz, y + bh, inn, (hx + over, hz + over), rs, 1.2, grp, seed=i * .4)
        if last: ridge_beam(m, cx, cz, y + bh + rs, hx * .72, .3, grp)
        y += bh + rs; hx, hz = nx, nz


def wall_run(m, a, b, h, th, grp=0, cren=True):
    """Straight battlemented wall between plan points a and b."""
    (x0, z0), (x1, z1) = a, b
    if abs(x1 - x0) > abs(z1 - z0): m.box(min(x0, x1) - th, 0, z0 - th, max(x0, x1) + th, h, z0 + th, mat=0, grp=grp)
    else: m.box(x0 - th, 0, min(z0, z1) - th, x0 + th, h, max(z0, z1) + th, mat=0, grp=grp)
    if cren:
        L = math.hypot(x1 - x0, z1 - z0); n = int(L / 2.5); dx, dz = (x1 - x0) / L, (z1 - z0) / L
        for i in range(n):
            u = (i + .5) * L / n; cx, cz = x0 + dx * u, z0 + dz * u
            for s in (-1, 1):
                ox, oz = -dz * s * (th - .25), dx * s * (th - .25); ex, ez = abs(dx) * .85 + abs(dz) * .25, abs(dz) * .85 + abs(dx) * .25; m.box(cx + ox - ex, h, cz + oz - ez, cx + ox + ex, h + 1.25, cz + oz + ez, mat=0, grp=grp, seed=.2, faces="xXzZY")


def build(ground=True):
    m = r3d.Mesh(); WH = 7.0
    # outer wall with stepped corners
    j = 5.0; X, Z = AX, AZ; pts = [(-X + j, -Z), (X - j, -Z), (X - j, -Z + j), (X, -Z + j), (X, Z - j), (X - j, Z - j), (X - j, Z), (-X + j, Z), (-X + j, Z - j), (-X, Z - j), (-X, -Z + j), (-X + j, -Z + j)]
    for a, b in zip(pts, pts[1:] + pts[:1]): wall_run(m, a, b, WH, 1.3)
    # corner pavilions
    for sx in (-1, 1):
        for sz in (-1, 1):
            x, z = sx * (X - 2), sz * (Z - 2); m.box(x - 5, 0, z - 5, x + 5, 9.5, z + 5, mat=0, grp=1); railing(m, x, z, 4.8, 4.8, 9.5, 1.1, 1); m.box(x - 3.2, 9.5, z - 3.2, x + 3.2, 13.4, z + 3.2, mat=0, grp=1); openings(m, x, z, 3.2, 3.2, 10.1, 12.8, 3, 1); brackets(m, x, z, 3.2, 3.2, 13.4, 5, 1, 1.0); roof(m, x, z, 13.4, (.3, .3), (5.8, 5.8), 4.6, 1.3, 1, ns=10); finial(m, x, z, 17.6, 3.0, .35, 1)
    # south gate with a two-storey pavilion
    m.box(-9.5, 0, Z - 4, 9.5, 11, Z + 4, mat=0, grp=2); face(m, ((-3.4, 0, Z + 4.08), (3.4, 0, Z + 4.08), (3.4, 7.8, Z + 4.08), (-3.4, 7.8, Z + 4.08)), (0, 0, 1), ((20.001, 0), (20.999, 0), (20.999, 1), (20.001, 1)), mat=3, grp=2); railing(m, 0, Z, 9.2, 3.7, 11, 1.2, 2); hall(m, 0, Z, 11, 7.4, 2.9, 3.8, 2, 5, 2, 2.4)
    # inner court walls and side halls
    for s in (-1, 1): wall_run(m, (s * 19, -12), (s * (X - 1), -12), 5.0, .8, 3, False); wall_run(m, (s * 19, 14), (s * (X - 1), 14), 5.0, .8, 3, False)
    wall_run(m, (0, -20), (0, -Z), 5.0, .8, 3, False)
    for s in (-1, 1): hall(m, s * 29.5, 2, 0, 4.6, 7.6, 4.8, 3, 3, 1, 1.8)
    # terrace and keep
    m.box(-21, 0, -21, 21, 2.4, 21, mat=0, grp=4); m.box(-18.5, 2.4, -18.5, 18.5, 4.8, 18.5, mat=0, grp=4); railing(m, 0, 0, 20.4, 20.4, 2.4, 1.2, 4, 2.2); railing(m, 0, 0, 18.0, 18.0, 4.8, 1.2, 4, 2.2)
    for i in range(10): m.box(-4, 0, 21 + (9 - i) * .55, 4, (i + 1) * .48, 21 + (10 - i) * .55, mat=7, grp=4, seed=i * .1)
    floors, top = pagoda(m, 0, 0, 4.8, 13.2, 9, 6.0, 4, k=.885, bays=5, moon=1, tall={0: 1.25, 1: 1.55}, fin=1.05)
    # flanking pagodas give the skyline its cluster of spires
    for s in (-1, 1): pagoda(m, s * 17.5, -3, 4.8, 4.6, 8, 4.3, 5, k=.93, bays=2, over=.44, detail=False, fin=1.5); pagoda(m, s * 14.5, 17.0, 4.8, 3.3, 5, 3.4, 6, k=.92, bays=2, over=.46, detail=False, fin=1.5); pagoda(m, s * 27, 27, 0, 3.0, 5, 3.2, 6, k=.92, bays=2, over=.46, detail=False, fin=1.5)
    pagoda(m, 0, -24, 0, 4.4, 8, 5.2, 5, k=.93, bays=2, over=.44, detail=False, fin=1.5)
    if ground: m.quad((-160, 0, 160), (160, 0, 160), (160, 0, -160), (-160, 0, -160), mat=5, grp=15)
    return m.arrays(), floors, top


@functools.lru_cache(None)
def model(ground=True):
    return build(ground)


def project(p, eye, target, fov, w, h, shift=(0, 0)):
    R, e = r3d.look_at(eye, target); q = r3d.cam_space(np.asarray(p, float).reshape(-1, 1, 3), R, e)[:, 0]; f = h / 2 / math.tan(math.radians(fov) / 2)
    return np.stack([q[:, 0] / q[:, 2] * f + w / 2 + shift[0], -q[:, 1] / q[:, 2] * f + h / 2 + shift[1]], 1), q[:, 2]
