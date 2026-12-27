#!/bin/sh
# 「탕 속의 한판」을 처음부터 다시 만드는 순서.
#   필요한 것: Lemo-Opuscar 라이브러리(npm install, .venv 완료), Node 20+, ffmpeg, Python 3.11+
#   LIB=~/lemo-opuscar sh build.sh
set -e
LIB="${LIB:-$HOME/lemo-opuscar}"; export LIB; D="$(cd "$(dirname "$0")" && pwd)"; OUT="$D/../output"; PY="$LIB/.venv/bin/python"; mkdir -p "$D/out" "$OUT"
"$PY" "$D/tools/sprites.py"                                        # 캐릭터 포즈
"$PY" "$D/tools/rooms.py"                                          # 목욕탕 배경
cd "$LIB"
node core/render/events.mjs "$D"                                   # 화면의 사건 → 소리 목록
"$PY" "$D/audio/mix.py"                                            # 음악과 효과음
node core/render/video.mjs "$D" --fps 24 --workers "${WORKERS:-4}" --out "$D/out/video.mp4"
# 소리: 뾰족한 파형이 넘치지 않게 4배 촘촘히 재며 누른 다음, -14 LUFS 로 맞춘다
I=$(ffmpeg -hide_banner -nostats -i "$D/out/mix.wav" -af ebur128 -f null - 2>&1 | sed -n 's/^ *I: *\(-[0-9.]*\) LUFS/\1/p' | tail -1)
G=$(awk "BEGIN{print -13.5-($I)}")                                  # 누르면서 줄어드는 만큼 0.5 를 더한다
R=$(ffprobe -v error -select_streams v -show_entries stream=color_range -of csv=p=0 "$D/out/video.mp4"); [ "$R" = tv ] || R=pc
ffmpeg -y -v error -i "$D/out/video.mp4" -i "$D/out/mix.wav" -map 0:v -map 1:a \
  -vf "scale=in_range=$R:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709,format=yuv420p" -c:v libx264 -preset slow -crf 16 -color_primaries bt709 -color_trc bt709 -colorspace bt709 -color_range tv \
  -af "lowpass=f=17000,volume=${G}dB,aresample=192000,alimiter=limit=0.56:attack=2:release=60:level=false,aresample=48000" \
  -c:a aac -b:a 256k -t 47.5 -movflags +faststart "$OUT/bath-battle.mp4"
ffmpeg -y -v error -ss 6.25 -i "$OUT/bath-battle.mp4" -frames:v 1 -vf "scale=in_color_matrix=bt709:in_range=tv:out_color_matrix=bt601:out_range=pc,format=yuvj420p" -q:v 2 "$OUT/bath-battle_poster.jpg"
echo "done: $OUT/bath-battle.mp4"
