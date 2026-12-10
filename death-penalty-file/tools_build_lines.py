"""연출본 md → lines.json (TTS 한 줄 = 대본 한 줄) + 장면/쉼 구조"""
import json, re, sys
src = open(sys.argv[1], encoding='utf-8').read().split('\n---\n', 1)[1]
SAY = {'4.1퍼센트': '사 점 일 퍼센트', 'DNA': '디엔에이'}
lines, scene, sid, n, gap = [], None, 0, 0, 0
for raw in src.splitlines():
    l = raw.strip()
    if l.startswith('## '):
        sid += 1; n = 0; scene = l[3:]; gap = max(gap, 3); continue
    if l == '[쉼]': gap = max(gap, 2); continue
    if not l: gap = max(gap, 1); continue
    n += 1
    say = l
    for a, b in SAY.items(): say = say.replace(a, b)
    d = {'id': f's{sid:02d}_{n:03d}', 'scene': sid, 'scene_title': scene, 'text': l, 'gap_before': gap}
    if say != l: d['say'] = say
    lines.append(d); gap = 0
json.dump(lines, open('lines.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print(len(lines), 'lines,', sid, 'scenes')
