"""Subset the film's fonts from Google Fonts to the characters actually used."""
import re, json, urllib.request, urllib.parse, ssl, pathlib
ctx = ssl.create_default_context(cafile='/root/.ccr/ca-bundle.crt')
src = ''.join(pathlib.Path(f).read_text() for f in ['lines.json', 'cards.js', 'cards2.js', 'cards3.js', 'engine.js', 'index.html'])
chars = sorted(set(c for c in src if ord(c) > 32) | set(' 0123456789%.,·→≠≈?!'))
print(len(chars), 'chars')
FAM = [('Noto Serif KR', [900]), ('Noto Sans KR', [700, 900]), ('Black Han Sans', [400]), ('JetBrains Mono', [800])]
UA = {'User-Agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Safari/537.36'}
css = []
def get(url):
    return urllib.request.urlopen(urllib.request.Request(url, headers=UA), context=ctx, timeout=60).read()
for fam, ws in FAM:
    for w in ws:
        for ci in range(0, len(chars), 250):
            chunk = ''.join(chars[ci:ci + 250])
            q = urllib.parse.urlencode({'family': f'{fam}:wght@{w}', 'text': chunk, 'display': 'block'})
            try:
                c = get('https://fonts.googleapis.com/css2?' + q).decode()
            except Exception as e:
                print('skip', fam, w, ci, e); continue
            url = re.search(r'url\((https://[^)]+)\)', c).group(1)
            fn = f"{fam.replace(' ', '')}-{w}-{ci // 250}.woff2"
            try:
                pathlib.Path('fonts', fn).write_bytes(get(url))
            except Exception as e:
                print('FAIL dl', fn, url[:120], e); continue
            ur = ','.join(f'U+{ord(ch):X}' for ch in chunk)
            css.append(f"@font-face{{font-family:'{fam}';font-weight:{w};font-style:normal;font-display:block;src:url({fn}) format('woff2');unicode-range:{ur};}}")
            print(fn)
pathlib.Path('fonts/fonts.css').write_text('\n'.join(css) + '\n')
