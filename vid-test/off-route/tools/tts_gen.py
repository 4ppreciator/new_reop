"""Generate N takes per line with Qwen3-TTS VoiceDesign (Apache-2.0). Usage: tts_gen.py <model_dir> <out_dir> <N> [ids…]"""
import sys, json, re, time, os, warnings; warnings.filterwarnings("ignore")
import torch, soundfile as sf
torch.set_num_threads(int(os.environ.get("TTS_THREADS", "4")))
from qwen_tts import Qwen3TTSModel
here = os.path.dirname(os.path.abspath(__file__)); D = json.load(open(os.path.join(here, "..", "lines.json")))
mdl, out, N = sys.argv[1], sys.argv[2], int(sys.argv[3]); ids = set(sys.argv[4:]); base = int(os.environ.get("SEED", "100")); os.makedirs(out, exist_ok=True)
m = Qwen3TTSModel.from_pretrained(mdl, device_map="cpu", dtype=torch.bfloat16, attn_implementation="sdpa")
t0 = time.time()
for i, L in enumerate(D["lines"]):
    lid, ch, txt = L[:3]; ins = D["chars"][ch] + ((" " + L[3]) if len(L) > 3 else "")
    if ids and lid not in ids: continue
    if all(os.path.exists(f"{out}/{lid}_{base+k}.wav") for k in range(N)): continue
    syl = len(re.findall("[가-힣]", txt)); mx = int((syl / 3.2 + 1.6) * 12.5)
    torch.manual_seed(base + i)
    w, sr = m.generate_voice_design(text=[txt]*N, instruct=[ins]*N, language=["Korean"]*N, max_new_tokens=mx)
    for k, x in enumerate(w): sf.write(f"{out}/{lid}_{base+k}.wav", x, sr)
    print(lid, [round(len(x)/sr, 2) for x in w], round(time.time()-t0), "s", flush=True)
print("ALL DONE", flush=True)
