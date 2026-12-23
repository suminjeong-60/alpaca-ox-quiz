const base = require('fs').readFileSync('/home/user/site2/model_test.js', 'utf8').split('(async () => {')[0];
eval(base + `(async () => {
  await new Promise(r => setTimeout(r, 500));
  const ox = w.__ox; const b = d.getElementById('bots'); b.value = '99'; b.dispatchEvent(new w.Event('input'));
  d.getElementById('start').click(); ox.setSpeed(3);
  let k = 0, lastPick = 0, maxChests = 0, fearPush = 0, hearts = 0;
  for (let i = 0; i < 30000 && ox.phase !== 'result'; i++) {
    if (ox.phase === 'pick' && ox.round !== lastPick) { lastPick = ox.round; const h = ox.ents.find(e => e.alive); if (h) ox.setPending({ holder: h.id, type: k++ % 2 ? 'fear' : 'chest5', target: null }); }
    const before = ox.ents.map(e => e.gx);
    ox.step(1 / 30);
    maxChests = Math.max(maxChests, ox.chests.length); hearts = Math.max(hearts, ox.silvers.size);
  }
  console.log('rounds', ox.round, 'max chests', maxChests, 'max hearts at once', hearts, 'phase', ox.phase, 'errors', errs);
})();`);
