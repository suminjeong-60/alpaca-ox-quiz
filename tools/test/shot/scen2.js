const { w, d, errs, shot } = require('./harness.js');
const O = __dirname + '/../out/';
(async () => {
  await new Promise(r => setTimeout(r, 9000));
  const ox = w.__ox; const b = d.getElementById('bots'); if (b) { b.value = '12'; b.dispatchEvent(new w.Event('input')); }
  const st = n => { for (let i = 0; i < n; i++) ox.step(1 / 30); };
  for (const sp of (process.env.SP || 'wolf,kangaroo').split(',')) {
    d.querySelector(`#spk button[data-k="${sp}"]`).click(); d.getElementById('start').click(); ox.setSpeed(1);
    let g = 0; while (ox.phase !== 'read' && g++ < 20000) ox.step(1 / 30); st(30);
    const me = ox.me; me.fx = 0; me.fy = 1; st(20);
    shot(O + sp + '-game-front.png', me, 2.6, 0); shot(O + sp + '-game-side.png', me, 2.6, 1.3); shot(O + sp + '-game-angle.png', me, 2.6, 0.7);
    ox.quickFinish(); g = 0; while (ox.phase !== 'result' && g++ < 200000) ox.step(1 / 30); const a = d.getElementById('again') || d.getElementById('lobbyBtn'); if (a) a.click(); await new Promise(r => setTimeout(r, 80));
  }
  console.log('errs', errs.slice(0, 5)); process.exit(0);
})();
