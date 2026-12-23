#!/bin/bash
# 여러 소품을 동시에 만들기
for f in "$@"; do (python3 $f.py > out/$f.log 2>&1; grep -E "tris|IoU|Error|error|line" out/$f.log | tail -8) & done; wait
