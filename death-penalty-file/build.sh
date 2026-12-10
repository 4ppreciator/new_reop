#!/bin/sh
# One command, from script to finished film: sh build.sh
#   steps that already have their output are skipped (voice, fonts); delete the output to redo a step.
# Needs: Node 20+, ffmpeg, the Lemo-Opuscar library at $LIB with its .venv (core + voice tiers), network for edge-tts and Google Fonts.
set -e
LIB=/root/lemo-opuscar
export LIB
P=$(cd "$(dirname "$0")" && pwd)
PY="$LIB/.venv/bin/python"
NAME=death-penalty-file
cd "$P"

# 1. narration script → lines.json (one TTS line per script line, pauses kept as gap levels)
"$PY" tools_build_lines.py ../tts/사형집행_TTS대본_연출본.md

# 2. voice: edge-tts, ko-KR-HyunsuMultilingualNeural at +50% (1.5x); tts_ko.py only adds this machine's proxy CA
[ -f voice/dur.json ] || "$PY" -I tts_ko.py "$LIB/core/tts/tts_zh.py" lines.json voice --voice ko-KR-HyunsuMultilingualNeural --rate +50%
"$PY" "$LIB/core/tts/asr_check.py" lines.json voice --lang ko --model small > asr.log 2>&1 || echo "asr_check: some lines differ, see asr.log (numbers read as words are expected)"

# 3. timeline (line times, pauses, silences) and fonts subset to the characters used
python3 build_timeline.py
[ -f fonts/fonts.css ] || python3 -I fetch_fonts.py

# 4. read the page: sound events, cards, caption cues
(cd "$LIB" && node core/render/events.mjs "$P")
node tools_cardtimes.mjs "$P" cardtimes.json
node tools_capcues.mjs "$P" capcues.json
python3 "$LIB/core/render/srt.py" capcues.json subtitles_ko.srt

# 5. score + foley + voice, mastered to -14 LUFS
"$PY" mix.py --out mix.wav

# 6. picture
mkdir -p out
(cd "$LIB" && node core/render/video.mjs "$P" --fps 30 --workers 3 --out "$P/out/video.mp4")
(cd "$LIB" && node core/render/still.mjs "$P" 21.5 --out "$P/out" --prefix poster_)
cp out/poster_21.5.jpg poster.jpg

# 7. mux: the library's mux.sh needs ffmpeg 7; with an older ffmpeg the mix is already mastered, so copy the picture and encode the audio
FFV=$(ffmpeg -version 2>/dev/null | sed -n '1s/^ffmpeg version n\{0,1\}\([0-9][0-9]*\)\..*/\1/p')
if [ -n "$FFV" ] && [ "$FFV" -ge 7 ]; then
  sh "$LIB/core/render/mux.sh" out/video.mp4 mix.wav "$NAME.mp4" 30 1
else
  ffmpeg -v error -y -i out/video.mp4 -i mix.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 192k -shortest -movflags +faststart "$NAME.mp4"
  ffmpeg -hide_banner -nostats -i "$NAME.mp4" -map 0:a -af ebur128=peak=true -f null - 2>&1 | grep -E "^\s+(I|Peak):"
fi
echo "film: $P/$NAME.mp4"
