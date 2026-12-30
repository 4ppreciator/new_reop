"""먹: 화선지 위의 큰 붓. 획은 빨라지며 내리꽂혀 박자에 딱 멈추고, 그 순간 먹이 튄다. 주홍은 선생님의 붉은 붓 하나뿐."""
from inklib import *
from score import fr, at, arrive, decay, pulse, last, clap, lerp, clamp, KICK, CLAP, TICK, FPS
MG = 60; PH_, PW_ = H + 2 * MG, W + 2 * MG
PAPER = np.clip(paper_tex(PH_, PW_), 0, 255).astype(np.uint8); SP = np.ascontiguousarray(SPECK[:PH_, :PW_])
RED, INKC = np.array([38, 42, 186], np.float32), np.array([21, 20, 22], np.float32)
CS, C1, C2 = 200, 290, 468                                          # 제목 크기와 두 줄의 기준선
GX, GY_, GZ = 50, 556, 980
HEAD, FOOT = (40, 130, 1040, 510), (40, 1490, 1050, 1800)             # 먹물이 튀지 않게 비워 둘 글씨 자리                                          # 큰 글자 상자

# ---------- 붓질 만들기 ----------
def m_fan():
    d = {f"s{i}": m for i, m in enumerate(strokes("車", GX, GY_, GZ, seed=1, squash=.94))}; d["a1"], d["a2"] = writing("이 글자,", 56, C1, CS), writing("중국에선 4획", 56, C2, CS); w = bwidth("중국에선 ", CS); d["ring"] = ring(56 + w + 92, C2 - 48, 146, 118, 10, -110, 385, .6, 3, -.1)
    d["sp"] = splash(560, 1040, 150, 700, 24, 5, hole=.42, keep=[HEAD]); d["sp2"] = splash(880, 1540, 40, 260, 20, 6)
    for i in range(1, 8): d[f"n{i}"] = writing(str(i), 74, 1736, 460, seed=i, bold=.010)
    d["u"] = writing("획", 280, 1728, 190); d["l1"], d["l2"] = writing("한국 車", 540, 1598, 170), writing("수레 차·거", 540, 1738, 162)
    X, Y, Z = 90, 580, 900
    for i, L in enumerate(([[(X, Y), (X + Z, Y)], [(X + Z, Y), (X + Z, Y + Z)], [(X + Z, Y + Z), (X, Y + Z)], [(X, Y + Z), (X, Y)]], [[(X, Y + Z / 2), (X + Z, Y + Z / 2)], [(X + Z / 2, Y), (X + Z / 2, Y + Z)]], [[(X, Y), (X + Z, Y + Z)], [(X + Z, Y), (X, Y + Z)]])): d[f"g{i}"] = merge([(ribbon(q, [2.6, 2.2, 2.6], .25, 30 + i * 4 + j, 0, .8, False), 1.) for j, q in enumerate(L)])
    for i in range(7): x, y = d[f"s{i}"].end; d[f"p{i}"] = splash(x, y, *((26, 210, 15) if i < 6 else (16, 96, 13)), 40 + i, ang=math.pi / 2 if i in (1, 6) else 0 if i != 2 else 1.6, spread=1.3, keep=[FOOT])
    return d
def m_jian():
    d = {f"s{i}": m for i, m in enumerate(strokes("车", GX, GY_, GZ, seed=2, bold=.026, dry=.62, squash=.94))}; d["a1"], d["a2"] = writing("중국 车", 96, C1, CS), writing("뜻은 차", 96, C2, CS)
    for i in range(1, 5): d[f"n{i}"] = writing(str(i), 100, 1724, 460, seed=i, bold=.010)
    for k, t in enumerate(("가로", "꺾기", "세로")): d[f"k{k}"] = writing(t, 320, 1722, 250, seed=k)
    for i in range(4): x, y = d[f"s{i}"].end; a = .42 if i == 3 else 0; d[f"p{i}"] = splash(x + 34 * math.cos(a), y + 34 * math.sin(a), 90, 520, 23, 60 + i, ang=a, spread=1.5, keep=[HEAD, (80, 1480, 660, 1850)])
    d["sp"] = splash(520, 1030, 150, 860, 25, 77, hole=.44, keep=[HEAD, (80, 1480, 660, 1850)]); d["b0"] = splash(560, 760, 760, 940, 21, 78, hole=.18); return d
def m_race():
    d = {f"f{i}": m for i, m in enumerate(strokes("車", 34, 206, 700, seed=3))}; d.update({f"j{i}": m for i, m in enumerate(strokes("车", 40, 1046, 690, seed=4, bold=.026))})
    for y, a, b, n, p in ((0, "한국", "수레 차", 7, "m"), (840, "중국", "차", 4, "n")): d[p + "a"] = merge([(writing(a, 762, y + 256, 158), 1.), (writing(b, 764, y + 372, 112), .85)]); d.update({f"{p}{i}": writing(str(i), 742, y + 664, 480, seed=i, bold=.010) for i in range(1, n + 1)}); d[p + "u"] = writing("획", 944, y + 676, 158)
    d["me"], d["ne"] = writing("끝", 770, 896, 190), writing("끝!", 770, 896 + 844, 190); d["ring"] = ring(392, 1408, 326, 338, 20, -120, 400, .75, 5, -.06); d["sp"] = splash(392, 1408, 90, 600, 20, 81, hole=.5, keep=[(735, 200, 1080, 1800)]); return d
