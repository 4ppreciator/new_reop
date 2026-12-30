"""세 영상이 함께 쓰는 글꼴·글자 획·그림 도형."""
import sys, math
from pathlib import Path
import numpy as np, skia
ROOT = Path(__file__).parent.parent; sys.path.insert(0, str(ROOT / "shared"))
import score as S
W, H = S.W, S.H
_tf = {}
def face(n):
    if n not in _tf: _tf[n] = skia.Typeface.MakeFromFile(str(ROOT / "fonts" / n))
    return _tf[n]
F = {"K": "Pretendard-Black.otf", "B": "Pretendard-Bold.otf", "M": "Pretendard-Medium.otf", "T": "Pretendard-Thin.otf", "Z": "NSC-Black.ttf", "Zb": "NSC-Bold.ttf", "Zt": "NSC-Thin.ttf"}
_f = {}
def font(n, size):
    k = (n, round(size, 2))
    if k not in _f:
        f = skia.Font(face(F.get(n, n)), size); f.setEdging(skia.Font.Edging.kAntiAlias); f.setSubpixel(True); f.setHinting(skia.FontHinting.kNone); f.setLinearMetrics(True); _f[k] = f
    return _f[k]
def col(c, a=1.0): return skia.Color(int(c[0]), int(c[1]), int(c[2]), int(round(255 * max(0, min(1, a)))))
def hexc(h): h = h.lstrip("#"); return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))
def paint(c, a=1.0, **k): return skia.Paint(Color=col(c, a), AntiAlias=True, **k)
def layout(txt, fn, size, track=0.):
    """글자마다 (x, 글꼴, 글리프). 한자는 Noto Sans SC, 나머지는 Pretendard 로 자동 선택"""
    x, out = 0., []
    for ch in txt:
        z = "一" <= ch <= "鿿"; fo = font({"K": "Z", "B": "Zb", "M": "Zb", "T": "Zt"}.get(fn, fn) if z else fn, size); g = fo.unicharToGlyph(ord(ch)); out.append((x, fo, g, ch)); x += fo.getWidths([g])[0] + track * size
    return out, x - track * size
def twidth(txt, fn, size, track=0.): return layout(txt, fn, size, track)[1]
def text(c, txt, x, y, fn, size, p, align="l", track=-.02):
    gl, w = layout(txt, fn, size, track); x -= {"l": 0, "c": w / 2, "r": w}[align]
    for gx, fo, g, ch in gl: c.drawString(ch, x + gx, y, fo, p)
    return w
def tpath(txt, x, y, fn, size, align="l", track=-.02):
    gl, w = layout(txt, fn, size, track); x -= {"l": 0, "c": w / 2, "r": w}[align]; P = skia.Path()
    for gx, fo, g, ch in gl:
        q = fo.getPath(g)
        if q: P.addPath(q, x + gx, y)
    return P
def contours(ch, fn="Z", size=1000):
    """글자를 획(윤곽선) 조각으로 나눈다: [(Path, bounds)]. 좌표는 em 상자(왼쪽 위 0,0, 한 변 size)"""
    P = tpath(ch, 0, .88 * size, fn, size); out = []; cur = None
    for verb, pts in P:
        if verb == skia.Path.Verb.kMove_Verb:
            cur = skia.Path(); cur.moveTo(pts[0]); out.append(cur)
        elif verb == skia.Path.Verb.kLine_Verb: cur.lineTo(pts[1])
        elif verb == skia.Path.Verb.kQuad_Verb: cur.quadTo(pts[1], pts[2])
        elif verb == skia.Path.Verb.kCubic_Verb: cur.cubicTo(pts[1], pts[2], pts[3])
        elif verb == skia.Path.Verb.kClose_Verb: cur.close()
    return [(q, q.computeTightBounds()) for q in out]
def union(ps):
    r = skia.Path()
    for p in ps: r = skia.Op(r, p, skia.PathOp.kUnion_PathOp)
    return r

# ---- 고딕체 획 (Noto Sans SC Black 의 좌표, em 상자 1000) : 막대 = (x0,y0,x1,y1) ----
def _r(x0, y0, x1, y1): return (x0, 880 - y1, x1, 880 - y0)
JIAN = [("rect", _r(65, 576, 939, 716), "r"),
        ("fold", [(352, 13), (528, 56), (296, 446), (873, 446), (873, 584), (165, 584), (109, 451)], None),
        ("rect", _r(41, 67, 960, 209), "r"), ("rect", _r(485, -95, 642, 553), "d")]
FAN = [("rect", _r(62, 647, 936, 778), "r"), ("rect", _r(138, 201, 278, 613), "d"),
       ("hook", [(138, 267), (859, 267), (859, 679), (712, 679), (712, 382), (138, 382)], None),
       ("rect", _r(200, 354, 790, 461), "r"), ("rect", _r(138, 201, 859, 316), "r"), ("rect", _r(41, 32, 964, 163), "r"), ("rect", _r(420, -95, 571, 855), "d")]
