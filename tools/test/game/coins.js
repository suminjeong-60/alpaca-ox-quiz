const { w, d, errs } = require('./base.js');
(async () => {
  await new Promise(r => setTimeout(r, 4000));
  const ox = w.__ox, R = {};
  const prof = () => JSON.parse(w.localStorage.getItem(Object.keys(w.localStorage).find(k => /aox|alpaca/i.test(k)) || 'x') || '{}');
  const c0 = w.__ox.P.coins; R.c0 = c0;
  d.getElementById('mkRoom') && 0;
  d.getElementById('start').click(); ox.setSpeed(1);
  let g = 0; while (ox.phase !== 'answer' && g++ < 20000) ox.step(1 / 30);
  ox.me.hearts = 2; ox.me.coinG = 17; ox.quickFinish();
  let k = 0; while (ox.phase !== 'result' && k++ < 20000) ox.step(1 / 30);
  R.c1 = ox.P.coins; R.line = [...d.querySelectorAll('#res .xpres')].map(p => p.textContent.trim());
  ox.showResults(new Map(), new Map()); R.c2 = ox.P.coins;
  // giant chest pickup count sim
  const ord = ox.placeOrder(ox.ents); R.myPlace = ord.indexOf(ox.me);
  // shop/bag
  d.getElementById('toLobby').click();
  d.getElementById('shopBtn').click(); R.shopTiles = d.querySelectorAll('#shopL button').length; R.firstPrice = d.querySelector('#shopL button.lk small') && d.querySelector('#shopL button.lk small').textContent; R.note = d.getElementById('shopNote').textContent;
  d.querySelector('#shopSeg button[data-c=etc]').click(); R.etc = d.querySelectorAll('#shopL button').length;
  d.querySelector('#shopSeg button[data-c=hat]').click(); d.querySelector('#shopL .buy').click(); d.getElementById('buyOk').click(); d.getElementById('shopClose').click();
  d.getElementById('bagBtn').click(); R.bag = { cells: d.querySelectorAll('#bagL button').length, items: d.querySelectorAll('#bagL button[data-i]').length, pg: d.getElementById('bagPg').textContent, sw: !!d.querySelector('#swSlot #sw'), own: d.querySelectorAll('#bagOwn button').length, cover: d.body.classList.contains('cover') };
  d.getElementById('bagClose').click(); R.cover2 = d.body.classList.contains('cover');
  d.querySelector('#spk button[data-k=fox]').click(); R.peek = { big: d.getElementById('bvName').textContent, sp: ox.P.sp, lk: d.querySelector('#spk button[data-k=fox]').classList.contains('lk') };
  d.getElementById('start').click(); R.gameSp = ox.me.sp;
  console.log(JSON.stringify(R, null, 1)); console.log('errors', errs.filter(e => !/toDataURL/.test(e)).slice(0, 5)); process.exit(0);
})();
