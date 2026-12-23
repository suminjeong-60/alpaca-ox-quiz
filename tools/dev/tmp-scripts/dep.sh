#!/bin/bash
# usage: dep.sh "message"   (shopbag -> main preview only)
set -e
cd /home/user/aq2
cp game.js /tmp/sb_game.js; cp index.html /tmp/sb_index.html; cp desk.js /tmp/sb_desk.js; cp walk.js /tmp/sb_walk.js; rm -rf /tmp/sb_walkd; cp -r walk /tmp/sb_walkd; rm -rf /tmp/sb_items; cp -r items /tmp/sb_items; rm -rf /tmp/sb_props; cp -r props /tmp/sb_props
rm -rf /tmp/shot_dump; [ -d preview/shot ] && mv preview/shot /tmp/shot_dump || mkdir -p /tmp/shot_dump
git stash -q -u 2>/dev/null || true
git checkout -q main; git pull -q origin main
python3 - <<'PY'
import re
s=open('/tmp/sb_index.html').read()
s=s.replace('<head>','<head><base href="../">',1)
s=re.sub(r'<title>[^<]*</title>','<title>[시험] 알파카 OX 퀴즈</title>',s,count=1)
s=s.replace('src="desk.js?v=','src="preview/desk.js?v=').replace('src="game.js?v=','src="preview/game.js?v=').replace('src="walk.js?v=','src="preview/walk.js?v=')
open('preview/index.html','w').write(s)
PY
cp /tmp/sb_game.js preview/game.js; cp /tmp/sb_desk.js preview/desk.js; cp /tmp/sb_walk.js preview/walk.js; mkdir -p walk; cp /tmp/sb_walkd/* walk/; rm -rf items; cp -r /tmp/sb_items items; mkdir -p props; cp /tmp/sb_props/* props/
mkdir -p preview/shot; cp /tmp/shot_dump/*.html preview/shot/ 2>/dev/null || true
[ -f /tmp/sb_privacy.html ] && cp /tmp/sb_privacy.html preview/privacy.html
git add -A; git commit -qm "$1" || true
git push -q origin main
cp preview/game.js preview/index.html /mnt/project-files/alpaca-ox/game/preview/
git checkout -q shopbag; git stash pop -q 2>/dev/null || true
git log --oneline -1 main
