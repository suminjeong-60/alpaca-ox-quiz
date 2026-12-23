cd /home/user/m3d
for n in penguin fox wolf kangaroo camel snake turtle squirrel; do
  fm=0.35; [ $n = squirrel ] && fm=0.15
  FACEMIN=$fm SEAM=2 TAUBIN=8 python3 bake.py $n > /tmp/bake_$n.log 2>&1 && python3 compare.py $n >> /tmp/bake_$n.log 2>&1
  echo done $n
done
