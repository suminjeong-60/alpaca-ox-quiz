const { w, d, errs, shot } = require('./harness.js');
(async () => {
  await new Promise(r => setTimeout(r, 9000));
  const ox = w.__ox; d.getElementById('start').click(); ox.setSpeed(1);
  let g = 0; while (ox.phase !== 'answer' && g++ < 20000) ox.step(1 / 30);
  const sc = w.__scene; for (const c of sc.children) if (!c.isLight) c.visible = false;
  sc.background = new w.THREE.Color('#ece5e1'); sc.fog = null;
  const ms = w.makeAlpacaMesh('#ffffff', 'rabbit'); sc.add(ms.root); ms.root.visible = true; const cam = w.__cam;
  for (const [nm, ang] of [['f', 0], ['a', 0.8], ['s', 1.57], ['b', 3.4]]) { cam.position.set(Math.sin(ang) * 1.1, 0.35, Math.cos(ang) * 1.1); cam.lookAt(0, 0.12, 0); cam.updateMatrixWorld(true); if (cam.view && cam.view.enabled) cam.clearViewOffset(); w.__rend.render(sc, cam); shot(`/home/user/shot/out/foot-${nm}.png`); }
  console.log('errs', errs.slice(0, 3)); process.exit(0);
})();
