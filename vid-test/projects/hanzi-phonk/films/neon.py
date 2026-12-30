"""네온 밤거리: 비 오는 골목의 벽 하나. 카메라가 마디 첫 박마다 다음 간판에 휙 내려앉고, 간판은 킥에 맞춰 한 관씩 켜진다."""
from neonlib import *
from score import fr, at, arrive, decay, pulse, last, clap, lerp, clamp, KICK, CLAP, TICK, FPS
CW, CAP, C2 = 118, 300, 432                                      # 제목 크기와 두 줄의 기준선
ORG, TUR = "#e08a5c", "#8fe9e0"                                  # 획 안쪽에 칠한 면
def tw(t, size): return twidth(t, "T", size, 0)
def swap(w, items):                                               # 같은 자리에서 바뀌는 글씨(꺼지면 보이지 않는다)
    for n, t, x, y, size, gas, R in items: w.text(n, t, x, y, size, gas, R, ghost=0)
def circle(x, y, r, a0=0, a1=360, n=72): return [(x + r * math.cos(math.radians(a)), y + r * math.sin(math.radians(a))) for a in np.linspace(a0, a1, n)]
def loop(pts, r=10):                                              # 닫힌 도형 → 한 곳이 트인 관
    p = [np.array(q, float) for q in pts]; m = (p[0] + p[-1]) / 2; return rnd([m] + p + [m + (p[-1] - m) * .0 + (p[-1] - p[0]) / max(1e-6, np.hypot(*(p[-1] - p[0]))) * 14], r)
def icon(w, name, ic, x, y, k, gas, R=8, ghost=1.):
    P = lambda q: [(x + a * k, y + b * k) for a, b in q]; body = [loop(P(ic["body"]), 12)]; w.tube(name, body, gas, R, ghost=ghost, ties=False)
    for q in ic["win"]: w.tube(name, [loop(P(q), 6)], gas, R * .62, ghost=ghost, caps=False, ties=False)
    for a, b, r in ic["wheels"]: w.tube(name, [circle(x + a * k, y + b * k, r * k * .86, -80, 260)], gas, R * .8, ghost=ghost, ties=False)

# ---------- 간판 열두 개 ----------
def b_fan():
    w = World(11); w.rod([(1050, -80), (1050, 1742)], 21); w.rod([(-80, 172), (260, 190), (640, 186), (1160, 160)], 5); w.text("a1", "이 글자,", 56, CAP, CW); w.text("a2", "중국에선", 56, C2, CW); w.text("a3", "4획", 56 + tw("중국에선 ", CW), C2, CW, "cyan", 8)
    w.board(50, 486, 960, 930, "#4a170e"); X, Y, Z = 90, 506, 880
    w.tube("g0", [rnd([(X + 20, Y + 20), (X + Z - 20, Y + 20), (X + Z - 20, Y + Z - 20), (X + 20, Y + Z - 20), (X + 20, Y + 40)], 16)], "argon", 4, .5, 0, ties=False); w.tube("g1", [[(X + 34, Y + Z / 2), (X + Z - 34, Y + Z / 2)], [(X + Z / 2, Y + 34), (X + Z / 2, Y + Z - 34)]], "argon", 4, .5, 0, ties=False); w.tube("g2", [[(X + 40, Y + 40), (X + Z - 40, Y + Z - 40)], [(X + Z - 40, Y + 40), (X + 40, Y + Z - 40)]], "argon", 4, .5, 0, ties=False)
    G = skia.Path(); [G.addPath(skia.Path().moveTo(*a).lineTo(*b)) for a, b in (((X + 20, Y + Z / 2), (X + Z - 20, Y + Z / 2)), ((X + Z / 2, Y + 20), (X + Z / 2, Y + Z - 20)), ((X + 20, Y + 20), (X + Z - 20, Y + Z - 20)), ((X + Z - 20, Y + 20), (X + 20, Y + Z - 20)))]; G.addRect(skia.Rect(X + 20, Y + 20, X + Z - 20, Y + Z - 20)); Q = skia.Path(); skia.Paint(Style=skia.Paint.kStroke_Style, StrokeWidth=4).getFillPath(G, Q); w.painted(Q, "#c98a6a", .55)
    w.glyph("s", FAN, X, Y, Z, "neon", 11, 27, ORG)
    swap(w, [(f"n{i}", str(i), 46, 1692, 290, "neon", 13) for i in range(1, 8)]); w.text("u", "획", 232, 1692, 110, "neon", 7.5, ghost=.6); w.text("l1", "한국 車", 500, 1556, 96, "white", 6.5); w.text("l2", "수레 차·거", 500, 1676, 82, "white", 5.5); return w
def b_jian():
    w = World(12); w.rod([(24, -80), (24, 1742)], 17); w.rod([(-80, 160), (400, 188), (1160, 168)], 5); w.text("a1", "중국 车", 56, CAP, CW); w.text("a2", "뜻은 차", 56, C2, CW, "amber", 7.5, ghost=0); w.board(50, 486, 980, 930, "#0a3440"); w.bulbs("b", rect_dots(76, 512, 928, 878, 46)); w.glyph("s", JIAN, 110, 506, 860, "cyan", 12, 32, TUR)
    swap(w, [(f"n{i}", str(i), 78, 1692, 290, "cyan", 13) for i in range(1, 5)] + [(n, t, 330, 1692, 128, "white", 7.5) for n, t in (("k0", "가로"), ("k1", "꺾기"), ("k3", "세로"))]); return w
