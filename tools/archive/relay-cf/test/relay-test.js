// 중계 서버 시험: 방장 1명 + 손님 2명이 같은 방에서 메시지를 주고받는지, 다른 방·허용 안 된 주소는 막히는지 봐요
// 쓰는 법: wrangler dev 를 켠 뒤  RELAY=ws://127.0.0.1:8787 node test/relay-test.js
const WebSocket = require('ws');
const BASE = (process.env.RELAY || 'ws://127.0.0.1:8787').replace(/\/+$/, '');
const ORIGIN = 'https://suminjeong-60.github.io';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const open = (room, origin = ORIGIN) => new Promise((res, rej) => {
  const ws = new WebSocket(`${BASE}/ws?room=${room}`, { headers: { Origin: origin } });
  ws.got = []; ws.on('message', d => ws.got.push(String(d)));
  ws.on('open', () => res(ws)); ws.on('unexpected-response', (q, r) => rej(new Error('HTTP ' + r.statusCode))); ws.on('error', rej);
});
let fail = 0; const check = (ok, what) => { console.log((ok ? 'ok   ' : 'FAIL ') + what); if (!ok) fail++; };
(async () => {
  const host = await open('abc23'), c1 = await open('abc23'), c2 = await open('ABC23'), other = await open('zzz99');
  host.send(JSON.stringify({ s: 'aox1/abc23/h' }));
  c1.send(JSON.stringify({ s: 'aox1/abc23/c/aa1' }));
  c2.send(JSON.stringify({ s: 'aox1/abc23/c/bb2' }));
  other.send(JSON.stringify({ s: 'aox1/abc23/h' })); // 다른 방 연결은 이 방 주제를 못 들어요
  await sleep(200);
  c1.send(JSON.stringify({ p: 'aox1/abc23/h', d: '{"f":"aa1","hi":1}' }));
  host.send(JSON.stringify({ p: 'aox1/abc23/c/aa1', d: '{"t":"_ok"}' }));
  host.send(JSON.stringify({ p: 'aox1/abc23/c/bb2', d: '{"t":"s"}' }));
  other.send(JSON.stringify({ p: 'aox1/abc23/h', d: 'spam' }));
  host.send('ping');
  await sleep(300);
  check(host.got.some(m => JSON.parse(m).d === '{"f":"aa1","hi":1}'), '손님 → 방장 전달');
  check(c1.got.some(m => m.includes('_ok')) && !c1.got.some(m => m.includes('"t\\":\\"s')), '방장 → 손님1에게만 전달');
  check(c2.got.length === 1 && c2.got[0].includes('\\"t\\":\\"s'), '방장 → 손님2에게만 전달(방 코드 대소문자 무시)');
  check(other.got.length === 0, '다른 방 연결은 아무것도 못 받음');
  check(!host.got.some(m => m.includes('spam')), '다른 방 연결이 보낸 메시지는 막힘');
  check(host.got.includes('pong'), 'ping → pong 자동 응답');
  let blocked = false; try { const x = await open('abc23', 'https://evil.example'); x.close(); } catch (e) { blocked = /403/.test(e.message); }
  check(blocked, '허용 안 된 사이트에서 접속 막힘');
  let bad = false; try { const x = await open('a/b'); x.close(); } catch (e) { bad = /400/.test(e.message); }
  check(bad, '잘못된 방 코드 막힘');
  // 끊긴 손님은 목록에서 빠지고, 남은 사람은 계속 주고받아요
  c1.close(); await sleep(200);
  host.send(JSON.stringify({ p: 'aox1/abc23/c/bb2', d: 'after' })); await sleep(200);
  check(c2.got.some(m => m.includes('after')), '손님 하나가 나가도 남은 손님은 계속 받음');
  // 많은 메시지: 방장이 손님 11명에게 1초에 6번씩 3초 동안
  const guests = []; for (let i = 0; i < 11; i++) { const g = await open('load5'); g.send(JSON.stringify({ s: 'aox1/load5/c/g' + i })); guests.push(g); }
  const h2 = await open('load5'); h2.send(JSON.stringify({ s: 'aox1/load5/h' })); await sleep(200);
  for (let k = 0; k < 18; k++) { for (let i = 0; i < 11; i++) h2.send(JSON.stringify({ p: 'aox1/load5/c/g' + i, d: 'x'.repeat(900) })); await sleep(166); }
  await sleep(300);
  check(guests.every(g => g.got.length === 18), '방장 1명 → 손님 11명, 3초 동안 메시지 전부 도착');
  for (const w of [host, c2, other, h2, ...guests]) w.close();
  console.log(fail ? `\n${fail}개 실패` : '\n모두 통과'); process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
