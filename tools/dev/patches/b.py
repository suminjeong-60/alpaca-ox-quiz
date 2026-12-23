import sys
p=sys.argv[1]; s=open(p).read()
def r(a,b):
    global s
    assert a in s, a[:70]
    s=s.replace(a,b,1)

# finishGame: 호스트가 결과를 보내고, 모두 같은 결과 화면
r("""function finishGame() {
  clearInterval(pickTimer); setPhase('result');
  const surv = ents.filter(e => e.alive).sort((a, b) => b.score - a.score || b.firsts - a.firsts || a.id - b.id);
  const earned = new Map();
  surv.forEach((e, i) => earned.set(e.id, 100 + ([100, 50, 20][i] || 0)));""","""function finishGame() {
  clearInterval(pickTimer); setPhase('result');
  const surv = ents.filter(e => e.alive).sort((a, b) => b.score - a.score || b.firsts - a.firsts || a.id - b.id);
  const earned = new Map();
  surv.forEach((e, i) => earned.set(e.id, 100 + ([100, 50, 20][i] || 0)));
  if (mode === 'host' && net) net.all({ t: 'end', es: ents.map(e => [e.score, e.alive ? 1 : 0, e.outRound || 0, earned.get(e.id) || 0]) });
  showResults(earned);
}
function showResults(earned) {
  setPhase('result'); clearInterval(pickTimer); $('mCard').classList.add('hide'); $('mTgt').classList.add('hide');
  const surv = ents.filter(e => e.alive).sort((a, b) => b.score - a.score || (earned.get(b.id) || 0) - (earned.get(a.id) || 0) || a.id - b.id);""")
r("    const key = e.isPlayer ? '@me' : e.name; const v = earned.get(e.id) || 0;","    const key = e === me ? '@me' : e.name; const v = earned.get(e.id) || 0;")
r("  const rows = all.slice(0, 10).map((e, i) => `<tr class=\"${e.isPlayer ? 'me' : ''}\">","  const rows = all.slice(0, 10).map((e, i) => `<tr class=\"${e === me ? 'me' : ''}\">")
r("$('quit').onclick = () => { if (phase !== 'result') quickFinish(); };","$('quit').onclick = () => { if (mode === 'client') { leaveRoom('방에서 나왔어요'); return; } if (phase !== 'result') quickFinish(); };")

# 키·버튼: 클라이언트면 방장에게 보냄
r("  if (ev.key === 'j' || ev.key === 'J') { if (me && phase === 'answer') spit(me); ev.preventDefault(); }","  if (ev.key === 'j' || ev.key === 'J') { act('spit'); ev.preventDefault(); }")
r("if (me && phase === 'answer') kick(me); ev.preventDefault(); }\n});","act('kick'); ev.preventDefault(); }\n});")
r("$('kick').addEventListener('pointerdown', ev => { ev.preventDefault(); if (me && phase === 'answer') kick(me); });","$('kick').addEventListener('pointerdown', ev => { ev.preventDefault(); act('kick'); });")
r("$('spit').addEventListener('pointerdown', ev => { ev.preventDefault(); if (me && phase === 'answer') spit(me); });","$('spit').addEventListener('pointerdown', ev => { ev.preventDefault(); act('spit'); });")

# update: 클라이언트 분기 + 호스트 스냅숏 송신 + 원격 카드 시간 초과
r("function update(dt) {\n  pt += dt; clock += dt;","function update(dt) {\n  if (mode === 'client') { clientUpdate(dt); return; }\n  pt += dt; clock += dt;")
r("  else if (phase === 'pick') { pickWait -= dt; if (pickWait <= 0) startRound(); }",
  """  else if (phase === 'pick') {
    if (pickHand && clock > pickDeadline) { const h = roundFirst, type = pick(pickHand), others = ents.filter(e => e.alive && e !== h); pending = { holder: h.id, type, target: CARDS[type].t && others.length ? pick(others).id : null }; pickHand = null; pickWait = 0.5; }
    pickWait -= dt; if (pickWait <= 0) startRound();
  }
  if (mode === 'host' && net) { sendT -= dt; if (sendT <= 0) { sendT = 0.08; net.all(snapshot()); } }""")

