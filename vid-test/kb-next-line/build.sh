#!/bin/sh
# 〈다음 한 줄〉을 소스에서 다시 만든다:   sh build.sh            (처음부터 끝까지)
#                                        sh build.sh sound      (소리만 다시 만들고 다시 합친다)
#                                        sh build.sh S5,S6      (이 장면만 다시 그리고 다시 합친다)
#
# 필요한 것: Node 20+, PATH에 ffmpeg 7 이상, Lemo-Opuscar 라이브러리와 그 도구
#   git clone https://github.com/lemomo-ai/lemo-opuscar ~/lemo-opuscar
#   sh ~/lemo-opuscar/plugin/skills/lemo-opuscar/scripts/setup.sh deps voice music
# GPU가 없는 컴퓨터에서는 LEMO_ANGLE=swiftshader를 앞에 붙인다. 만드는 중간 파일은 build/ 에 쌓인다(약 1.6 GB).
LIB=${LIB:-$HOME/lemo-opuscar}
set -e
cd "$(dirname "$0")"; HERE=$PWD; WHAT=${1:-all}; export LIB
PY="$LIB/.venv/bin/python"; WORKERS=${WORKERS:-3}; WORLDS=S0,S1,S2,S3,S4,S5,S6,S7a,S7b,S7c,S7d,S8,S9
[ -x "$PY" ] || { echo "LIB($LIB)에서 라이브러리를 찾지 못했습니다. LIB=<경로> sh build.sh 로 실행하세요."; exit 1; }
render() { node tools/render.mjs --workers "$WORKERS" "$@"; }

# 1. 글꼴, 그리고 타임라인·큐·인자 타격 시각을 화면에서 뽑아 소리 쪽에 넘긴다
sh tools/fonts.sh
node tools/dump_timeline.mjs

# 2. 소리: 악보 → 효과음 → 믹스 → 그림의 타격점과 맞는지 검사
if [ "$WHAT" = all ] || [ "$WHAT" = sound ]; then
  (cd "$LIB" && "$PY" core/audio/sampler.py --need "$HERE/audio/score.py")
  "$PY" audio/score.py & a=$!; "$PY" audio/foley.py & b=$!; wait $a; wait $b
  "$PY" audio/mix.py
  "$PY" tools/cuecheck.py
fi

# 3. 그림: 장면을 조각으로 나눠 그린다. 마지막 장은 앞 장면들의 완성된 그림을 통장 속에 다시 넣으므로 맨 나중이다
if [ "$WHAT" = all ]; then
  render --only "$WORLDS"; python3 tools/live.py; render --only S10
elif [ "$WHAT" != sound ]; then
  render --only "$WHAT" --force
  [ "$WHAT" = S10 ] || { python3 tools/live.py; render --only S10 --force; }
fi

# 4. 합치기, 음량 맞추기(−14 LUFS), 자막 파일
node tools/render.mjs --join
sh tools/deliver.sh "$HERE/kb-next-line.mp4" "${CRF:-25}"
"$PY" "$LIB/core/render/srt.py" cues.json subtitles_ko.srt
