// 상점·환경설정 화면 시험
process.env.AOX_SOFTWARE_GL = process.env.AOX_SOFTWARE_GL || '1';
const { app } = require('electron');
const fs = require('fs'), path = require('path');
const OUTD = path.resolve(process.argv[process.argv.length - 1]); fs.mkdirSync(OUTD, { recursive: true });
app.setPath('userData', path.join(OUTD, 'userdata'));
require('../main.js');
const wait = ms => new Promise(r => setTimeout(r, ms));
app.on('browser-window-created', async (e, win) => {
  const wc = win.webContents; const logs = []; wc.on('console-message', ev => logs.push(`[${ev.level}] ${ev.message}`));
  await new Promise(r => wc.once('did-finish-load', r));
  const ev = s => wc.executeJavaScript(s).catch(err => 'ERR ' + err.message);
  const shot = async n => { await wait(500); fs.writeFileSync(path.join(OUTD, n + '.png'), (await wc.capturePage()).toPNG()); };
  await ev(`localStorage.setItem('aoxSocTest','{"sb":"http://127.0.0.1:1","k":"x"}'); location.reload();`); await wait(1200);
  for (let i = 0; i < 90; i++) { await wait(1000); if (await ev("!document.getElementById('lobby').classList.contains('hide') && !document.getElementById('loading').offsetParent")) break; }
  await wait(1500); const rep = {};
  await ev("document.getElementById('shopBtn').click()"); await shot('1-shop-hat');
  await ev("document.querySelector('#shopSeg [data-c=gl]').click(); document.querySelector('#shopL [data-i=g_heart]').click()"); await wait(800); await shot('2-shop-glasses');
  await ev("document.querySelector('#shopSeg [data-c=ti]').click(); document.querySelector('#shopL [data-i=t_gold]').click()"); await wait(800); await shot('3-shop-tie');
  rep.after = await ev('__aoxDbg()'); rep.owned = await ev("JSON.parse(localStorage.getItem('alpacaOX.v1')).profile.owned");
  await ev("document.getElementById('setBtn').click()"); await shot('4-settings');
  await ev("document.querySelector('#sndSeg [data-v=\"0\"]').click()"); rep.mute = (await ev('__aoxDbg()')).mute;
  await ev("document.querySelector('#scrSeg [data-v=\"win\"]').click()"); await wait(1200); rep.full = await ev('window.__aoxFull');
  await ev("document.querySelector('#scrSeg [data-v=\"full\"]').click()"); await wait(1200); rep.full2 = await ev('window.__aoxFull');
  await ev("document.getElementById('setClose').click()");
  rep.errors = logs.filter(l => /\[3\]|error/i.test(l)).slice(0, 10);
  fs.writeFileSync(path.join(OUTD, 'report.json'), JSON.stringify(rep, null, 2)); app.exit(0);
});
