"""Find the brass split-pin dots on every cut part (sheet px, 1x) to read joint pivots."""
import json, numpy as np
from PIL import Image
from scipy import ndimage as ndi
idx = json.load(open('parts/index.json'))
out = {}
for sh, d in idx.items():
    UP = d['scale']
    for p in d['parts']:
        a = np.asarray(Image.open(f"parts/{sh}_{p['id']}.png").convert('RGBA')).astype(float)
        r, g, b, al = a[..., 0], a[..., 1], a[..., 2], a[..., 3]
        brass = (r > 150) & (g > 110) & (b < 110) & (r - b > 70) & (g - b > 45) & (r - g < 70) & (r-g > 5) & (al > 200)
        brass = ndi.binary_opening(brass, iterations=1)
        lab, n = ndi.label(brass)
        pins = []
        for i, sl in enumerate(ndi.find_objects(lab)):
            m = lab[sl] == i + 1; area = m.sum()
            if area < 60: continue
            h, w = m.shape
            if max(h, w) > 3 * min(h, w) or max(h, w) > 70: continue
            cy, cx = ndi.center_of_mass(m)
            pins.append([round((p['x'] + sl[1].start + cx) / UP, 1), round((p['y'] + sl[0].start + cy) / UP, 1), int(area)])
        ys, xs = np.nonzero(al > 128)
        bb = [round((p['x'] + xs.min()) / UP), round((p['y'] + ys.min()) / UP), round((p['x'] + xs.max()) / UP), round((p['y'] + ys.max()) / UP)]
        out[f"{sh}_{p['id']}"] = {'bbox': bb, 'pins': pins}
        print(sh, p['id'], bb, pins)
json.dump(out, open('parts/pins.json', 'w'), indent=0)
