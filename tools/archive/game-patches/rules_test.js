// 기술 B 규칙 시험: 범위, 마비, 감속, 두더지 땅속 절반
const base = require('fs').readFileSync('/home/user/site2/model_test.js', 'utf8').split('(async () => {')[0];
eval(base + `(async () => {
  await new Promise(r => setTimeout(r, 500));
  const ox = w.__ox; const b = d.getElementById('bots'); b.value = '20'; b.dispatchEvent(new w.Event('input'));
  d.getElementById('start').click();
  let g = 0; while (ox.phase !== 'answer' && g++ < 3000) ox.step(1 / 30);
  const E = ox.ents, occ = ox.occ(), W = ox.W, Hh = ox.H;
  const res = {};
  function clear() { for (const e of E) { if (e.under) e.under = 0; } occ.fill(-1); for (const e of E) { e.gx = -50; e.gy = -50; e.spitBan = 0; e.slow = 0; e.spitCd = 0; e.kickCd = 0; e.jumpCd = 0; e.shield = false; e.alive = true; e.size = 1; e.stun = 0; e.bot = null; e.ride = -1; e.rider = -1; e.fly = null; e.jump = null; } ox.ents.forEach(e => e.bot = null); }
  function put(e, x, y) { e.gx = x; e.gy = y; occ[y * W + x] = e.id; e.rx = x - W/2 + .5; e.rz = y - Hh/2 + .5; }
  function run(sec) { for (let i = 0; i < sec * 30; i++) { ox.step(1 / 30); } }
  const cx = 12, cy = 12;
  function scene(sp, spots) { clear(); const a = E[1]; a.sp = sp; a.fx = 0; a.fy = -1; put(a, cx, cy); const ts = spots.map((p, i) => { const t = E[2 + i]; t.sp = 'alpaca'; put(t, cx + p[0], cy + p[1]); return t; }); ox.skillB(a); run(1.2); return { a, ts }; }
  ox.setSpeed(1);
  // 시간은 멈추고 규칙만 보려고 answer 단계 유지
  let r = scene('cat', [[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,-1],[2,0],[0,-2]]); res.cat = r.ts.map(t => t.spitBan > 0 ? 1 : 0).join('');
  r = scene('bichon', [[0,-1],[0,-2],[0,-3],[0,-4],[1,-1]]); res.bichon = r.ts.map(t => t.spitBan > 0 ? 1 : 0).join('');
  r = scene('bird', [[0,-1]]); res.bird1 = r.ts[0].spitBan > 0; r = scene('bird', [[0,-2]]); res.bird2 = r.ts[0].spitBan > 0;
  r = scene('lizard', [[0,-3]]); res.lizard = [r.ts[0].spitBan > 0, r.ts[0].slow > 0];
  r = scene('alpaca', [[0,-2]]); res.alpaca = [r.ts[0].spitBan > 0, !!r.ts[0].slow];
  // 마비 중 기술 금지
  const t = r.ts[0]; t.sp = 'bichon'; t.fx = 0; t.fy = 1; const sc0 = t.sc || 0, kc0 = t.kc || 0, jc0 = t.jc || 0; ox.skillB(t); ox.skillA(t); w.__ox.step(0); res.banB = (t.sc || 0) === sc0; res.banA = (t.kc || 0) === kc0;
  // 두더지
  clear(); const m = E[3]; m.sp = 'mole'; put(m, cx, cy); m.spitBan = 5; m.kickCd = 0; ox.skillA(m); res.moleUnder = m.under;
  m.under = 0; occ[cy*W+cx] = m.id; m.spitBan = 0; m.kickCd = 0; ox.skillA(m); res.moleUnderNormal = m.under;
  // 낼름 감속: 사람 아닌 캐릭터 cdMul
  console.log(JSON.stringify(res), 'phase', ox.phase, 'errors', errs);
})();`);
