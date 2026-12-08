const Q = new URLSearchParams(location.search);
const cv = document.getElementById('c'), g = cv.getContext('2d');
const film = await import('./film.js');
const KO = film.VO_TEXT.join('') + '데이터밤밥값먼저고객앞명한번더안부끝까지중오지라퍼가족장';
await Promise.all([
  document.fonts.load('500 40px NotoSerifKR', KO), document.fonts.load('700 40px NotoSerifKR', KO),
  document.fonts.load('500 40px Newsreader', '0123456789'), document.fonts.load('600 40px Newsreader', '0123456789'),
]);
window.DUR = film.DUR; window.SHOTS = film.S; window.EV = film.events(); window.TEXTS = film.texts;
window.render = t => { g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; film.render(g, t, Q); };
window.READY = true;
