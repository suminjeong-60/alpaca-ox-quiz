const { THREE, ALL, load, View, Sheet, orth } = require('./lib.js');
(async () => { const v = new View(360, 360), D = [[0, 0, 1], [1, 0, 0], [0, 0, -1], [0.5, -0.45, 0.75]];
  const list = process.argv[3] ? process.argv[3].split(',') : ALL; const S = new Sheet(360, 360, 8, Math.ceil(list.length));
  const pal = ['#dddddd', '#f4c542', '#e4453a', '#3a7be4', '#3ab54a', '#9b4de0', '#ff8a00', '#00c2c7', '#ff5fb0','#9aa7b8','#7a1f18','#0d2f6e','#0f5a1e','#4a1a78','#ffd9a0','#7a4400','#5566ff','#ff66aa'];
  for (let i = 0; i < list.length; i++) { const M = await load(list[i], process.env.DIR ? process.env.DIR + '/' + list[i] + '-game.glb' : null); const mat = new THREE.MeshLambertMaterial({ map: M.tex }), m = new THREE.Mesh(M.hi, mat); v.scene.add(m);
    const si = M.hi.attributes.skinIndex, sw = M.hi.attributes.skinWeight, col = new Float32Array(si.count * 3), c = pal.map(p => new THREE.Color(p)); for (let q = 0; q < si.count; q++) for (let k = 0; k < 4; k++) { const w = sw.array[q * 4 + k], cc = c[si.array[q * 4 + k]]; col[q * 3] += w * cc.r; col[q * 3 + 1] += w * cc.g; col[q * 3 + 2] += w * cc.b; }
    M.hi.setAttribute('color', new THREE.BufferAttribute(col, 3)); const m2 = new THREE.MeshLambertMaterial({ vertexColors: true });
    D.forEach((d, j) => { m.material = mat; S.put(v.px(orth(1.65, d, 0.7)), j * 2, i, list[i]); m.material = m2; S.put(v.px(orth(1.65, d, 0.7)), j * 2 + 1, i); }); v.scene.remove(m); }
  S.save(process.argv[2]); process.exit(0); })();
