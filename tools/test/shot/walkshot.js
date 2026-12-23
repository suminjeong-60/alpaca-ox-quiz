const { w, d, errs, shot } = require('./harnessW.js');
const O = process.env.ODIR || '/tmp/walk/';
require('fs').mkdirSync(O, { recursive: true });
(async () => {
  await new Promise(r => setTimeout(r, +process.env.WAIT || 25000));
  const ox = w.__ox; const st = n => { for (let i = 0; i < n; i++) ox.step(1 / 30); };
  d.getElementById('start').click(); ox.setSpeed(1);
  let g = 0; while (ox.phase !== 'answer' && g++ < 20000) ox.step(1 / 30); st(5);
  const E = ox.ents, occ = ox.occ(), W = ox.W; for (const e of E) if (!e.human) e.bot = null;
  const pool = E.filter(e => !e.human); for (const e of pool.slice(20)) ox.eliminate(e, 'x'); ox.eliminate(ox.me, 'x'); st(60);
  const conv = (e, sp) => { const par = e.mesh.root.parent; par.remove(e.mesh.root); e.sp = sp; e.mesh = w.makeAlpacaMesh('#ffffff', sp); e.heart = false; par.add(e.mesh.root); w.setHat(e, 'straw'); e.gl = 'g_black'; e.ti = 't_red'; return e; };
  const sps = (process.env.SP || 'alpaca,camel,cat,bichon,fox,wolf,lizard,turtle').split(',');
  const mv = (e, x, y) => { if (occ[e.gy * W + e.gx] === e.id) occ[e.gy * W + e.gx] = -1; e.gx = x; e.gy = y; occ[y * W + x] = e.id; };
  const L = []; for (let i = 0; i < sps.length; i++) { const e = conv(pool[i], sps[i]); e.alive = true; e.stun = 0; mv(e, 1, 1 + i); e.fx = 1; e.fy = 0; L.push(e); }
  st(40);
  for (let k = 0; k < 6; k++) { for (const e of L) { mv(e, e.gx + 1, e.gy); e.fx = 1; e.fy = 0; } for (let f = 0; f < 4; f++) ox.step(1 / 30); }
  for (let i = 0; i < L.length; i++) { const e = L[i]; e.__tgy = e.mesh.G.head[0] * 0.6; for (const [nm, a] of [['s', 1.57]]) shot(O + 'walk-' + nm + '-' + sps[i] + '.png', e, 3.4, a); }
  console.log('gait', L.map(e => e.sp + ':' + !!e.mesh.gait).join(' '), 'errs', errs.slice(0, 4)); process.exit(0);
})();
