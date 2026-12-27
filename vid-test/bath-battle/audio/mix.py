"""「탕 속의 한판」의 칩튠과 효과음. 전투 144 BPM 가단조, 목욕 72 BPM 다장조. 전부 새로 쓰고 여기서 합성한다.
소리의 자리는 화면이 내보낸 events.json 을 따른다.   python mix.py → out/mix.wav"""
import os, sys, json, numpy as np, soundfile as sf
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.environ.get('LIB', os.path.expanduser('~/lemo-opuscar')))
from core.audio import sfx as X
from core.audio.sfx import SR, bp, lp, hp, t_
E = json.load(open(HERE+'/../events.json')); DUR, EV = E['dur'], E['ev']; TAU = 2*np.pi; rng = np.random.default_rng(5)
new = lambda: np.zeros((int((DUR+3)*SR), 2)); mus, drm, fx, dry = new(), new(), new(), new(); fr = lambda f: f/24
PC = dict(zip(('C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'), range(12))); midi = lambda n: 12*(int(n[-1])+1)+PC[n[:-1]] if isinstance(n, str) else n
hz = lambda n: 440*2**((midi(n)-69)/12)
def put(b, at, x, g=1., pan=0.): X.add(b, x, max(0, at), g, pan)
def env(t, d, a=.002, dec=.12, sus=.55, rel=.02):                      # 16단계로 끊긴 옛 게임기의 음량 곡선
    e = np.where(t < a, t/a, sus+(1-sus)*np.exp(-(t-a)/dec))*np.clip((d-t)/rel, 0, 1); return np.round(e*15)/15
def pulse(f, d, duty=.25, v=.5, vib=0, **k):                           # f: 진동수 또는 시간에 따른 배열
    t = t_(d); f = np.full(len(t), f, float) if np.isscalar(f) else np.resize(f, len(t)); f = f*(1+vib*.006*np.sin(TAU*6*t)*np.clip((t-.12)/.1, 0, 1)); ph = np.cumsum(f)/SR; y = np.zeros(len(t))
    for n in range(1, 22):
        a = np.sin(np.pi*n*duty)/n; y += a*np.cos(TAU*n*ph)*(f*n < 15000)
    return y*env(t, d, **k)*v*.55
def tri(f, d, v=.6, rel=.015):
    t = t_(d); f = np.full(len(t), f, float) if np.isscalar(f) else np.resize(f, len(t)); p = np.cumsum(f)/SR % 1; return np.round((4*np.abs(p-.5)-1)*7.5)/7.5*np.clip(t/.002, 0, 1)*np.clip((d-t)/rel, 0, 1)*v*.6
def noise(d, rate=9000, v=.5, dec=.06, short=False):
    n = int(d*SR); m = int(d*rate)+2; r = rng.choice([-1., 1.], 93 if short else m); y = r[(np.arange(n)*rate/SR).astype(int) % len(r)]; return y*np.round(np.exp(-t_(d)[:n]/dec)*15)/15*v*.4
def sweep(a, b, d, c=1.): return a*(b/a)**(np.linspace(0, 1, int(d*SR))**c)
def kick(v=.9): return tri(sweep(190, 42, .16, .5), .16, v*1.5)+0
def snare(v=.6): y = noise(.16, 11000, v, .05); y[:int(.05*SR)] += tri(sweep(260, 150, .05), .05, v*.8)[:int(.05*SR)]; return y
def hat(v=.3, dec=.015): return hp(noise(.08, 22000, v, dec), 6000)
def tom(f, v=.7): return tri(sweep(f*1.6, f*.7, .18, .6), .18, v*1.2)
def crash(v=.6): return hp(noise(1.1, 16000, v, .35), 2500)
def bellc(n, v=.4, d=1.4): t = t_(d); f = hz(n); return (np.sin(TAU*f*t)+.4*np.sin(TAU*f*2.01*t)*np.exp(-t/.2)+.25*np.sin(TAU*f*4.1*t)*np.exp(-t/.05))*np.exp(-t/(d*.3))*np.clip((d-t)/.05, 0, 1)*v*.4

