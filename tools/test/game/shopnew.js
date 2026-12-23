const { w, d, errs } = require('./base.js');
(async () => {
  await new Promise(r => setTimeout(r, 4000));
  const ox = w.__ox, out = {};
  const shopBtn = [...d.querySelectorAll('button')].find(b => /상점/.test(b.textContent)); shopBtn.click();
  for (const c of ['hat', 'gl', 'ti']) { const seg = d.querySelector(`#shopSeg button[data-c="${c}"]`); if (!seg) { out.noseg = c; continue; } seg.click();
    const items = [...d.querySelectorAll('#shopL button[data-i]')]; out[c] = items.length; const icons = d.querySelectorAll('#shopL .itI').length; out[c + 'Icons'] = icons;
    const b = items.find(x => x.dataset.i !== 'none'); b.click(); b.click(); out[c + 'Worn'] = ox.P[c === 'hat' ? 'hat' : c]; }
  out.owned = ox.P.owned.filter(x => x !== 'none' && !/^(alpaca|cat)$/.test(x)).slice(0, 6);
  console.log(JSON.stringify(out)); console.log('errors', errs.filter(e => !/toDataURL/.test(e)).slice(0, 5)); process.exit(0);
})();
