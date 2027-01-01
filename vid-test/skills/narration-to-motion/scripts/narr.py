#!/usr/bin/env python3
"""내레이션 + 대본 -> 단어 타임스탬프 -> 큐시트 -> 프레임 번호.

  narr.py tighten 내레이션.wav -o voice.wav [--gap 0.25] [--speed 1.1]
  narr.py align   voice.wav 대본.txt -o cues/
  narr.py resolve cues/cues.json            (words.json 은 같은 폴더에서 읽음)

필요한 것: ffmpeg, numpy, onnxruntime. 정렬 모델(Apache-2.0, 약 356MB)은 처음 한 번 내려받는다.
"""
import argparse, json, os, re, subprocess, sys, urllib.request
import numpy as np

SR = 16000
HOP = 320 / SR                       # 모델 한 칸 = 20ms
REPO = "https://huggingface.co/XDcobra/wav2vec2-large-xlsr-53-korean-ONNX/resolve/main/"
MODELS = os.environ.get("NARR_MODELS") or os.path.join(
    os.path.dirname(os.path.abspath(__file__)), "../../../models/ko-align")

# ---------- 소리 ----------

def load(path):
    p = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"],
                       stdout=subprocess.PIPE, check=True)
    return np.frombuffer(p.stdout, np.float32).copy()

