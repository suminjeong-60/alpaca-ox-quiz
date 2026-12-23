// 알파카 OX 퀴즈 친구 방 중계 서버
// 게임은 방장 브라우저가 판정을 맡고, 이 서버는 메시지를 같은 방 사람에게 전달만 해요.
// WebSocket 쉬는 기능(Hibernation)을 써서, 메시지가 없을 때는 실행 시간 요금이 들지 않아요.
import { DurableObject } from 'cloudflare:workers';

const MAX_MSG = 16384;      // 메시지 하나 최대 크기(글자)
const MAX_TOPICS = 4;       // 연결 하나가 들을 수 있는 주제 수
const MAX_RATE = 200;       // 연결 하나가 1초에 보낼 수 있는 메시지 수(방장은 손님마다 따로 보내서 넉넉히)
const ROOM_RE = /^[a-z0-9]{3,12}$/;
const ID_RE = /^[a-z0-9]{1,24}$/;

function okTopic(room, t) {
  if (typeof t !== 'string' || t.length > 64) return false;
  const p = t.split('/');
  if (p[0] !== 'aox1' || p[1] !== room) return false;
  return (p.length === 3 && p[2] === 'h') || (p.length === 4 && p[2] === 'c' && ID_RE.test(p[3]));
}

function shardOf(room, n) {
  let h = 2166136261;
  for (let i = 0; i < room.length; i++) { h ^= room.charCodeAt(i); h = Math.imul(h, 16777619); }
  return (h >>> 0) % n;
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (url.pathname === '/') return new Response('alpaca-ox relay ok\n');
    if (url.pathname !== '/ws') return new Response('not found\n', { status: 404 });
    if ((req.headers.get('Upgrade') || '').toLowerCase() !== 'websocket') return new Response('websocket only\n', { status: 426 });
    const allow = (env.ALLOWED_ORIGINS || '').split(',').map(s => s.trim()).filter(Boolean);
    const origin = req.headers.get('Origin') || '';
    if (allow.length && !allow.includes(origin)) return new Response('origin not allowed\n', { status: 403 });
    const room = (url.searchParams.get('room') || '').toLowerCase();
    if (!ROOM_RE.test(room)) return new Response('bad room\n', { status: 400 });
    const n = Math.max(1, Math.min(1024, parseInt(env.SHARDS || '1', 10) || 1));
    const stub = env.RELAY.get(env.RELAY.idFromName('hub-' + shardOf(room, n)));
    return stub.fetch(req);
  }
};

export class Relay extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.subs = null;            // 주제 → 듣는 연결들 (쉬었다 깨어나면 다시 만들어요)
    this.rate = new WeakMap();   // 연결 → [이번 초, 보낸 수]
    // 연결 확인 "ping"에는 깨우지 않고 바로 "pong"으로 답해요(실행 시간 요금 없음)
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong'));
  }

  async fetch(req) {
    const room = (new URL(req.url).searchParams.get('room') || '').toLowerCase();
    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair);
    this.ctx.acceptWebSocket(server);
    server.serializeAttachment({ room, t: [] });
    return new Response(null, { status: 101, webSocket: client });
  }

  index() {
    if (!this.subs) {
      this.subs = new Map();
      for (const ws of this.ctx.getWebSockets()) {
        const a = ws.deserializeAttachment();
        if (a && a.t) for (const t of a.t) this.add(t, ws);
      }
    }
    return this.subs;
  }

  add(t, ws) { let s = this.subs.get(t); if (!s) this.subs.set(t, s = new Set()); s.add(ws); }

  drop(ws) {
    const a = ws.deserializeAttachment();
    if (!a || !a.t || !this.subs) return;
    for (const t of a.t) { const s = this.subs.get(t); if (s) { s.delete(ws); if (!s.size) this.subs.delete(t); } }
  }

  async webSocketMessage(ws, msg) {
    if (typeof msg !== 'string' || msg.length > MAX_MSG) return;
    const now = Math.floor(Date.now() / 1000), r = this.rate.get(ws);
    if (r && r[0] === now) { if (++r[1] > MAX_RATE) return; } else this.rate.set(ws, [now, 1]);
    let o; try { o = JSON.parse(msg); } catch (e) { return; }
    if (!o || typeof o !== 'object') return;
    const subs = this.index();
    const a = ws.deserializeAttachment() || { room: '', t: [] };
    if (typeof o.s === 'string') { // 주제 듣기
      if (!okTopic(a.room, o.s) || a.t.includes(o.s) || a.t.length >= MAX_TOPICS) return;
      a.t.push(o.s); ws.serializeAttachment(a); this.add(o.s, ws);
      return;
    }
    if (typeof o.p === 'string' && typeof o.d === 'string') { // 주제로 보내기
      if (!okTopic(a.room, o.p)) return;
      const set = subs.get(o.p); if (!set) return;
      const out = JSON.stringify({ t: o.p, d: o.d });
      for (const w of set) { if (w === ws) continue; try { w.send(out); } catch (e) {} }
    }
  }

  async webSocketClose(ws, code) { this.drop(ws); try { ws.close(code === 1005 ? 1000 : code); } catch (e) {} }
  async webSocketError(ws) { this.drop(ws); }
}
