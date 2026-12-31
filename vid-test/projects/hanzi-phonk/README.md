# 중국어 글자 × phonk

중국어 글자를 phonk 비트에 맞춰 소개하는 41초 세로 영상(1080×1920, 60fps) 시리즈. 완성된 영상과 노래는 저장소에 넣지 않았다. 노래 파일을 주면 여기 있는 코드가 영상을 만든다.

## 2편 멸공 (灭共 miè gòng) · 스위스 그래픽

![2편의 장면들](posters/miegong-scenes.jpg)

연출안과 검사 결과는 [TREATMENT-miegong.md](TREATMENT-miegong.md).

## 1편 车 (chē) · 세 가지 스타일 비교

| A 먹 | B 네온 밤거리 | C 스위스 그래픽 |
|---|---|---|
| ![먹](posters/ink.jpg) | ![네온 밤거리](posters/neon.jpg) | ![스위스 그래픽](posters/swiss.jpg) |

연출안은 [TREATMENT.md](TREATMENT.md). 셋을 비교한 뒤 시리즈의 스타일을 스위스 그래픽으로 정했다.

## 만들기

```bash
pip install -r requirements.txt          # 리눅스에서 skia 가 안 열리면 apt install libegl1 libgl1
./build.sh "노래.mp3"                     # 두 편 모두 → local/*.mp4
./build.sh "노래.mp3" miegong             # 2편만
```

| 파일 | 하는 일 |
|---|---|
| `tools/analyze.py` | 노래에서 BPM, 드롭, 칸(16분음표)마다의 킥·클랩을 재어 `shared/beatmap.json` 으로 저장 |
| `shared/score.py` | 칸 번호 → 프레임. 킥·클랩, 편마다 읽을 글자와 시각. 모든 필름이 함께 쓰는 유일한 시계 |
| `tools/voice.py`, `tools/mix.py` | 발음 합성, 노래와 섞기(-14 LUFS) |
| `films/miegong.py`, `swiss.py`, `ink.py`, `neon.py` | 필름. 모두 `draw(프레임 번호)` 하나로 한 장을 그린다 |
| `films/swisslib.py`, `inklib.py`, `neonlib.py`, `common.py` | 스위스 부품(글자 획, 불꽃, 카메라, 장면 전환), 붓·먹 엔진, 네온 엔진, 공용 글꼴·획 |
| `tools/render.py` | 전체 렌더, 정지 화면 모음(`--sheet`), 타격 앞뒤 프레임(`--strip`) |
| `tools/sync_check.py` | 완성된 mp4 에서 화면이 바뀐 순간과 노래의 타격을 비교해 오차(ms)를 낸다 |
| `tools/voice_check.py` | 완성된 mp4 에서 발음이 박자에 놓였는지, `--hear` 를 붙이면 음악 위에서 알아들을 수 있는지 잰다 |
| `tools/compare.sh` | 1편 세 스타일을 나란히 놓은 비교 영상 |

출처는 [CREDITS.md](CREDITS.md), 올릴 때 쓸 글은 [설명란.md](설명란.md).

## 새 글자로 만들 때

지킬 것: 스위스 그래픽 하나로 통일하고, 상단 번호는 넣지 않는다. 획순은 간체자만 보여 주고 정자는 모양만 비교한다. 뜻은 설명하지 말고 움직임으로 먼저 보여 준다. 첫 화면은 답이 궁금해지는 문제로 연다.

1. 획 데이터를 `shared/hanzi/` 에 넣고, 쓰는 한자를 `tools/fonts.sh` 의 `C` 에 더한다.
2. `films/miegong.py` 를 본떠 필름을 만든다. 장면은 `(시작 칸, 그리는 함수)` 목록이다.
3. 발음은 `shared/score.py` 의 `TEXT` 와 `VOICE` 에 적고 `tools/voice.py` 에서 높낮이를 다듬는다.
4. 렌더한 뒤 `sync_check.py` 와 `voice_check.py --hear` 를 돌린다.

노래를 바꿀 때는 `shared/beatmap.json` 을 지우고 다시 만든 뒤 `score.py` 의 구간과 킥·클랩 목록을 새 박자표에 맞춘다.
