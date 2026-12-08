"""Korean subtitles timed exactly as the page shows them → subtitles_ko.srt (the picture already burns them in)."""
import json, os, subprocess, sys
D = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
tl = next(e for e in json.load(open(os.path.join(D, 'events.json')))['ev'] if e['type'] == 'timeline')
text = [l['text'] for l in json.load(open(os.path.join(D, 'lines.json'), encoding='utf-8'))]
VO, VD = tl['VO'], tl['VO_DUR']
cues = [{'t0': VO[i] - .05, 't1': min(VO[i] + VD[i] + .35, (VO[i + 1] if i + 1 < len(VO) else 1e9) - .1), 'text': text[i]} for i in range(len(VO))]
tmp = os.path.join(D, 'out', 'cues.json'); json.dump(cues, open(tmp, 'w', encoding='utf-8'), ensure_ascii=False)
subprocess.run([sys.executable, 'core/render/srt.py', tmp, os.path.join(D, 'subtitles_ko.srt')], check=True)
