const { w, d, errs } = require('./base.js');
(async () => {
  await new Promise(r => setTimeout(r, 6000));
  const ox = w.__ox; const NEW = ['turtle','squirrel','penguin','fox','wolf','rabbit','kangaroo','camel','snake'];
  console.log('models loaded', NEW.map(k => k + ':' + !!(ox.models[k] && ox.models[k].rig)).join(' '));
  const b = d.getElementById('bots'); if (b) { b.value = '99'; b.dispatchEvent(new w.Event('input')); }
  const out = {};
  for (const sp of NEW) {
    // pick the species in the lobby list, then play a full game fast with every skill used
    const btn = d.querySelector(`#spk button[data-k="${sp}"]`); if (!btn) { out[sp] = 'no lobby button'; continue; } d.getElementById('shopBtn').click(); const sb = d.querySelector(`#shopL button[data-k="${sp}"]`); if (!sb) { out[sp] = 'no shop tile'; continue; } sb.click(); d.getElementById('shopClose').click(); if (!d.querySelector(`#spk button[data-k="${sp}"]`).classList.contains('on') || d.querySelector(`#spk button[data-k="${sp}"]`).classList.contains('lk')) { out[sp] = 'not owned after shop'; continue; }
    d.getElementById('start').click(); ox.setSpeed(3);
    let g = 0, used = 0; const seen = new Set();
    while (ox.phase !== 'result' && g++ < 400000) {
      ox.step(1 / 30);
      if (g % 40 === 0) for (const e of ox.ents) { if (!e.alive) continue; seen.add(e.sp); if (NEW.includes(e.sp) && Math.random() < 0.3) { try { ox.skillA(e); ox.skillB(e); if (ox.jump) ox.jump(e); used++; } catch (er) { errs.push(sp + ' skill ' + er.message); } } }
    }
    out[sp] = { me: ox.me && ox.me.sp, phase: ox.phase, rounds: ox.round, used, mesh: ox.me && ox.me.mesh && !!ox.me.mesh.model, bots: [...seen].filter(s => NEW.includes(s)).length };
    const again = d.getElementById('again') || d.getElementById('lobbyBtn'); if (again) again.click();
    await new Promise(r => setTimeout(r, 50));
  }
  console.log(JSON.stringify(out)); console.log('errors', errs.slice(0, 8));
  process.exit(0);
})();
