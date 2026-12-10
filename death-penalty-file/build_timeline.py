"""lines.json + voice/dur.json -> timeline.json (1.5x pacing)."""
import json, sys
L = json.load(open('lines.json'))
D = json.load(open('voice/dur.json'))
GAP = {0: 0.20, 1: 0.48, 2: 1.40, 3: 2.50}
EXTRA = {'s05_049': 1.2, 's14_018': 1.1}
LEAD_IN, TAIL = 2.6, 6.5
t = LEAD_IN
out = []
for i, l in enumerate(L):
    if i:
        g = GAP[l['gap_before']]
        prev = L[i - 1]['text'].rstrip()
        if l['gap_before'] == 0 and prev[-1:] not in '.?!':
            g = 0.14
        t += g + EXTRA.get(l['id'], 0)
    d = D[l['id']]
    out.append({'id': l['id'], 't0': round(t, 3), 't1': round(t + d, 3), 'text': l['text'], 'scene': l['scene']})
    t += d
dur = round(t + TAIL, 3)
json.dump({'lines': out, 'dur': dur}, open('timeline.json', 'w'), ensure_ascii=False, indent=0)
print('lines', len(out), 'dur', dur, f'= {dur/60:.1f} min', 'frames', int(dur * 30))
