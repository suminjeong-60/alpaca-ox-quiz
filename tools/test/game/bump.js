const { w, d, errs } = require('./base.js');
(async () => {
  await new Promise(r => setTimeout(r, 4000));
  const ox = w.__ox; const b = d.getElementById('bots'); if (b) { b.value = '20'; b.dispatchEvent(new w.Event('input')); }
  d.getElementById('start').click(); ox.setSpeed(3);
  let g = 0; while (ox.phase !== 'answer' && g++ < 20000) ox.step(1 / 30);
  ox.startHidden(1);
  const W = ox.W, occ = ox.occ(); const me = ox.me, R = {};
  // 시험용으로 얼음을 직접 만들어요: 가운데 (10,6)~(12,6) 3×1 덩이
  ox.hidWhite.clear(); for (const x of [10, 11, 12]) ox.hidWhite.add(6 * W + x);
  // 주변 캐릭터 치우기
  const free = (x, y) => { const o = occ[y * W + x]; if (o >= 0 && ox.ents[o] !== me) { const t = ox.ents[o]; ox.eliminate(t, ''); } };
  for (let x = 7; x <= 14; x++) for (let y = 4; y <= 8; y++) free(x, y);
  const pl = (e, x, y) => { for (const k of [0,1]) {} e.stun = 0; e.jumpCd = 0; e.spitBan = 0; e.frozen = false; e.leashBy = -1; e.ride = -1; e.under = 0; e.ghost = false; e._iceOK = true; ox.ents.forEach(()=>{}); };
  // 나를 (9,6)에 두고 오른쪽 보기
  const place = (e, x, y) => { e._iceOK = true; const occ2 = ox.occ(); for (let i = 0; i < occ2.length; i++) if (occ2[i] === e.id) occ2[i] = -1; e.gx = x; e.gy = y; occ2[y * W + x] = e.id; e._iceOK = false; };
  place(me, 9, 6); me.fx = 1; me.fy = 0; me.stun = 0; me.jumpCd = 0;
  R.walkBlocked = !ox.tryMove(me, 1, 0) && me.gx === 9;
  ox.jump(me); R.jumpOn = [me.gx, me.gy];
  // 다른 캐릭터를 (9,6)에 두고 오른쪽을 보고 점프 → 나는 (11,6)으로, 그 캐릭터는 (9,6) 그대로
  const t = ox.ents.find(e => e.alive && e !== me && !e.human);
  place(t, 9, 6); t.fx = 1; t.fy = 0; t.stun = 0; t.jumpCd = 0; t.spitBan = 0; t.leashBy = -1;
  ox.jump(t);
  R.bump = { jumper: [t.gx, t.gy, +t.stun.toFixed(1)], hit: [me.gx, me.gy, +me.stun.toFixed(1)] };
  // 얼음 끝(12,6)에서 맞으면 바닥으로 1칸(13,6)
  me.stun = 0; place(me, 12, 6); place(t, 11, 6); t.stun = 0; t.jumpCd = 0;
  // t는 얼음 위(11,6)에서 오른쪽 점프 → 나와 부딪힘
  ox.jump(t); R.bump2 = { jumper: [t.gx, t.gy], hit: [me.gx, me.gy] };
  // 마비 중엔 점프 못 함
  const jc = me.jc; ox.jump(me); R.stunNoJump = me.jc === jc;
  console.log(JSON.stringify(R)); console.log('errors', errs.slice(0, 5)); process.exit(0);
})();
