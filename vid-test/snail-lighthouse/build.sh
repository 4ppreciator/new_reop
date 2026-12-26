#!/bin/sh
# 「달팽이 등대」를 처음부터 다시 만드는 순서.
#   필요한 것: Lemo-Opuscar 라이브러리(npm install, .venv, tools/fetch.sh hdri 완료), Node 20+, ffmpeg, Python 3.11+
#   LIB=~/lemo-opuscar sh build.sh        그래픽 카드가 없으면 앞에 LEMO_ANGLE=swiftshader 를 붙입니다
set -e
LIB="${LIB:-$HOME/lemo-opuscar}"; export LIB; D="$(cd "$(dirname "$0")" && pwd)"; OUT="$D/../output"; mkdir -p "$D/out" "$OUT"
cd "$LIB"
"$LIB/.venv/bin/python" "$D/tools/plan.py"                                       # 스프라이트 PNG → 블록 자리표 (sprites/ 를 바꾸면 영상도 바뀝니다)
node core/render/events.mjs "$D" --q dry=1                                        # 블록이 닿는 순간 → 소리 목록
"$LIB/.venv/bin/python" "$D/audio/mix.py"                                         # 음악과 효과음
[ -n "$SKIP_PICTURE" ] || node core/render/video.mjs "$D" --fps 24 --workers "${WORKERS:-4}" --out "$D/out/video.mp4"
# 소리를 -14 LUFS 로 맞춰 합치기 (두 번 재기)
J=$(ffmpeg -hide_banner -nostats -i "$D/out/mix.wav" -af loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json -f null - 2>&1 | sed -n '/^{/,/^}/p')
g() { echo "$J" | sed -n "s/.*\"$1\" : \"\([^\"]*\)\".*/\1/p"; }
R=$(ffprobe -v error -select_streams v -show_entries stream=color_range -of csv=p=0 "$D/out/video.mp4"); [ "$R" = tv ] || R=pc     # ffmpeg 판에 따라 렌더 결과의 밝기 범위가 다르다
ffmpeg -y -v error -i "$D/out/video.mp4" -i "$D/out/mix.wav" -map 0:v -map 1:a \
  -vf "scale=in_range=$R:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709,format=yuv420p" -c:v libx264 -preset slow -crf 16 -color_primaries bt709 -color_trc bt709 -colorspace bt709 -color_range tv \
  -af "loudnorm=I=-14:TP=-1.5:LRA=11:measured_I=$(g input_i):measured_TP=$(g input_tp):measured_LRA=$(g input_lra):measured_thresh=$(g input_thresh):offset=$(g target_offset):linear=true,aresample=48000" \
  -c:a aac -b:a 256k -t 22 -movflags +faststart "$OUT/snail-lighthouse.mp4"
ffmpeg -y -v error -ss 20.3 -i "$OUT/snail-lighthouse.mp4" -frames:v 1 -q:v 2 "$OUT/snail-lighthouse_poster.jpg"
echo "done: $OUT/snail-lighthouse.mp4"