# —— 0–110: 추운 목욕탕 ——
put(mus, 0, lp(pulse(hz('A1'), 4.5, .5, .35, a=.8, dec=9, sus=.9, rel=.4), 420), .9)
for f, n in ((6, 'E6'), (30, 'C6'), (54, 'B5'), (66, 'G#5')): put(mus, fr(f), bellc(n, .32), .7, .4)
for i, f in enumerate((78, 90)): put(mus, fr(f), pulse(hz(('A2', 'C3')[i]), .45, .25, .5, sus=.4), .8, -.3); put(mus, fr(f), pulse(hz(('E3', 'G3')[i]), .45, .25, .4, sus=.4), .8, -.2)
# —— 110–200: 대결 화면 ——
for f, ch in ((117, ('A3', 'C4', 'E4', 'A4')), (131, ('F3', 'A3', 'C4', 'F4')), (150, ('G3', 'B3', 'D4', 'G4')), (170, ('E3', 'G#3', 'B3', 'E4'))):
    d = .5 if f != 170 else .9
    for i, n in enumerate(ch): put(mus, fr(f), pulse(hz(n), d, .25, .42, sus=.45), .8, -.4+.27*i); put(mus, fr(f), pulse(hz(midi(n)+12), d*.6, .125, .22, sus=.3), .8, .4-.27*i)
    put(mus, fr(f), tri(hz(midi(ch[0])-12), d*.9, .9), .9); put(drm, fr(f), kick(1)); put(drm, fr(f), crash(.35), .7)
