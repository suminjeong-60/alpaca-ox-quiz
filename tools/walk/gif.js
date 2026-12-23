// node gif.js outprefix sp,.. cols view frames : 제자리 걷기(땅이 흐름), 딱 이어지는 한 바퀴(네 칸)
const { THREE, View, Sheet, orth } = require('./lib.js'); const { make, rest, OX } = require('./rigm.js');
(async () => { const [, , out, sps, cols, vw, nf] = process.argv, SP = sps.split(','), SZ = +(process.env.SZ || 300), N = +nf, v = new View(SZ, SZ), D = { side: [1, 0.12, 0], fq: [0.75, 0.38, 0.7], bq: [.7, .35, -.75], front: [0, .2, 1] };
  const gr = new THREE.Group(); for (let i = -20; i < 20; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(4, 0.5), new THREE.MeshLambertMaterial({ color: i % 2 ? '#a9c78f' : '#98b97d' })); m.rotation.x = -Math.PI / 2; m.position.set(0, 0, i * 0.5); gr.add(m); } v.scene.add(gr);
  const M = []; for (const s of SP) { const ms = await make(s, v), e = { rx: 0, rz: 0 }; OX.track(e, ms, 1 / 60); M.push([ms, e]); ms.root.visible = false; }
  const V = +(process.env.V || 8.93), LEN = +(process.env.LEN || 4); const adv = (ms, e, d) => { const q = 6; for (let j = 0; j < q; j++) { e.rz += d / q; OX.track(e, ms, d / q / V, true); } rest(ms); OX.pose(e, ms, 1 / 60, 0, false); };
  for (const [ms, e] of M) for (let i = 0; i < 24; i++) adv(ms, e, 0.5);
  for (let f = 0; f < N; f++) { const S = new Sheet(SZ, SZ, +cols, Math.ceil(SP.length / cols)); M.forEach(([ms, e], i) => { ms.root.visible = true; gr.position.z = -(((e.rz) % 1) + 1) % 1; ms.root.updateMatrixWorld(true); const size = +(process.env.SIZE || 1.75); S.put(v.px(orth(size, D[vw], +(process.env.CY || 0.62))), i % cols, Math.floor(i / cols)); ms.root.visible = false; adv(ms, e, LEN / N); }); S.save(out + String(f).padStart(3, '0') + '.png'); }
  process.exit(0); })();
