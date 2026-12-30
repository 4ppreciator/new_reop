#!/usr/bin/env bash
# rea-video CLI 설치 (영상 역분석). 여러 번 실행해도 안전합니다.
#   bash scripts/setup_rea_video.sh
# 필요: uv, ffmpeg. 음성 분리·음성 인식 모델(약 400MB)은 첫 분석 때 GitHub에서 자동으로 받습니다.
set -euo pipefail

# 스킬 문서(skills/rea-video)와 같은 버전. 올릴 때는 둘을 함께 바꿉니다.
REA_COMMIT=fc2879f92e7392311aa312bbba2fe5c1a7c30362
MODELS="${REA_VIDEO_MODELS:-$HOME/.cache/rea-video/models}"
HF=https://huggingface.co

command -v ffmpeg >/dev/null || { echo "ffmpeg가 필요합니다." >&2; exit 1; }
command -v uv >/dev/null || { echo "uv가 필요합니다." >&2; exit 1; }

uv tool install --quiet "rea-video[ocr,asr] @ git+https://github.com/JuneYaooo/rea-video@$REA_COMMIT"

# 원래 다운로드 주소(opencv_zoo raw, modelscope.cn)가 클라우드 환경에서 막혀 있어, 같은 파일을
# Hugging Face에서 받아 둡니다. SHA-256은 rea-video 코드에 고정된 값입니다.
fetch_model() {  # 파일명 sha256 주소
  local dest="$MODELS/$1"
  if [ -f "$dest" ] && echo "$2  $dest" | sha256sum -c --status; then return 0; fi
  mkdir -p "$MODELS"
  if curl -sfL --retry 2 -m 120 -o "$dest.part" "$3" && echo "$2  $dest.part" | sha256sum -c --status; then
    mv "$dest.part" "$dest"
    echo "받음: $1"
  else
    rm -f "$dest.part"
    echo "⚠ $1 을(를) 받지 못했습니다: $3" >&2
    return 1
  fi
}

failed=0
# 얼굴 인식 (OpenCV 공식 저장소)
fetch_model face_detection_yunet_2023mar.onnx \
  8f2383e4dd3cfbb4553ea8718107fc0423210dc964f9f4280604804ed2552fa4 \
  "$HF/opencv/face_detection_yunet/resolve/main/face_detection_yunet_2023mar.onnx" || failed=1
# 한국어 자막 OCR (--ocr-lang ko)
fetch_model korean_PP-OCRv5_rec_mobile.onnx \
  cd6e2ea50f6943ca7271eb8c56a877a5a90720b7047fe9c41a2e541a25773c9b \
  "$HF/ogkalu/ppocr-v5-onnx/resolve/main/korean_PP-OCRv5_rec_mobile_infer.onnx" || failed=1

rea-video --help >/dev/null
echo "rea-video 준비 완료"
exit "$failed"
