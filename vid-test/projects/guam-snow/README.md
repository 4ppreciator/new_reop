# 괌에 눈이 내린 밤

무대에서 캐롤을 부르는 아저씨들의 휴대폰 영상을 재료로 만든 98초짜리 3D 크리스마스 영상(1920×1080, 30fps). 이야기와 장면 구성은 [PLAN.md](PLAN.md)에 있습니다.

**이 폴더에는 코드와 문서만 있습니다.** 원본과 완성본에는 사람 얼굴이 나오고 이 저장소는 공개이므로 영상과 프레임은 커밋하지 않습니다.

## 다시 만들기

1. `prep/README.md`의 순서대로 재료(천막 프레임, 합창단 확대 프레임, 오려내기 마스크, 비트, 믹스)를 만듭니다.
2. `npm install` (렌더에는 Playwright와 Chromium도 필요합니다)
3. 확인용 스틸(곡 시간, 초): `MEDIA=<작업폴더>/film/m node render.cjs --at 3.2,36,64 --out out/stills --fast`
4. 본 렌더(필름 프레임 0–2940, 나눠서 동시에 돌려도 됨): `MEDIA=<작업폴더>/film/m node render.cjs --from 0 --to 2940 --out out/frames`
5. 합치기:

       ffmpeg -framerate 30 -i out/frames/%05d.jpg -i <작업폴더>/an/mix.wav -vf "scale=out_color_matrix=bt709:out_range=tv,format=yuv420p" \
         -c:v libx264 -preset slow -crf 17 -colorspace bt709 -color_primaries bt709 -color_trc bt709 -color_range tv \
         -c:a aac -b:a 256k -movflags +faststart -shortest out/guam-snow.mp4

렌더러는 프레임 번호만으로 화면이 정해지므로, 고친 구간의 jpg만 지우고 다시 돌리면 그 부분만 새로 그립니다. GPU 없이 4코어에서 전체 렌더에 한 시간 안팎이 걸립니다.

## 구조

- `src/core.js` 비트·이징·재질·영상 텍스처, `src/props.js` 야자수·전나무·눈사람·글자 같은 소품
- `src/island.js` 섬(바다·하늘·눈 덮이기), `src/sets.js` 나머지 무대
- `src/shots.js` 장면 10개의 카메라와 연출, `src/main.js` 모션블러 누적·블룸·색·자막 합성
