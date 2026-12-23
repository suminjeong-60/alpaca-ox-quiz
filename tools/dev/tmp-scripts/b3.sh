cd /home/user/m3d
for n in squirrel wolf kangaroo camel turtle; do fm=0.35; [ $n = squirrel ] && fm=0.15
 FACEMIN=$fm SEAM=2 TAUBIN=8 python3 bake.py $n > /tmp/bake_$n.log 2>&1; python3 compare.py $n >> /tmp/bake_$n.log 2>&1; echo $n $?; done
GAIN=1 SEAM=1 python3 bake.py rabbit > /tmp/bake_rabbit.log 2>&1; python3 compare.py rabbit >> /tmp/bake_rabbit.log 2>&1; echo rabbit
for n in penguin fox snake; do python3 compare.py $n > /dev/null 2>&1; done
