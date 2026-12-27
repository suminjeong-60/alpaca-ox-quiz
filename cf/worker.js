// 알파카 OX 퀴즈 Cloudflare 서버 (무료 플랜)
// - 게임 파일(index.html, game.js, 모델…)은 Cloudflare가 그대로 내보내요(무료·무제한).
// - /ws    : 친구 방 중계. 방장 브라우저가 판정을 맡고, 서버는 같은 방 사람에게 메시지를 전달만 해요.
// - /plaza : 광장. 접속한 사람들이 한 맵에서 같이 돌아다니고, 열린 방 목록을 봐요.
// 무료 플랜 실행 시간 한도(하루 13,000 GB-s) 안에 들도록 중계와 광장을 객체(Hub) 하나에서 같이 돌려요.
import { DurableObject } from 'cloudflare:workers';
import { clean } from './filter.js';
import * as OB from './plaza-objects.js';
import { TOPICS, TITLES } from './quests.js';
export { Acct } from './accounts.js';

const MAX_MSG = 16384, MAX_TOPICS = 4, MAX_RATE = 200;
const ROOM_RE = /^[a-z0-9]{3,12}$/, ID_RE = /^[a-z0-9]{1,24}$/, NS_RE = /^aox[0-9a-z]{1,4}$/;
// 광장
const TICK = 200;            // 0.2초마다 묶어서 보내요
const VIEW = 30;             // 이 거리 안의 사람만 보내요(광장 단위)
const VIEW_MAX = 40;         // 한 사람에게 보이는 최대 인원(가까운 순)
const CELL = 10;             // 가까운 사람 찾기용 칸 크기
const WORLD = 100;           // 광장 크기: -100 ~ 100
const PLAZA_MAX = 2000;      // 광장 최대 인원(넘으면 들어오지 못해요)
// 방 채널(/room): 방장이 한 번 보내면 서버가 방 사람 모두에게 나눠 보내요(나가는 메시지는 무료). 한 방 최대 100명
// 광장 채팅: 60글자, 1초에 한 번, 10초에 5번까지, 같은 말 되풀이 막기. 대화는 저장하지 않아요(보내고 바로 잊어요).
const MUTE_N = 5, MUTE_MS = 180000; // 같은 글을 연속 5번 보내면 3분 동안 광장 채팅 정지(12-24 jeong)
const CHAT_LEN = 60, CHAT_GAP = 1000, CHAT_WIN = 10000, CHAT_IN_WIN = 5, CHAT_ALL = 300;
// 하루 무료 한도 살피기(추정): Durable Object 요청 = 연결·HTTP 1개 + 들어오는 메시지 20개당 1개. 무료는 하루 10만 개(계정 서버 몫 1만 개를 남겨요).
// 날짜는 UTC 0시(한국 오전 9시)에 바뀌어요. 80%·90%·100%가 되면 광장·방 사람에게 {q: 퍼센트}를 보내고, 100%부터는 새로 들어오는 사람을 받지 않아요(이미 있는 사람은 계속).
// Cloudflare 가 세는 값과 조금 다를 수 있어요(서버가 쉬는 사이 잃은 수는 못 세요). 진짜 한도에 걸리면 Cloudflare 가 연결 자체를 거절해요.
const QUOTA_REQ = 90000, QUOTA_STEPS = [80, 90, 100];
const ROOM_MAX = 100, GRACE_MS = 15000, HOST_RATE = 60, GUEST_RATE = 25;

function okTopic(ns, room, t) {
  if (typeof t !== 'string' || t.length > 64) return false;
  const p = t.split('/');
  if (p[0] !== ns || p[1] !== room) return false;
  return (p.length === 3 && p[2] === 'h') || (p.length === 4 && p[2] === 'c' && ID_RE.test(p[3]));
}
const clampN = (v, a, b) => Math.max(a, Math.min(b, Number(v) || 0));
const r1 = v => Math.round(v * 10) / 10, r2 = v => Math.round(v * 100) / 100;
const cleanStr = (s, n) => String(s == null ? '' : s).replace(/[\u0000-\u001f<>]/g, '').slice(0, n);

function originOk(req, env) {
  const origin = req.headers.get('Origin') || '';
  if (!origin) return true; // 브라우저가 아닌 시험 도구
  try { if (new URL(origin).host === new URL(req.url).host) return true; } catch (e) {} // 같은 주소에서 연 게임
  const allow = (env.ALLOWED_ORIGINS || '').split(',').map(s => s.trim()).filter(Boolean);
  return !allow.length || allow.includes(origin);
}

// ── 계정 API(/api/…): 계정 객체(Acct) 하나로 보내요. 다른 주소(깃허브판·PC판)에서 부를 때를 위해 CORS를 붙여요
function cors(req, env) {
  const origin = req.headers.get('Origin') || '';
  let ok = false; try { ok = !!origin && new URL(origin).host === new URL(req.url).host; } catch (e) {}
  if (!ok) ok = (env.ALLOWED_ORIGINS || '').split(',').map(s => s.trim()).includes(origin);
  return ok ? { 'Access-Control-Allow-Origin': origin, 'Access-Control-Allow-Headers': 'Authorization, Content-Type', 'Access-Control-Allow-Methods': 'GET, POST, OPTIONS', 'Access-Control-Max-Age': '86400', Vary: 'Origin' } : {};
}
async function api(req, env, url) {
  const h = cors(req, env);
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: h });
  if (req.method !== 'GET' && req.method !== 'POST') return new Response('method\n', { status: 405, headers: h });
  if (+(req.headers.get('Content-Length') || 0) > 8192) return Response.json({ error: 'big' }, { status: 413, headers: h });
  const res = await env.ACCT.get(env.ACCT.idFromName('acct-0')).fetch(req);
  const out = new Response(res.body, res); for (const k in h) out.headers.set(k, h[k]); out.headers.set('Cache-Control', 'no-store');
  return out;
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (url.pathname.startsWith('/api/')) return api(req, env, url);
    if (url.pathname === '/ws' || url.pathname === '/room' || url.pathname === '/plaza' || url.pathname === '/plaza-stats' || url.pathname === '/quota') {
      if (url.pathname !== '/plaza-stats' && url.pathname !== '/quota') {
        if ((req.headers.get('Upgrade') || '').toLowerCase() !== 'websocket') return new Response('websocket only\n', { status: 426 });
        if (!originOk(req, env)) return new Response('origin not allowed\n', { status: 403 });
      }
      const ns = (url.searchParams.get('ns') || 'aox1').toLowerCase();
      if (!NS_RE.test(ns)) return new Response('bad ns\n', { status: 400 });
      if ((url.pathname === '/ws' || url.pathname === '/room') && !ROOM_RE.test((url.searchParams.get('room') || '').toLowerCase())) return new Response('bad room\n', { status: 400 });
      if (url.pathname === '/room' && !ID_RE.test(url.searchParams.get('id') || '')) return new Response('bad id\n', { status: 400 });
      const stub = env.HUB.get(env.HUB.idFromName('hub-0'));
      return stub.fetch(req);
    }
    return env.ASSETS ? env.ASSETS.fetch(req) : new Response('not found\n', { status: 404 });
  }
};

