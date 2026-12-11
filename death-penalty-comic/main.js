// 서명하시겠습니까 (comic history cut) · entry
const qs = new URLSearchParams(location.search);
const cv = document.getElementById('cv'), g = cv.getContext('2d');
await Promise.all([['400', 'Jua'], ['400', '"Gowun Dodum"'], ['800', '"Nanum Myeongjo"'], ['400', '"Old Standard TT"'], ['700', '"Old Standard TT"']].map(([w, f]) => document.fonts.load(`${w} 40px ${f}`, '가나다서명 0123456789')));
const m = await import('./film.js');
await m.init(qs);
const FROM = parseFloat(qs.get('from') || '0'), TO = parseFloat(qs.get('to') || '0');
window.DUR = (TO || m.DUR) - FROM;
window.EV = m.EV.filter(e => e.t >= FROM && (!TO || e.t < TO)).map(e => ({ ...e, t: e.t - FROM }));
window.render = t => m.render(g, t + FROM);
window.READY = true;
