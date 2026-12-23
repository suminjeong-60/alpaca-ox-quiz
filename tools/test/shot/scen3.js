const { w, d, errs, shot } = require('./harness.js');
const O = __dirname + '/../out/';
(async () => {
  await new Promise(r => setTimeout(r, 9000));
  const ox = w.__ox; const b = d.getElementById('bots'); if (b) { b.value = '90'; b.dispatchEvent(new w.Event('input')); }
  const st = n => { for (let i = 0; i < n; i++) ox.step(1 / 30); };
  d.querySelector(`#spk button[data-k="rabbit"]`).click(); d.getElementById('start').click(); ox.setSpeed(1);
  let g = 0; while (ox.phase !== 'answer' && g++ < 20000) ox.step(1 / 30); st(5);
  const E = ox.ents, occ = ox.occ(), W = ox.W;
  for (const e of E) if (!e.human) e.bot = null;
  console.log('species', [...new Set(E.map(e => e.sp))].join(','));
  // 판 가운데 빈 줄을 만들어 쓰기
  const mv = (e, x, y) => { if (occ[e.gy * W + e.gx] === e.id) occ[e.gy * W + e.gx] = -1; const o = occ[y * W + x]; if (o >= 0 && o !== e.id) { const t = E[o]; const free = occ.findIndex((v, i) => v < 0 && (i % W < 3 || i % W > W - 4)); occ[free] = t.id; t.gx = free % W; t.gy = Math.floor(free / W); t.rx = t.gx * 1 - 11.5; } e.gx = x; e.gy = y; occ[y * W + x] = e.id; };
  const prep = e => { e.kickCd = 0; e.spitCd = 0; e.spitBan = 0; e.stun = 0; e.jumpCd = 0; e.alive = true; };
  const conv = (e, sp) => { const par = e.mesh.root.parent; par.remove(e.mesh.root); e.sp = sp; e.mesh = w.makeAlpacaMesh('#ffffff', sp); e.baseColor = '#ffffff'; e.heart = false; par.add(e.mesh.root); return e; };
  let ci = 0; const pool = E.filter(e => !e.human);
  for (const e of pool.slice(12)) ox.eliminate(e, 'x'); for (const e of E) e.heart = false; st(60);
  const find = sp => conv(pool[ci++], sp);
  // A: 토끼(나)가 거북이 위에
  const T = find('turtle'); T._u = 1; const me = ox.me; prep(me); prep(T);
  mv(T, 10, 6); mv(me, 10, 5); me.fx = 0; me.fy = 1; T.fx = 0; T.fy = 1; st(20); ox.jump(me); st(25);
  shot(O + 'ride-turtle.png', T, 2.8, 0.8); console.log('ride', me.ride === T.id);
  ox.skillA(T); st(25); // 거북이가 기술 쓰면 떨어짐
  T.kickCd = 0; T.spitCd = 0; ox.skillB(T); st(12); shot(O + 'turtle-shell.png', T, 2.6, 0.7); console.log('shell', T.shell);
  // C: 뱀 맹독
  const S = find('snake'), X1 = pool[8]; S._u = X1._u = 1; prep(S); prep(X1); mv(S, 5, 9); mv(X1, 6, 9); S.fx = 1; S.fy = 0; X1.fx = -1; X1.fy = 0; st(20); ox.skillB(S); st(25); shot(O + 'snake-poison.png', X1, 2.6, 0.6); console.log('poison', X1.poison);
  // D: 캥거루 더블펀치
  const K = find('kangaroo'), X2 = pool[9]; K._u = X2._u = 1; prep(K); prep(X2); mv(K, 15, 9); mv(X2, 16, 9); K.fx = 1; K.fy = 0; X2.fx = -1; X2.fy = 0; st(20); console.log('kcol', K.mesh.mat.color.getHexString(), K.mesh.mat.emissive.getHexString(), K.poison, K.shock, K.baseColor); ox.skillB(K); st(9); shot(O + 'kangaroo-punch.png', K, 3.2, 0.9); st(15); shot(O + 'kangaroo-stars.png', X2, 2.6, 0.5); console.log('stars', X2.stars);
  // E: 다람쥐 춤
  const Q = find('squirrel'), X3 = pool[10]; Q._u = X3._u = 1; prep(Q); prep(X3); mv(Q, 18, 4); mv(X3, 19, 4); Q.fx = 0; Q.fy = 1; st(20); ox.skillB(Q); st(14); shot(O + 'squirrel-dance.png', Q, 2.6, 0.4); st(10); shot(O + 'squirrel-charm.png', X3, 2.6, 0.6); console.log('charm', X3.charm); st(100); Q.fx = 1; Q.fy = 0; st(20); shot(O + 'squirrel-side.png', Q, 2.8, 2.6);
  // 거북이·다람쥐 정면

  console.log('errs', errs.slice(0, 5)); process.exit(0);
})();
