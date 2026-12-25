// One timeline for picture, voice and score. Pure function: used by the page (film.js) and by tools/timeline.mjs (mix, subtitles, brick times).
// 144 BPM at 24 fps: a beat is 10 frames, a bar 40 frames. Every scene is a whole number of beats, almost always an even one.
export const FPS = 24, BEAT = 10 / FPS, BAR = 40 / FPS;
const fr = t => Math.round(t * FPS) / FPS;
export const up = (t, u = BEAT) => fr(Math.ceil(t / u - 1e-3) * u), near = (t, u = BEAT) => fr(Math.round(t / u) * u);
const syl = s => [...s].filter(c => /[가-힣]/.test(c)).length;

export function build(lines, meta = {}) {
  const T = Object.fromEntries(lines.map(l => [l[0], l]));
  const D = id => meta[id]?.dur ?? syl(T[id][2]) / 6.7 + .12;
  const scenes = []; let clock = 0;
  const scene = (name, fn, unit = BEAT * 2) => {
    const S = { name, t0: clock, L: {}, m: {} };
    const say = (id, t) => { t = fr(t); S.L[id] = { id, who: T[id][1], text: T[id][2], t, e: t + D(id), words: meta[id]?.words || null }; return S.L[id].e; };
    S.len = up(fn({ say, m: S.m, L: S.L, D, w: (id, k) => word(S, id, k) }), unit); scenes.push(S); clock = fr(clock + S.len);
  };

  scene('open', ({ say, m, w }) => {   // the desk: the bank is plucked out of Seoul
    let e = say('a1', .3); m.look = w('a1', '목적지') - .12; m.cutB = up(e + .02, BEAT / 2); m.shadow = m.cutB - .5; m.grab = m.cutB + .06; m.pop = up(m.cutB + .45); m.a2 = m.pop + .22;
    e = say('a2', m.a2); m.cutC = up(e - .1); m.swing = m.cutC - .46; m.drop = fr(m.cutC + BEAT / 2); m.a3 = m.drop + .34; e = say('a3', m.a3); m.go = near(e - .1, BEAT / 2); m.a4 = up(m.go + .3, BEAT / 2);
    e = say('a4', m.a4); m.cutE = up(e + .1, BEAT / 2); m.a5 = m.cutE + .05; e = say('a5', m.a5); m.launch = up(e + .02, BEAT / 2); return m.launch + .8;
  });
  scene('title', ({ m }) => {          // nine letter bricks drop beside the road; two of them leave the line
    m.let = BEAT; m.jump = BEAT * 4; m.thud = BEAT * 5; m.square = m.sub = BEAT * 6; return BEAT * 13;          // two bars from the hit to the next downbeat
  }, BEAT);
  scene('wall', ({ say, m, w }) => {   // three reasons stacked across the road, one pulled out
    let e = say('c1', .62); e = say('c2', e + .22); e = say('c3', e + .16); e = say('c4', e + .16); m.sh = ['c2', 'c3', 'c4'].map((k, i) => near(w(k, ['공공', '본점', '고친'][i]) + .1, BEAT / 2));
    e = say('c5', e + .24); m.pull = near(w('c5', '바꾸면'), BEAT / 2); e = say('c6', up(e + .1, BEAT / 2)); e = say('c7', e + .24); m.dig = ['삼', '이', '일'].map(k => w('c7', k)); m.go = up(e - .05, BEAT / 2);
    m.crash = m.go + BEAT; m.flash = m.crash + BEAT / 2; m.paper = m.flash + BEAT; e = say('c8', m.flash + .5); return Math.max(e + .3, m.flash + 3.75);
  }, BEAT);
  scene('lesson', ({ say, m, w }) => { // driving school: why a second brake
    let e = say('d1', .4); m.why = near(w('d1', '왜'), BEAT / 2); m.car = up(e + .25); e = say('d2', m.car + .12); m.eco = w('d2', '자동차'); m.pol = w('d2', '정치'); m.acc = near(w('d2', '액셀'), BEAT / 2); m.vote = near(w('d2', '선거'), BEAT / 2);
    m.gas = up(e + .05); e = say('d3', m.gas + .05); m.boil = up(e + .1, BEAT / 2); e = say('d4', m.boil + .05); m.hot = near(w('d4', '물가'), BEAT / 2); m.stage = up(e + .25); e = say('d5', m.stage + .1); m.turnaway = near(e + .2, BEAT / 2); e = say('d6', m.turnaway + .04); m.school = up(e + .3);
    e = say('d7', m.school + .1); m.put = near(w('d7', '브레이크') + .1, BEAT / 2); m.roof = near(w('d7', '도로연수'), BEAT / 2); m.teach = up(e + .2); e = say('d8', m.teach + .08); m.stomp = near(w('d8', '강사') + .3, BEAT / 2); m.indep = near(w('d8', '독립된'), BEAT / 2); m.graph = up(e + .3); e = say('d9', m.graph + .1); m.tilt = near(w('d9', '독립적'), BEAT / 2); m.low = near(w('d9', '낮았'), BEAT / 2); return e + .45;
  });
  scene('past', ({ say, m, w }) => {   // 1950 → 1997
    let e = say('e1', .35); m.born = near(w('e1', '태어'), BEAT / 2); m.chair = up(e + .15); e = say('e2', m.chair + .08); m.sit = near(w('e2', '재무부') + .1, BEAT / 2); m.sign = up(e + .1); e = say('e3', m.sign + .05); m.flip = near(w('e3', '재무부'), BEAT / 2); m.storm = up(e + .15); e = say('e4', m.storm + .1); m.blow = near(w('e4', '외환'), BEAT / 2); m.y97 = near(w('e4', '천구백'), BEAT / 2); return e + .5 + BEAT * 2;
  });
  scene('turn', ({ say, m, w }) => {   // a roundabout with three exits
    let e = say('f1', .35); e = say('f2', e + .2); m.ok1 = near(w('f2', '없습'), BEAT / 2); m.r1 = up(e + .1); e = say('f3', m.r1 + .3); e = say('f4', e + .22); m.ok2 = near(w('f4', '없습'), BEAT / 2); m.r2 = up(e + .1);
    e = say('g1', m.r2 + .3); m.x = up(e + .1); e = say('g2', m.x + .12); e = say('g3', e + .15); m.tab = up(e + .1, BEAT / 2); e = say('g4', m.tab + .08); m.where = near(w('g4', '가느냐') + .3, BEAT / 2); m.who = near(w('g4', '누가'), BEAT / 2); return e + .45;
  });
  scene('load', ({ say, m, w }) => {   // weigh station
    let e = say('h1', .4); m.it = ['책상', '서류', '동전'].map(k => near(w('h1', k), BEAT / 4)); m.scan = up(e + .1); e = say('h2', m.scan + BEAT); m.find = near(w('h2', '브레이크'), BEAT / 2); m.alarm = up(e + .25); e = say('h3', m.alarm + .1); m.out = near(w('h3', '실려'), BEAT / 2); return e + .45;
  });
  scene('eyes', ({ say, m, w }) => {   // lookers-on (an assumption, and labelled so)
    let e = say('i1', .4); m.a = up(e + .1); e = say('i2', m.a + .05); m.b = up(e + .15, BEAT / 2); e = say('i3', m.b + .05); m.press = near(w('i3', '시키면') + .1, BEAT / 2); m.c = up(e + .2, BEAT / 2); e = say('i4', m.c + .1); m.coin = up(e + .05); return m.coin + BEAT * 3;
  }, BEAT);
  scene('count', ({ say, m, w }) => {  // toll gate: 38, 0, 1조
    let e = say('j1', .35); m.n36 = near(w('j1', '서른여섯'), BEAT / 2); m.n2 = near(w('j1', '둘은') + .1, BEAT / 2); m.zero = up(e + .3); e = say('j2', m.zero + .1); m.hit = near(w('j2', '영'), BEAT / 2); m.cost = up(e + .55); e = say('j3', m.cost + .9); m.won = near(w('j3', '일조') + .1, BEAT / 2); return e + 1.5 + BEAT * 2;
  });
  scene('brake', ({ say, m, w }) => {  // the bank stops the truck itself; silence; everything runs back
    let e = say('k1', .3); m.k2 = e + .12; e = say('k2', m.k2); m.stomp = near(e - .3, BEAT / 2); m.stop = m.stomp + BEAT; m.tick = m.stop + .62; e = say('k3', m.stop + 1.0); m.flip = near(w('k3', '다시'), BEAT / 2); m.back = up(e + .1 + BEAT); return m.back + BEAT * 6;
  }, BEAT);
  scene('home', ({ say, m, w }) => {
    m.stop = .5; m.hop = .75; m.land = near(1.25); m.cut2 = up(1.65, BEAT / 2); let e = say('k4', m.cut2 + .15); m.k4 = m.cut2 + .15; m.l4 = e - m.k4; m.k5 = fr(e + .3); e = say('k5', m.k5); m.l5 = e - m.k5; m.k6 = up(e + .45); e = say('k6', m.k6); m.wide = up(e - .3); m.off = m.wide + 1.9; return m.wide + 2.2;
  });
  scene('end', ({ m }) => { m.l1 = BEAT; m.l2 = BEAT * 3; m.dot = BEAT * 5; m.src = BEAT * 7; return BAR * 4; });
  return { scenes, dur: clock };
}

// Local time at which a word (by its first characters) is spoken: ASR word stamps when available, otherwise by syllable position.
export function word(S, id, key) {
  const L = S.L[id], strip = s => s.replace(/[^가-힣A-Za-z0-9]/g, ''), W = L.words;
  if (W) { let acc = ''; const pos = []; for (const [w, a, b] of W) { const s = strip(w); for (let i = 0; i < s.length; i++) pos.push(a + (b - a) * i / s.length); acc += s; } const i = acc.indexOf(strip(key)); if (i >= 0) return L.t + pos[i]; }
  const full = strip(L.text), i = Math.max(0, full.indexOf(strip(key))); return L.t + (L.e - L.t) * i / full.length;
}
