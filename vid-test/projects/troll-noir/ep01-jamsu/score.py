"""python3 ep01-jamsu/score.py [음원 라이브러리 경로]  → ep01-jamsu/mix.wav
100 BPM, 가단조. 첫 박(0.3초) = 돌판이 떨어지는 순간. 모든 시각은 scenes.js와 맞춘다."""
import sys, os; sys.path.insert(0, os.path.join(os.path.dirname(__file__), "../engine"))
from synth import *
EP = os.path.dirname(os.path.abspath(__file__)); DUR = 41.4; B = lambda n: .3 + .6 * n
S = Lib(EP, sys.argv[1] if len(sys.argv) > 1 else None); M, X = Bus(DUR), Bus(DUR)      # 음악, 효과음
imp = lambda k: f"kenney-impact-impact-{k}"; water = lambda k: f"rubberduck-water-40-{k}"; ui = lambda k: f"kenney-interface-{k}"; gen = lambda k: f"rubberduck-general-100-2-sfx100v2-{k}"
# ── 음악 ──
def chord(t, d, root, ns, g=-20, cut=620):
    for i, n in enumerate(ns): x = saw(n, d, cut); k = np.linspace(0, 1, len(x)); M.put(edge(x * (.7 + .3 * np.sin(k * np.pi)), .5, .5), t, g, (-.6, .6, -.25, .25)[i % 4], .5)
    M.put(edge(sub(root, d), .03, .25), t, g + 4)
def riff(t, ns, g=-13, br=1.0):
    g += 3; br *= 1.12
    for b, n in ns: M.put(keys(n, br=br), t + b * .6, g + rng.uniform(-1, .5), rng.uniform(-.3, .3), .75)
