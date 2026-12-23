const { w, d, errs, shot } = require('./harness.js');
(async () => {
  await new Promise(r => setTimeout(r, 9000));
  const ox = w.__ox; d.getElementById('start').click(); ox.setSpeed(1);
  let g = 0; while (ox.phase !== 'answer' && g++ < 20000) ox.step(1 / 30);
  const sc = w.__scene; for (const c of sc.children) if (!c.isLight) c.visible = false;
  sc.background = new w.THREE.Color('#ece5e1'); sc.fog = null;
  const T = w.THREE, cam = w.__cam, sps = (process.env.SP || 'penguin,fox,wolf,rabbit,kangaroo,camel,snake,turtle,squirrel').split(',');
  const src = require('fs').readFileSync('/home/user/aq2/game.js', 'utf8'), i0 = src.indexOf('const EYES = ') + 13, E = JSON.parse(src.slice(i0, src.indexOf('};', i0) + 1));
  for (const sp of sps) {
    const ms = w.makeAlpacaMesh('#ffffff', sp); sc.add(ms.root); ms.root.position.set(0, 0, 0); ms.root.visible = true;
    const e0 = E[sp].e[0], y = e0[1], z = e0[2];
    for (const [nm, ang, closed] of [['f', 0, 0], ['a', 0.6, 0], ['c', 0, 1], ['ca', 0.6, 1]]) {
      for (const g2 of ms.balls || []) { const u2 = g2.userData; u2.ball.visible = !closed; u2.hl.visible = !closed; u2.arc.visible = !!closed; } for (const m of ms.lids || []) { const u = m.userData; m.visible = !!closed; m.scale.set(u.rx, u.ry, u.rz); m.position.copy(u.base); }
      const r = 0.55; cam.position.set(Math.sin(ang) * r, y + 0.05, z + Math.cos(ang) * r - 0.1); cam.lookAt(0, y - 0.02, z - 0.1); cam.updateMatrixWorld(true);
      if (cam.view && cam.view.enabled) cam.clearViewOffset();
      w.__rend.render(sc, cam); shot(`/home/user/shot/out/eye-${sp}-${nm}.png`);
    }
    sc.remove(ms.root);
  }
  console.log('errs', errs.slice(0, 3)); process.exit(0);
})();
