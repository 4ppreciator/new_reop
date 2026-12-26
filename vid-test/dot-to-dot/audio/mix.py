"""「도트 하나에 생물 하나」의 음악과 효과음. 120 BPM, D 장조. 전부 여기서 합성한다.
소리의 자리는 화면이 내보낸 events.json 을 그대로 따른다.   python mix.py → out/mix.wav"""
import os, sys, json, numpy as np, soundfile as sf
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.environ.get('LIB', os.path.expanduser('~/lemo-opuscar')))
from core.audio import sfx as X
from core.audio.sfx import SR, bp, lp, hp, norm, t_
E = json.load(open(HERE+'/../events.json')); DUR, EV = E['dur'], E['ev']; TAU = 2*np.pi; rng = np.random.default_rng(11)
new = lambda: np.zeros((int((DUR+3)*SR), 2)); music, drums, foley = new(), new(), new()
PC = {'C': 0, 'C#': 1, 'D': 2, 'E': 4, 'F#': 6, 'G': 7, 'A': 9, 'B': 11}
midi = lambda n: 12*(int(n[-1])+1)+PC[n[:-1]] if isinstance(n, str) else n
hz = lambda n: 440*2**((midi(n)-69)/12)
def put(b, at, x, g=1., pan=0.): X.add(b, x, at, g, pan)
def marimba(n, v=.6, d=1.):
    f = hz(n); t = t_(1.1*d); k = .42*d*(220/f)**.35
    return (np.sin(TAU*f*t)*np.exp(-t/k)+.3*np.sin(TAU*f*3.93*t)*np.exp(-t/(k*.22))+.1*np.sin(TAU*f*9.2*t)*np.exp(-t/.012))*np.minimum(1, t/.0012)*v*.5
def bell(n, v=.5, d=1.6):
    f = hz(n); t = t_(d*2); return sum(a*np.sin(TAU*f*k*t)*np.exp(-t/u) for k, a, u in ((1, 1, d*.5), (2.76, .35, d*.2), (5.4, .14, .08)) if f*k < 19000)*np.minimum(1, t/.001)*v*.32
def bass(n, d=.24, v=.8):
    f = hz(n); t = t_(d); y = np.sin(TAU*f*t)+.35*np.sin(TAU*2*f*t)*np.exp(-t/.08)+.14*np.sin(TAU*3*f*t)*np.exp(-t/.04); return np.tanh(1.3*y)*np.minimum(1, t/.004)*np.clip((d-t)/.03, 0, 1)*v*.42
def pad(ns, d, v=.3, a=.4, bright=1800):
    t = t_(d); y = np.zeros(len(t))
    for n in ns:
        for c in (-.06, .05): y += sum(np.sin(TAU*hz(midi(n)+c)*k*t+k+c*9)/k**1.3 for k in range(1, 7))
    return lp(y, bright)*np.clip(t/a, 0, 1)*np.clip((d-t)/.5, 0, 1)*v*.05
def kick(v=.9): t = t_(.32); return np.sin(TAU*np.cumsum(48+150*np.exp(-t*45))/SR)*np.exp(-t/.11)*v*.85
def clap(v=.5): t = t_(.18); n = bp(rng.standard_normal(len(t)), 1000, 5600); return n*sum(np.where(t >= o, np.exp(-(t-o)/k), 0) for o, k in ((0, .004), (.010, .004), (.021, .05)))*v*.34
def hat(v=.3, d=.02): t = t_(.09); return hp(rng.standard_normal(len(t)), 7500)*np.exp(-t/d)*v*.28
def tick(f=2400, v=.5): t = t_(.05); return (np.sin(TAU*f*t)*np.exp(-t/.006)+hp(rng.standard_normal(len(t)), 3000)*np.exp(-t/.0022)*.5)*v*.5      # 활자가 놓이는 소리
def flap(v=.6): return X.click(.75+.2*rng.random())*v

CH = {'D': ('D2', ('F#4', 'A4', 'D5')), 'Bm': ('B1', ('F#4', 'B4', 'D5')), 'G': ('G1', ('G4', 'B4', 'D5')), 'A': ('A1', ('E4', 'A4', 'C#5'))}
VOICE = ['D5', 'F#5', 'A5', 'B5', 'D5', 'E5', 'F#5', 'A5', 'B4', 'D5', 'E5', 'A5']          # 생물마다 음 하나: 점호가 곧 가락이 된다
SC = ['D4', 'E4', 'F#4', 'A4', 'B4', 'D5', 'E5', 'F#5', 'A5', 'B5', 'D6', 'E6', 'F#6', 'A6']

