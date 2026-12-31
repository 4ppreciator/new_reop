"""스위스 그래픽 편들이 함께 쓰는 부품: 종이·검정·빨강, 캔버스, 글자, 카메라."""
from common import *
from score import fr, at, arrive, decay, pulse, last, clap, lerp, clamp, snap, mix, KICK, CLAP, TICK, STEP, FPS
import cv2
PAGE, INK, RED, WHITE, G1, G2 = (235, 234, 230), (14, 14, 14), (229, 9, 20), (255, 255, 255), (205, 203, 197), (58, 58, 58)
buf = np.zeros((H, W, 4), np.uint8); surf = skia.Surface(buf, skia.kBGRA_8888_ColorType); c = surf.getCanvas()

def T(t, x, y, fn, size, colr, a=1., align="l", track=-.02): return text(c, t, x, y, fn, size, paint(colr, a), align, track)
BL = 60                                                     # 화면 끝까지 닿는 면은 조금 더 넓게(지면이 옆으로 튈 때 틈이 안 보이게)
def rect(x0, y0, x1, y1, colr): c.drawRect(skia.Rect(x0 - BL if x0 <= 0 else x0, y0, x1 + BL if x1 >= W else x1, y1), paint(colr))
def rise(t, x, y, fn, size, colr, f, s, d=8, align="l"):      # 기준선 아래에서 솟아올라 박자에 멈춘다
    p = arrive(f, s, d, "in")
    if p <= 0: return
    c.save(); c.clipRect(skia.Rect(-BL, y - size * .93, W + BL, y + size * .2)); T(t, x, y + (1 - p) * size * 1.15, fn, size, colr, 1, align); c.restore()
def cam(x, y, s, r=0, ox=W / 2, oy=960): c.translate(ox, oy); c.rotate(r); c.scale(s, s); c.translate(-x, -y)
def track(f, keys):                                          # keys: (칸, 걸리는 프레임, 값들) 마지막 프레임이 박자
    v = np.array(keys[0][2], float)
    for s, d, w in keys[1:]: v = v + (np.array(w, float) - v) * arrive(f, s, d, "in")
    return v
def film(SC, out={}):                                       # SC: [(시작 칸, 장면 함수)] → draw(프레임).  out: {장면이 바뀌는 칸: (dx, dy, 확대)} 앞 장면이 빨라지며 밀려나다 박자에 잘린다
    def draw(f):
        c.resetMatrix(); c.save(); q, sq = clap(f); c.translate(18 * sq * q, 0); fn = SC[0][1]      # 클랩마다 지면이 옆으로 '탁'
        for s, g in SC:
            if f >= fr(s): fn = g
            elif s in out: p = arrive(f, s, 8, "in"); dx, dy, z = out[s]; cam(540 - dx * p, 960 - dy * p, 1 + z * p) if p > 0 else None; break
            else: break
        fn(f); c.restore(); surf.flushAndSubmit() if hasattr(surf, "flushAndSubmit") else None; return buf
    return draw

# ---- 글꼴의 획을 그대로 쓰는 한자 (좌표: em 상자 1000) ----
def em(x, y, size): c.save(); c.translate(x, y); c.scale(size / 1000, size / 1000)
def join(ps): r = skia.Path(); [r.addPath(p) for p in ps]; return r
class Hanzi:                                                 # order: 획순대로 늘어놓은 윤곽선 번호, mid: 획마다 쓰는 방향의 가운데 선
    def __init__(s, ch, order=None, mid=None):
        q = contours(ch); s.p = [q[i][0] for i in (order or range(len(q)))]; s.b = [q[i][1] for i in (order or range(len(q)))]; s.mid = mid; s.n = len(s.p); s.all = join(s.p)
    def draw(s, x, y, size, colr, only=None): em(x, y, size); [c.drawPath(s.p[i], paint(colr)) for i in (only if only is not None else range(s.n))]; c.restore()
    def stroke(s, i, p, colr):                               # i 번째 획을 쓰는 방향으로 p 만큼
        if p <= 0: return
        if p >= 1: c.drawPath(s.p[i], paint(colr)); return
        P = skia.Path(); P.moveTo(*s.mid[i][0]); [P.lineTo(*q) for q in s.mid[i][1:]]; m = skia.PathMeasure(P, False); R = skia.Path(); m.getSegment(0, m.getLength() * p, R, True)
        c.save(); c.clipPath(s.p[i], True); c.drawPath(R, paint(colr, Style=skia.Paint.kStroke_Style, StrokeWidth=360, StrokeJoin=skia.Paint.kRound_Join)); c.restore()
