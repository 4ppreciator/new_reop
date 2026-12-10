"""Scene-level speech check: each scene's lines are joined (0.4 s gaps) and transcribed in context, then compared word by word with the script.
usage: python asr_scene.py [voice_dir] [model] > asr_scene.log"""
import sys, json, re, difflib, numpy as np, soundfile as sf
from faster_whisper import WhisperModel
VD = sys.argv[1] if len(sys.argv) > 1 else 'voice'
L = json.load(open('lines.json'))
m = WhisperModel(sys.argv[2] if len(sys.argv) > 2 else 'small', device='cpu', compute_type='int8')
norm = lambda s: re.sub(r'[^0-9A-Za-z가-힣 ]', ' ', s).split()
tot = []
for sc in sorted({l['scene'] for l in L}):
    ls = [l for l in L if l['scene'] == sc]
    parts = []
    for l in ls:
        x, sr = sf.read(f"{VD}/{l['id']}.wav", dtype='float32'); parts += [x, np.zeros(int(0.4 * sr), np.float32)]
    sf.write('_scene.wav', np.concatenate(parts), sr)
    segs, _ = m.transcribe('_scene.wav', language='ko', beam_size=5, condition_on_previous_text=True)
    heard = norm(' '.join(s.text for s in segs)); ref = norm(' '.join(l.get('say', l['text']) for l in ls))
    # compare without spaces inside words: Korean spacing varies, so match on the character stream
    sm = difflib.SequenceMatcher(None, ''.join(ref), ''.join(heard), autojunk=False)
    print(f"== scene {sc:02d} similarity {sm.ratio():.3f}")
    R, H = ''.join(ref), ''.join(heard)
    for op, a, b, c, d in sm.get_opcodes():
        if op != 'equal': print(f"   {op:7s} script[{R[max(0,a-6):b+6]}]  heard[{H[max(0,c-6):d+6]}]")
    tot.append(sm.ratio())
print(f"overall {np.mean(tot):.3f}")
