"""세 영상이 함께 읽는 박자표와 대본. 시간은 모두 '칸'(16분음표) 번호로 적는다. 0칸 = 드롭."""
import json, math
from pathlib import Path
HERE = Path(__file__).parent
_b = json.loads((HERE / "beatmap.json").read_text())
STEP, DROP, BPM = _b["step"], _b["drop"], _b["bpm"]
W, H, FPS = 1080, 1920, 60
START, END = -36, 219                        # 첫 킥 / 영상 끝
T0 = DROP + START * STEP - 2 / FPS           # 노래에서 영상이 시작하는 시각. 첫 킥은 2번 프레임
def song(s): return DROP + s * STEP          # 칸 → 노래 시각
def sec(s): return song(s) - T0              # 칸 → 영상 시각
def fr(s): return round(sec(s) * FPS)        # 칸 → 가장 가까운 프레임 (오차 ≤ 8.3ms)
def at(f): return (f / FPS + T0 - DROP) / STEP   # 프레임 → 칸(소수)
N = fr(END)

KICK = [-36] + [b * 16 + q for b in range(12) for q in (0, 4, 8, 12) if (b, q) not in ((3, 8), (3, 12), (7, 8), (7, 12), (11, 8), (11, 12))] + [58, 119, 121, 122, 123, 183, 185, 186, 187, 192]
KICK.sort()
CLAP = [b * 16 + q for b in range(12) for q in ((0, 3, 6, 10, 12) if b == 3 else (0, 3, 6, 12) if b in (7, 11) else (0, 3, 6, 10, 12, 14))]
SNARE = [s for s in CLAP if s not in KICK]   # 킥 사이에서 따로 들리는 클랩
TICK = list(range(-32, 0, 4))                # 빌드업에서 박마다 나는 소리
PLUCK = [-31, -30, -29]                      # 빌드업 첫머리의 세 번 튕김

# ---- 움직임 도우미 (모두 프레임 단위, 박자 프레임에서 정확히 0) ----
def clamp(x, a=0., b=1.): return a if x < a else b if x > b else x
def since(f, s): return f - fr(s)
def snap(x):                                 # cubic-bezier(.7,0,.2,1)
    x = clamp(x)
    if x in (0., 1.): return x
    lo, hi = 0., 1.
    for _ in range(22):
        m = (lo + hi) / 2; X = 3 * m * (1 - m) ** 2 * .7 + 3 * m * m * (1 - m) * .2 + m ** 3
        if X < x: lo = m
        else: hi = m
    m = (lo + hi) / 2; return 3 * m * m * (1 - m) + m ** 3
def arrive(f, s, d, ease="in"):              # d프레임 먼저 출발해 박자에서 1이 된다
    x = clamp((since(f, s) + d) / d)
    return x ** 2.6 if ease == "in" else snap(x) if ease == "snap" else x if ease == "lin" else 1 - (1 - x) ** 3
def decay(f, s, tau):                        # 박자에서 1, 이후 잦아듦
    k = since(f, s); return math.exp(-k / tau) if k >= 0 else 0.
def pulse(f, hits, tau):                     # 가장 최근 타격의 여운
    v = 0.
    for s in hits:
        k = f - fr(s)
        if k < 0: break
        v = math.exp(-k / tau)
    return v
def last(f, hits):                           # 최근 타격 (없으면 None)
    r = None
    for s in hits:
        if f >= fr(s): r = s
        else: break
    return r
def clap(f, tau=2.8):                        # 킥과 겹치지 않는 클랩의 (여운, 방향). 킥은 앞뒤로 '쿵', 클랩은 옆으로 '탁'
    s = last(f, SNARE); return (0., 1) if s is None else (decay(f, s, tau), 1 if SNARE.index(s) % 2 else -1)
def lerp(a, b, t): return a + (b - a) * t
def mix(c1, c2, t): return tuple(lerp(a, b, t) for a, b in zip(c1, c2))

# ---- 목소리: 편마다 읽을 글자 {음원: 글자}, 그리고 (음원, 모음이 시작될 칸) ----
TEXT = {"che": {"che1": "车", "lun": "轮", "zhuan": "转", "liang": "辆", "qiche": "汽车", "huoche": "火车", "shangche": "上车"},
        "miegong": {"che1": "车", "mie": "灭", "gong": "共", "huo": "火", "qi": "器", "gong1": "公", "miehuoqi": "灭火器"}}
VOICE = {"che": [("che1", 40), ("che1", 58), ("che1", 64), ("che2", 68), ("che3", 72), ("che4", 76), ("che1long", 80), ("lun", 132), ("zhuan", 140), ("liang", 148), ("qiche", 168), ("huoche", 180), ("shangche", 196)],
         "miegong": [("mie", 12), ("mie", 58), ("mie", 64), ("mie", 72), ("mie", 80), ("huo", 84), ("qi", 88), ("gong", 108), ("gong", 136), ("gong1", 144), ("gong", 148), ("qi", 152), ("che1", 156),
                     ("mie", 160), ("gong", 164), ("miehuoqi", 188), ("mie", 196), ("gong", 200)]}