# loop: 결과 화면 중에도 클라이언트 렌더만
# 새 코드 블록 추가 (boot 앞)
r("// ---------- 시작 ----------","""// ---------- 친구 방 (방장 기기가 게임을 진행) ----------
const DIRN = [[0, -1], [1, 0], [0, 1], [-1, 0]];
const dirCode = e => DIRN.findIndex(d => d[0] === e.fx && d[1] === e.fy);
function snapshot() {
  return { t: 's', ph: phase, pt: +pt.toFixed(2), r: round, js: judgeStage, g: goldE ? goldE.id : -1, f: lblFirst.visible && lblFirst.userData.e ? lblFirst.userData.e.id : -1, c: lblCard.visible && lblCard.userData.e ? lblCard.userData.e.id : -1,
    e: ents.map(e => [e.gx, e.gy, Math.max(0, dirCode(e)), e.size, (e.alive ? 1 : 0) | (e.shield ? 2 : 0), e.score, e.kc % 1000, e.sc % 1000, Math.max(0, Math.round(e.spitBan * 10)), e.leashOn, e.flc % 1000]) };
}
function act(kind) {
  if (!me || phase !== 'answer') return;
  if (mode === 'client') { if (net) net.send({ t: kind }); return; }
  if (kind === 'kick') kick(me); else spit(me);
}
const cleanName = n => String(n || '').replace(/[\\u0000-\\u001f<>]/g, '').trim().slice(0, 10) || '알파카';
const cleanColor = c => /^#[0-9a-f]{6}$/i.test(c) ? c : '#f6ead7';
const cleanHat = h => HATS.some(x => x.id === h) ? h : 'none';
function uniqName(n, pid) { let m = n, k = 2; while (roster.some(p => p.pid !== pid && p.name === m) || BOTS.includes(m)) m = n.slice(0, 8) + k++; return m; }
function transport() { return window.__oxTransport ? window.__oxTransport() : peerTransport(); }
function peerTransport() { // PeerJS: 방장 = 'alpacaox-코드', 손님은 방장에게 직접 연결
  const T = { conns: {}, peer: null };
  T.host = (code, cb) => {
    const peer = T.peer = new Peer('alpacaox-' + code.toLowerCase(), { debug: 0 });
    peer.on('open', () => cb.open());
    peer.on('error', er => cb.error(er && er.type || 'error'));
    peer.on('disconnected', () => { try { peer.reconnect(); } catch (e) {} });
    peer.on('connection', c => {
      c.on('open', () => { T.conns[c.peer] = c; });
      c.on('data', d => cb.msg(c.peer, d));
      c.on('close', () => { delete T.conns[c.peer]; cb.leave(c.peer); });
      c.on('error', () => {});
    });
  };
  T.join = (code, cb) => {
    const peer = T.peer = new Peer({ debug: 0 });
    peer.on('error', er => cb.error(er && er.type || 'error'));
    peer.on('open', () => {
      const c = peer.connect('alpacaox-' + code.toLowerCase(), { reliable: true, serialization: 'json' });
      T.conns.host = c;
      c.on('open', () => cb.open());
      c.on('data', d => cb.msg('host', d));
      c.on('close', () => cb.close());
      c.on('error', () => cb.error('peer-unavailable'));
    });
  };
  T.send = m => { const c = T.conns.host; if (c && c.open) c.send(m); };
  T.to = (pid, m) => { const c = T.conns[pid]; if (c && c.open) c.send(m); };
  T.all = m => { for (const k in T.conns) { const c = T.conns[k]; if (c.open) c.send(m); } };
  T.kick = pid => { const c = T.conns[pid]; if (c) c.close(); };
  T.close = () => { try { T.peer && T.peer.destroy(); } catch (e) {} };
  return T;
}
function netNote(t) { $('netNote').textContent = t; }
function makeRoom() {
  if (net) return;
  if (!window.Peer && !window.__oxTransport) { netNote('이 화면에서는 친구 방을 쓸 수 없어요. 게임 웹사이트에서 열어 주세요.'); return; }
  const AB = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; roomCode = Array.from({ length: 5 }, () => AB[Math.floor(Math.random() * AB.length)]).join('');
  mode = 'host'; net = transport(); netNote('방을 여는 중…');
  roster = [{ pid: 'host', name: myName(), color: P.color, hat: P.hat }];
  net.host(roomCode, {
    open: () => { netNote(''); renderRoom(); },
    error: t => { if (t === 'unavailable-id') { net.close(); net = null; mode = 'solo'; makeRoom(); } else { netNote('방을 열지 못했어요. 인터넷 연결을 확인하고 다시 해 주세요.'); closeNet(); } },
    leave: pid => onLeave(pid),
    msg: (pid, m) => hostMsg(pid, m),
  });
}
function hostMsg(pid, m) {
  if (!m || typeof m !== 'object') return;
  if (m.t === 'hello') {
    if (phase !== 'lobby' && phase !== 'result') { net.to(pid, { t: 'busy' }); return; }
    if (roster.length >= 12 && !roster.some(p => p.pid === pid)) { net.to(pid, { t: 'full' }); return; }
    const p = roster.find(x => x.pid === pid) || (roster.push({ pid }), roster[roster.length - 1]);
    p.name = uniqName(cleanName(m.name), pid); p.color = cleanColor(m.color); p.hat = cleanHat(m.hat);
    sendRoster(); renderRoom(); return;
  }
  const e = ents.find(x => x.remote === pid);
  if (!e) return;
  if (m.t === 'in') { const d = Array.isArray(m.d) ? DIRN.find(x => x[0] === m.d[0] && x[1] === m.d[1]) : null; e.inp = { d: d || null, turn: !!m.turn }; }
  else if (m.t === 'kick') { if (phase === 'answer') kick(e); }
  else if (m.t === 'spit') { if (phase === 'answer') spit(e); }
  else if (m.t === 'pick' && phase === 'pick' && pickHand && roundFirst === e) {
    const type = pickHand.includes(m.type) ? m.type : pick(pickHand), tg = ents[m.target];
    pending = { holder: e.id, type, target: CARDS[type].t && tg && tg.alive && tg !== e ? tg.id : null };
    if (CARDS[type].t && pending.target == null) { const others = ents.filter(x => x.alive && x !== e); if (others.length) pending.target = pick(others).id; }
    pickHand = null; pickWait = 0.8;
  }
}
function onLeave(pid) {
  const i = roster.findIndex(p => p.pid === pid); if (i > 0) roster.splice(i, 1);
  const e = ents.find(x => x.remote === pid);
  if (e) { e.remote = null; e.human = false; e.inp = null; if (e.alive) { sayAll(`${esc(e.name)}이(가) 나가서 AI가 대신해요`, 1.6); const q = Q[round - 1]; e.bot = { knows: q ? Math.random() < KNOW[q.stars] : true, react: 0, decided: false, side: null, tx: e.gx, ty: e.gy, stuck: 0, cd: 0.2 }; } }
  sendRoster(); renderRoom();
}
function sendRoster() { if (net && mode === 'host') net.all({ t: 'roster', code: roomCode, ps: roster.map(p => ({ n: p.name, c: p.color, h: p.hat, host: p.pid === 'host' ? 1 : 0 })), bots: P.bots }); }
function joinRoom(code) {
  code = String(code || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
  if (!code || net) { if (!code) netNote('방 코드를 넣어 주세요.'); return; }
  if (!window.Peer && !window.__oxTransport) { netNote('이 화면에서는 친구 방을 쓸 수 없어요. 게임 웹사이트에서 열어 주세요.'); return; }
  mode = 'client'; net = transport(); roomCode = code; roster = []; netNote('방에 들어가는 중…');
  const timer = setTimeout(() => { if (mode === 'client' && !roster.length) { netNote('방을 찾지 못했어요. 코드를 확인해 주세요.'); closeNet(); } }, 15000);
  net.join(code, {
    open: () => net.send({ t: 'hello', name: myName(), color: P.color, hat: P.hat }),
    error: t => { clearTimeout(timer); netNote(t === 'peer-unavailable' ? '방을 찾지 못했어요. 코드를 확인해 주세요.' : '연결하지 못했어요. 인터넷 연결을 확인해 주세요.'); closeNet(); },
    close: () => { clearTimeout(timer); if (mode === 'client') leaveRoom('방장이 방을 닫았어요'); },
    msg: (from, m) => { if (from === 'host') clientMsg(m); },
  });
}
function closeNet() { if (net) net.close(); net = null; mode = 'solo'; roster = []; roomCode = ''; renderRoom(); }
function leaveRoom(msg) {
  closeNet();
  if (phase !== 'lobby') { $('mRes').classList.add('hide'); $('mCard').classList.add('hide'); $('mTgt').classList.add('hide'); openLobby(); }
  netNote(msg || '');
}
function renderRoom() {
  const inRoom = !!net && (mode === 'host' || roster.length);
  $('roomJoin').classList.toggle('hide', inRoom);
  $('roomBox').classList.toggle('hide', !inRoom);
  $('botsBox').classList.toggle('hide', mode === 'client');
  const nH = Math.max(1, roster.length);
  $('bots').max = String(PLAYERS - nH); if (P.bots > PLAYERS - nH) { P.bots = PLAYERS - nH; save(); }
  const total = mode === 'client' ? nH + (roomBots | 0) : nH + P.bots;
  $('start').disabled = mode === 'client';
  $('start').textContent = mode === 'client' ? '방장이 시작하기를 기다려요' : `게임 시작 (${total}마리)`;
  $('botsLbl').textContent = `· ${P.bots}마리 (사람까지 ${nH + P.bots}마리)`;
  if (!inRoom) return;
  $('roomTitle').textContent = `방 코드 ${roomCode}`;
  const link = location.origin + location.pathname + '?room=' + roomCode;
  $('invite').value = link;
  $('roster').innerHTML = roster.map(p => `<li><i style="background:${cleanColor(p.color)}"></i><span>${esc(p.name)}</span>${p.host ? '<b>방장</b>' : ''}</li>`).join('');
  $('roomNote').textContent = mode === 'host' ? `친구에게 방 코드나 링크를 보내 주세요. 사람 ${nH}명, AI ${P.bots}마리` : `사람 ${nH}명, AI ${roomBots}마리로 시작해요`;
}
let roomBots = 0;
function clientMsg(m) {
  if (!m || typeof m !== 'object') return;
  if (m.t === 'roster') { roster = (Array.isArray(m.ps) ? m.ps : []).slice(0, 12).map(p => ({ name: cleanName(p.n), color: cleanColor(p.c), hat: cleanHat(p.h), host: !!p.host })); roomBots = Math.max(0, Math.min(99, m.bots | 0)); netNote(''); renderRoom(); }
  else if (m.t === 'busy') { leaveRoom('이 방은 지금 게임 중이에요. 끝나면 다시 들어와 주세요.'); }
  else if (m.t === 'full') { leaveRoom('방이 가득 찼어요.'); }
  else if (m.t === 'start') clientStart(m);
  else if (m.t === 's') applySnap(m);
  else if (m.t === 'ban') banner(String(m.h || ''), Math.min(4, +m.d || 2));
  else if (m.t === 'drop' && fields[m.k]) fields[m.k].drop = 1;
  else if (m.t === 'cards' && Array.isArray(m.hand)) { const hand = m.hand.filter(k => CARDS[k]).slice(0, 3); if (hand.length === 3) openCards(hand, (type, target) => net && net.send({ t: 'pick', type, target })); }
  else if (m.t === 'end' && Array.isArray(m.es)) {
    const earned = new Map();
    m.es.forEach((a, i) => { const e = ents[i]; if (!e || !Array.isArray(a)) return; e.score = a[0] | 0; if (!a[1] && e.alive) { e.alive = false; } e.outRound = a[2] | 0; earned.set(i, a[3] | 0); });
    showResults(earned);
  }
}
function clientStart(m) {
  if (!Array.isArray(m.seats) || !Array.isArray(m.qids)) return;
  for (const e of ents) scene.remove(e.mesh.root);
  goldE = null; spits.length = 0; spitPool.forEach(x => x.visible = false);
  occ.fill(-1); ents = []; clock = 0; round = 0; speed = 1;
  const byId = new Map(qs.map(q => [q.id, q]));
  Q = m.qids.slice(0, ROUNDS).map(id => byId.get(id)).filter(Boolean);
  m.seats.slice(0, PLAYERS).forEach((st, i) => {
    const e = { id: i, isPlayer: i === m.you, human: !!st.hu, remote: null, hat: cleanHat(st.h), name: cleanName(st.n), gx: st.x | 0, gy: st.y | 0, size: 1, fx: 0, fy: -1, alive: true, score: 0, firsts: 0, moveCd: 0, kickCd: 0, kickT: 0, spitCd: 0, spitT: 0, spitBan: 0, kc: 0, sc: 0, flc: 0, region: 'N', enter: Infinity, shield: false, leashBy: -1, leashOn: -1, fly: null, fall: null, bot: {}, rx: 0, rz: 0, hop: 0, knock: 0, mesh: makeAlpacaMesh(cleanColor(st.c)), outRound: 0 };
    e.rx = wx(e.gx); e.rz = wz(e.gy); ents.push(e);
    if (e.human) setHat(e, e.hat);
  });
  me = ents[m.you] || ents[0];
  $('mRes').classList.add('hide'); $('lobby').classList.add('hide'); $('hud').classList.remove('hide');
  $('spd').classList.add('hide'); $('quit').classList.add('hide');
  $('qtext').textContent = '곧 시작해요!'; $('qmeta').style.visibility = 'hidden'; $('qans').textContent = ''; timerShow('', 'read');
  camMode = 'follow'; cPhase = ''; lastRev = 0; setPhase('intro');
}
let cPhase = '', lastRev = 0, inKey = '', inT = 0;
function applySnap(m) {
  if (mode !== 'client' || !Array.isArray(m.e) || !ents.length) return;
  const newRound = (m.r | 0) !== round; round = Math.max(0, Math.min(ROUNDS, m.r | 0)); judgeStage = m.js | 0;
  if (m.ph !== phase || newRound) { const prev = phase; phase = String(m.ph); pt = +m.pt || 0; onClientPhase(prev); }
  else if (Math.abs(pt - m.pt) > 0.3) pt = +m.pt || 0;
  m.e.forEach((a, i) => {
    const e = ents[i]; if (!e || !Array.isArray(a)) return;
    const [gx, gy, dc, size, fl, score, kc, sc, ban, lo, flc] = a;
    if (flc !== e.flc) { if (e.flcSeen) e.fly = { fx: e.rx, fz: e.rz, t: 0, d: 0.75 }; e.flc = flc; }
    if ((gx !== e.gx || gy !== e.gy) && !e.fly) e.hop = 1;
    e.gx = gx | 0; e.gy = gy | 0; e.size = size === 3 ? 3 : 1; const d = DIRN[dc] || DIRN[0]; e.fx = d[0]; e.fy = d[1];
    const alive = !!(fl & 1); if (e.alive && !alive) { e.alive = false; e.fall = { v: 0, y: 0 }; e.outRound = round; } else if (!e.alive && alive) { e.alive = true; e.fall = null; }
    const sh = !!(fl & 2); if (sh !== e.shield) { e.shield = sh; setBubble(e, sh); }
    e.score = score | 0;
    if (e.flcSeen && kc !== e.kc) e.kickT = 0.35; e.kc = kc;
    if (e.flcSeen && sc !== e.sc) spitFx(e, clientFront(e), false); e.sc = sc;
    e.spitBan = (ban | 0) / 10; e.leashOn = lo | 0; e.flcSeen = true;
    const [cx, cy] = centerCell(e); e.region = regionAt(cx, cy);
  });
  for (const e of ents) e.leashBy = -1; for (const e of ents) if (e.leashOn >= 0 && ents[e.leashOn]) ents[e.leashOn].leashBy = e.id;
  setGold(m.g >= 0 ? ents[m.g] : null);
  if (m.f >= 0 && ents[m.f]) { lblFirst.visible = true; lblFirst.userData.e = ents[m.f]; } else if (!goldE) lblFirst.visible = false;
  if (m.c >= 0 && ents[m.c]) { lblCard.visible = true; lblCard.userData.e = ents[m.c]; } else lblCard.visible = false;
  if (phase === 'judge' && judgeStage >= 2 && lastRev !== round && Q[round - 1]) { lastRev = round; showAnswer(Q[round - 1]); judgeSounds(0); }
}
function clientFront(e) { // 손님 화면용: 앞쪽 3칸 안의 알파카 (모양만)
  for (let k = 1; k <= SPIT_RANGE; k++) { const x = e.gx + e.fx * k, y = e.gy + e.fy * k; const t = ents.find(f => f !== e && f.alive && x >= f.gx && x < f.gx + f.size && y >= f.gy && y < f.gy + f.size); if (t) return { t, x, y }; }
  return { t: null, x: e.gx + e.fx * SPIT_RANGE, y: e.gy + e.fy * SPIT_RANGE };
}
function onClientPhase(prev) {
  const q = Q[round - 1];
  if (phase === 'read' && q) showQuestion(q);
  else if (phase === 'cards') { $('qmeta').style.visibility = 'hidden'; $('qtext').textContent = `${round}번 문제 전에 카드가 발동해요`; $('qans').textContent = ''; timerShow('', 'read'); }
  else if (phase === 'answer') { if (q && prev !== 'read') showQuestion(q); beep(1046, 0.15, 'triangle'); lastBeep = -1; }
}
function clientUpdate(dt) {
  pt += dt; clock += dt;
  if (bannerT > 0) { bannerT -= dt; if (bannerT <= 0) $('banner').classList.remove('on'); }
  for (const e of ents) if (e.spitBan > 0) e.spitBan -= dt;
  spitTick(dt);
  if (phase === 'read') timerShow(`읽는 중<br>${Math.max(1, Math.ceil(READ - pt))}`, 'read');
  else if (phase === 'answer') {
    const left = Math.max(0, ANSWER - pt); timerShow(Math.ceil(left), left <= 3 ? 'hurry' : '');
    const s2 = Math.ceil(left); if (s2 <= 3 && s2 !== lastBeep && s2 > 0) { lastBeep = s2; beep(740, 0.09, 'square', 0.04); }
  }
  // 내 입력을 방장에게
  const d = me && me.alive ? heldDir() : null, key = d ? d.join(',') + (turnOnly() ? 't' : '') : '';
  inT -= dt;
  if (net && (key !== inKey || inT <= 0)) { inKey = key; inT = 0.5; net.send({ t: 'in', d: d || null, turn: d ? turnOnly() : false }); }
  if (touch && me) { const kb = $('kick'); kb.classList.toggle('cd', me.spitBan > 0); const lbl = me.spitBan > 0 ? `금지<br>${Math.ceil(me.spitBan)}` : '뒷발<br>차기'; if (kb.innerHTML !== lbl) kb.innerHTML = lbl; }
  hudTick();
}
$('mkRoom').onclick = () => makeRoom();
$('joinRoom').onclick = () => joinRoom($('code').value);
$('code').addEventListener('keydown', ev => { if (ev.key === 'Enter') joinRoom($('code').value); });
$('leaveRoom').onclick = () => leaveRoom('');
$('copyInv').onclick = () => { const v = $('invite').value; try { navigator.clipboard.writeText(v).then(() => { $('copyInv').textContent = '복사했어요'; }, () => { $('invite').select(); }); } catch (e) { $('invite').select(); } };

// ---------- 시작 ----------""")

