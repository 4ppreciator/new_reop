#!/bin/sh
# One command: 오지라퍼 (Stick-figure Explainer, long form, 1920×1080, 60 fps).
# Fonts → narration + speech check → data → events → score and mix → picture → master → reading-time check → subtitles → poster.
# Needs network for the fonts (Google Fonts) and the voice (Microsoft edge-tts). ffmpeg 7+ must be first on PATH.
set -e
LIB=/root/lemo-opuscar
HERE=$(cd "$(dirname "$0")" && pwd)
export LIB
[ -f "$LIB/core/render/video.mjs" ] || { echo "set LIB to the library folder"; exit 1; }
PY="$LIB/.venv/bin/python"; NAME=ojirapper-stick; FPS=60; FRAME=19.5
mkdir -p "$HERE/out" "$HERE/fonts"
cd "$HERE" && python3 tools/fonts.py && cd "$LIB"
"$PY" core/audio/sampler.py --need "$HERE/audio.py"
# narration: edge-tts ko-KR-SunHiNeural, a little slower than default (tools/tts_proxy.py only routes it through an HTTPS proxy when one is set)
"$PY" "$HERE/tools/tts_proxy.py" "$HERE/lines.json" "$HERE/out/vo" --voice ko-KR-SunHiNeural --rate=-4%
"$PY" core/tts/asr_check.py "$HERE/lines.json" "$HERE/out/vo" --lang ko
python3 "$HERE/tools/data.py"
node core/render/events.mjs "$HERE"
"$PY" "$HERE/audio.py" "$HERE"
node core/render/video.mjs "$HERE" --fps $FPS --workers 6 --out "$HERE/out/video.mp4"
sh core/render/mux.sh "$HERE/out/video.mp4" "$HERE/out/mix.wav" "$HERE/$NAME.mp4" $FPS 0
node core/render/readcheck.mjs "$HERE" > "$HERE/out/readcheck.txt" && echo "readcheck ok" || { tail -20 "$HERE/out/readcheck.txt"; exit 1; }
"$PY" "$HERE/tools/srt.py"
node core/render/still.mjs "$HERE" $FRAME --q nosub=1 --out "$HERE/out" --prefix poster_ >/dev/null
cp "$HERE/out/poster_$FRAME.jpg" "$HERE/poster.jpg"
echo "done: $HERE/$NAME.mp4"
