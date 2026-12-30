"""스위스 그래픽: 종이·검정·빨강 하나. 빨간 막대 하나가 획 → 성조 기호 → 1성 선 → 수레 축으로 끝까지 이어진다."""
from common import *
from score import fr, at, arrive, decay, pulse, clap, lerp, clamp, snap, mix, KICK, CLAP, TICK, STEP, FPS
import cv2
PAGE, INK, RED, WHITE, G1, G2 = (235, 234, 230), (14, 14, 14), (229, 9, 20), (255, 255, 255), (205, 203, 197), (58, 58, 58)
buf = np.zeros((H, W, 4), np.uint8); surf = skia.Surface(buf, skia.kBGRA_8888_ColorType); c = surf.getCanvas()
CX, CY, CS = 60, 520, 960                                  # 글자 상자

def T(t, x, y, fn, size, colr, a=1., align="l", track=-.02): return text(c, t, x, y, fn, size, paint(colr, a), align, track)
BL = 60                                                     # 화면 끝까지 닿는 면은 조금 더 넓게(지면이 옆으로 튈 때 틈이 안 보이게)
def rect(x0, y0, x1, y1, colr): c.drawRect(skia.Rect(x0 - BL if x0 <= 0 else x0, y0, x1 + BL if x1 >= W else x1, y1), paint(colr))
def rise(t, x, y, fn, size, colr, f, s, d=8, align="l"):      # 기준선 아래에서 솟아올라 박자에 멈춘다
    p = arrive(f, s, d, "in")
    if p <= 0: return
    c.save(); c.clipRect(skia.Rect(-BL, y - size * .93, W + BL, y + size * .2)); T(t, x, y + (1 - p) * size * 1.15, fn, size, colr, 1, align); c.restore()
def glyph(strokes, x, y, size, prog, colors, thin=None):
    c.save(); c.translate(x, y); c.scale(size / 1000, size / 1000)
    for i, st in enumerate(strokes):
        if prog[i] > 0: c.drawPath(stroke_path(st, prog[i], thin[i] if thin else 1), paint(colors[i]))
    c.restore()
def full(strokes, x, y, size, colr): glyph(strokes, x, y, size, [1] * 9, [colr] * 9)
def cam(x, y, s, r=0, ox=W / 2, oy=960): c.translate(ox, oy); c.rotate(r); c.scale(s, s); c.translate(-x, -y)
def track(f, keys):                                          # keys: (칸, 걸리는 프레임, 값들) 마지막 프레임이 박자
    v = np.array(keys[0][2], float)
    for s, d, w in keys[1:]: v = v + (np.array(w, float) - v) * arrive(f, s, d, "in")
    return v
