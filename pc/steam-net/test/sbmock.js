// Supabase Realtime(Phoenix vsn 1.0.0) 흉내 서버: phx_join, broadcast, presence(track/state/diff), heartbeat
const { WebSocketServer } = require('ws');
const PORT = +process.argv[2] || 54321;
const wss = new WebSocketServer({ port: PORT });
const topics = new Map(); // topic -> Map(ws -> {jr, key, pres:{key, ref, meta}|null, presOn})
let refN = 0; const log = [];
const send = (ws, o) => { try { ws.send(JSON.stringify(o)); } catch (e) {} };
function state(topic) { const st = {}; for (const [w, s] of topics.get(topic) || []) if (s.pres) (st[s.pres.key] = st[s.pres.key] || { metas: [] }).metas.push(Object.assign({ phx_ref: s.pres.ref }, s.pres.meta)); return st; }
function diff(topic, joins, leaves) { for (const [w, s] of topics.get(topic) || []) if (s.presOn) send(w, { topic: 'realtime:' + topic, event: 'presence_diff', payload: { joins, leaves }, ref: null, join_ref: s.jr }); }
wss.on('connection', ws => {
  ws.on('message', raw => {
    let m; try { m = JSON.parse(raw); } catch (e) { return; }
    const t = String(m.topic || '').replace(/^realtime:/, '');
    if (m.topic === 'phoenix') { send(ws, { topic: 'phoenix', event: 'phx_reply', payload: { status: 'ok', response: {} }, ref: m.ref }); return; }
    if (m.event === 'phx_join') {
      if (!topics.has(t)) topics.set(t, new Map());
      const cfg = (m.payload && m.payload.config) || {}, s = { jr: m.join_ref || m.ref, key: cfg.presence && cfg.presence.key || '', pres: null, presOn: !!(cfg.presence && cfg.presence.enabled) };
      topics.get(t).set(ws, s); log.push(['join', t]);
      send(ws, { topic: m.topic, event: 'phx_reply', payload: { status: 'ok', response: { postgres_changes: [] } }, ref: m.ref, join_ref: s.jr });
      if (s.presOn) send(ws, { topic: m.topic, event: 'presence_state', payload: state(t), ref: null, join_ref: s.jr });
      return;
    }
    const s = topics.get(t) && topics.get(t).get(ws); if (!s) return;
    if (m.event === 'phx_leave') { leave(ws, t); return; }
    if (m.event === 'broadcast') { log.push(['bc', t, m.payload && m.payload.payload && m.payload.payload.s && m.payload.payload.s.slice(0, 60)]); for (const [w, x] of topics.get(t)) if (w !== ws) send(w, { topic: m.topic, event: 'broadcast', payload: m.payload, ref: null, join_ref: x.jr }); return; }
    if (m.event === 'presence' && m.payload && m.payload.event === 'track') {
      const old = s.pres; s.pres = { key: s.key, ref: 'r' + (++refN), meta: m.payload.payload || {} };
      const joins = { [s.key]: { metas: [Object.assign({ phx_ref: s.pres.ref }, s.pres.meta)] } }, leaves = old ? { [old.key]: { metas: [Object.assign({ phx_ref: old.ref }, old.meta)] } } : {};
      diff(t, joins, leaves); log.push(['track', t, s.key]); return;
    }
  });
  ws.on('close', () => { for (const t of topics.keys()) leave(ws, t); });
});
function leave(ws, t) { const M = topics.get(t); const s = M && M.get(ws); if (!s) return; M.delete(ws); if (s.pres) diff(t, {}, { [s.pres.key]: { metas: [Object.assign({ phx_ref: s.pres.ref }, s.pres.meta)] } }); }
setInterval(() => { require('fs').writeFileSync(__dirname + '/log.json', JSON.stringify(log.slice(-300))); }, 1000);
console.log('sbmock on', PORT);
