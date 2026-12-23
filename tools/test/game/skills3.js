const { w, d, errs } = require('./base.js');
(async () => {
  await new Promise(r => setTimeout(r, 6000));
  const ox = w.__ox; const b = d.getElementById('bots'); if (b) { b.value = '30'; b.dispatchEvent(new w.Event('input')); }
  d.getElementById('start').click(); ox.setSpeed(1);
  let g = 0; while (ox.phase !== 'answer' && g++ < 20000) ox.step(1 / 30);
  for (let i = 0; i < 45; i++) ox.step(1 / 30);
  const E = ox.ents, occ = ox.occ();
  for (const e of E) if (!e.human) e.bot = null; // 봇 멈추기
  const st = (n) => { for (let i = 0; i < n; i++) { ox.step(1 / 30); if (ox.phase !== 'answer') break; } };
  function setup(sp, tsp) {
    const a = E.find(e => e.alive && !e.human && !e._used); a._used = 1; a.sp = sp;
    for (let y = 1; y < 14; y++) for (let x = 1; x < 17; x++) { const ok = [0, 1, 2, 3, 4].every(k => occ[y * ox.W + x + k] < 0) && [0,1,2].every(k => occ[(y+1) * ox.W + x + k] < 0); if (!ok) continue;
      const t = E.find(e => e.alive && !e.human && !e._used && e !== a); t._used = 1; if (tsp) t.sp = tsp;
      const pl = (e, xx) => { occ[e.gy * ox.W + e.gx] = -1; e.gx = xx; e.gy = y; occ[y * ox.W + xx] = e.id; };
      pl(a, x); pl(t, x + 1); for (const e of [a, t]) { e.fx = 1; e.fy = 0; e.kickCd = 0; e.spitCd = 0; e.spitBan = 0; e.stun = 0; e.jumpCd = 0; e.shield = false; e.moveCd = 0; }
      return [a, t, x, y]; }
  }
  const out = {};
  let [tu, tt, x] = setup('turtle'); ox.skillA(tu); out.turtleA = { pushed: tt.gx - (x + 1), stun: tt.stun > 0 };
  [tu, tt, x] = setup('turtle'); tu.fx = -1; ox.skillB(tu); out.turtleB = { shell: tu.shell, move: ox.tryMove(tu, 0, 1), cd: tu.spitCd };
  tt.sp = 'fox'; tt.fx = -1; tt.kickCd = 0; ox.skillA(tt); out.turtleB.pushedWhileShell = tu.gx - x; // 여우 꼬리치기로 밀기
  st(95); out.turtleB.after3s = { shell: +tu.shell.toFixed(2), again: (ox.skillB(tu), tu.shell > 0) }; st(50); ox.skillB(tu); out.turtleB.after45 = tu.shell > 0;
  let [sq, sqt, xs] = setup('squirrel'); ox.skillA(sq); out.squirrelA = { pushed: sqt.gx - (xs + 1), ban: +sqt.spitBan.toFixed(1), jump: !!sq.jump };
  [sq, sqt, xs] = setup('squirrel'); ox.skillB(sq); out.squirrelB = { stun: +sqt.stun.toFixed(1), ban: +sqt.spitBan.toFixed(1), charm: sqt.charm };
  let [ka, kt, xk] = setup('kangaroo'); ox.skillA(ka); out.kangarooA = { pushed: kt.gx - (xk + 1) };
  [ka, kt, xk] = setup('kangaroo'); ox.skillB(ka); out.kangarooB = { stun: kt.stun, stars: kt.stars };
  let [sn, snt] = setup('snake'); ox.skillB(sn); out.snakeB = { poison: snt.poison, slow: snt.slow }; snt.moveCd = 0; ox.tryMove(snt, 0, 1); out.snakeB.moveCd = +snt.moveCd.toFixed(3);
  let [ra, rt, xr] = setup('rabbit'); ox.skillA(ra); out.rabbitA = { pushed: rt.gx - (xr + 1) };
  [ra, rt] = setup('rabbit'); ox.skillB(ra); out.rabbitB = { ban: rt.spitBan, jumpBlocked: (rt.jumpCd = 0, ox.jump(rt), !rt.jump) };
  // 토끼 → 거북이 타기
  let [rb, tur, xm, ym] = setup('rabbit', 'turtle'); ox.jump(rb);
  out.mount = { ride: rb.ride === tur.id, mount: rb.mount, rider: tur.rider === rb.id, cell: [rb.gx - tur.gx, rb.gy - tur.gy] };
  tur.moveCd = 0; ox.tryMove(tur, 0, 1); out.mount.turtleCd = +tur.moveCd.toFixed(3); st(10); out.mount.follow = [rb.gx === tur.gx && rb.gy === tur.gy];
  rb.jumpCd = 0; ox.jump(rb); out.mount.selfOff = rb.ride !== tur.id; rb.moveCd = 0; out.mount.selfMove = ox.tryMove(rb, 1, 0);
  tur.kickCd = 0; ox.skillA(tur); out.mount.offBySkill = rb.ride < 0 && !rb.mount;
  // 다시 타고 침묵에 맞으면 떨어짐
  st(15); const tx = tur.gx, ty = tur.gy; rb.fx = tur.gx - rb.gx; rb.fy = tur.gy - rb.gy; const adj = Math.abs(rb.fx) + Math.abs(rb.fy) === 1; rb.jumpCd = 0; rb.spitBan = 0; ox.jump(rb); out.mount.remount = adj ? rb.ride === tur.id : 'not adjacent';
  // 다른 토끼가 거북이를 침묵
  let [r2, t2] = setup('rabbit', 'turtle'); ox.jump(r2); const ok2 = r2.ride === t2.id; let [r3] = setup('rabbit');
  occ[r3.gy * ox.W + r3.gx] = -1; r3.gx = t2.gx - 0; r3.gy = t2.gy + 1; occ[r3.gy * ox.W + r3.gx] = r3.id; r3.fx = 0; r3.fy = -1; ox.skillB(r3); out.mount.offBySilence = ok2 && r2.ride < 0;
  // 낙타: 여우가 올라탐
  let [fx, ca] = setup('fox', 'camel'); ox.jump(fx); out.camel = { ride: fx.ride === ca.id }; ca.moveCd = 0; ox.tryMove(ca, 0, 1); out.camel.cd = +ca.moveCd.toFixed(3);
  const [n1] = setup('alpaca'); n1.moveCd = 0; ox.tryMove(n1, 0, 1); out.normalCd = +n1.moveCd.toFixed(3);
  console.log(JSON.stringify(out, null, 0)); console.log('errors', errs.filter(e => !/toDataURL/.test(e)).slice(0, 6)); process.exit(0);
})();
