"""python tools/voice_check.py 영상.mp4 편 [--hear] : 완성본의 소리에서 발음을 검사한다.
1) 발음마다 실제로 놓인 자리를 겹쳐 맞춰 찾아, 모음이 시작되는 순간과 박자의 차이(ms)를 낸다.
2) --hear: 중국어 음성 인식기가 음악 위에서 그 음절로 알아듣는지 본다. 구간을 네 가지로 잘라 맞은 횟수를 센다.
   pip install sherpa-onnx pypinyin 이 필요하고, 모델(SenseVoice, 160MB)은 처음 한 번 local/asr 에 내려받는다."""
import sys, json, subprocess, tarfile, urllib.request
from pathlib import Path
import numpy as np, soundfile as sf, scipy.signal as ss
ROOT = Path(__file__).parent.parent; sys.path.insert(0, str(ROOT / "shared")); import score as S
src, ep, SR = sys.argv[1], sys.argv[2], 48000; meta = json.loads((ROOT / "local/voice/meta.json").read_text())
a = np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-i", src, "-vn", "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True).stdout, np.float32).astype(float)
bp = ss.butter(3, [300, 6000], "band", fs=SR, output="sos"); A = ss.sosfiltfilt(bp, a); late = []
for n, s in S.VOICE[ep]:
    v = ss.sosfiltfilt(bp, sf.read(ROOT / f"local/voice/{n}.wav")[0]); m = int(.06 * SR); i = int(S.sec(s) * SR) - int(meta[n]["on"] * SR) - m; seg = A[max(0, i):i + len(v) + 2 * m]
    late.append((int(np.argmax(ss.correlate(seg, v[:len(seg)], "valid", "fft"))) - m - min(0, i)) / SR * 1000)
print(f"발음 {len(late)}개: 모음 시작과 박자의 차이 평균 {np.abs(late).mean():.2f}ms, 최대 {np.abs(late).max():.2f}ms")
if "--hear" in sys.argv:
    import sherpa_onnx; from pypinyin import lazy_pinyin, Style
    D = ROOT / "local/asr"; M = D / "sherpa-onnx-sense-voice-zh-en-ja-ko-yue-int8-2024-07-17"; D.mkdir(exist_ok=True); py = lambda t: lazy_pinyin(t, style=Style.TONE3)
    if not (M / "model.int8.onnx").exists():
        t = D / "m.tar.bz2"; urllib.request.urlretrieve(f"https://github.com/k2-fsa/sherpa-onnx/releases/download/asr-models/{M.name}.tar.bz2", t); tarfile.open(t).extractall(D, filter="data"); t.unlink()
    R = sherpa_onnx.OfflineRecognizer.from_sense_voice(model=str(M / "model.int8.onnx"), tokens=str(M / "tokens.txt"), num_threads=2, language="zh", use_itn=False); say = {k: v for d in S.TEXT.values() for k, v in d.items()}; tot = 0
    for n, s in S.VOICE[ep]:
        want = py(say.get(n, say["che1"])); got = []
        for b, e in ((1.2, 3.2), (1.8, 3.6), (2.4, 4.2), (1.5, 2.9)):
            x = a[max(0, int(S.sec(s - b) * SR)):int(S.sec(s + e) * SR)]; x = ss.resample_poly(np.r_[np.zeros(SR // 2), x * .8 / np.abs(x).max(), np.zeros(SR // 2)], 1, 3).astype(np.float32); q = R.create_stream(); q.accept_waveform(16000, x); R.decode_stream(q); got.append(q.result.text)
        ok = sum(any(py(g)[i:i + len(want)] == want for i in range(len(g))) for g in got); tot += ok; print(f"  칸 {s:4d}  {' '.join(want):16s} {ok}/4   들린 것: {' · '.join(got)}")
    print(f"  맞게 들린 비율 {tot}/{4 * len(S.VOICE[ep])}")