def b_race():
    w = World(13); w.board(36, 236, 1008, 716, "#4a170e"); w.board(36, 990, 1008, 716, "#0a3440"); w.glyph("f", FAN, 50, 256, 676, "neon", 9.5, 22, ORG); w.glyph("j", JIAN, 50, 1010, 676, "cyan", 10.5, 26, TUR)
    for y, a, b, n, g, p in ((236, "한국", "수레 차", 7, "neon", "m"), (990, "중국", "차", 4, "cyan", "n")): w.text(p + "a", a, 764, y + 108, 84, "white", 6); w.text(p + "b", b, 766, y + 186, 58, "white", 4.4); swap(w, [(f"{p}{i}", str(i), 752, y + 566, 400, g, 15) for i in range(1, n + 1)]); w.text(p + "u", "획", 766, y + 672, 88, g, 6)
    w.text("me", "끝", 766 + tw("획 ", 88), 236 + 672, 88, "neon", 6, ghost=0); w.text("ne", "끝!", 766 + tw("획 ", 88), 990 + 672, 88, "cyan", 6, ghost=0); w.bulbs("b", rect_dots(60, 1014, 960, 668, 48)); return w
PS = 520; PW = [twidth(ch, "K", PS, 0) for ch in "che"]; PX = 540 - (sum(PW) - 20) / 2; PO = [PX, PX + PW[0] - 10, PX + PW[0] + PW[1] - 20]
def b_che():
    w = World(14, None); w.rod([(1052, -80), (1052, 2000)], 21); w.text("a1", "혀끝을 말아 올려", 56, CAP + 20, 118); w.board(36, 470, 1008, 760, "#3a1030")
    for i, ch in enumerate("che"): w.fat("che"[i], tpath(ch, PO[i], 1130, "K", PS, "l", 0), "pink", 11, 25, "#e58ab4")
    w.tube("mac", [[(PO[2] + 40, 640), (PO[2] + PW[2] - 40, 640)]], "cyan", 22, 1.6); [w.text(f"e{i}", "chē", 540, (1500, 1718, 1880)[i], (300, 220, 160)[i], "pink", (11, 8, 6)[i], "c", ghost=.35) for i in range(3)]; return w
def b_chu():
    w = World(15, None, "tile"); x = 56; x += w.text("a1", "'체'", x, CAP + 20, CW, "amber", 7.5); x += w.text("a2", " 말고 ", x, CAP + 20, CW); w.text("a3", "'처'", x, CAP + 20, CW, "green", 7.5); w.board(36, 420, 640, 640, "#4a2c0a"); w.board(404, 1120, 640, 640, "#0c3a1c"); w.text("x", "체", 356, 930, 560, "amber", 17, "c"); w.text("o", "처", 724, 1630, 560, "green", 17, "c", ghost=.6)
    w.tube("no", [[(90, 480), (622, 1000)], [(622, 480), (90, 1000)]], "red", 17, 1.2, 0); w.rod([(676, 1060), (720, 1090), (724, 1120)], 7); return w
TONE = [([(0, 0), (1, 0)], "车", "차", .30), ([(0, .85), (.3, .75), (1, 0)], "", "글자 없음", .32), ([(0, .5), (.32, 1), (.55, .92), (1, .15)], "扯", "당기다", .42), ([(0, 0), (1, 1)], "撤", "거두다", .25)]
def curve(pts, x, y, w, h):
    q = [(x + a * w, y + b * h) for a, b in pts]
    if len(q) == 2: return np.linspace(q[0], q[1], 24)
    out = []
    for i in range(len(q) - 1):
        a, b, d, e = [np.array(v) for v in (q[max(i - 1, 0)], q[i], q[i + 1], q[min(i + 2, len(q) - 1)])]; c1, c2 = b + (d - a) / 6, d - (e - b) / 6
        for t in np.linspace(0, 1, 14)[:-1]: out.append(b * (1 - t) ** 3 + 3 * c1 * t * (1 - t) ** 2 + 3 * c2 * t * t * (1 - t) + d * t ** 3)
    return np.array(out + [np.array(q[-1])])
def b_tone():
    w = World(16); w.text("a1", "높낮이가 바뀌면", 56, 250, 104, "white", 6.5); w.text("a2", "다른 글자", 56, 366, 104, "white", 6.5)
    for i, (p, z, m, _) in enumerate(TONE):
        y = 420 + i * 328; g = "cyan" if i == 0 else "argon"; w.board(36, y, 1008, 306, "#0a3440" if i == 0 else "#101c4c"); w.text(f"n{i}", str(i + 1), 62, y + 236, 220, g, 11); w.text(f"n{i}", "성", 196, y + 236, 64, g, 4.5); w.tube(f"t{i}", [curve(p, 330, y + 84, 320, 140)], g, 17, 1.2, ties=False, seg=3)
        if z: w.text(f"z{i}", z, 716, y + 190, 190, "white", 8.5); w.text(f"z{i}", m, 724, y + 276, 64, "white", 4.4)
        else: w.text(f"z{i}", m, 716, y + 178, 74, "violet", 5)
    return w