# 대기실에서 방 상태 반영
r("  if (me) { me.mesh.mat.color.set(P.color); setHat(me, P.hat); }\n  renderRank();","  if (me) { me.mesh.mat.color.set(P.color); setHat(me, P.hat); }\n  renderRank(); renderRoom();")
r("$('bots').addEventListener('input', ev => { P.bots = Math.max(0, Math.min(99, +ev.target.value | 0)); save(); $('botsLbl').textContent = `· ${P.bots}마리 (나까지 ${P.bots + 1}마리)`; $('start').textContent = `게임 시작 (${P.bots + 1}마리)`; });",
  "$('bots').addEventListener('input', ev => { P.bots = Math.max(0, Math.min(99, +ev.target.value | 0)); save(); renderRoom(); if (mode === 'host') sendRoster(); });")
r("$('nm').addEventListener('input', ev => { P.name = ev.target.value.slice(0, 10); save(); if (me) me.name = myName(); renderRank(); });",
  "$('nm').addEventListener('input', ev => { P.name = ev.target.value.slice(0, 10); save(); if (me) me.name = myName(); renderRank(); if (mode === 'host' && roster[0]) { roster[0].name = myName(); sendRoster(); renderRoom(); } else if (mode === 'client' && net) net.send({ t: 'hello', name: myName(), color: P.color, hat: P.hat }); });")