def strip(f, fg, faint):                                    # 맨 위 줄: 지금 몇 박째인지
    s = at(f + 1e-6); b = int(math.floor((s + 64) / 4 + 1e-4)); b = max(b, (S.START + 64) // 4) if f >= 2 else -1
    if b >= 0 and f < fr((b * 4) - 64): b -= 1
    if b >= 0 and f >= fr((b + 1) * 4 - 64): b += 1
    for i in range(4): rect(60 + i * 44, 150, 60 + i * 44 + 30, 180, fg if b >= 0 and b % 4 == i else faint)
    T(f"{max(0, b // 4 - 1) + 0:02d} / 16" if b >= 0 else "", 1020, 180, "M", 30, fg, .9, "r", 0)
    k = pulse(f, CLAP, 3.2); rect(60, 200, 1020, 204 + 10 * k, fg)
def label(big, small, fg, f, s, x=520): rise(big, x, 1636, "K", 68, fg, f, s); rise(small, x, NB, "B", 54, fg, f, s, 10)
NB, NS = 1726, 312                                          # 큰 숫자의 기준선과 크기
def counter(n, fg, unit="획"): w = T(str(n), 52, NB, "K", NS, fg, 1, "l", -.04); T(unit, 60 + w + 16, NB, "K", 100, fg)

# 숫자 7 안에서 가장 두꺼운 곳(카메라가 파고들 자리)
def _seven():
    b = np.zeros((1000, 1000, 4), np.uint8); sf = skia.Surface(b, skia.kBGRA_8888_ColorType); q = sf.getCanvas(); text(q, "7", 100, 900, "K", 1000, paint((255, 255, 255)), "l", 0)
    d = cv2.distanceTransform((b[:, :, 0] > 127).astype(np.uint8), cv2.DIST_L2, 5); y, x = np.unravel_index(d.argmax(), d.shape); return (x - 100) / 1000, (y - 900) / 1000, d.max() / 1000
SX, SY, SR = _seven()

def sc_open(f):                                              # -36 … -32  완성된 車
    c.clear(col(PAGE)); k = decay(f, -36, 4); out = arrive(f, -32, 7, "in")
    c.save(); cam(540, 1000, (1.42 if f < 1 else 1.18) if f < 2 else 1 + .07 * k, 0, 540, 1000); glyph(FAN, CX, CY, CS, [1] * 7, [INK] * 7, [1 - out] * 7); c.restore()
    if f >= 2: head(f)
    strip(f, INK, G1)
def head(f):
    x = 56; T("이 글자,", x, 336, "K", 116, INK); w = T("중국에선 ", x, 464, "K", 116, INK); T("4획", x + twidth("중국에선 ", "K", 116, -.02) - 6, 464, "K", 116, RED if f < fr(-32) - 2 else INK)
def guide(f, colr=G1):                                      # 米字格: 세 번 튕기는 소리에 한 겹씩
    for s, ls in ((-31, [((CX, CY), (CX + CS, CY)), ((CX + CS, CY), (CX + CS, CY + CS)), ((CX + CS, CY + CS), (CX, CY + CS)), ((CX, CY + CS), (CX, CY))]),
                  (-30, [((CX, CY + CS / 2), (CX + CS, CY + CS / 2)), ((CX + CS / 2, CY), (CX + CS / 2, CY + CS))]), (-29, [((CX, CY), (CX + CS, CY + CS)), ((CX + CS, CY), (CX, CY + CS))])):
        p = arrive(f, s, 5, "lin")
        if p > 0:
            for a, b in ls: c.drawLine(a[0], a[1], lerp(a[0], b[0], p), lerp(a[1], b[1], p), paint(colr, Style=skia.Paint.kStroke_Style, StrokeWidth=5))
def sc_build(f):                                            # -32 … 0  車 7획, 7이 화면을 삼킨다
    c.clear(col(PAGE))
    if fr(-6) - 3 <= f < fr(-6): return                       # 음악이 비는 찰나: 화면도 빈다
    n = sum(f >= fr(s) for s in TICK[:7]); prog = [arrive(f, s, 7, "in") for s in TICK[:7]]
    z = track(f, [(-32, 1, (540, 1000, .90))] + [(s, 7, (540, 1000, .90 + .0167 * i)) for i, s in enumerate(TICK[1:7], 1)])
    c.save()
    if f >= fr(-4) - 9:                                      # 7 속으로
        a = arrive(f, -4, 9, "in"); u = clamp((f - fr(-4)) / (fr(0) - 1 - fr(-4))); Z = lerp(1, 1.9, a) * (1250 / (SR * NS) / 1.9) ** (u ** 1.55)
        fx, fy = 52 + SX * NS, NB + SY * NS; q = clamp(a * .55 + .45 * min(1, u * 2.2)); cam(lerp(540, fx, q), lerp(960, fy, q), Z)
    c.save(); cam(z[0], z[1], z[2] * (1 + .018 * pulse(f, TICK, 5)), 0, 540, 1000); guide(f); glyph(FAN, CX, CY, CS, prog, [RED if i == n - 1 and f < fr(-4) else INK for i in range(7)]); c.restore()
    if f < fr(-4) - 9: head(f)
    if n: counter(n, INK)
    if f < fr(-4) - 4: label("한국 車", "수레 차·거", INK, f, -32)
    c.restore(); strip(f, INK, G1) if f < fr(-4) - 4 else None

NAME = ["가로", "꺾기", "가로", "세로"]
def sc_drop(f):                                              # 0 … 16  车 4획: 획은 킥, 카메라는 클랩
    inv = f >= fr(12); bg, fg, fa = (PAGE, INK, G1) if inv else (INK, WHITE, G2); c.clear(col(bg)); hits = (0, 4, 8, 12); n = sum(f >= fr(s) for s in hits)
    x, y, z = track(f, [(0, 1, (470, 225, 1.62)), (3, 7, (400, 330, 1.72)), (6, 9, (430, 552, 1.50)), (12, 9, (480, 480, 1.0))])
    jx, jy = 0, 0
    for s, dx, dy in ((0, 60, 0), (4, 40, 34), (8, 60, 0), (12, 0, 74)): k = decay(f, s, 3.4); jx += dx * k; jy += dy * k
    c.save(); cam(x, y, z * (1 + .05 * pulse(f, hits, 4)), 0, 540 + jx, 1000 + jy); prog = [arrive(f, s, 6, "in") for s in hits]; prog[0] = 1
    glyph(JIAN, 0, 0, CS, prog, [RED if i == n - 1 or (i == n and prog[i] > 0) else fg for i in range(4)]); c.restore()
    if n: counter(n, fg, ""); w = twidth(str(n), "K", NS, -.04); T(NAME[n - 1], 60 + w + 28, NB, "K", 120, fg)
    def top(q, qa):
        T("중국 车", 56, 336, "K", 116, q); strip(f, q, qa)
        if f >= fr(14): T("뜻은 차", 56, 464, "K", 116, q)
    top(fg, fa)
    if not inv:                                              # 제목이 획 위를 지나면 검게 찍는다(겹쳐 찍기)
        c.save(); M = c.getTotalMatrix(); cam(x, y, z * (1 + .05 * pulse(f, hits, 4)), 0, 540 + jx, 1000 + jy); c.scale(CS / 1000, CS / 1000)
        c.clipPath(union([stroke_path(st, p) for st, p in zip(JIAN, prog) if p > 0]), True); c.setMatrix(M); top(INK, (170, 170, 170)); c.restore()

def sc_race(f):                                             # 16 … 32  획수 시합
    A, B = [16 + 2 * i for i in range(7)], [16 + 2 * i for i in range(4)]; na, nb = sum(f >= fr(s) for s in A), sum(f >= fr(s) for s in B); win = f >= fr(22)
    col_ = arrive(f, 32, 13, "snap"); c.clear(col(PAGE)); split = 960; b2 = RED if win else INK
    glyph(FAN, 40, 236, 690, [arrive(f, s, 5, "in") if s > 16 else 1 for s in A], [INK] * 7, [1 - arrive(f, 32, 8, "in")] * 7)
    if col_ < .5: T("한국", 770, 330, "K", 76, INK); T("수레 차", 770, 404, "B", 54, INK); T(str(na), 752, 800, "K", 420, INK, 1, "l", -.04); T("획" if na < 7 else "획 끝", 770, 905, "K", 80, INK)
    y0, y1 = lerp(split, 1330, col_), lerp(H, 1356, col_); rect(lerp(0, 60, col_), y0, lerp(W, 1020, col_), y1, b2)
    if col_ < .25:
        c.save(); c.clipRect(skia.Rect(-BL, y0, W + BL, y1)); k = decay(f, 22, 4); cam(390, 1330, 1 + .1 * k, 0, 390, 1330)
        glyph(JIAN, 40, 985, 690, [arrive(f, s, 5, "in") if s > 16 else 1 for s in B], [WHITE if win or i != nb - 1 else RED for i in range(4)]); c.restore()
        T("중국", 770, 1078, "K", 76, WHITE); T("차", 770, 1152, "B", 54, WHITE); T(str(nb), 752, 1548, "K", 420, WHITE, 1, "l", -.04); T("획 끝!" if win else "획", 770, 1653, "K", 80, WHITE)
    strip(f, INK, G1)

# 발음
PS = 530; PW = [twidth(ch, "K", PS, 0) for ch in "che"]; PX = 540 - (sum(PW) - 40) / 2
def word(x, y, k, colr, f=None, bar=None):           # chē 를 막대 성조기호와 함께 그린다
    c.save(); c.translate(x, y); c.scale(k, k); q = 0
    for i, ch in enumerate("che"):
        p = 1 if f is None else arrive(f, (32, 35, 38)[i], 7, "in")
        if p > 0: c.save(); c.clipRect(skia.Rect(-60, -PS * .95, W * 1.3, 40 if f is None or p >= 1 else 16)); T(ch, q, (1 - p) * PS, "K", PS, colr, 1, "l", 0); c.restore()
        q += PW[i] - 20
    if bar: c.drawRect(skia.Rect(EX0 - PX, -470 * PS / 560, EX1 - PX, -400 * PS / 560), paint(bar))
    c.restore()
EX0, EX1 = PX + PW[0] + PW[1] - 40 + 30, PX + sum(PW) - 40 - 30
def sc_sound(f):                                            # 32 … 64
    c.clear(col(PAGE)); up = arrive(f, 48, 10, "in"); BY = 1010; k = lerp(1, .58, up); wx, wy = lerp(PX, 60, up), lerp(BY, 690, up)
    m = arrive(f, 40, 9, "in"); hop = arrive(f, 64, 14, "snap")
    c.save(); z = 1 + .03 * pulse(f, KICK, 4) + .05 * decay(f, 40, 5); cam(540, 900, z, 0, 540, 900)
    word(wx, wy, k, INK, f if f < fr(38) else None)
    for i, s in enumerate((42, 44, 46)):                       # 메아리: 소리도 같은 칸에서 되울린다
        if fr(s) <= f < fr(48) - 6: word(PX, BY + 350 + i * 225, .5 - .12 * i, (150 + 22 * i,) * 3, None, (150 + 22 * i,) * 3)
    q0 = np.array([60, 1330, 1020, 1356]); q1 = np.array([EX0, BY - 470 * PS / 560, EX1, BY - 400 * PS / 560]); q2 = np.array([wx + (EX0 - PX) * k, wy - 470 * k * PS / 560, wx + (EX1 - PX) * k, wy - 400 * k * PS / 560]); q = q0 + (q1 - q0) * m if f < fr(48) - 10 else q2
    if hop > 0: q = q + (np.array([330, 562, 376, 608]) - q) * hop
    rect(*q, RED); c.restore()
    if f < fr(48) - 9: 
        if f >= fr(33): rise("혀끝을 말아 올려", 60, 336, "K", 100, INK, f, 34)
    else: rise("'체' 말고 '처'", 60, 336, "K", 100, INK, f, 48)
    if fr(48) - 8 <= f < fr(55):                              # 체: 칼로 베인다
        p = arrive(f, 48, 7, "in"); cut = arrive(f, 51, 6, "lin"); fold = arrive(f, 54, 7, "in"); c.save(); c.translate(0, 1340); c.scale(1, max(.001, 1 - fold)); c.clipRect(skia.Rect(-BL, -460, W + BL, 520)); T("체", 540, 260 + (1 - p) * 700, "K", 800, INK, 1, "c", 0); c.restore()
        if cut > 0: rect(0, 1330, W * cut, 1350, INK if fold > .5 else PAGE)
        if cut > 0: rect(0, 1332, W * cut, 1348, INK)
    if f >= fr(58) - 7: p = arrive(f, 58, 7, "in"); s = 1 + .05 * max(decay(f, 58, 4), decay(f, 60, 4)); c.save(); cam(540, 1340, s, 0, 540, 1340); T("처", 540 + (1 - p) * 1100, 1600, "K", 800, INK, 1, "c", 0); c.restore()
    strip(f, INK, G1)

# 성조: 그리는 길이 = 목소리 길이
TONE = [([(0, 0), (1, 0)], "车", "차", .30), ([(0, .55), (.3, .5), (1, 0)], "", "글자 없음", .32), ([(0, .62), (.32, 1), (.55, .95), (1, .3)], "扯", "당기다", .42), ([(0, 0), (1, 1)], "撤", "거두다", .25)]
def contour(pts, x, y, w, h, p, th, colr):
    P = skia.Path(); P.moveTo(x + pts[0][0] * w, y + pts[0][1] * h)
    if len(pts) == 2: P.lineTo(x + pts[1][0] * w, y + pts[1][1] * h)
    else:
        q = [(x + a * w, y + b * h) for a, b in pts]
        for i in range(len(q) - 1):
            a, b, d, e = q[max(i - 1, 0)], q[i], q[i + 1], q[min(i + 2, len(q) - 1)]; P.cubicTo(b[0] + (d[0] - a[0]) / 6, b[1] + (d[1] - a[1]) / 6, d[0] - (e[0] - b[0]) / 6, d[1] - (e[1] - b[1]) / 6, d[0], d[1])
    pm = skia.PathMeasure(P, False); R = skia.Path(); pm.getSegment(0, pm.getLength() * p, R, True); c.drawPath(R, paint(colr, Style=skia.Paint.kStroke_Style, StrokeWidth=th, StrokeCap=skia.Paint.kButt_Cap, StrokeJoin=skia.Paint.kMiter_Join))
def sc_tone(f):                                             # 64 … 80
    c.clear(col(INK)); hits = (64, 68, 72, 76); out = arrive(f, 80, 7, "in"); n = sum(f >= fr(s) for s in hits)
    c.save(); cam(540, 1000, 1 + .025 * pulse(f, hits, 4), 0, 540, 1000)
    for i, s in enumerate(hits):
        if f < fr(s): continue
        y = 500 + i * 310; mid = y + 155; on = i == n - 1; p = clamp((f - fr(s) + 1) / (TONE[i][3] * FPS)); c.save()
        if i: c.translate(0, mid); c.scale(1, max(.001, 1 - out)); c.translate(0, -mid)
        rect(60, y, 1020, y + 4, WHITE); T(str(i + 1), 56, y + 235, "K", 220, WHITE, 1, "l", 0); T("성", 200, y + 235, "K", 60, WHITE)
        contour(TONE[i][0], 330, y + 85, 330, 150, p, 46, RED if i == 0 else WHITE)
        if TONE[i][1]: T(TONE[i][1], 726, y + 205, "K", 170, WHITE); T(TONE[i][2], 734, y + 281, "B", 58, WHITE)
        else: T("—", 740, y + 190, "K", 130, G2); T(TONE[i][2], 734, y + 281, "B", 58, (130, 130, 130))
        c.restore()
    c.restore(); T("높낮이가 바뀌면", 56, 330, "K", 100, WHITE); T("다른 글자", 56, 440, "K", 100, WHITE); strip(f, WHITE, G2)
def sc_flat(f):                                             # 80 … 96  1성만 남아 화면을 가로지른다
    c.clear(col(RED)); u = clamp((f - fr(80) + 1) / (1.15 * FPS)); rot = arrive(f, 96, 13, "snap"); c.save(); k = 1 + .02 * pulse(f, KICK, 4); cam(540, 960, k, 0, 540, 960)
    if rot < .3:
        T("1성", 48, 480, "K", 330, WHITE, 1, "l", -.05); T("높고 평평하게", 56, 1700, "K", 128, WHITE)
        for i, s in enumerate((83, 86, 90, 92)):
            p = arrive(f, s, 5, "lin"); yy = 640 + (i + 1) * 210
            if p > 0: rect(60, yy, 60 + 960 * p, yy + 6, WHITE); T(str(4 - i), 60, yy - 18, "K", 74, WHITE) if p >= 1 else None
        T("5", 60, 640 - 52, "K", 74, WHITE)
    c.save(); c.translate(540, lerp(640, 1000, rot)); c.rotate(90 * rot); h = lerp(38, 72, rot); c.drawRect(skia.Rect(-540 * 1.4 if rot else -540, -h, lerp(-540 + 1080 * u, 760, rot), h), paint(WHITE)); c.restore(); c.restore(); strip(f, WHITE, (240, 110, 110))

PH = [(96, 14), (100, 34), (104, 54), (108, 73), (112, 90)]
def sc_cart(f):                                             # 96 … 124  수레를 위에서 보면 車
    c.clear(col(PAGE)); ph, R, y0 = track(f, [(96, 1, (14, 800, 1060))] + [(s, 9, (a, r, yy)) for (s, a), r, yy in zip(PH[1:], (800, 820, 870, 960), (1050, 1035, 1010, 976))])
    base = G1 if f >= fr(118) else INK; c.save(); cam(540, 1000, (1 + .035 * pulse(f, KICK, 4)), 0, 540, 1000)
    if f < fr(112):
        a = math.radians(ph); L = cart(a, spin=(f - fr(96)) * .035); q = clamp((ph - 50) / 40); far = mix((170, 168, 162), INK, q); w0 = lerp(30, 64, clamp((ph - 73) / 17))
        X = lambda pts: [skia.Point(537 + x * R, y0 + y * R) for x, y in pts]
        def ln(pts, cl, w, k): P = skia.Path(); P.addPoly(X(pts), cl); c.drawPath(P, paint(k, Style=skia.Paint.kStroke_Style, StrokeWidth=w, StrokeJoin=skia.Paint.kRound_Join if cl and len(pts) > 9 else skia.Paint.kMiter_Join))
        def grp(nm, k, w=None): [ln(pts, cl, w or (12 if "_sp" in n else w0), k) for n, pts, cl in L if n.startswith(nm)]
        grp("far", far); grp("axle", RED); box = [pts for n, pts, cl in L if n == "box"]
        hull = cv2.convexHull(np.array([v for b in box for v in b], np.float32))[:, 0]; P = skia.Path(); P.addPoly(X(hull), True); c.drawPath(P, paint(PAGE, 1 - q))
        grp("box", INK); grp("post", INK); grp("seat", INK); grp("axle", RED) if q > .3 else None; grp("near", INK)
        c.drawCircle(537, y0 + math.sin(a) * .307 * R, lerp(34, 0, q), paint(RED))
    else:
        full(FAN, CX, CY, CS, base); hits = (119, 121, 122, 123); n = sum(f >= fr(s) for s in hits); glyph(JIAN, CX, CY, CS, [arrive(f, s, 5, "in") for s in hits], [RED] * 4)
    c.restore()
    if f < fr(112): T("수레를", 56, 336, "K", 116, INK); T("위에서 보면", 56, 464, "K", 116, INK)
    elif f < fr(116): T("車", 56, 336, "K", 116, INK); T("위에서 본 수레", 56, 464, "K", 116, INK)
    else: four(f, INK)
    strip(f, INK, G1)
def four(f, colr):
    T("車를 흘려 쓰면", 56, 336, "K", 116, colr)
    if f >= fr(123): T("4획, 车", 56, 464, "K", 116, colr)

RAD = {ch: [(p, b) for p, b in contours(ch)] for ch in "轮转辆"}
WORD = [("轮", "바퀴", "lún", 132, 136), ("转", "돌다", "zhuàn", 140, 144), ("辆", "차 한 대", "liàng", 148, 152)]
def sc_combo(f):                                            # 124 … 160
    if f < fr(128):                                          # 완성된 车가 셋으로 갈라져 왼쪽에 붙는다
        p = arrive(f, 128, 12, "in"); c.clear(col(RED)); c.save()
        if p <= 0: cam(540, 1000, 1 + .09 * decay(f, 124, 5), 0, 540, 1000)
        for i in range(3 if p > 0 else 1):
            sx, sy, sz = lerp(CX, 40, p), lerp(CY, 392 + i * 446, p), lerp(CS, 430, p); c.save(); c.translate(sx, sy); c.scale(sz / 1000 * lerp(1, .5, p), sz / 1000); [c.drawPath(stroke_path(st), paint(WHITE)) for st in JIAN]; c.restore()
        c.restore(); four(f, WHITE) if p < .2 else None; strip(f, WHITE, (240, 110, 110)); return
    c.clear(col(INK)); c.save(); cam(540, 960, 1 + .02 * pulse(f, KICK, 4), 0, 540, 960)
    for i, (ch, ko, py, s, act) in enumerate(WORD):
        y = 392 + i * 446; p = arrive(f, s, 6, "in"); rot = 0; ox = 0
        if ch == "转": rot = 360 * arrive(f, act, 14, "in")
        if ch == "轮": a = arrive(f, act, 14, "in"); rot = 0 if a in (0, 1) else 360 * a; ox = 0
        rect(60, y - 10, 1020, y - 6, G2)
        c.save(); c.translate(40 + 215, y + 218); c.rotate(rot); k = 1 + .08 * decay(f, s, 4); c.scale(.43 * k, .43 * k); c.translate(-500, -500)
        for q, b in RAD[ch]:
            left = b.right() < 470
            if left: c.drawPath(q, paint(RED))
            elif p > 0: c.save(); c.translate((1 - p) * 1500, 0); c.drawPath(q, paint(WHITE)); c.restore()
        c.restore()
        if f >= fr(s): n = 1 + sum(f >= fr(v) for v in (152, 154, 156)) if ch == "辆" else 0; T(ko if n < 2 else f"차 {['', '한', '두', '세', '네'][n]} 대", 530, y + 235, "K", 122, WHITE); T(py, 535, y + 328, "B", 64, (175, 175, 175), 1, "l", 0)
    c.restore(); T("车가 붙은 글자", 56, 330, "K", 100, WHITE); strip(f, WHITE, G2)

def icon(ic, x, y, w, fg, bg):
    c.save(); c.translate(x, y); c.scale(w, w); P = skia.Path(); P.addPoly([skia.Point(*q) for q in ic["body"]], True); c.drawPath(P, paint(fg))
    for q in ic["win"]: Q = skia.Path(); Q.addPoly([skia.Point(*r) for r in q], True); c.drawPath(Q, paint(bg))
    for a, b, r in ic["wheels"]: c.drawCircle(a, b, r * 1.2, paint(bg)); c.drawCircle(a, b, r, paint(fg)); c.drawCircle(a, b, r * .28, paint(bg))
    c.restore()
def sc_word(f):                                             # 160 … 176  같은 글자, 다른 뜻
    c.clear(col(PAGE)); rect(0, 1010, W, H, INK); k = 1 + .02 * pulse(f, KICK, 4); go = arrive(f, 176, 9, "in")
    c.save(); cam(540, 1010, k, 0, 540, 1010); c.save(); c.translate(-W * go, 0)
    T("한국", 58, 322, "K", 92, INK); T("汽車", 44, 640, "K", 330, INK, 1, "l", -.03)
    if f >= fr(164) - 14: p = arrive(f, 164, 14, "out3"); icon(TRAIN, lerp(1180, 560, p) + 0, 985, 420, INK, PAGE)
    rise("기차", 56, 860, "K", 190, INK, f, 164); c.restore(); c.save(); c.translate(W * go, 0)
    T("중국", 58, 1130, "K", 92, WHITE); T("汽", 44, 1452, "K", 330, WHITE); T("车", 44 + 320, 1452, "K", 330, RED)
    if f >= fr(168) - 14: p = arrive(f, 168, 14, "out3"); icon(CAR, lerp(-420, 560, p), 1800, 440, WHITE, INK)
    rise("자동차", 56, 1680, "K", 170, WHITE, f, 168); c.restore(); c.restore(); strip(f, INK, G1)
def sc_train(f):                                            # 176 … 192  기차는 火车, 롤 4연타에 객차 네 칸, 마지막 클랩에 반전하고 출발
    inv = f >= fr(188); bg, fg, fa = (INK, WHITE, G2) if inv else (PAGE, INK, G1); c.clear(col(bg)); k = 1 + .025 * pulse(f, KICK, 4) + .03 * decay(f, 188, 5); go = clamp((f - fr(188)) / (fr(192) - fr(188))) ** 2.2
    u = clamp((f - fr(189)) / (fr(192) - 1 - fr(189))); Z = 30 ** (u ** 1.7); q = min(1, u * 1.6)      # 车의 빨간 획 속으로: 처음의 7 과 짝
    c.save(); cam(lerp(540, 827, q), lerp(960, 908, q), k * Z, 0, 540, 960)
    for ch, x, s, cc, d in (("火", 30, 180, fg, -1), ("车", 540, 182, RED, 1)):
        p = arrive(f, s, 7, "in")
        if p > 0: T(ch, x + d * (1 - p) * 700, 980, "K", 510, cc, 1, "l", 0)
    n = sum(f >= fr(s) for s in (183, 185, 186, 187)); y = 1560; dx = go * 2300
    if f >= fr(176) - 8: p = arrive(f, 176, 10, "out3"); icon(TRAIN, lerp(1100, 752, p) + dx, y, 300, fg, bg)
    for i in range(n):
        x = 752 - (i + 1) * 184 + dx + 8; rect(x, y - 158, x + 164, y - 36, fg); rect(x + 164, y - 58, x + 184, y - 48, fg)
        for j in range(3): rect(x + 16 + 48 * j, y - 134, x + 48 + 48 * j, y - 92, bg)
        for q in (38, 126): c.drawCircle(x + q, y - 25, 25, paint(fg)); c.drawCircle(x + q, y - 25, 7, paint(bg))
    rect(0, y + 2, W, y + 14, fg); c.restore()
    if u <= 0: T("중국어로", 56, 336, "K", 116, fg); T("기차는", 56, 464, "K", 116, fg)
    if Z < 6: strip(f, fg, fa)
INFO = [("발음", "chē"), ("성조", "1성"), ("뜻", "차"), ("획수", "4획")]
def sc_poster(f):                                           # 192 …  정리 한 장
    c.clear(col(RED)); u = clamp((f - fr(192)) / (S.N - fr(192))); mv = arrive(f, 196, 10, "in"); k = decay(f, 192, 6); z = (1 + .16 * k) * lerp(1.12, 1 + .012 * u, mv)
    c.save(); cam(540, 1000, z, 0, 540, lerp(1000, 960, mv)); full(JIAN, CX, CY, CS, WHITE); c.restore()
    if f >= fr(196) - 6:
        w1 = twidth("上", "K", 250, 0); rise("上", 44, 456, "K", 250, INK, f, 196, 6); rise("车!", 44 + w1 - 6, 456, "K", 250, INK, f, 198, 6); rise("타!", 716, 452, "K", 230, WHITE, f, 200, 6)
        for i, (a, b) in enumerate(INFO):
            p = arrive(f, 196 + i, 6, "lin"); x = 60 + i * 245
            if p > 0: rect(x, 1530, x + 225 * p, 1536, WHITE); rise(a, x, 1594, "B", 46, WHITE, f, 196 + i, 6); rise(b, x - 4, 1706, "K", 110, WHITE, f, 196 + i, 6)
    strip(f, WHITE, (240, 110, 110))

SC = [(-36, sc_open), (-32, sc_build), (0, sc_drop), (16, sc_race), (32, sc_sound), (64, sc_tone), (80, sc_flat), (96, sc_cart), (124, sc_combo), (160, sc_word), (176, sc_train), (192, sc_poster)]
def draw(f):
    c.resetMatrix(); c.save(); q, sq = clap(f); c.translate(18 * sq * q, 0); fn = SC[0][1]
    for s, g in SC:
        if f >= fr(s): fn = g
    fn(f); c.restore(); surf.flushAndSubmit() if hasattr(surf, "flushAndSubmit") else None; return buf
