const { THREE, load, View, Sheet, orth } = require('./lib.js');
(async () => { const v = new View(640, 640); const list = process.argv[3].split(','); const S = new Sheet(640, 640, 3, list.length);
  for (let i = 0; i < list.length; i++) { const M = await load(list[i], process.env.DIR ? process.env.DIR + '/' + list[i] + '-game.glb' : null); const m = new THREE.Mesh(M.hi, new THREE.MeshLambertMaterial({ map: M.tex })); v.scene.add(m);
    [[1, 0, 0], [0, 0, 1], [0, -1, 0.001]].forEach((d, j) => { S.put(v.px(orth(1.6, d, j == 2 ? 0 : 0.7)), j, i, list[i]); const g = S.g, k = 640 / 1.6, ox = j * 640 + 320, oy = i * 640 + 320; g.font = '11px sans-serif';
      for (let q = -7; q <= 7; q++) { g.strokeStyle = q ? 'rgba(0,0,0,.25)' : 'rgba(255,0,0,.6)'; g.beginPath(); g.moveTo(ox + q * .1 * k, oy - 320); g.lineTo(ox + q * .1 * k, oy + 320); g.stroke(); g.fillStyle = '#00f'; g.fillText((j == 0 ? -q : q) / 10, ox + q * .1 * k + 1, oy + 316);
        const y = j == 2 ? q * .1 : .7 + q * .1; g.strokeStyle = 'rgba(0,0,0,.25)'; g.beginPath(); g.moveTo(ox - 320, oy - q * .1 * k); g.lineTo(ox + 320, oy - q * .1 * k); g.stroke(); g.fillText(y.toFixed(1), ox - 318, oy - q * .1 * k - 1); } }); v.scene.remove(m); }
  S.save(process.argv[2]); process.exit(0); })();
