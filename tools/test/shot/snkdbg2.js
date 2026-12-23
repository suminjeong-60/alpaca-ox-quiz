const { w, d, errs } = require('./harness.js');
(async () => {
  await new Promise(r => setTimeout(r, 9000));
  const ox = w.__ox; const b = d.getElementById('bots'); if (b) { b.value = '5'; b.dispatchEvent(new w.Event('input')); }
  const st = n => { for (let i = 0; i < n; i++) ox.step(1 / 30); };
  d.getElementById('start').click(); ox.setSpeed(1);
  let g = 0; while (ox.phase !== 'answer' && g++ < 20000) ox.step(1 / 30); st(5); w.applyArena('jungle');
  const E = ox.ents, occ = ox.occ(), W = ox.W; for (const e of E) if (!e.human) e.bot = null;
  const mv = (e, x, y) => { if (occ[e.gy * W + e.gx] === e.id) occ[e.gy * W + e.gx] = -1; e.gx = x; e.gy = y; occ[y * W + x] = e.id; };
  const s = E.find(e => !e.human), par = s.mesh.root.parent; par.remove(s.mesh.root); s.sp = 'snake'; s.mesh = w.makeAlpacaMesh('#ffffff', 'snake'); par.add(s.mesh.root);
  s.alive = true; mv(s, 8, 3); st(40); const T = w.THREE, hb = s.mesh.bones[1], v = new T.Vector3();
  const rep = t => { s.mesh.root.updateMatrixWorld(true); hb.getWorldPosition(v); s.mesh.pose.worldToLocal(v); console.log(t, 'c', s.mesh.snk.c.toFixed(2), 'kc', s.mesh.bones[0].scale.x.toFixed(2), 'head local', v.toArray().map(x => x.toFixed(3)).join(','), 'hb pos', hb.position.toArray().map(x => x.toFixed(2)).join(','), 'hb sc', hb.scale.x.toFixed(2), 'rb pos', s.mesh.bones[0].position.toArray().map(x=>x.toFixed(3)).join(',')); };
  rep('rest'); s.fx = 0; s.fy = 1; mv(s, s.gx, s.gy + 1); st(4); rep('mid');
  process.exit(0);
})();
