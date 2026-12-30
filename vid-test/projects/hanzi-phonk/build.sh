#!/bin/bash
# 처음부터 끝까지 한 번에:  ./build.sh <노래 파일>
# 필요한 것: python 3.11 이상, ffmpeg, pip install -r requirements.txt (리눅스에서 skia 가 안 열리면 apt install libegl1 libgl1)
set -euo pipefail; cd "$(dirname "$0")"; SONG="${1:?노래 파일 경로를 적어 주세요}"
sh tools/fonts.sh
[ -f shared/beatmap.json ] || python tools/analyze.py "$SONG"
[ -f local/voice/meta.json ] || python tools/voice.py
python tools/mix.py "$SONG"
for f in ink neon swiss; do python tools/render.py $f local/$f.mp4; python tools/sync_check.py local/$f.mp4 --song "$SONG" --json local/sync_$f.json; done
bash tools/compare.sh
