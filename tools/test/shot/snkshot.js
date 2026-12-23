const { w, d, errs, shot } = require('./harness.js');
const O = __dirname + '/../out/snk/'; require('fs').mkdirSync(O, { recursive: true });
(async () => {
  await new Promise(r => setTimeout(r, 9000));
  const ox = w.__ox; const b = d.getElementById('bots'); if (b) { b.value = '40'; b.dispatchEvent(new w.Event('input')); }
  const st = n => { for (let i = 0; i < n; i++) ox.step(1 / 30); };
  d.getElementById('start').click(); ox.setSpeed(1);
  let g = 0; while (ox.phase !== 'answer' && g++ < 20000) ox.step(1 / 30); st(5);
  const E = ox.ents, occ = ox.occ(), W = ox.W; for (const e of E) if (!e.human) e.bot = null;
  const pool = E.filter(e => !e.human); for (const e of pool.slice(3)) ox.eliminate(e, 'x'); ox.eliminate(ox.me, 'x'); st(60);
  const mv = (e, x, y) => { if (occ[e.gy * W + e.gx] === e.id) occ[e.gy * W + e.gx] = -1; e.gx = x; e.gy = y; occ[y * W + x] = e.id; };
  const conv = (e, sp) => { const par = e.mesh.root.parent; par.remove(e.mesh.root); e.sp = sp; e.mesh = w.makeAlpacaMesh('#ffffff', sp); e.heart = false; par.add(e.mesh.root); e.gl = process.env.GLS || 'none'; e.ti = process.env.TI || 'none'; w.setHat(e, process.env.HAT || 'none'); return e; };
  w.applyArena('jungle'); const s = conv(pool[0], 'snake'); s.alive = true; s.stun = 0; mv(s, 6, 3); s.fx = 0; s.fy = 1; mv(pool[1], 1, 1); mv(pool[2], 2, 1);
  st(40); s.__tgy = 0.35;
  const V = (n, e) => { e.__hk = 0.55; shot(O + n + '-f.png', e, 2.6, 0); shot(O + n + '-s.png', e, 2.6, 1.57); e.__hk = 1.6; shot(O + n + '-t.png', e, 2.2, 0.6); };
  V('0coil', s);
  const step = (dx, dy) => { s.fx = dx; s.fy = dy; mv(s, s.gx + dx, s.gy + dy); };
  step(0, 1); st(4); V('1unwind', s);
  for (let i = 0; i < 4; i++) { step(0, 1); st(8); } V('2crawl', s);
  step(1, 0); st(8); step(1, 0); st(8); step(1, 0); st(4); V('3turn', s);
  st(26); V('4stop', s); st(10); V('5coil', s);
  // gif frames: top-ish view
  const F = O + 'gif/'; require('fs').mkdirSync(F, { recursive: true }); let k = 0; s.__hk = 1.4;
  for (let i = 0; i < 6; i++) { step(0, -1); for (let j = 0; j < 8; j++) { st(1); if (j % 2 === 0) shot(F + String(k++).padStart(3, '0') + '.png', s, 2.8, 0.9); } }
  for (let j = 0; j < 40; j++) { st(1); if (j % 2 === 0) shot(F + String(k++).padStart(3, '0') + '.png', s, 2.8, 0.9); }
  console.log('errs', errs.slice(0, 5), 'crawl', s.mesh.snk && s.mesh.snk.c); process.exit(0);
})();
