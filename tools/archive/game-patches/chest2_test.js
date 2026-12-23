const base = require('fs').readFileSync('/home/user/site2/model_test.js', 'utf8').split('(async () => {')[0];
eval(base + `(async () => {
  await new Promise(r => setTimeout(r, 500));
  const ox = w.__ox; const b = d.getElementById('bots'); b.value = '20'; b.dispatchEvent(new w.Event('input'));
  d.getElementById('mkRoom').click(); d.getElementById('start').click();
  let g = 0; while (ox.phase !== 'answer' && g++ < 3000) ox.step(1 / 30);
  const E = ox.ents, occ = ox.occ(), W = ox.W, Hh = ox.H, res = {};
  function clear() { occ.fill(-1); ox.chests.length = 0; for (const e of E) { e.under = 0; e.gx = -50; e.gy = -50; e.spitBan = 0; e.spitCd = 0; e.kickCd = 0; e.jumpCd = 0; e.shield = false; e.frozen = false; e.alive = true; e.size = 1; e.stun = 0; e.shock = 0; e.bot = null; e.ride = -1; e.rider = -1; e.rideC = null; e.fly = null; e.jump = null; e.heart = false; e.fear = false; e.leashBy = -1; e.leashOn = -1; } }
  function put(e, x, y) { e.gx = x; e.gy = y; occ[y * W + x] = e.id; e.rx = x - W/2 + .5; e.rz = y - Hh/2 + .5; }
  function chest(x, y) { const c = ox.chestNew(false); Object.assign(c, { x, y, open: false, hits: 0, taken: false, rider: -1 }); return c; }
  function run(sec) { for (let i = 0; i < sec * 30; i++) ox.step(1 / 30); }
  clear(); let a = E[1]; put(a, 5, 6); let c = chest(6, 6); res.blocked = !ox.tryMove(a, 1, 0) && a.gx === 5;
  clear(); a = E[1]; a.sp = 'alpaca'; a.fx = -1; a.fy = 0; put(a, 5, 6); c = chest(6, 6); ox.skillA(a); res.kickChest = c.x - 6;
  clear(); a = E[1]; a.sp = 'cat'; a.fx = 1; a.fy = 0; put(a, 5, 6); c = chest(6, 6); ox.skillA(a); res.punchChest = c.x - 6;
  clear(); a = E[1]; a.sp = 'mole'; c = chest(6, 6); a.gx = 6; a.gy = 6; a.under = 1; ox.emerge(a); res.moleFling = [Math.abs(c.x - 6) + Math.abs(c.y - 6), Math.abs(a.gx - 6) + Math.abs(a.gy - 6)];
  clear(); a = E[1]; a.sp = 'lizard'; a.fx = 1; a.fy = 0; put(a, 5, 6); c = chest(6, 6); ox.skillA(a); res.rideChest = [!!a.rideC, a.gx, c.rider === a.id]; run(3.3); res.afterRide = [!!a.rideC, a.gx, a.gy, occ[a.gy * W + a.gx] === a.id];
  clear(); const h = E[1], p1 = E[2]; h.fx = 1; h.fy = 0; put(h, 4, 6); c = chest(5, 6); put(p1, 6, 6); h.fear = true; h.fearCd = 0; ox.fearTick(0.05); res.fearChain = [c.x, p1.gx];
  // 상자가 나오는 자리: 줄어든 자리 포함 원래 땅 안
  let inField = 0; for (let i = 0; i < 200; i++) { ox.chests.length = 0; occ.fill(-1); const k = ox.chestNew(false); if (k && ((k.x >= 1 && k.x < 11) || (k.x >= 13 && k.x < 23)) && k.y >= 2 && k.y < 12) inField++; } res.spawnInOriginal = inField;
  console.log(JSON.stringify(res), 'errors', errs);
})();`);
