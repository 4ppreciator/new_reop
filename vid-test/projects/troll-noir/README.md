# 트롤 시리즈 (느와르판)

검은 무대, 얼굴 없는 흰 스틱맨, 빨강 한 색. 내레이션 없이 몸짓·비유·박자로만 전한다.

| 회차 | 제목 | 비유 | 완성본 |
|---|---|---|---|
| 01 | 조별과제 잠수범 | 과제 = 넷이 떠받치는 돌판, 잠수 = 바닥 밑으로 사라짐 | `../../output/troll-01-jamsu-v2.mp4` |

## 레퍼런스 6편에서 가져온 규칙
| 항목 | 레퍼런스 측정값 | 이 시리즈 |
|---|---|---|
| 화면 밝기 | 평균 19~67 / 255 | 약 42 |
| 색 | 원색 비율 0.1~3.4%, 주로 빨강 | 빨강 한 색 (트롤의 물안경, 시선, F) |
| 말 | 6편 모두 내레이션 없음 | 없음. 짧은 알약 대사만 |
| 글 | 첫 문장과 마지막 문장 중심 | 같음 |
| 장면 | 한 장소, 한 비유, 카메라가 다가갔다 물러남 | 같음 (암전 1회) |
| 인물 | 두꺼운 관절 몸, 얼굴 없음, 먼 팔다리는 어둡게 | 같음. 화났을 때만 붉은 눈 |
| 소리 | 저음 중심, 타격이 박자에 맞음 | 100 BPM, 주요 타격을 박자에 배치 |

## 다시 만들기
```bash
npm install && pip install numpy
npm run ep01        # 소리 합성 → 1080×1920 30fps 렌더 (약 2분, ffmpeg 필요)
```
정지 화면만 확인: `node engine/render.mjs ep01-jamsu --stills out.png 0.3 13.5 34.2`

## 구조
- `engine/noir.js` 뼈대·자세·조명·글자, `engine/render.mjs` 렌더, `engine/synth.py` 악기와 믹싱 (모든 회차 공용)
- `ep01-jamsu/scenes.js` 장면 연출, `ep01-jamsu/score.py` 음악과 효과음 배치

## 출처
- 음악: `score.py`로 직접 합성. 외부 음원 없음
- 효과음: Kenney, artisticdude, OwlishMedia, rubberduck (모두 CC0, 표기 의무 없음)
- 글꼴: Pretendard (SIL OFL, `fonts/OFL-Pretendard.txt`)
