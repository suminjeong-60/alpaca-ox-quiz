const { w, d, errs, shot } = require(__dirname + '/harness.js');
(async () => {
  await new Promise(r => setTimeout(r, 9000));
  const ox = w.__ox; d.getElementById('start').click(); let g = 0; while (ox.phase !== 'answer' && g++ < 20000) ox.step(1 / 30);
  const E = ox.ents, pool = E.filter(e => !e.human), e = pool[0]; const par = e.mesh.root.parent; par.remove(e.mesh.root); e.sp = process.env.SPX || 'bichon'; e.mesh = w.makeAlpacaMesh('#ffffff', e.sp); par.add(e.mesh.root); e.gl='none'; e.ti='none';
  for (const o of pool.slice(1)) ox.eliminate(o, 'x'); ox.eliminate(ox.me, 'x'); for (let i = 0; i < 60; i++) ox.step(1/30);
  e.fx=0; e.fy=1; for (let i = 0; i < 30; i++) ox.step(1/30); e.__tgy = 0.7; shot(__dirname + '/../out/' + (process.env.SPX||'bichon') + '-bz.png', e, 2.4, 0.0); e.mesh.hi.visible=false; e.mesh.lo.visible=true; w.__rend.render(w.__scene, w.__cam); shot(__dirname + '/../out/' + (process.env.SPX||'bichon') + '-bz2.png', e, 2.4, 0.0); e.mesh.hi.visible=true; e.mesh.lo.visible=false; shot(__dirname + '/../out/' + (process.env.SPX||'bichon') + '-bz3.png', e, 2.4, 0.0);
  const m = e.mesh; console.log('lod', !!m.hi, m.hi && m.hi.visible, m.lo && m.lo.visible, m.mat.map && m.mat.map.image && (m.mat.map.image.width||m.mat.map.image.__rgba&&m.mat.map.image.__rgba.w)); process.exit(0);
})();
