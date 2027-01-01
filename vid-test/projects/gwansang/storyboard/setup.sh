#!/bin/bash
# 스토리보드 재생성 준비: 모델, 표준 얼굴, 글꼴 받기 (git에는 넣지 않음)
set -e; cd "$(dirname "$0")"; mkdir -p cache; cd cache
M=https://storage.googleapis.com/mediapipe-models
[ -s face.task ] || curl -fsSL -o face.task $M/face_landmarker/face_landmarker/float16/latest/face_landmarker.task
[ -s seg.tflite ] || curl -fsSL -o seg.tflite $M/image_segmenter/selfie_segmenter/float16/latest/selfie_segmenter.tflite
[ -s canon.obj ] || curl -fsSL -o canon.obj https://raw.githubusercontent.com/google-ai-edge/mediapipe/master/mediapipe/modules/face_geometry/data/canonical_face_model.obj
for w in Black Bold; do [ -s P-$w.woff2 ] || curl -fsSL -o P-$w.woff2 https://cdn.jsdelivr.net/npm/pretendard@1.3.9/dist/web/static/woff2/Pretendard-$w.woff2; done
[ -s NotoSerifKR.ttf ] || curl -fsSL -o NotoSerifKR.ttf "https://raw.githubusercontent.com/google/fonts/main/ofl/notoserifkr/NotoSerifKR%5Bwght%5D.ttf"
# 필요: pip install mediapipe opencv-python-headless numpy scipy contourpy / apt libegl1 libgles2 / playwright