r("$('start').onclick = () => {","$('start').onclick = () => {\n  if (mode === 'client') return;")
# 색/모자 바뀌면 방에 알림
r("    P.hat = h.id; save(); renderLobby();","    P.hat = h.id; save(); renderLobby(); roomProfile();")
r("[...$('sw').querySelectorAll('button')].forEach(b => b.onclick = () => { P.color = b.dataset.c; save(); renderLobby(); });","[...$('sw').querySelectorAll('button')].forEach(b => b.onclick = () => { P.color = b.dataset.c; save(); renderLobby(); roomProfile(); });")
r("  $('cc').onchange = () => renderLobby();","  $('cc').onchange = () => { renderLobby(); roomProfile(); };")
r("function renderLobby() {","function roomProfile() { if (mode === 'host' && roster[0]) { Object.assign(roster[0], { name: myName(), color: P.color, hat: P.hat }); sendRoster(); renderRoom(); } else if (mode === 'client' && net) net.send({ t: 'hello', name: myName(), color: P.color, hat: P.hat }); }\nfunction renderLobby() {")
# openLobby: 클라이언트 게임 뒤 미리보기 정리
r("  if (!ents.length || !me) { newPreview(); }","  if (!ents.length || !me || mode === 'client' || !ents[0].isPlayer) { newPreview(); }")
# boot: ?room= 자동 들어가기
r("  newPreview(); openLobby();\n","  newPreview(); openLobby();\n  try { const rc = new URLSearchParams(location.search).get('room'); if (rc) { $('code').value = rc.toUpperCase().slice(0, 6); setTimeout(() => joinRoom(rc), 400); } } catch (e) {}\n")
# 호스트가 대기실로 돌아오면 방 손님에게도 목록
r("function openLobby() {\n  setPhase('lobby'); clearInterval(pickTimer);","function openLobby() {\n  setPhase('lobby'); clearInterval(pickTimer); pickHand = null;\n  if (mode === 'host') setTimeout(sendRoster, 50);")
# 테스트 훅 확장
r("window.__ox = { step(dt) {","window.__ox = { makeRoom, joinRoom, leaveRoom, get mode() { return mode; }, get roster() { return roster; }, step(dt) {")
open(p,'w').write(s); print('ok B')
