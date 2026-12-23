const { w, d, errs } = require('./base.js');
(async () => {
  await new Promise(r => setTimeout(r, 4000));
  const ox = w.__ox, R = {}, me = ox.me;
  const near = ox.ents.filter(e => e !== me && Math.abs(e.gx - me.gx) <= 1 && (Math.abs(e.gy - me.gy) <= 1 || e.gy > me.gy));
  R.nearAfterClear = near.length;
  R.hiddenLobby = ox.ents.filter(e => e !== me && ox.lobbyHide(e)).length;
  d.getElementById('shopBtn').click(); await new Promise(r => setTimeout(r, 150));
  R.hiddenShop = ox.ents.filter(e => e !== me && ox.lobbyHide(e)).length + '/' + (ox.ents.length - 1);
  // drag rotates
  const big = d.getElementById('shopBig'); const ev = (t, x) => { const e = new w.MouseEvent(t, { clientX: x, bubbles: true }); return e; };
  big.dispatchEvent(new w.Event('pointerdown')); R.ang0 = ox.lobbyAng;
  d.getElementById('shopClose').click(); await new Promise(r => setTimeout(r, 150));
  R.hiddenAfter = ox.ents.filter(e => e !== me && ox.lobbyHide(e)).length;
  R.note = d.getElementById('shopNote').textContent;
  d.getElementById('start').click(); let g = 0; while (ox.phase !== 'answer' && g++ < 20000) ox.step(1 / 30);
  R.phase = ox.phase; R.n = ox.ents.length;
  console.log(JSON.stringify(R)); console.log('errors', errs.filter(e => !/toDataURL/.test(e)).slice(0, 5)); process.exit(0);
})();
