const { w, d, errs } = require('./base.js');
(async () => {
  await new Promise(r => setTimeout(r, 6000));
  const ox = w.__ox; const b = d.getElementById('bots'); if (b) { b.value = '30'; b.dispatchEvent(new w.Event('input')); }
  d.getElementById('start').click(); ox.setSpeed(3);
  let g = 0; while (ox.phase !== 'answer' && g++ < 20000) ox.step(1 / 30);
  ox.startHidden(3); for (let i = 0; i < 90; i++) ox.step(1 / 30);
  const p = ox.ents.find(e => e.alive && !e.human); p.sp = 'penguin'; p.spitCd = 0; p.spitBan = 0; ox.skillB(p);
  const m = JSON.parse(JSON.stringify(ox.snap()));
  const before = { ball: [ox.ball.x, ox.ball.y], ft: ox.ents.map(e => e.fbt || '-').join('') };
  ox.clearBall(); ox.hidFromSnap(m);
  const after = { ball: ox.ball && [ox.ball.x, ox.ball.y], ft: ox.ents.map(e => e.fbt || '-').join('') };
  console.log(JSON.stringify({ hd: m.hd, bl: m.bl, same: JSON.stringify(before) === JSON.stringify(after), snow: m.ch.filter(c => c[2] === 4).length, bytes: JSON.stringify(m).length }));
  console.log('errors', errs.slice(0, 5)); process.exit(0);
})();
