"""python tools/labels.py out.png : 비교 영상의 바탕과 이름표"""
import sys
from pathlib import Path
sys.path[:0] = [str(Path(__file__).parent.parent / p) for p in ("films", "shared")]
from common import *
sf = skia.Surface(1920, 1080); c = sf.getCanvas(); c.clear(col((13, 13, 15)))
for x, k, t in ((90, "A", "먹"), (690, "B", "네온 밤거리"), (1290, "C", "스위스 그래픽")):
    w = text(c, k, x, 70, "K", 48, paint((255, 76, 56))); text(c, t, x + w + 16, 70, "B", 44, paint((255, 255, 255)))
    c.drawRect(skia.Rect.MakeXYWH(x - 2, 98, 544, 964), paint((58, 58, 64)))     # 화면 테두리(영상이 안쪽을 덮어 2픽셀만 남는다)
sf.makeImageSnapshot().save(sys.argv[1], skia.kPNG)
