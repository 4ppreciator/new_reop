# 관상 영상 (얼굴을 산맥으로 읽는다)

사진 한 장을 넣으면 관상을 읽는 한국어 세로 쇼츠의 기획안과 1편.

- `page/index.html`: 기획안 (레퍼런스 분석, 콘셉트, 스토리보드, 비트 지도, 결정할 일)
- `storyboard/face.py`: 사진에서 다섯 산의 높이, 등고선, 망점 판을 만든다
- `storyboard/frames.html`, `shot.js`: 장면 시안 10장을 `page/img/`로 뽑는다
- `storyboard/source.jpg`: 링컨, 1863년 11월, Alexander Gardner 촬영 (퍼블릭 도메인, Wikimedia Commons)

다시 만들기: `bash storyboard/setup.sh && python storyboard/face.py && node storyboard/shot.js`
(파이썬 패키지와 시스템 라이브러리는 `setup.sh` 끝의 주석 참고)

## 1편 「이 상을 조심하라」 (`ep1/`, 40초)

가상의 조선 탐관오리 이야기. 얼굴은 사진이 아니라 표준 얼굴 모형을 변형해 코드로 조각했다.

- `sculpt.py`: 얼굴, 주름, 수염, 사모, 관복을 높이 지도로 조각하고 다섯 산의 높이를 만든다
- `voice.py`: 내레이션을 구절별로 만들어 박자(0.6688초) 위에 놓고 낱말 시각을 남긴다 (edge-tts)
- `film.js`, `film.html`: 장면 전체. `seek(t)` 하나로 모든 프레임이 정해진다
- `mix.py <음악 파일>`: 첫 드롭을 8박, 둘째 드롭을 52박에 맞춰 음악을 잇고 효과음을 합성해 섞는다
- `snap.js`: 미리보기(`node snap.js 1.5 7`)와 프레임 출력(`node snap.js render 0 1`)

다시 만들기 (`storyboard/setup.sh`를 먼저 실행, `ep1/cache/three.min.js`는 three@0.147.0의 build/three.min.js):

    cd ep1 && python sculpt.py && python voice.py && python mix.py 음악.mp3 && node snap.js render 0 1
    ffmpeg -framerate 30 -i cache/f/%05d.jpg -i cache/final.wav -vf "scale=in_color_matrix=bt601:in_range=pc:out_color_matrix=bt709:out_range=tv,format=yuv420p" -c:v libx264 -crf 21 -colorspace bt709 -color_primaries bt709 -color_trc bt709 -c:a aac -b:a 224k out/gwansang-ep1.mp4

완성본과 음악 파일은 저장소에 넣지 않았다.