def b_flat():
    w = World(17, wall="tile"); w.text("a1", "1성", 40, 476, 340, "cyan", 17); w.text("a2", "높고 평평하게", 56, 1690, 132, "white", 8); w.tube("ln", [[(-78, 650), (1158, 650)]], "cyan", 28, 1.7, ties=True, seg=16)
    for i in range(4): y = 650 + 208 * (i + 1); w.tube(f"h{i}", [[(150, y), (1020, y)]], "argon", 7, 1., ties=False, seg=4); w.text(f"m{i}", str(4 - i), 60, y + 30, 84, "argon", 5.5)
    w.text("m5", "5", 60, 606, 84, "argon", 5.5); return w
PH = [(96, 14), (100, 36), (104, 56), (108, 74)]
def b_cart():
    w = World(18, None); w.rod([(24, -80), (24, 2000)], 17); swap(w, [("q1", "수레를", 56, CAP, CW, "white", 7), ("q1", "위에서 보면", 56, C2, CW, "white", 7), ("q2", "車", 56, CAP, CW, "white", 7), ("q2", "위에서 본 수레", 56, C2, CW, "white", 7), ("q3", "車를 흘려 쓰면", 56, CAP, CW, "white", 7), ("q4", "4획, 车", 56, C2, CW, "cyan", 7.5)]); w.board(36, 500, 1008, 1180, "#2e2410"); X, Y, Z = 80, 620, 920
    for i, (_, d) in enumerate(PH):
        R, y0 = lerp(800, 920, i / 3), lerp(1130, 1075, i / 3); V = lambda p: [(540 + a * R, y0 + b * R) for a, b in p]
        for n, p, cl in cart(math.radians(d), spokes=6, spin=.35 * i):
            if n in ("seat",) or (n == "far_sp" and i < 2): continue
            g = "neon" if n == "axle" else "amber"; r = 5 if "_sp" in n else 9.5 if n != "axle" else 15; w.tube(f"c{i}", [np.array(V(p) + V(p)[:1] if cl else V(p))], g, r, .32 if n.startswith("far") and i < 3 else .8 if "_sp" in n else 1., 0, caps=n == "axle", ties=False)
    w.glyph("f", FAN, X, Y, Z, "neon", 11.5, 28, None, ghost=0, glow=.30); w.glyph("j", JIAN, X, Y, Z, "cyan", 13, 34, None, ghost=0, glow=.22); return w
RAD = {}
def parts(ch, x, y, size):                                        # 가는 글자를 왼쪽 车 과 나머지로 나눈다
    L, R = skia.Path(), skia.Path(); A = skia.Matrix(); A.setScaleTranslate(size / 1000, size / 1000, x, y)
    for q, b in contours(ch, "Zt"): p = skia.Path(); q.transform(A, p); (L if b.right() < 455 else R).addPath(p)
    return L, R
WORD = [("轮", "바퀴", "lún", "pink"), ("转", "돌다", "zhuàn", "violet"), ("辆", "차", "liàng", "amber")]
CARS = [(520 + 124 * i, 0) for i in range(4)]
def b_combo():
    w = World(19, None, "shutter"); w.text("a1", "车", 56, CAP - 20, CW, "cyan", 8); w.text("a2", "가 붙은 글자", 56 + tw("车", CW), CAP - 20, CW)
    for i, (ch, ko, py, g) in enumerate(WORD):
        y = 344 + i * 462; w.board(36, y, 1008, 440, ("#3a1030", "#25104a", "#46300c")[i]); L, R = parts(ch, 48, y + 6, 420); w.path(f"l{i}", L, "cyan", 10.5); w.path(f"r{i}", R, g, 10.5)
        if i < 2: w.text(f"k{i}", ko, 506, y + 236, 134, "white", 7.5); w.text(f"k{i}", py, 510, y + 336, 76, g, 5)
        else: swap(w, [(f"q{j}", f"{'한두세네'[j]} 대", 506 + tw("차 ", 128), y + 170, 128, "white", 7.5) for j in range(4)]); w.text(f"k{i}", ko, 506, y + 170, 128, "white", 7.5); w.text(f"k{i}", py, 510, y + 258, 70, g, 5); [icon(w, f"v{j}", CAR, 506 + 130 * j, y + 392, 124, g, 4.2) for j in range(4)]
    cx, cy = 900, 344 + 222; w.tube("w", [circle(cx, cy, 92, -80, 268)], "pink", 8, ties=False); w.tube("w", [circle(cx, cy, 20, -80, 268)], "pink", 5, ties=False)
    for j in range(3): w.tube(f"w{j}", [[(cx + r * math.cos(a), cy + r * math.sin(a)) for r in (26, 82)] for a in np.radians(np.arange(6) * 60 + 20 * j)], "pink", 5, ghost=.5, caps=False, ties=False)
    cy = 344 + 462 + 222
    for j in range(6): a = -90 + 50 * j; w.tube(f"o{j}", [circle(cx, cy, 88, a, a + 40, 14)], "violet", 9, caps=False, ties=False)
    a = math.radians(212); p = np.array([cx + 88 * math.cos(a), cy + 88 * math.sin(a)]); w.tube("o5", [[p + (-44, 6), p + (6, -26), p + (26, 34)]], "violet", 9, caps=False, ties=False); return w
def b_word():
    w = World(20)
    for y, a, z2, g, ko, ic, bg, p in ((236, "한국", "車", "neon", "기차", TRAIN, "#4a170e", "a"), (990, "중국", "车", "cyan", "자동차", CAR, "#0a3440", "b")):
        w.board(36, y, 1008, 716, bg); w.text(p + "n", a, 64, y + 116, 96, "white", 6); w.text(p + "z", "汽", 56, y + 430, 330, "white", 11); w.text(p + "y", z2, 386, y + 430, 330, g, 13); w.text(p + "k", ko, 60, y + 650, 186 if p == "a" else 178, g, 11); icon(w, p + "i", ic, 668 if p == "a" else 622, y + 668, 320 if p == "a" else 396, g, 8)
    return w
