"""Outlines of the letters that stand on the stage as thick plastic pieces: python tools/letters.py <GothicBk.woff2> → brick/letters.json (three.js typeface format)."""
import sys, os, json
from fontTools.ttLib import TTFont
from fontTools.pens.basePen import BasePen
CHARS = '0123456789왜?이탈없음어디로누가₩'
class Pen(BasePen):
    def __init__(s, gs): super().__init__(gs); s.o = []
    def _moveTo(s, p): s.o += ['m', *p]
    def _lineTo(s, p): s.o += ['l', *p]
    def _qCurveToOne(s, c, p): s.o += ['q', *p, *c]
    def _curveToOne(s, a, b, p): s.o += ['b', *p, *a, *b]
f = TTFont(sys.argv[1]); gs, cm, hm = f.getGlyphSet(), f.getBestCmap(), f['hmtx']; out = {}
for c in CHARS:
    n = cm[ord(c)]; p = Pen(gs); gs[n].draw(p); num = [v for v in p.o if not isinstance(v, str)]; out[c] = dict(ha=hm[n][0], o=' '.join(str(round(v)) if not isinstance(v, str) else v for v in p.o)); print(c, hm[n][0], 'y', min(num[1::2]), max(num[1::2]))
json.dump(dict(glyphs=out, familyName='OffRouteGothicBk', resolution=f['head'].unitsPerEm, boundingBox=dict(yMin=f['head'].yMin, yMax=f['head'].yMax), underlineThickness=50), open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'brick', 'letters.json'), 'w'), ensure_ascii=False, separators=(',', ':'))
