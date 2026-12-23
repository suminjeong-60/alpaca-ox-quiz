const { w, d, errs } = require('./base.js');
(async () => {
  await new Promise(r => setTimeout(r, 4000));
  const ox = w.__ox, out = {}, q = s => d.querySelector(s), qa = s => [...d.querySelectorAll(s)];
  [...d.querySelectorAll('button')].find(b => /상점/.test(b.textContent)).click();
  q('#shopSeg button[data-c="hat"]').click();
  const id = qa('#shopL .buy')[0].dataset.b, price = +q('#shopL .pr').textContent.replace(/\D/g, '');
  ox.P.coins = price - 1; q(`#shopL .buy[data-b="${id}"]`).click();
  out.shortQ = q('#buyQ').textContent; out.okHidden = q('#buyOk').classList.contains('hide'); q('#buyOk').click(); out.notBought = !ox.P.owned.includes(id); out.coinsSame = ox.P.coins === price - 1; q('#buyNo').click();
  ox.P.coins = price * 2; q(`#shopL .buy[data-b="${id}"]`).click(); out.q = q('#buyQ').textContent; out.listPrice = q('#shopL .pr').textContent; out.dlgPrice = q('#buyPrice').textContent;
  q('#buyOk').click(); q('#buyOk').click(); out.coinsLeft = ox.P.coins; out.expect = price; out.count = ox.P.owned.filter(x => x === id).length;
  q('#shopSeg button[data-c="sp"]').click(); const sb = q('#shopL .buy'); out.spBuy = !!sb; ox.P.coins = 5; sb.click(); out.spShort = q('#buyQ').textContent; q('#buyNo').click();
  console.log(JSON.stringify(out)); console.log('errors', errs.filter(e => !/toDataURL/.test(e)).slice(0, 5)); process.exit(0);
})();
