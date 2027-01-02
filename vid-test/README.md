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

## rea-video (영상 역분석)
    scripts/setup_rea_video.sh      # 처음 한 번, 새 클라우드 세션마다 다시 실행
    .venv/bin/rea-video --help
스킬 본문은 skills/rea-video 에 있고, 위 스크립트가 CLI 와 한국어 OCR 모델을 설치합니다.
원본: https://github.com/JuneYaooo/rea-video (Apache-2.0)

## mp3-to-mp4 (오디오 → 연출된 세로 영상)
    /mp3-to-mp4 오디오.mp3            # 또는 오디오를 주며 "이걸로 영상 만들어줘"
검은 배경에 흰 공이 사람인 테마. 연출 지침은 skills/mp3-to-mp4/references/direction.md 에 있습니다.
받아둔 모델을 쓰려면 WHISPER_DIR=models, 파이썬은 .venv/bin/python 을 씁니다.
글꼴 Pretendard (SIL OFL 1.1), 지도 Natural Earth (공공 영역).
