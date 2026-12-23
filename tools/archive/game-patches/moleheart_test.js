const base = require('fs').readFileSync('/home/user/site2/model_test.js', 'utf8').split('(async () => {')[0];
eval(base + `(async () => {
  await new Promise(r => setTimeout(r, 500));
  const ox = w.__ox; const b = d.getElementById('bots'); b.value = '20'; b.dispatchEvent(new w.Event('input'));
  d.getElementById('start').click();
  let g = 0; while (ox.phase !== 'answer' && g++ < 3000) ox.step(1 / 30);
  const E = ox.ents, occ = ox.occ(), W = ox.W, Hh = ox.H, res = {};
  function clear() { occ.fill(-1); for (const e of E) { e.under = 0; e.gx = -50; e.gy = -50; e.spitBan = 0; e.slow = 0; e.spitCd = 0; e.kickCd = 0; e.shield = false; e.alive = true; e.size = 1; e.stun = 0; e.shock = 0; e.bot = null; e.ride = -1; e.rider = -1; e.fly = null; e.jump = null; e.heart = false; } }
  function put(e, x, y) { e.gx = x; e.gy = y; occ[y * W + x] = e.id; e.rx = x - W/2 + .5; e.rz = y - Hh/2 + .5; }
  function run(sec) { for (let i = 0; i < sec * 30; i++) ox.step(1 / 30); }
  // 1) 두더지 튀어나오기
  clear(); const m = E[1], v = E[2], n1 = E[3]; m.sp = 'mole'; v.sp = 'alpaca'; put(v, 6, 6); put(n1, 7, 6); m.gx = 6; m.gy = 6; m.under = 1; ox.emerge(m);
  res.mole = { victimMoved: [v.gx, v.gy], victimDist: Math.abs(v.gx - 6) + Math.abs(v.gy - 6), victimBan: v.spitBan, moleAt: [m.gx, m.gy], moleDist: Math.abs(m.gx - 6) + Math.abs(m.gy - 6), moleBan: m.spitBan, occOk: occ[v.gy*W+v.gx] === v.id && occ[m.gy*W+m.gx] === m.id };
  // 2) 보물상자: 알파카 침 두 번
  clear(); const a = E[1]; a.sp = 'alpaca'; a.fx = 0; a.fy = -1; put(a, 5, 9); ox.chests.length = 0; const C = ox.chestNew(false); Object.assign(C, { x: 5, y: 7, open: false, hits: 0, taken: false });
  ox.skillB(a); run(0.8); res.hits1 = C.hits; a.spitCd = 0; ox.skillB(a); run(0.8); res.open = C.open;
  // 3) 다른 종 한 번씩: 비숑 짖기·고양이 하악질·뱁새 부리
  for (const [sp, dx, dy] of [['bichon', 0, -3], ['cat', 1, 1], ['bird', 0, -1], ['lizard', 0, -2]]) { clear(); const c = E[1]; c.sp = sp; c.fx = 0; c.fy = -1; put(c, 5, 9); ox.chests.length = 0; const C2 = ox.chestNew(false); Object.assign(C2, { x: 5 + dx, y: 9 + dy, open: false, hits: 0, taken: false }); ox.skillB(c); run(1); res['hit_' + sp] = C2.hits; }
  // 4) 하트 줍기
  clear(); ox.chests.length = 0; const C3 = ox.chestNew(false); Object.assign(C3, { x: 8, y: 8, open: true, hits: 2, taken: false }); const p = E[4]; put(p, 9, 8); ox.tryMove(p, -1, 0); run(0.1); res.heart = [p.heart, C3.taken, ox.silvers.has(p), p.mesh.mat.color.getHexString()];
  // 5) 하트가 있으면 벽 밖으로 안 떨어져요
  p.gx = -1; ox.eliminate(p, 'x'); res.heartNoFall = [p.alive, p.gx, p.gy];
  console.log(JSON.stringify(res), 'errors', errs);
})();`);
