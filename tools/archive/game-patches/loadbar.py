import sys
g, h = sys.argv[1], sys.argv[2]
s = open(g, encoding='utf-8').read()
old_mb = s[s.index("async function modelBytes(url) {"):s.index("async function loadAlpacaModel(")]
new_mb = '''// 불러오기 게이지용: 파일 크기(바이트). 웹사이트는 .glb, Claude 페이지는 .b64.txt
const MODEL_BYTES = { 'alpaca-game.glb': 917680, 'alpaca-game.b64.txt': 1223576, 'cat-game.glb': 1689208, 'cat-game.b64.txt': 2252280, 'bichon-game.glb': 1592160, 'bichon-game.b64.txt': 2122880, 'bird-game.glb': 2135668, 'bird-game.b64.txt': 2847560, 'lizard-game.glb': 2080952, 'lizard-game.b64.txt': 2774604, 'mole-game.glb': 1964420, 'mole-game.b64.txt': 2619228 };
async function readProg(res, name, onProg) { // 받는 만큼 onProg(0~1) 알려 주며 끝까지 읽기
  const total = MODEL_BYTES[name] || (res.headers && +res.headers.get('content-length')) || 0;
  if (!res.body || !res.body.getReader || !onProg) { const b = res.arrayBuffer ? new Uint8Array(await res.arrayBuffer()) : new TextEncoder().encode(await res.text()); onProg && onProg(1); return b; }
  const rd = res.body.getReader(), parts = []; let got = 0;
  for (;;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); got += value.length; if (total) onProg(Math.min(0.99, got / total)); }
  const out = new Uint8Array(got); let o = 0; for (const p of parts) { out.set(p, o); o += p.length; } onProg(1); return out;
}
async function modelBytes(url, onProg) { // 웹사이트는 .glb 그대로, Claude 페이지는 .glb를 못 올려서 같은 내용을 글자(base64)로 바꾼 .txt
  try { const res = await fetch(url); if (res.ok) { const b = await readProg(res, url, onProg); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length); } } catch (e) {}
  const t = url.replace(/\\.glb$/, '.b64.txt'), res = await fetch(t); if (!res.ok) throw new Error('model ' + res.status);
  const bin = atob(new TextDecoder().decode(await readProg(res, t, onProg)).trim()), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return u.buffer;
}
'''
s = s.replace(old_mb, new_mb, 1)
s = s.replace("async function loadAlpacaModel(url, H = MODEL_H) {\n  const buf = await modelBytes(url),", "async function loadAlpacaModel(url, H = MODEL_H, onProg) {\n  const buf = await modelBytes(url, onProg),", 1)
a = s.index("  const show = () => {"); b = s.index("  const slowT =")
s = s[:a] + '''  const frac = {}; for (const sp in MODEL_SPECS) frac[sp] = 0; let shownPct = 0;
  const show = () => { if ($('loading').classList.contains('hide')) return;
    $('ltxt').textContent = slow ? '인터넷이 느려서 조금 더 걸려요. 3D 캐릭터를 계속 불러오는 중…' : '알파카들을 깨우는 중…';
    let sum = 0; for (const sp in frac) sum += frac[sp]; const pct = Math.max(shownPct, Math.floor(sum / nM * 100)); shownPct = pct; // 게이지는 뒤로 가지 않아요
    $('lfill').style.width = pct + '%'; $('lpct').textContent = pct + '%'; $('lcnt').textContent = `캐릭터 ${doneM}/${nM}`; };
  show();
''' + s[b:]
s = s.replace("try { return await loadAlpacaModel(m.url, m.h); }", "try { return await loadAlpacaModel(m.url, m.h, f => { if (f > frac[sp]) { frac[sp] = f; show(); } }); }", 1)
s = s.replace("models[sp] = r; if (sp === 'alpaca') alpacaModel = r; doneM++; show(); }", "models[sp] = r; if (sp === 'alpaca') alpacaModel = r; frac[sp] = 1; doneM++; show(); }", 1)
s = s.replace("} catch (e) { $('loading').textContent = '문제를 불러오지 못했어요. 새로고침해 주세요.'; return; }", "} catch (e) { clearInterval(slowT); $('ltxt').textContent = '문제를 불러오지 못했어요. 새로고침해 주세요.'; return; }", 1)
assert "$('loading').textContent" not in s and "frac[sp] = 1" in s and "m.h, f =>" in s
open(g, 'w', encoding='utf-8').write(s)
t = open(h, encoding='utf-8').read()
t = t.replace('<div id="loading">알파카들을 깨우는 중… <span id="lp"></span></div>', '<div id="loading"><div class="lbox"><p id="ltxt">알파카들을 깨우는 중…</p><div class="lbar" role="progressbar" aria-label="불러오기"><i id="lfill"></i></div><p class="lrow"><b id="lpct">0%</b> <span id="lcnt"></span></p></div></div>', 1)
t = t.replace("#loading{position:fixed;inset:0;display:grid;place-items:center;font:28px Jua,sans-serif;background:var(--sky);z-index:50}", "#loading{position:fixed;inset:0;display:grid;place-items:center;font:28px Jua,sans-serif;background:var(--sky);z-index:50}\n.lbox{width:min(440px,84vw);text-align:center}.lbox p{margin:8px 0}#ltxt{font-size:24px;line-height:1.35}.lbar{height:22px;border-radius:12px;background:#fff;border:3px solid #3b3a36;overflow:hidden}#lfill{display:block;height:100%;width:0;background:linear-gradient(90deg,#ffd257,#ff9f43);transition:width .25s}.lrow{font-size:20px}#lcnt{color:#555;font-size:17px}", 1)
assert 'id="lfill"' in t and '.lbar{' in t
open(h, 'w', encoding='utf-8').write(t)