# 0–4 초: 도트가 놓인다
dots = [e for e in EV if e['type'] == 'dot']
for e in dots:
    i = e['i']; n = ['A5', 'D5', 'F#5', 'A5', 'B5', 'D6', 'E6'][i] if i < 7 else SC[int(np.clip((56-e['y'])/3.4, 0, 13))]
    put(foley, e['t'], tick(2600 if i < 7 else 1800+60*(56-e['y']), .8 if i < 7 else .4), .8, e['x']*.6); put(music, e['t'], marimba(midi(n)-(0 if i < 7 else 12), .62 if i < 7 else .3), .85, e['x']*.5)
put(foley, 3.5, X.thump(1., 70), .7); put(foley, 3.5, X.clack(.8), .5); put(music, 3.5, bass('D2', .4, .7), .8)
put(music, 4, bell('D6', .55), .9, .1); put(music, 4.02, bell('A6', .3), .8, -.2)

# 4–13 초: 박자가 하나씩 쌓인다
prog = [(4, 'D'), (5, 'D'), (6, 'D'), (7, 'Bm'), (8, 'G'), (9, 'A'), (10, 'D'), (11, 'Bm'), (12, 'A'), (13, 'D'), (14, 'G'), (15, 'A')]
OST = (0, 2, 1, 2, 0, 2, 1, 2)
def groove(b, ch, end=99):
    root, tri = CH[ch]
    for k, o in enumerate((0, .1875*2, .5, .75) if b >= 6 else (0, .5)):
        if b+o < end: put(music, b+o, bass(midi(root)+(12 if k == 1 else 0), .2, .85), .9)
    for k in range(8):
        at = b+k*.125
        if at >= end: break
        if b >= 5: put(music, at, marimba(tri[OST[k]], (.40, .22, .30, .22)[k % 4]), .62, -.34)
        if b >= 7: put(drums, at, hat((.2, .1, .42, .1)[k % 4], .035 if k % 4 == 2 else .016), .8, .25)
    for o in (0, .5):
        if b+o < end: put(drums, b+o, kick(.9 if o == 0 else .8), .85)
    if b >= 8 and b+.5 < end: put(drums, b+.5, clap(.62), .9, .05)
for b, ch in prog: groove(b, ch, 12.5 if b == 12 else 15.5)
for e in EV:
    if e['type'] == 'arrive':
        i, t = e['i'], e['t']; put(music, t, marimba(VOICE[i], .85, 1.3), .9, .18); put(music, t, bell(midi(VOICE[i])+12, .16, .7), .8, .3)
        if i < 4: put(music, t+.375, marimba(midi(VOICE[i])+(5 if i % 2 else 7), .4), .8, .3)
for k in range(8): put(drums, 12.25+k*.09375, clap(.16+.05*k), .7, .05)                    # 뒤로 빠지며 몰아친다
for at, n in ((13, 'D6'), (13.25, 'A5'), (13.5, 'F#5'), (13.75, 'A5'), (14, 'B5'), (14.25, 'D6'), (14.5, 'B5'), (14.75, 'A5'), (15, 'E6'), (15.25, 'C#6')): put(music, at, marimba(n, .72, 1.2), .9, .2); put(music, at, bell(midi(n), .14, .6), .8, -.2)
put(music, 13, pad(('D3', 'A3', 'F#4'), 1.1, .5, .05), .9); put(music, 14, pad(('G3', 'B3', 'D4'), 1.1, .5, .05), .9); put(music, 15, pad(('A3', 'C#4', 'E4'), .55, .5, .05), .9)
for b in (music, drums): n = int(15.5*SR); f = int(.025*SR); b[n:n+f] *= np.linspace(1, 0, f)[:, None]; b[n+f:] = 0         # 뚝 끊긴다

