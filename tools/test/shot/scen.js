const { w, d, errs, shot } = require('./harness.js');
const O = __dirname + '/../out/';
(async () => {
  await new Promise(r => setTimeout(r, 9000));
  const ox = w.__ox; const b = d.getElementById('bots'); if (b) { b.value = '24'; b.dispatchEvent(new w.Event('input')); }
  const st = n => { for (let i = 0; i < n; i++) ox.step(1 / 30); };
  async function game(sp) {
    const btn = d.querySelector(`#spk button[data-k="${sp}"]`); btn.click(); d.getElementById('start').click(); ox.setSpeed(1);
    let g = 0; while (ox.phase !== 'answer' && g++ < 20000) ox.step(1 / 30); st(10);
  }
  function setup(gap = 1) { // me at a free spot facing +x, a bot `gap` cells in front
    const me = ox.me, E = ox.ents, occ = ox.occ(), W = ox.W;
    for (let y = 4; y < 10; y++) for (let x = 6; x < 16; x++) {
      if (![0, 1, 2, 3].every(k => occ[y * W + x + k] < 0 || occ[y * W + x + k] === me.id)) continue;
      const t = E.find(e => e.alive && !e.human && e !== me && !e._used && e.size === 1); t._used = 1;
      const pl = (e, xx) => { if (occ[e.gy * W + e.gx] === e.id) occ[e.gy * W + e.gx] = -1; e.gx = xx; e.gy = y; occ[y * W + xx] = e.id; };
      pl(me, x); pl(t, x + gap); me.fx = 1; me.fy = 0; t.fx = -1; t.fy = 0; for (const e of [me, t]) { e.kickCd = 0; e.spitCd = 0; e.spitBan = 0; e.stun = 0; e.moveCd = 0.6; } t.moveCd = 99; t.think = 99;
      return t;
    }
  }
  await game('fox');
  let t = setup(); st(25); ox.skillB(ox.me); st(8); shot(O + 'fox-lure-1.png', ox.me, 4.2, 0.5);
  const me = ox.me; me.moveCd = 0; ox.tryMove(me, -1, 0); st(14); me.moveCd = 0; ox.tryMove(me, -1, 0); st(16); shot(O + 'fox-lure-2.png', ox.me, 4.2, 0.5);
  console.log('lure', t.leashBy === me.id, [t.gx, t.gy], [me.gx, me.gy]);
  st(90); t = setup(); st(25); ox.skillA(ox.me); st(6); shot(O + 'fox-tail.png', ox.me, 4.2, 0.5); st(10); console.log('tail pushed', t.gx - ox.me.gx);
  const next = async () => { ox.quickFinish(); let g = 0; while (ox.phase !== 'result' && g++ < 200000) ox.step(1 / 30); const a = d.getElementById('again') || d.getElementById('lobbyBtn'); if (a) a.click(); await new Promise(r => setTimeout(r, 80)); for (const e of ox.ents) e._used = 0; };
  await next(); await game('wolf');
  t = setup(); st(25); ox.skillB(ox.me); st(12); shot(O + 'wolf-howl.png', ox.me, 3.8, -0.9); console.log('fear stun', +t.stun.toFixed(1));
  st(110); t = setup(); st(25); ox.skillA(ox.me); st(5); shot(O + 'wolf-bite.png', ox.me, 3.8, -0.9); st(10); console.log('bite pushed', t.gx - ox.me.gx);
  await next(); await game('penguin');
  t = setup(3); st(25); ox.skillB(ox.me); st(12); shot(O + 'penguin-snow.png', ox.me, 4.2, 0.5); console.log('snow', ox.chests.filter(c => c.snow).map(c => [c.x - ox.me.gx, c.y - ox.me.gy]));
  st(100); t = setup(); st(25); ox.skillA(ox.me); st(4); shot(O + 'penguin-head.png', ox.me, 4.2, 0.5); st(10); console.log('head pushed', t.gx - ox.me.gx);
  await next(); const bb = d.getElementById('bots'); if (bb) { bb.value = '40'; bb.dispatchEvent(new w.Event('input')); } await game('alpaca');
  ox.startHidden(3); st(20); shot(O + 'soccer-1.png'); st(150); shot(O + 'soccer-2.png'); st(200); shot(O + 'soccer-3.png');
  console.log('ball', ox.ball && [ox.ball.x, ox.ball.y], 'teams', ox.ents.filter(e => e.alive && e.fbt).map(e => e.fbt).join('').length);
  console.log('errs', errs.slice(0, 5)); process.exit(0);
})();
