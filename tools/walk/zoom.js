// node zoom.js out.jpg sp p1,p2,.. view size cy cz [px]
const { THREE, View, Sheet, orth } = require('./lib.js'); const { make, rest, OX } = require('./rigm.js');
(async () => { const [, , out, sps, ps, vw, size, cy, cz] = process.argv, SZ = 560, v = new View(SZ, SZ), PS = ps.split(',').map(Number), SP = sps.split(','), S = new Sheet(SZ, SZ, PS.length, SP.length);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(6, 6), new THREE.MeshLambertMaterial({ color: '#a9c78f' })); m.rotation.x = -Math.PI / 2; if (!process.env.NG) v.scene.add(m);
  const D = { side: [1, 0.08, 0], oside: [-1, .08, 0], fq: [0.6, 0.35, 0.75], back: [0, 0.2, -1], bq: [.7, .25, -.7], front: [0, 0.15, 1], low: [0.8, -0.3, 0.5], lowb: [.7, -.35, -.7], ofq: [-.6, .35, .75] };
  for (let j = 0; j < SP.length; j++) { const ms = await make(SP[j], v), e = { rx: 0, rz: 0 }; for (let i = 0; i < PS.length; i++) { if (ms.gait) { Object.assign(ms.gait, { p: PS[i], w: PS[i] < 0 ? 0 : 1, rate: +(process.env.R || 0.5), lx: 0, lz: 1 }); rest(ms); OX.pose(e, ms, 0, 0, false); if (PS[i] < 0) for (const b of ms.bones) b.quaternion.identity(); } ms.root.updateMatrixWorld(true); S.put(v.px(orth(+size, D[vw], +cy, 1, 0, +cz)), i, j, SP[j] + ' ' + PS[i]); } v.scene.remove(ms.root); }
  S.save(out); process.exit(0); })();
