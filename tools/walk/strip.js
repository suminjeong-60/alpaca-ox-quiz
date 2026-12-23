// node strip.js out.jpg sp1,sp2 [frames] : 걷는 순간들(옆, 앞옆, 뒤)
const { THREE, View, Sheet, orth } = require('./lib.js'); const { make, rest, OX } = require('./rigm.js');
(async () => { const list = process.argv[3].split(','), N = +(process.argv[4] || 8), SZ = 300, v = new View(SZ, SZ), VW = (process.env.VIEWS || 'side,fq,back').split(','), S = new Sheet(SZ, SZ, N, list.length * VW.length);
  const gr = new THREE.Group(); for (let i = -30; i < 60; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(3, 0.25), new THREE.MeshLambertMaterial({ color: i % 2 ? '#a9c78f' : '#98b97d' })); m.rotation.x = -Math.PI / 2; m.position.set(0, 0, i * 0.25); gr.add(m); } v.scene.add(gr);
  const D = { side: [1, 0.08, 0], fq: [0.6, 0.35, 0.75], back: [0, 0.2, -1], front: [0, 0.15, 1], low: [0.8, -0.0, 0.5], top: [0.01, 1, 0.01], game: [0.3, 0.9, 1] };
  for (let i = 0; i < list.length; i++) { const ms = await make(list[i], v), e = { rx: 0, rz: 0 }; OX.track(e, ms, 1 / 60); const V = +(process.env.V || 8.93); let t = 0;
    const cyc = 1 / (V > 13 ? .25 : 0.5), st = +(process.env.STEP || (2 / N)); // 두 칸을 N장으로
    const adv = d => { const q = 12; for (let j = 0; j < q; j++) { e.rz += d / q; OX.track(e, ms, d / q / V, true); } ms.root.position.set(e.rx, 0, e.rz); rest(ms); OX.pose(e, ms, 1 / 60, 0, false); };
    adv(2); adv(2);
    for (let f = 0; f < N; f++) { ms.root.updateMatrixWorld(true); VW.forEach((d, j) => S.put(v.px(orth(1.75, D[d], 0.65, 1, 0, e.rz)), f, i * VW.length + j, f ? '' : list[i])); adv(st); } v.scene.remove(ms.root); }
  S.save(process.argv[2]); process.exit(0); })();