def letters(x, y, k, seed=0, dry=.55):
    """붓으로 쓴 c h e. (x, y) = 왼쪽 아래 기준선, k = 배율"""
    P = lambda q: [(x + a * k, y + b * k) for a, b in q]; w = lambda *v: [q * k for q in v]; c = ribbon(P([(272, -300), (206, -372), (110, -340), (44, -200), (92, -58), (190, -22), (292, -92)]), w(40, 50, 54, 56, 54, 46, 20), dry, seed + 1); h1 = ribbon(P([(382, -640), (388, -420), (384, -200), (386, -12)]), w(46, 56, 54, 50, 42), dry, seed + 2); h2 = ribbon(P([(396, -210), (450, -330), (540, -368), (606, -300), (616, -160), (622, -14)]), w(30, 42, 52, 54, 52, 46, 26), dry, seed + 3)
    e = ribbon(P([(724, -186), (840, -206), (956, -230), (936, -330), (840, -372), (742, -300), (708, -170), (764, -50), (866, -22), (984, -98)]), w(38, 44, 42, 46, 52, 54, 56, 54, 46, 18), dry, seed + 4); return c, merge([(h1, 1.), (h2, 1.)]), e
def m_che():
    d = dict(zip("che", letters(50, 1130, .92))); d["a1"] = writing("혀끝을 말아 올려", 56, C1 + 20, CS); d["mac"] = ribbon([(722, 650), (830, 642), (950, 646)], [30, 36, 34, 26], .5, 9)
    for i, (y, k) in enumerate(((1452, .42), (1672, .28), (1828, .19))): q = letters(540 - 510 * k, y, k, 20 + i * 5, .4); d[f"e{i}"] = merge([(m, 1.) for m in q] + [(ribbon([(540 - 510 * k + a * k, y - 492 * k) for a in (736, 850, 990)], [30 * k, 36 * k, 28 * k], .4, 9 + i), 1.)])
    for i, (x, y) in enumerate(((300, 1040), (650, 1120), (1000, 1040))): d[f"p{i}"] = splash(x, y, 34, 240, 18, 90 + i, ang=.6, spread=1.6)
    d["pm"] = splash(950, 646, 26, 220, 14, 95, ang=0, spread=1.1); return d
def m_chu():
    d = {"a1": writing("'체' 말고 ", 56, C1 + 20, CS)}; d["a2"] = writing("'처'", 56 + bwidth("'체' 말고 ", CS), C1 + 20, CS); d["x"] = writing("체", 356, 976, 820, "c", 1, bold=.012); d["o"] = writing("처", 708, 1676, 940, "c", 2, bold=.014)
    d["x1"], d["x2"] = ribbon([(84, 520), (340, 760), (628, 1066)], [20, 30, 30, 22, 10], .7, 31), ribbon([(622, 500), (372, 752), (76, 1080)], [20, 30, 30, 22, 10], .7, 32); d["ring"] = ring(706, 1498, 304, 326, 22, -130, 398, .75, 7, .05); d["px"] = splash(356, 800, 90, 560, 21, 35, hole=.45, keep=[(40, 150, 800, 400)]); d["p"], d["q"] = splash(350, 790, 60, 420, 18, 33, keep=[(40, 150, 800, 400)]), splash(708, 1498, 120, 700, 23, 34, hole=.46, keep=[(40, 480, 690, 1110)]); return d
TONE = [([(0, 0), (1, 0)], "车", "차", .30), ([(0, .85), (.3, .75), (1, 0)], "", "글자 없음", .32), ([(0, .45), (.32, 1), (.55, .92), (1, .10)], "扯", "당기다", .42), ([(0, 0), (1, 1)], "撤", "거두다", .25)]
def curve(pts, x, y, w, h): q = [(x + a * w, y + b * h) for a, b in pts]; return q if len(q) > 2 else [q[0], ((q[0][0] + q[1][0]) / 2, (q[0][1] + q[1][1]) / 2), q[1]]
def m_tone():
    d = {"a1": writing("높낮이가 바뀌면", 56, 246, 186), "a2": writing("다른 글자", 56, 414, 186)}
    for i, (p, z, m, _) in enumerate(TONE):
        y = 466 + i * 332; c = curve(p, 306, y + 66, 372, 168); d[f"n{i}"] = merge([(writing(str(i + 1), 56, y + 244, 340, seed=i, bold=.008), 1.), (writing("성", 62 + bwidth(str(i + 1), 340), y + 242, 124), 1.)]); d[f"t{i}"] = ribbon(c, [19, 24, 22, 19, 11], .55, 50 + i); d[f"w{i}"] = ridge(c, y + 326, .50 if i else .34, 60 + i)
        d[f"z{i}"] = merge([(writing(z, 716, y + 192, 270), 1.), (writing(m, 724, y + 300, 132), 1.)]) if z else writing(m, 722, y + 204, 124, tone=.8)
        d[f"p{i}"] = splash(c[-1][0], c[-1][1], 18, 110, 11, 280 + i, ang=[0, -.6, -.6, .5][i], spread=1.2, keep=[(700, y - 20, 1070, y + 330)])
    d["sun"] = solid(skia.Path().addCircle(590, 466 + 66 - 62, 42), 3, .1, .05, 1.5); return d
