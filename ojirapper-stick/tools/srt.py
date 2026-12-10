"""Korean subtitles timed exactly as the page shows them → subtitles_ko.srt (the picture already burns them in).
   Run from the library root: "$LIB/.venv/bin/python" <project>/tools/srt.py"""
import json, os, subprocess, sys
D = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
tl = next(e for e in json.load(open(os.path.join(D, 'events.json')))['ev'] if e['type'] == 'timeline')
text = [l['text'] for l in json.load(open(os.path.join(D, 'lines.json'), encoding='utf-8'))]
VO, VD = tl['VO'], tl['DURS']
cues = [{'t0': VO[i] - .15, 't1': min(VO[i] + VD[i] + .45, (VO[i + 1] if i + 1 < len(VO) else 1e9) - .1), 'text': text[i]} for i in range(len(VO))]
tmp = os.path.join(D, 'out', 'cues.json'); json.dump(cues, open(tmp, 'w', encoding='utf-8'), ensure_ascii=False)
subprocess.run([sys.executable, 'core/render/srt.py', tmp, os.path.join(D, 'subtitles_ko.srt')], check=True)
