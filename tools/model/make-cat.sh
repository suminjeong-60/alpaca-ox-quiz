#!/bin/bash
# 고양이만 코·입을 그림으로 다시 칠해요: REFS=그림폴더 bash make-cat.sh   (REFS/cat.png = 네 방향 원본 그림)
set -e
T="$(cd "$(dirname "$0")" && pwd)"; S="$T/../../source/models"; mkdir -p out; cp "$S/cat_align.json" .
python3 "$T/nowhisker.py" "$S/cat.glb" out/cat_nw.glb                                   # 수염 조각 펴기
OFF=9,-44 CY=-0.03 python3 "$T/catmouth2.py" out/cat_nw.glb out/cat_m.png               # 코·입 다시 칠하기
python3 "$T/settex.py" out/cat_nw.glb out/cat_m.png out/cat.hi.glb
python3 "$T/decim.py" out/cat.hi.glb out/cat.lo.glb 6029
python3 "$T/pack.py" out/cat.hi.glb out/cat.lo.glb out/cat.pack.glb
python3 "$T/rig/addskin.py" cat out/cat.pack.glb out/cat.skin.glb
python3 "$T/rig/tintmask.py" cat out/cat.skin.glb out/cat.mask.png
python3 "$T/rig/addmask.py" out/cat.skin.glb out/cat.mask.png out/cat-game.glb
