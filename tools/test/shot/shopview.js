process.env.WW = process.env.WW || 412; process.env.HH = process.env.HH || 892;
const fs = require('fs');
const H = require('./harness.js'); const { w, d, errs, shot } = H;
const O = __dirname + '/../out/';
(async () => {
  await new Promise(r => setTimeout(r, 9000));
  const ox = w.__ox; const box = JSON.parse(process.env.BOX || '{"left":16,"top":178,"width":193,"height":214}');
  for (const id of ['shopBig', 'bagBig']) d.getElementById(id).getBoundingClientRect = () => ({ ...box, right: box.left + box.width, bottom: box.top + box.height, x: box.left, y: box.top });
  const sps = (process.env.SP || 'bird,kangaroo,alpaca,camel').split(',');
  d.getElementById('shopBtn').click();
  for (const sp of sps) {
    ox.P.ownSp = [...new Set([...(ox.P.ownSp || []), sp])]; w.__ox.pickSp ? w.__ox.pickSp(sp) : null;
    d.querySelector('#shopSeg button[data-c=sp]').click(); const b = d.querySelector(`#shopL .pv[data-v=${sp}]`); if (b) b.click(); if (process.env.GLX) { ox.P.owned.push(process.env.GLX, process.env.TIX); ox.P.gl = process.env.GLX; ox.P.ti = process.env.TIX; w.setHat(ox.me, ox.P.hat); d.querySelector("#shopSeg button[data-c=ti]").click(); d.querySelector("#shopSeg button[data-c=sp]").click(); }
    for (const ang of [0, 2.0]) { w.__setAng && w.__setAng(ang); let t = performance.now(); for (let i = 0; i < 90; i++) { t += 33; w.__render(0.033, t); } shot(O + `shop-${sp}-${ang}.png`); }
  }
  console.log('sp', ox.me.sp, 'errs', errs.slice(0, 5)); process.exit(0);
})();
