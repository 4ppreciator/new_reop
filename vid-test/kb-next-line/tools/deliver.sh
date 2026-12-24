#!/bin/sh
# Finished film from build/video.mp4 + build/mix.wav:  LIB=<library> sh tools/deliver.sh out.mp4 [crf]
# The library's mux sets the loudness (two passes to -14 LUFS, then an oversampled limiter); it is given a tiny blank picture of the same length, so the real
# picture is encoded only once, straight from the rendered pieces. aq-mode 3 gives the dark scenes more bits; bt709 limited range, as players expect.
set -e
: "${LIB:?set LIB to the Lemo-Opuscar library}"; cd "$(dirname "$0")/.."; OUT=${1:?usage: LIB=… sh tools/deliver.sh out.mp4 [crf]}; CRF=${2:-25}
D=$(ffprobe -v error -show_entries format=duration -of csv=p=0 build/video.mp4)
ffmpeg -y -loglevel error -f lavfi -i "color=black:s=64x36:r=24:d=$D" -c:v libx264 -pix_fmt yuv420p build/clock.mp4
sh "$LIB/core/render/mux.sh" "$PWD/build/clock.mp4" "$PWD/build/mix.wav" "$PWD/build/sound.mp4" 24 0
ffmpeg -y -loglevel error -i build/video.mp4 -i build/sound.mp4 -map 0:v -map 1:a -c:a copy \
  -vf "scale=in_range=pc:out_range=tv:out_color_matrix=bt709,format=yuv420p,setparams=range=tv:colorspace=bt709:color_primaries=bt709:color_trc=bt709" \
  -c:v libx264 -preset slower -crf "$CRF" -aq-mode 3 -maxrate 24M -bufsize 36M -r 24 -color_range tv -colorspace bt709 -color_primaries bt709 -color_trc bt709 \
  -metadata title="다음 한 줄 — KB국민은행 비공식 소개 영상" -movflags +faststart "$OUT"
ls -la "$OUT"
