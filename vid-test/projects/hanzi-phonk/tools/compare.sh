#!/bin/bash
# 세 편을 나란히 놓고 동시에 트는 비교 영상(1920x1080, 소리는 한 번만)
set -euo pipefail; cd "$(dirname "$0")/.."; python tools/labels.py local/labels.png
S="scale=540:960:flags=lanczos:in_color_matrix=bt709:out_color_matrix=bt709,setsar=1"
ffmpeg -y -v error -i local/ink.mp4 -i local/neon.mp4 -i local/swiss.mp4 -loop 1 -framerate 60 -i local/labels.png -filter_complex \
"[0:v]${S}[a];[1:v]${S}[b];[2:v]${S}[c];[3:v]scale=out_color_matrix=bt709:out_range=tv,format=yuv420p,setsar=1[bg];[bg][a]overlay=90:100:shortest=1[x];[x][b]overlay=690:100[y];[y][c]overlay=1290:100[v]" \
  -map "[v]" -map 0:a -c:v libx264 -preset medium -crf 17 -pix_fmt yuv420p -g 60 -bf 2 -colorspace bt709 -color_primaries bt709 -color_trc bt709 -color_range tv -c:a copy -movflags +faststart local/compare.mp4