Am, F_, Dm, E_, Cj = (33, (57, 60, 64)), (29, (57, 60, 65)), (26, (57, 62, 65)), (28, (56, 59, 64)), (24, (55, 60, 64))
HOOK = [(0, 69), (.5, 76), (1.5, 72), (2, 71), (3, 64)]
for k, (c, r) in enumerate([(Am, HOOK), (F_, [(0, 69), (.5, 76), (1.5, 72), (2.5, 71)])]): chord(B(4 * k), 2.5, *c); riff(B(4 * k), r)
for n in range(11): M.put(kick(), B(n), -11 if n % 2 == 0 else -17)
for n in np.arange(1, 9, .5): M.put(tick(3200 if n % 1 else 2200), B(n), -31, .3 if n % 1 else -.3, .2)
chord(B(8), 1.8, *E_, g=-19); M.put(riser(1.55), 5.3, -25, 0, .3)
# 잠수: 음악도 같이 물속으로 가라앉는다 (아래에서 저역만 남김)
for k, (c, r) in enumerate([(Am, HOOK), (F_, [(0, 69), (1.5, 72), (2, 76), (3, 74)]), (Dm, [(0, 74), (1, 72), (2, 69), (3, 65)])]): chord(B(12 + 4 * k), 2.6, *c, g=-17); riff(B(12 + 4 * k), r, -11)
for n in range(12, 24): M.put(kick(.5, 110, 44), B(n), -14 if n % 2 == 0 else -20)
# 이틀 밤샘: 북이 점점 촘촘해진다
for k, (c, r) in enumerate([(Am, HOOK), (F_, [(0, 69), (.5, 76), (1, 77), (1.5, 76), (2.5, 72), (3.5, 71)])]): chord(B(24 + 4 * k), 2.5, *c, g=-18, cut=900); riff(B(24 + 4 * k), r, -14, 1.1)
chord(B(32), .62, *E_, g=-16, cut=1300)
for n in np.arange(24, 33, .5): q = (n - 24) / 9; M.put(tom(33 + (0, 3, 0, 5)[int(n * 2) % 4]), B(n), -17 + 6 * q, .35 * (-1) ** int(n * 2), .3)
for n in np.arange(29, 33, .25): M.put(tom(45), B(n), -24 + 7 * (n - 29) / 4, 0, .3)
for n in range(24, 33): M.put(kick(), B(n), -9)
for n in np.arange(24, 32.5, .25): M.put(tick(2400), B(n), -33 + 4 * (n - 24) / 9, .4)
M.put(riser(2.2), 17.9, -17, 0, .3)
# 발표 당일: 한숨 돌리는 장조
chord(20.1, 2.7, *Cj, g=-17, cut=1100); riff(20.1, [(0, 76), (1, 72), (2, 79), (3, 76)], -14); chord(22.7, 2.3, 29, (57, 60, 64), g=-19, cut=800)
for i, n in enumerate((60, 64, 67, 72)): M.put(keys(n, 3.4, 1.15), 20.1 + i * .012, -12, (i - 1.5) * .3, .9)
for b, n in [(0, 45), (.75, 45), (1, 48), (1.75, 47), (2, 45), (2.75, 45)]: M.put(keys(n, .32, 1.3), 23.1 + b * .6, -9, 0, .15)        # 태연하게 걸어 나오는 저음
stop = int(24.9 * SR); q = int(.45 * SR)                   # 음악이 늘어지며 멈춤
a, b = M.out(2.6)
for x in (a, b): seg = x[stop - q:stop].copy(); pos = np.cumsum(np.linspace(1, .05, q)) - 1; x[stop - q:stop] = np.interp(pos, np.arange(q), seg) * np.linspace(1, .2, q); x[stop:] = 0
A1, B1 = a, b; M = Bus(DUR)
# 시선 → 교수: 낮은 웅웅거림이 차오른다
d = 4.9; x = saw(33, d, 240, .3) * np.linspace(0, 1, int(d * SR)) ** 1.4 + .7 * saw(34, d, 200, .2) * np.linspace(0, 1, int(d * SR)) ** 2.2; M.put(edge(x, .1, .02), 25.0, -9, 0, .3)
# 침묵 5초: 심장 소리와 초침만, 마지막에 불협화음이 부풀어 오름
for i, t in enumerate([30.1, 31.1, 32.1, 33.75, 34.45]): M.put(heart(), t, -5 + i * .7, 0, .25)
d = 4.6; k = np.linspace(0, 1, int(d * SR))
for n, p in ((69, -.7), (70, .7), (76, -.3), (77, .3)): M.put(edge(saw(n, d, 1500, .2) * k ** 3, .05, .015), 30.45, -27, p, .6)
M.put(riser(1.5), 33.6, -24, 0, .3)
# F: 가장 큰 한 방, 그 뒤로 처음 주제가 무겁게 돌아온다
for k, (c, r) in enumerate([(Am, HOOK), (F_, [(0, 69), (.5, 76), (1.5, 72), (2, 71), (3, 69)])]): chord(35.7 + 2.4 * k, 2.6, *c, g=-14, cut=950 - 250 * k); riff(35.7 + 2.4 * k, r, -10)
for n in range(0, 7): M.put(kick(.5, 150, 42), 35.7 + .6 * n, -6 if n % 2 == 0 else -13)
chord(40.2, 1.2, 33, (57, 60, 64), g=-22, cut=350); M.put(keys(57, 1.3), 40.5, -12, 0, .9)
a, b = M.out(2.8); mL, mR = A1 + a, B1 + b
def band(x, f):                                            # 물속 구간만 저역으로 (양 끝은 부드럽게 전환)
    k = np.interp(np.arange(len(x)) / SR, [7.0, 7.4, 13.9, 14.7, 39.4, 40.0], [0, 1, 1, 0, 0, 1]); i0, i1 = int(6.5 * SR), int(15.5 * SR); y = x.copy()
    for u, v in ((i0, i1), (int(39 * SR), len(x))): y[u:v] = x[u:v] * (1 - k[u:v]) + lp(x[u:v], f) * 1.35 * k[u:v]
    return y
mL, mR = band(mL, 420), band(mR, 420)
# ── 효과음 ──
def slam(t, g=0, big=False):
    X.put(boom(3.2 if big else 2.2), t, g - 3, 0, .35)
    for n, h, r in ((imp("plate-heavy-000"), -7, .7), (imp("punch-heavy-001"), -4, .75), (imp("wood-heavy-001"), -9, .6)): X.put(S(n, r), t, g + h, 0, .4)
    for i in range(14 if big else 7): X.put(S(imp(f"generic-light-00{i % 5}"), rng.uniform(.7, 1.3)), t + .12 + rng.exponential(.22), g - 24 - i * .5, rng.uniform(-.8, .8), .3)
