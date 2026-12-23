const { w, d, errs } = require('./harness.js');
(async () => {
  await new Promise(r => setTimeout(r, 9000));
  const ox = w.__ox; const b = d.getElementById('bots'); if (b) { b.value = '99'; b.dispatchEvent(new w.Event('input')); }
  const st = n => { for (let i = 0; i < n; i++) ox.step(1 / 30); };
  d.getElementById('start').click(); ox.setSpeed(1);
  let g = 0; while (ox.phase !== 'answer' && g++ < 20000) ox.step(1 / 30);
  const SP = process.env.SP || 'snake';
  for (const e of ox.ents) { const par = e.mesh.root.parent; par.remove(e.mesh.root); e.sp = SP; e.mesh = w.makeAlpacaMesh('#ffffff', SP); par.add(e.mesh.root); w.setHat(e, 'none'); }
  st(30); let t = performance.now(); const n0 = ox.ents.filter(e => e.mesh.snk && e.mesh.snk.c > 0).length;
  let crawlMax = 0; for (let i = 0; i < 150; i++) { ox.step(1 / 30); crawlMax = Math.max(crawlMax, ox.ents.filter(e => e.mesh.snk && e.mesh.snk.c > 0.5).length); }
  if (w.snakeCrawl) { const ss = ox.ents.filter(e => e.mesh.snk); for (const e of ss) { e.mesh.snk.hold = 1; e.mesh.walk = 1; } let t2 = performance.now(); for (let i = 0; i < 50; i++) for (const e of ss) { e.mesh.walk = 1; e.mesh.root.position.x += 0.01; w.snakeCrawl(e, e.mesh, 1 / 30); } console.log('snakeCrawl ms per frame for', ss.length, ((performance.now() - t2) / 50).toFixed(2)); }
  console.log(SP, 'ms/step', ((performance.now() - t) / 150).toFixed(1), 'crawling max', crawlMax, 'alive', ox.ents.filter(e => e.alive).length, 'errs', errs.slice(0, 3)); process.exit(0);
})();
