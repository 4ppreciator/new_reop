"""스위스 그래픽 2편, 멸공 → 灭共. 빈칸 두 개를 글자의 뜻이 움직여서 채운다: 불에 뚜껑을 덮으면 灭, 둘이 함께 들면 共.
빨강은 '지금 보는 것'(타는 불, 쓰고 있는 획, 배우는 글자). 바탕색이 단원을 가른다: 종이 = 글자, 빨강 = 소리, 검정 = 낱말."""
from swisslib import *
MIX = "mix_miegong.wav"
CX, CY, CS = 60, 540, 960                                   # 글자 상자
H1, H2, HZ = 330, 480, 140                                  # 머리글 두 줄의 기준선과 크기
BOX = [(60, 1040, 460), (560, 1040, 460)]                   # 처음의 빈칸 두 개
GHOST, ASH, MUTE = (221, 219, 213), (74, 74, 74), (165, 165, 165)
MIE = Hanzi("灭", [4, 2, 3, 1, 0], [[(48, 127), (949, 127)], [(275, 300), (130, 610)], [(860, 290), (700, 600)], [(501, 163), (501, 430), (468, 600), (370, 760), (220, 880), (30, 960)], [(520, 301), (560, 500), (650, 690), (790, 830), (985, 935)]])
GONG = Hanzi("共", [3, 0, 1, 2, 5, 4], [[(73, 277), (933, 277)], [(324, 31), (324, 612)], [(675, 31), (675, 612)], [(42, 585), (961, 585)], [(400, 683), (60, 965)], [(600, 678), (945, 965)]])
FIRES = [Hanzi(ch) for ch in "火炎焱燚"]
def zoom(f, hits=(), a=.03, tau=4, y=1000): cam(540, y, 1 + a * pulse(f, sorted({*KICK, *hits}), tau), 0, 540, y)      # 킥마다 앞뒤로 '쿵'
def head(a, b=None, colr=INK, col2=None): T(a, 56, H1, "K", HZ, colr); T(b, 56, H2, "K", HZ, col2 or colr) if b else None
def big(t, colr, size=250, y=440, x=48): T(t, x, y, "K", size, colr)

# ---- -36 … -28  멸공, 중국어로 쓰면? ----
def title(dy=0, q=True): T("멸", 51, 757 + dy, "K", 566, INK, 1, "l", 0); T("공", 540, 757 + dy, "K", 566, INK, 1, "l", 0); T("중국어로 쓰면?", 56, 962 + dy, "K", 150, RED) if q else None
def sc_open(f):
    c.clear(col(PAGE)); z = arrive(f, -28, 13, "snap"); x, y, s = BOX[0]; c.save()
    if z > 0: cam(lerp(540, x + s / 2, z), lerp(960, y + s / 2, z), lerp(1, CS / s, z), 0, 540, lerp(960, CY + CS / 2, z))
    else: cam(540, 800, 1 + .085 * decay(f, -36, 5) + .03 * decay(f, -32, 4), 0, 540, 800 + 46 * decay(f, -36, 3.4))
    title(-620 * z)
    for i, (x, y, s) in enumerate(BOX):
        grid(x, y, s, arrive(f, -32, 9, "lin"), 1 if f >= fr(-32) else 0, INK, G1, 7); a = -31 + i
        if f >= fr(a): k = 1 + .3 * decay(f, a, 4) + (.35 * decay(f, -29, 4) if not i else 0); c.save(); cam(x + s / 2, y + s / 2, k, 0, x + s / 2, y + s / 2); T("?", x + s / 2, y + s / 2 + 118, "K", 330, RED if f >= fr(-29) and not i else INK, 1, "c", 0); c.restore()
    c.restore()

# ---- -28 … 0  불이 번진다 → 뚜껑이 내려온다 ----
def wall(f, colr, amp, y0=0):
    for r in range(8):
        for q in range(4): burn(FIRES[0], 270 * q + 4, y0 + 250 * r, 262, f, colr, amp, r * 5 + q * 2)
