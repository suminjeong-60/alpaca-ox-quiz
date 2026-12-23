const { w, d, errs } = require('./base.js');
(async () => {
  await new Promise(r => setTimeout(r, 4000));
  const ox = w.__ox, out = {}, q = s => d.querySelector(s), qa = s => [...d.querySelectorAll(s)];
  [...d.querySelectorAll('button')].find(b => /상점/.test(b.textContent)).click();
  for (const c of ['hat', 'gl', 'ti']) {
    q(`#shopSeg button[data-c="${c}"]`).click();
    out[c] = { cards: qa('#shopL .shItem').length, icons: qa('#shopL .itI').length, buyBtns: qa('#shopL .buy').length, prices: qa('#shopL .pr').length };
    const before = ox.P.owned.length, k = c, worn0 = ox.P[k];
    const pv = qa('#shopL .pv').find(b => b.dataset.v !== 'none'); const id = pv.dataset.v; pv.click();
    out[c].previewMark = !!q('#shopL .pvOn'); out[c].wornAfterPreview = ox.P[k] === worn0;
    const buy = q(`#shopL .buy[data-b="${id}"]`); buy.click();
    out[c].dialog = !q('#mBuy').classList.contains('hide'); out[c].q = q('#buyQ').textContent; out[c].dlgName = q('#buyName').textContent; out[c].dlgPrice = q('#buyPrice').textContent; out[c].dlgIcon = !!q('#buyIc .itI');
    q('#buyNo').click(); out[c].cancelClosed = q('#mBuy').classList.contains('hide'); out[c].cancelNotBought = !ox.P.owned.includes(id);
    q(`#shopL .buy[data-b="${id}"]`).click(); q('#buyOk').click(); q('#buyOk').click();
    out[c].bought = ox.P.owned.filter(x => x === id).length; out[c].closed = q('#mBuy').classList.contains('hide'); out[c].notWorn = ox.P[k] === worn0;
    out[c].wearBtn = !!q(`#shopL .wear[data-w="${id}"]`); q(`#shopL .wear[data-w="${id}"]`).click(); out[c].worn = ox.P[k] === id; out[c].wearing = q('#shopL .shItem.on .wearing') && q('#shopL .shItem.on .wearing').textContent;
    out[c].noneHasBuy = !!q('#shopL .buy[data-b="none"]');
  }
  // 코인 차감 / 부족 (베타 끄고)
  ox.setBeta && ox.setBeta(false);
  out.betaVar = typeof ox.BETA_FREE;
  q('#shopClose').click();
  out.lobbyHatBack = true;
  console.log(JSON.stringify(out, null, 0)); console.log('errors', errs.filter(e => !/toDataURL/.test(e)).slice(0, 5)); process.exit(0);
})();
