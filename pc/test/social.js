// 친구 접속 표시·바로 초대 시험 (두 사람):  sbmock 을 띄우고 A·B 두 프로세스로 실행
//   xvfb-run npx electron test/social.js A <공유폴더> <mock포트>   /   ... B ...
process.env.AOX_SOFTWARE_GL = process.env.AOX_SOFTWARE_GL || '1';
const { app } = require('electron');
const fs = require('fs'), path = require('path');
const [ROLE, SHARED, PORT] = process.argv.slice(-3);
const OUTD = path.resolve(SHARED); fs.mkdirSync(path.join(OUTD, ROLE), { recursive: true });
app.setPath('userData', path.join(OUTD, ROLE, 'userdata'));
require('../main.js');
const wait = ms => new Promise(r => setTimeout(r, ms));
const ME = { A: { uid: 'aaaa1111', name: '알파카A', sp: 'alpaca' }, B: { uid: 'bbbb2222', name: '비숑B', sp: 'bichon' } }[ROLE];
const OTHER = ROLE === 'A' ? { uid: 'bbbb2222', name: '비숑B' } : null; // A만 B를 친구로 갖고 시작해요
const mark = (k, v) => fs.writeFileSync(path.join(OUTD, ROLE, k + '.json'), JSON.stringify(v === undefined ? true : v));
const seen = async (r, k, ms = 60000) => { const f = path.join(OUTD, r, k + '.json'); for (let t = 0; t < ms; t += 300) { if (fs.existsSync(f)) return JSON.parse(fs.readFileSync(f, 'utf8')); await wait(300); } return null; };
app.on('browser-window-created', async (e, win) => {
  const wc = win.webContents; const logs = [];
  wc.on('console-message', ev => logs.push(`[${ev.level}] ${ev.message}`));
  await new Promise(r => wc.once('did-finish-load', r));
  const ev = s => wc.executeJavaScript(s).catch(err => 'ERR ' + err.message);
  const shot = async n => fs.writeFileSync(path.join(OUTD, ROLE + '-' + n + '.png'), (await wc.capturePage()).toPNG());
  const cfg = { sb: 'http://127.0.0.1:' + PORT, k: 'test' };
  await ev(`localStorage.setItem('aoxSocTest', ${JSON.stringify(JSON.stringify(cfg))}); localStorage.setItem('alpacaOX.v1', ${JSON.stringify(JSON.stringify({ profile: { uid: ME.uid, name: ME.name, sp: ME.sp, xp: 30000 }, games: ROLE === 'A' ? 12 : 7, friends: OTHER ? { [OTHER.uid]: { uid: OTHER.uid, name: OTHER.name, lv: 1, xp: 0, last: Date.now() } } : {} }))}); location.reload();`);
  await wait(1500);
  for (let i = 0; i < 90; i++) { await wait(1000); if (await ev("!document.getElementById('lobby').classList.contains('hide')")) break; }
  await ev(`window.__oxRelays = [${JSON.stringify(cfg)}]`);
  const rep = { role: ROLE };
  mark('ready');
  await seen(ROLE === 'A' ? 'B' : 'A', 'ready');
  await wait(3000);
  rep.dbg1 = await ev('__aoxDbg()');
  if (ROLE === 'A') {
    rep.dotOn = await ev("!!document.querySelector('#frList .dot.on')");
    rep.frText = await ev("document.getElementById('frList').textContent");
    await shot('1-online');
    await ev("document.querySelector('#frList .fr').click()"); await wait(600); rep.frCard = await ev("document.getElementById('frCard').innerText"); await shot('2-friendinfo'); await ev("document.getElementById('frClose').click()");
    await ev("document.querySelector('#frList .inv').click()");
    for (let i = 0; i < 40; i++) { await wait(500); const d = await ev('__aoxDbg()'); if (d.roster.length > 1) break; }
    await wait(1000);
    rep.dbg2 = await ev('__aoxDbg()'); rep.note = await ev("document.getElementById('frNote').textContent");
    await shot('4-room-with-B');
    mark('done', rep);
  } else {
    for (let i = 0; i < 60; i++) { await wait(500); if (await ev("!document.getElementById('mInv').classList.contains('hide')")) break; }
    rep.invText = await ev("document.getElementById('invP').innerText");
    await shot('3-invite');
    await ev("document.getElementById('invYes').click()");
    for (let i = 0; i < 60; i++) { await wait(500); const d = await ev('__aoxDbg()'); if (d.roster.length > 1) break; }
    await wait(2500);
    rep.dbg2 = await ev('__aoxDbg()'); rep.frText = await ev("document.getElementById('frList').textContent");
    await shot('5-joined');
    await seen('A', 'done', 30000);
  }
  rep.errors = logs.filter(l => /\[3\]|error/i.test(l)).slice(0, 10);
  fs.writeFileSync(path.join(OUTD, ROLE + '-report.json'), JSON.stringify(rep, null, 2));
  await wait(1500); app.exit(0);
});
