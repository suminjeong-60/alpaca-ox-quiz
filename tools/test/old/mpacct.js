const { JSDOM } = require('jsdom');
const fs = require('fs');
const G = process.env.G || (require('path').resolve(__dirname, '../../..') + '/');
const Q = JSON.parse(fs.readFileSync(G + 'questions.json', 'utf8'));
const three = fs.readFileSync(require.resolve('three/build/three.min.js'), 'utf8');
const game = fs.readFileSync(G + 'game.js', 'utf8');
// 메모리 연결
const hub = { hosts: {} }, LOG = [];
const defer = f => setTimeout(f, 0), clone = m => JSON.parse(JSON.stringify(m));
let nextId = 1;
function memTransport() {
  const T = { conns: {} };
  T.host = (code, cb) => { hub.hosts[code.toLowerCase()] = { cb, T }; defer(() => cb.open()); };
  T.join = (code, cb) => { const h = hub.hosts[code.toLowerCase()]; if (!h) { defer(() => cb.error('peer-unavailable')); return; } const pid = 'p' + nextId++; T.pid = pid; T.cb = cb; T.h = h; h.T.conns[pid] = { send: m => defer(() => { LOG.push(JSON.stringify(m)); cb.msg('host', clone(m)); }), close: () => defer(() => cb.close()) }; T.send = m => defer(() => h.cb.msg(pid, clone(m))); defer(() => cb.open()); };
  T.to = (pid, m) => { const c = T.conns[pid]; if (c) c.send(m); };
  T.all = m => { for (const k in T.conns) T.conns[k].send(m); };
  T.close = () => { if (T.h) { delete T.h.T.conns[T.pid]; const hc = T.h.cb; defer(() => hc.leave(T.pid)); } else { for (const k in T.conns) T.conns[k].close(); } };
  if (!T.send) T.send = () => {};
  return T;
}
const bus = new Set();
function memBoard() { const B = { onmsg: null }; bus.add(B); B.pub = s => { LOG.push(s); for (const o of bus) defer(() => o.onmsg && o.onmsg(s)); }; B.close = () => bus.delete(B); return B; }
const PZH = { ps: new Map(), rooms: new Map(), n: 0 };
function fakePlaza(o) { // 서버(cf/worker.js /plaza)를 흉내: 들어오면 a, 움직이면 s, 나가면 g, 방 목록 rooms
  const id = 'u' + (++PZH.n), P = { ok: false, id, o, x: o.x, z: o.z, d: o.d, me: o.me, room: null, others: new Map() };
  { const on0 = o.on; o = Object.assign({}, o, { on: Object.assign({}, on0, { add: (i, info, x, z, d) => { P.others.set(i, { info, x, z, d }); on0.add(i, info, x, z, d); }, move: (i, x, z, d) => { const q = P.others.get(i); if (q) Object.assign(q, { x, z, d }); on0.move(i, x, z, d); }, gone: i => { P.others.delete(i); on0.gone(i); } }) }); P.o = o; }
  const others = () => [...PZH.ps.values()].filter(q => q !== P && q.o.ns === o.ns);
  const roomsOf = () => [...PZH.rooms.values()].filter(r => r.ns === o.ns).map(r => r.r);
  const bcastRooms = () => { for (const q of PZH.ps.values()) if (q.o.ns === o.ns) defer(() => q.o.on.rooms && q.o.on.rooms(roomsOf())); };
  defer(() => { PZH.ps.set(id, P); P.ok = true; o.on.status && o.on.status('open'); o.on.welcome && o.on.welcome(id, roomsOf());
    for (const q of others()) { o.on.add(q.id, q.me, q.x, q.z, q.d); defer(() => q.o.on.add(id, P.me, P.x, P.z, P.d)); } });
  P.move = (x, z, d) => { if (P.x === x && P.z === z && P.d === d) return; P.x = x; P.z = z; P.d = d; for (const q of others()) defer(() => q.o.on.move(id, x, z, d)); };
  P.setMe = m => { P.me = Object.assign({}, P.me, m); for (const q of others()) defer(() => q.o.on.add(id, P.me, P.x, P.z, P.d)); };
  P.emo = () => {};
  P.announceRoom = r => { PZH.rooms.set(id, { ns: o.ns, r: Object.assign({}, r, { by: P.me.n }) }); bcastRooms(); };
  P.removeRoom = () => { PZH.rooms.delete(id); bcastRooms(); };
  P.close = () => { PZH.ps.delete(id); PZH.rooms.delete(id); P.ok = false; for (const q of others().concat([...PZH.ps.values()])) defer(() => q.o.on.gone(id)); bcastRooms(); };
  return P;
}
function mkWin(name, url) {
  const html = fs.readFileSync(G + 'index.html', 'utf8').replace(/<script src="https:[^"]+"><\/script>/g, '').replace('<script src="game.js"></script>', '');
  const dom = new JSDOM(html, { runScripts: 'outside-only', pretendToBeVisual: true, url: url || 'https://x.test/alpaca/' });
  const w = dom.window; w.errs = []; w.addEventListener('error', e => w.errs.push(name + ': ' + e.message));
  w.requestAnimationFrame = () => 0; w.matchMedia = q => ({ matches: /coarse/.test(q) && !/desk/.test(url || '') });
  const ctx = new Proxy({}, { get: (t, k) => k === 'measureText' ? () => ({ width: 10 }) : (typeof k === 'string' ? (t[k] ?? (() => {})) : undefined), set: (t, k, v) => (t[k] = v, true) });
  w.HTMLCanvasElement.prototype.getContext = () => ctx;
  w.fetch = async (u) => { u = String(u).split('?')[0]; if (u.endsWith('questions.json')) return { ok: true, json: async () => Q }; const f = G + u.split('/').pop(); if (!fs.existsSync(f)) return { ok: false, status: 404 }; const b = fs.readFileSync(f); return { ok: true, headers: { get: () => b.length }, arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.length), json: async () => JSON.parse(b) }; };
  w.TextDecoder = TextDecoder; w.TextEncoder = TextEncoder; w.Image.prototype.decode = async function () {}; w.URL.createObjectURL = () => 'blob:x'; w.URL.revokeObjectURL = () => {};
  w.__oxTransport = memTransport; w.__oxBoard = memBoard; w.__oxPlazaUrl = 'https://x.test'; w.AoxPlaza = { connect: o => fakePlaza(o) };
  w.eval(three); w.eval(`THREE.WebGLRenderer = class { constructor(){ this.domElement = document.createElement('canvas'); this.shadowMap = {}; this.capabilities = {}; } setPixelRatio(){} setSize(){} render(){} setClearColor(){} getPixelRatio(){return 1} };`); try { w.eval(game); } catch (e) { w.errs.push('eval ' + e.message); }
  return w;

  return w;
}
const sleep = ms => new Promise(r => setTimeout(r, ms));
const vis = (d, id) => !d.getElementById(id).classList.contains('hide');
function fakeApi(w) {
  const U = new Map(), T = new Map(), j = (st, o) => ({ ok: st < 400, status: st, json: async () => o });
  const meOf = u => ({ email: u.email, nick: u.nick, pet: u.pet, pets: u.pets, items: u.items, equip: u.equip, xp: u.xp, lv: 1, coins: u.coins, games: u.games, wins: 0, created: 1 });
  const f0 = w.fetch; w.__api = { U, T, calls: [] };
  w.fetch = async (url, o = {}) => { url = String(url); if (!/\/api\//.test(url)) return f0(url, o);
    const p = url.split('/api/')[1], path = p.split('?')[0], b = o.body ? JSON.parse(o.body) : {}, tok = ((o.headers || {}).authorization || '').replace('Bearer ', ''), u = U.get(T.get(tok)); w.__api.calls.push([path, o.method || 'GET', Object.keys(b)]);
    if (/password|pw/.test(JSON.stringify(Object.keys(b))) && w.localStorage && Object.values(w.localStorage).join('').includes(b.password)) w.__api.leak = true;
    const nickTaken = n => [...U.values()].some(x => x.nick === n);
    if (path === 'nick-ok') { const n = decodeURIComponent(p.split('n=')[1] || ''); return j(200, nickTaken(n) ? { ok: false, msg: '이미 쓰는 닉네임이에요.' } : { ok: true }); }
    if (path === 'signup') { if (U.has(b.email)) return j(409, { error: 'email_taken', msg: '이미 가입한 이메일이에요. 로그인해 주세요.' }); if (!b.age14 || !b.agree || (b.password || '').length < 8) return j(400, { error: 'bad', msg: '입력을 확인해 주세요.' });
      const im = b.import || {}, u2 = { email: b.email, pw: 'h:' + b.password.length + b.password.split('').reverse().join(''), nick: b.nick, pet: b.pet, pets: [b.pet], items: (im.items || []).slice(0, 10), equip: { h: 'none', g: 'none', t: 'none', c: 'none' }, xp: Math.min(im.xp | 0, 5000), coins: Math.min(im.coins | 0, 3000), games: 0, rec: 'ABCD-EFGH-JKLM' };
      U.set(b.email, u2); const t = 'tok' + U.size; T.set(t, b.email); return j(200, { token: t, recovery: u2.rec, me: meOf(u2) }); }
    if (path === 'login') { const x = U.get(b.email); if (!x || x.pw !== 'h:' + b.password.length + b.password.split('').reverse().join('')) return j(401, { error: 'bad_login', msg: '이메일이나 비밀번호가 맞지 않아요.' }); const t = 'tok' + Math.random(); T.set(t, b.email); return j(200, { token: t, me: meOf(x) }); }
    if (path === 'recover') { const x = U.get(b.email); if (!x || x.rec !== b.code) return j(400, { error: 'bad_code', msg: '이메일이나 복구 코드가 맞지 않아요.' }); x.pw = 'h:' + b.password.length + b.password.split('').reverse().join(''); x.rec = 'NEWC-ODEX-YZ23'; const t = 'tok' + Math.random(); T.set(t, b.email); return j(200, { token: t, recovery: x.rec, me: meOf(x) }); }
    if (!u) return j(401, { error: 'auth', msg: '다시 로그인해 주세요.' });
    if (path === 'me') return j(200, { me: meOf(u) });
    if (path === 'buy') { if (b.kind === 'pet') { if (u.pets.includes(b.id)) return j(409, { error: 'owned', me: meOf(u) }); if (u.coins < 1000) return j(402, { error: 'coins', msg: '코인이 부족해요.' }); u.coins -= 1000; u.pets.push(b.id); return j(200, { me: meOf(u), paid: 1000 }); } if (u.items.includes(b.id)) return j(409, { error: 'owned', me: meOf(u) }); u.items.push(b.id); return j(200, { me: meOf(u), paid: 0 }); }
    if (path === 'equip') { u.equip = Object.assign(u.equip, b.equip); return j(200, { me: meOf(u) }); }
    if (path === 'nick') { u.nick = b.nick; return j(200, { me: meOf(u) }); }
    if (path === 'pet') { if (!u.pets.includes(b.sp)) return j(400, { error: 'not_owned' }); u.pet = b.sp; return j(200, { me: meOf(u) }); }
    if (path === 'result') { u.xp += b.xp; u.coins += 10; u.games++; return j(200, { me: meOf(u), got: { xp: b.xp, coins: 10 } }); }
    if (path === 'logout') return j(200, {});
    return j(404, { error: 'nf' });
  };
}
(async () => {
  const R = {}, A = mkWin('A', 'https://suminjeong-60.github.io/alpaca-ox-quiz/preview/'); A.__oxAcctUrl = 'https://api.test'; fakeApi(A); const d = A.document, $ = id => d.getElementById(id);
  const dump = name => { let h = '<!DOCTYPE html>' + d.documentElement.outerHTML; h = h.replace(/<script[\s\S]*?<\/script>/g, '').replace('<head>', '<head><base href="../../">'); fs.mkdirSync((__dirname + '/../out'), { recursive: true }); fs.writeFileSync(__dirname + '/../out/' + name + '.html', h); };
  A.__ox_preset = 1; await sleep(5200); const ox = A.__ox;
  R.authShown = !$('mAuth').classList.contains('hide') && !$('auS1').classList.contains('hide'); dump('auth-signup');
  $('auEmail').value = 'jeong@test.kr'; $('auPw').value = 'alpaca12'; $('auGo').click(); await sleep(10); R.needAge = $('auErr').textContent;
  $('auAge').checked = true; $('auGo').click(); await sleep(10); R.needAgree = $('auErr').textContent;
  $('auAgree').checked = true; $('auGo').click(); await sleep(20); R.nickShown = !$('auS2').classList.contains('hide');
  $('auNick').value = '말랑정'; dump('auth-nick'); $('auNickGo').click(); await sleep(40); R.petShown = !$('auS3').classList.contains('hide'); R.petCount = $('auPets').children.length;
  $('auPets').querySelector('[data-k=penguin]').click(); await sleep(10); dump('auth-pet'); $('auPetGo').click(); await sleep(60);
  R.codeShown = !$('auS4').classList.contains('hide') && $('auCode').textContent; R.pwCleared = $('auPw').value === ''; dump('auth-code');
  $('auDone').click(); await sleep(400);
  R.after = { on: ox.acctOn, sp: ox.P.sp, ownSp: ox.P.ownSp, name: ox.P.name, coins: ox.P.coins, lobby: !$('lobby').classList.contains('hide'), tokSaved: !!A.localStorage.getItem('alpacaOX.tokp'), pwOnDevice: Object.values(A.localStorage).join('').includes('alpaca12') };
  R.lockedInGrid = [...d.querySelectorAll('#spk button.lk')].length;
  // 상점: 펫 코인 부족 → 막힘, 코인 생기면 서버가 차감, 모자는 무료
  $('shopBtn').click(); await sleep(60); dump('shop-locked');
  const buy = async id => { const b = [...d.querySelectorAll('#shopL button')].find(x => x.dataset.b === id || x.dataset.buy === id || (x.className.includes('buy') && x.closest('.shItem') && x.closest('.shItem').querySelector(`[data-v="${id}"]`))); if (!b) return 'nobtn'; b.click(); await sleep(30); if ($('buyOk').disabled) { const q = $('buyQ').textContent; $('buyNo').click(); return q + ' [막힘]'; } $('buyOk').click(); await sleep(60); const q = $('buyQ').textContent; if (!$('mBuy').classList.contains('hide')) { $('buyNo').click(); return q + ' [서버 거절]'; } return 'ok'; };
  R.buyCatNoCoin = await buy('cat');
  A.__api.U.get('jeong@test.kr').coins = 1500; ox.P.coins = 1500; R.buyCat = await buy('cat'); R.catAfter = { coins: ox.P.coins, own: ox.P.ownSp.includes('cat'), server: A.__api.U.get('jeong@test.kr').coins };
  d.querySelector('#shopSeg [data-c=hat]').click(); await sleep(30); R.buyHat = await buy('hm2'); R.hatAfter = { coins: ox.P.coins, own: ox.P.owned.includes('hm2'), server: A.__api.U.get('jeong@test.kr').items };
  $('shopClose').click();
  // 착용·닉네임이 서버로
  ox.P.hat = 'hm2'; ox.P.name = '말랑정2'; A.__ox.P.sp = 'cat'; ox.snap && 0; ox.save(); await sleep(1000); const su = A.__api.U.get('jeong@test.kr'); R.synced = { equipH: su.equip.h, nick: su.nick, pet: su.pet };
  // 다시 로그인 / 비밀번호 틀림 / 복구 코드
  A.localStorage.removeItem('alpacaOX.tokp'); const p2 = ox.acctStart(true); await sleep(20); $('auTabIn').click(); $('auEmail').value = 'jeong@test.kr'; $('auPw').value = 'wrongpw11'; $('auGo').click(); await sleep(40); R.wrongPw = $('auErr').textContent;
  $('auForgot').click(); await sleep(10); dump('auth-recover'); $('auRCode').value = 'ABCD-EFGH-JKLM'; $('auRPw').value = 'newpass99'; $('auRGo').click(); await sleep(60); R.recoverNewCode = $('auCode').textContent; $('auDone').click(); await p2;
  R.relogin = { sp: ox.P.sp, ownSp: ox.P.ownSp, coins: ox.P.coins, name: ox.P.name, hat: ox.P.hat };
  // 가입 없이 놀기(만 14세 미만)
  const B = mkWin('B', 'https://suminjeong-60.github.io/alpaca-ox-quiz/preview/'); B.__oxAcctUrl = 'https://api.test'; fakeApi(B); await sleep(5200); B.document.getElementById('auGuest').click(); await sleep(300); R.guest = { on: B.__ox.acctOn, lobby: !B.document.getElementById('lobby').classList.contains('hide'), auth: B.document.getElementById('mAuth').classList.contains('hide') };
  // 서버 없음(깃허브 본판 주소): 지금처럼
  const C = mkWin('C', 'https://x.test/alpaca/'); await sleep(5200); R.noServer = { authHidden: C.document.getElementById('mAuth').classList.contains('hide'), lobby: !C.document.getElementById('lobby').classList.contains('hide'), on: C.__ox.acctOn };
  R.leak = !!A.__api.leak; R.calls = A.__api.calls.map(c => c[0]).join(',');
  console.log(JSON.stringify(R, null, 1)); console.log('errors', [A, B, C].flatMap(w => w.errs).filter(e => !/toDataURL/.test(e)).slice(0, 8)); process.exit(0);
})();
