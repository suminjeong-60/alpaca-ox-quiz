const { w, d, errs } = require('./harness.js');
(async () => {
  await new Promise(r => setTimeout(r, 9000));
  const ox = w.__ox; d.getElementById('start').click(); ox.setSpeed(1);
  let g = 0; while (ox.phase !== 'answer' && g++ < 20000) ox.step(1 / 30);
  const ms = w.makeAlpacaMesh('#ffffff', 'fox'); const e = ox.ents[3]; const par = e.mesh.root.parent; par.remove(e.mesh.root); e.sp = 'fox'; e.mesh = ms; par.add(ms.root);
  for (let i = 0; i < 40; i++) ox.step(1 / 30);
  const b = ms.balls[0]; const p = new w.THREE.Vector3(); b.getWorldPosition(p);
  console.log(JSON.stringify({ n: ms.balls.length, vis: b.visible, bv: b.userData.ball.visible, sy: b.userData.ball.scale.y, sc: b.userData.ball.scale.toArray(), world: p.toArray(), root: ms.root.position.toArray(), parent: b.parent && b.parent.type }));
  process.exit(0);
})();
