# 말로 지은 성

세로 쇼츠(1080×1920, 41초). 모진 말이 벽돌이 되고, 아이가 그 벽돌로 성을 쌓는 이야기입니다. 내레이션은 없습니다.
완성본은 `../output/word-castle.mp4`.

그림은 모두 코드로 그렸습니다(Skia + 직접 만든 3D 벽돌 렌더러). 사진, AI 이미지, 원작 화면은 쓰지 않았습니다.

| 파일 | 하는 일 |
| --- | --- |
| `kit.py` | 한지 질감, 붓선, 채색 도구 |
| `world.py` | 하늘, 능선, 소나무, 초가, 솟대, 장승, 풀밭 |
| `girl.py`, `crowd.py` | 주인공, 마을 사람 9명 |
| `bricks.py`, `castle.py`, `r3d.py` | 붓글씨와 벽돌, 성과 9층 목탑, 3D 렌더러 |
| `shots_a.py`, `shots_b.py` | 1~12컷, 13~26컷 |
| `render.py` | 컷 길이표, 미리보기, 전체 렌더 |
| `voices.py`, `sound.py` | 한국어 음성, 악기·효과음 합성과 믹스 |

## 다시 만들기

    pip install skia-python numpy numba scipy opencv-python-headless soundfile edge-tts
    python3 render.py --all --out frames --workers 4
    python3 voices.py voice && python3 sound.py voice mix.wav
    ffmpeg -framerate 12 -i frames/%04d.png -i mix.wav -vf fps=24,format=yuv420p -c:v libx264 -crf 23 -preset medium -c:a aac -b:a 256k -movflags +faststart word-castle.mp4

한 컷만 볼 때는 `python3 render.py --strip s13 --every 6 --out s13.png`.

## 바꾸기 쉬운 곳

- 모진 말: `bricks.py`의 `WORDS`(음성은 `voices.py`의 `W`)
- 끝 제목: `shots_b.py`의 `s26`
- 컷 길이: `render.py`의 `SHOTS`. 소리는 `sound.py`의 `SH`도 같이 바꿔야 합니다.

## 글꼴

동해독도(East Sea Dokdo). SIL Open Font License, 사용 조건은 `fonts/OFL-EastSeaDokdo.txt`
