"""lines.json + voice/dur.json -> timeline.json for the woodcut cut.
Same narration and pacing as the first version, but each chapter gets room for its print ritual
(inked block -> paper -> baren -> peel), and the film title after the cold open."""
import json
L = json.load(open('lines.json'))
D = json.load(open('voice/dur.json'))
GAP = {0: 0.20, 1: 0.48, 2: 1.40, 3: 5.2}     # 3 = chapter start: room for the peel
EXTRA = {'s05_049': 1.4, 's14_018': 1.2, 's02_001': 4.6, 's06_001': 0.8}
LEAD_IN, TAIL = 4.2, 9.0                     # opening: block pressed onto paper / ending: the block cleaned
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
    out.append({'id': l['id'], 't0': round(t, 3), 't1': round(t + d, 3), 'text': l['text'], 'say': l.get('say'), 'scene': l['scene']})
    t += d
dur = round(t + TAIL, 3)
json.dump({'lines': out, 'dur': dur}, open('timeline.json', 'w'), ensure_ascii=False, indent=0)
print('lines', len(out), 'dur', dur, f'= {dur/60:.1f} min', 'frames@24', int(dur * 24))
