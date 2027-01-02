#!/usr/bin/env bash
# 새 프로젝트: new.sh 오디오파일 폴더
set -e
[ $# -eq 2 ] || { echo "쓰기: new.sh 오디오파일 폴더"; exit 1; }
here="$(cd "$(dirname "$0")/.." && pwd)"; [ -e "$2/plan.json" ] && { echo "이미 있는 프로젝트다: $2"; exit 1; }
mkdir -p "$2"; cp -r "$here/assets/engine" "$2/engine"; cp "$here"/assets/template/* "$2/"; cp "$1" "$2/audio.${1##*.}"; echo "만듦: $2"
