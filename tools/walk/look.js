// node look.js out sp dir  "size,cy,cz,cx;dx,dy,dz" ... : 원하는 방향으로 가까이
const { THREE, load, View, Sheet, orth } = require('./lib.js');
(async () => { const [, , out, sp, dir, ...q] = process.argv, SZ = 640, v = new View(SZ, SZ), n = Math.min(q.length, 3), S = new Sheet(SZ, SZ, n, Math.ceil(q.length / n)), M = await load(sp, dir + '/' + sp + '-game.glb'); v.scene.add(new THREE.Mesh(M.hi, new THREE.MeshLambertMaterial({ map: M.tex })));
  q.forEach((s, i) => { const [a, b] = s.split(';'), [size, cy, cz, cx] = a.split(',').map(Number); S.put(v.px(orth(size, b.split(',').map(Number), cy, 1, cx || 0, cz || 0)), i % n, i / n | 0, i ? '' : sp); }); S.save(out); process.exit(0); })();
