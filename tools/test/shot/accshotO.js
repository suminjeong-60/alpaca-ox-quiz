const { w, d, errs, shot } = require('./harness.js');
const O = process.env.O || __dirname + '/../out/'; require('fs').mkdirSync(O, { recursive: true });
(async () => {
  await new Promise(r => setTimeout(r, 9000));
  const ox = w.__ox; const b = d.getElementById('bots'); if (b) { b.value = '40'; b.dispatchEvent(new w.Event('input')); }
  const st = n => { for (let i = 0; i < n; i++) ox.step(1 / 30); };
  d.getElementById('start').click(); ox.setSpeed(1);
  let g = 0; while (ox.phase !== 'answer' && g++ < 20000) ox.step(1 / 30); st(5);
  const E = ox.ents, occ = ox.occ(), W = ox.W; for (const e of E) if (!e.human) e.bot = null;
  const pool = E.filter(e => !e.human); for (const e of pool.slice(20)) ox.eliminate(e, 'x'); ox.eliminate(ox.me, 'x'); st(60);
  if (w.applyArena) w.applyArena('jungle'); st(5);
  const HAT = process.env.HAT || 'straw', GL = process.env.GLS || 'g_black', TI = process.env.TI || 't_red';
  const conv = (e, sp) => { const par = e.mesh.root.parent; par.remove(e.mesh.root); e.sp = sp; e.mesh = w.makeAlpacaMesh('#ffffff', sp); e.baseColor = '#ffffff'; e.heart = false; par.add(e.mesh.root); e.gl = GL; e.ti = TI; w.setHat(e, HAT); return e; };
  const sps = (process.env.SP || 'alpaca,cat,bichon,bird,lizard,mole,penguin,fox,wolf,rabbit,kangaroo,camel,snake,turtle,squirrel').split(',');
  const mv = (e, x, y) => { if (occ[e.gy * W + e.gx] === e.id) occ[e.gy * W + e.gx] = -1; e.gx = x; e.gy = y; occ[y * W + x] = e.id; };
  for (let i = 0; i < sps.length; i++) { const e = conv(pool[i], sps[i]); e.alive = true; e.stun = 0; mv(e, 2 + (i % 5) * 4, 2 + Math.floor(i / 5) * 4); e.fx = 0; e.fy = 1; }
  st(60);
  for (let i = 0; i < sps.length; i++) { const e = pool[i]; e.fx = 0; e.fy = 1; e.__tgy = e.mesh.G.head[0] * 0.75; st(2); shot(O + 'acc-f-' + sps[i] + '.png', e, 2.4, 0.0); shot(O + 'acc-s-' + sps[i] + '.png', e, 2.4, 1.25); }
  console.log('errs', errs.slice(0, 5)); process.exit(0);
})();
