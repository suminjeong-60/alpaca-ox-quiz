const { w, d, errs, shot } = require('./harness.js');
(async () => {
  await new Promise(r => setTimeout(r, 9000));
  const ox = w.__ox; d.getElementById('start').click(); ox.setSpeed(1);
  let g = 0; while (ox.phase !== 'answer' && g++ < 20000) ox.step(1 / 30);
  const e = ox.me; e.mesh.root.parent.remove(e.mesh.root); e.mesh = w.makeAlpacaMesh('#ffffff', 'alpaca'); e.fx = 0; e.fy = 1;
  const sc = w.__scene; const keep = new Set(); for (const c of sc.children) if (c.isLight) keep.add(c);
  for (const c of sc.children) c.visible = keep.has(c); sc.add(e.mesh.root); e.mesh.root.position.set(0, 0, 0); e.mesh.root.rotation.set(0, 0, 0); e.mesh.root.visible = true;
  sc.background = new w.THREE.Color('#ece5e1'); sc.fog = null;
  const cam = w.__cam; cam.position.set(0, 0.9, 2.4); cam.lookAt(0, 0.6, 0); cam.updateMatrixWorld(true);
  w.__rend.render(sc, cam); shot('/tmp/alp.png'); console.log('errs', errs.slice(0, 3)); process.exit(0);
})();
