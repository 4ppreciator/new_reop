# vid-test

영상 제작 프로젝트 (FFmpeg · Whisper · HyperFrames · reverse-any-video · lemo-opuscar)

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

## 내레이션 + 대본으로 영상 만들기
`skills/narration-to-motion/SKILL.md` 지침을 따른다. 단어별 타임스탬프 → 키프레임 → 카메라·모션 큐시트 순서다.
    python3 skills/narration-to-motion/scripts/narr.py align voice.wav 대본.txt -o cues/