def sc_fire(f):
    s = max(-28, 4 * (step(f) // 4)); i = (s + 28) // 4; k = decay(f, s, 5); hot = f >= fr(-8); c.clear(col(RED if hot else PAGE))
    if i < 4:
        sz = (600, 740, 860, 940)[i] * (1 + .10 * k); burn(FIRES[i], 540 - sz / 2, 1560 - sz * .975, sz, f, RED, 1.1); T("멸의 힌트는", 56, H1, "K", HZ, INK); T("불" * (i + 1), 56, H2, "K", HZ, RED)
    elif not hot: c.save(); zoom(f, TICK, .10, 5); wall(f, RED, 1.1, 520); c.restore(); T("어떻게 끌까?", 56, 420, "K", 186, INK)
    else:
        u = clamp((f - fr(-8)) / (fr(0) - fr(-8))); hit = arrive(f, 0, 11, "in"); lift = 1 - (1 - clamp((f - fr(-4)) / 26)) ** 2 if f >= fr(-4) else 0
        c.save(); cam(540, 1920, 1.06 + .10 * k + .30 * u * u, 0, 540, 1920); c.translate(0, 1920); c.scale(1, 1 - .30 * hit); c.translate(0, -1920); wall(f, WHITE, 1.1 + 1.2 * u); c.restore()
        e = lerp(-40, 520, arrive(f, -8, 8, "in")) - 110 * lift * (1 - hit) + (732 - 520) * hit; e += 7 * math.sin(f * 2.1) * lift * (1 - hit)
        rect(0, -80, W, e, INK); T("덮으면?", 48, e - 110, "K", 250, WHITE)

# ---- 0 … 16  쾅: 불이 꺼지고 灭 ----
def sc_lid(f):
    c.clear(col(INK)); k0 = max(decay(f, 0, 3.4), .7 * decay(f, 12, 3.4)); c.save(); cam(540, 1000, 1 + .10 * k0 + .025 * pulse(f, (4, 8), 4), 0, 540, 1000 + 74 * k0)
    up = arrive(f, 4, 6, "in") * (1 - arrive(f, 12, 7, "in")); on = fr(8) <= f < fr(12); a = 7 * math.sin(f * .9) * up if on else 0
    if on: burn(MIE, CX, CY, CS, f, RED, 1.2, 0, (1, 2, 3, 4))
    else:
        MIE.draw(CX, CY, CS, ASH if fr(4) <= f < fr(8) else WHITE, (1, 2, 3, 4)); n = f - fr(last(f, (0, 12)))       # 뚜껑이 닫히면 불이 위에서 아래로 꺼진다
        if n < 14: c.save(); c.clipRect(skia.Rect(-W, lerp(CY + 300, CY + CS, 1 - (1 - n / 14) ** 2), 2 * W, 2 * H)); MIE.draw(CX, CY, CS, RED, (1, 2, 3, 4)); c.restore()
    c.save(); c.translate(0, -155 * up + a); MIE.draw(CX, CY, CS, WHITE, (0,)); c.restore(); c.restore()
    if f < fr(4): big("꺼진다!", WHITE); return
    x = 56
    for t, s, cc in (("뚜껑 ", 4, WHITE), ("+ ", 8, WHITE), ("불 ", 8, RED if on else WHITE), ("= ", 12, WHITE), ("멸", 12, RED)):
        if f >= fr(s): T(t, x, H1, "K", HZ, cc); x += twidth(t, "K", HZ, -.02) - .02 * HZ
    if f >= fr(12): T("끄다, 없애다", 56, H2, "K", HZ, WHITE)

# ---- 획순: 한 획씩 박자에 꽂힌다 ----
def writer(h, hits, done, l1, l2, s2):
    d = [14] + [min(16, fr(b) - fr(a) - 2) for a, b in zip(hits, hits[1:])]
    def g(f):
        inv = f >= fr(done); c.clear(col(RED if inv else PAGE)); n = sum(f >= fr(s) for s in hits); c.save(); zoom(f, hits + (done,), .035)
        if not inv: grid(CX, CY, CS, 1, 1, G1, G1, 6); h.draw(CX, CY, CS, GHOST)
        em(CX, CY, CS)
        for i, s in enumerate(hits): h.stroke(i, arrive(f, s, d[i], "in"), WHITE if inv else RED if i >= n - 1 else INK)
        c.restore(); c.restore(); fg = WHITE if inv else INK; head(l1, l2 if f >= fr(s2) else None, fg)
        k = 1 + .16 * decay(f, last(f, hits + (done,)), 4); c.save(); cam(890, 370, k, 0, 890, 370); cc = WHITE if inv else RED; T("획", 1024, 480, "K", 130, cc, 1, "r", 0); T(str(n), 906, 484, "K", 310, cc, 1, "r", 0); c.restore()
    return g

# ---- 32 … 48  한국 滅 ↔ 중국 灭: 겉이 떨어지고 속만 남는다 ----
OLD = Hanzi("滅"); WATER, FRAME, SAME = (4, 5, 11), (7, 8, 9, 10, 12), ((0, 0), (1, 3), (2, 1), (3, 2), (6, 4)); PX, PZ, PT, PB = 400, 640, 215, 915
def sc_compare(f):
    c.clear(col(PAGE)); rect(0, 880, W, H, INK); c.save(); zoom(f, (), .03, 4, 880)
    for grp, s, dx in ((WATER, 35, -5), (FRAME, 38, 4)):
        n = max(0, f - fr(s)); back = arrive(f, 44, 8, "in"); y = 1.3 * n * n if back <= 0 else -760 * (1 - back)
        if y < 1700:
            for j in grp: b = OLD.b[j]; c.save(); r = 0 if back > 0 else n * dx * .22 * (1 + j % 3); mx, my = PX + (b.left() + b.right()) / 2 * .64, PT + (b.top() + b.bottom()) / 2 * .64; c.translate(mx + (dx * n * .6 if back <= 0 else 0), my + y); c.rotate(r); c.translate(-mx, -my); OLD.draw(PX, PT, PZ, INK, (j,)); c.restore()
    c.save(); mx, my = PX + 538 * .64, PT + 610 * .64; cam(mx, my, 1 + .28 * decay(f, 36, 5), 0, mx, my); OLD.draw(PX, PT, PZ, RED, [a for a, _ in SAME]); c.restore(); p = arrive(f, 40, 14, "in")
    if p >= 1: MIE.draw(PX, PB, PZ, RED)
    elif p > 0:
        for a, b in SAME:
            q, r = OLD.b[a], MIE.b[b]; k = PZ / 1000; X, Y, Wd, Ht = (lerp(PX + q.left() * k, PX + r.left() * k, p), lerp(PT + q.top() * k, PB + r.top() * k, p), lerp(q.width(), r.width(), p) * k, lerp(q.height(), r.height(), p) * k)
            c.save(); c.translate(X, Y); c.scale(Wd / q.width(), Ht / q.height()); c.translate(-q.left(), -q.top()); c.drawPath(OLD.p[a], paint(RED)); c.restore()
    c.restore(); T("한국", 56, H1, "K", HZ, INK); T("중국", 56, 1060, "K", HZ, WHITE)
    if f >= fr(35): T("겉을", 58, 720, "K", 100, INK); T("떼면", 58, 828, "K", 100, INK)
    if f >= fr(40): T("속만", 58, 1380, "K", 100, WHITE); T("남는다", 58, 1488, "K", 100, WHITE)

# ---- 48 … 64  멸에서 ㄹ이 떨어지면 miè ----
_m = contours("멸", "K"); MTOP, RIEUL, RB = join([_m[i][0] for i in (0, 1, 3)]), _m[2][0], _m[2][1]
def pin(t, i, x, y, size, colr, acc, k=1.):                 # 병음. i 번째 글자 위에 4성 기호(내려긋는 막대)
    q = x
    for j, ch in enumerate(t):
        w = twidth(ch, "K", size, 0)
        T(ch, q, y, "K", size, colr, 1, "l", 0)
        if j == i: m = q + w / 2; P = skia.Path(); P.addPoly([skia.Point(m + a * size, y + b * size - (1 - k) * size * 1.6) for a, b in ((-.20, -.83), (.01, -.83), (.15, -.63), (-.01, -.63))], True); c.drawPath(P, paint(acc)) if k > 0 else None
        q += w - size * .012
    return q - x
def sc_rieul(f):
    if f < fr(58):
        c.clear(col(PAGE)); c.save(); zoom(f, (48, 52), .03); n = f - fr(54); x, y = 540 - 432, 500; em(x, y - (40 * decay(f, 54, 7) if n >= 0 else 0), 1000); c.drawPath(MTOP, paint(INK)); c.restore()
        em(x, y, 1000); mx, my = (RB.left() + RB.right()) / 2, (RB.top() + RB.bottom()) / 2
        if n >= 0: c.translate(mx - 1.5 * n, my + 18 + 1.15 * n * n); c.rotate(-.9 * n - 5); c.translate(-mx, -my)
        c.drawPath(RIEUL, paint(RED if f >= fr(52) else INK)); c.restore(); c.restore(); head("멸에서", "ㄹ을 떼면?" if f >= fr(52) else None); return
    c.clear(col(RED)); c.save(); zoom(f, (58,), .05, 4, 800); pin("mie", 2, 50, 1040, 556, WHITE, INK); c.restore(); head("중국어로는", None, WHITE)
    if f >= fr(60): T("미", 320, 1340, "K", 240, INK); T("에", 545, 1440, "K", 240, INK)

# ---- 4성: 흰 선 = 선생님, 검은 선 = 따라 하는 나 ----
AX, AY, BX, BY = 70, 640, 1010, 1330
def slide(p, th, colr): c.drawLine(AX, AY, lerp(AX, BX, p), lerp(AY, BY, p), paint(colr, Style=skia.Paint.kStroke_Style, StrokeWidth=th)) if p > 0 else None
def tone(t, i, hint, l1, says, echoes):
    def g(f):
        c.clear(col(RED)); a, b = last(f, says), last(f, echoes); mine = b is not None and (a is None or b > a); L = lambda s: clamp((f - fr(s) + 1) / (.30 * FPS)) ** 1.35
        c.save(); zoom(f, says + echoes, .025); slide(1, 8, (247, 120, 126)); slide(1 if mine else L(a), 104, WHITE); slide(L(b), 104, INK) if mine else None
        pin(t, i, 48, 1470, 330, INK if mine else WHITE, INK if mine else WHITE); T(hint[0], 610 if len(hint) > 1 else 700, 790 if len(hint) > 1 else 800, "K", 230, INK if mine else WHITE); T(hint[1], 825, 950, "K", 230, INK if mine else WHITE) if len(hint) > 1 else None
        c.restore(); head(l1, ("따라 해 봐요" if b == echoes[0] else "한 번 더!") if mine else None, WHITE, INK)
    return g

# ---- 80 … 96  灭火器: 킥마다 불이 하나씩 꺼진다 ----
def row(f, chars, pys, hits, size, x0, y0, hot):             # 낱말: 킥마다 한 글자가 위에서 꽂힌다
    for i, (ch, py, s) in enumerate(zip(chars, pys, hits)):
        p = arrive(f, s, 7, "in")
        if p > 0: x = x0 + i * size; T(ch, x, y0 + .88 * size - (1 - p) * 700, "K", size, RED if i in hot else WHITE, 1, "l", 0)
        if p >= 1: T(py, x + size / 2, y0 + size + 88, "K", 82, (190, 190, 190), 1, "c", 0)
GY = 1500; FX = (502, 656, 810, 960)
def extinguisher(kick):
    c.save(); c.translate(0, -10 * kick); c.drawRoundRect(skia.Rect(70, 1062, 270, GY - 8), 40, 40, paint(RED)); rect(146, 1012, 194, 1070, WHITE); c.drawRoundRect(skia.Rect(118, 966, 222, 1020), 8, 8, paint(WHITE))
    P = skia.Path(); P.addPoly([skia.Point(*q) for q in ((112, 946), (296, 896 + 26 * kick), (296, 924 + 26 * kick), (112, 974))], True); c.drawPath(P, paint(WHITE))
    P = skia.Path(); P.moveTo(218, 994); P.cubicTo(330, 990, 330, 1050, 326, 1180); c.drawPath(P, paint(WHITE, Style=skia.Paint.kStroke_Style, StrokeWidth=26)); P = skia.Path(); P.addPoly([skia.Point(*q) for q in ((306, 1162), (420, 1128), (420, 1252), (306, 1218))], True); c.drawPath(P, paint(WHITE))
    rect(70, 1190, 270, 1350, WHITE); T("灭", 170, 1190 + 126, "K", 132, INK, 1, "c", 0); c.restore()
def sc_tool(f):
    hits = (80, 84, 88, 92); c.clear(col(INK)); c.save(); zoom(f, hits, .025); rect(-400, GY, W + 400, GY + 10, WHITE); row(f, "灭火器", ("miè", "huǒ", "qì"), hits, 330, 45, 190, (0,)); extinguisher(pulse(f, hits, 4))
    for i, s in enumerate(hits):
        n = f - fr(s); flame(FX[i], GY - 2, 264, f, RED, INK, i * 2, 1 if n < 0 else 1 - n / 4)
        if n >= 0: rect(FX[i] - 56, GY - 16, FX[i] + 56, GY, ASH)
    for i, s in enumerate(hits):                             # 흰 약제 한 줄기와 뭉게뭉게
        n = f - fr(s); q, z = n / 13, n / 18
        if 0 <= q < 1:
            t = q ** 1.6; ax, ay, w = lerp(420, FX[i], t), lerp(1190, 1390, t), lerp(34, 96, t); P = skia.Path(); P.addPoly([skia.Point(*v) for v in ((ax, ay - w), (FX[i] + 10, 1290), (FX[i] + 10, 1482), (ax, ay + w))], True); c.drawPath(P, paint(WHITE)) if q < .75 else None
        for dx, dy, r in ((-62, -40, 46), (0, -110, 60), (60, -50, 50), (-20, -30, 52), (36, -150, 36)) if 0 <= z < 1 else ():
            r *= 1.25 * (1 - z * z); c.drawCircle(FX[i] + dx * (1 + .5 * z), GY - 20 + dy * (1 + .7 * z), r, paint(WHITE)) if r > 9 else None
    c.restore(); T("소화기!", 48, 850, "K", 230, WHITE) if f >= fr(92) else T("불 끄는 기구는?", 56, 800, "K", 130, WHITE)

# ---- 96 … 112  共: 혼자 들면 기우뚱, 함께 들면 번쩍 ----
GL = 1560                                                   # 이 장면의 바닥
def atlas(x, yb, colr, sh=0.):                               # 두 팔로 받쳐 든 사람. yb = 짐의 바닥, 바닥과의 틈 300(웅크림) ~ 400(섬)
    t = clamp((GL - yb - 300) / 100); ys, yh = yb + 128, lerp(GL - 84, GL - 140, t); S = lambda w: paint(colr, Style=skia.Paint.kStroke_Style, StrokeWidth=w, StrokeJoin=skia.Paint.kRound_Join, StrokeCap=skia.Paint.kRound_Cap)
    c.save(); c.translate(x + sh, 0); c.drawCircle(0, yb + 66, 50, paint(colr)); c.drawRoundRect(skia.Rect(-56, ys, 56, yh + 18), 28, 28, paint(colr))
    for d in (-1, 1):
        for pts, w in ((((38, ys + 24), (118, ys - 6), (104, yb + 18)), 38), (((30, yh), (lerp(104, 48, t), lerp(GL - 96, GL - 84, t)), (lerp(72, 50, t), GL - 23)), 46)): P = skia.Path(); P.moveTo(d * pts[0][0], pts[0][1]); [P.lineTo(d * a, b) for a, b in pts[1:]]; c.drawPath(P, S(w))
    c.restore()
BS = 820; BX0 = 540 - BS / 2; XL, XR = BX0 + .244 * BS, BX0 + .761 * BS
def sc_lift(f):
    c.clear(col(PAGE)); hits = (96, 100, 104, 108); c.save(); zoom(f, hits, .03, 4, 1100)
    if f >= fr(108): GONG.draw(CX, CY, CS, INK, (0, 1, 2, 3)); GONG.draw(CX, CY, CS, RED, (4, 5)); c.restore(); big("공 = 함께", INK, 230, 430); return
    two = arrive(f, 104, 9, "in"); th = 25.4 * arrive(f, 100, 24, "in") * (1 - two); th += 1.6 * math.sin(f * 1.5) * decay(f, 100, 9); yb = lerp(GL - 300, GL - 400, arrive(f, 108, 12, "in")) + 14 * pulse(f, (96, 104), 4); sh = 5 * math.sin(f * 1.7) * (1 if fr(100) <= f < fr(104) else .4 if f < fr(100) else 0)
    rect(-400, GL, W + 400, GL + 10, INK); c.save(); c.translate(XL, yb); c.rotate(th); c.translate(-XL, -yb); GONG.draw(BX0, yb - .656 * BS, BS, INK, (0, 1, 2, 3)); c.restore(); atlas(XL, yb, RED, sh)
    if two > 0: atlas(XR + 640 * (1 - two), yb, RED)
    c.restore()
    if f >= fr(104): head("함께 들면", "번쩍!" if f >= fr(106) else None, INK, RED)
    else: head("혼자 들면", "기우뚱" if f >= fr(100) else None)

# ---- 128 … 136  한국 共 = 중국 共 ----
def sc_same(f):
    c.clear(col(PAGE)); p = arrive(f, 132, 8, "in"); k = 1 + .03 * pulse(f, (128, 132), 4); c.save(); cam(540, 1000, k, 0, 540, 1000)
    GONG.draw(lerp(36, CX, p), lerp(300, CY, p), lerp(600, CS, p), INK)
    if p < 1: c.saveLayer(None, skia.Paint(BlendMode=skia.BlendMode.kMultiply)); GONG.draw(lerp(444, CX, p), lerp(920, CY, p), lerp(600, CS, p), (248, 10, 22)); c.restore()
    c.restore()
    if f < fr(131): T("한국", 690, 680, "K", 160, INK); T("중국", 110, 1290, "K", 160, RED)
    if p >= 1: big("똑같다!", INK)

# ---- 144 … 160  公共汽车: 킥마다 한 명씩 함께 탄다 ----
def sc_bus(f):
    hits = (144, 148, 152, 156); n = sum(f >= fr(s) for s in hits); c.clear(col(INK)); k = pulse(f, hits, 4); c.save(); zoom(f, hits, .025); row(f, "公共汽车", ("gōng", "gòng", "qì", "chē"), hits, 252, 36, 215, (1,))
    go = 1040 * clamp((f - fr(158)) / (fr(160) - 1 - fr(158))) ** 2; rect(-40, 1436, W + 40, 1446, WHITE); c.save(); c.translate(-1300 * (1 - arrive(f, 144, 13, "out3")) + go, 12 * k)
    c.drawRoundRect(skia.Rect(70, 900, 1010, 1380), 54, 54, paint(WHITE)); rect(110, 1262, 970, 1284, RED)
    for i in range(4):
        x = 112 + i * 216; c.save(); c.clipRect(skia.Rect(x, 950, x + 196, 1200), True); rect(x, 950, x + 196, 1200, INK); p = arrive(f, hits[i], 6, "in")
        if p > 0: y = 1200 + (1 - p) * 260 - 14 * decay(f, hits[i], 5); cc = RED if i == n - 1 or (i >= n) else WHITE; c.drawCircle(x + 98, y - 142, 46, paint(cc)); c.drawRoundRect(skia.Rect(x + 34, y - 84, x + 162, y + 90), 46, 46, paint(cc))
        c.restore()
    c.restore(); c.save(); c.translate(-1300 * (1 - arrive(f, 144, 13, "out3")) + go, 0)
    for x in (270, 810): c.drawCircle(x, 1376, 82, paint(INK)); c.drawCircle(x, 1376, 62, paint(WHITE)); c.drawCircle(x, 1376, 22, paint(INK))
    c.restore(); c.restore(); T("버스!", 48, 820, "K", 240, WHITE) if f >= fr(156) else T("함께 타는 차는?", 56, 770, "K", 130, WHITE)

# ---- 160 … 176  빈칸이 채워진다 ----
def sc_fill(f):
    c.clear(col(PAGE)); c.save(); zoom(f, (160, 164, 168, 172), .03, 4, 1100); title(0, f < fr(168))
    for i, ((x, y, s), h, t0, cc) in enumerate(zip(BOX, (MIE, GONG), (160, 164), (INK, RED))):
        grid(x, y, s, 1, 1, INK, G1, 7); p = arrive(f, t0, 7, "in")
        if p > 0: c.save(); c.clipRect(skia.Rect(x, y - (400 if p < 1 else 60), x + s, y + s + 60)); h.draw(x + 14, y + 14 - (1 - p) * 460, s - 28, cc); c.restore()
    if f >= fr(168): T("공산주의를", 56, 962, "K", 134, RED)
    if f >= fr(172): T("없앤다", 56 + twidth("공산주의를 ", "K", 134, -.02), 962, "K", 134, INK)
    c.restore()

# ---- 176 … 192  깜짝 퀴즈: 불이야! ----
def sc_quiz(f):
    roll = (183, 185, 186, 187); c.clear(col(INK)); ok = f >= fr(188); n = 1 + sum(f >= fr(s) for s in roll); c.save(); zoom(f, (176, 180) + roll + (188,), .03, 4, 1920)
    for r in range(n):
        for q in range(4): x, y = 270 * q + 4, 1690 - 262 * r; MIE.draw(x, y, 262, ASH) if ok else burn(FIRES[0], x, y, 262, f, RED, 1.2, r * 5 + q * 2)
    c.restore()
    for i, (t, s, y) in enumerate((("公共汽车", 179, 640), ("灭火器", 180, 920))):
        p = arrive(f, s, 6, "in"); win = ok and i
        if p <= 0 or (ok and not i): continue
        c.save(); c.translate((1 - p) * (1200 if i else -1200), 0); cam(540, y + 125, 1 + .09 * decay(f, 188, 5) if win else 1 + .02 * pulse(f, roll, 3), 0, 540, y + 125); rect(56, y, 1024, y + 250, WHITE if win else INK); c.drawRect(skia.Rect(60, y + 4, 1020, y + 246), paint(WHITE, Style=skia.Paint.kStroke_Style, StrokeWidth=8))
        T(str(i + 1), 96, y + 170, "K", 130, RED if win else MUTE); T(t, 220, y + 192, "K", 192, INK if win else WHITE, 1, "l", 0); c.restore()
    if ok: big("소화기!", WHITE)
    else: T("불이야!", 48, 350, "K", 210, RED); T("뭘 찾을까?", 56, 530, "K", 150, WHITE)

# ---- 192 …  정리 한 장 → 첫 화면으로 돌아간다 ----
CARD = [(MIE, "miè", "끄다·없애다", "灭火器", "소화기", 196, 40), (GONG, "gòng", "함께", "公共汽车", "버스", 200, 560)]
def sc_card(f):
    c.clear(col(RED)); c.save(); cam(540, 800, 1 + .09 * decay(f, 192, 6) + .028 * clamp((f - fr(192)) / (fr(212) - fr(192))), 0, 540, 800); rect(538, 300, 542, lerp(300, 1500, arrive(f, 196, 12, "in")), WHITE) if f >= fr(196) - 12 else None
    for h, py, ko, wd, wk, s, x in CARD:
        k = 1 + .07 * decay(f, s, 5); m = x + 240; c.save(); cam(m, 540, k, 0, m, 540); h.draw(x, 290, 480, WHITE); c.restore()
        rise(py, m, 960, "K", 178, INK, f, s, 7, "c"); rise(ko, m, 1096, "K", 92, WHITE, f, s, 7, "c"); rise(wd, m, 1310, "K", 116, WHITE, f, s + 8, 7, "c"); rise(wk, m, 1420, "K", 80, INK, f, s + 8, 7, "c")
    c.restore()
    for s, x0, x1 in ((212, 0, 540), (216, 540, 1080)):
        if f >= fr(s): c.save(); c.clipRect(skia.Rect(x0 - BL if not x0 else x0, -BL, x1 + BL if x1 == W else x1, H + BL)); c.clear(col(PAGE)); title(0); c.restore()

SC = [(-36, sc_open), (-28, sc_fire), (0, sc_lid), (16, writer(MIE, (16, 19, 22, 26, 28), 30, "뚜껑 먼저,", "불 나중", 19)), (32, sc_compare), (48, sc_rieul), (64, tone("mie", 2, "미에", "4성은 뚝!", (64, 72), (68, 76))), (80, sc_tool),
      (96, sc_lift), (112, writer(GONG, (112, 116, 119, 121, 122, 123), 124, "짐 먼저,", "사람 나중", 116)), (128, sc_same), (136, tone("gong", 1, "꽁", "또 4성, 뚝!", (136,), (140,))), (144, sc_bus), (160, sc_fill), (176, sc_quiz), (192, sc_card)]
OUT = {32: (0, -150, 0), 48: (0, 0, .12), 64: (0, 0, .16), 80: (-170, 0, 0), 96: (0, 0, .10), 128: (0, 0, .12), 136: (0, -150, 0), 144: (-170, 0, 0), 176: (0, 0, .12), 192: (0, 0, .20)}
draw = film(SC, OUT)
