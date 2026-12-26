"""Render the film: python3 render.py --probe 5,20,33 | --strip s03 | --all"""
import argparse
import pathlib
import subprocess
import sys
import time
from concurrent.futures import ProcessPoolExecutor

import cv2
import numpy as np

from kit import H, HERE, W, skia, surface, to_array

SHOTS = [("s01", 12), ("s02", 12), ("s03", 12), ("s04", 18), ("s05", 18), ("s06", 18), ("s07", 18), ("s08", 12), ("s09", 18), ("s10", 18), ("s11", 18), ("s12", 24), ("s13", 72), ("s14", 18), ("s15", 18), ("s16", 12), ("s17", 12), ("s18", 12), ("s19", 12),
         ("s20", 12), ("s21", 12), ("s22", 18), ("s23", 18), ("s24", 24), ("s25", 30), ("s26", 24)]
START = {}
_n = 0
for _s, _d in SHOTS:
    START[_s] = _n; _n += _d
TOTAL = _n
IMPACT = {START["s02"] + 4}                                     # one drawing of bare ink when the word lands


def fn(name):
    import shots_a
    f = getattr(shots_a, name, None)
    if f is None:
        import shots_b
        f = getattr(shots_b, name)
    return f


_F = {}


def finish(a, n, plain=False):
    """Hanji fibres, soft vignette, gentle curve, grain that changes with every drawing."""
    if "v" not in _F:
        import world
        s = surface(); c = s.getCanvas(); c.clear(0); world.paper(c); p = to_array(s).astype(np.float32) / 255; p[..., :3] *= p[..., 3:]; _F["p"] = p
        y, x = np.mgrid[0:H, 0:W].astype(np.float32); d = np.sqrt(((x - W / 2) / (W * .62)) ** 2 + ((y - H / 2) / (H * .60)) ** 2); _F["v"] = (1 - .20 * np.clip(d - .55, 0, 1) ** 1.6 * 1.6)[..., None]
        r = np.random.default_rng(5); _F["g"] = [cv2.resize(r.standard_normal((H // 2, W // 2)).astype(np.float32), (W, H), interpolation=cv2.INTER_LINEAR)[..., None] for _ in range(6)]
    f = a[..., :3].astype(np.float32) / 255
    p = _F["p"]; f = f * (1 - p[..., 3:]) + p[..., :3]
    if not plain: f = f * _F["v"] * np.array([1.012, 1.0, .978], np.float32)
    f = f * .86 + .14 * f * f * (3 - 2 * f) + _F["g"][n % 6] * .011
    return (np.clip(f, 0, 1) * 255 + .5).astype(np.uint8)


def inkframe(a):
    """The impact drawing: everything becomes black pen lines on white paper."""
    g = cv2.cvtColor(a[..., :3], cv2.COLOR_RGB2GRAY).astype(np.float32); b = cv2.GaussianBlur(g, (0, 0), 1.2); d = cv2.GaussianBlur(g, (0, 0), 5); e = np.clip((d - b - 5) / 16, 0, 1); dark = np.clip((62 - b) / 26, 0, 1); k = np.clip(e + dark, 0, 1); v = 250 * (1 - k) + 14 * k
    return np.repeat(v[..., None], 3, 2).astype(np.uint8)


def drawing(n):
    for s, d in SHOTS:
        if n < START[s] + d: break
    k = n - START[s]; sf = surface(); c = sf.getCanvas(); c.clear(0xFFEAE6D4); c.save(); fn(s)(c, k); c.restore(); a = to_array(sf)
    if n in IMPACT: a = inkframe(a); return finish(a, n, True)
    return finish(a, n)


def work(job):
    out, ns = job; t = time.time(); cv2.setNumThreads(1)
    for n in ns:
        p = pathlib.Path(out) / f"{n:04d}.png"; cv2.imwrite(str(p), cv2.cvtColor(drawing(n), cv2.COLOR_RGB2BGR), [cv2.IMWRITE_PNG_COMPRESSION, 2])
    return f"{ns[0]}-{ns[-1]} {time.time() - t:.0f}s"


def sheet(ns, path, w=270, cols=6):
    with ProcessPoolExecutor(4) as ex: ims = list(ex.map(drawing, ns, chunksize=max(1, len(ns) // 4)))
    hh = int(w * H / W); ims = [cv2.resize(i, (w, hh), interpolation=cv2.INTER_AREA) for i in ims]
    while len(ims) % cols: ims.append(np.zeros_like(ims[0]))
    cv2.imwrite(path, cv2.cvtColor(np.concatenate([np.concatenate(ims[i:i + cols], 1) for i in range(0, len(ims), cols)], 0), cv2.COLOR_RGB2BGR))


if __name__ == "__main__":
    ap = argparse.ArgumentParser(); ap.add_argument("--probe"); ap.add_argument("--strip"); ap.add_argument("--every", type=int, default=1); ap.add_argument("--shots"); ap.add_argument("--all", action="store_true"); ap.add_argument("--out", default="/tmp/wc"); ap.add_argument("--w", type=int, default=270); ap.add_argument("--cols", type=int, default=6); ap.add_argument("--workers", type=int, default=4); a = ap.parse_args(); t = time.time()
    if a.probe: sheet([int(v) if v.isdigit() else START[v.split("+")[0]] + int(v.split("+")[1]) for v in a.probe.split(",")], a.out, a.w, a.cols)
    elif a.strip: sheet([n for s in a.strip.split(",") for n in range(START[s], START[s] + dict(SHOTS)[s], a.every)], a.out, a.w, a.cols)
    else:
        pathlib.Path(a.out).mkdir(parents=True, exist_ok=True); ns = list(range(TOTAL)) if a.all else [n for s in a.shots.split(",") for n in range(START[s], START[s] + dict(SHOTS)[s])]; jobs = []
        for s, d in SHOTS:                                        # one job per shot (long ones split), so cached backgrounds are reused
            q = [n for n in range(START[s], START[s] + d) if n in set(ns)]
            for i in range(0, len(q), 18): jobs.append((a.out, q[i:i + 18]))
        with ProcessPoolExecutor(a.workers) as ex:
            for r in ex.map(work, jobs): print(r, flush=True)
    print(f"done {time.time() - t:.0f}s")