export class Hub extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.subs = null;               // 중계: 주제 → 연결들
    this.rate = new WeakMap();
    this.pl = null;                 // 광장: ns → { players: Map(id → p), rooms: Map(code → info), roomsDirty }
    this.timer = 0; this.nextId = 1;
    this.stat = { inMsgs: 0, ticks: 0, tickMs: 0, tickMax: 0, sent: 0, since: Date.now() };
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong'));
    this.q = null;
  }

  // ── 하루 한도
  async qLoad() {
    const day = new Date().toISOString().slice(0, 10);
    if (!this.q) { try { this.q = (await this.ctx.storage.get('q')) || null; } catch (e) {} if (!this.q) this.q = { day, req: 0, step: 0 }; }
    if (this.q.day !== day) { this.q = { day, req: 0, step: 0 }; this.qSave(); }
    return this.q;
  }
  qSave() { try { this.ctx.storage.put('q', this.q); } catch (e) {} this.q.saved = Math.floor(this.q.req / 500); }
  qPct() { return this.q ? Math.floor(this.q.req / QUOTA_REQ * 100) : 0; }
  qAdd(n) {
    const q = this.q; if (!q) return; q.req += n;
    if (Math.floor(q.req / 500) !== q.saved) this.qSave();
    const pct = this.qPct(), step = QUOTA_STEPS.filter(x => pct >= x).pop() || 0;
    if (step > (q.step || 0)) { q.step = step; this.qSave(); const m = JSON.stringify({ q: step }); for (const w of [...this.ctx.getWebSockets('plaza'), ...this.ctx.getWebSockets('room')]) { try { w.send(m); } catch (e) {} } }
  }
  qInfo() { const q = this.q || { day: '', req: 0 }; return { day: q.day, used: Math.round(q.req), limit: QUOTA_REQ, pct: this.qPct(), full: this.qPct() >= 100, resetKST: '09:00' }; }
  qRefuse(server) { // 한도가 찼을 때: 연결은 받되 이유를 보내고 바로 닫아요(브라우저는 거절된 연결의 이유를 못 읽어서요)
    this.ctx.acceptWebSocket(server, ['bye']); try { server.send(JSON.stringify({ q: 100, full: 'quota' })); server.close(4003, 'quota'); } catch (e) {}
  }

  async fetch(req) {
    const url = new URL(req.url);
    await this.qLoad(); this.qAdd(1);
    if (url.pathname === '/plaza-stats') return Response.json(this.stats(), { headers: { 'Access-Control-Allow-Origin': '*' } });
    if (url.pathname === '/quota') return Response.json(this.qInfo(), { headers: { 'Access-Control-Allow-Origin': '*', 'Cache-Control': 'no-store' } });
    const ns = (url.searchParams.get('ns') || 'aox1').toLowerCase();
    const pair = new WebSocketPair(); const [client, server] = Object.values(pair);
    if (url.pathname === '/room') { // 방 채널: 방장(role=host) 또는 손님
      this.wake();
      const room = (url.searchParams.get('room') || '').toLowerCase(), id = url.searchParams.get('id'), host = url.searchParams.get('role') === 'host';
      if (this.qPct() >= 100) { this.qRefuse(server); return new Response(null, { status: 101, webSocket: client }); }
      const R = this.roomOf(ns, room);
      if (host && R.hostId && R.hostId !== id && (R.host || R.hostGone)) return new Response('room taken\n', { status: 409 }); // 방장 자리는 한 사람(끊긴 방장·새 방장 후보만 다시 앉아요)
      if (!host && !R.members.has(id) && R.members.size + 1 >= ROOM_MAX) return new Response('room full\n', { status: 503 });
      this.ctx.acceptWebSocket(server, ['room']);
      server.serializeAttachment({ k: 'm', ns, room, id, host, at: Date.now() });
      this.roomAdd(R, server, id, host);
      return new Response(null, { status: 101, webSocket: client });
    }
    if (url.pathname === '/plaza') {
      if (this.qPct() >= 100) { this.qRefuse(server); return new Response(null, { status: 101, webSocket: client }); }
      const P = this.plaza(ns);
      if (P.players.size >= PLAZA_MAX) return new Response('plaza full\n', { status: 503 });
      this.ctx.acceptWebSocket(server, ['plaza']);
      const id = this.newId();
      server.serializeAttachment({ k: 'p', ns, id, x: 0, z: 0, d: 0, info: null });
      return new Response(null, { status: 101, webSocket: client });
    }
    this.ctx.acceptWebSocket(server, ['relay']);
    server.serializeAttachment({ k: 'r', ns, nsFix: url.searchParams.has('ns'), room: (url.searchParams.get('room') || '').toLowerCase(), t: [] });
    return new Response(null, { status: 101, webSocket: client });
  }

  newId() { let id; do { id = (this.nextId++ % 1e6).toString(36); } while (this.findPlayer(id)); return id; }
  findPlayer(id) { if (!this.pl) return null; for (const ns in this.pl) if (this.pl[ns].players.has(id)) return this.pl[ns].players.get(id); return null; }

  // ── 쉬었다 깨어났을 때 붙어 있는 연결에서 상태를 다시 만들어요
  wake() {
    if (this.subs) return;
    this.subs = new Map(); this.pl = {}; this.rooms = new Map();
    for (const ws of this.ctx.getWebSockets()) {
      const a = ws.deserializeAttachment(); if (!a) continue;
      if (a.k === 'r') for (const t of a.t || []) this.addSub(t, ws);
      else if (a.k === 'p' && a.info) this.addPlayer(ws, a);
      else if (a.k === 'm') this.roomAdd(this.roomOf(a.ns, a.room), ws, a.id, a.host, true);
    }
  }
  plaza(ns) {
    this.wake(); if (this.pl[ns]) return this.pl[ns];
    const P = this.pl[ns] = { players: new Map(), rooms: new Map(), roomsDirty: false, grid: new Map(), objs: [], objDirty: [], ball: null, ballDirty: false };
    P.objs = OB.ICE.map((o, i) => ({ i, k: 'ice', x: o.x, z: o.z, hp: OB.HP.ice, up: 1, back: 0, by: '' }));
    for (let k = 0; k < OB.BOX_N; k++) P.objs.push({ i: P.objs.length, k: 'box', x: 0, z: 0, hp: OB.HP.box, up: 1, back: 0, by: '' });
    this.reroll(P); return P;
  }
  // 상자·공 자리를 빈 곳에서 무작위로(얼음·다른 물건·사람과 GAP 칸 넘게 떨어뜨려요)
  freeSpot(P, skip) {
    const far = (x, z, a, b, g) => (x - a) * (x - a) + (z - b) * (z - b) >= g * g;
    for (let t = 0; t < 200; t++) {
      const x = 1 + Math.floor(Math.random() * (OB.MAP_W - 2)), z = 1 + Math.floor(Math.random() * (OB.MAP_H - 2)), g = t < 150 ? OB.GAP : 1;
      if (P.objs.some(o => o !== skip && o.up !== -1 && !far(x, z, o.x, o.z, g))) continue;
      if (P.ball && skip !== P.ball && !far(x, z, P.ball.x, P.ball.z, g)) continue;
      let busy = false; for (const p of P.players.values()) if (!far(x, z, p.x, p.z, 1.5)) { busy = true; break; } if (busy) continue;
      return [x, z];
    }
    return [1 + Math.floor(Math.random() * (OB.MAP_W - 2)), 1 + Math.floor(Math.random() * (OB.MAP_H - 2))];
  }
  reroll(P) {
    for (const o of P.objs) if (o.k === 'box') { o.up = -1; }
    for (const o of P.objs) if (o.k === 'box') { [o.x, o.z] = this.freeSpot(P, o); o.up = 1; o.hp = OB.HP.box; o.by = ''; }
    P.ball = null; const [bx, bz] = this.freeSpot(P, null); P.ball = { x: bx, z: bz, vx: 0, vz: 0, by: '' }; P.ballDirty = true;
  }
  cellBusy(P, x, z, skip) { const cx = Math.round(x), cz = Math.round(z); for (const q of P.players.values()) if (q !== skip && Math.round(q.x) === cx && Math.round(q.z) === cz) return true; return false; } // 한 칸에는 한 사람만
  cellFree(P, x, z, skip) { if (x < 0 || z < 0 || x > OB.MAP_W - 1 || z > OB.MAP_H - 1 || OB.goalCell(x, z)) return false; if (P.objs.some(o => o.up === 1 && o.x === x && o.z === z)) return false; if (P.ball && Math.abs(P.ball.x - x) < 0.6 && Math.abs(P.ball.z - z) < 0.6) return false; return !this.cellBusy(P, x, z, skip); }
  freeNear(P, x, z, skip) { const cx = Math.round(x), cz = Math.round(z); for (let r = 1; r < 8; r++) { const L = []; for (let dx = -r; dx <= r; dx++) for (let dz = -r; dz <= r; dz++) if (Math.max(Math.abs(dx), Math.abs(dz)) === r && this.cellFree(P, cx + dx, cz + dz, skip)) L.push([cx + dx, cz + dz]); if (L.length) { L.sort((a, b) => Math.hypot(a[0] - cx, a[1] - cz) - Math.hypot(b[0] - cx, b[1] - cz)); return L[0]; } } return [cx, cz]; }
  objList(P) { return P.objs.map(o => [o.i, o.k, o.x, o.z, o.hp, o.up]); }
  ballMsg(P) { const b = P.ball, now = Date.now(); return [r2(b.x), r2(b.z), r2(b.vx), r2(b.vz), b.by, b.lob && b.lob.end > now ? b.lob.end - now : 0, b.goal ? b.goal.side : 0]; } // [x, z, vx, vz, 찬 사람, 떠 있는 남은 ms, 골(-1 왼쪽, 1 오른쪽)]
  lobBall(P, p, range) { // 밀기 동작: 공이 떠올라 바라보는 쪽으로 1칸, 막혀 있으면 그다음 빈칸(골대 칸이면 골)
    const b = P.ball; if (!b || b.goal || (b.lob && b.lob.end > Date.now())) return false; const dx = b.x - p.x, dz = b.z - p.z; if (Math.hypot(dx, dz) > range) return false;
    let ux = Math.round(Math.sin(p.d)), uz = Math.round(Math.cos(p.d)); if (ux && uz) { if (Math.abs(Math.sin(p.d)) > Math.abs(Math.cos(p.d))) uz = 0; else ux = 0; } if (!ux && !uz) uz = 1;
    const bx = Math.round(b.x), bz = Math.round(b.z), was = P.ball; P.ball = null; let land = null;
    for (let k = 1; k < OB.MAP_W; k++) { const x = bx + ux * k, z = bz + uz * k; if (x < 0 || z < 0 || x > OB.MAP_W - 1 || z > OB.MAP_H - 1) break; if (OB.goalCell(x, z) && !P.objs.some(o => o.up === 1 && o.x === x && o.z === z)) { land = [x, z]; break; } if (this.cellFree(P, x, z, null)) { land = [x, z]; break; } }
    if (!land) land = this.freeNear(P, bx + ux, bz + uz, null); P.ball = was;
    b.x = land[0]; b.z = land[1]; b.vx = 0; b.vz = 0; b.by = p.id; b.kt = Date.now(); b.lob = { end: Date.now() + OB.LOB.ms }; P.ballDirty = true; return true;
  }
  goalCheck(P) { // 공이 골대 칸에 들어가면 골
    const b = P.ball; if (!b || b.goal) return; const cx = Math.round(b.x), cz = Math.round(b.z); if (!OB.goalCell(cx, cz) || Math.abs(b.x - cx) > 0.45) return;
    b.vx = 0; b.vz = 0; b.goal = { side: cx === 0 ? -1 : 1, at: Date.now() + (b.lob && b.lob.end > Date.now() ? b.lob.end - Date.now() : 0) }; P.ballDirty = true; this.stat.goals = (this.stat.goals || 0) + 1;
  }
  goalReset(P) { // 골 뒤 가운데(가까운 빈칸)로
    const b = P.ball; if (!b || !b.goal || Date.now() - b.goal.at < OB.GOAL.resetMs) return; const cx = Math.floor((OB.MAP_W - 1) / 2), cz = Math.floor((OB.MAP_H - 1) / 2);
    P.ball = null; const [x, z] = this.cellFree(P, cx, cz, null) ? [cx, cz] : this.freeNear(P, cx, cz, null); P.ball = b; b.x = x; b.z = z; b.vx = 0; b.vz = 0; b.goal = null; b.lob = { end: Date.now() + OB.LOB.ms }; b.by = ''; P.ballDirty = true;
  }
  ballStuck(P) { // 12-27 jeong: 공이 모서리나 어느 쪽에서도 밀어 꺼낼 수 없는 자리에 멈추면 1초 뒤 가운데(가까운 빈칸)로
    const b = P.ball; if (!b || b.goal || b.vx || b.vz) return; const cx = Math.round(b.x), cz = Math.round(b.z);
    const open = (x, z) => x >= 0 && z >= 0 && x <= OB.MAP_W - 1 && z <= OB.MAP_H - 1 && !P.objs.some(o => o.up === 1 && o.x === x && o.z === z);
    const canPush = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([ux, uz]) => open(cx - ux, cz - uz) && open(cx + ux, cz + uz)); // 뒤에 설 자리와 굴러갈 자리가 둘 다 있으면 꺼낼 수 있어요
    if (canPush) { b.stuckAt = 0; return; }
    if (!b.stuckAt) { b.stuckAt = Date.now(); return; } if (Date.now() - b.stuckAt < OB.BALL.stuckMs) return;
    const mx = Math.floor((OB.MAP_W - 1) / 2), mz = Math.floor((OB.MAP_H - 1) / 2);
    P.ball = null; const [x, z] = this.cellFree(P, mx, mz, null) ? [mx, mz] : this.freeNear(P, mx, mz, null); P.ball = b;
    b.x = x; b.z = z; b.vx = 0; b.vz = 0; b.stuckAt = 0; b.lob = { end: Date.now() + OB.LOB.ms }; b.by = ''; P.ballDirty = true; this.stat.ballReset = (this.stat.ballReset || 0) + 1;
  }
  kickBall(P, p, speed, range) { // 사람이 공에 닿거나 찼을 때: 바라보는 쪽(공이 사람 앞에 있으면 사람→공 쪽)으로 굴려요
    const b = P.ball; if (!b || b.goal || (b.lob && b.lob.end > Date.now())) return false; const dx = b.x - p.x, dz = b.z - p.z, dd = Math.hypot(dx, dz); if (dd > range) return false;
    let ux = Math.sin(p.d), uz = Math.cos(p.d); if (dd > 0.05) { const fx = dx / dd, fz = dz / dd; ux = (ux + fx) / 2; uz = (uz + fz) / 2; const l = Math.hypot(ux, uz) || 1; ux /= l; uz /= l; }
    b.vx = ux * speed; b.vz = uz * speed; b.by = p.id; b.kt = Date.now(); P.ballDirty = true; return true;
  }
  ballStep(P, dt) { // 0.2초를 0.05초씩 나눠 굴려요: 벽·상자·얼음에 튕기고 점점 느려져요
    const b = P.ball, B = OB.BALL; if (!b) return; if (b.goal) { this.goalReset(P); return; } if (b.lob && b.lob.end > Date.now()) return; if (b.lob) { b.lob = null; this.goalCheck(P); if (b.goal) return; } if (!b.vx && !b.vz) { this.ballStuck(P); return; } b.stuckAt = 0;
    for (let k = 0; k < 4; k++) {
      const h = dt / 4; let nx = b.x + b.vx * h, nz = b.z + b.vz * h;
      if (nx < 0) { nx = -nx; b.vx = -b.vx * B.bounce; } if (nx > OB.MAP_W - 1) { nx = 2 * (OB.MAP_W - 1) - nx; b.vx = -b.vx * B.bounce; }
      if (nz < 0) { nz = -nz; b.vz = -b.vz * B.bounce; } if (nz > OB.MAP_H - 1) { nz = 2 * (OB.MAP_H - 1) - nz; b.vz = -b.vz * B.bounce; }
      for (const o of P.objs) { if (o.up !== 1) continue; const dx = nx - o.x, dz = nz - o.z, rr = 0.5 + B.r; if (Math.abs(dx) < rr && Math.abs(dz) < rr) { // 물건(한 칸 네모)에 부딪힘
        if (Math.abs(dx) > Math.abs(dz)) { b.vx = -b.vx * B.bounce; nx = o.x + Math.sign(dx || 1) * rr; } else { b.vz = -b.vz * B.bounce; nz = o.z + Math.sign(dz || 1) * rr; } } }
      for (const q of P.players.values()) { if (q.y >= 0.5 || (q.id === b.by && Date.now() - (b.kt || 0) < 300)) continue; const qx = Math.round(q.x), qz = Math.round(q.z), dx = nx - qx, dz = nz - qz, rr = 0.42 + B.r; if (Math.abs(dx) < rr && Math.abs(dz) < rr) { // 사람에게도 튕겨요(겹쳐 지나가지 않게)
        if (Math.abs(dx) > Math.abs(dz)) { b.vx = -b.vx * B.bounce; nx = qx + Math.sign(dx || 1) * rr; } else { b.vz = -b.vz * B.bounce; nz = qz + Math.sign(dz || 1) * rr; } } }
      b.x = nx; b.z = nz; const f = Math.max(0, 1 - B.drag * h); b.vx *= f; b.vz *= f; this.goalCheck(P); if (b.goal) break;
      if (Math.hypot(b.vx, b.vz) < B.stop) { b.vx = 0; b.vz = 0; break; }
    }
    P.ballDirty = true;
  }

  addSub(t, ws) { let s = this.subs.get(t); if (!s) this.subs.set(t, s = new Set()); s.add(ws); }
  dropSub(ws, a) { for (const t of a.t || []) { const s = this.subs.get(t); if (s) { s.delete(ws); if (!s.size) this.subs.delete(t); } } }

  addPlayer(ws, a) {
    const P = this.plaza(a.ns);
    if (!P.players.size && P.emptyAt && Date.now() - P.emptyAt > 60000) this.reroll(P); // 비었다가 다시 켜지면 새 자리
    P.emptyAt = 0;
    const p = { ws, u: a.u || '', id: a.id, ns: a.ns, x: a.x, z: a.z, d: a.d, y: a.y || 0, info: a.info, seen: new Map(), moved: true, emo: null, room: a.room || null };
    if (this.cellBusy(P, p.x, p.z, p) || OB.goalCell(Math.round(p.x), Math.round(p.z))) { const [fx, fz] = this.freeNear(P, p.x, p.z, p); p.x = fx; p.z = fz; a.x = fx; a.z = fz; p.fix = 1; } // 들어올 때 자리가 겹치면 가까운 빈칸으로
    P.players.set(p.id, p);
    if (p.room) { P.rooms.set(p.room.c, p.room); P.roomsDirty = true; }
    this.startTick();
    return p;
  }

  async webSocketMessage(ws, msg) {
    this.stat.inMsgs++;
    if (!this.q) await this.qLoad(); else if (this.q.day !== new Date().toISOString().slice(0, 10)) await this.qLoad();
    this.qAdd(0.05);
    if (typeof msg !== 'string' || msg.length > MAX_MSG) return;
    const now = Math.floor(Date.now() / 1000), r = this.rate.get(ws);
    if (r && r[0] === now) { if (++r[1] > MAX_RATE) return; } else this.rate.set(ws, [now, 1]);
    let o; try { o = JSON.parse(msg); } catch (e) { return; }
    if (!o || typeof o !== 'object') return;
    this.wake();
    const a = ws.deserializeAttachment(); if (!a) return;
    if (a.k === 'r') return this.relayMsg(ws, a, o);
    if (a.k === 'p') return this.plazaMsg(ws, a, o);
    if (a.k === 'm') return this.roomMsg(ws, a, o);
  }

  // ── 친구 방 중계
  relayMsg(ws, a, o) {
    const t0 = typeof o.s === 'string' ? o.s : o.p;
    if (!a.nsFix && typeof t0 === 'string') { const n = t0.split('/')[0]; if (NS_RE.test(n)) { a.ns = n; a.nsFix = true; ws.serializeAttachment(a); } } // 주소에 ns가 없으면 처음 주제의 앞부분(aox1, aox1p…)으로 정해요
    if (typeof o.s === 'string') {
      if (!okTopic(a.ns, a.room, o.s) || a.t.includes(o.s) || a.t.length >= MAX_TOPICS) return;
      a.t.push(o.s); ws.serializeAttachment(a); this.addSub(o.s, ws); return;
    }
    if (typeof o.p === 'string' && typeof o.d === 'string') {
      if (!okTopic(a.ns, a.room, o.p)) return;
      const set = this.subs.get(o.p); if (!set) return;
      const out = JSON.stringify({ t: o.p, d: o.d });
      for (const w of set) { if (w === ws) continue; try { w.send(out); this.stat.sent++; } catch (e) {} }
    }
  }

  // ── 광장
  plazaMsg(ws, a, o) {
    const P = this.plaza(a.ns);
    let p = P.players.get(a.id);
    if (o.j && typeof o.j === 'object') { // 들어오기: 겉모습과 처음 자리
      const info = { n: clean(cleanStr(o.j.n, 12), 12).text || '알파카', sp: cleanStr(o.j.sp, 16), c: cleanStr(o.j.c, 9), h: cleanStr(o.j.h, 24), g: cleanStr(o.j.g, 24), t: cleanStr(o.j.t, 24), lv: clampN(o.j.lv, 0, 99) | 0, ak: cleanStr(o.j.ak, 10).replace(/[^0-9A-Za-z가-힣_]/g, ''), tt: TITLES.some(t => t.id === o.j.tt) ? o.j.tt : '' }; // tt: 칭호(t1~t6) // ak: 가입한 닉네임(친구 요청용, 닉네임은 원래 남에게 보여요)
      a.info = info; a.u = cleanStr(o.j.u, 40); a.x = r1(clampN(o.x, -WORLD, WORLD)); a.z = r1(clampN(o.z, -WORLD, WORLD)); a.d = r1(clampN(o.d, -7, 7)); // u: 기기·계정 표시(도배 정지를 새로고침해도 이어 가려고). 다른 사람에게는 안 보내요
      ws.serializeAttachment(a);
      if (p) { p.info = info; p.infoV = (p.infoV || 0) + 1; p.u = a.u; } else p = this.addPlayer(ws, a);
      { const mu = this.mutes && this.mutes.get(a.u || a.id); if (mu > Date.now()) try { ws.send(JSON.stringify({ cw: 'mute', mu })); } catch (e) {} }
      try { ws.send(JSON.stringify({ w: { id: a.id }, rooms: [...P.rooms.values()], obj: this.objList(P), ball: this.ballMsg(P) })); if (p.fix) { p.fix = 0; ws.send(JSON.stringify({ fx: [p.x, p.z] })); ws.serializeAttachment(a); } } catch (e) {}
      return;
    }
    if (!p) return;
    if (Array.isArray(o.m)) { // 움직임 [x, z, 방향, 높이(얼음 위 등, 없으면 0)]
      const x = r1(clampN(o.m[0], -WORLD, WORLD)), z = r1(clampN(o.m[1], -WORLD, WORLD)), d = r1(clampN(o.m[2], -7, 7)), y = r1(clampN(o.m[3], 0, 9));
      const ncx = Math.round(x), ncz = Math.round(z), ocx = Math.round(p.x), ocz = Math.round(p.z);
      if ((ncx !== ocx || ncz !== ocz) && (this.cellBusy(P, x, z, p) || OB.goalCell(ncx, ncz))) { try { ws.send(JSON.stringify({ fx: [p.x, p.z] })); } catch (e) {} return; } // 다른 사람이 선 칸으로는 못 들어가요
      if ((ncx !== ocx || ncz !== ocz) && y < 0.5 && P.ball && Math.abs(P.ball.x - ncx) < 0.6 && Math.abs(P.ball.z - ncz) < 0.6) { // 공이 있는 칸: 굴릴 수 있으면 한 칸 밀고, 막혔으면 멈춰요
        const sx = Math.sign(ncx - ocx), sz = Math.sign(ncz - ocz), bx = ncx + sx, bz = ncz + sz;
        if (P.ball.goal || (P.ball.lob && P.ball.lob.end > Date.now()) || (!this.cellFree(P, bx, bz, p) && !OB.goalCell(bx, bz) && !(Math.abs(P.ball.x - bx) < 0.6 && Math.abs(P.ball.z - bz) < 0.6))) { try { ws.send(JSON.stringify({ fx: [p.x, p.z] })); } catch (e) {} return; }
        const b = P.ball; b.x = bx; b.z = bz; const l = Math.hypot(sx, sz) || 1; b.vx = sx / l * OB.BALL.push; b.vz = sz / l * OB.BALL.push; b.by = p.id; b.kt = Date.now(); P.ballDirty = true; this.goalCheck(P);
      }
      if (x !== p.x || z !== p.z || d !== p.d || y !== p.y) { p.x = x; p.z = z; p.d = d; p.y = y; p.moved = true; a.x = x; a.z = z; a.d = d; a.y = y; ws.serializeAttachment(a); if (y < 0.5) this.kickBall(P, p, OB.BALL.push, OB.BALL.touch); } // 몸으로 밀기
      if (typeof o.a !== 'string' && o.h == null) return;
    }
    if (typeof o.a === 'string' || o.h != null) return this.action(P, p, o);
    if (typeof o.e === 'string') { p.emo = cleanStr(o.e, 4); return; }
    if (typeof o.c === 'string') return this.chat(P, p, o.c);
    if (typeof o.fq === 'string') { // 친구 요청 알림: 광장에 있는 그 닉네임 사람에게 '확인해 보세요'만 전해요(요청 자체는 계정 서버에 있어요)
      const now = Date.now(), ak = cleanStr(o.fq, 10); if (!ak || !p.info || !p.info.ak || now - (p.fqT || 0) < 1500) return; p.fqT = now;
      for (const q of P.players.values()) if (q !== p && q.info && q.info.ak === ak) { try { q.ws.send(JSON.stringify({ fq: p.info.ak })); } catch (e) {} }
      return;
    }
    if (o.ra && typeof o.ra === 'object') { // 방장: 방 알리기·바꾸기
      const c = cleanStr(o.ra.c, 8).toUpperCase(); if (!/^[A-Z0-9]{3,8}$/.test(c)) return;
      if (p.room && p.room.c !== c) P.rooms.delete(p.room.c);
      const room = { c, n: clean(cleanStr(o.ra.n, 20), 20).text || c, p: clampN(o.ra.p, 0, ROOM_MAX) | 0, mx: clampN(o.ra.mx, 1, ROOM_MAX) | 0, lk: !!o.ra.lk, md: cleanStr(o.ra.md, 8), tp: TOPICS.includes(o.ra.tp) ? o.ra.tp : 'all', st: cleanStr(o.ra.st, 8), by: p.info ? p.info.n : '', x: p.x, z: p.z };
      p.room = room; P.rooms.set(c, room); P.roomsDirty = true; a.room = room; ws.serializeAttachment(a);
      return;
    }
    if (o.rd) { if (p.room) { P.rooms.delete(p.room.c); p.room = null; P.roomsDirty = true; a.room = null; ws.serializeAttachment(a); } return; }
  }

  // 광장 동작(점프·스킬)과 물건 때리기: 동작은 보이는 사람에게, 물건 상태는 광장 모두에게 다음 묶음으로 가요
  action(P, p, o) {
    const now = Date.now();
    if (typeof o.a === 'string' && OB.ACTIONS.includes(o.a)) { if (now - (p.acT || 0) >= 150) { p.acT = now; (p.ac || (p.ac = [])).push(o.a); if (OB.KICKS.includes(o.a)) this.lobBall(P, p, OB.BALL.kickRange); } }
    const ob = Number.isInteger(o.h) ? P.objs[o.h] : null;
    if (!ob || !ob.up || now - (p.hitT || 0) < OB.HIT_GAP_MS) return;
    const dx = ob.x - p.x, dz = ob.z - p.z; if (dx * dx + dz * dz > OB.HIT_RANGE * OB.HIT_RANGE) return; // 멀리서 때린 건 무시
    p.hitT = now; ob.hp--; ob.by = p.id;
    if (ob.hp <= 0) { ob.up = 0; ob.hp = 0; ob.back = now + OB.BACK_SEC[ob.k] * 1000; this.stat.objBreak = (this.stat.objBreak || 0) + 1; }
    P.objDirty.push(ob);
  }

  // 광장 채팅: 거른 글을 다음 묶음(0.2초)에 같은 광장 사람들에게 보내요. 300명이 넘으면 보이는 거리 안 사람에게만.
  chat(P, p, text) {
    const now = Date.now(), c = p.chat || (p.chat = { last: 0, win: [], prev: '', rep: 0, sk: '', sn: 0 });
    const r = clean(text, CHAT_LEN); if (!r.text) return;
    const mk = p.u || p.id, mu = (this.mutes && this.mutes.get(mk)) || 0;
    if (mu > now) { try { p.ws.send(JSON.stringify({ cw: 'mute', mu })); } catch (e) {} return; } // 도배 정지 중(3분)
    const nk = r.text.toLowerCase().replace(/[\s\p{P}]/gu, '') || r.text; c.sn = nk === c.sk ? c.sn + 1 : 1; c.sk = nk; // 같은 글(띄어쓰기·문장부호만 다른 것 포함) 연속 횟수, 버려진 글도 세요
    if (c.sn >= MUTE_N) { c.sn = 0; const until = now + MUTE_MS; (this.mutes || (this.mutes = new Map())).set(mk, until); if (this.mutes.size > 5000) for (const [k, v] of this.mutes) if (v < now) this.mutes.delete(k); try { p.ws.send(JSON.stringify({ cw: 'mute', mu: until })); } catch (e) {} this.stat.chatMute = (this.stat.chatMute || 0) + 1; return; }
    const why = now - c.last < CHAT_GAP ? 'fast' : (c.win = c.win.filter(t => now - t < CHAT_WIN)).length >= CHAT_IN_WIN ? 'many' : (r.text === c.prev && ++c.rep >= 2 && now - c.last < 30000) ? 'same' : '';
    if (why) { try { p.ws.send(JSON.stringify({ cw: why })); } catch (e) {} this.stat.chatDrop = (this.stat.chatDrop || 0) + 1; return; }
    if (r.text !== c.prev) c.rep = 0;
    c.last = now; c.win.push(now); c.prev = r.text;
    (P.chat || (P.chat = [])).push([p.id, p.info ? p.info.n : '', r.text, p]);
    this.stat.chat = (this.stat.chat || 0) + 1; if (r.bad) this.stat.chatMasked = (this.stat.chatMasked || 0) + 1;
  }

  removePlayer(ws, a) {
    if (!this.pl || !this.pl[a.ns]) return;
    const P = this.pl[a.ns], p = P.players.get(a.id); if (!p || p.ws !== ws) return;
    P.players.delete(a.id); if (p.room) { P.rooms.delete(p.room.c); P.roomsDirty = true; }
    if (!P.players.size) P.emptyAt = Date.now();
    p.gone = true;
  }

  startTick() { if (!this.timer) this.timer = setInterval(() => this.tick(), TICK); }

  tick() {
    const t0 = Date.now(); let any = false;
    for (const ns in this.pl) {
      const P = this.pl[ns]; if (!P.players.size) continue; any = true;
      // 칸 나누기
      const grid = new Map();
      for (const p of P.players.values()) { if (!p.info) continue; const k = Math.floor(p.x / CELL) + ',' + Math.floor(p.z / CELL); let g = grid.get(k); if (!g) grid.set(k, g = []); g.push(p); }
      const R = Math.ceil(VIEW / CELL), rooms = P.roomsDirty ? [...P.rooms.values()] : null; P.roomsDirty = false;
      const chats = P.chat && P.chat.length ? P.chat : null, chatAll = P.players.size <= CHAT_ALL; P.chat = null;
      const tnow = Date.now(); for (const ob of P.objs) if (!ob.up && tnow >= ob.back) { if (ob.k === 'box') { ob.up = -1; [ob.x, ob.z] = this.freeSpot(P, ob); } ob.up = 1; ob.hp = OB.HP[ob.k]; ob.by = ''; P.objDirty.push(ob); } // 다시 생기기(상자는 새 자리)
      const objs = P.objDirty.length ? [...new Set(P.objDirty)].map(ob => [ob.i, ob.hp, ob.up, ob.by, ob.x, ob.z]) : null; P.objDirty = [];
      const wasMoving = P.ball && (P.ball.vx || P.ball.vz); this.ballStep(P, TICK / 1000);
      const ball = P.ballDirty ? this.ballMsg(P) : null; P.ballDirty = false; if (ball && wasMoving) this.stat.ballMsgs = (this.stat.ballMsgs || 0) + 1; // 공은 움직일 때만 보내요
      for (const me of P.players.values()) {
        if (!me.info) continue;
        const cx = Math.floor(me.x / CELL), cz = Math.floor(me.z / CELL), near = [];
        for (let i = -R; i <= R; i++) for (let j = -R; j <= R; j++) { const g = grid.get((cx + i) + ',' + (cz + j)); if (!g) continue; for (const o of g) { if (o === me) continue; const dx = o.x - me.x, dz = o.z - me.z, dd = dx * dx + dz * dz; if (dd <= VIEW * VIEW) near.push([dd, o]); } }
        if (near.length > VIEW_MAX) { near.sort((u, v) => u[0] - v[0]); near.length = VIEW_MAX; }
        const s = [], add = [], gone = [], em = [], vis = new Set(); let ac = null;
        for (const [, o] of near) {
          vis.add(o.id); const v = me.seen.get(o.id);
          if (v === undefined || v !== (o.infoV || 0)) { add.push(o.y ? [o.id, o.info, o.x, o.z, o.d, o.y] : [o.id, o.info, o.x, o.z, o.d]); me.seen.set(o.id, o.infoV || 0); }
          else if (o.moved) s.push(o.y ? [o.id, o.x, o.z, o.d, o.y] : [o.id, o.x, o.z, o.d]);
          if (o.emo) em.push([o.id, o.emo]);
          if (o.ac) for (const k of o.ac) (ac || (ac = [])).push([o.id, k]);
        }
        for (const id of me.seen.keys()) if (!vis.has(id)) { gone.push(id); me.seen.delete(id); }
        if (me.emo) em.push([me.id, me.emo]);
        let ch = null; if (chats) for (const c of chats) if (chatAll || c[3] === me || vis.has(c[0])) (ch || (ch = [])).push([c[0], c[1], c[2]]);
        if (s.length || add.length || gone.length || em.length || rooms || ch || ac || objs || ball) {
          const out = {}; if (s.length) out.s = s; if (add.length) out.a = add; if (gone.length) out.g = gone; if (em.length) out.em = em; if (rooms) out.rooms = rooms; if (ch) out.ch = ch; if (ac) out.ac = ac; if (objs) out.o = objs; if (ball) out.b = ball;
          try { me.ws.send(JSON.stringify(out)); this.stat.sent++; } catch (e) {}
        }
      }
      for (const p of P.players.values()) { p.moved = false; p.emo = null; p.ac = null; }
    }
    const ms = Date.now() - t0; this.stat.ticks++; this.stat.tickMs += ms; if (ms > this.stat.tickMax) this.stat.tickMax = ms;
    if (!any) { clearInterval(this.timer); this.timer = 0; } // 아무도 없으면 멈추고 쉬어요(요금 없음)
  }

  // ── 방 채널
  roomOf(ns, room) { this.wake(); const k = ns + '/' + room; let R = this.rooms.get(k); if (!R) this.rooms.set(k, R = { k, host: null, hostId: '', hostGone: 0, members: new Map(), gone: new Map(), tm: 0 }); return R; }
  send(ws, o) { try { ws.send(typeof o === 'string' ? o : JSON.stringify(o)); this.stat.sent++; } catch (e) {} }
  roomAdd(R, ws, id, host, rebuilt) {
    if (host) {
      const back = R.hostGone && R.hostId === id; clearTimeout(R.tm); R.hostGone = 0;
      if (R.host && R.host !== ws) { try { R.host.close(4000, 'replaced'); } catch (e) {} }
      R.host = ws; R.hostId = id; R.members.delete(id); // 손님이 새 방장이 되면 손님 자리에서 빼요
      if (rebuilt) return;
      this.send(ws, { hi: 1, members: [...R.members.keys()], back });
      for (const w of R.members.values()) this.send(w, { ok: 1, host: id, back });
    } else {
      const old = R.members.get(id); const g = R.gone.get(id); if (g) { clearTimeout(g); R.gone.delete(id); }
      if (old && old !== ws) { try { old.close(4000, 'replaced'); } catch (e) {} }
      R.members.set(id, ws);
      if (rebuilt) return;
      if (R.host && !R.hostGone) { this.send(ws, { ok: 1, host: R.hostId, back: !!(old || g) }); if (!old && !g) this.send(R.host, { j: id }); }
      else this.send(ws, { wait: 1 }); // 방장을 기다려요
    }
  }
  roomMsg(ws, a, o) {
    const R = this.roomOf(a.ns, a.room), t = Math.floor(Date.now() / 1000), r = this.rate.get(ws), max = a.host ? HOST_RATE : GUEST_RATE;
    if (r && r[0] === t) { if (++r[1] > max) return; } else this.rate.set(ws, [t, 1]);
    if (a.host) {
      if (R.host !== ws) return;
      if (typeof o.b === 'string') { const out = JSON.stringify({ d: o.b }); for (const w of R.members.values()) this.send(w, out); return; } // 모두에게(한 번 받고 나눠 보내요)
      if (typeof o.to === 'string' && typeof o.d === 'string') { const w = R.members.get(o.to); if (w) this.send(w, { d: o.d }); return; }
      if (typeof o.kick === 'string') { const w = R.members.get(o.kick); if (w) { R.members.delete(o.kick); this.send(w, { kicked: 1 }); try { w.close(4001, 'kicked'); } catch (e) {} } return; }
      return;
    }
    if (typeof o.d === 'string' && R.host && !R.hostGone) this.send(R.host, { f: a.id, d: o.d });
  }
  roomClosed(ws, a) {
    const R = this.rooms && this.rooms.get(a.ns + '/' + a.room); if (!R) return;
    if (a.host) {
      if (R.host !== ws) return;
      R.hostGone = Date.now(); for (const w of R.members.values()) this.send(w, { hw: 1 }); // 방장 연결이 잠깐 끊김(15초 기다려요)
      R.tm = setTimeout(() => this.hostLost(R), GRACE_MS);
    } else {
      if (R.members.get(a.id) !== ws) return;
      R.members.delete(a.id);
      R.gone.set(a.id, setTimeout(() => { R.gone.delete(a.id); if (R.host && !R.hostGone) this.send(R.host, { l: a.id }); this.roomGc(R); }, GRACE_MS)); // 15초 안에 돌아오면 그대로
    }
  }
  hostLost(R) { // 방장이 15초 안에 안 돌아오면: 가장 먼저 온 손님을 새 방장 후보로 알려요(게임이 이어받을 수 있으면 이어서, 아니면 방이 끝나요)
    if (!R.hostGone) return;
    R.host = null; const ids = [...R.members.keys()], nh = ids[0] || '';
    for (const [id, w] of R.members) this.send(w, { hl: 1, nh, members: id === nh ? ids.filter(x => x !== nh) : undefined });
    R.hostId = nh; R.hostGone = nh ? Date.now() : 0; // 새 방장이 role=host 로 다시 붙으면 이어져요
    if (nh) R.tm = setTimeout(() => this.hostLost(R), GRACE_MS * 2);
    this.roomGc(R);
  }
  roomGc(R) { if (!R.host && !R.members.size && !R.gone.size) { clearTimeout(R.tm); this.rooms.delete(R.k); } }

  stats() {
    let players = 0, rooms = 0; if (this.pl) for (const ns in this.pl) { players += this.pl[ns].players.size; rooms += this.pl[ns].rooms.size; }
    const s = this.stat, sec = Math.max(1, (Date.now() - s.since) / 1000);
    let roomChans = 0, roomPeople = 0; if (this.rooms) for (const R of this.rooms.values()) { roomChans++; roomPeople += R.members.size + (R.host ? 1 : 0); }
    return { quota: this.qInfo(), players, rooms, roomChans, roomPeople, relaySockets: this.ctx.getWebSockets('relay').length, chat: s.chat || 0, chatMasked: s.chatMasked || 0, chatDrop: s.chatDrop || 0, objBreak: s.objBreak || 0, ballMsgs: s.ballMsgs || 0, inMsgs: s.inMsgs, inPerSec: +(s.inMsgs / sec).toFixed(1), sent: s.sent, ticks: s.ticks, tickAvgMs: +(s.tickMs / Math.max(1, s.ticks)).toFixed(2), tickMaxMs: s.tickMax, seconds: Math.round(sec) };
  }

  async webSocketClose(ws, code) { this.closed(ws); try { ws.close(code === 1005 ? 1000 : code); } catch (e) {} }
  async webSocketError(ws) { this.closed(ws); }
  closed(ws) {
    this.wake(); const a = ws.deserializeAttachment(); if (!a) return;
    if (a.k === 'r') this.dropSub(ws, a); else if (a.k === 'p') this.removePlayer(ws, a); else if (a.k === 'm') this.roomClosed(ws, a);
  }
}
