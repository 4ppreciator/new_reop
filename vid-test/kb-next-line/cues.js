// Every action that makes a sound, on the picture's clock. The page exposes the list as window.EV, the foley reads it from events.json.
// Printed lines are not here: tools/dump_timeline.mjs writes their strikes column by column from the glyphs themselves.
import { SEC, K, at } from './timeline.js';
const E = [], e = (t, type, o = {}) => E.push({ t: +t.toFixed(4), type, ...o }), S = (id, b) => at(id, b);

// S0 · cover
e(0, 'slam'); e(.78, 'paperslide', { d: .34 }); e(2.40, 'headstop'); e(3.15, 'carriage', { d: .65 }); e(3.22, 'ratchet', { n: 8, d: .42 }); e(6.96, 'headstop'); e(7.0, 'carriage', { d: .3, away: 1 });
e(9.80, 'carriage', { d: .24, in: 1 }); e(10.68, 'carriage', { d: .4, away: 1 }); e(10.45, 'dive', { d: 1.51 }); e(11.96, 'plunge');
// S1 · woodcut
e(K.s1cut, 'crack'); for (let i = 0; i < 13; i++) e(12.62 + i * .2917 + (i * 7 % 5) * .021, 'gouge', { k: i, d: .16 + (i * 5 % 4) * .035, pan: ((i * 11) % 9 - 4) / 7 });
for (let i = 0; i < 4; i++) e(14.52 + i * .4, 'gouge', { k: 20 + i, d: .30, pan: -.1 + i * .07, deep: 1 });
e(16.40, 'hinge', { d: .62 }); e(K.door, 'door'); for (let i = 0; i < 12; i++) e(17.62 + i * .165 + (i * 3 % 4) * .018, 'snowstep', { k: i, pan: ((i * 5) % 7 - 3) / 4.5 });
e(K.plate2, 'plate'); e(20.6, 'baren', { d: 1.2 }); e(21.62, 'presscreak', { d: .38 }); e(K.gold, 'press');
// S2 · crayon
e(24.17, 'feed', { d: .33 }); for (let i = 0; i < 12; i++) e(24.5 + i * .2 + (i * 3 % 5) * .013, 'scribble', { k: i, d: .15 + (i % 3) * .05, pan: ((i * 7) % 9 - 4) / 6 });
K.coins.forEach((t, i) => { e(t - .34, 'cointoss', { k: i, d: .34 }); e(t, 'coinpig', { k: i }); e(t + .03, 'inflate', { k: i, d: .34 }); });
for (let i = 0; i < 7; i++) e(29.55 + i * .1208, 'patter', { k: i, pan: -.2 + i * .1 }); e(K.s2b, 'stuck'); e(30.54, 'strain', { d: .62, k: 0 }); e(K.push2, 'strain', { d: .72, k: 1 }); e(K.pop, 'pop'); e(32.02, 'spill'); e(32.2, 'flutter', { d: .53 }); e(K.book, 'catch');
// S3 · cel
e(34.02, 'glint'); e(35.95, 'sweep', { d: .55 }); for (let i = 0; i < 10; i++) e(K.wide88 + i * .5, 'windows', { k: i }); e(K.train - .55, 'train', { d: 3.85 }); e(S('S3', 13), 'envelope'); e(41.17, 'feed', { d: .33 });
// S4 · blueprint
for (let i = 0; i < 15; i++) e(41.56 + i * .158 + (i * 5 % 3) * .02, 'pen', { k: i, d: .10 + (i * 3 % 4) * .045, pan: ((i * 5) % 11 - 5) / 7 });
K.rooms.forEach((t, i) => e(t, 'room', { k: i })); e(K.walls, 'walls', { d: 1.5 }); e(S('S4', 8), 'roll', { d: K.zero - S('S4', 8) }); e(K.zero, 'zero'); e(K.lamp, 'lamp'); e(50.2, 'pennote', { d: .75 }); e(53.18, 'stamplift', { d: .3 }); e(K.stamp, 'stamp');
// S5 · bauhaus
e(55.5, 'disc'); e(56.0, 'rolldisc', { d: .5 }); e(56.5, 'lock'); e(56.62, 'label', { k: 0, pan: -.2 }); e(56.74, 'label', { k: 1, pan: .25 }); e(61.02, 'windback', { d: .24 }); e(61.26, 'rush', { d: .24 }); e(K.clash, 'clash'); e(61.68, 'slide', { d: .42 }); e(61.92, 'banner', { pan: .35 }); e(K.thud, 'topple', { pan: -.6 }); e(K.thud + .03, 'slide', { d: .39, pan: -.7 }); e(62.1, 'count', { d: .4 }); e(K.spin, 'coinspin', { d: .62 }); e(K.clear, 'banner', { pan: .35, v: -4 }); e(65.2, 'mosaic', { d: .3 });
// S6 · pixel
e(65.917, 'coinup'); [67.167, 67.583, 68.0].forEach((t, i) => { e(t, 'hop', { k: i }); e(t + .3, 'land8', { k: i }); }); for (let i = 0; i < 7; i++) e(65.56 + i * .2, 'step8', { k: i }); e(K.jump, 'jump'); e(K.inside, 'warp'); e(69.19, 'land8', { k: 3 }); e(K.learned, 'learned'); for (let i = 0; i < 16; i++) e(K.learned + i * .046, 'blip', { k: i });
e(S('S6', 12) - .12, 'window8'); for (let i = 0; i < 6; i++) e(S('S6', 13) + i * SEC.S6.spb * .5, 'tick8', { k: i }); [73.233, 73.383, 73.533, 73.683].forEach((t, i) => e(t, 'block', { k: i }));
// S7 · brick, glass, neon, page
const br = (n, t0, dt, row) => { for (let i = 0; i < n; i++) e(t0 + i * dt, 'brick', { row, k: i, n }); }; br(4, 74.1667, .0833, 0); br(4, 74.5, .0833, 1); br(6, 74.8333, .0556, 2); br(3, 75.0, .0556, 3); br(6, 75.1667, .0556, 4); e(75.5, 'roof'); e(75.8333, 'figure'); e(76.24, 'glassin', { d: .26 });
e(76.867, 'sealdown', { d: .3 }); e(77.1667, 'seal'); [0, .1667, .3333, .6667, 1].forEach((d, i) => e(77.1667 + d, 'glassring', { k: i })); e(77.967, 'seallift', { d: .8 });
e(K.neon - .04, 'neonon'); [79.1667, 79.3333, 79.5, 79.6667, 79.8333, 80, 80.1667, 80.3333].forEach((t, i) => e(t, 'clockstep', { k: i })); [80.45, 80.62, 80.8333, 81.0].forEach((t, i) => e(t, 'flicker', { k: i })); e(81.1667, 'neonbang');
e(K.page, 'pagein'); e(K.jam, 'jam'); e(K.jam, 'humdie', { d: 1.4 }); for (const d of [0, .125, .21, .375, .5, .71]) e(K.jam + d, 'lampflicker', {});
// S8 · drawer
e(86.333, 'days', { d: 2.2 }); e(88.6, 'drawer', { d: 1.6 }); e(K.dark, 'shut');
// S9 · fireflies
e(K.ember, 'ember'); K.dots.forEach((t, i) => e(t, 'dot9', { k: i })); e(K.pull, 'pull', { d: 1.77 }); e(96.62, 'sparks', { d: 1.1 }); e(K.flash, 'flash'); e(101.48, 'gather', { d: 1.72 }); e(104.52, 'swell', { k: 0 }); e(106.18, 'swell', { k: 1 });
// S10 · next line
e(K.land, 'paperwave', { d: .46 }); e(107.88, 'pullback', { d: 1.82 }); e(111.7, 'travel', { d: 1.35 }); for (let i = 0; i < 11; i++) e(K.blank + i * SEC.S10.spb, 'cursor', { k: i });
e(116.50, 'headin', { d: .17 }); for (let i = 0; i < 5; i++) e(116.6667 + i / 6, 'pass', { k: i }); e(K.title, 'title'); e(K.title, 'carriage', { d: .45, away: 1 }); e(121.62, 'lampdown', { d: .8 });
export const EV = E.sort((a, b) => a.t - b.t);
