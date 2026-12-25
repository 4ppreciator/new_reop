#!/bin/sh
# 「경로를 이탈했습니다」를 처음부터 다시 만드는 순서.
# 필요한 것: Lemo-Opuscar 라이브러리(의존성 설치 완료), Node 20+, ffmpeg 7+, Python 3.11+
#   LIB=~/lemo-opuscar sh build.sh        (목소리는 voices/ 에 들어 있어 다시 만들지 않습니다)
set -e
LIB="${LIB:-$HOME/lemo-opuscar}"; export LIB
D="$(cd "$(dirname "$0")" && pwd)"; PY="$LIB/.venv/bin/python"; WORKERS="${WORKERS:-3}"; export WORKERS; OUT="$D/../output"
cd "$D"; mkdir -p out "$OUT"
node tools/timeline.mjs                                             # 음성 길이 → 장면 시간표, 자막 큐, 3D 장면 시각
node tools/brick_frames.mjs --workers "$WORKERS"                    # 3D 블록 장면 560장 (소프트웨어 GL에서 약 25분, 끊겨도 이어서 렌더)
( cd "$LIB" && node core/render/events.mjs "$D" --q dry=1 )         # 화면 동작 → 효과음 목록 events.json
( cd "$LIB" && node core/render/readcheck.mjs "$D" --q dry=1 )      # 글자를 읽을 시간이 충분한지 검사
"$PY" music/score.py && "$PY" music/mix.py                          # 장면별 음악 → 목소리·효과음과 믹스 (-14 LUFS)
sh tools/render.sh                                                  # 장면별로 렌더해 이어 붙이기 → out/video.mp4
LEMO_COLOR=bt709 sh "$LIB/core/render/mux.sh" out/video.mp4 out/mix.wav "$OUT/off-route.mp4" 24 0
"$PY" "$LIB/core/render/srt.py" cues.json "$OUT/off-route_subtitles_ko.srt"   # 자막은 화면에 이미 들어 있어, 플레이어가 겹쳐 띄우지 않도록 이름을 다르게
ffmpeg -y -loglevel error -ss 13.583 -i out/video.mp4 -frames:v 1 -q:v 2 "$OUT/off-route_poster.jpg"   # 완성본(BT.709)에서 뽑으면 JPG 색이 틀어져서 중간본에서
echo "done: $OUT/off-route.mp4"
