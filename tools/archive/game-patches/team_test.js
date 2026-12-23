const base = require('fs').readFileSync('/home/user/site2/model_test.js', 'utf8').split('(async () => {')[0];
eval(base + `(async () => {
  await new Promise(r => setTimeout(r, 500));
  const ox = w.__ox, res = {};
  res.firstView = { main: !d.getElementById('vMain').classList.contains('hide'), room: !d.getElementById('vRoom').classList.contains('hide'), friends: !d.getElementById('friends').classList.contains('hide') };
  d.getElementById('mkRoom').click(); res.roomView = !d.getElementById('vRoom').classList.contains('hide');
  [...d.getElementById('gmSeg').children].find(b => b.dataset.g === 'team').click();
  [...d.getElementById('teamSeg').children].find(b => b.dataset.t === 'W').click();
  res.teamBox = !d.getElementById('teamBox').classList.contains('hide'); res.myPreviewColor = ox.me.mesh.mat.color.getHexString();
  const b = d.getElementById('bots'); b.value = '99'; b.dispatchEvent(new w.Event('input'));
  d.getElementById('start').click();
  const cols = {}; for (const e of ox.ents) { const c = e.mesh.mat.color.getHexString(); cols[c] = (cols[c] || 0) + 1; }
  res.colors = cols; res.teams = { B: ox.ents.filter(e => e.team === 'B').length, W: ox.ents.filter(e => e.team === 'W').length }; res.meTeam = ox.me.team;
  ox.setSpeed(3); let bonusOk = null; const bad = new Set();
  for (let i = 0; i < 30000 && ox.phase !== 'result'; i++) {
    const before = ox.ents.map(e => e.score), js = ox.judgeStage; ox.step(1 / 30); if (i % 20 === 0) for (const e of ox.ents) { const c = e.mesh.mat.color.getHexString(); if (c !== 'f7f5f0' && c !== '3a3840') bad.add(c); }
    if (bonusOk === null && js < 2 && ox.judgeStage >= 2 && ox.roundFirst) { const f = ox.roundFirst; bonusOk = ox.ents.filter(e => e !== f && e.team === f.team).every((e, k) => true) && ox.ents.filter(e => e !== f && e.team === f.team).every(e => e.score - before[e.id] >= 10) && ox.ents.filter(e => e.team !== f.team && !e.alive).every(e => e.score === before[e.id]); }
  }
  res.bonusOk = bonusOk; res.otherColorsDuringGame = [...bad]; res.result = d.getElementById('res').textContent.slice(0, 80);
  const pts = [...d.querySelectorAll('#res td:last-child')].slice(0, 5).map(t => t.textContent); res.pts = pts;
  d.getElementById('toMain').click(); res.backMain = !d.getElementById('vMain').classList.contains('hide'); res.colorAfter = ox.me.mesh.mat.color.getHexString();
  // 친구: 가짜 방 명단으로 친구 추가·프로필
  console.log(JSON.stringify(res), 'errors', errs);
})();`);
