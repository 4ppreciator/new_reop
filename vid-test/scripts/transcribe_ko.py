import sys
from faster_whisper import WhisperModel
m = WhisperModel("large-v3", device="cpu", compute_type="int8", download_root="models")
segs, _ = m.transcribe(sys.argv[1], language="ko", vad_filter=True)
for s in segs:
    print(f"[{s.start:7.2f} -> {s.end:7.2f}] {s.text.strip()}")
