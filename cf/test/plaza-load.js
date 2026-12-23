// 광장 부하 시험: 봇 N명이 광장에 들어와 3초 걷고 3초 쉬기를 되풀이해요(걸을 때 1초에 5번 자리 보냄).
// 모두 좁은 곳(반지름 SPREAD)에 모여 서로 잘 보이는, 가장 무거운 경우를 재요.
// 쓰는 법: SERVER=ws://127.0.0.1:8787 N=200 SECS=20 node cf/test/plaza-load.js
const WebSocket = require('ws');
const SERVER = (process.env.SERVER || 'ws://127.0.0.1:8787').replace(/\/+$/, '');
const HTTP = SERVER.replace(/^ws/, 'http');
const N = +(process.env.N || 100), SECS = +(process.env.SECS || 20), SPREAD = +(process.env.SPREAD || 25), NS = process.env.NS || 'aoxt', ACT = !!process.env.ACT, CHAT = !!process.env.CHAT;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const stats = async () => (await fetch(HTTP + '/plaza-stats')).json();
(async () => {
  const s0 = await stats(); const bots = []; let sentMoves = 0, joins = 0;
  const probe = new Map(); const lat = []; let probeId = null;
  for (let i = 0; i < N; i++) {
    const ws = new WebSocket(`${SERVER}/plaza?ns=${NS}`);
    const b = { ws, i, x: (Math.random() - 0.5) * SPREAD * 2, z: (Math.random() - 0.5) * SPREAD * 2, d: 0, recv: 0, bytes: 0, seen: 0, id: null };
    ws.on('open', () => { ws.send(JSON.stringify({ j: { n: 'bot' + i, sp: 'alpaca', c: '#ffe4b5', lv: 1 }, x: b.x, z: b.z, d: 0 })); joins++; });
    ws.on('message', data => {
      b.recv++; b.bytes += data.length; const m = JSON.parse(data);
      if (m.w) { b.id = m.w.id; if (i === 0) probeId = b.id; }
      if (m.a) b.seen += m.a.length; if (m.g) b.seen -= m.g.length;
      if (m.s && probeId && i !== 0) for (const [id, x] of m.s) if (id === probeId) { const t = probe.get(x); if (t) lat.push(Date.now() - t); }
    });
    ws.on('error', () => {}); bots.push(b);
    if (i % 50 === 49) await sleep(100);
  }
  await sleep(2000);
  const r0 = bots.reduce((s, b) => s + b.recv, 0), by0 = bots.reduce((s, b) => s + b.bytes, 0), t0 = Date.now();
  const end = t0 + SECS * 1000;
  const walkers = bots.map(b => ({ b, ph: Math.random() * 6000 }));
  let px = -SPREAD;
  while (Date.now() < end) {
    const now = Date.now();
    for (const { b, ph } of walkers) {
      if (b.ws.readyState !== 1) continue;
      if (b.i === 0) { px = Math.round((px + 0.1) * 10) / 10; if (px > SPREAD) px = -SPREAD; probe.set(px, now); b.ws.send(JSON.stringify({ m: [px, 0, 1] })); sentMoves++; continue; } // 재는 봇: 늘 걸어요
      if (ACT && Math.random() < 0.2 / 3) { b.ws.send(JSON.stringify({ a: Math.random() < 0.5 ? 'jump' : 'push', h: Math.floor(Math.random() * 10) })); sentMoves++; } // ACT=1: 3초에 한 번꼴 점프·공격
      if (CHAT && Math.random() < 0.2 / 60) { b.ws.send(JSON.stringify({ c: '안녕 같이 퀴즈 할 사람 씨발' })); sentMoves++; } // CHAT=1: 1분에 한 줄꼴
      if (((now + ph) % 6000) < 3000) { b.d += (Math.random() - 0.5) * 0.6; b.x = Math.max(-SPREAD, Math.min(SPREAD, b.x + Math.sin(b.d) * 1.8)); b.z = Math.max(-SPREAD, Math.min(SPREAD, b.z + Math.cos(b.d) * 1.8)); b.ws.send(JSON.stringify({ m: [Math.round(b.x * 10) / 10, Math.round(b.z * 10) / 10, Math.round(b.d * 10) / 10] })); sentMoves++; }
    }
    await sleep(200);
  }
  const secs = (Date.now() - t0) / 1000, s1 = await stats();
  const recv = bots.reduce((s, b) => s + b.recv, 0) - r0, bytes = bots.reduce((s, b) => s + b.bytes, 0) - by0;
  lat.sort((a, b) => a - b); const q = p => lat.length ? lat[Math.min(lat.length - 1, Math.floor(lat.length * p))] : null;
  const open = bots.filter(b => b.ws.readyState === 1).length, seenAvg = bots.reduce((s, b) => s + b.seen, 0) / N;
  const inPerPlayerHour = Math.round(sentMoves / secs / N * 3600);
  const out = { N, open, seconds: Math.round(secs), seenAvg: +seenAvg.toFixed(1), movesPerSec: +(sentMoves / secs).toFixed(1), inPerPlayerHour,
    recvPerBotPerSec: +(recv / secs / N).toFixed(2), kbPerBotPerSec: +(bytes / secs / N / 1024).toFixed(2),
    latencyMs: { p50: q(0.5), p95: q(0.95), max: lat[lat.length - 1] || null, n: lat.length },
    tickAvgMs: +(((s1.tickAvgMs * s1.ticks) - (s0.tickAvgMs * s0.ticks)) / Math.max(1, s1.ticks - s0.ticks)).toFixed(2), tickMaxMs: s1.tickMaxMs,
    serverInPerSec: +((s1.inMsgs - s0.inMsgs) / secs).toFixed(1) };
  console.log(JSON.stringify(out));
  for (const b of bots) try { b.ws.close(); } catch (e) {}
  await sleep(500); process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
