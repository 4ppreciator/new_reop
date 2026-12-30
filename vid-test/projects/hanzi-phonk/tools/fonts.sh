#!/bin/sh
# 오픈 라이선스(OFL) 글꼴을 fonts/ 로 내려받고, 쓰는 글자만 남긴 고정 굵기 파일을 만든다.
set -e; cd "$(dirname "$0")/.."; mkdir -p fonts; cd fonts
P=https://cdn.jsdelivr.net/npm/pretendard@1.3.9/dist/public/static; G=https://raw.githubusercontent.com/google/fonts/main/ofl
get() { [ -s "$1" ] || curl -sSfL -m 180 -o "$1" "$2"; }
for w in Black Bold Medium Thin; do get "Pretendard-$w.otf" "$P/Pretendard-$w.otf"; done
get NotoSansSC-VF.ttf "$G/notosanssc/NotoSansSC%5Bwght%5D.ttf"
get EastSeaDokdo-Regular.ttf "$G/eastseadokdo/EastSeaDokdo-Regular.ttf"
get NanumBrushScript-Regular.ttf "$G/nanumbrushscript/NanumBrushScript-Regular.ttf"
get YeonSung-Regular.ttf "$G/yeonsung/YeonSung-Regular.ttf"
get SongMyung-Regular.ttf "$G/songmyung/SongMyung-Regular.ttf"
python - <<'PY'
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer
from fontTools import subset
C = "车車轮转辆仑专两汽火上扯撤人出门東东！!?chēéěè0123456789"
for w, n in ((900, "Black"), (700, "Bold"), (100, "Thin")):
    f = TTFont("NotoSansSC-VF.ttf"); o = subset.Options(); o.layout_features = []; o.name_IDs = ["*"]
    s = subset.Subsetter(o); s.populate(text=C); s.subset(f); instancer.instantiateVariableFont(f, {"wght": w}).save(f"NSC-{n}.ttf")
PY
