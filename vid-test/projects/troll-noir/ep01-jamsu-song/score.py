"""python3 ep01-jamsu-song/score.py <노래 파일>  → ep01-jamsu-song/mix.wav
노래의 세 구간(후렴 직전+후렴 / 빌드업 / 마지막 드롭)을 마디 단위로 잘라 잇고, 효과음을 박자에 얹는다. 노래 파일은 저장소에 넣지 않는다."""
import sys, os; sys.path.insert(0, os.path.join(os.path.dirname(__file__), "../engine"))
from synth import *
HERE = os.path.dirname(os.path.abspath(__file__)); Q = json.load(open(f"{HERE}/timing.json")); BEAT = 60 / Q["bpm"]; DUR = Q["dur"]; N = int(DUR * SR)
at = lambda n: Q["off"] + n * BEAT                                                   # 박 → 영상 시각
A = np.array(Q["anchors"]); of = lambda t: at(float(np.interp(t, A[:, 1], A[:, 0])))    # 원래 장면의 시각 → 영상 시각
song = np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-i", sys.argv[1], "-ac", "2", "-ar", str(SR), "-f", "f32le", "-"], check=True, capture_output=True).stdout, np.float32).reshape(-1, 2).astype(float)
out = np.zeros((N, 2)); lp2 = lambda y, f: np.stack([lp(y[:, 0], f, 3), lp(y[:, 1], f, 3)], 1)
def take(src, n0, n1, pre=0.0, post=0.0): i = int(round((src - pre) * SR)); m = int(round(((n1 - n0) * BEAT + pre + post) * SR)); y = song[max(0, i):i + m].copy(); return y, int(round((at(n0) - pre) * SR)) + max(0, -i)
def lay(y, i, fi=.004, fo=.004): a, b = max(1, int(fi * SR)), max(1, int(fo * SR)); y[:a] *= np.linspace(0, 1, a)[:, None]; y[-b:] *= np.linspace(1, 0, b)[:, None]; y = y[max(0, -i):]; i = max(0, i); y = y[:N - i]; out[i:i + len(y)] += y
G = Q["song"]
# ① 빌드업 3마디 → 첫 드롭(잠수) → 후렴 8마디. 트롤이 등장하는 순간 테이프가 늘어지며 뚝 멈춘다
y, i = take(G["main"], 0, 44, pre=Q["off"]); q = int(.42 * SR); pos = np.cumsum(np.linspace(1, .04, q)) - 1; seg = y[-q:].copy(); y[-q:] = np.stack([np.interp(pos, np.arange(q), seg[:, c]) for c in (0, 1)], 1) * np.linspace(1, .35, q)[:, None]; lay(y, i, .02, .02)
tail = Bus(DUR); z = seg[:int(.2 * SR)].mean(1) * .5; tail.put(edge(z, .01, .1), at(44) - .1, -60, 0, 700); tl, tr = tail.out(1.6, 2600); out[:, 0] += tl; out[:, 1] += tr
# ② 침묵 3초째부터 같은 빌드업이 물 밖 소리처럼 아득하게 들리다가 점점 또렷해진다
y, i = take(G["build"], 61, 69); k = np.linspace(0, 1, len(y))[:, None]; f = [220, 500, 1300, 4000]; L4 = [lp2(y, c) for c in f] + [y]; pos = np.clip(k * 5.2 - .5, 0, 4 - 1e-6); w = [np.clip(1 - np.abs(pos - j), 0, 1) for j in range(5)]; lay(sum(a * b for a, b in zip(L4, w)) * (.12 + .95 * k ** 1.6), i, .4, .008)
# ③ F가 떨어지는 순간 = 노래에서 가장 센 마지막 6마디
y, i = take(G["final"], 69, 69 + (DUR - at(69)) / BEAT); lay(y, i, .001, .75)
# ── 효과음 ──
S, X = Lib(f"{HERE}/../ep01-jamsu"), Bus(DUR); imp = lambda k: f"kenney-impact-impact-{k}"; water = lambda k: f"rubberduck-water-40-{k}"; ui = lambda k: f"kenney-interface-{k}"; gen = lambda k: f"rubberduck-general-100-2-sfx100v2-{k}"; sw = lambda k: f"artisticdude-swishes-swish-{k}"; rpg = lambda k: f"kenney-rpg-{k}"; goggle = "owlish-home-202-plastic-plastic-05"
def fx(n, i, g=0, pan=0, wet=.2, rate=1, **k): X.put(S(i, rate, **k), at(n), g, pan, wet)
def slam(n, g=0, low=True):
    if low: X.put(boom(2.0), at(n), g - 5, 0, .3)
    for i, h, r in ((imp("plate-heavy-000"), -6, .7), (imp("punch-heavy-001"), -4, .75), (imp("wood-heavy-001"), -7, .6)): fx(n, i, g + h, 0, .35, r)
    for j in range(6): X.put(S(imp(f"generic-light-00{j % 5}"), rng.uniform(.7, 1.3)), at(n) + .1 + rng.exponential(.18), g - 21 - j * .5, rng.uniform(-.8, .8), .3)
