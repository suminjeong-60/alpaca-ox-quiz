const { w, d, errs } = require('./base.js');
const fs = require('fs');
(async () => {
  await new Promise(r => setTimeout(r, 4000));
  const ox = w.__ox; ox.P.sp = 'squirrel'; ox.P.owned.push('straw', 'beanie', 'g_black', 'g_round', 't_dot', 't_red'); ox.P.hat = 'straw'; ox.P.gl = 'g_black';
  const lobBtn = [...d.querySelectorAll('button')].find(b => /방\s*만들기/.test(b.textContent)); if (lobBtn) lobBtn.click();
  d.querySelector('#rMode button[data-g="solo"]').click();
  const sk = d.querySelector('#spk button[data-k="squirrel"]'); if (sk) sk.click();
  const dump = (name) => { let h = '<!DOCTYPE html>' + d.documentElement.outerHTML; h = h.replace(/<script[\s\S]*?<\/script>/g, '').replace('<head>', '<head><base href="../../">'); fs.writeFileSync(__dirname + '/../out/' + name + '.html', h); };
  fs.mkdirSync((__dirname + '/../out'), { recursive: true });
  dump('room-chars');
  d.getElementById('dyeBtn2').click(); dump('room-dye');
  d.getElementById('bagBtn2').click(); dump('room-bag');
  d.getElementById('bagBtn2').click(); console.log('back to chars:', !d.getElementById('rSelSlot').classList.contains('hide'), 'mRoom hidden', d.getElementById('mRoom').classList.contains('hide'), 'step2', d.getElementById('mRoom').classList.contains('step2'));
  console.log('errors', errs.filter(e => !/toDataURL/.test(e)).slice(0, 5)); process.exit(0);
})();
