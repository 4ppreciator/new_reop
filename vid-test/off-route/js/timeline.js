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

  scene('brick', ({ say, m, w }) => {
    let e = say('a1', .3); m.look = w('a1', '목적지') - .12; m.cutB = up(e + .02, BEAT / 2); m.shadow = m.cutB - .5; m.grab = m.cutB + .06; m.pop = up(m.cutB + .45); m.a2 = m.pop + .22;
    e = say('a2', m.a2); m.cutC = up(e - .1); m.swing = m.cutC - .46; m.drop = fr(m.cutC + BEAT / 2); m.a3 = m.drop + .34; e = say('a3', m.a3); m.go = near(e - .1, BEAT / 2); m.a4 = up(m.go + .3, BEAT / 2);
    e = say('a4', m.a4); m.cutE = up(e + .1, BEAT / 2); m.a5 = m.cutE + .05; e = say('a5', m.a5); m.launch = up(e + .02, BEAT / 2); return m.launch + .62;
  });
  scene('spy', () => BAR * 3);
  scene('pixel', ({ say, m, w }) => {
    let e = say('c1', .62); e = say('c2', e + .22); e = say('c3', e + .16); e = say('c4', e + .16); m.sh = ['c2', 'c3', 'c4'].map((k, i) => near(w(k, ['공공', '본점', '고친'][i]) + .1, BEAT / 2));
    e = say('c5', e + .24); m.slam = up(e + .06); e = say('c6', m.slam + .85); e = say('c7', e + .28); m.dig = ['삼', '이', '일'].map(k => w('c7', k)); m.truck = up(e + .02);
    m.flash = m.truck + BEAT * 3; e = say('c8', m.flash + .5); return Math.max(e + .3, m.flash + 2.78);
  }, BEAT);
  scene('mid', ({ say, m, w }) => {
    let e = say('d1', .35); m.car = up(e + .6); e = say('d2', m.car + .12); m.gas = up(e + .1); e = say('d3', m.gas + .05); m.boil = up(e + .15, BEAT / 2); e = say('d4', m.boil + .05); m.stage = up(e + .3); e = say('d5', m.stage + .1); e = say('d6', e + .22); m.school = up(e + .3);
    e = say('d7', m.school + .1); m.teach = up(e + .25); e = say('d8', m.teach + .08); m.graph = up(e + .3); e = say('d9', m.graph + .1); m.iris = up(e + .12); return m.iris + BEAT * 2;
  });
  scene('hose', ({ say, m, w }) => {
    let e = say('e1', .55); m.chair = up(e + .2); e = say('e2', m.chair + .1); m.sign = up(e + .2); e = say('e3', m.sign + .02); m.storm = up(e + .1); e = say('e4', m.storm + .15); m.iris = up(e + .1); return m.iris + BEAT * 2;
  });
  scene('silk', ({ say, m, w }) => {
    let e = say('f1', .4); e = say('f2', e + .25); m.ok1 = w('f2', '없습') + .1; m.mt = up(e + .25); e = say('f3', m.mt + .3); e = say('f4', e + .3); m.ok2 = w('f4', '없습') + .1; return e + .5;
  });
  scene('quiz', ({ say, m, w }) => {
    let e = say('g1', .35); m.ask = w('g1', '정부'); m.roll = e + .1; m.x = up(e + .45); e = say('g2', m.x + .42); e = say('g3', e + .2); m.turn = up(e + .15, BEAT / 2); e = say('g4', m.turn + .08); return e + .45;
  });
  scene('xray', ({ say, m, w }) => {
    let e = say('h1', .4); m.stop = up(e + .15); e = say('h2', m.stop + .3); m.find = near(w('h2', '브레이크')); m.alarm = up(e + .3); e = say('h3', m.alarm + .1); return e + .45;
  });
  scene('pop', ({ say, m, w }) => {
    let e = say('i1', .4); m.a = up(e + .15); e = say('i2', m.a + .05); m.b = up(e + .2, BEAT / 2); e = say('i3', m.b + .05); m.c = up(e + .25, BEAT / 2); e = say('i4', m.c + .1); m.coin = up(e + .1); return m.coin + BEAT * 2;
  }, BEAT);
  scene('swiss', ({ say, m, w }) => {
    let e = say('j1', .3); m.two = w('j1', '둘은') - .05; m.zero = up(e + .5); e = say('j2', m.zero + .1); m.zeroHit = near(w('j2', '영'), BEAT / 4); m.cost = up(e + .4); e = say('j3', m.cost + .12); return e + 1.5;
  });
  scene('rewind', ({ say, m, w }) => {   // brake → silence → reverse montage (brick part B follows as its own scene)
    let e = say('k1', .25); m.k2 = e + .12; e = say('k2', m.k2); m.brake = near(e - .25, BEAT / 2); m.still = m.brake + .55; e = say('k3', m.still + .75); m.back = up(e + .1); return m.back + BEAT * 4;
  }, BEAT);
  scene('home', ({ say, m, w }) => {
    m.stop = .5; m.hop = .75; m.land = near(1.25); m.cut2 = up(1.65, BEAT / 2); let e = say('k4', m.cut2 + .15); m.k4 = m.cut2 + .15; m.l4 = e - m.k4; m.k5 = fr(e + .3); e = say('k5', m.k5); m.l5 = e - m.k5; m.k6 = up(e + .45); e = say('k6', m.k6); m.wide = up(e - .3); m.off = m.wide + 1.9; return m.wide + 2.2;
  });
  scene('end', () => BAR * 4);
  return { scenes, dur: clock };
}

// Local time at which a word (by its first characters) is spoken: ASR word stamps when available, otherwise by syllable position.
export function word(S, id, key) {
  const L = S.L[id], strip = s => s.replace(/[^가-힣A-Za-z0-9]/g, ''), W = L.words;
  if (W) { let acc = ''; const pos = []; for (const [w, a, b] of W) { const s = strip(w); for (let i = 0; i < s.length; i++) pos.push(a + (b - a) * i / s.length); acc += s; } const i = acc.indexOf(strip(key)); if (i >= 0) return L.t + pos[i]; }
  const full = strip(L.text), i = Math.max(0, full.indexOf(strip(key))); return L.t + (L.e - L.t) * i / full.length;
}
