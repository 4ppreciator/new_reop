# 트롤 도감 — 스틱맨 쇼츠 시리즈

사람은 모두 흑백, **트롤만 색이 있는 머리**. 시선은 글자 그대로 **빨간 가시**가 되어 꽂힌다.
매 회차는 도감 카드(서식지 · 울음소리 · 천적 · 위험도)로 끝난다.

| 회차 | 제목 | 트롤 소품 | 완성본 |
|---|---|---|---|
| 01 | 조별과제 잠수범 | 스노클 | `../../output/troll-01-jamsu.mp4` |

## 다시 만들기
```bash
npm install
pip install numpy edge-tts
python engine/tts.py ep01-jamsu     # 대사를 바꿨을 때만
python engine/mix.py ep01-jamsu     # 음성·음악·효과음 → mix.wav
npm run ep01                        # 1080×1920 30fps MP4
```
정지 화면만 확인: `node engine/render.mjs ep01-jamsu --stills out.png 1.8 33.5 44.8`

## 구조
- `engine/stick.js` 뼈대·표정·머리모양·가시, `engine/kit.js` 손그림 선·말풍선·자막·카메라 (모든 회차 공용)
- `epNN-*/script.json` 대사와 배역 → `timeline.json` 시각·음악·효과음 → `scenes.js` 장면 연출

## 출처
- 음악 "Carefree", "Heartbreaking" — Kevin MacLeod (incompetech.com), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). 발췌·페이드·저역 필터·정지 효과 적용. **영상 설명란에 표기 필수**
- 효과음 — Kenney, artisticdude, EZduzziteh, isaiah658, OwlishMedia, rubberduck (모두 CC0)
- 글꼴 — Jua, Gaegu, Black Han Sans (SIL OFL, `fonts/OFL-*.txt`)
- 음성 — Microsoft Edge 읽어주기 음성(edge-tts)