def m_flat():
    d = {"a1": writing("1성", 34, 520, 620, bold=.008), "a2": writing("높고 평평하게", 56, 1738, 250, bold=.006), "ln": ribbon([(190, 748), (440, 744), (760, 752), (1190, 746)], [40, 46, 46, 42, 40, 38], .72, 41, .12, 5.), "sun": solid(skia.Path().addCircle(856, 592, 112), 5, .15, .06, 2.), "m5": writing("5", 64, 786, 190)}
    for i in range(4): y = 748 + 188 * (i + 1); d[f"h{i}"] = ribbon([(180, y), (500, y + 4), (1030, y - 2)], [8, 13, 12, 9, 5], .6, 43 + i, .1, 2.); d[f"m{i}"] = writing(str(4 - i), 64, y + 34, 170)
    d["sp"] = splash(900, 750, 70, 420, 18, 47, ang=0, spread=1.0); return d
PHI = [(96, 14), (100, 36), (104, 56), (108, 74)]
def m_cart():
    d = {}
    for n, a, b in (("q1", "수레를", "위에서 보면"), ("q2", "車", "위에서 본 수레"), ("q3", "車를 흘려 쓰면", "")): d[n] = merge([(writing(t, 56, y, CS), 1.) for t, y in ((a, C1), (b, C2)) if t])
    d["q4"] = writing("4획, 车", 56, C2 + 24, CS)
    for i, (_, g) in enumerate(PHI):
        R, y0 = lerp(800, 920, i / 3), lerp(1130, 1080, i / 3); V = lambda p: [(540 + a * R, y0 + b * R) for a, b in p]; it = []; nr = random_ = np.random.default_rng(i)
        for j, (n, p, cl) in enumerate(cart(math.radians(g), spokes=6, spin=.35 * i)):
            if n == "seat" or n == "far_sp" and i < 2: continue
            q = V(p); tn = .34 if n.startswith("far") and i < 3 else 1.
            if n in ("far", "near"): a0 = 7 + 11 * i; q = q[a0:] + q[:a0]; it.append((ribbon(q, np.array([.8, 1.1, 1, 1, .9, .8, .6]) * 19, .75, 100 + i * 20 + j, .08, 3., False), tn))
            elif cl: it += [(ribbon([u, ((u[0] + v[0]) / 2, (u[1] + v[1]) / 2 + 2), v], [13, 15, 13], .5, 100 + i * 20 + j + k, .06, 2., False), 1.) for k, (u, v) in enumerate(zip(q, q[1:] + q[:1]))]
            else: it.append((ribbon(q, [8, 7, 6] if "_sp" in n else [13, 13] if n == "post" else [26, 28, 24], .5, 100 + i * 20 + j, .05, 1.6, False), tn))
        d[f"c{i}"] = merge(it); d[f"p{i}"] = splash(540 + (-1) ** i * 360, y0 + 200, 40, 330, 16, 120 + i)
    d.update({f"f{i}": m for i, m in enumerate(strokes("車", GX, 600, GZ, seed=6, bold=.024))}); d.update({f"j{i}": m for i, m in enumerate(strokes("车", GX, 600, GZ, seed=7, bold=.030, dry=.85))}); d["sp"] = splash(540, 1090, 130, 740, 25, 130, hole=.42, keep=[HEAD])
    for i in range(4): x, y = d[f"j{i}"].end; d[f"r{i}"] = splash(x, y, 44, 340, 20, 140 + i, ang=math.pi / 2 if i == 3 else 0, spread=1.4)
    d["sp3"] = splash(540, 1090, 190, 860, 27, 149, hole=.42, keep=[HEAD]); return d
WORD = [("轮", "바퀴", "lún"), ("转", "돌다", "zhuàn"), ("辆", "차", "liàng")]
def poly(pts): P = skia.Path(); P.addPoly([skia.Point(*q) for q in pts], True); return P
def pic(ic, x, y, k, seed, dry=.4):                                 # 그림 도형을 먹으로 채운다(창과 바퀴 틈은 비운다)
    P = poly([(x + a * k, y + b * k) for a, b in ic["body"]]); cut = skia.Path(); [cut.addPath(poly([(x + a * k, y + b * k) for a, b in q])) for q in ic["win"]]; [cut.addCircle(x + a * k, y + b * k, r * k * 1.24) for a, b, r in ic["wheels"]]; P = skia.Op(P, cut, skia.PathOp.kDifference_PathOp)
    for a, b, r in ic["wheels"]: q = skia.Path(); q.addCircle(x + a * k, y + b * k, r * k); w = skia.Path(); w.addCircle(x + a * k, y + b * k, r * k * .34); P.addPath(skia.Op(q, w, skia.PathOp.kDifference_PathOp))
    return solid(P, seed, dry, .08, max(1., k / 190))
