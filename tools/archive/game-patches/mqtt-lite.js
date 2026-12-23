// 아주 작은 MQTT(3.1.1) 웹소켓 클라이언트: 연결·구독·보내기(QoS 0)만
function mqttLite(url, onReady, onFail) {
  const enc = new TextEncoder(), dec = new TextDecoder(), subs = [];
  const C = { ok: false, closed: false, onmsg: null, onclose: null };
  let ws; try { ws = new WebSocket(url, 'mqtt'); } catch (e) { setTimeout(() => onFail && onFail('ws'), 0); C.closed = true; C.sub = C.pub = C.close = () => {}; return C; }
  ws.binaryType = 'arraybuffer';
  const vlen = n => { const o = []; do { let b = n % 128; n = Math.floor(n / 128); if (n > 0) b |= 128; o.push(b); } while (n > 0); return o; };
  const str = s => { const b = enc.encode(s); return [b.length >> 8, b.length & 255, ...b]; };
  const pkt = (h, body) => { const a = new Uint8Array(1 + vlen(body.length).length + body.length); const L = vlen(body.length); a[0] = h; a.set(L, 1); a.set(body, 1 + L.length); return a; };
  const send = a => { try { if (ws.readyState === 1) ws.send(a); } catch (e) {} };
  let pid = 1, buf = new Uint8Array(0), ping = 0;
  const cid = 'aox' + Math.random().toString(36).slice(2, 12);
  ws.onopen = () => send(pkt(0x10, [...str('MQTT'), 4, 2, 0, 30, ...str(cid)]));
  ws.onmessage = ev => {
    const d = new Uint8Array(ev.data), nb = new Uint8Array(buf.length + d.length); nb.set(buf); nb.set(d, buf.length); buf = nb;
    for (;;) {
      if (buf.length < 2) break; let mul = 1, len = 0, i = 1, b;
      do { if (i >= buf.length) return; b = buf[i++]; len += (b & 127) * mul; mul *= 128; } while (b & 128);
      if (buf.length < i + len) break;
      const h0 = buf[0], t = h0 >> 4, body = buf.subarray(i, i + len); buf = buf.slice(i + len);
      if (t === 2) { if (body[1] === 0) { C.ok = true; ping = setInterval(() => send(new Uint8Array([0xc0, 0])), 20000); onReady && onReady(C); } else { fail('refused'); C.close(); } }
      else if (t === 3) { const tl = (body[0] << 8) | body[1], topic = dec.decode(body.subarray(2, 2 + tl)), off = 2 + tl + (((h0 >> 1) & 3) ? 2 : 0); if (C.onmsg) C.onmsg(topic, dec.decode(body.subarray(off))); }
    }
  };
  let failed = false; const fail = e => { if (!failed) { failed = true; onFail && onFail(e); } };
  ws.onerror = () => { if (!C.ok) fail('ws'); };
  ws.onclose = () => { clearInterval(ping); const was = C.ok; C.ok = false; if (!C.closed && C.onclose) C.onclose(); if (!was && !C.closed) fail('closed'); C.closed = true; };
  C.sub = topic => { const id = pid++ & 0xffff || 1; send(pkt(0x82, [id >> 8, id & 255, ...str(topic), 0])); };
  C.pub = (topic, s) => { const t = str(topic), p = enc.encode(s), body = new Uint8Array(t.length + p.length); body.set(t); body.set(p, t.length); send(pkt(0x30, body)); };
  C.close = () => { if (C.closed) return; C.closed = true; clearInterval(ping); send(new Uint8Array([0xe0, 0])); try { ws.close(); } catch (e) {} };
  return C;
}