# 16–20 초: 끝없이 뒤로. 화면 끝에 칸이 하나 늘 때마다 한 음, 갈수록 촘촘해진다
rings = [e for e in EV if e['type'] == 'ring']
for j, e in enumerate(rings):
    n = midi(SC[j % 7])+12*min(2, j//12); put(music, e['t'], marimba(n, .5-.006*j, .8), .85, np.sin(j*1.7)*.5); put(foley, e['t'], flap(.28), .7, np.cos(j*2.1)*.6)
t = t_(4.0); sw = np.clip(t/3.9, 0, 1); put(music, 16, lp(rng.standard_normal(len(t)), 2600)*sw**2.4*np.clip((4.0-t)/.05, 0, 1)*.05, 1.)
put(music, 16, pad(('D3', 'A3'), 4.1, .55, 1.5, 900), .9); put(music, 17.5, pad(('F#4', 'B4', 'E5'), 2.6, .5, 1.8, 2400), .8)
for k in range(12): at = 17+3*(1-(1-k/12)**1.0); put(music, at, bass('D2' if k < 8 else 'A1', .18, .35+.04*k), .7)

# 20–26 초: 다 모였다
for b, ns, r in ((20, ('D3', 'A3', 'D4', 'F#4', 'A4', 'D5', 'F#5'), 'D2'), (22, ('G3', 'B3', 'D4', 'G4', 'B4', 'D5'), 'G1'), (23, ('A3', 'C#4', 'E4', 'A4', 'E5'), 'A1'), (24, ('D3', 'A3', 'F#4', 'A4', 'D5', 'A5'), 'D2')):
    d = 2.2 if b != 23 and b != 22 else 1.2
    for i, n in enumerate(ns): put(music, b+i*.012, marimba(n, .42, 1.6), .85, -.35+i*.12)
    put(music, b, pad(ns[:4], d, .55, .08, 2200), .9); put(music, b, bass(r, .7, .9), .95); put(drums, b, kick(1.), .95 if b in (20, 24) else .6)
put(music, 20, bell('D6', .55, 2.2), .9, .15); put(music, 20.03, bell('F#6', .32, 2.), .8, -.2)
for at, n in ((20.5, 'A5'), (20.75, 'D6'), (21.5, 'F#5'), (21.75, 'A5'), (22, 'B5'), (22.25, 'D6'), (22.5, 'B5'), (22.75, 'A5'), (23, 'C#6'), (23.25, 'E6'), (23.5, 'A5'), (24, 'D6')): put(music, at, marimba(n, .55, 1.3), .85, .2); put(music, at, bell(midi(n), .13, .8), .8, -.15)
for b in np.arange(22, 24, .25): put(drums, b, hat(.22 if b % .5 else .1, .02), .8, .25)
for b in (22.5, 23.5): put(drums, b, clap(.45), .8, .05)
put(music, 24.5, marimba('A5', .4), .8, .2); put(music, 24.75, marimba('F#6', .35), .8, -.2); put(music, 25, bell('D7', .22, 1.2), .8)

# —— 움직임의 소리: 종이, 활자, 넘김판 ——
for e in EV:
    t, k = e['t'], e['type']
    if k == 'pan': put(foley, t, X.whoosh(e['d']+.05), .16); put(foley, t+e['d'], X.clack(1.05), .22)
    elif k == 'hop' or (k == 'arrive' and e['i']): put(foley, t, X.pop(1.), .13)
    elif k == 'land': put(foley, t, X.thump(1., 95), .22)
    elif k == 'step': put(foley, t, X.pop(.9), .12, -.4+.16*e['k'])
    elif k == 'out': put(foley, t, X.whoosh(.8), .3)
    elif k == 'wide': put(foley, t, X.clack(.85), .4)
    elif k == 'flip': put(foley, t, flap(.8), .55, -.5+.33*(e['i'] % 4)); put(foley, t+.08, flap(.8), .4, -.5+.33*(e['i'] % 4))
    elif k == 'far': put(foley, t, X.thump(1., 55), .5)
    elif k in ('shut', 'open'):
        for j in range(10): put(foley, t+j*.021, flap(.8), .34, (-1)**j*.3)
    elif k == 'rule': put(foley, t, X.click(1.2), .5); put(foley, t+.25, X.whoosh(.25), .10, .3)
    elif k == 'caption': [put(foley, t+o, X.clack(.95+.08*i), .2, (.4, -.4, -.4)[i]) for i, o in enumerate((.25, .5, .75))]
put(foley, 15.62, X.click(.7), .10)                                                          # 정적 속의 작은 소리 하나

L = int(DUR*SR); wet = music.copy()
for d, g in ((.031, .16), (.047, .13), (.071, .10), (.113, .07), (.167, .045)): n = int(d*SR); wet[n:] += music[:-n, ::-1]*g          # 작은 방의 울림
m = (wet*.62+drums*.85+foley*1.05)[:L]; w = int(.6*SR); m[-w:] *= np.linspace(1, 0, w)[:, None]**1.5; m = np.tanh(m*1.1)/1.1; m /= max(1., np.abs(m).max()/.9)
os.makedirs(HERE+'/../out', exist_ok=True); sf.write(HERE+'/../out/mix.wav', m.astype('float32'), SR)
db = lambda x: 20*np.log10(np.sqrt((x**2).mean())+1e-9)
for a, c in ((0, .45), (.5, 2.2), (2.25, 3.5), (3.5, 6), (6, 9), (9, 12.5), (13, 15.5), (15.58, 15.98), (16, 17.5), (17.5, 20), (20, 22), (22, 24), (24, 26)): s = slice(int(a*SR), int(c*SR)); print(f'{a:5.2f}-{c:5.2f}  music {db(wet[s]*.62):6.1f}  drums {db(drums[s]*.85):6.1f}  foley {db(foley[s]*1.05):6.1f}  mix {db(m[s]):6.1f}')
print('peak', round(float(np.abs(m).max()), 3))
