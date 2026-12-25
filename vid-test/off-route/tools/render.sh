#!/bin/sh
# 장면별로 렌더해 이어 붙입니다 → out/video.mp4
#   LIB=<library> sh tools/render.sh               전부
#   LIB=<library> sh tools/render.sh pixel quiz    그 장면만 다시 (이어 붙이기는 모든 장면이 있을 때만)
#   LIB=<library> sh tools/render.sh join          이어 붙이기만
set -e
D="$(cd "$(dirname "$0")/.." && pwd)"; ALL="brick spy pixel mid hose silk quiz xray pop swiss rewind home end"; J="${WORKERS:-3}"; mkdir -p "$D/out/scenes"
if [ "${1:-}" != join ]; then
  cd "$LIB"; echo "${@:-$ALL}" | tr ' ' '\n' | xargs -P "$J" -I{} sh -c 'node core/render/video.mjs "$1" --fps 24 --workers 1 --q scene={} --out "$1/out/scenes/{}.mp4" > "$1/out/scenes/{}.log" 2>&1 && tail -n 1 "$1/out/scenes/{}.log" || { echo "FAILED {}"; tail -n 3 "$1/out/scenes/{}.log"; exit 255; }' _ "$D"
fi
cd "$D/out"; : > list.txt
for s in $ALL; do [ -f "scenes/$s.mp4" ] || { echo "아직 없음: $s"; exit 0; }; echo "file 'scenes/$s.mp4'" >> list.txt; done
ffmpeg -y -loglevel error -f concat -safe 0 -i list.txt -c copy video.mp4 && ffprobe -v error -select_streams v -count_packets -show_entries stream=nb_read_packets:format=duration -of csv=p=0 video.mp4
