#!/bin/sh
# 「경로를 이탈했습니다」 두 번째 판을 처음부터 다시 만드는 순서.
# 필요한 것: Lemo-Opuscar 라이브러리(의존성 설치 완료), Node 20+, ffmpeg 7+, Python 3.11+, 남은 디스크 6 GB
#   LIB=~/lemo-opuscar sh build.sh        (목소리는 voices/ 에 들어 있어 다시 만들지 않습니다)
set -e
LIB="${LIB:-$HOME/lemo-opuscar}"; export LIB
D="$(cd "$(dirname "$0")" && pwd)"; PY="$LIB/.venv/bin/python"; WORKERS="${WORKERS:-3}"; export WORKERS; OUT="$D/../output"
cd "$D"; mkdir -p out "$OUT"
node tools/timeline.mjs                                             # 음성 길이 → 장면 시간표, 자막 큐
node tools/frames.mjs --workers "$WORKERS"                          # 종이 무대 위의 블록 층 (투명 PNG, 약 3,250장, 25분). 끊겨도 이어서 렌더
node tools/desk_frames.mjs --workers "$WORKERS"                     # 책상 마을 두 장면 560장 (약 20분)
( cd "$LIB" && node core/render/events.mjs "$D" --q dry=1 )         # 화면 동작 → 효과음 목록 events.json
( cd "$LIB" && node core/render/readcheck.mjs "$D" --q dry=1 --cjk-cps 6 )   # 글자를 읽을 시간이 충분한지 검사. 기본값 4.5자/초는 한자 기준이라 한글은 6자/초 + 1.5초
"$PY" music/score.py && "$PY" music/mix.py                          # 장면별 음악 → 목소리·효과음과 믹스 (-14 LUFS)
sh tools/render.sh                                                  # 종이, 글자, 블록 층, 자막을 합쳐 장면별로 렌더하고 이어 붙이기 → out/video.mp4
LEMO_COLOR=bt709 sh "$LIB/core/render/mux.sh" out/video.mp4 out/mix.wav "$OUT/off-route-2.mp4" 24 0
"$PY" "$LIB/core/render/srt.py" cues.json "$OUT/off-route-2_subtitles_ko.srt"   # 자막은 화면에 이미 들어 있어, 플레이어가 겹쳐 띄우지 않도록 이름을 다르게
node tools/poster.mjs "$OUT/off-route-2_poster.jpg"                   # 포스터: 영상과 같은 블록과 종이로 따로 짠 한 장
echo "done: $OUT/off-route-2.mp4"
