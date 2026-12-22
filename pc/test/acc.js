// 선글라스·나비넥타이 위치 확인: 캐릭터마다 정면·옆 사진
process.env.AOX_SOFTWARE_GL = process.env.AOX_SOFTWARE_GL || '1';
const { app } = require('electron');
const fs = require('fs'), path = require('path');
const OUTD = path.resolve(process.argv[process.argv.length - 1]); fs.mkdirSync(OUTD, { recursive: true });
app.setPath('userData', path.join(OUTD, 'userdata'));
require('../main.js');
const wait = ms => new Promise(r => setTimeout(r, ms));
const SETS = (process.env.ACC_SETS || 'alpaca:g_black:t_red,cat:g_star:t_blue,bichon:g_heart:t_dot,bird:g_round:t_gold,lizard:g_rainbow:t_check,mole:g_black:t_red').split(',').map(s => s.split(':'));
app.on('browser-window-created', async (e, win) => {
  const wc = win.webContents;
  await new Promise(r => wc.once('did-finish-load', r));
  const ev = s => wc.executeJavaScript(s).catch(err => 'ERR ' + err.message);
  for (const [sp, gl, ti] of SETS) {
    await ev(`localStorage.setItem('aoxSocTest','{"sb":"http://127.0.0.1:1","k":"x"}'); localStorage.setItem('alpacaOX.v1', ${JSON.stringify(JSON.stringify({ profile: { uid: 'tttt0000', name: 'test', sp, gl, ti, hat: process.env.ACC_HAT || 'none', owned: ['none'] } }))}); location.reload();`);
    await wait(1200);
    for (let i = 0; i < 90; i++) { await wait(1000); if (await ev("!document.getElementById('lobby').classList.contains('hide') && !document.getElementById('loading').offsetParent")) break; }
    await wait(2500);
    fs.appendFileSync(path.join(OUTD, 'acc.txt'), sp + ' ' + JSON.stringify(await ev('window.__aoxAcc && __aoxAcc()')) + '\n');
    const img = await wc.capturePage({ x: 480, y: 150, width: 320, height: 400 });
    fs.writeFileSync(path.join(OUTD, `${sp}-front.png`), img.toPNG());
    // 옆에서: 캔버스를 끌어 돌리기
    const c = { x: 640, y: 420 };
    wc.sendInputEvent({ type: 'mouseDown', x: c.x, y: c.y, button: 'left', clickCount: 1 });
    for (let i = 1; i <= 10; i++) { wc.sendInputEvent({ type: 'mouseMove', x: c.x - i * 12, y: c.y, button: 'left' }); await wait(30); }
    wc.sendInputEvent({ type: 'mouseUp', x: c.x - 120, y: c.y, button: 'left', clickCount: 1 });
    await wait(2000);
    fs.writeFileSync(path.join(OUTD, `${sp}-side.png`), (await wc.capturePage({ x: 480, y: 150, width: 320, height: 400 })).toPNG());
  }
  app.exit(0);
});
