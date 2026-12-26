"""python tts.py <episode dir>  — script.json의 대사를 음성으로 만들고 앞뒤 무음을 잘라 voice/*.wav + voice/timing.json 저장."""
import sys, os, json, asyncio, subprocess, re
import certifi
_ca = os.environ.get("SSL_CERT_FILE")
if _ca: certifi.where = lambda: _ca      # 프록시 CA를 신뢰 목록으로 사용 (검증은 그대로 켜 둠)
import edge_tts

async def speak(line, cast, out):
    c = {**cast[line["who"]], **{k: line[k] for k in ("rate", "pitch") if k in line}}
    com = edge_tts.Communicate(line["text"], c["voice"], rate=c["rate"], pitch=c["pitch"],
                               boundary="WordBoundary", proxy=os.environ.get("HTTPS_PROXY"))
    words = []
    with open(out + ".mp3", "wb") as f:
        async for m in com.stream():
            if m["type"] == "audio": f.write(m["data"])
            elif m["type"] == "WordBoundary": words.append([m["offset"] / 1e7, m["duration"] / 1e7, m["text"]])
    return words, c.get("formant", 1.0)

def sh(*a): return subprocess.run(a, check=True, capture_output=True, text=True)

async def main(ep):
    s = json.load(open(f"{ep}/script.json")); vd = f"{ep}/voice"; os.makedirs(vd, exist_ok=True); timing = {}
    for l in s["lines"]:
        o = f"{vd}/{l['id']}"
        words, fm = await speak(l, s["cast"], o)
        # formant: 재생 속도를 바꿔 목소리 굵기를 옮기고 atempo로 길이를 되돌림
        af = f"aresample=48000,asetrate={int(48000*fm)},aresample=48000,atempo={1/fm:.5f},"
        sil = "silenceremove=start_periods=1:start_threshold=-45dB"
        af += f"{sil},areverse,{sil},areverse,loudnorm=I=-17:TP=-2:LRA=7,aresample=48000"
        sh("ffmpeg", "-y", "-v", "error", "-i", o + ".mp3", "-af", af, "-ac", "1", o + ".wav")
        os.remove(o + ".mp3")
        d = float(sh("ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", o + ".wav").stdout)
        lead = words[0][0] if words else 0
        timing[l["id"]] = {"dur": round(d, 3), "who": l["who"], "text": l["text"],
                           "words": [[round(max(0, w[0] - lead), 3), round(w[1], 3), w[2]] for w in words]}
        print(l["id"], timing[l["id"]]["dur"], l["text"])
    json.dump(timing, open(f"{vd}/timing.json", "w"), ensure_ascii=False, indent=1)

asyncio.run(main(sys.argv[1].rstrip("/")))
