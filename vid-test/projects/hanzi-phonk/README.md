# 车 (chē) × phonk

중국어 한 글자를 phonk 비트에 맞춰 소개하는 41초 세로 영상(1080×1920, 60fps). 내용과 소리는 하나이고 그림 스타일만 셋이다.

| A 먹 | B 네온 밤거리 | C 스위스 그래픽 |
|---|---|---|
| ![먹](posters/ink.jpg) | ![네온 밤거리](posters/neon.jpg) | ![스위스 그래픽](posters/swiss.jpg) |

```bash
pip install -r requirements.txt          # 리눅스에서 skia 가 안 열리면 apt install libegl1 libgl1
./build.sh "노래.mp3"                     # local/ink.mp4, neon.mp4, swiss.mp4, compare.mp4
```

| 파일 | 하는 일 |
|---|---|
| `tools/analyze.py` | 노래에서 BPM, 드롭, 칸(16분음표)마다의 킥·클랩을 재어 `shared/beatmap.json` 으로 저장 |
| `shared/score.py` | 칸 번호 → 프레임. 킥·클랩·목소리 목록. 세 필름이 함께 쓰는 유일한 시계 |
| `tools/voice.py`, `tools/mix.py` | 발음 합성, 노래와 섞기(-14 LUFS) |
| `films/ink.py`, `neon.py`, `swiss.py` | 필름. 모두 `draw(프레임 번호)` 하나로 한 장을 그린다 |
| `films/inklib.py`, `neonlib.py`, `common.py` | 붓·먹 엔진, 네온 엔진, 공용 글꼴·획 |
| `tools/render.py` | 전체 렌더, 정지 화면 모음(`--sheet`), 타격 앞뒤 프레임(`--strip`) |
| `tools/sync_check.py` | 완성된 mp4 에서 화면이 바뀐 순간과 노래의 타격을 비교해 오차(ms)를 낸다 |
| `tools/compare.sh` | 세 편을 나란히 놓은 비교 영상 |

연출안은 [TREATMENT.md](TREATMENT.md), 출처는 [CREDITS.md](CREDITS.md), 올릴 때 쓸 글은 [설명란.md](설명란.md).

**다른 글자로 만들 때**: 획 데이터(`shared/hanzi`), 필름의 문구와 그림, `score.VOICE`, `voice.TEXT` 를 바꾼다. **다른 노래로 바꿀 때**: `shared/beatmap.json` 을 지우고 다시 만든 뒤 `score.py` 의 구간과 킥·클랩 목록을 새 박자표에 맞춘다.
