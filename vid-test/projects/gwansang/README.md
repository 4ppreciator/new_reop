# 관상 영상 (얼굴을 산맥으로 읽는다)

사진 한 장을 넣으면 관상을 읽는 한국어 세로 쇼츠의 기획안. 아직 영상은 만들지 않았다.

- `page/index.html`: 기획안 (레퍼런스 분석, 콘셉트, 스토리보드, 비트 지도, 결정할 일)
- `storyboard/face.py`: 사진에서 다섯 산의 높이, 등고선, 망점 판을 만든다
- `storyboard/frames.html`, `shot.js`: 장면 시안 10장을 `page/img/`로 뽑는다
- `storyboard/source.jpg`: 링컨, 1863년 11월, Alexander Gardner 촬영 (퍼블릭 도메인, Wikimedia Commons)

다시 만들기: `bash storyboard/setup.sh && python storyboard/face.py && node storyboard/shot.js`
(파이썬 패키지와 시스템 라이브러리는 `setup.sh` 끝의 주석 참고)