def level(x, hop=0.01, win=0.03):
    """10ms 간격 음량(dB)."""
    h, w = int(hop * SR), int(win * SR)
    c = np.concatenate([[0], np.cumsum(x.astype(np.float64) ** 2)])
    n = max(1, len(x) // h)
    a = np.clip(np.arange(n) * h + h // 2 - w // 2, 0, len(x))
    b = np.clip(a + w, 0, len(x))
    return 10 * np.log10((c[b] - c[a]) / np.maximum(b - a, 1) + 1e-10)

def voiced(db):
    """말소리가 있는 10ms 칸. 기준은 그 녹음의 바닥 소음과 말소리 크기 사이에서 정한다."""
    lo, hi = np.percentile(db, 5), np.percentile(db, 90)
    return db > max(lo + 8, hi - 32, -65)

def runs(mask, want):
    """mask == want 인 구간들 (시작칸, 끝칸)."""
    m = np.concatenate([[0], (mask == want).astype(int), [0]])
    d = np.diff(m)
    return list(zip(np.where(d == 1)[0], np.where(d == -1)[0]))

def tighten(a):
    x = load(a.audio)
    v = voiced(level(x))
    keep, pos = [], 0
    edge, n = [], len(v)
    for s, e in runs(v, False):
        want = 0.05 if s == 0 or e == n else a.gap       # 맨 앞뒤는 0.05초만 남긴다
        if (e - s) * 0.01 <= want:
            continue
        cut = (e - s) * 0.01 - want
        if s == 0:
            t0, t1 = 0, cut
        elif e == n:
            t0, t1 = e * 0.01 - cut, len(x) / SR
        else:
            mid = (s + e) * 0.005
            t0, t1 = mid - cut / 2, mid + cut / 2
        keep.append((pos, t0)); pos = t1
    keep.append((pos, len(x) / SR))
    keep = [(s, e) for s, e in keep if e - s > 0.01]
    f = "".join(f"[0:a]atrim={s:.4f}:{e:.4f},asetpts=PTS-STARTPTS,afade=t=in:d=0.005,"
                f"afade=t=out:st={max(0, e - s - 0.005):.4f}:d=0.005[a{i}];" for i, (s, e) in enumerate(keep))
    f += "".join(f"[a{i}]" for i in range(len(keep))) + f"concat=n={len(keep)}:v=0:a=1,atempo={a.speed}[o]"
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", a.audio, "-filter_complex", f, "-map", "[o]", a.out], check=True)
    y = len(load(a.out)) / SR
    print(f"{len(x)/SR:.2f}초 -> {y:.2f}초 (긴 무음 {len(keep)-1}곳을 {a.gap}초로, 속도 {a.speed}배)")

# ---------- 대본 -> 소리 나는 글자 ----------

LET = dict(zip("ABCDEFGHIJKLMNOPQRSTUVWXYZ", "에이 비 씨 디 이 에프 지 에이치 아이 제이 케이 엘 엠 엔 오 피 큐 알 에스 티 유 브이 더블유 엑스 와이 지".split()))
DIG = "영일이삼사오육칠팔구"
NAT = ["", "한", "두", "세", "네", "다섯", "여섯", "일곱", "여덟", "아홉"]
NAT10 = ["", "열", "스물", "서른", "마흔", "쉰", "예순", "일흔", "여든", "아흔"]
NATIVE = ("가지", "명", "개", "살", "마리", "잔", "권", "시간", "번째", "번", "사람", "군데", "달", "배", "대", "장", "곳", "시")
SYM = {"%": "퍼센트", "℃": "도", "$": "달러", "+": "플러스", "&": "앤드", "=": "는"}

def sino(n):
    if n == 0: return "영"
    out = ""
    for u, big in ((10**12, "조"), (10**8, "억"), (10**4, "만"), (1, "")):
        q, n = divmod(n, u)
        if not q: continue
        s = ""
        for p, nm in ((1000, "천"), (100, "백"), (10, "십"), (1, "")):
            d, q = divmod(q, p)
            if d: s += ("" if d == 1 and nm else DIG[d]) + nm
        out += ("" if s == "일" and big == "만" else s) + big
    return out

def number(num, after):
    num = num.replace(",", "")
    if "." in num:
        a, b = num.split(".", 1)
        return sino(int(a)) + "점" + "".join(DIG[int(c)] for c in b)
    n = int(num)
    if 0 < n < 100 and after.startswith(NATIVE) and not after.startswith(("개월", "번지", "대기업", "장소")):
        if n == 20: return "스무"
        return NAT10[n // 10] + NAT[n % 10]
    return sino(n)

def spoken(word):
    """표기 -> 읽는 소리. 읽는 법이 다르면 대본에 [표기|소리] 로 적는다."""
    def eng(m):
        w = m[0]
        return "".join(LET[c.upper()] for c in w)
    s = re.sub(r"(\d[\d,]*(?:\.\d+)?)", lambda m: number(m[1], word[m.end():]), word)
    for k, v in SYM.items(): s = s.replace(k, v)
    s = re.sub(r"[A-Za-z]+", eng, s)
    return re.sub(r"[^가-힣]", "", s)

def read_script(path):
    """줄 = 문장 묶음. 빈 줄, '#' 로 시작하는 줄(메모)은 건너뛴다."""
    words, warn = [], []
    for ln, line in enumerate(l.strip() for l in open(path, encoding="utf-8-sig")):
        if not line or line.startswith("#"): continue
        line = re.sub(r"\[([^|\]]+)\|([^\]]+)\]", lambda m: m[1].replace(" ", "\u00a0") + "\u0001" + m[2].replace(" ", "") + "\u0002", line)
        for tok in re.split(r"[ \t]+", line):
            say = re.sub(r"[^\u0001\u0002]+\u0001([^\u0002]*)\u0002", r"\1", tok)
            text = re.sub(r"\u0001[^\u0002]*\u0002", "", tok).replace("\u00a0", " ")
            p = spoken(say)
            if not p:
                if words: words[-1]["text"] += " " + text
                continue
            if re.search(r"[a-z]{2,}", say):
                warn.append(f"영어 단어 '{text}': 철자대로 읽는다고 봤다. 실제 발음을 [{text}|발음] 으로 적으면 정확해진다")
            words.append({"text": text, "say": p, "line": ln})
    return words, warn

# ---------- 정렬 ----------

def model():
    os.makedirs(MODELS, exist_ok=True)
    for rel, name in (("vocab.json", "vocab.json"), ("onnx/model_int8.onnx", "model_int8.onnx")):
        dst = os.path.join(MODELS, name)
        if not os.path.exists(dst):
            print("정렬 모델 내려받는 중:", name, file=sys.stderr)
            urllib.request.urlretrieve(REPO + rel, dst + ".part"); os.replace(dst + ".part", dst)
    import onnxruntime as ort
    return ort.InferenceSession(os.path.join(MODELS, "model_int8.onnx"), providers=["CPUExecutionProvider"]), \
        json.load(open(os.path.join(MODELS, "vocab.json"), encoding="utf-8"))

def logprobs(sess, x, win=20, ctx=2):
    """20초씩 앞뒤 2초를 겹쳐 돌리고 가운데만 쓴다."""
    name, out = sess.get_inputs()[0].name, []
    total = len(x) // 320
    for s in range(0, len(x), win * SR):
        a, b = max(0, s - ctx * SR), min(len(x), s + (win + ctx) * SR)
        y = x[a:b]
        if len(y) < SR: y = np.pad(y, (0, SR - len(y)))
        y = (y - y.mean()) / (y.std() + 1e-7)
        z = sess.run(None, {name: y[None].astype(np.float32)})[0][0]
        k0 = (s - a) // 320
        k1 = k0 + min(win * SR, len(x) - s) // 320
        z = z[k0:k1]
        if len(z) < k1 - k0: z = np.pad(z, ((0, k1 - k0 - len(z)), (0, 0)), mode="edge")
        out.append(z)
    z = np.concatenate(out)[:total].astype(np.float64)
    z -= z.max(1, keepdims=True)
    return z - np.log(np.exp(z).sum(1, keepdims=True))

def near(ch, vocab):
    """모델이 모르는 글자는 받침만 다른 글자, 그다음 모음만 다른 글자로 대신한다."""
    if ch in vocab: return vocab[ch]
    c = ord(ch) - 0xAC00; on, vo = c // 588, c % 588 // 28
    for cand in [on * 588 + vo * 28 + f for f in range(28)] + [on * 588 + v * 28 for v in range(21)]:
        if chr(0xAC00 + cand) in vocab: return vocab[chr(0xAC00 + cand)]
    return vocab["[UNK]"]

def viterbi(lp, toks, blank):
    L, T = len(toks), len(lp)
    if T < L: sys.exit("오디오가 대본보다 너무 짧다. 대본과 파일이 맞는지 확인한다.")
    st = np.full(2 * L + 1, blank); st[1::2] = toks
    S = len(st); em = lp[:, st]
    d = np.full(S, -np.inf); d[0], d[1] = em[0, 0], em[0, 1]
    bp = np.zeros((T, S), np.int8)
    skip = np.zeros(S, bool); skip[3::2] = st[3::2] != st[1:-2:2]
    for t in range(1, T):
        c = np.stack([d, np.r_[-np.inf, d[:-1]], np.where(skip, np.r_[-np.inf, -np.inf, d[:-2]], -np.inf)])
        k = c.argmax(0); bp[t] = k; d = c[k, np.arange(S)] + em[t]
    s = S - 1 if d[S - 1] >= d[S - 2] else S - 2
    path = np.zeros(T, int)
    for t in range(T - 1, -1, -1):
        path[t] = s; s -= int(bp[t, s])
    return path

def align(a):
    words, warn = read_script(a.script)
    if not words: sys.exit("대본에서 읽을 글자를 찾지 못했다.")
    x = load(a.audio); dur = len(x) / SR
    sess, vocab = model()
    lp = logprobs(sess, x)
    toks, own = [], []
    for i, w in enumerate(words):
        for ch in w["say"]: toks.append(near(ch, vocab)); own.append(i)
    path = viterbi(lp, toks, vocab["[PAD]"])
    forced = lp[np.arange(len(lp)), np.r_[vocab["[PAD]"], np.stack([toks, [vocab["[PAD]"]] * len(toks)], 1).ravel()][path]]
    loss = np.r_[0, np.cumsum(lp.max(1) - forced)]          # 대본대로 읽었다고 보느라 손해 본 양
    db = level(x); v = voiced(db)
    first, last = {}, {}
    for k, i in enumerate(own):
        fr = np.where(path == 2 * k + 1)[0]
        first.setdefault(i, fr[0]); last[i] = fr[lp[fr, toks[k]].argmax()]
    quiet = [(s * 0.01, e * 0.01) for s, e in runs(v, False) if e - s >= 6]
    st = [first[i] * HOP - a.lead for i in range(len(words))]
    en = [last[i] * HOP + 0.10 for i in range(len(words))]
    for i, w in enumerate(words):                         # 쉼 뒤의 단어는 소리가 실제로 시작하는 곳에 맞춘다
        lo = last[i - 1] * HOP if i else 0.0
        g = [(s, e) for s, e in quiet if s < first[i] * HOP and e > lo and e <= first[i] * HOP + 0.06]
        if g:
            st[i] = g[-1][1]
            if i: en[i - 1] = max(g[0][0], last[i - 1] * HOP)
        elif i: en[i - 1] = st[i]
    talk = runs(v, True)
    en[-1] = talk[-1][1] * 0.01 if talk else dur           # 마지막 단어는 말소리가 끝나는 곳까지
    for i, w in enumerate(words):
        st[i] = max(0.0, st[i], st[i - 1] + 0.02 if i else 0.0)
        en[i] = min(dur, max(en[i], st[i] + 0.04))
    lev = [float(db[int(s * 100):max(int(s * 100) + 1, int(e * 100))].max()) for s, e in zip(st, en)]
    res = []
    for i, w in enumerate(words):
        near_lv = np.median(lev[max(0, i - 8):i + 9])
        gap = st[i] - (en[i - 1] if i else 0)
        rate = (en[i] - st[i]) / len(w["say"])
        res.append({"id": f"w{i+1:03d}", "text": w["text"], "say": w["say"], "line": w["line"],
                    "start": round(st[i], 3), "end": round(en[i], 3), "miss": round(float(loss[last[i] + 2 if last[i] + 2 < len(loss) else -1] - loss[max(0, first[i] - 1)]) / len(w["say"]), 1),
                    "pause_before": round(max(0, gap), 2), "louder_db": round(lev[i] - near_lv, 1), "sec_per_syll": round(rate, 3)})
    # 점검
    for r in res:
        if r["miss"] > a.miss: warn.append(f"{r['id']} {r['start']:.2f}초 '{r['text']}' 불일치 {r['miss']}: 대본과 다르게 읽었는지 들어 본다")
    for i in range(1, len(res)):
        s, e = last[i - 1] * HOP + 0.35, first[i] * HOP - 0.15
        talk = v[int(s * 100):int(e * 100)].sum() * 0.01 if e > s else 0
        if talk > 0.5: warn.append(f"{s:.2f}~{e:.2f}초: 대본에 없는 말이 있는 것 같다")
    ph = phrases(res, a.chars)
    os.makedirs(a.out, exist_ok=True)
    put = lambda n, s: open(os.path.join(a.out, n), "w", encoding="utf-8").write(s)
    head = {"audio": os.path.relpath(a.audio, a.out), "duration": round(dur, 3), "phrases": ph}
    put("words.json", json.dumps(head, ensure_ascii=False)[:-1] + ',\n"words": [\n' +
        ",\n".join(json.dumps(r, ensure_ascii=False) for r in res) + "\n]}\n")
    ts = lambda t: f"{int(t//3600):02d}:{int(t//60%60):02d}:{int(t%60):02d},{int(round(t%1*1000))%1000:03d}"
    put("captions.srt", "\n".join(f"{i+1}\n{ts(p['start'])} --> {ts(p['end'])}\n{p['text']}\n" for i, p in enumerate(ph)))
    put("timestamps.md", table(ph, res, warn, dur))
    print(f"단어 {len(res)}개, 말토막 {len(ph)}개, {dur:.2f}초 -> {a.out}/")
    for w in warn: print("확인:", w)

CONJ = ("근데", "그런데", "하지만", "그러나", "그래서", "그러면", "그럼", "만약", "즉", "결국", "반대로", "사실", "바로", "그리고", "마지막", "첫", "두", "세")

STICK = {"안", "못", "더", "좀", "잘", "꼭", "참", "매우", "아주", "되게", "가장", "제일", "이", "그", "저", "내", "제", "네", "이런", "그런", "저런",
         "어떤", "무슨", "모든", "첫", "한", "두", "세", "몇", "약", "각", "바로", "뭐", "뭘", "AI", "IT"}
DEP = ("수", "것", "거", "게", "걸", "건", "데", "때", "줄", "적", "뿐", "만큼", "대로", "번째", "년", "개", "명", "가지", "있", "없", "않", "하는", "한다", "합니다", "되", "될")

def split_run(run, chars):
    """쉼 없이 이어진 말을 읽기 좋은 길이로 나눈다. 뜻이 붙은 말(첫 번째, 할 수)은 떼지 않는다."""
    n = len(run); best = [0.0] + [1e9] * n; prev = [0] * (n + 1)
    size = lambda i, j: sum(len(w["text"]) + 1 for w in run[i:j]) - 1
    for j in range(1, n + 1):
        for i in range(j - 1, -1, -1):
            k = size(i, j)
            if k > chars and j - i > 1: break
            c = best[i] + 1.0 + ((chars * 0.7 - k) / chars * 2.2) ** 2
            if j < n:
                if run[j - 1]["text"] in STICK or re.fullmatch(r"[\dA-Za-z]+", run[j - 1]["text"]): c += 2.5
                if run[j]["text"].startswith(DEP): c += 1.2
                c -= min(run[j]["pause_before"], 0.18) * 5
            if c < best[j]: best[j], prev[j] = c, i
    cut, j = [], n
    while j: cut.append((prev[j], j)); j = prev[j]
    return [run[i:j] for i, j in cut[::-1]]

def phrases(ws, chars):
    """자막 한 장 = 말토막. 쉼과 문장부호에서 먼저 나누고, 긴 것은 길이로 다시 나눈다."""
    groups, cur = [], []
    for w in ws:
        if cur and (w["pause_before"] >= 0.18 or w["line"] != cur[-1]["line"] or cur[-1]["text"][-1] in ".?!…,"):
            groups.append(cur); cur = []
        cur.append(w)
    groups.append(cur)
    out = []
    for g in groups:
        for c in split_run(g, chars):
            out.append({"id": f"p{len(out)+1:02d}", "from": c[0]["id"], "to": c[-1]["id"], "start": c[0]["start"],
                        "end": c[-1]["end"], "text": " ".join(w["text"] for w in c)})
    for p, q in zip(out, out[1:]):                       # 짧은 틈은 이어 붙여 자막이 깜빡이지 않게 한다
        if q["start"] - p["end"] < 0.5: p["end"] = q["start"]
    return out

def table(ph, ws, warn, dur):
    ix = {w["id"]: i for i, w in enumerate(ws)}
    rows = []
    for p in ph:
        seg = ws[ix[p["from"]]:ix[p["to"]] + 1]
        med = np.median([w["sec_per_syll"] for w in ws])
        hit = []
        for w in seg:
            why = []
            if w["pause_before"] >= 0.3: why.append(f"앞 쉼 {w['pause_before']:.1f}초")
            if w["louder_db"] >= 3: why.append("크게")
            if w["sec_per_syll"] > med * 1.6 and len(w["say"]) > 1: why.append("느리게")
            if re.search(r"\d", w["text"]): why.append("숫자")
            if w["text"].startswith(CONJ) and w is seg[0]: why.append("전환 말")
            if why: hit.append(f"{w['id']} {w['text']} {w['start']:.2f} ({', '.join(why)})")
        rows.append(f"| {p['id']} | {p['start']:.2f}–{p['end']:.2f} | {p['from']}–{p['to']} | {p['text']} | {'; '.join(hit) or '—'} |")
    s = f"# 타임스탬프\n\n전체 {dur:.2f}초. 키프레임은 시각이 아니라 단어 번호(w001)에 건다.\n\n"
    if warn: s += "## 확인할 곳\n" + "\n".join("- " + w for w in warn) + "\n\n"
    return s + "| 말토막 | 시간(초) | 단어 | 문구 | 강조 후보 |\n|---|---|---|---|---|\n" + "\n".join(rows) + "\n"

# ---------- 큐시트 -> 프레임 ----------

def resolve(a):
    d = os.path.dirname(os.path.abspath(a.cues))
    W = json.load(open(os.path.join(d, "words.json"), encoding="utf-8"))
    C = json.load(open(a.cues, encoding="utf-8"))
    fps, words = C.get("fps", 30), {w["id"]: w for w in W["words"]}
    err, tip, out = [], [], []
    def at(ref, where):
        m = re.fullmatch(r"(w\d+)(?::([^+\-]+?))?(\.end)?\s*([+\-]\s*[\d.]+)?", ref.strip())
        if not m or m[1] not in words:
            err.append(f"{where}: '{ref}' 를 읽을 수 없다 (예: w012:빨간+0.05)"); return 0.0
        w = words[m[1]]
        if m[2] and m[2].strip() not in w["text"]:
            err.append(f"{where}: {m[1]} 은 '{w['text']}' 인데 '{m[2]}' 로 적혀 있다 (대본이 바뀌어 번호가 밀렸는지 확인)")
        return w["end" if m[3] else "start"] + float((m[4] or "0").replace(" ", ""))
    fr = lambda t: int(round(t * fps))
    dur, scenes = W["duration"], C["scenes"]
    for i, s in enumerate(scenes):
        sid = s.get("id", f"s{i+1:02d}")
        t0 = 0.0 if i == 0 else at(s["at"], sid)
        out.append({**s, "id": sid, "start": t0})
    for i, s in enumerate(out):
        s["end"] = out[i + 1]["start"] if i + 1 < len(out) else dur
        if s["end"] <= s["start"]: err.append(f"{s['id']}: 다음 장면보다 늦게 시작한다")
    ev = []
    for s in out:
        sid = s["id"]
        for kind in ("actions", "camera"):
            for j, c in enumerate(s.get(kind, [])):
                where = f"{sid}.{kind}[{j}]"
                hit = at(c["hit"], where)
                lead, settle = c.get("lead", 0.3), c.get("settle", 0.25)
                c.update(start=max(0, hit - lead), hit_time=hit, stop=hit + settle)
                c["frames"] = {"start": fr(c["start"]), "hit": fr(hit), "stop": fr(c["stop"])}
                ev.append((kind, sid, c))
                if not s["start"] - 0.6 <= hit <= s["end"] + 0.3: err.append(f"{where}: 접점 {hit:.2f}초가 장면({s['start']:.2f}~{s['end']:.2f}) 밖이다")
                if c["stop"] > dur + 0.02: err.append(f"{where}: 내레이션이 끝난 뒤까지 움직인다 ({c['stop']:.2f} > {dur:.2f})")
                if c.get("squash", 1) > 1.25: err.append(f"{where}: 공 찌그러짐 {c['squash']}배. 1.25배를 넘기지 않는다")
        if not s.get("carry") and s is not out[-1]: tip.append(f"{sid}: 다음 장면으로 넘겨줄 도형(carry)이 비어 있다")
    cam = sorted((c["start"], c["stop"], sid) for k, sid, c in ev if k == "camera")
    for p, q in zip(cam, cam[1:]):
        if q[0] < p[1] - 1e-3: err.append(f"카메라 움직임이 겹친다: {p[2]} {p[0]:.2f}~{p[1]:.2f} / {q[2]} {q[0]:.2f}~{q[1]:.2f}")
    act = sorted((c["start"], c["stop"], sid, c.get("what", "")) for k, sid, c in ev if k == "actions")
    for i, p in enumerate(act):
        if sum(q[0] < p[1] and q[1] > p[0] for q in act) > 3: tip.append(f"{p[2]} {p[0]:.2f}초: 동시에 움직이는 것이 3개를 넘는다 ({p[3]})")
    t = 0.0
    for s0, e0, *_ in sorted([(c["start"], c["stop"]) for _, _, c in ev]) + [(dur, dur)]:
        if s0 - t > a.still: tip.append(f"{t:.2f}~{s0:.2f}초: {s0-t:.1f}초 동안 아무것도 움직이지 않는다")
        t = max(t, e0)
    dst = os.path.join(d, "timeline.json")
    json.dump({"fps": fps, "size": C.get("size"), "frames": fr(dur), "audio": W["audio"],
               "captions": [{"text": p["text"], "from": fr(p["start"]), "to": fr(p["end"])} for p in W["phrases"]],
               "scenes": [{**{k: v for k, v in s.items()}, "from": fr(s["start"]), "to": fr(s["end"])} for s in out]},
              open(dst, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print(f"장면 {len(out)}개, 동작 {len(act)}개, 카메라 {len(cam)}개 -> {dst}")
    for e in err: print("오류:", e)
    for e in tip: print("검토:", e)
    sys.exit(1 if err else 0)

if __name__ == "__main__":
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    q = p.add_subparsers(required=True)
    t = q.add_parser("tighten"); t.add_argument("audio"); t.add_argument("-o", "--out", required=True)
    t.add_argument("--gap", type=float, default=0.25); t.add_argument("--speed", type=float, default=1.0); t.set_defaults(f=tighten)
    t = q.add_parser("align"); t.add_argument("audio"); t.add_argument("script"); t.add_argument("-o", "--out", default="cues")
    t.add_argument("--chars", type=int, default=18); t.add_argument("--lead", type=float, default=0.06)
    t.add_argument("--miss", type=float, default=10.0); t.set_defaults(f=align)
    t = q.add_parser("resolve"); t.add_argument("cues"); t.add_argument("--still", type=float, default=2.5); t.set_defaults(f=resolve)
    a = p.parse_args(); a.f(a)
