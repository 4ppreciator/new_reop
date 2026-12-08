"""Fetch the fonts, subset to the characters the film uses, from the Google Fonts CSS API (OFL).
   python3 tools/fonts.py   (from the project folder)"""
import os, re, json, urllib.request, urllib.parse
D = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
txt = open(os.path.join(D, 'film.js'), encoding='utf-8').read() + ''.join(l['text'] for l in json.load(open(os.path.join(D, 'lines.json'), encoding='utf-8')))
ko = ''.join(sorted(set(ch for ch in txt if ord(ch) > 0x2E7F))) + '0123456789.,:%·?!— '
def get(fam, w, text, out):
    url = f'https://fonts.googleapis.com/css2?family={fam}:wght@{w}&text=' + urllib.parse.quote(text)
    css = urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': 'curl/8'})).read().decode()
    src = re.search(r'url\((https://[^)]+)\)', css).group(1)
    open(os.path.join(D, 'fonts', out), 'wb').write(urllib.request.urlopen(src).read())
for w in (500, 700): get('Noto+Serif+KR', w, ko, f'NotoSerifKR-{w}.ttf')
for w in (500, 600): get('Newsreader', w, '0123456789%.,: ', f'Newsreader-{w}.ttf')
print(len(ko), 'characters')
