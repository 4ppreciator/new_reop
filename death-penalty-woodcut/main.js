// 서명하시겠습니까 (woodcut cut) · entry
const qs = new URLSearchParams(location.search);
const cv = document.getElementById('cv'), g = cv.getContext('2d');
await Promise.all([document.fonts.load('400 40px "Song Myung"', '가나다서명'), document.fonts.load('700 40px "Nanum Myeongjo"', '가나다서명'), document.fonts.load('800 40px "Nanum Myeongjo"', '가나다')]);
const m = await import('./film.js');
await m.init(qs); await m.ready();
const FROM = parseFloat(qs.get('from') || '0'), TO = parseFloat(qs.get('to') || '0');
window.DUR = (TO || m.DUR) - FROM;
window.EV = m.EV.filter(e => e.t >= FROM && (!TO || e.t < TO)).map(e => ({ ...e, t: e.t - FROM }));
window.render = t => m.render(g, t + FROM);
window.READY = true;
