"""python tools/render.py <swiss|neon|ink|miegong> 전체.mp4              전체 렌더 + 소리 (--fast: 빠른 압축으로 미리 보기)
   python tools/render.py <필름> --sheet out.jpg 칸 칸 ... [--cols 6]        칸 번호로 정지 화면 모음
   python tools/render.py <필름> --strip out.jpg 칸 앞 뒤 [--every 1]         한 타격 앞뒤 프레임 나열"""
import sys, os, subprocess, tempfile, time, importlib
from pathlib import Path
from multiprocessing import get_context
import numpy as np
ROOT = Path(__file__).parent.parent; sys.path[:0] = [str(ROOT / "shared"), str(ROOT / "films")]
import score as S

CRF = {"swiss": "15", "miegong": "15", "neon": "19", "ink": "18"}
def enc(out, crf="15", preset="medium"):
    return subprocess.Popen(["ffmpeg", "-y", "-v", "error", "-f", "rawvideo", "-pix_fmt", "bgr24", "-s", f"{S.W}x{S.H}", "-r", str(S.FPS), "-i", "-",
        "-vf", "scale=in_range=pc:out_range=tv:out_color_matrix=bt709:flags=accurate_rnd+full_chroma_int,format=yuv420p", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-color_range", "tv",
        "-c:v", "libx264", "-preset", preset, "-crf", crf, "-threads", "1", "-g", "60", "-bf", "2", out], stdin=subprocess.PIPE)
def job(a):
    film, f0, f1, out, fast = a
    import cv2; cv2.setNumThreads(1); os.environ["NUMBA_NUM_THREADS"] = "1"
    m = importlib.import_module(film); p = enc(out, CRF.get(film, "17"), "veryfast" if fast else "medium")
    for f in range(f0, f1): p.stdin.write(np.ascontiguousarray(m.draw(f)[:, :, :3]).tobytes())
    p.stdin.close(); assert p.wait() == 0; return f1 - f0
def one(a):
    import cv2; cv2.setNumThreads(1); film, f, w, h = a; return cv2.resize(np.ascontiguousarray(importlib.import_module(film).draw(f)[:, :, :3]), (w, h), interpolation=cv2.INTER_AREA)
def ready(film):
    m = importlib.import_module(film)
    if hasattr(m, "prepare"): m.prepare()
def tiles(film, fs, out, cols, w, label=True):
    import cv2; ready(film); h = w * S.H // S.W; rows = -(-len(fs) // cols); sheet = np.full((rows * (h + 26), cols * (w + 6), 3), 60, np.uint8)
    with get_context("spawn").Pool(min(4, len(fs))) as p: ims = p.map(one, [(film, f, w, h) for f in fs], 1)
    for i, (f, im) in enumerate(zip(fs, ims)):
        y, x = (i // cols) * (h + 26), (i % cols) * (w + 6)
        sheet[y + 22:y + 22 + h, x:x + w] = im; cv2.putText(sheet, f"{S.at(f):.1f} f{f} {f/60:.2f}s", (x + 4, y + 16), cv2.FONT_HERSHEY_SIMPLEX, .42, (120, 255, 160), 1, cv2.LINE_AA)
    cv2.imwrite(out, sheet, [cv2.IMWRITE_JPEG_QUALITY, 88])
if __name__ == "__main__":
    film, a = sys.argv[1], sys.argv[2:]
    opt = lambda k, d: type(d)(a[a.index(k) + 1]) if k in a else d
    if a[0] == "--sheet":
        st = [float(x) for x in (a[2:a.index("--cols")] if "--cols" in a else a[2:])]; tiles(film, [round(S.sec(s) * S.FPS) for s in st], a[1], opt("--cols", 6), opt("--w", 300))
    elif a[0] == "--strip":
        s, b, e = float(a[2]), int(a[3]), int(a[4]); c = S.fr(s); fs = list(range(max(0, c - b), min(S.N, c + e + 1), opt("--every", 1))); tiles(film, fs, a[1], opt("--cols", 8), opt("--w", 230))
    else:
        t = time.time(); ready(film); nw = os.cpu_count(); nj = nw * 4; tmp = tempfile.mkdtemp(prefix="hp_"); cut = [round(S.N * i / nj) for i in range(nj + 1)]
        jobs = [(film, cut[i], cut[i + 1], f"{tmp}/{i:02d}.mp4", "--fast" in a) for i in range(nj)]
        with get_context("spawn").Pool(nw) as p: n = sum(p.imap_unordered(job, jobs, 1))
        Path(f"{tmp}/l.txt").write_text("".join(f"file '{j[3]}'\n" for j in jobs)); mixf = ROOT / "local" / getattr(importlib.import_module(film), "MIX", "mix.wav")
        subprocess.run(["ffmpeg", "-y", "-v", "error", "-f", "concat", "-safe", "0", "-i", f"{tmp}/l.txt", "-i", str(mixf), "-map", "0:v", "-map", "1:a", "-c:v", "copy", "-c:a", "aac", "-b:a", "256k", "-movflags", "+faststart", a[0]], check=True)
        for j in jobs: os.unlink(j[3])
        os.unlink(f"{tmp}/l.txt"); os.rmdir(tmp); print(f"{n}프레임 {time.time()-t:.0f}초 → {a[0]} ({os.path.getsize(a[0])/1e6:.1f}MB)")
