#!/bin/bash
# 받은 3D 원본(source/models/이름.glb) → 게임용 이름-game.glb
# 쓰기: bash make.sh 이름 가벼운모양면수 [텍스처크기]   예) bash make.sh lizard 8696 1024
# 결과는 지금 폴더의 out/ 에 나와요. 게임 폴더의 파일은 건드리지 않아요.
set -e
T="$(cd "$(dirname "$0")" && pwd)"; R="$T/../.."; n=$1; lo=$2; tx=$3; mkdir -p out; S="$R/source/models/$n.glb"
if [ -n "$tx" ]; then # 텍스처 줄이기
  python3 - "$S" out/$n.tex.png $tx "$T" <<'P'
import sys; sys.path.insert(0,sys.argv[4])
from glb import load; from PIL import Image
load(sys.argv[1])[4].resize((int(sys.argv[3]),)*2,Image.LANCZOS).save(sys.argv[2])
P
  python3 "$T/settex.py" "$S" out/$n.tex.png out/$n.hi.glb; S=out/$n.hi.glb
fi
python3 "$T/decim.py" "$S" out/$n.lo.glb $lo           # 멀리 있을 때 쓰는 가벼운 모양
python3 "$T/pack.py" "$S" out/$n.lo.glb out/$n.pack.glb # 두 모양 + JPEG 텍스처를 한 파일로
python3 "$T/rig/addskin.py" $n out/$n.pack.glb out/$n.skin.glb   # 뼈 9개
python3 "$T/rig/tintmask.py" $n out/$n.skin.glb out/$n.mask.png  # 눈은 색 안 입히기
python3 "$T/rig/addmask.py" out/$n.skin.glb out/$n.mask.png out/$n-game.glb
