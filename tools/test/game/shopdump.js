const { w, d, errs } = require('./base.js');
const fs = require('fs');
(async () => {
  await new Promise(r => setTimeout(r, 4000));
  const ox = w.__ox, q = s => d.querySelector(s); ox.P.sp = 'penguin'; if (!ox.P.ownSp.includes('penguin')) ox.P.ownSp.push('penguin'); ox.P.owned.push('hm1', 'tb2'); ox.P.ti = 'tb2';
  const dump = async (name) => { await new Promise(r => setTimeout(r, 60)); let h = '<!DOCTYPE html>' + d.documentElement.outerHTML; h = h.replace(/<script[\s\S]*?<\/script>/g, '').replace('<head>', '<head><base href="../../">'); fs.writeFileSync(__dirname + '/../out/' + name + '.html', h); };
  fs.mkdirSync((__dirname + '/../out'), { recursive: true });
  [...d.querySelectorAll('button')].find(b => /상점/.test(b.textContent)).click();
  for (const c of ['hat', 'gl', 'ti']) { q(`#shopSeg button[data-c="${c}"]`).click(); await dump('shop-' + c); }
  q('#shopSeg button[data-c="hat"]').click(); const b = [...d.querySelectorAll('#shopL .buy')][2]; b.click(); await dump('shop-buy');
  q('#buyNo').click(); q('#shopSeg button[data-c="sp"]').click(); await dump('shop-sp');
  q('#shopClose').click(); const bag = [...d.querySelectorAll('button')].find(b => /가방/.test(b.textContent)); if (bag) { bag.click(); await dump('shop-bag'); }
  console.log('ok', errs.filter(e => !/toDataURL/.test(e)).slice(0, 5)); process.exit(0);
})();
