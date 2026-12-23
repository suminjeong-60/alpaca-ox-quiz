const { w, d, errs, shot } = require('./harness.js');
const O = __dirname + '/../out/snk/';
(async () => {
  await new Promise(r => setTimeout(r, 9000));
  const ox = w.__ox; const b = d.getElementById('bots'); if (b) { b.value = '20'; b.dispatchEvent(new w.Event('input')); }
  const st = n => { for (let i = 0; i < n; i++) ox.step(1 / 30); };
  d.getElementById('start').click(); ox.setSpeed(1);
  let g = 0; while (ox.phase !== 'answer' && g++ < 20000) ox.step(1 / 30); st(5);
  const E = ox.ents, occ = ox.occ(), W = ox.W; for (const e of E) if (!e.human) e.bot = null;
  const pool = E.filter(e => !e.human); for (const e of pool.slice(1)) ox.eliminate(e, 'x'); ox.eliminate(ox.me, 'x'); st(60);
  const mv = (e, x, y) => { if (occ[e.gy * W + e.gx] === e.id) occ[e.gy * W + e.gx] = -1; e.gx = x; e.gy = y; occ[y * W + x] = e.id; };
  const s = pool[0], par = s.mesh.root.parent; par.remove(s.mesh.root); s.sp = 'snake'; s.mesh = w.makeAlpacaMesh('#ffffff', 'snake'); par.add(s.mesh.root);
  const items = process.env.ITEMS === '1'; s.gl = items ? 'gm3' : 'none'; s.ti = items ? 'tb2' : 'none'; w.setHat(s, items ? 'hm2' : 'none');
  if (w.applyArena) w.applyArena(process.env.AR || 'jungle'); s.alive = true; mv(s, 8, 3); st(40); if (process.env.BIG) { s.size = 2; st(40); }
  const walk = n => { for (let i = 0; i < n; i++) { s.fx = 0; s.fy = 1; mv(s, s.gx, s.gy + 1); st(8); } };
  const tag = process.env.TAG || 'n', k = s.size > 1 ? 2.4 : 1;
  const V = n => { s.__tgy = 0.35 * k; s.__hk = 0.35; for (const [nm, a] of [['f', 0], ['l', -0.75], ['fs', 0.8], ['s', 1.57], ['b', 3.14]]) shot(O + `${tag}-${n}-${nm}.png`, s, 2.2 * k, a); s.__hk = 2.2; shot(O + `${tag}-${n}-t.png`, s, 1.3 * k, 0.3); };
  if (process.env.UNW) { s.fx = 0; s.fy = 1; mv(s, s.gx, s.gy + 1); st(+process.env.UNW); console.log('c at shot', s.mesh.snk.c.toFixed(2), 'walk', s.mesh.walk, 'kc', s.mesh.bones[0].scale.x.toFixed(2)); V('unw'); } else { walk(3); V('crawl'); }
  console.log('errs', errs.slice(0, 3), 'c', s.mesh.snk.c.toFixed(2)); process.exit(0);
})();
