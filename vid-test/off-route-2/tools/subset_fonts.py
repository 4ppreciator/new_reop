"""Keep only the glyphs the film uses: python tools/subset_fonts.py <folder with the full fonts>  → fonts/*.woff2"""
import sys, os, glob
from fontTools import subset
from fontTools.ttLib import TTFont
P = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); src = sys.argv[1]; T = ''.join(open(f, encoding='utf-8').read() for g in ('js/*.js', 'brick/*.js', '*.json', 'index.html') for f in glob.glob(f'{P}/{g}')); U = {ord(c) for c in T} | set(range(32, 127)) | {0xa0, 0xb7, 0x2013, 0x2014, 0x2018, 0x2019, 0x201c, 0x201d, 0x2026}
def rename(font, stem):   # the OFL lets a changed font carry its licence, but not a reserved name
    for r in font['name'].names:
        if r.nameID in (1, 3, 4, 6, 16, 18, 21, 25): r.string = f'OffRoute{stem}'
    if 'CFF ' in font:
        c = font['CFF '].cff; c.fontNames = [f'OffRoute{stem}']; [c.topDictIndex[0].rawDict.pop(k, None) for k in ('FullName', 'FamilyName')]
for f in sorted(glob.glob(src + '/*.woff2')):
    o = subset.Options(); o.flavor = 'woff2'; o.layout_features = ['*']; o.name_IDs = ['*']; o.notdef_outline = True; o.hinting = False; font = TTFont(f); s = subset.Subsetter(o); s.populate(unicodes=U); s.subset(font); rename(font, os.path.basename(f)[:-6]); q = f'{P}/fonts/{os.path.basename(f)}'; subset.save_font(font, q, o); print(os.path.basename(f), os.path.getsize(f) // 1024, '→', os.path.getsize(q) // 1024, 'KB')
