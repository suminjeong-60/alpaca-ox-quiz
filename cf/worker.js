// 알파카 OX 퀴즈 Cloudflare 서버 (무료 플랜)
// - 게임 파일(index.html, game.js, 모델…)은 Cloudflare가 그대로 내보내요(무료·무제한).
// - /ws    : 친구 방 중계. 방장 브라우저가 판정을 맡고, 서버는 같은 방 사람에게 메시지를 전달만 해요.
// - /plaza : 광장. 접속한 사람들이 한 맵에서 같이 돌아다니고, 열린 방 목록을 봐요.
// 무료 플랜 실행 시간 한도(하루 13,000 GB-s) 안에 들도록 중계와 광장을 객체(Hub) 하나에서 같이 돌려요.
import { DurableObject } from 'cloudflare:workers';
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

function okTopic(ns, room, t) {
  if (typeof t !== 'string' || t.length > 64) return false;
  const p = t.split('/');
  if (p[0] !== ns || p[1] !== room) return false;
  return (p.length === 3 && p[2] === 'h') || (p.length === 4 && p[2] === 'c' && ID_RE.test(p[3]));
}
const clampN = (v, a, b) => Math.max(a, Math.min(b, Number(v) || 0));
const r1 = v => Math.round(v * 10) / 10;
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
    if (url.pathname === '/ws' || url.pathname === '/plaza' || url.pathname === '/plaza-stats') {
      if (url.pathname !== '/plaza-stats') {
        if ((req.headers.get('Upgrade') || '').toLowerCase() !== 'websocket') return new Response('websocket only\n', { status: 426 });
        if (!originOk(req, env)) return new Response('origin not allowed\n', { status: 403 });
      }
      const ns = (url.searchParams.get('ns') || 'aox1').toLowerCase();
      if (!NS_RE.test(ns)) return new Response('bad ns\n', { status: 400 });
      if (url.pathname === '/ws' && !ROOM_RE.test((url.searchParams.get('room') || '').toLowerCase())) return new Response('bad room\n', { status: 400 });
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
  }

  async fetch(req) {
    const url = new URL(req.url);
    if (url.pathname === '/plaza-stats') return Response.json(this.stats(), { headers: { 'Access-Control-Allow-Origin': '*' } });
    const ns = (url.searchParams.get('ns') || 'aox1').toLowerCase();
    const pair = new WebSocketPair(); const [client, server] = Object.values(pair);
    if (url.pathname === '/plaza') {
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
    this.subs = new Map(); this.pl = {};
    for (const ws of this.ctx.getWebSockets()) {
      const a = ws.deserializeAttachment(); if (!a) continue;
      if (a.k === 'r') for (const t of a.t || []) this.addSub(t, ws);
      else if (a.k === 'p' && a.info) this.addPlayer(ws, a);
    }
  }
  plaza(ns) { this.wake(); return this.pl[ns] || (this.pl[ns] = { players: new Map(), rooms: new Map(), roomsDirty: false, grid: new Map() }); }

  addSub(t, ws) { let s = this.subs.get(t); if (!s) this.subs.set(t, s = new Set()); s.add(ws); }
  dropSub(ws, a) { for (const t of a.t || []) { const s = this.subs.get(t); if (s) { s.delete(ws); if (!s.size) this.subs.delete(t); } } }

  addPlayer(ws, a) {
    const P = this.plaza(a.ns);
    const p = { ws, id: a.id, ns: a.ns, x: a.x, z: a.z, d: a.d, info: a.info, seen: new Map(), moved: true, emo: null, room: a.room || null };
    P.players.set(p.id, p);
    if (p.room) { P.rooms.set(p.room.c, p.room); P.roomsDirty = true; }
    this.startTick();
    return p;
  }

  async webSocketMessage(ws, msg) {
    this.stat.inMsgs++;
    if (typeof msg !== 'string' || msg.length > MAX_MSG) return;
    const now = Math.floor(Date.now() / 1000), r = this.rate.get(ws);
    if (r && r[0] === now) { if (++r[1] > MAX_RATE) return; } else this.rate.set(ws, [now, 1]);
    let o; try { o = JSON.parse(msg); } catch (e) { return; }
    if (!o || typeof o !== 'object') return;
    this.wake();
    const a = ws.deserializeAttachment(); if (!a) return;
    if (a.k === 'r') return this.relayMsg(ws, a, o);
    if (a.k === 'p') return this.plazaMsg(ws, a, o);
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
      const info = { n: cleanStr(o.j.n, 12) || '알파카', sp: cleanStr(o.j.sp, 16), c: cleanStr(o.j.c, 9), h: cleanStr(o.j.h, 24), g: cleanStr(o.j.g, 24), t: cleanStr(o.j.t, 24), lv: clampN(o.j.lv, 0, 99) | 0 };
      a.info = info; a.x = r1(clampN(o.x, -WORLD, WORLD)); a.z = r1(clampN(o.z, -WORLD, WORLD)); a.d = r1(clampN(o.d, -7, 7));
      ws.serializeAttachment(a);
      if (p) { p.info = info; p.infoV = (p.infoV || 0) + 1; } else p = this.addPlayer(ws, a);
      try { ws.send(JSON.stringify({ w: { id: a.id }, rooms: [...P.rooms.values()] })); } catch (e) {}
      return;
    }
    if (!p) return;
    if (Array.isArray(o.m)) { // 움직임 [x, z, 방향]
      const x = r1(clampN(o.m[0], -WORLD, WORLD)), z = r1(clampN(o.m[1], -WORLD, WORLD)), d = r1(clampN(o.m[2], -7, 7));
      if (x !== p.x || z !== p.z || d !== p.d) { p.x = x; p.z = z; p.d = d; p.moved = true; a.x = x; a.z = z; a.d = d; ws.serializeAttachment(a); }
      return;
    }
    if (typeof o.e === 'string') { p.emo = cleanStr(o.e, 4); return; }
    if (o.ra && typeof o.ra === 'object') { // 방장: 방 알리기·바꾸기
      const c = cleanStr(o.ra.c, 8).toUpperCase(); if (!/^[A-Z0-9]{3,8}$/.test(c)) return;
      if (p.room && p.room.c !== c) P.rooms.delete(p.room.c);
      const room = { c, n: cleanStr(o.ra.n, 20) || c, p: clampN(o.ra.p, 0, 12) | 0, mx: clampN(o.ra.mx, 1, 12) | 0, lk: !!o.ra.lk, md: cleanStr(o.ra.md, 8), st: cleanStr(o.ra.st, 8), by: p.info ? p.info.n : '', x: p.x, z: p.z };
      p.room = room; P.rooms.set(c, room); P.roomsDirty = true; a.room = room; ws.serializeAttachment(a);
      return;
    }
    if (o.rd) { if (p.room) { P.rooms.delete(p.room.c); p.room = null; P.roomsDirty = true; a.room = null; ws.serializeAttachment(a); } return; }
  }

  removePlayer(ws, a) {
    if (!this.pl || !this.pl[a.ns]) return;
    const P = this.pl[a.ns], p = P.players.get(a.id); if (!p || p.ws !== ws) return;
    P.players.delete(a.id); if (p.room) { P.rooms.delete(p.room.c); P.roomsDirty = true; }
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
      for (const me of P.players.values()) {
        if (!me.info) continue;
        const cx = Math.floor(me.x / CELL), cz = Math.floor(me.z / CELL), near = [];
        for (let i = -R; i <= R; i++) for (let j = -R; j <= R; j++) { const g = grid.get((cx + i) + ',' + (cz + j)); if (!g) continue; for (const o of g) { if (o === me) continue; const dx = o.x - me.x, dz = o.z - me.z, dd = dx * dx + dz * dz; if (dd <= VIEW * VIEW) near.push([dd, o]); } }
        if (near.length > VIEW_MAX) { near.sort((u, v) => u[0] - v[0]); near.length = VIEW_MAX; }
        const s = [], add = [], gone = [], em = [], vis = new Set();
        for (const [, o] of near) {
          vis.add(o.id); const v = me.seen.get(o.id);
          if (v === undefined || v !== (o.infoV || 0)) { add.push([o.id, o.info, o.x, o.z, o.d]); me.seen.set(o.id, o.infoV || 0); }
          else if (o.moved) s.push([o.id, o.x, o.z, o.d]);
          if (o.emo) em.push([o.id, o.emo]);
        }
        for (const id of me.seen.keys()) if (!vis.has(id)) { gone.push(id); me.seen.delete(id); }
        if (me.emo) em.push([me.id, me.emo]);
        if (s.length || add.length || gone.length || em.length || rooms) {
          const out = {}; if (s.length) out.s = s; if (add.length) out.a = add; if (gone.length) out.g = gone; if (em.length) out.em = em; if (rooms) out.rooms = rooms;
          try { me.ws.send(JSON.stringify(out)); this.stat.sent++; } catch (e) {}
        }
      }
      for (const p of P.players.values()) { p.moved = false; p.emo = null; }
    }
    const ms = Date.now() - t0; this.stat.ticks++; this.stat.tickMs += ms; if (ms > this.stat.tickMax) this.stat.tickMax = ms;
    if (!any) { clearInterval(this.timer); this.timer = 0; } // 아무도 없으면 멈추고 쉬어요(요금 없음)
  }

  stats() {
    let players = 0, rooms = 0; if (this.pl) for (const ns in this.pl) { players += this.pl[ns].players.size; rooms += this.pl[ns].rooms.size; }
    const s = this.stat, sec = Math.max(1, (Date.now() - s.since) / 1000);
    return { players, rooms, relaySockets: this.ctx.getWebSockets('relay').length, inMsgs: s.inMsgs, inPerSec: +(s.inMsgs / sec).toFixed(1), sent: s.sent, ticks: s.ticks, tickAvgMs: +(s.tickMs / Math.max(1, s.ticks)).toFixed(2), tickMaxMs: s.tickMax, seconds: Math.round(sec) };
  }

  async webSocketClose(ws, code) { this.closed(ws); try { ws.close(code === 1005 ? 1000 : code); } catch (e) {} }
  async webSocketError(ws) { this.closed(ws); }
  closed(ws) {
    this.wake(); const a = ws.deserializeAttachment(); if (!a) return;
    if (a.k === 'r') this.dropSub(ws, a); else if (a.k === 'p') this.removePlayer(ws, a);
  }
}
