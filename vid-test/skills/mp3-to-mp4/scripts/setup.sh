#!/usr/bin/env bash
# 필요한 도구가 있는지 보고, 없는 파이썬 꾸러미만 깐다. 마지막 줄에 쓸 파이썬 경로를 알려 준다.
set -e
need(){ command -v "$1" >/dev/null || { echo "없음: $1 — $2"; miss=1; }; }
need ffmpeg "sudo apt-get install -y ffmpeg  (맥: brew install ffmpeg)"; need node "https://nodejs.org"; need python3 "python 3.9 이상"
[ -z "$miss" ] || exit 1
here="$(cd "$(dirname "$0")" && pwd)"
node -e "import('$here/pw.mjs').then(async m=>{const fs=require('fs'),os=require('os'),p=require('path').join(fs.mkdtempSync(os.tmpdir()+'/pw-'));fs.writeFileSync(p+'/index.html','<script>window.ready=1</script>');const [b]=await m.open(p);await b.close();console.log('브라우저 확인')}).catch(e=>{console.error(e.message);process.exit(1)})" \
  || { echo "브라우저가 없다: npm install -g playwright && npx playwright install chromium  (이미 깔린 크롬을 쓰려면 CHROME=/경로)"; exit 1; }
py="${PYTHON:-python3}"
if ! "$py" -c "import numpy,faster_whisper" 2>/dev/null; then
  v="$HOME/.cache/mp3-to-mp4/venv"; [ -x "$v/bin/python" ] || python3 -m venv "$v"
  "$v/bin/python" -c "import numpy,faster_whisper" 2>/dev/null || "$v/bin/pip" install -q numpy faster-whisper
  py="$v/bin/python"
fi
echo "PY=$py"