for k in range(14): put(mus, fr(110)+k*.021, pulse(hz(69+[0, 3, 7, 12][k % 4]+12*(k//4)), .03, .125, .35), .7, (k % 2-.5)*.7)
for k in range(12): put(drm, fr(170)+k*fr(2.5), snare(.12+.045*k), .8)
# —— 200–600: 전투곡 (1박 10프레임) ——
B0 = 200; bt = lambda b: fr(B0+10*b)
CH = {'Am': ('A', (57, 60, 64)), 'F': ('F', (57, 60, 65)), 'G': ('G', (59, 62, 67)), 'E': ('E', (56, 59, 64)), 'Dm': ('D', (57, 62, 65)), 'C': ('C', (55, 60, 64))}
PRG = ['Am', 'F', 'G', 'E', 'Am', 'F', 'Dm', 'E']
MEL = [[('E5', 1), ('E5', 1), ('D5', 1), ('C5', 1), ('A4', 2), ('C5', 1), ('D5', 1)], [('C5', 2), ('A4', 1), ('F4', 1), ('A4', 2), ('C5', 2)], [('D5', 1), ('D5', 1), ('C5', 1), ('B4', 1), ('G4', 2), ('B4', 1), ('D5', 1)], [('E5', 3), ('D5', 1), ('B4', 2), ('G#4', 2)],
       [('A5', 1), ('A5', 1), ('G5', 1), ('E5', 1), ('C5', 2), ('E5', 1), ('G5', 1)], [('A5', 2), ('G5', 1), ('F5', 1), ('C5', 2), ('F5', 2)], [('F5', 1), ('E5', 1), ('D5', 1), ('F5', 1), ('A5', 2), ('D5', 2)], [('E5', 1), ('G#5', 1), ('B5', 1), ('G#5', 1), ('E5', 3), (None, 1)]]
for bar in range(8):
    b = bar*4; root, tr = CH[PRG[bar]]; r = midi(root+'2'); r -= 12 if r > 45 else 0
    for k in range(8): put(mus, bt(b+k*.5), tri(hz(r+(12 if k % 2 else 0)), fr(4.6), .95), .85)
    for k in range(16): put(mus, bt(b+k*.25), pulse(hz(tr[[0, 1, 2, 1][k % 4]]+(12 if k % 8 > 3 else 0)), fr(2.3), .125, .22, dec=.05, sus=.25), .7, -.45 if k % 2 else .45)
    p = 0
    for n, d in MEL[bar]:
        if n: put(mus, bt(b+p*.5), pulse(hz(n), fr(5*d)*.94, .25, .55, vib=1), .8, .06); bar >= 4 and put(mus, bt(b+p*.5), pulse(hz(midi(n)-(4 if PRG[bar] in ('F', 'C', 'G') else 3)-0), fr(5*d)*.9, .5, .2, vib=1), .7, -.2)
        p += d
    for k in range(4): put(drm, bt(b+k), kick(.95) if k % 2 == 0 else snare(.62)); put(drm, bt(b+k+.5), hat(.34), .8, .2); put(drm, bt(b+k), hat(.24), .8, .2); k == 2 and put(drm, bt(b+k+.5), kick(.6))
    if bar % 4 == 3: [put(drm, bt(b+3+k*.25), tom((200, 170, 140, 110)[k]), .8, -.3+.2*k) for k in range(4)]
    if bar % 4 == 0: put(drm, bt(b), crash(.5), .8)
for bar, ch in ((8, 'Am'), (8.5, 'C'), (9, 'Dm'), (9.5, 'E')):                                # 연타: 두 배로
    b = bar*4; root, tr = CH[ch]; r = midi(root+'2'); r -= 12 if r > 45 else 0
    for k in range(8): put(mus, bt(b+k*.25), tri(hz(r+(12 if k % 2 else 0)), fr(2.3), .95), .85); put(mus, bt(b+k*.25), pulse(hz(tr[k % 3]+12+(12 if k > 3 else 0)), fr(2.3), .25, .42, dec=.05, sus=.3), .8, (k % 2-.5)*.6); put(drm, bt(b+k*.25), (kick(.9) if k % 4 == 0 else snare(.55) if k % 4 == 2 else hat(.35)))
# —— 600–668: 눈싸움. 올라가다 뚝 ——
put(mus, fr(600), pulse(hz('E3'), fr(12), .25, .6), .9, -.2); put(mus, fr(612), pulse(hz('G#3'), fr(12), .25, .6), .9, .2)
for k in range(44): f = 624+k; put(mus, fr(f), pulse(hz(52+k*.5+(12 if k % 2 else 0)), fr(1.05), .125, .16+.009*k), .8, (k % 2-.5)*.5); k % 2 == 0 and put(drm, fr(f), snare(.08+.012*k), .7)
put(mus, fr(612), tri(sweep(41, 82, fr(56)), fr(56), .8), .8)
# —— 680–770: 충돌 ——
put(mus, fr(680), tri(hz('A1'), fr(90), 1.), .9)
for k in range(36): f = 680+k*2.5; put(mus, fr(f), pulse(hz(57+[0, 7, 12, 15][k % 4]+k//6), fr(2.3), .25, .34+.004*k), .75, (k % 2-.5)*.7); k % 4 == 0 and put(drm, fr(f), kick(1)); k % 2 and put(drm, fr(f), tom(90+k*3, .5), .7)
for b in (mus, drm): n = int(fr(771)*SR); m = int(.02*SR); b[n:n+m] *= np.linspace(1, 0, m)[:, None]; b[n+m:] = 0
# —— 812: 42도 ——
for i, n in enumerate(('E6', 'G6', 'C7')): put(mus, fr(812)+i*.075, bellc(n, .75, 2.4), .95, -.2+.2*i)
# —— 850–1140: 목욕 (1박 20프레임) ——
def soft(f, ns, d):
    for i, n in enumerate(ns): put(mus, fr(f)+i*.018, lp(pulse(hz(n), fr(d), .5, .24, a=.01, dec=.35, sus=.35, rel=.12), 2200), .85, -.4+.25*i)
WARM = [(850, 'F2', ('A3', 'C4', 'E4')), (890, 'G2', ('B3', 'D4', 'F4')), (930, 'G2', ('B3', 'D4', 'F4')), (950, 'C3', ('G3', 'B3', 'E4')), (990, 'A2', ('G3', 'C4', 'E4')), (1030, 'D3', ('A3', 'C4', 'F4')), (1050, 'G2', ('B3', 'D4', 'F4')), (1070, 'C3', ('G3', 'C4', 'E4', 'A4'))]
for i, (f, r, ns) in enumerate(WARM):
    L = (WARM[i+1][0] if i < 7 else 1130)-f
    for k in range(0, L, 20):
        if f+k >= 1090: break
        put(mus, fr(f+k), tri(hz(midi(r)+(7 if (k//20) % 2 and L > 20 else 0)), fr(15), .85, .08), .85); soft(f+k+10, ns, 9)
        if f+k >= 950: put(drm, fr(f+k), kick(.5), .7); put(drm, fr(f+k+10), snare(.2), .7)
        for h in (0, 6.67, 10, 16.67): f+k >= 890 and put(drm, fr(f+k+h), hat(.2 if h in (0, 10) else .12), .7, .25)
soft(1090, ('C4', 'E4', 'G4', 'B4'), 46); put(mus, fr(1090), tri(hz('C2'), fr(44), .8, .5), .9)
for f, n, d in ((860, 'C5', 9), (870, 'E5', 18), (895, 'D5', 8), (905, 'F5', 8), (915, 'E5', 8), (925, 'D5', 22), (950, 'E5', 9), (960, 'E5', 9), (970, 'D5', 6), (976.7, 'C5', 12), (990, 'A4', 16), (1010, 'C5', 9), (1020, 'D5', 9), (1030, 'F5', 9), (1040, 'E5', 9), (1050, 'D5', 9), (1060, 'B4', 9), (1070, 'C5', 18), (1090, 'E5', 9), (1100, 'G5', 9), (1110, 'C6', 26)):
    put(mus, fr(f), lp(pulse(hz(n), fr(d), .25, .5, vib=1, dec=.3, sus=.6, rel=.06), 5200), .85, .08)
    f >= 950 and put(mus, fr(f), bellc(midi(n)+12, .15, .6), .8, -.25)

# —— 효과음 ——
BL = [(620, .5), (330, .25), (215, .125), (390, .25), (740, .5)]
for e in EV:
    t, k = e['t'], e['type']; d = e.get('d', 0)/24
    if k == 'blip': f, du = BL[e['who']]; put(fx, t, pulse(f*(1+.05*rng.random()), .035, du, .32, dec=.02, sus=.2), .7)
    elif k == 'box': put(fx, t, pulse(sweep(300, 620, .07), .07, .5, .25), .6)
    elif k == 'chatter': put(fx, t, noise(.018, 6000, .28, .006), .5, .4); put(fx, t, pulse(1500, .012, .5, .12), .5, .4)
    elif k == 'drip': put(fx, t, tri(sweep(900, 1700, .07, 2), .07, .5), .75, .45)
    elif k == 'rattle': put(dry, t, noise(.05, 3200, .6, .02), .7, -.6)
    elif k == 'door': put(dry, t, noise(.22, 4200, .9, .07), .9, -.6); put(dry, t+.09, tri(sweep(150, 48, .2), .2, 1.2), .9, -.5)
    elif k == 'hop': put(fx, t, pulse(sweep(240, 640, .14), .14, .5, .32), .6)
    elif k in ('land', 'catch'): put(fx, t, tri(sweep(170, 60, .1), .1, .9), .8, -.3); put(fx, t, noise(.05, 3000, .35, .02), .7, -.3)
    elif k == 'versus': put(fx, t, noise(.35, 14000, .6, .16), .8)
    elif k in ('slam', 'strip'): put(dry, t, tri(sweep(220, 38, .28, .5), .28, 1.4), .95); put(dry, t, noise(.25, 7000, .8, .07), .8, 0 if k == 'slam' else (-.4, .4)[e['i']])
    elif k == 'sign': put(dry, t, tri(sweep(320, 90, .09), .09, 1.1), .9); put(dry, t, noise(.07, 2600, .7, .025), .8)
    elif k == 'hud': [put(fx, t+i*.05, pulse(hz(n), .06, .5, .28), .6) for i, n in enumerate(('A5', 'E6'))]
    elif k == 'charge': put(fx, t, pulse(sweep(160, 720, d, 1.6), d, .125, .3, dec=9), .6)
    elif k == 'jet': n = t_(d+.25); put(fx, t, bp(rng.standard_normal(len(n)), 900, 5200)*np.clip(n/.05, 0, 1)*np.clip((d+.25-n)/.25, 0, 1)*.3, .9, .2)
    elif k == 'hit': g = .55 if e.get('soft') else 1; pan = -.4 if e['who'] == 2 else .4; put(dry, t, noise(.18, 5200, .95*g, .06), .9, pan); put(dry, t, pulse(sweep(520, 70, .2, .6), .2, .25, .7*g), .8, pan); put(dry, t, tri(sweep(180, 40, .2, .5), .2, 1.1*g), .9)
    elif k == 'splash': [put(fx, t+.03*i, bp(noise(.16, 15000, .5, .06), 1500, 7000), .7, rng.uniform(-.5, .5)) for i in range(5)]
    elif k == 'hiss': n = t_(d); put(fx, t, hp(rng.standard_normal(len(n)), 4200)*np.clip(n/.03, 0, 1)*np.exp(-n/(d*.45))*np.clip((d-n)/.1, 0, 1)*.13, .8)
    elif k == 'spin': [put(fx, t+i/14, pulse(sweep(420, 700, .045), .045, .5, .3-.0*i), .6, float(np.interp(i/14, (0, .8, 1.1, 2.2), (-.4, .4, .6, -.4)))) for i in range(int(d*14))]
    elif k == 'crack': [put(dry, t+i*.022, noise(.03, 4200+900*i, .7, .012), .8, .4) for i in range(4)]
    elif k == 'crunch': [put(dry, t+i*.03, noise(.035, 3600+800*i, .6, .012), .8, -.4) for i in range(3)]
    elif k == 'bubble': put(fx, t, tri(sweep(420+50*e['i'], 900+60*e['i'], .09), .09, .5), .7, .3)
    elif k == 'popb': put(fx, t, pulse(sweep(1500, 500, .05), .05, .5, .4), .7, -.4); put(fx, t, noise(.03, 12000, .5, .01), .7, -.4)
    elif k == 'fire': n = t_(d+.3); y = lp(rng.standard_normal(len(n)), 1300)*(.7+.3*np.sign(np.sin(TAU*23*n)))*np.clip(n/.04, 0, 1)*np.clip((d+.3-n)/.3, 0, 1); put(fx, t, y*1.1, .95, -.05); put(fx, t, tri(sweep(70, 45, d), d, .7), .7)
    elif k == 'clash': g = .8+.05*e['i']; put(dry, t, noise(.22, 6500, g, .07), .9); put(dry, t, tri(sweep(260, 40, .22, .5), .22, 1.3*g), .95); put(dry, t, pulse(sweep(900+120*e['i'], 200, .12), .12, .25, .5), .7, (-.3, .3)[e['i'] % 2])
    elif k == 'glint': [put(fx, t+i*.03, bellc(n, .4, .5), .7, .2) for i, n in enumerate(('B6', 'E7'))]
    elif k == 'beam': n = t_(d); w = n/d; put(fx, t, (lp(rng.standard_normal(len(n)), 900)*.55*(.4+w)+bp(rng.standard_normal(len(n)), 2000, 6500)*.12*(.3+w))*np.clip(n/.1, 0, 1)*np.clip((d-n)/.02, 0, 1), .95); put(fx, t, tri(sweep(38, 58, d), d, 1.)*np.clip((.35+w), 0, 1), .8)
    elif k == 'white': put(fx, t, lp(noise(1.6, 9000, 1., .3), 3500), .9)
    elif k == 'deg': put(fx, t, pulse(660*2**(e['T']/24) if e['up'] else 330*2**(e['T']/24), .04, .5, .2), .55, .05)
    elif k == 'smile': [put(fx, t+i*.07, bellc(n, .3, .7), .7) for i, n in enumerate(('G5', 'C6'))]
    elif k == 'bath': put(fx, t, bp(noise(.7, 9000, .4, .25), 600, 3500), .7)
    elif k == 'plunge': p = (-1)**e['i']*.35; put(fx, t, tri(sweep(420+40*e['i'], 130, .13), .13, .8), .75, p); put(fx, t+.02, bp(noise(.35, 13000, .7, .1), 1200, 7000), .75, p)
n = t_(DUR); hum = lp(rng.standard_normal(len(n)), 300)*.012+hp(rng.standard_normal(len(n)), 5000)*.0007; dry[:len(hum)] += (hum*np.interp(n, (0, 4, 5, fr(770), fr(790), fr(840), fr(860), DUR), (1, 1, .2, .2, .9, .9, .3, .3)))[:, None]

def echo(b, d=.17, fb=.38, g=.24):                                      # 옛 게임기식 메아리: 되돌 때마다 어두워진다
    o = b.copy(); w = b.copy(); n = int(d*SR)
    for i in range(4): w = np.vstack([np.zeros((n, 2)), w[:-n]]); w = np.stack([lp(w[:, 1], 3600), lp(w[:, 0], 3600)], 1); o += w*g; w = w*fb
    return o
L = int(DUR*SR); m = (echo(mus)*.60+drm*.62+echo(fx, .125, .3, .14)*.72+dry*.72)[:L]
a, b = int(fr(668)*SR), int(fr(680)*SR); m[a:b] *= 0; m[a-240:a] *= np.linspace(1, 0, 240)[:, None]                                 # 부딪치기 직전 반 박은 완전한 무음
w = int(.45*SR); m[-w:] *= np.linspace(1, 0, w)[:, None]**1.4; m = np.tanh(m*1.15)/1.15; m /= max(1., np.abs(m).max()/.9)
os.makedirs(HERE+'/../out', exist_ok=True); sf.write(HERE+'/../out/mix.wav', m.astype('float32'), SR)
db = lambda x: 20*np.log10(np.sqrt((x**2).mean())+1e-9)
for a, c in ((0, 78), (78, 110), (110, 200), (200, 300), (300, 400), (400, 520), (520, 600), (600, 668), (668, 680), (680, 770), (785, 810), (812, 850), (850, 950), (950, 1070), (1070, 1130)): s = slice(int(fr(a)*SR), int(fr(c)*SR)); print(f'{a:5}-{c:5}  music {db(mus[s]*.6):6.1f}  drums {db(drm[s]*.62):6.1f}  fx {db((fx+dry)[s]*.72):6.1f}  mix {db(m[s]):6.1f}')
print('peak', round(float(np.abs(m).max()), 3))
