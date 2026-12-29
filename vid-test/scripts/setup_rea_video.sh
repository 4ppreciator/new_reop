#!/usr/bin/env bash
# rea-video CLI 를 vid-test/.venv 에 설치한다. 여러 번 실행해도 된다.
# 스킬 본문은 skills/rea-video 에 들어 있고, 이 스크립트는 그 스킬이 부르는 rea-video 명령을 준비한다.
set -euo pipefail
cd "$(dirname "$0")/.."

REA_COMMIT=fc2879f92e7392311aa312bbba2fe5c1a7c30362   # skills/rea-video 를 가져온 커밋
MODELS="${REA_VIDEO_MODELS:-$HOME/.cache/rea-video/models}"

command -v ffmpeg >/dev/null || { echo "ffmpeg 가 필요합니다" >&2; exit 1; }
[ -x .venv/bin/python ] || python3 -m venv .venv
.venv/bin/python -m pip install -q "rea-video[ocr,asr] @ git+https://github.com/JuneYaooo/rea-video@$REA_COMMIT"

# Python 3.12 이하에서는 OCR 패키지가 opencv-python 을 함께 깔아 headless 판과 충돌한다.
if .venv/bin/python -m pip show opencv-python >/dev/null 2>&1; then
  .venv/bin/python -m pip uninstall -qy opencv-python
  .venv/bin/python -m pip install -q --force-reinstall --no-deps "opencv-python-headless>=4.8,<5"
fi

# 한국어 OCR 모델. 원래 받는 곳(modelscope.cn)이 막힌 환경이 있어 같은 파일을 Hugging Face 에서 받는다.
KO="$MODELS/korean_PP-OCRv5_rec_mobile.onnx"
KO_SHA=cd6e2ea50f6943ca7271eb8c56a877a5a90720b7047fe9c41a2e541a25773c9b
if ! echo "$KO_SHA  $KO" | sha256sum -c --status 2>/dev/null; then
  mkdir -p "$MODELS"
  curl -fsSL -o "$KO.part" https://huggingface.co/m92/rapidocr-pp-ocrv5-mobile-onnx/resolve/main/korean_PP-OCRv5_rec_mobile.onnx
  echo "$KO_SHA  $KO.part" | sha256sum -c --status || { rm -f "$KO.part"; echo "한국어 OCR 모델 체크섬 불일치" >&2; exit 1; }
  mv "$KO.part" "$KO"
fi

.venv/bin/rea-video prefs ocr_lang ko >/dev/null   # 자막은 기본으로 한국어로 읽는다
.venv/bin/rea-video --help >/dev/null
echo "rea-video 준비 완료: $PWD/.venv/bin/rea-video"
