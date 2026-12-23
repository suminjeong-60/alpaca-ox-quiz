// node feet.js out sp size cy cz [dir] : 발 둘레 여섯 방향
const { THREE, load, View, Sheet, orth } = require('./lib.js');
(async () => { const [, , out, sp, size, cy, cz, dir] = process.argv, SZ = 480, v = new View(SZ, SZ), S = new Sheet(SZ, SZ, 3, 2), M = await load(sp, (dir || 'walk') + '/' + sp + '-game.glb'); v.scene.add(new THREE.Mesh(M.hi, new THREE.MeshLambertMaterial({ map: M.tex }))); v.scene.children[0].groundColor.set('#ffffff');
  [[.6, .45, .8], [1, .1, 0], [.6, .3, -.8], [-.8, .2, -.6], [.5, -.8, .4], [0, .3, -1]].forEach((d, i) => S.put(v.px(orth(+size, d, +cy, 1, 0, +cz)), i % 3, i / 3 | 0, i ? '' : sp)); S.save(out); process.exit(0); })();