LX, WG = 742, 180
def b_train():
    w = World(21); w.text("a1", "중국어로", 56, CAP, CW); w.text("a2", "기차는", 56, C2, CW); w.board(36, 486, 1008, 600, "#0c2038"); w.text("z1", "火", 60, 980, 480, "red", 17); A = skia.Matrix(); A.setScaleTranslate(.48, .48, 530, 546); P = skia.Path(); union([stroke_path(s) for s in JIAN]).transform(A, P); w.fat("z2", P, "cyan", 9, 19, TUR); w.tube("rail", [[(-78, 1652), (1158, 1652)]], "argon", 7, ties=True); w.rod([(-80, 1668), (1160, 1668)], 6)
    def train(n, dx, parts_, ghost):
        if 0 in parts_: icon(w, n, TRAIN, LX + dx, 1636, 300, "amber", 8.5, ghost)
        for i in parts_:
            if not i: continue
            x = LX - i * WG + dx; nm = n if len(parts_) > 1 else f"g{i}"; w.tube(nm, [loop([(x + 4, 1476), (x + 166, 1476), (x + 166, 1604), (x + 4, 1604)], 12)], "amber", 7.5, ghost=ghost, ties=False); [w.tube(nm, [loop([(x + 22 + 48 * j, 1500), (x + 54 + 48 * j, 1500), (x + 54 + 48 * j, 1542), (x + 22 + 48 * j, 1542)], 5)], "amber", 4, ghost=ghost, caps=False, ties=False) for j in range(3)]; [w.tube(nm, [circle(x + q, 1618, 17, -80, 260, 30)], "amber", 5, ghost=ghost, caps=False, ties=False) for q in (42, 128)]
    train("t", 0, [0], .5); [train("g", 0, [i], .5) for i in range(1, 5)]; train("d1", 150, [0, 1, 2, 3, 4], 0); train("d2", 420, [0, 1, 2, 3, 4], 0); train("d3", 780, [0, 1, 2, 3, 4], 0); return w
