#!/bin/sh
# One command, from script to finished film: sh build.sh   (option 2, woodcut)
# Voice comes from ../death-penalty-file/voice (same narration as option 1).
set -e
LIB=/root/lemo-opuscar
P=$(cd "$(dirname "$0")" && pwd)
PY="$LIB/.venv/bin/python"
cd "$P"
python3 build_timeline.py
python3 build_captions.py
python3 -I fetch_fonts.py
(cd "$LIB" && node core/render/events.mjs "$P")
"$PY" mix.py --out mix.wav
mkdir -p out
(cd "$LIB" && node core/render/video.mjs "$P" --fps 24 --workers 3 --out "$P/out/video.mp4")
ffmpeg -y -hide_banner -loglevel error -i out/video.mp4 -i mix.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 256k -shortest -movflags +faststart out/서명하시겠습니까_판화.mp4
echo "done: out/서명하시겠습니까_판화.mp4  (subtitles: subtitles_ko.srt)"
