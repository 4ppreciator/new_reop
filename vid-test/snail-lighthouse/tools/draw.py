"""Draws the snail's three sprites: 68x56 transparent PNGs, one pixel = one dot = one brick.  python draw.py"""
import os, math
from PIL import Image
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'sprites')
PAL = dict(T='#22a699', t='#157a78', L='#7fdcc4', C='#fbe3b5', E='#fdfdfb', K='#1b2730', P='#f58aa0',      # body, eyes, cheek
           R='#d8232a', r='#a3141f', W='#f4f4f1', w='#c3cad1', N='#24407f', Y='#ffc928')                     # house
class Grid:
    def __init__(s, w, h): s.w, s.h, s.g = w, h, {}
    def put(s, x, y, k):
        if 0 <= x < s.w and 0 <= y < s.h: s.g[x, y] = k
    def rect(s, x0, y0, x1, y1, k): [s.put(x, y, k) for y in range(y0, y1 + 1) for x in range(x0, x1 + 1)]
    def rows(s, x, y, art): [s.put(x + i, y + j, k) for j, l in enumerate(art) for i, k in enumerate(l) if k != '.']
    def save(s, name):
        im = Image.new('RGBA', (68, 56)); ox, oy = (68 - s.w) // 2, 54 - s.h
        for (x, y), k in s.g.items(): im.putpixel((ox + x, oy + y), tuple(int(PAL[k][i:i + 2], 16) for i in (1, 3, 5)) + (255,))
        im.save(os.path.join(OUT, name)); print(name, len(s.g), 'dots')
def body(g, neck, top, tail):
    """neck = width of the head, top = its first row, tail = last column of the foot"""
    b = g.h - 1
    g.rect(1, top + 1, neck, b, 'T'); g.rect(2, top, neck - 1, top, 'T'); g.rect(1, b - 2, tail - 3, b, 'T'); g.rect(tail - 3, b - 1, tail - 1, b, 'T'); g.put(tail, b, 'T')
    g.rect(neck, top + 2, neck, b - 3, 't'); g.rect(2, b, tail, b, 't'); g.rect(1, b - 3, 2, b - 1, 'C'); g.rect(1, b, 1, b, 'C')
    g.rect(2, top, 3, top, 'L'); g.put(1, top + 1, 'L')
    for x in (1, neck - 2):                                                                                 # eye stalks
        g.rect(x + 1, top - 2, x + 1, top - 1, 'T'); g.rows(x, top - 5, ['EEE', 'KKE', 'KKE'])
    m = top + 3; g.rows(1, m, ['P' + '.' * (neck - 3) + 'P']); g.rows((neck - 3) // 2, m, ['K..K', '.KK.'])
# 1: a round shell with a spiral
g = Grid(21, 16); body(g, 7, 6, 20)
g.rows(8, 2, ['...RRRRR...', '..RRRRRRRr.', '.RRWWWWWRRr', '.RWWRRRWWRr', '.RWRRWRRWRr', '.RWRRWWWWRr', '.RWWRRRRRRr', '.RRWWWWWRrr', '..RRRRRRrr.', '...RRRrrr..', '....rrrr...'])
g.save('snail-1-shell.png')
# 2: a cottage
g = Grid(27, 26); body(g, 8, 13, 26)
for i in range(9): g.rect(17 - i, 4 + i, 18 + i, 4 + i, 'R'); g.put(18 + i, 4 + i, 'r')
g.rect(21, 3, 22, 7, 'W'); g.put(22, 3, 'w'); g.rect(22, 4, 22, 7, 'w'); g.rect(20, 2, 23, 2, 'r')
g.rect(11, 13, 24, 22, 'W'); g.rect(24, 13, 24, 22, 'w'); g.rect(11, 13, 24, 13, 'r')
g.rect(13, 15, 16, 18, 'N'); g.rows(14, 16, ['YY', 'YY']); g.rect(19, 16, 22, 22, 'N'); g.put(21, 19, 'Y'); g.rect(10, 12, 25, 12, 'R'); g.put(25, 12, 'r')
g.save('snail-2-cottage.png')
# 3: a lighthouse
g = Grid(32, 41); body(g, 10, 26, 31)
C = 20.5
for y in range(13, 38):
    hw = 4 + (y - 13) * 3.5 / 24; x0, x1 = math.ceil(C - hw), math.floor(C + hw); red = ((y - 13) // 5) % 2 == 0
    for x in range(x0, x1 + 1): g.put(x, y, ('R' if red else 'W') if x < x1 - 1 else ('r' if red else 'w'))
g.rect(14, 11, 27, 12, 'N'); [g.put(x, 10, 'N') for x in range(14, 28, 3)] ; g.put(27, 10, 'N')
g.rect(17, 5, 24, 10, 'Y'); g.rect(17, 5, 17, 10, 'N'); g.rect(24, 5, 24, 10, 'N')
g.rect(15, 4, 26, 4, 'R'); g.put(26, 4, 'r'); g.rect(17, 3, 24, 3, 'R'); g.put(24, 3, 'r'); g.rect(18, 2, 23, 2, 'R'); g.put(23, 2, 'r'); g.rect(20, 0, 21, 1, 'N')
for y in (20, 28): g.rect(19, y, 20, y + 2, 'N'); g.put(19, y + 1, 'Y'); g.put(20, y + 1, 'Y')
g.rect(19, 33, 22, 37, 'N'); g.put(21, 35, 'Y')
g.save('snail-3-lighthouse.png')
