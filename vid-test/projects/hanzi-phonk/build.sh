#!/bin/bash
# 처음부터 끝까지 한 번에:  ./build.sh <노래 파일> [che|miegong]      편을 안 적으면 모두 만든다
# 필요한 것: python 3.11 이상, ffmpeg, pip install -r requirements.txt (리눅스에서 skia 가 안 열리면 apt install libegl1 libgl1)
set -euo pipefail; cd "$(dirname "$0")"; SONG="${1:?노래 파일 경로를 적어 주세요}"
sh tools/fonts.sh
[ -f shared/beatmap.json ] || python tools/analyze.py "$SONG"
film() { python tools/render.py "$1" "local/$1.mp4"; python tools/sync_check.py "local/$1.mp4" --song "$SONG" --json "local/sync_$1.json"; }
for e in ${2:-che miegong}; do
  python tools/voice.py "$e"; python tools/mix.py "$SONG" "$e"
  if [ "$e" = che ]; then for f in ink neon swiss; do film $f; done; bash tools/compare.sh; else film "$e"; python tools/voice_check.py "local/$e.mp4" "$e"; fi
done