def stroke_path(st, p=1.0, thin=1.0):
    """획을 쓰는 방향으로 p(0~1)만큼 드러낸 모양. thin<1 이면 가운데 선으로 눌린다"""
    kind, g, d = st; P = skia.Path()
    if p <= 0: return P
    if kind == "rect":
        x0, y0, x1, y1 = g
        if d == "r":
            m, h = (y0 + y1) / 2, (y1 - y0) / 2 * thin; P.addRect(skia.Rect(x0, m - h, x0 + (x1 - x0) * p, m + h))
        else:
            m, h = (x0 + x1) / 2, (x1 - x0) / 2 * thin; P.addRect(skia.Rect(m - h, y0, m + h, y0 + (y1 - y0) * p))
        return P
    P.addPoly([skia.Point(*q) for q in g], True)
    if p >= 1: return P
    if kind == "fold":                                    # 위 → 왼쪽 아래 → 오른쪽
        a = .5; clip = skia.Path()
        if p < a: clip.addRect(skia.Rect(0, 0, 1000, 13 + (600 - 13) * p / a))
        else: clip.addPoly([skia.Point(*q) for q in ((0, 0), (600, 0), (296, 446), (165 + (873 - 165) * (p - a) / (1 - a) + 60, 446), (165 + (873 - 165) * (p - a) / (1 - a) + 60, 600), (0, 600))], True)
    else:                                                  # 왼쪽 → 오른쪽 → 아래
        a = .62; clip = skia.Path()
        if p < a: clip.addRect(skia.Rect(0, 0, 138 + (859 - 138) * p / a, 382))
        else: clip.addRect(skia.Rect(0, 0, 1000, 382 + (679 - 382) * (p - a) / (1 - a)))
    return skia.Op(P, clip, skia.PathOp.kIntersect_PathOp)

# ---- 수레: 옆에서(φ=0) → 위에서(φ=90°) ----
def cart(phi, r=.43, a=.307, bx=.30, by=.15, zt=.25, zb=.0, spokes=8, spin=0.):
    """(이름, [(x,y)...], 닫힘) 목록. 단위: 글자 상자 1, 중심 = 車의 두 가로획 한가운데. 위에서 보면 FAN 의 획 중심선과 겹친다"""
    s, c = math.sin(phi), math.cos(phi); pj = lambda x, y, z: (x, y * s - z * c); out = []
    for nm, yy in (("far", -a), ("near", a)):
        out.append((nm, [pj(r * math.cos(t), yy, r * math.sin(t)) for t in np.linspace(0, 2 * math.pi, 73)[:-1]], True))
        for k in range(spokes // 2):
            t = spin + math.pi * k / (spokes // 2); out.append((nm + "_sp", [pj(r * math.cos(t), yy, r * math.sin(t)), pj(-r * math.cos(t), yy, -r * math.sin(t))], False))
    out.append(("axle", [pj(0, -a - .085, 0), pj(0, a + .085, 0)], False))
    for z in (zt, zb): out.append(("box", [pj(-bx, -by, z), pj(bx, -by, z), pj(bx, by, z), pj(-bx, by, z)], True))
    for x in (-bx, bx):
        for y in (-by, by): out.append(("post", [pj(x, y, zb), pj(x, y, zt)], False))
    out.append(("seat", [pj(-bx, 0, zt), pj(bx, 0, zt)], False)); return out

# ---- 그림 문자 (단위: 폭 1, 바닥 y=0, 위가 음수) ----
CAR = {"body": [(.02, -.13), (.02, -.235), (.07, -.275), (.205, -.30), (.315, -.425), (.36, -.445), (.615, -.445), (.665, -.425), (.775, -.30), (.93, -.265), (.98, -.225), (.98, -.13)],
       "win": [[(.262, -.30), (.345, -.40), (.475, -.40), (.475, -.30)], [(.515, -.30), (.515, -.40), (.625, -.40), (.715, -.30)]], "wheels": [(.225, -.115, .105), (.775, -.115, .105)]}
TRAIN = {"body": [(.03, -.12), (.03, -.60), (.0, -.60), (.0, -.665), (.36, -.665), (.36, -.60), (.33, -.60), (.33, -.455), (.72, -.455), (.72, -.60), (.695, -.60), (.695, -.655), (.825, -.655), (.825, -.60), (.80, -.60), (.80, -.455), (.90, -.455), (.93, -.42), (.93, -.225), (1.0, -.12)],
         "win": [[(.10, -.545), (.26, -.545), (.26, -.39), (.10, -.39)]], "wheels": [(.165, -.115, .115), (.445, -.095, .095), (.655, -.095, .095), (.865, -.075, .075)]}
