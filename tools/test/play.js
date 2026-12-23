// 이 저장소의 게임을 진짜 브라우저(크로미움)로 켜고 한 판을 시작해 화면을 찍어요. 인터넷이 없어도 돼요.
// 처음 한 번: cd tools/test && npm install      (리눅스용 크로미움이 같이 와요. 다른 컴퓨터는 CHROME=크롬 실행 파일 주소)
// 쓰기: node play.js            웹판
//       node play.js preview/   시험판
//       URL_BASE=http://127.0.0.1:8787/ node play.js preview/    켜 둔 흉내 서버(wrangler dev)의 게임
// 환경값: WAIT=한 판 지켜볼 초(기본 15), OUT=그림 폴더(기본 out), W·H=화면 크기, BOTS=AI 수(기본 30)
const http = require('http'), fs = require('fs'), path = require('path');
const pp = require('puppeteer-core');
const ROOT = path.resolve(process.env.REPO || path.join(__dirname, '..', '..')), SUB = process.argv[2] || '', BASE = process.env.URL_BASE || '';
const OUT = path.resolve(process.env.OUT || path.join(__dirname, 'out')), WAIT = +(process.env.WAIT || 15), NAME = SUB ? 'preview' : 'web';
const MT = { html: 'text/html', js: 'text/javascript', css: 'text/css', json: 'application/json', jpg: 'image/jpeg', png: 'image/png', glb: 'model/gltf-binary', webmanifest: 'application/manifest+json' };
const LOCAL = { 'three.min.js': 'three/build/three.min.js', 'peerjs.min.js': 'peerjs/dist/peerjs.min.js' };
const missing = [];
const S = http.createServer((q, r) => {
  let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
  const f = path.join(ROOT, p);
  if (!f.startsWith(ROOT + path.sep) || !fs.existsSync(f)) { missing.push(p); r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': MT[f.split('.').pop()] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
});
const sleep = s => new Promise(r => setTimeout(r, s * 1000));
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  await new Promise(r => S.listen(0, '127.0.0.1', r)); const base = BASE || `http://127.0.0.1:${S.address().port}/`;
  let exe = process.env.CHROME, args = ['--no-sandbox'];
  if (!exe) { const { default: C } = await import('@sparticuz/chromium'); C.setGraphicsMode = true; exe = await C.executablePath(); args = C.args; }
  const b = await pp.launch({ executablePath: exe, headless: 'shell', args: [...args, '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-proxy-server'], defaultViewport: { width: +(process.env.W || 1100), height: +(process.env.H || 640) } });
  const pg = await b.newPage(), errs = [], out = new Set(); pg.on('pageerror', e => errs.push(e.message)); pg.on('error', e => errs.push('브라우저 탭이 죽음(메모리 부족일 때가 많아요, BOTS를 줄여 보세요): ' + e.message)); pg.on('framenavigated', f => { if (f === pg.mainFrame() && process.env.DEBUG) console.log('nav', f.url()); });
  await pg.setRequestInterception(true);
  pg.on('request', q => {
    const u = q.url(); if (u.startsWith(base) || /^(data|blob):/.test(u)) return q.continue();
    for (const k in LOCAL) if (u.includes(k)) return q.respond({ contentType: 'text/javascript', body: fs.readFileSync(require.resolve(LOCAL[k])) });
    out.add(new URL(u).host); q.abort(); // 바깥 인터넷은 끄고 해요
  });
  // 친구 방 연결은 흉내로 대신해요(바깥 인터넷 없이도 방이 열리게)
  await pg.evaluateOnNewDocument(() => { window.__oxTransport = () => ({ host(c, cb) { setTimeout(() => cb.open(), 50); }, join() {}, send() {}, to() {}, all() {}, kick() {}, close() {} }); });
  // 로그인 화면 없이 '가입 없이 놀기'로 들어가고 AI 수를 정해요
  await pg.evaluateOnNewDocument(n => { if (!localStorage.getItem('alpacaOX.v1')) localStorage.setItem('alpacaOX.v1', JSON.stringify({ guest: 1, profile: { name: '시험', bots: n } })); }, +(process.env.BOTS || 30));
  await pg.goto(base + SUB, { waitUntil: 'domcontentloaded' });
  const vis = id => pg.evaluate(i => { const e = document.getElementById(i); return !!e && e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden'; }, id);
  const t0 = Date.now(); while (await vis('loading') && Date.now() - t0 < 120000) await sleep(0.5);
  const ok1 = !(await vis('loading')); await sleep(3); await pg.screenshot({ path: path.join(OUT, NAME + '-1-lobby.png') });
  console.log(ok1 ? 'ok   ' : 'FAIL ', '불러오기', Math.round((Date.now() - t0) / 1000) + '초');
  const click = id => pg.evaluate(i => { const e = document.getElementById(i); if (e) e.click(); return !!e; }, id);
  await click('mkRoom'); await sleep(1); await pg.screenshot({ path: path.join(OUT, NAME + '-2-room.png') });
  await pg.evaluate(() => { const b = document.querySelector('#rMode button,#rMode [data-m]'); if (b) b.click(); }); await sleep(2);
  await pg.screenshot({ path: path.join(OUT, NAME + '-3-wait.png') });
  await click('start');
  const st = () => pg.evaluate(() => ['qno', 'qtext', 'timer'].map(i => (document.getElementById(i) || {}).textContent || '').join(' | '));
  // 그래픽 카드 없는 컴퓨터는 100마리를 그리느라 느려서, 첫 문제가 나올 때까지 기다려요
  for (let i = 0; i < 80 && !/\d/.test((await st()).split('|')[0]); i++) await sleep(1);
  await pg.screenshot({ path: path.join(OUT, NAME + '-4-question.png') });
  const s1 = await st(); console.log('첫 문제:', s1); await sleep(WAIT);
  const s2 = await st(); console.log(WAIT + '초 뒤:', s2); await pg.screenshot({ path: path.join(OUT, NAME + '-5-later.png') });
  const ok2 = /\d/.test(s1) && s1.split('|')[1].trim().length > 3; console.log(ok2 ? 'ok   ' : 'FAIL ', '문제가 나옴'); 
  console.log(errs.length ? 'FAIL ' : 'ok   ', '게임 오류', errs.length + '개', errs.slice(0, 5).join(' / '));
  if (missing.length) console.log('없는 파일:', [...new Set(missing)].join(', '));
  console.log('끊어 둔 바깥 주소:', [...out].join(', ') || '없음'); console.log('그림:', OUT);
  await b.close(); S.close(); process.exit(ok1 && ok2 && !errs.length ? 0 : 1);
})().catch(e => { console.error(e); process.exit(1); });
