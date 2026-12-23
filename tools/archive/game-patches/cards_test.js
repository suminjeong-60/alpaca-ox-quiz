const base = require('fs').readFileSync('/home/user/site2/model_test.js', 'utf8').split('(async () => {')[0];
eval(base + `(async () => {
  await new Promise(r => setTimeout(r, 500));
  const ox = w.__ox; const b = d.getElementById('bots'); b.value = '20'; b.dispatchEvent(new w.Event('input'));
  d.getElementById('start').click();
  let g = 0; while (ox.phase !== 'answer' && g++ < 3000) ox.step(1 / 30);
  const E = ox.ents, occ = ox.occ(), W = ox.W, Hh = ox.H, res = {};
  function clear() { occ.fill(-1); for (const e of E) { e.under = 0; e.gx = -50; e.gy = -50; e.spitBan = 0; e.spitCd = 0; e.kickCd = 0; e.jumpCd = 0; e.shield = false; e.frozen = false; e.alive = true; e.size = 1; e.stun = 0; e.shock = 0; e.bot = null; e.ride = -1; e.rider = -1; e.fly = null; e.jump = null; e.heart = false; e.fear = false; e.dj = false; e.leashBy = -1; e.leashOn = -1; } }
  function put(e, x, y) { e.gx = x; e.gy = y; occ[y * W + x] = e.id; e.rx = x - W/2 + .5; e.rz = y - Hh/2 + .5; }
  function run(sec) { for (let i = 0; i < sec * 30; i++) ox.step(1 / 30); }
  // 뒷발차기 2칸 / 뒤가 막히면 1칸
  clear(); let a = E[1], t = E[2]; a.sp = 'alpaca'; a.fx = 0; a.fy = -1; put(a, 6, 6); put(t, 6, 7); ox.skillA(a); res.kick2 = t.gy - 7;
  clear(); a = E[1]; t = E[2]; const blk = E[3]; a.sp = 'alpaca'; a.fx = 0; a.fy = -1; put(a, 6, 6); put(t, 6, 7); put(blk, 6, 9); ox.skillA(a); res.kick1 = t.gy - 7;
  // 뱁새 2단 점프
  clear(); const bd = E[1]; bd.sp = 'bird'; bd.fx = 1; bd.fy = 0; put(bd, 5, 6); ox.jump(bd); const x1 = bd.gx; run(0.1); ox.jump(bd); const x2 = bd.gx; run(0.1); ox.jump(bd); const x3 = bd.gx; res.birdDJ = [x1 - 5, x2 - 5, x3 - 5];
  clear(); const al = E[1]; al.sp = 'alpaca'; al.fx = 1; al.fy = 0; put(al, 5, 6); ox.jump(al); run(0.1); ox.jump(al); res.alpacaNoDJ = al.gx - 5;
  // 공포: 정면 줄 통째로 뒤로
  clear(); const h = E[1], p1 = E[2], p2 = E[3], p3 = E[4]; h.fx = 1; h.fy = 0; put(h, 4, 6); put(p1, 5, 6); put(p2, 6, 6); put(p3, 8, 6); h.fear = true; h.fearCd = 0; ox.fearTick(0.05); res.fear1 = [p1.gx, p2.gx, p3.gx, p1.fx]; h.fearCd = 0; ox.fearTick(0.05); res.fear2 = [p1.gx, p2.gx, p3.gx];
  // 보물상자 5개 카드
  ox.chests.length = 0; for (let i = 0; i < 5; i++) ox.chestNew(true); res.chests = ox.chests.length + ' distinct ' + new Set(ox.chests.map(c => c.x + ',' + c.y)).size;
  // 카드 목록에 들어있는지
  console.log(JSON.stringify(res), 'errors', errs);
})();`);
