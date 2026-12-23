const { w, d, errs } = require('./harness.js');
(async () => {
  await new Promise(r => setTimeout(r, 9000));
  const ox = w.__ox; const b = d.getElementById('bots'); if (b) { b.value = '5'; b.dispatchEvent(new w.Event('input')); }
  const st = n => { for (let i = 0; i < n; i++) ox.step(1 / 30); };
  d.getElementById('start').click(); ox.setSpeed(1);
  let g = 0; while (ox.phase !== 'answer' && g++ < 20000) ox.step(1 / 30); st(5);
  const E = ox.ents, occ = ox.occ(), W = ox.W; for (const e of E) if (!e.human) e.bot = null;
  const mv = (e, x, y) => { if (occ[e.gy * W + e.gx] === e.id) occ[e.gy * W + e.gx] = -1; e.gx = x; e.gy = y; occ[y * W + x] = e.id; };
  const s = E.find(e => !e.human), par = s.mesh.root.parent; par.remove(s.mesh.root); s.sp = 'snake'; s.mesh = w.makeAlpacaMesh('#ffffff', 'snake'); par.add(s.mesh.root);
  s.alive = true; mv(s, 8, 3); st(30); for (let i = 0; i < 3; i++) { s.fx = 0; s.fy = 1; mv(s, s.gx, s.gy + 1); st(8); }
  const S = s.mesh.snk, T = w.THREE; s.mesh.root.updateMatrixWorld(true); S.body.skeleton.update();
  console.log('pts', S.sp.slice(0, 7).map(p => p.toArray().map(x => x.toFixed(3)).join(',')).join(' | '));
  console.log('bones', S.bones.slice(0, 4).map(b => [b.position.toArray().map(x => x.toFixed(2)).join(','), b.scale.z.toFixed(2)].join(' s')).join(' | '));
  console.log('q0', S.bones[0].quaternion.toArray().map(x => x.toFixed(3)).join(','), 'q4', S.bones[4].quaternion.toArray().map(x => x.toFixed(3)).join(','));
  for (const bi of [0, 1, 4]) { const bn = S.bones[bi]; const e = bn.matrix.elements; console.log('bone', bi, 'x', [e[0], e[1], e[2]].map(x => x.toFixed(2)).join(','), 'y', [e[4], e[5], e[6]].map(x => x.toFixed(2)).join(','), 'z', [e[8], e[9], e[10]].map(x => x.toFixed(2)).join(','), 'par', bn.parent === s.mesh.pose); }
  const R = 15; for (const ring of [0, 2, 4, 6, 8]) { const vs = []; for (let j = 0; j < R; j += 4) { const v = new T.Vector3(); S.body.boneTransform(ring * R + j, v); v.applyMatrix4(S.body.matrixWorld); s.mesh.pose.worldToLocal(v); vs.push(v.toArray().map(x => x.toFixed(3)).join(',')); } console.log('ring', ring, vs.join(' | ')); }
  process.exit(0);
})();
