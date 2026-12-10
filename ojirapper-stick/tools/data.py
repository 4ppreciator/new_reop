"""lines.json + out/vo/dur.json -> data.js (window.LINES, window.VO_DURS), loaded before film.js.
   python3 tools/data.py   (from the project folder)"""
import os, json
D = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
L = json.load(open(os.path.join(D, 'lines.json'), encoding='utf-8'))
d = json.load(open(os.path.join(D, 'out/vo/dur.json')))
open(os.path.join(D, 'data.js'), 'w', encoding='utf-8').write(
  'window.LINES = ' + json.dumps([{'id': l['id'], 'ch': l['ch'], 'text': l['text']} for l in L], ensure_ascii=False) + ';\n'
  'window.VO_DURS = ' + json.dumps([round(d[l['id']], 3) for l in L]) + ';\n')
print(len(L), 'lines')
