"""timeline.json -> captions.json (letterpress margin captions, up to two lines) + subtitles_ko.srt.
A spoken line becomes one caption if it fits in two lines of ~30 characters; longer lines are split at
sentence ends or commas, timed by character share."""
import json, re
TL = json.load(open('timeline.json'))
MAXC, LINEC = 58, 31

def chunks(s):
    if len(s) <= MAXC: return [s]
    parts = re.split(r'(?<=[.?!,])\s+', s)
    out, cur = [], ''
    for p in parts:
        if cur and len(cur) + 1 + len(p) > MAXC: out.append(cur); cur = p
        else: cur = (cur + ' ' + p).strip()
    if cur: out.append(cur)
    res = []
    for c in out:              # still too long: split at the space nearest the middle
        while len(c) > MAXC:
            mid = len(c) // 2; k = min((i for i, ch in enumerate(c) if ch == ' '), key=lambda i: abs(i - mid)); res.append(c[:k]); c = c[k + 1:]
        res.append(c)
    return res

def wrap(s):
    if len(s) <= LINEC: return [s]
    mid = len(s) / 2
    sp = [i for i, ch in enumerate(s) if ch == ' ']
    # prefer a break after punctuation near the middle
    k = min(sp, key=lambda i: abs(i - mid) - (6 if s[i - 1] in ',.?!' else 0))
    return [s[:k], s[k + 1:]]

caps = []
for l in TL['lines']:
    cs = chunks(l['text']); n = sum(len(c) for c in cs); t = l['t0']; d = l['t1'] - l['t0']
    for c in cs:
        dd = d * len(c) / n
        caps.append({'id': l['id'], 't0': round(t, 3), 't1': round(t + dd, 3), 'rows': wrap(c), 'text': c}); t += dd
for i, c in enumerate(caps):            # hold a little after speech, never into the next caption
    nxt = caps[i + 1]['t0'] if i + 1 < len(caps) else c['t1'] + 2
    c['t1'] = round(min(nxt - 0.02, max(c['t1'] + 0.6, c['t0'] + 1.8)), 3)
json.dump(caps, open('captions.json', 'w'), ensure_ascii=False, indent=0)
ts = lambda x: f"{int(x//3600):02d}:{int(x%3600//60):02d}:{int(x%60):02d},{int(round(x%1*1000))%1000:03d}"
open('subtitles_ko.srt', 'w').write(''.join(f"{i+1}\n{ts(c['t0'])} --> {ts(c['t1'])}\n" + '\n'.join(c['rows']) + '\n\n' for i, c in enumerate(caps)))
print(len(caps), 'captions; longest row', max(len(r) for c in caps for r in c['rows']))