def m_combo():
    d = {"a1": writing("车", 56, C1 - 20, CS), "a2": writing("가 붙은 글자", 56 + bwidth("车", CS), C1 - 20, CS)}; Y0, PY = 356, 466
    for i, (ch, ko, py) in enumerate(WORD):
        y = Y0 + i * PY; st = strokes(ch, 30, y, 452, seed=8 + i, bold=.018, dry=.4); Q = set(hanzi(ch)["radStrokes"]); d[f"l{i}"] = merge([(m, 1.) for j, m in enumerate(st) if j in Q]); d[f"r{i}"] = merge([(m, 1.) for j, m in enumerate(st) if j not in Q]); d[f"p{i}"] = splash(440, y + 400, 40, 240, 13, 160 + i, ang=.9 if i < 2 else 2.0, spread=1.5, keep=[(500, y + 60, 1050, y + (400 if i < 2 else 440))])
        d[f"k{i}"] = merge([(writing(ko, 512, y + 210, 224), 1.), (writing(py, 518, y + 352, 158), .9)]) if i < 2 else writing(py, 518, y + 284, 150, tone=.9); d[f"h{i}"] = splash(150, y + 230, 26, 300, 12, 290 + i, hole=.5); d[f"b{i}"] = ribbon([(50, y - 4), (540, y), (1030, y - 4)], [3, 4, 2], .6, 170 + i, 0, 1.)
    y = Y0 + 2 * PY
    for j in range(4): d[f"q{j}"] = writing(f"차 {'한두세네'[j]} 대", 512, y + 150, 206); d[f"v{j}"] = pic(CAR, 512 + 128 * j, y + 412, 120, 180 + j, .2)
    cx, cy = 910, Y0 + 216
    for j in range(3): d[f"w{j}"] = merge([(ring(cx, cy, 104, 104, 11, -70 + 25 * j, 380, .6, 190), 1.)] + [(ribbon([(cx + r * math.cos(a), cy + r * math.sin(a)) for r in (8, 50, 92)], [6, 6, 4], .3, 191 + k, .04, 1., False), 1.) for k, a in enumerate(np.radians(np.arange(6) * 60 + 20 * j))])
    cy += PY
    for j in range(6): a0 = 60 * j; t = math.radians(a0 + 288); hx, hy = cx + 98 * math.cos(t), cy + 98 * math.sin(t); u = t + math.pi / 2 + .25; d[f"o{j}"] = merge([(ring(cx, cy, 98, 98, 17, a0, 285, .8, 200), 1.), (ribbon([(hx + 62 * math.cos(u + 2.5), hy + 62 * math.sin(u + 2.5)), (hx + 26 * math.cos(u), hy + 26 * math.sin(u)), (hx + 62 * math.cos(u - 2.5), hy + 62 * math.sin(u - 2.5))], [9, 13, 8], .3, 201, .04, 1., False), 1.)])
    return d
def m_word():
    d = {}
    for y, a, z2, ko, ks, ic, ix, iz, p, sd in ((0, "한국", "車", "기차", 330, TRAIN, 560, 450, "a", 10), (900, "중국", "车", "자동차", 296, CAR, 604, 420, "b", 12)):
        d[p + "z"] = merge([(m, 1.) for m in strokes("汽", 30, y + 116, 396, seed=sd, bold=.022, dry=.35)]); d[p + "y"] = merge([(m, 1.) for m in strokes(z2, 412, y + 116, 396, seed=sd + 1, bold=.022, dry=.35)]); d[p + "n"] = writing(a, 830, y + 330, 186); d[p + "k"] = writing(ko, 50, y + 838, ks, bold=.008); d[p + "i"] = pic(ic, ix, y + 850, iz, 210 + sd, .2)
        d[p + "p"] = splash(ix + iz * .5, y + 800, 50, 420, 16, 270 + sd, ang=math.pi, spread=1.2, hole=.5, keep=[(40, y + 640, 40 + bwidth(ko, ks), y + 920)])
    return d
WG, LXX = 184, 744
def m_train():
    d = {"a": merge([(writing("중국어로", 56, C1, CS), 1.), (writing("기차는", 56, C2, CS), 1.)]), "z1": merge([(m, 1.) for m in strokes("火", 24, 566, 540, seed=14, bold=.030, dry=.5)]), "z2": merge([(m, 1.) for m in strokes("车", 520, 566, 540, seed=15, bold=.030, dry=.5)]), "p1": splash(290, 860, 90, 560, 19, 220, hole=.46, keep=[(540, 560, 1080, 1120)]), "p2": splash(800, 860, 90, 560, 19, 221, hole=.46, keep=[(20, 560, 560, 1120)]), "p0": splash(760, 1610, 90, 640, 20, 224, ang=-2.75, spread=1.0, hole=.12), "rail": ribbon([(-90, 1668), (540, 1664), (1170, 1670)], [9, 12, 11, 9], .6, 222, .06, 2.), "t": pic(TRAIN, LXX, 1652, 300, 223, .3)}
    for i in range(1, 5):
        x = LXX - i * WG; P = skia.Path(); P.addRect(skia.Rect(x + 4, 1494, x + 168, 1616)); P.addRect(skia.Rect(x + 160, 1592, x + 190, 1602)); q = skia.Path(); [q.addRect(skia.Rect(x + 22 + 48 * j, 1518, x + 52 + 48 * j, 1560)) for j in range(3)]; P = skia.Op(P, q, skia.PathOp.kDifference_PathOp); [P.addCircle(x + c, 1630, 24) for c in (42, 130)]; d[f"g{i}"] = solid(P, 230 + i, .3, .08, 1.6); d[f"m{i}"] = bloom(LXX + 40 - 150 * (i - 1), 1330 - 46 * (i - 1), 84 + 34 * i, 240 + i, .50)
    return d
