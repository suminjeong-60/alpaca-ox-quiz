# doit.sh name ... : 칠하기 → 뼈대 → 보기
for n in $*; do echo $n; done | xargs -P4 -I{} sh -c "python3 paint.py src walk0 pt2 {} 2>&1 | tail -8; [ {} = snake ] && cp pt2/{}-game.glb walk/ || python3 rigwalk.py pt2 walk {}; xvfb-run -a node look.js out/L_{}.jpg {} walk '1.5,.6,0;.6,.3,.8' '1.5,.6,0;1,.1,0' '1.5,.6,0;-.7,.3,-.8' '1.5,.6,0;0,.3,-1' '1.5,.6,0;0,.1,1' '1.5,.6,0;.5,1,-.6' >/dev/null 2>&1"
