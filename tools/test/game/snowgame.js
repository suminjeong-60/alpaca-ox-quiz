const { w, d, errs } = require('./base.js');
(async () => {
  await new Promise(r => setTimeout(r, 4000));
  const ox = w.__ox; d.getElementById('start').click(); ox.setSpeed(1);
  const SP = process.env.SP || 'penguin';
  let last = '', rounds = [], maxSnow = 0, g = 0, breaks = 0;
  while (ox.phase !== 'result' && g++ < 400000) {
    if (ox.phase === 'cards' || ox.phase === 'read') for (const e of ox.ents) if (e !== ox.me && e.bot) e.sp = SP === 'mix' ? (e.id % 3 ? e.sp : 'penguin') : SP;
    const before = ox.chests.filter(c => c.snow).length;
    ox.step(1 / 30);
    const sn = ox.chests.filter(c => c.snow).length; if (sn < before && ox.phase === 'answer') breaks += before - sn; maxSnow = Math.max(maxSnow, sn);
    if (last === 'answer' && ox.phase !== 'answer') { const al = ox.ents.filter(e => e.alive && e.bot); rounds.push([ox.round, al.length, al.filter(e => e.region !== 'O' && e.region !== 'X').length, sn]); }
    last = ox.phase;
  }
  console.log(SP, 'rounds [round, alive bots, outside O/X at end, snowmen]', JSON.stringify(rounds)); console.log('maxSnow', maxSnow, 'breaks', breaks, 'phase', ox.phase);
  console.log('errors', errs.filter(e => !/toDataURL/.test(e)).slice(0, 5)); process.exit(0);
})();
