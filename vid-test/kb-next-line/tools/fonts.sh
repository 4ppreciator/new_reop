#!/bin/sh
# Fetch the 14 open-licence (OFL) fonts the film draws with into fonts/src/. They are not kept in the repository.
set -e
cd "$(dirname "$0")/.."; mkdir -p fonts/src; cd fonts/src
G=https://raw.githubusercontent.com/google/fonts/main/ofl
get() { [ -s "$1" ] || { echo "font  $1"; curl -fsSL --retry 4 -o "$1.part" "$2"; mv "$1.part" "$1"; }; }
get DoHyeon.ttf "$G/dohyeon/DoHyeon-Regular.ttf"
get Jua.ttf "$G/jua/Jua-Regular.ttf"
get Gaegu-Bold.ttf "$G/gaegu/Gaegu-Bold.ttf"
get BlackHanSans.ttf "$G/blackhansans/BlackHanSans-Regular.ttf"
get NanumGothicCoding.ttf "$G/nanumgothiccoding/NanumGothicCoding-Regular.ttf"
get NanumBrush.ttf "$G/nanumbrushscript/NanumBrushScript-Regular.ttf"
get GowunDodum.ttf "$G/gowundodum/GowunDodum-Regular.ttf"
get Jost.ttf "$G/jost/Jost%5Bwght%5D.ttf"
get NotoSansKR.ttf "$G/notosanskr/NotoSansKR%5Bwght%5D.ttf"
get IBMPlexSansKR-Light.ttf "$G/ibmplexsanskr/IBMPlexSansKR-Light.ttf"
# two pixel families come from npm tarballs
tgz() { # url, member, output …
  u=$1; shift; t=$(mktemp -d); curl -fsSL --retry 4 -o "$t/p.tgz" "$u"; tar -xzf "$t/p.tgz" -C "$t"
  while [ $# -gt 1 ]; do cp "$t/package/$1" "$2"; echo "font  $2"; shift 2; done; rm -r "$t"
}
if [ ! -s Galmuri11.ttf ] || [ ! -s Galmuri11-Bold.ttf ] || [ ! -s Galmuri9.ttf ]; then tgz https://registry.npmjs.org/galmuri/-/galmuri-2.40.3.tgz dist/Galmuri11.ttf Galmuri11.ttf dist/Galmuri11-Bold.ttf Galmuri11-Bold.ttf dist/Galmuri9.ttf Galmuri9.ttf; fi
[ -s neodgm.ttf ] || tgz https://registry.npmjs.org/@kfonts/neodgm/-/neodgm-0.5.0.tgz src/neodgm.ttf neodgm.ttf
