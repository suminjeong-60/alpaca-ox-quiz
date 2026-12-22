// 좁은 화면(휴대폰 웹) 모양 확인: python3 -m http.server 로 app/web 을 띄운 뒤 실행
const { app, BrowserWindow } = require('electron');
const fs = require('fs'), path = require('path');
app.commandLine.appendSwitch('use-angle', 'swiftshader'); app.commandLine.appendSwitch('enable-unsafe-swiftshader');
const OUTD = path.resolve(process.argv[process.argv.length - 1]); fs.mkdirSync(OUTD, { recursive: true });
app.setPath('userData', path.join(OUTD, 'userdata'));
const wait = ms => new Promise(r => setTimeout(r, ms));
app.whenReady().then(async () => {
  const win = new BrowserWindow({ width: 412, height: 860, useContentSize: true, show: true });
  const wc = win.webContents; await win.loadURL('http://127.0.0.1:8765/index.html');
  const ev = s => wc.executeJavaScript(s).catch(err => 'ERR ' + err.message);
  const shot = async n => { await wait(600); fs.writeFileSync(path.join(OUTD, n + '.png'), (await wc.capturePage()).toPNG()); };
  for (let i = 0; i < 90; i++) { await wait(1000); if (await ev("!document.getElementById('lobby').classList.contains('hide') && !document.getElementById('loading').offsetParent")) break; }
  await wait(1500); await shot('1-lobby');
  await ev("document.getElementById('shopBtn').click()"); await shot('2-shop');
  await ev("document.getElementById('shopClose').click(); document.getElementById('setBtn').click()"); await shot('3-settings');
  fs.writeFileSync(path.join(OUTD, 'desk.json'), JSON.stringify(await ev("document.documentElement.className")));
  app.exit(0);
});