def step(f):                                                 # 지금 몇 칸째인가(반올림한 프레임 기준)
    k = int(math.floor(at(f) + .5))
    while fr(k) > f: k -= 1
    while fr(k + 1) <= f: k += 1
    return k
POSE = [(0, 0), (1, 1), (-.8, .25), (.7, 1.3), (-1, .6)]
def flick(f, j):                                             # 16분음표마다 자세가 바뀌는 불길: (기울기, 키)
    k = step(f); u = 1 - math.exp(-(f - fr(k)) / 1.8); a, b = POSE[(k - 1 + j * 3) % 5], POSE[(k + j * 3) % 5]; return lerp(a[0], b[0], u), lerp(a[1], b[1], u)
def burn(h, x, y, size, f, colr, amp=1., seed=0, only=None):    # 글자의 획이 불길처럼 흔들린다. 점은 따로 튀고, 큰 획들은 이음새가 벌어지지 않게 함께 움직인다
    em(x, y, size)
    for j in (only if only is not None else range(h.n)):
        b = h.b[j]; dot = b.height() < 330 and b.width() < 330; a, t = flick(f, j + seed if dot else seed); c.save()
        if dot: cx, cy = (b.left() + b.right()) / 2, b.bottom(); c.translate(cx, cy - 26 * t * amp); c.rotate(7 * a * amp); c.scale(1, 1 + .10 * t * amp); c.translate(-cx, -cy)
        else: c.translate(500, 975); c.skew(.035 * a * amp, 0); c.scale(1, 1 + .045 * t * amp); c.translate(-500, -975)
        c.drawPath(h.p[j], paint(colr)); c.restore()
    c.restore()
def curve(pts):                                              # [(x,y)] + [(제어1, 제어2, 끝)] ...
    P = skia.Path(); P.moveTo(*pts[0]); [P.cubicTo(*q[0], *q[1], *q[2]) for q in pts[1:]]; P.close(); return P
FLAME = curve([(.03, -1), ((.10, -.80), (.37, -.66), (.37, -.34)), ((.37, -.12), (.20, 0), (0, 0)), ((-.20, 0), (-.37, -.12), (-.37, -.33)), ((-.37, -.50), (-.27, -.58), (-.23, -.72)), ((-.17, -.66), (-.13, -.61), (-.10, -.55)), ((-.02, -.68), (.05, -.84), (.03, -1))])
CORE = curve([(.02, -.47), ((.06, -.36), (.175, -.31), (.175, -.19)), ((.175, -.09), (.09, -.04), (0, -.04)), ((-.09, -.04), (-.175, -.09), (-.175, -.19)), ((-.175, -.30), (-.04, -.34), (.02, -.47))])
def flame(x, y, h, f, colr, core, j=0, k=1.):                # 불꽃 그림: 바닥 가운데 (x, y), 높이 h, k = 살아 있는 정도
    if k <= 0: return
    a, t = flick(f, j); c.save(); c.translate(x, y); c.skew(.10 * a, 0); c.scale(h * lerp(.6, 1, k), h * k * (1 + .13 * t)); c.drawPath(FLAME, paint(colr)); c.drawPath(CORE, paint(core)); c.restore()
def grid(x, y, s, p, q, edge, inner, w=6):                   # 글자 칸: 테두리 p, 가운데 점선 q 만큼
    if p > 0: L = skia.Path(); L.addRect(skia.Rect(x, y, x + s, y + s)); m = skia.PathMeasure(L, False); R = skia.Path(); m.getSegment(0, m.getLength() * p, R, True); R.close() if p >= 1 else None; c.drawPath(R, paint(edge, Style=skia.Paint.kStroke_Style, StrokeWidth=w))
    if q > 0:
        d = paint(inner, Style=skia.Paint.kStroke_Style, StrokeWidth=w * .7, PathEffect=skia.DashPathEffect.Make([s / 28, s / 28], 0)); c.drawLine(x, y + s / 2, x + s * q, y + s / 2, d); c.drawLine(x + s / 2, y, x + s / 2, y + s * q, d)
