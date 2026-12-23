// 시험용: 게임을 띄우고 화면을 찍어요.  xvfb-run -s "-screen 0 1920x1080x24" npx electron test/shot.js <저장폴더>
process.env.AOX_SOFTWARE_GL = process.env.AOX_SOFTWARE_GL || '1';
const { app, BrowserWindow } = require('electron');
const fs = require('fs'), path = require('path');
const OUTD = path.resolve(process.argv[process.argv.length - 1]);
fs.mkdirSync(OUTD, { recursive: true });
app.setPath('userData', path.join(OUTD, 'userdata'));
require('../main.js');
const wait = ms => new Promise(r => setTimeout(r, ms));
app.on('browser-window-created', async (e, win) => {
  const wc = win.webContents; const logs = [];
  wc.on('console-message', (ev) => logs.push(`[${ev.level}] ${ev.message}`));
  await new Promise(r => wc.once('did-finish-load', r));
  const ev = s => wc.executeJavaScript(s).catch(err => 'ERR ' + err.message);
  const shot = async n => fs.writeFileSync(path.join(OUTD, n + '.png'), (await wc.capturePage()).toPNG());
  for (let i = 0; i < 90; i++) { await wait(1000); const ok = await ev("!document.getElementById('lobby').classList.contains('hide')"); if (ok === true) break; }
  await wait(1500);
  const rep = {};
  rep.webgl = await ev("(()=>{const c=document.createElement('canvas');const g=c.getContext('webgl');return g?g.getParameter(g.RENDERER):null})()");
  rep.fonts = await ev("document.fonts.check('20px Jua') && document.fonts.check('16px \"Gowun Dodum\"')");
  rep.size = await ev("[innerWidth, innerHeight]");
  rep.origin = await ev("location.href");
  rep.lobbyShown = await ev("!document.getElementById('lobby').classList.contains('hide')");
  await shot('1-lobby');
  await ev("aoxDesk.showTab('char')"); await wait(600); await shot('2-char');
  await ev("document.getElementById('setBtn').click()"); await wait(400);
  await ev("document.querySelector('.emoSlots button[data-i=\"0\"]').click(); document.querySelector('.emoAll button[data-k=\"6\"]').click();"); await wait(600);
  rep.emoStored = await ev("localStorage.getItem('aoxEmoKeys')");
  await shot('3-settings'); await ev("document.getElementById('setClose').click()");
  await ev("aoxDesk.showTab('play')"); await wait(300);
  await ev("document.getElementById('mkRoom').click()");
  for (let i = 0; i < 40; i++) { await wait(500); const t = await ev("document.getElementById('start').textContent"); if (/^게임 시작/.test(t)) break; }
  rep.invite = await ev("document.getElementById('invite').value");
  await shot('4-room');
  await ev("document.getElementById('bots').value=20; document.getElementById('bots').dispatchEvent(new Event('input')); document.getElementById('start').click()"); await wait(6000);
  await shot('5-game');
  // 키 입력 시험: 방향키 이동, Q 점프, E 차기, 1 이모지
  const key = async (keyCode, code) => { wc.sendInputEvent({ type: 'keyDown', keyCode, code }); await wait(120); wc.sendInputEvent({ type: 'keyUp', keyCode, code }); await wait(200); };
  for (let i = 0; i < 40; i++) { const ph = await ev("document.getElementById('timer').textContent"); if (ph && +ph > 0 && +ph < 10) break; await wait(500); }
  rep.before = await ev("(()=>{const b=document.querySelectorAll('#emoBar button');return [...b].map(x=>x.textContent)})()");
  const me = () => ev("window.__aoxMe ? __aoxMe() : null");
  rep.keyTest = { start: await me() };
  await key('Left'); await key('Left'); rep.keyTest.afterLeft = await me();
  await key('R', 'KeyR'); rep.keyTest.afterR = await me();
  await key('E', 'KeyE'); rep.keyTest.afterE = await me();
  rep.keyTest.phQ = (await ev('__aoxDbg()')).phase; await wait(1200); await key('Q', 'KeyQ'); await wait(800); rep.keyTest.afterQ = await me(); rep.keyTest.phQ2 = (await ev('__aoxDbg()')).phase;
  await wait(1200); await key('W', 'KeyW'); rep.keyTest.afterW = await me();
  await key('A', 'KeyA'); await key('D', 'KeyD'); rep.keyTest.afterAD = await me();
  rep.keysHint = await ev("document.getElementById('keys').textContent");
  await key('1', 'Digit1');
  await wait(400); await shot('6-keys');
  wc.sendInputEvent({ type: 'keyDown', keyCode: 'Escape' }); await wait(500); rep.menu = await ev("!!document.getElementById('pcMenu')"); await shot('7-menu');
  rep.errors = logs.filter(l => /\[(3|error)\]|Error/i.test(l)).slice(0, 15);
  fs.writeFileSync(path.join(OUTD, 'report.json'), JSON.stringify(rep, null, 2));
  app.exit(0);
});