INFO = [("발음", "chē"), ("성조", "1성"), ("뜻", "차"), ("획수", "4획")]
def m_final():
    d = {f"s{i}": m for i, m in enumerate(strokes("车", 60, 480, 960, seed=2, bold=.030, dry=.62, squash=.96))}; d["sp"] = splash(540, 960, 230, 960, 27, 250, hole=.46, keep=[(30, 130, 1050, 450), FOOT]); w = bwidth("上", 380); d["t1"], d["t2"] = writing("上", 46, 396, 380, bold=.008), writing("车!", 46 + w, 396, 380, bold=.008); d["t3"] = seal("타!", 806, 152, 236, 3)
    for i, (a, b) in enumerate(INFO): x = 52 + i * 252; d[f"i{i}"] = merge([(ribbon([(x, 1520), (x + 110, 1517), (x + 224, 1521)], [4, 6, 3], .5, 260 + i, .05, 1.), 1.), (writing(a, x, 1604, 112), .8), (writing(b, x - 4, 1740, 228, bold=.008), 1.)])
    return d
PAGE = {"fan": m_fan, "jian": m_jian, "race": m_race, "che": m_che, "chu": m_chu, "tone": m_tone, "flat": m_flat, "cart": m_cart, "combo": m_combo, "word": m_word, "train": m_train, "final": m_final}
_mk = {}
def marks(n):
    if n not in _mk: _mk[n] = cached(n, PAGE[n], "".join(__import__("inspect").getsource(q) for q in (letters, pic, curve)))
    return _mk[n]
def _mkjob(n): marks(n); return n
def prepare(only=None):
    from multiprocessing import get_context
    with get_context("spawn").Pool(4) as p: return list(p.imap_unordered(_mkjob, only or list(PAGE), 1))

# ---------- 화면 ----------
K, R, INV = [np.zeros((PH_, PW_), np.float32) for _ in range(3)]
def L(m, p=2., tone=1., red=False, dx=0, dy=0, soft=.07):
    if p > 0 and tone > .004: lay(R if red else K, m.D, m.T, m.x + MG + int(dx), m.y + MG + int(dy), np.float32(2. if p >= 1 else p), np.float32(tone), np.float32(soft))
def B(m, f, s, tone=1., red=False, n=5):                              # 먹 튐: 닿는 순간 절반, 나머지는 바깥으로 날아가며
    if f >= fr(s): x = clamp((f - fr(s) + 1) / n); L(m, 2. if x >= 1 else .20 + .86 * (1 - (1 - x) ** 2.2), tone, red)
HUD = []
_hl = {}
def H_(m, p=2., tone=1., red=False): HUD.append((m, p, tone, red))
def hud(Q, dy):                                                      # 카메라와 무관한 글씨: 둘레의 먹을 밀어내고 앉는다
    for m, p, t, r in HUD:
        if p <= 0: continue
        if id(m) not in _hl: _hl[id(m)] = halo(m)
        h = _hl[id(m)]
        if p >= 1: wipe(Q[:, :, 0], h.D, h.x, h.y + dy); wipe(Q[:, :, 1], h.D, h.x, h.y + dy)
        lay(Q[:, :, 1 if r else 0], m.D, m.T, m.x, m.y + dy, np.float32(2. if p >= 1 else p), np.float32(t), np.float32(.07))