slam(0, 1)
for i, n in enumerate((1, 1.5, 2, 2.5)): fx(n, ui("drop-002"), -11, -.45 + i * .3, .15, .8 + i * .06)
fx(4.1, sw(7), -9, .3, .1, .8); fx(4.7, ui("confirmation-001"), -13, .2, .2, .85); fx(6, ui("scratch-004"), -8, .3)
fx(8.9, goggle, -4, .2); fx(9.7, gen("footstep-01"), -9, .3); fx(10.1, gen("footstep-02"), -9, .35); fx(11, sw(8), -4, .3, .1, .7); fx(11.55, water("splash-01"), 3, .3, .3, .85); fx(11.75, water("splash-08"), -2, .3, .3)
slam(12, 0, False); X.put(S(water("loop-bubbles-1"), .8, None, .8), at(13), -13, .25)
for t, s in ((8.7, "09"), (10.5, "10"), (12.0, "09")): X.put(S(ui("drop-002"), 1.25), of(t), -6, 0, .15); X.put(S(water("splash-" + s)), of(t + .5), -7, 0, .3)
X.put(S(water("bubble-02")), of(13.5), 1, 0, .3)
fx(31.9, rpg("creak1"), -4, 0, .3, .6); slam(32, -7, False); fx(35.2, rpg("creak2"), -6, .1, .3, .6)
for i in range(7): X.put(S(gen("metal-0" + str(1 + i % 6)), .7), at(35.9) + i * .06, -15, (-1) ** i * .6, .3)
fx(37, rpg("metal-latch"), -2, 0, .3, .7); fx(38, rpg("creak3"), -4, 0, .3, .55); fx(40, gen("metal-hit-01"), 0, 0, .5, .55); fx(40, ui("switch-002"), -3, 0, .3, .7)
fx(42.95, water("splash-02"), 3, .5, .3); fx(43.1, water("splash-08"), -3, .5, .3, 1.1)
# 음악이 멎은 자리: 물 떨어지는 소리와 말 한마디
for i in range(3): X.put(S(gen(f"footstep-wet-0{i + 1}")), at(44) + i * .15, -8, .5, .25)
for n in (44.9, 46.3, 47.3): fx(n, water("bubble-01"), -16, .5, .5, 1.6)
fx(44.35, goggle, -9, .4, .3, 1.1); fx(45.08, ui("confirmation-001"), -10, .4, .25)
for i, n in enumerate((48, 49, 50)): fx(n, rpg("draw-knife1"), -2, .1 - i * .3, .7, .8 - i * .06); fx(n, gen("metal-hit-01"), -11, .1 - i * .3, .9, 1.5 - i * .15); X.put(boom(.8, 80, 38), at(n), -7, 0, .2)
d = 8 * BEAT; k = np.linspace(0, 1, int(d * SR)); X.put(edge((saw(35, d, 260, .3) + .6 * saw(36, d, 200, .2)) * k ** 1.3, .1, .015), at(48), -7, 0, .3)
fx(51, ui("switch-002"), -5); fx(51, rpg("book-flip2"), -9); fx(52, ui("select-003"), -9, 0, .2, .7); fx(54.4, sw(7), -5, .3, .2, .6); X.put(tick(3400, .3), at(55), -12, .4, .6)
fx(56, gen("metal-hit-01"), -3, 0, .7, .45); fx(57, ui("switch-002"), 1, 0, .6, .5); X.put(boom(1.2, 80, 36), at(57), -6)
for i, n in enumerate((57, 59, 61, 63, 65)): fx(n, imp("wood-light-00" + str(i % 2)), -9 + i, 0, .8, 1.5 - .1 * (i % 2)); X.put(heart(), at(n) + .06, -2 + i * .6, 0, .25)
o = 59.2
while o < 66.8: k = (o - 59) / 8; X.put(S(rng.choice([rpg("draw-knife2"), rpg("knife-slice"), rpg("knife-slice2")]), rng.uniform(1.2, 1.8)), at(o), rng.uniform(-22, -18) + 5 * k, rng.uniform(-.95, .95), .5); o += .66 * (1 - .7 * k) * rng.uniform(.6, 1.4)
X.put(S(goggle), of(32.42), -6); X.put(S(sw(8), .7), of(32.93), -4); fx(64, imp("soft-heavy-001"), 4, 0, .5, .7); fx(64, imp("wood-heavy-003"), 1, 0, .6, .8); X.put(boom(.9, 90, 42), at(64), -5)
fx(67, ui("glitch-002"), -2, 0, .5, .5); fx(67, imp("bell-heavy-001"), -1, 0, .7, .5)
for n, p in zip(Q["land"], (-.5, .5, 0)): fx(n, imp("wood-heavy-001"), 0, p, .4, .8); fx(n, imp("punch-heavy-001"), -2, p, .3, .9)
fx(68.4, rpg("metal-latch"), 1, 0, .5, .6); fx(68.42, gen("metal-hit-02"), 0, .3, .5, .6); slam(69, 3)
for n in Q["stomps"][1:-1]: fx(n, imp("wood-heavy-001"), -7, rng.uniform(-.3, .3), .2, .7); fx(n, imp("plate-heavy-000"), -13, 0, .2, .8)
for i in range(3): fx(70.5 + i, ui("confirmation-001"), -8, -.4 + .4 * i, .3, 1 + .12 * i)
slam(85, 2); fx(85, imp("glass-heavy-001"), -2, 0, .5, .5); fx(85.25, water("splash-05"), 4, 0, .4, .6); fx(85.5, water("splash-01"), 2, 0, .4, .55); X.put(S(water("loop-bubbles-1"), .6, 2.0, 1.0), at(86), -4, 0, .3)
sL, sR = X.out(1.7, 4200); L, R = out[:, 0] + sL * db(-7), out[:, 1] + sR * db(-7)    # 노래가 주인공, 효과음은 그 아래
e = int(.35 * SR); L[-e:] *= np.linspace(1, 0, e); R[-e:] *= np.linspace(1, 0, e)
master(f"{HERE}/mix.wav", L, R, target=-13.0, ceil=.86, eq="")
