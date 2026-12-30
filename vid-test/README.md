# vid-test

영상 제작 프로젝트 (FFmpeg · Whisper · HyperFrames · reverse-any-video · rea-video · lemo-opuscar)

## 폴더
- assets/{images,audio,video,fonts}  활용할 에셋
- references/  레퍼런스 영상
- output/      완성된 영상
- skills/      설치된 스킬 (.claude/skills 로 링크)
- scripts/     보조 스크립트
- models/      Whisper 모델 캐시 (git 제외)

## Whisper (한국어)
    source .venv/bin/activate
    python scripts/transcribe_ko.py input.mp4
모델(large-v3 등)은 첫 실행 시 huggingface.co 에서 다운로드됩니다.

## rea-video (레퍼런스 영상 역분석)
    bash scripts/setup_rea_video.sh
    rea-video decompose references/ref.mp4 -o tmp/ref --lang en --ocr-lang ko
샷별 제작 방식, 자막·효과, 소리, 리메이크 방안을 분석합니다. 결과는 tmp/ref/report.html (보고서는 영어/중국어만 지원).
--ocr-lang 은 영상 자막의 언어입니다 (ko · en · ja · zh).
출처: https://github.com/JuneYaooo/rea-video (Apache-2.0), 커밋 fc2879f. SKILL.md 에 설치 안내 한 단락만 추가했습니다.
