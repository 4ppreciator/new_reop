#!/bin/sh
# 「도트 하나에 생물 하나」를 처음부터 다시 만드는 순서.
#   필요한 것: Lemo-Opuscar 라이브러리(npm install, .venv 완료), Node 20+, ffmpeg, Python 3.11+
#   LIB=~/lemo-opuscar sh build.sh
#   직접 고친 PNG로 만들려면 KEEP_SPRITES=1 을 붙입니다 (sprites/ 를 다시 그리지 않습니다)
set -e
LIB="${LIB:-$HOME/lemo-opuscar}"; export LIB; D="$(cd "$(dirname "$0")" && pwd)"; OUT="$D/../output"; PY="$LIB/.venv/bin/python"; mkdir -p "$D/out" "$OUT"
cd "$LIB"
[ -n "$KEEP_SPRITES" ] || "$PY" "$D/tools/draw.py"                 # 생물 12종 그리기
"$PY" "$D/tools/world.py"                                          # 큰 그림의 자리표와 색 물들이기
node core/render/events.mjs "$D"                                   # 화면의 사건 → 소리 목록
"$PY" "$D/audio/mix.py"                                            # 음악과 효과음
node core/render/video.mjs "$D" --fps 24 --workers "${WORKERS:-4}" --out "$D/out/video.mp4"
# 소리를 -14 LUFS 로 맞춰 합치기 (두 번 재기)
J=$(ffmpeg -hide_banner -nostats -i "$D/out/mix.wav" -af loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json -f null - 2>&1 | sed -n '/^{/,/^}/p')
g() { echo "$J" | sed -n "s/.*\"$1\" : \"\([^\"]*\)\".*/\1/p"; }
R=$(ffprobe -v error -select_streams v -show_entries stream=color_range -of csv=p=0 "$D/out/video.mp4"); [ "$R" = tv ] || R=pc
ffmpeg -y -v error -i "$D/out/video.mp4" -i "$D/out/mix.wav" -map 0:v -map 1:a \
  -vf "scale=in_range=$R:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709,format=yuv420p" -c:v libx264 -preset slow -crf 16 -color_primaries bt709 -color_trc bt709 -colorspace bt709 -color_range tv \
  -af "loudnorm=I=-14:TP=-1.5:LRA=11:measured_I=$(g input_i):measured_TP=$(g input_tp):measured_LRA=$(g input_lra):measured_thresh=$(g input_thresh):offset=$(g target_offset):linear=true,aresample=48000" \
  -c:a aac -b:a 256k -t 26 -movflags +faststart "$OUT/dot-to-dot.mp4"
ffmpeg -y -v error -ss 13.6 -i "$OUT/dot-to-dot.mp4" -frames:v 1 -vf "scale=in_color_matrix=bt709:in_range=tv:out_color_matrix=bt601:out_range=pc,format=yuvj420p" -q:v 2 "$OUT/dot-to-dot_poster.jpg"
echo "done: $OUT/dot-to-dot.mp4"
