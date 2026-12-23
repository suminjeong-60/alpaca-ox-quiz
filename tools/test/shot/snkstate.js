const { w, d, errs, shot } = require('./harness.js');
const O = __dirname + '/../out/snk/';
(async () => {
  await new Promise(r => setTimeout(r, 9000));
  const ox = w.__ox; const b = d.getElementById('bots'); if (b) { b.value = '20'; b.dispatchEvent(new w.Event('input')); }
  const st = n => { for (let i = 0; i < n; i++) ox.step(1 / 30); };
  d.getElementById('start').click(); ox.setSpeed(1);
  let g = 0; while (ox.phase !== 'answer' && g++ < 20000) ox.step(1 / 30); st(5);
  const E = ox.ents, occ = ox.occ(), W = ox.W; for (const e of E) if (!e.human) e.bot = null;
  const pool = E.filter(e => !e.human); for (const e of pool.slice(3)) ox.eliminate(e, 'x'); ox.eliminate(ox.me, 'x'); st(60);
  const mv = (e, x, y) => { if (occ[e.gy * W + e.gx] === e.id) occ[e.gy * W + e.gx] = -1; e.gx = x; e.gy = y; occ[y * W + x] = e.id; };
  const par = pool[0].mesh.root.parent; const s = pool[0]; par.remove(s.mesh.root); s.sp = 'snake'; s.mesh = w.makeAlpacaMesh('#ffffff', 'snake'); par.add(s.mesh.root); w.setHat(s, 'hm2'); s.gl = 'gm3'; s.ti = 'tb2'; w.setHat(s, 'hm2');
  s.alive = true; mv(s, 6, 3); mv(pool[1], 6, 9); st(30);
  const walk = n => { for (let i = 0; i < n; i++) { s.fx = 0; s.fy = 1; mv(s, s.gx, s.gy + 1); st(8); } };
  const R = {}; const c = () => +s.mesh.snk.c.toFixed(2);
  walk(2); R.walking = c();
  s.frozen = true; st(15); R.frozen = c(); s.frozen = false; walk(2); R.afterIce = c();
  s.stun = 2; st(15); R.stun = c(); s.stun = 0; walk(2);
  s.dance = true; st(15); R.dance = c(); s.dance = false; walk(2);
  s.fly = { c: 'eagle', t: 0, d: 3, fx: s.rx, fz: s.rz }; st(10); R.grab = c(); st(80); walk(2);
  try { w.skillB && w.skillB(s); st(10); R.skillB = 'ok ' + c(); } catch (e) { R.skillB = String(e); }
  try { w.skillA && w.skillA(s); st(10); R.skillA = 'ok ride ' + s.ride + ' ' + c(); } catch (e) { R.skillA = String(e); }
  s.ride = -1; s.fall = null; s.alive = true; s.mesh.root.visible = true; mv(s, 10, 3); st(40); s.size = 2; st(30); for (let i = 0; i < 3; i++) { s.fx = 0; s.fy = 1; mv(s, s.gx, s.gy + 1); st(3); R['g' + i] = [c(), +s.mesh.walk.toFixed(1), s.stun, s.gy, !!s.jump, !!s.fall, s.alive, s.ride]; } R.giant = c(); s.__tgy = 0.8; s.__hk = 0.6; shot(O + 'giant-s.png', s, 6, 1.57); shot(O + 'giant-f.png', s, 6, 0.5);
  s.size = 1; st(30); walk(2); s.__tgy = 0.35; shot(O + 'acc-crawl.png', s, 2.6, 1.2);
  console.log(JSON.stringify(R), 'errs', errs.slice(0, 5)); process.exit(0);
})();