_Y, _X = np.mgrid[0:PH_, 0:PW_].astype(np.float32); _f, _c = FIB[:PH_, :PW_], CLOUD[:PH_, :PW_]
FLOOD = np.hypot(_X - MG - 540, (_Y - MG - 1000) * .86) / 1130 + _c * .055 + _f * .006                    # 먹물이 번져 가는 순서
HALF = np.clip((_Y - MG - 960 - STREAK[(np.int32(_X) * 2) % 1024, (np.int32(_Y) // 3) % 2048] * 26 + 13 - _c * 5) / 2.5 + .5, 0, 1).astype(np.float32)
def flood(p): return np.clip((p * 1.35 - FLOOD) / .035 + .5, 0, 1).astype(np.float32)
def step(f): s = int(math.floor(at(f))); return s + 1 if f >= fr(s + 1) else s - 1 if f < fr(s) else s
def p_fan(f):                                                       # -36 … 0
    m = marks("fan")
    if f < fr(-32) - 7 or f < fr(-36):
        if f < fr(-36): return
        [L(m[f"s{i}"]) for i in range(7)]; B(m["sp"], f, -36); B(m["sp2"], f, -36); L(m["a1"]); L(m["a2"]); L(m["ring"], clamp((f - fr(-34) + 1) / 12), 1, True); return
    if fr(-6) - 3 <= f < fr(-6): return                              # 음악이 비는 찰나: 빈 종이
    n = sum(f >= fr(s) for s in TICK[:7]); L(m["a1"]); L(m["a2"]); L(m["ring"], 2, 1, True)
    for i, s in enumerate(S.PLUCK): L(m[f"g{i}"], arrive(f, s, 5, "lin"), .42 + .4 * decay(f, s, 5), True)
    for i, s in enumerate(TICK[:7]): L(m[f"s{i}"], arrive(f, s, 7)); B(m[f"p{i}"], f, s)
    if n: L(m[f"n{n}"]); L(m["u"]); L(m["l1"]); L(m["l2"])
    if f >= fr(-4): u = clamp((f - fr(-4)) / (fr(0) - 2 - fr(-4))); fl = flood(u ** 2.0); np.maximum(K, fl, out=K); np.multiply(R, 1 - fl, out=R)
def p_jian(f):                                                      # 0 … 16
    m = marks("jian"); h = (0, 4, 8, 12); n = max(1, sum(f >= fr(s) for s in h)); INV[:] = 1. if f < fr(12) else 0.; H_(m["a1"]); H_(m["a2"], arrive(f, 14, 6)); H_(m[f"n{n}"]); H_(m[("k0", "k1", "k0", "k2")[n - 1]])
    for i, s in enumerate(h): L(m[f"s{i}"], arrive(f, s, 6) if i else 2.); B(m[f"p{i}"], f, s, n=6)
    q = clamp((at(f) - 1.5) / 2.3); B(m["b0"], f, 0, 1 - q ** 1.5, n=8) if q < 1 else None; B(m["sp"], f, 12, n=7)
def p_race(f):                                                      # 16 … 32
    m = marks("race"); np.copyto(INV, HALF); sa, sb = [16 + 2 * i for i in range(7)], [16 + 2 * i for i in range(4)]; na, nb_ = sum(f >= fr(s) for s in sa), sum(f >= fr(s) for s in sb)
    for i, s in enumerate(sa): L(m[f"f{i}"], arrive(f, s, 5))
    for i, s in enumerate(sb): L(m[f"j{i}"], arrive(f, s, 5))
    L(m["ma"]); L(m["na"])
    if na: L(m[f"m{na}"]); L(m[f"n{nb_}"]); L(m["mu"]); L(m["nu"])
    if f >= fr(22): L(m["ne"]); B(m["sp"], f, 22); L(m["ring"], clamp((f - fr(22) + 2) / 13) ** .8, 1, True)
    if f >= fr(28): L(m["me"])
def p_che(f):                                                       # 32 … 48
    m = marks("che"); L(m["a1"], arrive(f, 34, 7))
    for i, (c, s) in enumerate(zip("che", (32, 35, 38))): L(m[c], arrive(f, s, 7) if i else 2.); B(m[f"p{i}"], f, s)
    L(m["mac"], arrive(f, 40, 8), 1, True); B(m["pm"], f, 40, 1., True)
    for i, s in enumerate((42, 44, 46)): L(m[f"e{i}"], 2 if f >= fr(s) else 0, (.62, .40, .25)[i])
def p_chu(f):                                                       # 48 … 64
    m = marks("chu"); L(m["a1"]); L(m["x"], arrive(f, 48, 6), 1 if f < fr(54) else .20); B(m["px"], f, 48); L(m["x1"], arrive(f, 51, 5), 1, True); L(m["x2"], arrive(f, 52, 4), 1, True); B(m["p"], f, 51, 1., True)
    L(m["o"], arrive(f, 58, 9)); L(m["a2"], arrive(f, 58, 7)); B(m["q"], f, 58); L(m["ring"], clamp((f - fr(60) + 2) / 14) ** .8, 1, True)
def p_tone(f):                                                      # 64 … 80
    m = marks("tone"); L(m["a1"]); L(m["a2"]); h = (64, 68, 72, 76); n = sum(f >= fr(s) for s in h)
    for i, s in enumerate(h):
        if f < fr(s) and i: continue
        o = 1. if i >= n - 1 else .5; p = clamp((f - fr(s) + 1) / (TONE[i][3] * FPS)); L(m[f"n{i}"], 2, o); L(m[f"z{i}"], 2, o); L(m[f"w{i}"], p, .5 + .5 * o); L(m[f"t{i}"], p, .35 + .65 * o); L(m[f"p{i}"], 2, o) if p >= 1 else None
    L(m["sun"], 2, 1, True)
def p_flat(f):                                                      # 80 … 96
    m = marks("flat"); L(m["a1"]); L(m["a2"]); L(m["m5"], 2, .8); L(m["sun"], 2 if f >= fr(88) else 0, 1, True)
    for i, s in enumerate((83, 86, 90, 92)): p = arrive(f, s, 5, "lin"); L(m[f"h{i}"], p, .62 - .11 * i); L(m[f"m{i}"], 2 if f >= fr(s) else 0, .75 - .08 * i)
    L(m["ln"], clamp((f - fr(80) + 1) / (1.15 * FPS)))
def p_cart(f):                                                      # 96 … 128
    m = marks("cart")
    if f < fr(112): i = max(0, sum(f >= fr(s) for s, _ in PHI) - 1); L(m["q1"]); L(m[f"c{i}"]); B(m[f"p{i}"], f, PHI[i][0]); return
    L(m["q2" if f < fr(116) else "q3"]); L(m["q4"]) if f >= fr(123) else None; dim = lerp(1, .13, clamp((f - fr(117)) / 9))
    if f < fr(124): [L(m[f"f{i}"], 2, dim) for i in range(7)]; B(m["sp"], f, 112, dim)
    for i, s in enumerate((119, 121, 122, 123)): L(m[f"j{i}"], arrive(f, s, 5)); B(m[f"r{i}"], f, s, n=4)
    if f >= fr(124): B(m["sp3"], f, 124, n=7); INV[:] = 1.
def p_combo(f):                                                     # 128 … 160
    m = marks("combo"); INV[:] = 1. if f >= fr(128) else 0.;                # 붓이 흰 종이를 깔고, 박자에 검게 뒤집힌다
    L(m["a1"], 2, 1, True); L(m["a2"]); sp = step(f)
    for i, s in enumerate((132, 140, 148)): L(m[f"b{i}"], 2, .5); L(m[f"l{i}"], arrive(f, 128, 3), 1, True); B(m[f"h{i}"], f, 128, 1., True, 4); L(m[f"r{i}"], arrive(f, s, 6)); (L(m[f"k{i}"]), B(m[f"p{i}"], f, s)) if f >= fr(s) else None
    if f >= fr(132): L(m[f"w{sp % 3 if f >= fr(136) else 0}"])
    if f >= fr(140): L(m[f"o{(sp - 144) % 6 if f >= fr(144) else 0}"])
    v = (148, 152, 154, 156); n = sum(f >= fr(s) for s in v); L(m[f"q{n-1}"]) if n else None; [L(m[f"v{j}"]) for j in range(n)]
def p_word(f):                                                      # 160 … 176
    m = marks("word"); np.copyto(INV, HALF); [L(m[q]) for q in ("an", "az", "ay", "bn", "bz")]; L(m["by"], 2, 1, True); g = lambda s: (1 - arrive(f, s, 10, "in")) * 700
    if f >= fr(164) - 10: L(m["ai"], 2, 1, False, g(164)); L(m["ak"], arrive(f, 164, 6)); B(m["ap"], f, 164)
    if f >= fr(168) - 10: L(m["bi"], 2, 1, False, g(168)); L(m["bk"], arrive(f, 168, 6)); B(m["bp"], f, 168)
def p_train(f):                                                     # 176 … 192
    m = marks("train"); INV[:] = 0. if f >= fr(176) else 1.                 # 먹이 덮고, 박자에 종이로 뒤집힌다
    go = clamp((f - fr(188)) / (fr(192) - fr(188))) ** 2.2 * 1900; come = (1 - arrive(f, 176, 9, "in")) * 900; L(m["a"], arrive(f, 176, 6)); L(m["rail"]); L(m["t"], 2, 1, False, go + come); B(m["p0"], f, 176, 1 - clamp((at(f) - 179) / 3)) if f < fr(182) else None
    for z, p, s, r in (("z1", "p1", 180, False), ("z2", "p2", 182, True)): L(m[z], arrive(f, s, 7), 1, r); B(m[p], f, s, 1., r)
    for i, s in enumerate((183, 185, 186, 187), 1): (L(m[f"g{i}"], 2, 1, False, go), L(m[f"m{i}"], clamp(.55 + (f - fr(s)) / 9), 1)) if f >= fr(s) else None
    if f >= fr(188): u = clamp((f - fr(188)) / (fr(192) - 2 - fr(188))); fl = flood(u ** 2.4); np.maximum(K, fl, out=K); np.multiply(R, 1 - fl, out=R)
def p_final(f):                                                     # 192 …
    m = marks("final"); [L(m[f"s{i}"]) for i in range(4)]; B(m["sp"], f, 192, n=7)
    if f >= fr(196) - 6:
        L(m["t1"], arrive(f, 196, 6)); L(m["t2"], arrive(f, 198, 6)); L(m["t3"], 2 if f >= fr(200) else 0, 1, True)
        for i in range(4): L(m[f"i{i}"], arrive(f, 196 + i, 6))
SC = [(-36, "fan", p_fan), (0, "jian", p_jian), (16, "race", p_race), (32, "che", p_che), (48, "chu", p_chu), (64, "tone", p_tone), (80, "flat", p_flat), (96, "cart", p_cart), (128, "combo", p_combo), (160, "word", p_word), (176, "train", p_train), (192, "final", p_final)]
# 장면 바꾸기: (칸, 프레임 수, 방식, 방향) wipe = 큰 붓이 쓸고 지나감, whip = 두루마리를 확 당김
TR = {16: (9, "wipe", 0), 32: (10, "whip", (1, 0)), 48: (9, "wipe", 1), 64: (10, "whip", (0, 1)), 80: (9, "wipe", 0), 96: (10, "whip", (0, -1)), 128: (9, "wipe", 2), 160: (10, "whip", (1, 0)), 176: (9, "wipe", 3)}
CAMK = {"fan": [(-36, 1, 0, 0, 1, 0)] + [(s, 6, -3 * i, 0, 1 + .008 * i, .5 * (-1) ** i) for i, s in enumerate(TICK[1:7], 1)] + [(-4, 8, 0, 20, 1.10, 0)], "jian": [(0, 1, -10, -170, 1.92, -4.5), (3, 6, -30, -150, 1.74, 3.2), (4, 5, -70, -90, 1.52, 2.4), (6, 6, -40, -60, 1.44, -3.0), (8, 7, 0, 30, 1.10, -1.6), (11, 6, 0, 20, 1.13, 1.6), (12, 5, 0, 0, 1, 0)], "race": [(16, 1, 0, 0, 1, 0), (22, 6, 8, 60, 1.04, .8), (28, 6, 0, 0, 1, 0)],
        "che": [(32, 1, 0, 0, 1, 0), (40, 7, 0, 10, 1.03, 1.0), (42, 5, 0, 30, 1.02, -.8), (44, 5, 0, 56, 1.02, .6), (46, 5, 0, 76, 1.02, 0)], "chu": [(48, 1, 0, 0, 1, 0), (51, 5, -16, -50, 1.05, -1.6), (58, 8, 0, 40, 1.02, .8)], "tone": [(64, 1, 0, 0, 1, 0)], "flat": [(80, 1, 0, 0, 1, 0)], "cart": [(96, 1, 0, 0, 1, 0), (112, 6, 0, 20, 1.05, 0), (118, 6, 0, 0, 1, 0)], "combo": [(128, 1, 0, 0, 1, 0)], "word": [(160, 1, 0, 0, 1, 0)], "train": [(176, 1, 0, 0, 1, 0), (182, 6, 10, -20, 1.04, 0), (188, 5, 0, 0, 1, 0)], "final": [(192, 1, 0, 20, 1.22, -1.5), (196, 10, 0, 0, 1, 0)]}
def cam(n, f):
    v = np.array(CAMK[n][0][2:], float)
    for s, d, *w in CAMK[n][1:]: v = v + (np.array(w, float) - v) * arrive(f, s, d)
    return v
KI = {s: i for i, s in enumerate(KICK)}; BIG = {-36: 3.4, 0: 5.5, 4: 2.4, 8: 2.4, 12: 3.4, 16: 1.8, 48: 2.2, 64: 1.6, 80: 2, 96: 1.6, 128: 2.4, 160: 1.8, 176: 1.8, 112: 2.4, 124: 1.4, 192: 3.6}
def punch(f):                                                       # 킥마다 종이가 쿵
    s = last(f, KICK); q = last(f, TICK[:7]) if f < fr(0) else None; s = q if q is not None and (s is None or q > s) else s
    if s is None: return 0., 1
    return decay(f, s, 3.4) * BIG.get(s, 1.), 1 if KI.get(s, s // 4) % 2 else -1
_q4 = np.zeros((PH_, PW_, 4), np.float32); _q4[:, :, 3] = SP
def view(n, fn, f, out, f_cam=None):
    K[:] = 0; R[:] = 0; INV[:] = 0; HUD.clear(); fn(f); dx, dy, z, r = cam(n, f if f_cam is None else f_cam); k, sg = punch(f); over = clamp((f - fr(-4)) / (fr(0) - fr(-4))) if f < fr(0) else 0; j = np.random.default_rng(f).uniform(-1, 1, 2) * 9 * over
    q, sq = clap(f); z *= 1 + .030 * k + .012 * q; a = math.radians(r + .5 * sg * k + .55 * sq * q); co, si = math.cos(a), math.sin(a); cx, cy = 540 + dx + j[0] + 20 * sq * q + MG, 960 + dy + 9 * k + j[1] + MG; z = max(z, 1.0); A = np.array([[z * co, z * si, W / 2 - z * (co * cx + si * cy)], [-z * si, z * co, H / 2 - z * (-si * cx + co * cy)]])
    _q4[:, :, 0] = K; _q4[:, :, 1] = R; _q4[:, :, 2] = INV; Q = cv2.warpAffine(_q4, A, (W, H), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE); hud(Q, int(-7 * k))
    P = cv2.warpAffine(PAPER, A, (W, H), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT); press(Q, P, RED, INKC, np.float32(1 + .07 * q), out); return out
def _front(d):                                                      # 큰 붓이 지나가는 순서 지도: 앞머리가 갈래갈래 갈라진다
    y, x = np.mgrid[0:H, 0:W]; u, v, n = ((x, y, W), (y, x, H), (W - 1 - x, y, W), (H - 1 - y, x, H))[d]; q = STREAK[(v // 3 * 2 + v % 3) % 1024, (u // 2 + 300 * d) % 2048]; b = np.sin(v / (H if d % 2 == 0 else W) * math.pi) * .10; return (u / n * .80 + (q - .5) * .20 - b + .10).astype(np.float32)
_fr = {}
_a, _b = np.zeros((H, W, 3), np.uint8), np.zeros((H, W, 3), np.uint8)
def draw(f):
    i = max(0, sum(f >= fr(s) for s, _, _ in SC) - 1); s, n, fn = SC[i]
    if i + 1 < len(SC) and SC[i + 1][0] in TR and f >= fr(SC[i + 1][0]) - TR[SC[i + 1][0]][0]:
        s2, n2, fn2 = SC[i + 1]; d, kind, w = TR[s2]; x = (f - fr(s2) + d) / d; view(n, fn, f, _a); view(n2, fn2, f, _b, fr(s2))
        if kind == "wipe":
            if w not in _fr: _fr[w] = _front(w)
            g = np.clip((x ** 2.3 * 1.10 - _fr[w]) / .022 + .5, 0, 1)[..., None]; return (_a * (1 - g) + _b * g).astype(np.uint8)
        u, u2 = x ** 2.6, min(1., (x + 1 / d)) ** 2.6; ax = 0 if w[0] else 1; sg = w[0] + w[1]; N_ = (W, H)[ax]; o = int(round(u * N_)); q = np.empty_like(_a); v = max(1, int((u2 - u) * N_ * .55) | 1)
        if ax == 0: (q.__setitem__(np.s_[:, :W - o], _a[:, o:]), q.__setitem__(np.s_[:, W - o:], _b[:, :o])) if sg > 0 else (q.__setitem__(np.s_[:, o:], _a[:, :W - o]), q.__setitem__(np.s_[:, :o], _b[:, W - o:]))
        else: (q.__setitem__(np.s_[:H - o], _a[o:]), q.__setitem__(np.s_[H - o:], _b[:o])) if sg > 0 else (q.__setitem__(np.s_[o:], _a[:H - o]), q.__setitem__(np.s_[:o], _b[H - o:]))
        return cv2.blur(q, (v, 1) if ax == 0 else (1, v)) if v > 2 else q
    view(n, fn, f, _a)
    if f > fr(219) - 40: return (_a * clamp((fr(219) - f) / 40) ** .9).astype(np.uint8)
    return _a
