const base = require('fs').readFileSync('/home/user/site2/model_test.js', 'utf8').split('(async () => {')[0];
eval(base + `(async () => {
  await new Promise(r => setTimeout(r, 500));
  const ox = w.__ox; d.getElementById('mkRoom').click(); const b = d.getElementById('bots'); b.value = '99'; b.dispatchEvent(new w.Event('input'));
  const xp0 = ox.xp; d.getElementById('start').click(); ox.setSpeed(3);
  for (let i = 0; i < 30000 && ox.phase !== 'result'; i++) ox.step(1 / 30);
  const E = ox.ents, ord = E.slice().sort((a, b) => (b.alive - a.alive) || (a.alive ? 0 : b.outRound - a.outRound) || (b.correct||0) - (a.correct||0) || (b.hits||0) - (a.hits||0) || b.score - a.score || a.id - b.id);
  const myPlace = ord.indexOf(ox.me), gain = ox.xp - xp0;
  console.log('alive', E.filter(e => e.alive).length, 'top3', ord.slice(0, 3).map(e => [e.alive, e.outRound, e.correct, e.hits]).join(' | '), 'my place', myPlace + 1, 'xp gain', gain, 'hits total', E.reduce((a, e) => a + (e.hits || 0), 0), 'rows', [...d.querySelectorAll('#res tr')].slice(0, 3).map(r => r.textContent).join(' / '), 'errors', errs);
})();`);
