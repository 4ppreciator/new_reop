# 재료 준비 스크립트

작업 폴더 하나를 정하고(예: `work/`) 그 안에서 순서대로 실행합니다. 원본 영상과 결과 이미지는 인물이 나오므로 저장소에 넣지 않습니다.

    mkdir -p work/an work/dl work/film/m/{tent,sing,mask,raw,raw0,hq} && cd work
    cp <원본>.mp4 an/src.mp4 && ffmpeg -i an/src.mp4 -vn -ar 48000 an/a.wav
    python -m venv v && . v/bin/activate
    pip install numpy scipy opencv-python-headless onnx onnxruntime librosa soundfile

| 순서 | 스크립트 | 하는 일 |
|---|---|---|
| 0 | `0_esrgan_to_onnx.py` | Real-ESRGAN `realesr-general-x4v3.pth`를 ONNX(`dl/esr.onnx`)로 변환 |
| 1 | `1_stabilize.py` | 60초 프레임을 기준으로 흔들림과 줌을 정합 → `an/reg.npy` |
| 2 | `2_fill.py` | 화면 밖을 메울 정지 배경 → `an/fill.png` |
| 3 | `3_plates.py 시작 끝 스레드 [HQ]` | 천막 전체(`tent`)와 합창단 확대(`sing`) 프레임. `HQ`를 붙이면 초해상도 적용 |
| 4 | `4_beats.py` | 비트와 음량 곡선 → `song.json` |
| 5 | `5_lights.py` | 무대 조명 색 → `lights.json` |
| 6 | `6_matte.py 시작 끝` | D-FINE으로 사람을 찾고 SAM 2.1로 오려내기 (4프레임 간격) |
| 7 | `7_matte_fix.py 0`, `7_matte_fix.py 1` | 놓친 사람을 다시 오려내기. 실행 전에 `raw`를 `raw0`에 복사 |
| 8 | `8_matte_finish.py 0 9999` | 시간축 정리, 간판 글자 제거, 스티커 외곽선 → `mask` |
| 9 | `9_mix.py 노래.wav 효과음폴더 song.json 출력.wav 4.3` | 사운드 믹스 |

모델: [realesr-general-x4v3](https://github.com/xinntao/Real-ESRGAN/releases/tag/v0.2.5.0), [onnx-community/dfine_m_obj2coco-ONNX](https://huggingface.co/onnx-community/dfine_m_obj2coco-ONNX) → `dl/df/m.onnx`, [onnx-community/sam2.1-hiera-small-ONNX](https://huggingface.co/onnx-community/sam2.1-hiera-small-ONNX) → `dl/sam/`.

효과음 폴더에는 `skills/media-use/audio/assets/sfx/*.mp3`(Pixabay)를 48 kHz wav로 바꿔 넣습니다. 슬레이벨, 글로켄슈필, 파도, 불꽃놀이 소리는 `9_mix.py`가 직접 합성합니다.
