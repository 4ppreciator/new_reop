# 크레딧과 권리 — 〈다음 한 줄〉

## 만든 것

- 기획, 대본, 그림, 애니메이션, 음악, 효과음, 믹스: 이 폴더의 코드로 제작(Claude Code)
- 음악은 이 영상을 위해 새로 쓴 곡입니다(`audio/score.py`). 연도의 숫자를 음계로 읽어 선율을 만들었습니다. 기존 곡이나 음원 서비스는 쓰지 않았습니다.
- 효과음은 모두 코드로 합성했습니다(`audio/foley.py`). 녹음된 소리는 없습니다.

## 가져다 쓴 것

| 재료 | 출처 | 조건 |
|---|---|---|
| 스타일 가이드와 렌더 도구 | [Lemo-Opuscar](https://github.com/lemomo-ai/lemo-opuscar) | 코드는 MIT. `engines/`의 woodcut·crayon·cel·blueprint·pixel·brick·glass는 이 라이브러리의 데모 코드를 고쳐 쓴 것이라 `engines/LICENSE`에 MIT 고지를 넣었습니다. neon과 firefly, 통장 인자 화면은 새로 썼습니다. 라이브러리로 만든 영상의 권리는 만든 사람에게 있고 상업적 이용도 가능하며, 영상 안에 표기할 의무가 없습니다 |
| 3D 엔진 | [three.js](https://threejs.org) | MIT |
| 픽셀 장면의 색 | ENDESGA 32 팔레트 (Endesga) | 자유 사용 |
| 악기 샘플 52종 | Versilian Studios의 VS Chamber Orchestra: Community Edition과 Versilian Community Sample Library, FreePats project, Karoryfer Samples | 모두 CC0 1.0. 표기 의무 없음(감사의 뜻으로 적습니다) |
| 내레이션 목소리 | Microsoft 신경망 음성 `ko-KR-HyunsuMultilingualNeural` (`edge-tts`로 생성) | **아래 "확인이 필요한 것" 참고** |

### 글꼴 (모두 SIL Open Font License)

Black Han Sans, Do Hyeon, Jua, Gaegu, Gowun Dodum, Nanum Brush Script, NanumGothicCoding, Noto Sans KR, IBM Plex Sans KR, Jost, Galmuri9, Galmuri11, Galmuri11 Bold, NeoDunggeunmo.
글꼴 파일은 저장소에 넣지 않았습니다. `tools/fonts.sh`가 받아 옵니다.

## 상표

KB국민은행, KB금융지주, KB스타뱅킹, KB국민인증서, 9To6 뱅크는 해당 회사의 상표이거나 서비스 이름입니다. 이 영상은 그 이름을 소개 대상으로 부르기만 하며, 공식 로고·심볼·전용서체·캐릭터는 쓰지 않았습니다. KB국민은행이 만들거나 승인한 영상이 아니고, 끝 화면에도 그렇게 적혀 있습니다.

## 확인이 필요한 것

1. **목소리의 상업적 이용.** `edge-tts`는 Microsoft Edge의 읽어 주기 음성을 부르는 비공식 도구입니다. 광고처럼 상업적으로 쓰려면 Microsoft의 약관을 먼저 확인하거나, 성우 녹음 또는 정식 계약한 음성으로 바꾸세요. `voice/out/L01.wav`부터 `L17.wav`까지 같은 이름으로 바꾸고 `build.sh`를 다시 실행하면 됩니다. 길이가 달라지면 `timeline.js`의 `VO`(시작 시각), `VOLEN`(길이)과 `voice/out/words.json`(단어별 시각, 음악이 말소리에 맞춰 물러나는 데 씁니다)을 함께 고칩니다.
2. **은행 이름을 쓴 영상의 공개.** 외부 채널에 올리거나 광고로 쓰려면 KB국민은행과 협의하는 편이 안전합니다. 공식 영상으로 쓰게 된다면 `chapters/s10_next.js`의 끝 화면에 정식 로고를 넣고 비공식 고지를 바꾸면 됩니다.
3. **사실 관계.** 출처와 한계는 [FACTS.md](FACTS.md)에 있습니다.