INFO = [("발음", "chē", "pink", "#3a1030"), ("성조", "1성", "cyan", "#0a3440"), ("뜻", "차", "amber", "#46300c"), ("획수", "4획", "green", "#0c3a1c")]
def b_final():
    w = World(22); w.text("t1", "上", 50, 344, 236, "pink", 12); w.text("t2", "车!", 50 + tw("上", 236), 344, 236, "pink", 12); w.text("t3", "타!", 770, 336, 216, "amber", 12); w.board(150, 392, 780, 780, "#0a3440"); w.bulbs("b", rect_dots(174, 416, 732, 732, 45.75)); w.glyph("s", JIAN, 200, 414, 690, "cyan", 11, 26, TUR)
    for i, (a, b, g, bg) in enumerate(INFO): x, y = 36 + 512 * (i % 2), 1206 + 266 * (i // 2); w.board(x, y, 496, 250, bg); w.text(f"i{i}", a, x + 34, y + 86, 60, "white", 4.4); w.text(f"i{i}", b, x + 34, y + 214, 134, g, 8.5)
    w.tube("i1", [[(36 + 512 + 290, 1206 + 120), (36 + 512 + 456, 1206 + 120)]], "cyan", 14, 1.2, ties=False); icon(w, "i2", CAR, 36 + 230, 1472 + 214, 236, "amber", 6.5); return w

CELL = {"fan": (0, 0, b_fan), "jian": (1, 0, b_jian), "race": (2, 0, b_race), "che": (2, -1, b_che), "chu": (3, -1, b_chu), "tone": (3, 0, b_tone), "flat": (4, 0, b_flat), "cart": (4, -1, b_cart), "combo": (5, -1, b_combo), "word": (5, 0, b_word), "train": (6, 0, b_train), "final": (9, 0, b_final)}
_sg = {}
def sign(n):
    if n not in _sg: _sg[n] = Sign(baked(n, CELL[n][2]))
    return _sg[n]
def _bake(n): baked(n, CELL[n][2]); return n
def prepare(only=None):                                           # 간판 굽기(코드가 바뀐 것만), 여러 개를 동시에
    from multiprocessing import get_context
    with get_context("spawn").Pool(4) as p: return list(p.imap_unordered(_bake, only or list(CELL), 1))

# ---------- 회로 밝기 ----------
def on(f, s, amp=1.6, tau=3.6): k = f - fr(s); return 0. if k < 0 else 1 + amp * math.exp(-k / tau)
def hit(f, s, d=6, amp=1.8, tau=3.6): p = arrive(f, s, d); return on(f, s, amp, tau) if f >= fr(s) else (.40, p) if p > 0 else 0.   # 빛이 관을 따라 달려와 박자에 번쩍
def step(f): s = int(math.floor(at(f))); return s + 1 if f >= fr(s + 1) else s - 1 if f < fr(s) else s
def chase(d, n, f, base=1., flash=0.):                            # 테두리 전구: 16분음표마다 한 칸
    s = step(f)
    for j in range(4): d[f"{n}{j}"] = base * (1. if (j - s) % 4 == 0 else .10) + flash
def buzz(f, i=0): return 1 + .035 * math.sin(f * 2.1 + i * 1.7)
def l_fan(f):
    d = {}; b = fr(0) - 6
    if f < fr(-36) or f >= b: return d
    if fr(-6) - 3 <= f < fr(-6): return d                           # 음악이 비는 찰나 → 정전
    over = clamp((f - fr(-4)) / (b - fr(-4))); boil = 1 + 6.5 * over ** 1.9 + (1.6 * over * math.sin(f * 2.9) if over > 0 else 0)
    first = on(f, -36, 2.2, 5) if f < fr(-32) - 7 else 0; d["a1"] = d["a2"] = on(f, -36); d["a3"] = on(f, -36)
    for i in range(7): d[f"s{i}"] = first or hit(f, TICK[i], 7)
    for i in range(7): d[f"s{i}"] = (d[f"s{i}"][0] * boil, d[f"s{i}"][1]) if isinstance(d[f"s{i}"], tuple) else d[f"s{i}"] * boil * buzz(f, i)
    for i, s in enumerate(S.PLUCK): d[f"g{i}"] = 2.4 * decay(f, s, 9) * (f >= fr(s))
    n = sum(f >= fr(s) for s in TICK[:7])
    if n: d[f"n{n}"] = on(f, TICK[n - 1]) * boil; d["u"] = boil; d["l1"] = d["l2"] = on(f, -32)
    k = f - fr(-4)
    if k >= 0: t = 0. if k > 13 else (1., 1.5, .3, .1, 1.2, .9, .15, .5, .05, .9, .1, .3, .05, .15)[k]; d.update({q: d[q] * t for q in ("a1", "a2", "a3", "l1", "l2")}); d.update({q: d[q] / boil * t for q in (f"n{n}", "u")})       # 전기를 다 빼앗긴 작은 글씨부터 꺼진다
    return d
def l_jian(f):
    d = {}; H4 = (0, 4, 8, 12); n = sum(f >= fr(s) for s in H4)
    if f < fr(0): return d
    d["a1"] = on(f, 0); d["a2"] = on(f, 14)
    for i, s in enumerate(H4): d[f"s{i}"] = hit(f, s, 6, 2.2) if f < fr(12) else on(f, 12, 2.4, 5)
    d[f"n{n}"] = on(f, H4[n - 1]); d[("k0", "k1", "k0", "k3")[n - 1]] = on(f, H4[n - 1]); chase(d, "b", f, .75 if f >= fr(12) else .45, 1.3 * pulse(f, KICK, 4) * (1 if f >= fr(12) else .35)); return d
def l_race(f):
    d = {}; A, B = [16 + 2 * i for i in range(7)], [16 + 2 * i for i in range(4)]
    if f < fr(16): return d
    na, nb_ = sum(f >= fr(s) for s in A), sum(f >= fr(s) for s in B); win = f >= fr(22)
    for i, s in enumerate(A): d[f"f{i}"] = hit(f, s, 5) if s > 16 else on(f, s)
    for i, s in enumerate(B): d[f"j{i}"] = (hit(f, s, 5) if s > 16 else on(f, s)) if not win else on(f, 22, 2.6, 6)
    d[f"m{na}"], d[f"n{nb_}"] = on(f, A[na - 1]), on(f, B[nb_ - 1]); d["ma"] = d["mb"] = d["mu"] = d["na"] = d["nb"] = d["nu"] = on(f, 16); d["ne"] = on(f, 22); d["me"] = on(f, 28)
    if win: chase(d, "b", f, .9, 1.4 * decay(f, 22, 6))
    return d
def l_che(f):
    d = {}
    if f < fr(32) - 6: return d
    for n, s in zip("che", (32, 35, 38)): d[n] = hit(f, s, 5) if s > 32 else on(f, s)
    d["mac"] = hit(f, 40, 8, 2.4, 5); d["a1"] = on(f, 34)
    for i, s in enumerate((42, 44, 46)): d[f"e{i}"] = (.16 + 2.3 * decay(f, s, 9)) * (f >= fr(s))
    if f >= fr(40):
        for n in "che": d[n] = d[n] * (1 + .5 * max(decay(f, s, 5) for s in (40, 42, 44, 46)))
    return d
def l_chu(f):
    d = {}
    if f < fr(48): return d
    d["a1"] = d["a2"] = on(f, 48); st = step(f)
    d["x"] = on(f, 48, 2.2) if st < 51 else {51: .85, 52: .22, 53: .6}.get(st, 0.); d["no"] = on(f, 51, 2.2, 5)
    if f >= fr(54): d["a1"] = .12
    d["o"] = hit(f, 58, 8, 2.4, 5) if f < fr(60) else on(f, 58, 2.4, 5) + .9 * decay(f, 60, 4); d["a3"] = on(f, 58); return d
def l_tone(f):
    d = {}
    if f < fr(64): return d
    d["a1"] = on(f, 64); d["a2"] = on(f, 64); h = (64, 68, 72, 76); n = sum(f >= fr(s) for s in h)
    for i, s in enumerate(h):
        if f < fr(s): continue
        o = 1 if i == n - 1 else .5; d[f"n{i}"] = o * on(f, s); d[f"z{i}"] = (o * on(f, s)) if TONE[i][1] else .55 * o * on(f, s); d[f"t{i}"] = (o * (1.15 + 1.4 * decay(f, s, 6)), clamp((f - fr(s) + 1) / (TONE[i][3] * FPS)))
    return d
def l_flat(f):
    d = {}
    if f < fr(80): return d
    d["a1"] = on(f, 80, 1.4, 5); d["a2"] = on(f, 80); d["m5"] = on(f, 80); d["ln"] = (1.25 + 1.2 * decay(f, 80, 8) + .5 * pulse(f, CLAP, 4), clamp((f - fr(80) + 1) / (1.15 * FPS)))
    for i, s in enumerate((83, 86, 90, 92)): p = arrive(f, s, 5, "lin"); d[f"h{i}"] = (on(f, s, 1.4) if f >= fr(s) else .5, p); d[f"m{i}"] = on(f, s)
    return d
def l_cart(f):
    d = {}
    if f < fr(96): return d
    if f < fr(112): d["q1"] = on(f, 96); i = sum(f >= fr(s) for s, _ in PH) - 1; d[f"c{i}"] = on(f, PH[i][0], 1.5); return d
    d["q2" if f < fr(116) else "q3"] = on(f, 112 if f < fr(116) else 116); dim = lerp(1, .22, clamp((f - fr(118)) / 6)); h = (119, 121, 122, 123)
    for i in range(7): d[f"f{i}"] = on(f, 112, 2.2, 5) * dim if f < fr(124) else .0
    for i, s in enumerate(h): d[f"j{i}"] = hit(f, s, 5, 2.4) if f < fr(124) else on(f, 124, 3, 6)
    d["q4"] = on(f, 123); return d
def l_combo(f):
    d = {}
    if f < fr(128): return d
    d["a1"] = d["a2"] = on(f, 128); sp = step(f)
    for i, s in enumerate((132, 140, 148)):
        d[f"l{i}"] = on(f, 128, 1.8) if f < fr(s) else on(f, s); d[f"r{i}"] = hit(f, s, 6, 2.2); d[f"k{i}"] = on(f, s)
    if f >= fr(132): d["w"] = on(f, 132); d[f"w{sp % 3 if f >= fr(136) else 0}"] = on(f, 132) + (.8 * decay(f, sp, 3) if f >= fr(136) else 0)
    if f >= fr(140):
        for j in range(6): d[f"o{j}"] = on(f, 140) if f < fr(144) else .18 + 1.6 * ((sp - 144) % 6 == j) + .5 * ((sp - 145) % 6 == j)
    n = sum(f >= fr(s) for s in (148, 152, 154, 156))
    if n: d[f"q{n-1}"] = on(f, (148, 152, 154, 156)[n - 1])
    for j, s in enumerate((148, 152, 154, 156)): d[f"v{j}"] = on(f, s, 2)
    return d
def l_word(f):
    if f < fr(160): return {}
    return {"an": on(f, 160), "az": on(f, 160), "ay": on(f, 160, 2), "bn": on(f, 160), "bz": on(f, 160), "by": on(f, 160, 2), "ak": on(f, 164), "ai": hit(f, 164, 8, 2), "bk": on(f, 168), "bi": hit(f, 168, 8, 2)}
def l_train(f):
    d = {}
    if f < fr(176): return d
    d["a1"] = d["a2"] = on(f, 176); d["z1"] = hit(f, 180, 7, 2.4); d["z2"] = hit(f, 182, 6, 2.4) if f < fr(188) else on(f, 188, 1.4, 10); d["rail"] = .8 + .5 * pulse(f, KICK, 5)
    if f < fr(189):
        d["t"] = on(f, 176) if f < fr(188) else on(f, 188, 2.2)
        for i, s in enumerate((183, 185, 186, 187)): d[f"g{i+1}"] = on(f, s, 2) if f < fr(188) else on(f, 188, 2.2)
    elif f < fr(192) - 3: i = min(3, step(f) - 188); d[f"d{i}"] = on(f, 188 + i)
    return d
def l_final(f):
    d = {}
    if f < fr(192): return d
    for i in range(4): d[f"s{i}"] = on(f, 192, 2.8, 7)
    d["t1"], d["t2"], d["t3"] = on(f, 196, 2), on(f, 198, 2), on(f, 200, 2); chase(d, "b", f, .9, 1.6 * max(decay(f, 192, 7), decay(f, 196, 5)))
    for i in range(4): d[f"i{i}"] = on(f, 196 + i, 1.8)
    return d
LV = {n: globals()["l_" + n] for n in CELL}

# ---------- 카메라: (칸, 먼저 출발하는 프레임, 간판, 옆, 위아래, 확대, 기울기) ----------
KEY = [(-36, 1, "fan", 0, 0, 1.0, 0)] + [(s, 6, "fan", 0, 0, 1.0 + .010 * i, 0) for i, s in enumerate(TICK[1:7], 1)] + [(-4, 8, "fan", 0, -20, 1.07, 0), (0, 1, "jian", -30, 16, 1.10, -1.5), (3, 6, "jian", -26, 0, 1.12, 1.5), (6, 6, "jian", -26, 24, 1.09, -1.3), (11, 5, "jian", -10, 10, 1.05, .8), (12, 5, "jian", 0, 0, 1.0, 0),
       (16, 10, "race", 0, 0, 1.0, 0), (22, 6, "race", 10, 70, 1.05, 0), (28, 6, "race", 0, 0, 1.0, 0), (32, 11, "che", 0, 0, 1.0, 0), (40, 7, "che", 0, 20, 1.03, 1.0), (42, 5, "che", 0, 70, 1.03, -.6), (44, 5, "che", 0, 110, 1.03, .4), (46, 5, "che", 0, 140, 1.03, 0), (48, 10, "chu", 0, 0, 1.0, 0), (51, 5, "chu", -26, -60, 1.07, -1.4), (58, 8, "chu", 14, 60, 1.04, 1.0),
       (64, 11, "tone", 0, 0, 1.0, 0), (80, 10, "flat", 0, 0, 1.0, 0), (96, 11, "cart", 0, 0, 1.0, 0), (112, 7, "cart", 0, 30, 1.05, 0), (119, 6, "cart", 0, 0, 1.0, 0), (128, 11, "combo", 0, 0, 1.0, 0), (160, 11, "word", 0, 0, 1.0, 0), (176, 10, "train", 0, 0, 1.0, 0), (182, 6, "train", 0, -20, 1.03, 0), (188, 5, "train", 0, 0, 1.0, 0), (192, 1, "final", 0, -178, 1.36, 0), (196, 10, "final", 0, 0, 1.0, 0)]
CUT = (fr(-36), fr(0), fr(192))
def cam(f):
    v = None
    for s, d, n, dx, dy, z, r in KEY:
        w = np.array([(CELL[n][0] + .5) * WW + dx, (CELL[n][1] + .5) * WH + dy, math.log(z), r]); v = w if v is None or fr(s) in CUT and f >= fr(s) else v + (w - v) * (arrive(f, s, d) if fr(s) not in CUT else 0)
    return v
KI = {s: i for i, s in enumerate(KICK)}
def punch(f):                                                     # 킥마다 화면이 쿵
    s = last(f, KICK); k = decay(f, s, 3.6) if s is not None else 0; b = {-36: 2.6, 0: 6.0, 4: 2.4, 8: 2.4, 12: 3.2, 112: 1.6, 124: 1, 192: 3}.get(s, 1.); sg = 1 if KI.get(s, 0) % 2 else -1; return k * b, sg
SPARK = []                                                        # (칸, 간판, 불꽃이 튀는 자리들, 개수, 색, 빠르기)
def _sp():
    e = lambda st, X, Y, Z: ([(st[1][2], (st[1][1] + st[1][3]) / 2)] if st[0] == "rect" and st[2] == "r" else [((st[1][0] + st[1][2]) / 2, st[1][3])] if st[0] == "rect" else [(840, 515)] if st[0] == "fold" else [(785, 660)], X, Y, Z); g = lambda q: [(q[1] + a * q[3] / 1000, q[2] + b * q[3] / 1000) for a, b in q[0]]
    for i, s in enumerate(TICK[:7]): SPARK.append((s, "fan", g(e(FAN[i], 90, 506, 880)), 14, "#ffb070", 9))
    for i, s in enumerate((0, 4, 8, 12)): SPARK.append((s, "jian", g(e(JIAN[i], 110, 506, 860)), 34, "#c8fff6", 13))
    SPARK.append((22, "race", [(700, 1100), (380, 1500)], 40, "#c8fff6", 13)); SPARK.append((51, "chu", [(356, 740)], 46, "#ffd9a0", 13)); SPARK.append((112, "cart", [(540, 640), (540, 1500)], 40, "#ffb070", 13))
    for i, s in enumerate((119, 121, 122, 123)): SPARK.append((s, "cart", g(e(JIAN[i], 80, 620, 920)), 22, "#c8fff6", 12))
    SPARK.append((124, "cart", [(540, 1000)], 60, "#c8fff6", 18)); SPARK.append((192, "final", [(540, 780)], 70, "#ffffff", 20)); [SPARK.append((s, "train", [(700, 1640)], 16, "#ffd9a0", 9)) for s in (183, 185, 186, 187, 189, 190, 191)]
_sp()
def sparks(f, to):                                                # 화면 위에 더할 불꽃과 유리 조각(0~255 회색 + 색)
    out = []
    for i, (s, n, pts, m, colr, v) in enumerate(SPARK):
        k = f - fr(s)
        if not 0 <= k < 34: continue
        r = np.random.default_rng(100 + i); o = np.zeros((H, W), np.uint8); ox, oy = CELL[n][0] * WW + M, CELL[n][1] * WH + M
        for j in range(m):
            p = pts[j % len(pts)]; a, u, life = r.uniform(0, 2 * math.pi), v * r.uniform(.25, 1.4), r.uniform(9, 33)
            if k >= life: continue
            P = lambda t: to(ox + p[0] + math.cos(a) * u * 9 * (1 - math.exp(-t / 9)), oy + p[1] + (math.sin(a) * u - 3) * 9 * (1 - math.exp(-t / 9)) + .42 * t * t); q0, q1 = P(k + .1), P(k + 1.1); b = int(255 * (1 - k / life) ** .7); cv2.line(o, (int(q0[0] * 16), int(q0[1] * 16)), (int(q1[0] * 16), int(q1[1] * 16)), b, 3 if j % 3 else 5, cv2.LINE_AA, 4)
        out.append((o, colr, 5.))
    k = f - fr(0)
    if 0 <= k < 40:                                                 # 드롭: 터진 옛 간판의 유리 조각
        r = np.random.default_rng(9); o = np.zeros((H, W), np.uint8)
        for j in range(150):
            a, u, sz = r.uniform(0, 2 * math.pi), r.uniform(10, 62), r.uniform(8, 40); w0, x0, y0 = r.uniform(-.3, .3), 540 + r.normal(0, 130), 900 + r.normal(0, 200); e = 11 * (1 - math.exp(-(k + 1) / 11)); x, y = x0 + math.cos(a) * u * e, y0 + math.sin(a) * u * e + .5 * k * k; t = a + w0 * k; q = np.array([[math.cos(t) * sz, math.sin(t) * sz], [math.cos(t + 2.4) * sz * .5, math.sin(t + 2.4) * sz * .5], [math.cos(t + 3.6) * sz * .7, math.sin(t + 3.6) * sz * .7]]) + (x, y); b = int((70 + 185 * abs(math.sin(t * 1.5 + j)) ** 3) * max(0, 1 - k / 40)); cv2.fillPoly(o, [np.int32(q * 16)], b, cv2.LINE_AA, 4)
        out.append((o, "#ff7a3a", 2.4))
    return out

_out = np.zeros((H, W, 3), np.uint8)
def draw(f):
    v = cam(f); nxt = cam(f + 1); vel = (nxt - v)[:2] if (f + 1) not in CUT else np.zeros(2); k, sg = punch(f); cl, cs = clap(f); over = clamp((f - fr(-4)) / (fr(0) - 6 - fr(-4))) if f < fr(0) - 6 else 0; r = np.random.default_rng(f)
    z = math.exp(v[2]) * (1 + .030 * k) * (1 + .22 * over ** 2.4); jx, jy = (r.uniform(-1, 1, 2) * 13 * over) + (16 * cs * cl, 9 * k); rot = math.radians(v[3] + .55 * sg * k + .5 * cs * cl); cx, cy = v[0] + jx, v[1] + jy; co, si = math.cos(rot), math.sin(rot); hw, hh = W / 2 / z, H / 2 / z; ex, ey = abs(hw * co) + abs(hh * si) + 4, abs(hw * si) + abs(hh * co) + 4
    x0, y0, x1, y1 = [int(math.floor(q / 4)) * 4 for q in (cx - ex, cy - ey, cx + ex + 4, cy + ey + 4)]; img = np.zeros((y1 - y0, x1 - x0, 3), np.float32); hz = np.zeros(((y1 - y0) // 4, (x1 - x0) // 4, 3), np.float32)
    for n, (gx, gy, _) in CELL.items():
        X, Y = gx * WW, gy * WH; a, b, l, g = max(y0, Y), min(y1, Y + WH), max(x0, X), min(x1, X + WW)
        if a >= b or l >= g: continue
        sn = sign(n); lv = LV[n](f); q = 1 + .16 * k + .34 * cl
        if q > 1.004: lv = {m: (u[0] * q, u[1]) if isinstance(u, tuple) else u * q for m, u in lv.items()}
        img[a - y0:b - y0, l - x0:g - x0] = sn.shot(lv, l - X, a - Y, g - X, b - Y, f, min(1.5, k)); sn.haze(lv, hz, (y0 - Y) // 4, (x0 - X) // 4)
    m = .5 * np.abs(vel)
    if m.max() > 5: ks = (max(1, int(m[0]) | 1), max(1, int(m[1]) | 1)); img = cv2.blur(img, ks); hz = cv2.blur(hz, tuple(max(1, q // 4 | 1) for q in ks))
    A = np.array([[z * co, z * si, W / 2 - z * (co * (cx - x0) + si * (cy - y0))], [-z * si, z * co, H / 2 - z * (-si * (cx - x0) + co * (cy - y0))]]); B = A.copy(); B[:, :2] *= 4; B[:, 2] += A[:, :2] @ [1.5, 1.5]
    img = cv2.warpAffine(img, A, (W, H), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE); hz = cv2.warpAffine(hz, B, (W, H), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE); to = lambda x, y: (z * (co * (x - cx) + si * (y - cy)) + W / 2, z * (-si * (x - cx) + co * (y - cy)) + H / 2)
    for o, c, g in sparks(f, to): t = (o.astype(np.float32) / 255) ** 1.6; g2 = cv2.resize(cv2.GaussianBlur(cv2.resize(t, (W // 4, H // 4), interpolation=cv2.INTER_AREA), (0, 0), 5), (W, H)); img += (t[..., None] * g + g2[..., None] * 1.6) * np.array(lin(c), np.float32)
    ex_ = 1 + .9 * over ** 2 + 1.5 * decay(f, 0, 2.2) + .7 * decay(f, 192, 2.6) + .10 * min(1.5, k) + .20 * cl; fl = .07 * decay(f, 0, 2.) + .03 * decay(f, 192, 2.)
    if fl > .003: img += np.array([.9, 1., .85], np.float32) * fl
    if f > fr(219) - 40: ex_ *= clamp((fr(219) - f) / 40) ** 1.2
    if k > .5 or cl > .6: c = 3; img[:, :-c, 2] = img[:, c:, 2].copy(); img[:, c:, 0] = img[:, :-c, 0].copy()            # 세게 맞은 프레임만 색이 살짝 갈라진다
    q = lambda a, h, v, u: a.reshape(a.shape[0], -1)[(-int(f * v)) % h:][:H]; ny, nx = (f * 97) & 255, ((f * 71) & 255) * 3
    grade(img.reshape(H, -1), hz.reshape(H, -1), q(RA, 2200, 104, 0), q(RB, 1950, 63, 0), VIG, NOISE[ny:ny + H, nx:nx + W * 3], np.float32(ex_), np.float32(1 / 255), _out.reshape(H, -1)); return _out