X.put(S("artisticdude-swishes-swish-8", .45), .02, -8); slam(.3, 0)
for i in range(4): X.put(S(ui("drop-002"), .8 + i * .06), B(1 + i * .5), -17, -.45 + i * .3, .15)
X.put(S("artisticdude-swishes-swish-7", .8), 3.0, -14, .3); X.put(S(ui("confirmation-001"), .85), 3.3, -17, .2, .2); X.put(S(ui("scratch-004")), 4.05, -13, .3)
X.put(S("owlish-home-202-plastic-plastic-05"), 5.72, -9, .2); X.put(S(gen("footstep-01")), 6.12, -12, .3); X.put(S(gen("footstep-02")), 6.36, -12, .35); X.put(S("artisticdude-swishes-swish-8", .7), 6.66, -9, .3)
X.put(S(water("splash-01"), .85), 6.9, -1, .3, .3); X.put(S(water("splash-08")), 7.0, -7, .3, .3); slam(7.14, -3)
for i in range(4): X.put(S(gen("footstep-01"), 1.1), 7.2 + i * .12, -15, .1 + i * .1)
X.put(S("kenney-rpg-creak1", .6), 7.5, -9, 0, .3); X.put(S("kenney-rpg-creak2", .55), 11.2, -15, 0, .3)
for t in (7.5, 11.6): X.put(S(water("loop-bubbles-1"), .8, None, .8), t, -19, .25)
for t, n in ((8.7, "09"), (10.5, "10"), (12.0, "09")): X.put(S(ui("drop-002"), 1.25), t - .02, -11, 0, .15); X.put(S(water("splash-" + n)), t + .5, -14, 0, .3); X.put(S(water("bubble-01")), t + .8, -19, 0, .2)
X.put(S(water("bubble-02")), 13.52, -3, 0, .3); X.put(S("artisticdude-swishes-swish-7", .45), 14.1, -13, .2, .4)
for i, t in enumerate(np.linspace(7.8, 14.3, 20)): X.put(tick(1500, .04), t, -27 + i * .25, .5, .25)                  # D-데이가 줄어드는 소리
slam(17.1, -9); X.put(S("kenney-rpg-creak3", .6), 15.7, -11, -.2, .3); X.put(S("kenney-rpg-creak1", .55), 17.6, -11, 0, .3); X.put(S("kenney-rpg-creak2", .6), 18.7, -10, .1, .3)
t = 14.9                                                                                                                  # 밤새 두드리는 자판
while t < 19.0: X.put(S(ui(f"click-00{rng.choice([1, 3, 5])}"), rng.uniform(.75, 1.1)), t, rng.uniform(-30, -24), rng.uniform(-.7, .4), .1); t += rng.choice([.07, .09, .11, .14, .25], p=[.25, .3, .2, .15, .1])
for i in range(7): X.put(S(gen("metal-0" + str(1 + i % 6)), .7), 18.92 + i * .07, -22, (-1) ** i * .6, .3)
X.put(S("kenney-rpg-metal-latch", .7), 19.42, -7, 0, .4); X.put(S(gen("metal-hit-01"), .55), 20.1, -3, 0, .6); X.put(boom(1.6, 90, 40), 20.1, -7, 0, .3); X.put(S(ui("switch-002"), .7), 20.12, -7)
X.put(S(gen("footstep-01"), .7), 21.3, -13, -.5, .2); X.put(S(imp("soft-heavy-001"), .8), 21.32, -10, -.5, .2)
X.put(S(water("splash-02")), 22.24, -3, .5, .3); X.put(S(water("splash-08"), 1.1), 22.36, -9, .5, .3)
for i in range(3): X.put(S(gen(f"footstep-wet-0{i + 1}")), 22.98 + i * .17, -11, .5, .2)
X.put(S("owlish-home-202-plastic-plastic-05", 1.1), 23.2, -12, .4); X.put(S(ui("confirmation-001"), 1.0), 23.75, -14, .4, .2)
for i, t in enumerate((25.5, 26.1, 26.7)): X.put(S("kenney-rpg-draw-knife1", .8 - i * .06), t, -7, .1 - i * .3, .7); X.put(S(gen("metal-hit-01"), 1.5 - i * .15), t, -17, .1 - i * .3, .9); X.put(boom(.7, 70, 38), t, -13)
X.put(S(ui("switch-002")), 27.28, -9); X.put(S("kenney-rpg-book-flip2"), 27.3, -13); X.put(S(ui("select-003"), .7), 27.95, -14, 0, .2); X.put(S("artisticdude-swishes-swish-7", .6), 29.1, -9, .3, .2); X.put(tick(3400, .3), 29.35, -16, .4, .6)
X.put(S(gen("metal-hit-01"), .45), 29.85, -6, 0, .7); X.put(S(ui("switch-002"), .5), 30.03, -2, 0, .6); X.put(boom(1.2, 80, 36), 30.03, -9)
for i in range(5): X.put(S(imp("wood-light-00" + str(i % 2)), 1.5 - .1 * (i % 2)), 30 + i, -13 + i, 0, .8)
o = 31.05                                                                                                                 # 꽂히는 시선들
while o < 34.95: k = (o - 31) / 4; X.put(S(rng.choice(["kenney-rpg-draw-knife2", "kenney-rpg-knife-slice", "kenney-rpg-knife-slice2"]), rng.uniform(1.2, 1.8)), o, rng.uniform(-25, -21) + 5 * k, rng.uniform(-.95, .95), .5); o += .34 * (1 - .72 * k) * rng.uniform(.6, 1.4)
X.put(S("owlish-home-202-plastic-plastic-05"), 32.42, -9); X.put(S("artisticdude-swishes-swish-8", .7), 32.93, -7); X.put(S(imp("soft-heavy-001"), .7), 33.36, 2, 0, .5); X.put(S(imp("wood-heavy-003"), .8), 33.36, -1, 0, .6); X.put(boom(.9, 90, 42), 33.36, -7)
X.put(S(ui("glitch-002"), .5), 35.08, -6, 0, .5); X.put(S(imp("bell-heavy-001"), .5), 35.08, -5, 0, .7); X.put(S("kenney-rpg-metal-latch", .6), 35.38, -5, 0, .5); X.put(S(gen("metal-hit-02"), .6), 35.4, -5, .3, .5); X.put(S("artisticdude-swishes-swish-8", .4), 35.45, -5)
slam(35.7, 4, True); X.put(S("kenney-rpg-creak1", .5), 36.3, -8, 0, .4); X.put(S("kenney-rpg-creak3", .5), 38.4, -9, 0, .4)
for i in range(3): X.put(S(ui("confirmation-001"), 1.0 + .12 * i), 36.6 + .3 * i, -15, -.7 + .1 * i, .4)
for i in range(6): X.put(S(gen("footstep-0" + str(1 + i % 2))), 37.95 + i * .37, -20 - i, -.8, .2)
X.put(S(imp("glass-heavy-001"), .5), 39.26, -7, 0, .5); X.put(S(water("splash-05"), .6), 39.4, 0, 0, .4); X.put(S(water("splash-01"), .55), 39.5, -2, 0, .4); X.put(S(water("loop-bubbles-1"), .6, 2.0, 1.0), 39.6, -9, 0, .3); X.put(boom(2.0, 60, 28), 39.4, -9)
sL, sR = X.out(1.9, 4200)
duck = np.ones(int(DUR * SR))                              # 큰 타격 순간 음악을 잠깐 비켜 준다
for t, g in ((.3, .5), (7.14, .5), (20.1, .35), (35.7, .55)): i = int(t * SR); n = int(.5 * SR); duck[i:i + n] *= 1 - g * np.linspace(1, 0, n)
L, R = mL * duck * db(1) + sL * db(1.5), mR * duck * db(1) + sR * db(1.5)
f = int(.45 * SR); 
for x in (L, R): x[-f:] *= np.linspace(1, 0, f)
master(f"{EP}/mix.wav", L, R); print("소리 파일", len(os.listdir(f"{EP}/sfx")))
