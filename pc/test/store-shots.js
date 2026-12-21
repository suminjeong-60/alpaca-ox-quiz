// 스토어 스크린샷 초안(1920×1080) 찍기:  AOX_TEST=1 node build.js web && xvfb-run -s "-screen 0 1920x1080x24" npx electron test/store-shots.js <저장폴더>
process.env.AOX_SOFTWARE_GL = process.env.AOX_SOFTWARE_GL || '1';
const { app } = require('electron');
const fs = require('fs'), path = require('path');
const OUTD = path.resolve(process.argv[process.argv.length - 1]);
fs.mkdirSync(path.join(OUTD, 'userdata'), { recursive: true });
fs.writeFileSync(path.join(OUTD, 'userdata', 'pc-settings.json'), JSON.stringify({ fullscreen: false, w: 1920, h: 1080 }));
app.setPath('userData', path.join(OUTD, 'userdata'));
require('../main.js');
const wait = ms => new Promise(r => setTimeout(r, ms));
app.on('browser-window-created', async (e, win) => {
  const wc = win.webContents;
  await new Promise(r => wc.once('did-finish-load', r));
  win.setContentSize(1920, 1080);
  const ev = s => wc.executeJavaScript(s).catch(err => 'ERR ' + err.message);
  const shot = async n => { const img = await wc.capturePage(); fs.writeFileSync(path.join(OUTD, n + '.png'), img.toPNG()); return img.getSize(); };
  for (let i = 0; i < 120; i++) { await wait(1000); if (await ev("!document.getElementById('lobby').classList.contains('hide') && !document.getElementById('loading').offsetParent")) break; }
  await ev("document.getElementById('nm').value='알파카왕'; document.getElementById('nm').dispatchEvent(new Event('input'))");
  await wait(2500); const size = await shot('screenshot-1-lobby');
  await ev("aoxPc.showTab('closet')"); await wait(800); await shot('screenshot-2-closet');
  await ev("aoxPc.showTab('play'); document.getElementById('mkRoom').click()");
  for (let i = 0; i < 40; i++) { await wait(500); if (/^게임 시작/.test(await ev("document.getElementById('start').textContent"))) break; }
  await ev("const b=document.getElementById('bots'); b.value=99; b.dispatchEvent(new Event('input')); document.getElementById('start').click()");
  for (let i = 0; i < 40; i++) { const t = await ev("document.getElementById('timer').textContent"); if (t && +t > 0 && +t < 8) break; await wait(500); }
  await shot('screenshot-3-question');
  await ev("document.getElementById('cam').click()"); await wait(1500);
  const key = async (keyCode, code) => { wc.sendInputEvent({ type: 'keyDown', keyCode, code }); await wait(150); wc.sendInputEvent({ type: 'keyUp', keyCode, code }); await wait(250); };
  await key('Left'); await key('Left'); await key('Left'); await key('2', 'Digit2'); await wait(500);
  await shot('screenshot-4-follow');
  for (let i = 0; i < 60; i++) { const t = await ev("document.getElementById('banner').textContent"); if (t && t.length > 2) break; await wait(300); }
  await wait(1200); await shot('screenshot-5-judge');
  fs.writeFileSync(path.join(OUTD, 'size.json'), JSON.stringify(size));
  app.exit(0);
});
