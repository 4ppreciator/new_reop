#!/bin/sh
# Finished film from build/video.mp4 + build/mix.wav:  LIB=<library> sh tools/deliver.sh out.mp4 [crf]
# Picture: encoded once, straight from the rendered pieces, and kept until they change (so a new mix takes seconds). aq-mode 3 gives the dark scenes more bits;
# bt709 limited range, as players expect. Sound: the library's mux sets the loudness (two passes to -14 LUFS, then an oversampled limiter); it only gets a tiny
# blank picture of the same length.
set -e
: "${LIB:?set LIB to the Lemo-Opuscar library}"; cd "$(dirname "$0")/.."; OUT=${1:?usage: LIB=… sh tools/deliver.sh out.mp4 [crf]}; CRF=${2:-25}; PIC=build/picture_crf$CRF.mp4
if [ ! -f "$PIC" ] || [ build/video.mp4 -nt "$PIC" ]; then
  ffmpeg -y -loglevel error -i build/video.mp4 -map 0:v -an \
    -vf "scale=in_range=pc:out_range=tv:out_color_matrix=bt709,format=yuv420p,setparams=range=tv:colorspace=bt709:color_primaries=bt709:color_trc=bt709" \
    -c:v libx264 -preset slower -crf "$CRF" -aq-mode 3 -maxrate 24M -bufsize 36M -r 24 -color_range tv -colorspace bt709 -color_primaries bt709 -color_trc bt709 build/picture_part.mp4
  mv build/picture_part.mp4 "$PIC"
fi
D=$(ffprobe -v error -show_entries format=duration -of csv=p=0 build/video.mp4)
ffmpeg -y -loglevel error -f lavfi -i "color=black:s=64x36:r=24:d=$D" -c:v libx264 -pix_fmt yuv420p build/clock.mp4
sh "$LIB/core/render/mux.sh" "$PWD/build/clock.mp4" "$PWD/build/mix.wav" "$PWD/build/sound.mp4" 24 0
ffmpeg -y -loglevel error -i "$PIC" -i build/sound.mp4 -map 0:v -map 1:a -c copy -metadata title="다음 한 줄 — KB국민은행 비공식 소개 영상" -movflags +faststart "$OUT"
ls -la "$OUT"
