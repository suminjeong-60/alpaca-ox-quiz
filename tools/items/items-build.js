// ---------- 상점 물건 3D (안경 33·모자 30·나비넥타이 15): 한 번 만든 모양은 캐릭터마다 복사해 써요 ----------
const _patC = {};
function pat(kind, a, b) { // 무늬 그림(캔버스): 한 번만 만들어 함께 써요
  const key = kind + a + b; if (_patC[key]) return _patC[key];
  const T = tex(128, 128, (c, w, h) => {
    const rnd = (() => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
    const fill = (col) => { c.fillStyle = col; c.fillRect(0, 0, w, h); };
    if (kind === 'tort') { fill('#5a3318'); for (let i = 0; i < 60; i++) { c.fillStyle = ['#2a150a', '#8a5a2a', '#c08a48', '#3b1e0e'][i % 4]; c.beginPath(); c.ellipse(rnd() * w, rnd() * h, 4 + rnd() * 12, 3 + rnd() * 8, rnd() * 3, 0, 7); c.fill(); } }
    else if (kind === 'grad') { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, a); g.addColorStop(1, b); c.fillStyle = g; c.fillRect(0, 0, w, h); }
    else if (kind === 'straw') { fill(a); for (let y = 0; y < h; y += 4) for (let x = 0; x < w; x += 4) { c.fillStyle = ((x + y) / 4) % 2 ? 'rgba(120,90,40,.16)' : 'rgba(255,255,255,.18)'; c.fillRect(x, y, 4, 2); } }
    else if (kind === 'cable') { fill(a); c.strokeStyle = 'rgba(0,0,0,.18)'; c.lineWidth = 3; for (let x = 8; x < w; x += 32) { for (let y = 0; y < h; y += 16) { c.beginPath(); c.moveTo(x, y); c.bezierCurveTo(x + 14, y + 4, x + 14, y + 12, x, y + 16); c.stroke(); c.beginPath(); c.moveTo(x + 14, y); c.bezierCurveTo(x, y + 4, x, y + 12, x + 14, y + 16); c.stroke(); } } }
    else if (kind === 'knit') { fill(a); c.fillStyle = 'rgba(0,0,0,.08)'; for (let x = 0; x < w; x += 8) c.fillRect(x, 0, 3, h); }
    else if (kind === 'rib') { fill(a); c.fillStyle = 'rgba(0,0,0,.16)'; for (let x = 0; x < w; x += 6) c.fillRect(x, 0, 2, h); }
    else if (kind === 'hound') { fill('#cfcfcf'); c.fillStyle = '#2d2d2d'; for (let y = 0; y < h; y += 8) for (let x = 0; x < w; x += 8) if (((x + y) / 8) % 2) { c.beginPath(); c.moveTo(x, y); c.lineTo(x + 8, y + 3); c.lineTo(x + 5, y + 8); c.fill(); } c.strokeStyle = 'rgba(40,40,40,.5)'; c.lineWidth = 2; for (let x = 0; x < w; x += 32) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke(); c.beginPath(); c.moveTo(0, x); c.lineTo(w, x); c.stroke(); } }
    else if (kind === 'plaid') { const [bg, l1, l2] = a; fill(bg); c.globalAlpha = 0.55; c.fillStyle = l1; for (let x = 0; x < w; x += 32) { c.fillRect(x, 0, 10, h); c.fillRect(0, x, w, 10); } c.fillStyle = l2; for (let x = 18; x < w; x += 32) { c.fillRect(x, 0, 3, h); c.fillRect(0, x, w, 3); } c.globalAlpha = 1; }
    else if (kind === 'gingham') { fill(b); c.globalAlpha = 0.6; c.fillStyle = a; for (let x = 0; x < w; x += 16) { c.fillRect(x, 0, 8, h); c.fillRect(0, x, w, 8); } c.globalAlpha = 1; }
    else if (kind === 'floral' || kind === 'leaf' || kind === 'floralPeach') { fill(a); for (let i = 0; i < 14; i++) { const x = rnd() * w, y = rnd() * h; c.fillStyle = b; if (kind === 'leaf') { c.beginPath(); c.ellipse(x, y, 16, 6, rnd() * 3, 0, 7); c.fill(); } else for (let k = 0; k < 5; k++) { c.beginPath(); c.arc(x + Math.cos(k * 1.26) * 5, y + Math.sin(k * 1.26) * 5, 4, 0, 7); c.fill(); } } }
    else if (kind === 'marble') { fill(a[0]); for (let i = 0; i < 18; i++) { c.strokeStyle = a[i % a.length]; c.lineWidth = 10 + rnd() * 14; c.beginPath(); const y = rnd() * h; c.moveTo(-10, y); c.bezierCurveTo(40, y - 40 + rnd() * 80, 90, y - 40 + rnd() * 80, w + 10, y + rnd() * 30 - 15); c.stroke(); } }
    else if (kind === 'mesh') { fill(a); c.fillStyle = 'rgba(255,255,255,.22)'; for (let y = 0; y < h; y += 6) for (let x = (y / 6) % 2 * 3; x < w; x += 6) { c.beginPath(); c.arc(x, y, 1.6, 0, 7); c.fill(); } }
    else if (kind === 'lace') { c.clearRect(0, 0, w, h); c.fillStyle = a; for (let y = 0; y < h; y += 16) for (let x = (y / 16) % 2 * 8; x < w; x += 16) { c.beginPath(); c.arc(x, y, 6, 0, 7); c.fill(); } c.globalCompositeOperation = 'destination-out'; for (let y = 0; y < h; y += 16) for (let x = (y / 16) % 2 * 8; x < w; x += 16) { c.beginPath(); c.arc(x, y, 3, 0, 7); c.fill(); } c.globalCompositeOperation = 'source-over'; }
    else if (kind === 'veil') { c.clearRect(0, 0, w, h); c.strokeStyle = 'rgba(240,240,250,.7)'; c.lineWidth = 1; for (let x = -h; x < w; x += 10) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x + h, h); c.stroke(); c.beginPath(); c.moveTo(x + h, 0); c.lineTo(x, h); c.stroke(); } }
    else if (kind === 'fur') { fill(a); for (let i = 0; i < 400; i++) { c.strokeStyle = rnd() < 0.5 ? 'rgba(255,255,255,.22)' : 'rgba(0,0,0,.16)'; c.lineWidth = 1.5; const x = rnd() * w, y = rnd() * h; c.beginPath(); c.moveTo(x, y); c.lineTo(x + rnd() * 6 - 3, y + 6); c.stroke(); } }
    else if (kind === 'velvet') { fill(a); for (let i = 0; i < 500; i++) { c.fillStyle = rnd() < 0.5 ? 'rgba(255,255,255,.07)' : 'rgba(0,0,0,.08)'; c.fillRect(rnd() * w, rnd() * h, 2, 2); } }
    else if (kind === 'dots' || kind === 'stars' || kind === 'hearts') { fill(a); c.fillStyle = b; for (let y = 10; y < h; y += 28) for (let x = (y / 28 | 0) % 2 * 14 + 8; x < w; x += 28) { if (kind === 'dots') { c.beginPath(); c.arc(x, y, 4.5, 0, 7); c.fill(); } else { c.beginPath(); const P = kind === 'stars' ? STAR_PTS : HEART_PTS; P.forEach(([px, py], i) => (i ? c.lineTo : c.moveTo).call(c, x + px * 8, y - py * 8)); c.fill(); } } }
    else if (kind === 'stripes') { fill(a); c.fillStyle = b; for (let y = 6; y < h; y += 40) { c.fillRect(0, y, w, 7); c.fillRect(0, y + 13, w, 5); } }
    else if (kind === 'diag') { fill(b); c.fillStyle = a; for (let x = -h; x < w; x += 36) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x + 18, 0); c.lineTo(x + 18 + h, h); c.lineTo(x + h, h); c.fill(); } }
    else if (kind === 'rainbow') { ['#f7a8b8', '#f9c78e', '#f6e58d', '#a8e0b0', '#9fd0f0', '#c3a8ea'].forEach((col, i) => { c.fillStyle = col; c.fillRect(0, i * h / 6, w, h / 6 + 1); }); }
    else if (kind === 'galaxy') { const g = c.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#3b4fd0'); g.addColorStop(0.5, '#6a3fc0'); g.addColorStop(1, '#2e2a8a'); c.fillStyle = g; c.fillRect(0, 0, w, h); for (let i = 0; i < 90; i++) { c.fillStyle = 'rgba(255,255,255,' + (0.3 + rnd() * 0.7) + ')'; c.fillRect(rnd() * w, rnd() * h, 1.5, 1.5); } c.fillStyle = '#f2c94c'; for (let i = 0; i < 5; i++) { const x = 15 + rnd() * 98, y = 15 + rnd() * 98; c.beginPath(); for (let k = 0; k < 8; k++) { const r = k % 2 ? 2 : 8, an = k * Math.PI / 4; (k ? c.lineTo : c.moveTo).call(c, x + Math.cos(an) * r, y + Math.sin(an) * r); } c.fill(); } }
    else if (kind === 'plaidT') { fill(a); c.globalAlpha = 0.55; c.fillStyle = b; for (let x = 0; x < w; x += 32) { c.fillRect(x, 0, 12, h); c.fillRect(0, x, w, 12); } c.fillStyle = '#b8402a'; for (let x = 20; x < w; x += 32) { c.fillRect(x, 0, 3, h); c.fillRect(0, x, w, 3); } c.globalAlpha = 1; }
    else fill(a || '#ffffff');
  });
  T.wrapS = T.wrapT = THREE.RepeatWrapping; _patC[key] = T; return T;
}
const PATS = { cable: ['cable'], knit: ['knit'], hound: ['hound'], straw: ['straw'], floral: ['floral', '#a9dcca', '#f4efd8'], floralPeach: ['floralPeach', '#f2a98e', '#fbe9dc'], leaf: ['leaf', '#a9c8ea', '#f1e7cf'],
  plaidM: ['plaid', ['#2b3550', '#8a4a2a', '#e0a24a']], plaidW: ['plaid', ['#f4eedc', '#9bb3d9', '#d9c7a5']], plaidB: ['plaid', ['#e6dccb', '#b6a58e', '#ffffff']],
  marble1: ['marble', ['#f2c4b7', '#b9d7e8', '#f0dca0', '#c9b6e2']], marble2: ['marble', ['#f6c7d6', '#9cc9f0', '#f7e49a', '#b5e2d0']], marble3: ['marble', ['#bfe6dc', '#f6cdb4', '#f4efe2', '#9ad3c6']] };
function itemMat(color, p, rep = 1, extra) { // 몸통 재료: 단색 또는 무늬
  const o = Object.assign({ color: p ? '#ffffff' : color }, extra || {});
  if (p) { const P = PATS[p] || [p, color]; const T = pat(P[0], P[1] !== undefined ? P[1] : color, P[2]); o.map = rep === 1 ? T : (() => { const t2 = T.clone(); t2.needsUpdate = true; t2.repeat.set(rep, rep); return t2; })(); if (p === 'straw' || p === 'knit' || p === 'cable') { o.color = '#ffffff'; o.map = rep === 1 ? pat(P[0], color) : o.map; } }
  return new THREE.MeshLambertMaterial(o);
}
const lathe = (pts, m, seg = 28) => new THREE.Mesh(new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg), m);
function brim(r0, r1, m, curl = 0, droop = 0, front = 0) { // 챙: 평평한 고리. curl은 양옆이 위로, droop는 바깥이 아래로, front는 앞이 아래로
  const g = new THREE.RingGeometry(r0, r1, 36, 3); g.rotateX(-Math.PI / 2); const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), r = Math.hypot(x, z), u = Math.max(0, (r - r0) / (r1 - r0)); p.setY(i, curl * u * u * (x * x) / (r * r + 1e-9) * 1.0 - droop * u * u - front * u * Math.max(0, z / (r + 1e-9))); }
  g.computeVertexNormals(); const M = m.clone(); M.side = THREE.DoubleSide; return new THREE.Mesh(g, M);
}
const sph = (r, m, sx = 1, sy = 1, sz = 1) => { const s = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 12), m); s.scale.set(sx, sy, sz); return s; };
const band = (r, h, m, y) => { const b = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 28, 1, true), m.clone()); b.material.side = THREE.DoubleSide; b.position.y = y; return b; };
function capVisor(m, r = 0.32) { const g = new THREE.CylinderGeometry(r, r, 0.014, 24, 1, false, -1.05, 2.1); const v = new THREE.Mesh(g, m); v.position.set(0, -0.005, 0.02); v.rotation.x = 0.14; return v; }
// 모자 하나: 머리 꼭대기(y 0)에 얹는 모양. cr·ch는 귀를 감쌀 때 쓰는 모자 통의 반지름·높이, R은 가장 넓은 반지름, H는 높이, open은 위가 열려 귀가 나와도 되는 모자
function hatBuild(d) {
  const g = new THREE.Group(), m = itemMat(d.c || '#ffffff', d.p), meta = { cr: 0.17, ch: 0.12, R: 0.2, H: 0.2 };
  const add = (...o) => { g.add(...o); return o[0]; };
  switch (d.b) {
    case 'cap': { const cr = new THREE.Mesh(new THREE.SphereGeometry(0.18, 24, 14, 0, Math.PI * 2, 0, Math.PI / 2), m); cr.scale.y = 0.8; cr.position.y = -0.03; add(cr);
      if (d.mesh) { const back = new THREE.Mesh(new THREE.SphereGeometry(0.182, 24, 14, Math.PI, Math.PI, 0, Math.PI / 2), itemMat(d.c, null, 1, { map: pat('mesh', '#1a1a1a') })); back.scale.y = 0.8; back.position.y = -0.03; add(back); }
      add(capVisor(itemMat(d.vc || d.c, d.vc ? null : d.p))); const bt = sph(0.018, m); bt.position.y = 0.115; add(bt); Object.assign(meta, { cr: 0.18, ch: 0.11, R: 0.32, H: 0.14 }); break; }
    case 'fedora': case 'panama': { add(lathe([[0, 0.17], [0.05, 0.19], [0.12, 0.2], [0.15, 0.17], [0.16, 0.08], [0.165, 0], [0.165, -0.02]], m)); add(band(0.168, 0.045, lam(d.band || '#333'), 0.03)); add(brim(0.16, 0.31, m, 0.1, 0.0, 0.04)); Object.assign(meta, { cr: 0.165, ch: 0.19, R: 0.31, H: 0.22 }); break; }
    case 'visor': { add(band(0.175, 0.06, d.bandp ? itemMat('#ffffff', d.bandp) : m, 0.0)); add(capVisor(m, 0.34)); Object.assign(meta, { R: 0.34, H: 0.05, open: 1 }); break; }
    case 'bucket': { add(lathe([[0, 0.14], [0.12, 0.145], [0.155, 0.12], [0.165, 0], [0.165, -0.02]], m)); for (const y of [0.03, 0.07]) add(band(0.163, 0.004, lam('#00000022'.slice(0, 7) === '#000000' ? '#b9a988' : '#b9a988'), y)).material.color.set(new THREE.Color(d.c || '#ccc').multiplyScalar(0.85)); add(brim(0.16, 0.26, m, 0, 0.07)); Object.assign(meta, { cr: 0.165, ch: 0.14, R: 0.26, H: 0.15 }); break; }
    case 'beanie': { add(lathe([[0, 0.25], [0.09, 0.235], [0.15, 0.18], [0.18, 0.08], [0.18, 0]], m)); const cf = new THREE.Mesh(new THREE.CylinderGeometry(0.188, 0.188, 0.08, 28), itemMat(d.c, null, 1, { map: pat('rib', d.c) })); cf.position.y = -0.01; add(cf); Object.assign(meta, { cr: 0.18, ch: 0.24, R: 0.19, H: 0.25 }); break; }
    case 'cowboy': { add(lathe([[0, 0.17], [0.06, 0.2], [0.12, 0.2], [0.15, 0.16], [0.16, 0.06], [0.165, 0], [0.165, -0.02]], m)); add(band(0.168, 0.035, lam(d.band), 0.03)); add(brim(0.16, 0.34, m, 0.9, 0.02, 0.05));
      const st = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(-0.16, 0.0, 0), new THREE.Vector3(-0.12, -0.18, 0.06), new THREE.Vector3(0, -0.26, 0.1), new THREE.Vector3(0.12, -0.18, 0.06), new THREE.Vector3(0.16, 0.0, 0)]), 20, 0.006, 5), lam('#3a2414')); add(st); Object.assign(meta, { cr: 0.165, ch: 0.2, R: 0.34, H: 0.22 }); break; }
    case 'flatcap': { const cr = sph(0.195, m, 1, 0.42, 1.08); cr.position.set(0, 0.02, -0.01); add(cr); const v = capVisor(m, 0.24); v.position.y = 0.0; v.rotation.x = 0.3; add(v); Object.assign(meta, { cr: 0.19, ch: 0.08, R: 0.24, H: 0.1 }); break; }
    case 'beret': { const b = sph(0.22, m, 1, 0.32, 1); b.position.set(0.02, 0.05, -0.01); b.rotation.z = -0.15; add(b); add(band(0.17, 0.02, m, 0.0)); const st = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.012, 0.03, 6), m); st.position.set(0.02, 0.13, 0); add(st); Object.assign(meta, { cr: 0.2, ch: 0.1, R: 0.23, H: 0.14 }); break; }
    case 'bowler': { add(lathe([[0, 0.17], [0.09, 0.165], [0.14, 0.13], [0.16, 0.06], [0.165, 0], [0.165, -0.02]], new THREE.MeshPhongMaterial({ color: d.c, shininess: 20 }))); add(band(0.167, 0.04, lam(d.band), 0.025)); add(brim(0.16, 0.25, m, 0.45, 0, 0)); Object.assign(meta, { cr: 0.165, ch: 0.17, R: 0.25, H: 0.18 }); break; }
    case 'chef': { add(lathe([[0, 0.34], [0.1, 0.36], [0.18, 0.33], [0.21, 0.26], [0.2, 0.18], [0.17, 0.13], [0.17, 0], [0.17, -0.02]], m)); const pl = new THREE.MeshLambertMaterial({ color: '#e6e6e0' }); for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2, s = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.14, 4), pl); s.position.set(Math.sin(a) * 0.2, 0.24, Math.cos(a) * 0.2); g.add(s); } Object.assign(meta, { cr: 0.17, ch: 0.34, R: 0.21, H: 0.36 }); break; }
    case 'trapper': { const pm = itemMat('#ffffff', d.p), fm = itemMat(d.fur, null, 1, { map: pat('fur', d.fur) }); const cr = new THREE.Mesh(new THREE.SphereGeometry(0.185, 24, 14, 0, Math.PI * 2, 0, Math.PI / 2), pm); cr.scale.y = 0.9; cr.position.y = -0.03; add(cr);
      const fr = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.19, 0.08, 24, 1, false, -1.0, 2.0), fm); fr.position.set(0, 0.01, 0.01); add(fr);
      for (const s of [-1, 1]) { const f = sph(0.09, fm, 0.45, 1.15, 0.85); f.position.set(s * 0.18, -0.1, 0.0); add(f); const o = sph(0.088, pm, 0.42, 1.1, 0.8); o.position.set(s * 0.188, -0.1, 0.0); add(o); }
      Object.assign(meta, { cr: 0.19, ch: 0.15, R: 0.22, H: 0.17 }); break; }
    case 'tophat': { const sm = new THREE.MeshPhongMaterial({ color: d.c, shininess: 60, specular: '#555555' }); add(lathe([[0, 0.34], [0.15, 0.34], [0.15, 0.32], [0.14, 0.1], [0.145, 0], [0.145, -0.02]], sm)); add(band(0.147, 0.05, lam(d.band), 0.035)); add(brim(0.14, 0.25, sm, 0.5, 0, 0)); Object.assign(meta, { cr: 0.15, ch: 0.34, R: 0.25, H: 0.36 }); break; }
    case 'turban': { add(lathe([[0, 0.21], [0.11, 0.2], [0.18, 0.13], [0.2, 0.03], [0.195, -0.04]], m)); const k = sph(0.055, m, 1, 0.8, 0.7); k.position.set(0, 0.1, 0.17); add(k);
      const gm = new THREE.MeshPhongMaterial({ color: d.gem, shininess: 90, specular: '#ffffff' }); const gem = sph(0.026, gm, 1, 1.3, 0.6); gem.position.set(0, 0.1, 0.21); add(gem); const rim = new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.007, 6, 16), new THREE.MeshPhongMaterial({ color: '#d9b45a', shininess: 80 })); rim.position.set(0, 0.1, 0.208); rim.scale.y = 1.3; add(rim);
      if (d.pearls) for (let i = -2; i <= 2; i++) { if (!i) continue; const p = sph(0.014, new THREE.MeshPhongMaterial({ color: '#f6efe2', shininess: 90 })); p.position.set(0, 0.1 + i * 0.03, 0.2); add(p); }
      Object.assign(meta, { cr: 0.2, ch: 0.2, R: 0.2, H: 0.22 }); break; }
    case 'cloche': { add(lathe([[0, 0.2], [0.1, 0.2], [0.17, 0.13], [0.19, 0.02], [0.21, -0.05], [0.235, -0.07]], m)); add(band(0.188, 0.04, m, 0.03)).material.color.set(new THREE.Color(d.c).multiplyScalar(0.92));
      const bm = m.clone(); for (const s of [-1, 1]) { const l = sph(0.05, bm, 1, 0.6, 0.4); l.position.set(0.13 + s * 0.045, 0.04, 0.12); l.rotation.y = 0.6; add(l); } const kn = sph(0.022, bm); kn.position.set(0.13, 0.04, 0.135); add(kn); Object.assign(meta, { cr: 0.19, ch: 0.2, R: 0.235, H: 0.21 }); break; }
    case 'pillbox': { const pm = itemMat('#ffffff', d.p); const c = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.155, 0.1, 28), pm); c.position.set(0, 0.04, 0.02); c.rotation.x = 0.12; add(c);
      const v = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.22, 0.14, 24, 1, true, -1.2, 2.4), new THREE.MeshLambertMaterial({ map: pat('veil'), transparent: true, side: THREE.DoubleSide, depthWrite: false })); v.position.set(0, -0.04, 0.02); add(v); Object.assign(meta, { cr: 0.155, ch: 0.1, R: 0.2, H: 0.12 }); break; }
    case 'boater': { add(new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.155, 0.11, 28), m)).position.y = 0.045; add(band(0.157, 0.04, lam(d.band), 0.03)); add(brim(0.15, 0.27, m, 0.03, 0, 0));
      const fl = [['#f4f0e0', 0.03, 0.0], ['#f2c94c', 0.0, 0.03], ['#f5a8b8', -0.03, 0.0], ['#c9706a', 0.0, -0.03], ['#ffffff', 0.025, 0.035]]; for (const [col, dx, dy] of fl) { const f = sph(0.026, lam(col)); f.position.set(0.13 + dx, 0.03 + dy, 0.09 + dx * 0.4); add(f); }
      for (const s of [-1, 1]) { const lf = sph(0.03, lam('#5f8f4a'), 0.5, 0.25, 1); lf.position.set(0.13 + s * 0.04, 0.02, 0.07); lf.rotation.y = s * 0.8; add(lf); } Object.assign(meta, { cr: 0.155, ch: 0.11, R: 0.27, H: 0.12 }); break; }
    case 'sunhat': { add(lathe([[0, 0.15], [0.1, 0.16], [0.15, 0.13], [0.16, 0.04], [0.165, 0], [0.165, -0.02]], m)); add(band(0.167, 0.04, lam(d.band), 0.03)); add(brim(0.16, 0.4, m, 0.0, 0.12, 0)); const bw = sph(0.03, lam(d.band), 1.4, 0.8, 0.5); bw.position.set(0.12, 0.03, 0.12); bw.rotation.y = 0.8; add(bw); Object.assign(meta, { cr: 0.165, ch: 0.15, R: 0.4, H: 0.16 }); break; }
    case 'fascinator': { const base = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.075, 0.025, 20), m); base.rotation.z = 0.5; base.position.set(0.1, 0.0, 0.03); add(base);
      const cols = ['#f6c6c9', '#a9d4ef', '#f4d8d0', '#8cc4e6', '#f3b6c0']; cols.forEach((col, i) => { const f = sph(0.08, lam(col), 0.18, 1, 0.08); f.position.set(0.1 + (i - 2) * 0.02, 0.08, 0.02); f.rotation.z = -0.5 + i * 0.25; f.rotation.x = -0.3; add(f); });
      const fb = sph(0.03, lam('#9dd0ef')); fb.position.set(0.1, 0.03, 0.08); add(fb); for (const [col, dx] of [['#f3c3b5', -0.03], ['#e9b09a', 0.03]]) { const p = sph(0.02, lam(col)); p.position.set(0.1 + dx, 0.025, 0.075); add(p); }
      Object.assign(meta, { R: 0.12, H: 0.16, open: 1, side: 1 }); break; }
    case 'bonnet': { const bm = itemMat(d.c), hd = new THREE.Mesh(new THREE.SphereGeometry(0.2, 24, 16, Math.PI * 0.95, Math.PI * 1.1, 0, Math.PI * 0.62), bm); hd.material.side = THREE.DoubleSide; hd.position.y = -0.04; add(hd);
      const lc = new THREE.Mesh(new THREE.TorusGeometry(0.205, 0.022, 6, 40, Math.PI * 1.15), new THREE.MeshLambertMaterial({ color: '#ffffff', map: pat('lace', '#ffffff'), transparent: true, alphaTest: 0.3 })); lc.rotation.set(-0.35, 0, Math.PI * 0.075 - Math.PI * 0.0); lc.position.set(0, -0.02, 0.0); add(lc);
      for (const s of [-1, 1]) { const rb = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(s * 0.19, -0.1, 0.02), new THREE.Vector3(s * 0.13, -0.22, 0.08), new THREE.Vector3(s * 0.03, -0.26, 0.1)]), 12, 0.008, 5), lam('#a9c8ea')); add(rb); }
      Object.assign(meta, { cr: 0.2, ch: 0.16, R: 0.21, H: 0.18 }); break; }
  }
  g.userData.meta = meta; return g;
}
const _hatC = {};
function hatMesh(id) { const it = HATS.find(x => x.id === id); if (!it || !it.d) return new THREE.Group(); if (!_hatC[id]) _hatC[id] = hatBuild(it.d); const g = _hatC[id].clone(); g.userData.meta = _hatC[id].userData.meta; return g; }
const HAT_R = {}, HAT_H = {}; // 가장 넓은 반지름·높이(크기 1일 때)
// ---------- 안경: 렌즈 모양, 테, 코다리, 코받침, 안경다리 ----------
function glShape(sh) { // 오른쪽 렌즈 윤곽(가로 반지름 1, 안쪽이 -x)
  const P = [], N = 40, se = (n, a, b, t) => [a * Math.sign(Math.cos(t)) * Math.abs(Math.cos(t)) ** (2 / n), b * Math.sign(Math.sin(t)) * Math.abs(Math.sin(t)) ** (2 / n)];
  for (let i = 0; i < N; i++) { const t = i / N * Math.PI * 2; let x, y;
    if (sh === 'round') [x, y] = [Math.cos(t), Math.sin(t)];
    else if (sh === 'oval') [x, y] = [Math.cos(t), 0.78 * Math.sin(t)];
    else if (sh === 'rect') [x, y] = se(5, 1, 0.74, t);
    else if (sh === 'pantos') [x, y] = se(3, 1, 0.9, t);
    else if (sh === 'wayfarer') { [x, y] = se(5, 1, 0.76, t); x *= 1 + 0.1 * y; y += y > 0 ? 0.04 * x : 0; }
    else if (sh === 'aviator') { x = Math.cos(t); y = Math.sin(t); y = y > 0 ? y * 0.62 : y * 1.0; if (y < 0) x -= 0.16 * -y * (1 - x) * 0.5; }
    else if (sh === 'cateye' || sh === 'catsoft') { const k = sh === 'cateye' ? 0.42 : 0.16; [x, y] = se(3, 1, sh === 'cateye' ? 0.6 : 0.78, t); if (y > 0) y += k * Math.max(0, x) ** 2 * (y / 0.6); }
    else if (sh === 'hex') { const a = Math.round(t / (Math.PI / 3)) * Math.PI / 3, b = t - a; const r = Math.cos(Math.PI / 6) / Math.cos(b); x = r * Math.cos(t) * 1.05; y = r * Math.sin(t) * 0.95; }
    else [x, y] = [Math.cos(t), Math.sin(t)];
    P.push([x, y]); }
  return P;
}
function shapeFrom(pts, sx, sy, ox = 0) { const s = new THREE.Shape(); pts.forEach(([x, y], i) => i ? s.lineTo(ox + x * sx, y * sy) : s.moveTo(ox + x * sx, y * sy)); return s; }
function ringGeo(pts, R, t, ymin) { // 테: 바깥 윤곽(R+t)과 렌즈 윤곽(R) 사이. ymin이 있으면 그 위쪽만(반테 위 굵은 테)
  if (ymin == null) { const s = shapeFrom(pts.map(([x, y]) => { const l = Math.hypot(x, y) || 1; return [x + x / l * t / R, y + y / l * t / R]; }), R, R); s.holes.push(new THREE.Path(pts.map(([x, y]) => new THREE.Vector2(x * R, y * R)).reverse())); return new THREE.ShapeGeometry(s, 2); }
  const up = pts.map((p, i) => [p, i]).filter(([[x, y]]) => y * R >= ymin).map(([p]) => p).sort((a, b) => Math.atan2(a[1], a[0]) - Math.atan2(b[1], b[0])); if (up.length < 2) return null;
  const outer = up.map(([x, y]) => { const l = Math.hypot(x, y) || 1; return [x * R + x / l * t, y * R + y / l * t]; }), inner = up.map(([x, y]) => [x * R, y * R]).reverse();
  const s = new THREE.Shape(); [...outer, ...inner].forEach(([x, y], i) => i ? s.lineTo(x, y) : s.moveTo(x, y)); return new THREE.ShapeGeometry(s, 2);
}
function uvFit(g) { g.computeBoundingBox(); const b = g.boundingBox, p = g.attributes.position, uv = new Float32Array(p.count * 2); for (let i = 0; i < p.count; i++) { uv[i * 2] = (p.getX(i) - b.min.x) / (b.max.x - b.min.x || 1); uv[i * 2 + 1] = (p.getY(i) - b.min.y) / (b.max.y - b.min.y || 1); } g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); return g; }
function lensMat(d) {
  const o = { side: THREE.DoubleSide, transparent: true, depthWrite: false };
  if (d.grad) return new THREE.MeshPhongMaterial(Object.assign(o, { map: pat('grad', d.grad[0], d.grad[1]), opacity: d.lo || 0.9, shininess: d.mir ? 90 : 40, specular: d.mir ? '#ffffff' : '#333333' }));
  if (!d.lc) return new THREE.MeshPhongMaterial(Object.assign(o, { color: CLR, opacity: 0.18, shininess: 80, specular: '#ffffff' })); // 맑은 렌즈: 눈이 보여요
  return new THREE.MeshPhongMaterial(Object.assign(o, { color: d.lc, opacity: d.lo || 0.9, shininess: d.mir ? 100 : 50, specular: d.mir ? '#ffffff' : '#444444' }));
}
function frameMat(d) {
  if (d.tort) return new THREE.MeshPhongMaterial({ map: pat('tort'), shininess: 60, side: THREE.DoubleSide });
  const o = { color: d.fc || '#222', shininess: 70, specular: '#999999', side: THREE.DoubleSide };
  if (d.fo) Object.assign(o, { transparent: true, opacity: d.fo }); return new THREE.MeshPhongMaterial(o);
}
const _glC = {};
function glassesMesh2(id, F) { // 디자인은 그림대로, 구조(렌즈·테·코다리·코받침·안경다리)와 비율은 같고 크기(k)만 캐릭터 눈에 맞춰요
  const key = id + '|' + F.k.toFixed(3) + F.yaw.toFixed(2); if (_glC[key]) return _glC[key].clone();
  const it = GLASSES.find(x => x.id === id), d = (it && it.d) || { sh: 'round', fc: '#222', ft: 0.05 }, k = F.k, g = new THREE.Group(), fm = frameMat(d), lm = lensMat(d);
  const R = GL_LR * k * (d.ws || 1), t = Math.max(0.006, (d.ft || 0.06) * R * 0.9), padM = new THREE.MeshPhongMaterial({ color: '#f4f1ea', transparent: true, opacity: 0.85, shininess: 60 });
  if (d.sh === 'shield' || d.sh === 'wrap') { // 한 장짜리 렌즈: 두 눈을 이어 덮고, 가운데 아래는 코 자리만큼 들어가요
    const Wd = k + R * 0.95, Hh = R * (d.sh === 'wrap' ? 0.72 : 0.82), P = [];
    for (let i = 0; i < 56; i++) { const a = i / 56 * Math.PI * 2; let x = Wd * Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** (2 / 4), y = Hh * Math.sign(Math.sin(a)) * Math.abs(Math.sin(a)) ** (2 / 3); if (y < 0) y += Hh * 0.55 * Math.exp(-(x / (R * 0.35)) ** 2); if (d.sh === 'wrap' && y > 0) y -= Hh * 0.12 * (x / Wd) ** 2; P.push([x, y]); }
    const bend = gg => { const p = gg.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i); p.setZ(i, p.getZ(i) - (x * x) / (Wd * 1.9)); } gg.computeVertexNormals(); return gg; };
    const lg = bend(uvFit(new THREE.ShapeGeometry(shapeFrom(P, 1, 1), 2))); const lens = new THREE.Mesh(lg, lm); lens.position.set(0, F.y, F.z); g.add(lens);
    const top = new THREE.Shape(); const tp = P.filter(([, y]) => y > Hh * 0.55).sort((a, b) => a[0] - b[0]); tp.forEach(([x, y], i) => i ? top.lineTo(x, y + t) : top.moveTo(x, y + t)); [...tp].reverse().forEach(([x, y]) => top.lineTo(x, y - t * 0.3));
    const fr = new THREE.Mesh(bend(new THREE.ShapeGeometry(top, 2)), fm); fr.position.set(0, F.y, F.z + 0.003); g.add(fr);
    if (d.edge) { const e = new THREE.Mesh(bend(new THREE.ShapeGeometry((() => { const s = new THREE.Shape(); tp.forEach(([x, y], i) => i ? s.lineTo(x, y + t * 1.5) : s.moveTo(x, y + t * 1.5)); [...tp].reverse().forEach(([x, y]) => s.lineTo(x, y + t * 0.9)); return s; })(), 2)), new THREE.MeshBasicMaterial({ color: d.edge })); e.position.set(0, F.y, F.z + 0.005); g.add(e); }
    for (const sd of [-1, 1]) { const pad = new THREE.Mesh(new THREE.SphereGeometry(t * 1.3, 8, 6), padM); pad.scale.set(0.7, 1.3, 0.6); pad.position.set(sd * R * 0.28, F.y - Hh * 0.35, F.z - t * 2); g.add(pad);
      const arm = new THREE.Mesh(new THREE.BoxGeometry(t * 1.1, t * 1.1, k * 1.1), fm); arm.position.set(sd * Wd * 0.98, F.y + Hh * 0.45, F.z - k * 0.55 - (Wd * Wd) / (Wd * 1.9)); g.add(arm); }
    _glC[key] = g; return g.clone();
  }
  const pts = glShape(d.sh || 'round');
  for (const sd of [-1, 1]) {
    const side = new THREE.Group(), P = sd > 0 ? pts : pts.map(([x, y]) => [-x, y]);
    const lens = new THREE.Mesh(uvFit(new THREE.ShapeGeometry(shapeFrom(P, R, R), 2)), lm); side.add(lens);
    if (!d.rimless) { const rg = ringGeo(P, R, d.top ? Math.max(0.005, t * 0.7) : t); const rim = new THREE.Mesh(d.tort ? uvFit(rg) : rg, fm); rim.position.z = 0.003; side.add(rim); }
    if (d.top) { const tg = ringGeo(P, R, Math.max(t * 2.8, R * 0.2), R * 0.15); if (tg) { const tb = new THREE.Mesh(tg, new THREE.MeshPhongMaterial({ color: d.top, shininess: 60, side: THREE.DoubleSide })); tb.position.z = 0.005; side.add(tb); } }
    if (d.studs) { const st = new THREE.Mesh(new THREE.SphereGeometry(Math.max(0.004, t * 0.45), 6, 4), new THREE.MeshPhongMaterial({ color: d.studs, shininess: 90 })); const mx = P.reduce((a, p) => (p[0] * sd > a[0] * sd && p[1] > 0 ? p : a), [0, 0]); st.position.set(mx[0] * R, mx[1] * R * 0.9, 0.012); side.add(st); }
    const pad = new THREE.Mesh(new THREE.SphereGeometry(Math.max(0.006, t * 0.9), 8, 6), padM); pad.scale.set(0.7, 1.3, 0.6); pad.position.set(-sd * R * 0.8, -R * 0.42, -Math.max(0.01, t * 1.6)); side.add(pad); // 코받침
    if (!d.chain) { const arm = new THREE.Mesh(new THREE.BoxGeometry(Math.max(0.006, t * 0.8), Math.max(0.006, t * 0.8), k * 1.1), fm); arm.position.set(sd * R * 1.0, R * 0.28, -k * 0.55); side.add(arm); }
    side.position.set(sd * k, F.y, F.z); side.rotation.y = sd * F.yaw; g.add(side);
  }
  const ix = k - R * Math.cos(F.yaw) * 0.95, bt = Math.max(0.005, t * (d.rimless ? 0.8 : 0.6));
  const curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(-ix, F.y + R * 0.3, F.z), new THREE.Vector3(0, F.y + R * 0.5, F.bz + bt), new THREE.Vector3(ix, F.y + R * 0.3, F.z));
  g.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 10, bt, 6, false), d.top ? new THREE.MeshPhongMaterial({ color: d.fc, shininess: 70 }) : fm)); // 코다리
  if (d.dbl) { const c2 = new THREE.QuadraticBezierCurve3(new THREE.Vector3(-ix - R * 0.25, F.y + R * 0.72, F.z), new THREE.Vector3(0, F.y + R * 0.78, F.bz + bt), new THREE.Vector3(ix + R * 0.25, F.y + R * 0.72, F.z)); g.add(new THREE.Mesh(new THREE.TubeGeometry(c2, 10, bt * 0.8, 6, false), fm)); } // 보잉 위 막대
  if (d.chain) { const c3 = new THREE.CatmullRomCurve3([new THREE.Vector3(k + R, F.y, F.z), new THREE.Vector3(k + R * 1.2, F.y - k * 1.2, F.z + 0.01), new THREE.Vector3(k * 1.1, F.y - k * 2.6, F.z - 0.02)]); g.add(new THREE.Mesh(new THREE.TubeGeometry(c3, 16, Math.max(0.003, t * 0.35), 4, false), new THREE.MeshPhongMaterial({ color: '#c9a24a', shininess: 80 }))); }
  _glC[key] = g; return g.clone();
}
// ---------- 나비넥타이: 통통한 양쪽 날개와 가운데 매듭 ----------
const _tieC = {};
function tieBuild(d) {
  const g = new THREE.Group(), s = new THREE.Shape(); // 오른쪽 날개
  s.moveTo(0.015, -0.03); s.bezierCurveTo(0.05, -0.04, 0.09, -0.085, 0.125, -0.07); s.bezierCurveTo(0.15, -0.055, 0.15, 0.055, 0.125, 0.07); s.bezierCurveTo(0.09, 0.085, 0.05, 0.04, 0.015, 0.03); s.lineTo(0.015, -0.03);
  const geo = new THREE.ExtrudeGeometry(s, { depth: 0.02, bevelEnabled: true, bevelThickness: 0.018, bevelSize: 0.014, bevelSegments: 4, curveSegments: 14 }); geo.translate(0, 0, -0.01);
  const P = d.p, T = P === 'rainbow' || P === 'galaxy' ? pat(P) : P ? pat(P, d.c, d.p2) : pat('velvet', d.c);
  const mat = new THREE.MeshLambertMaterial({ map: T });
  for (const sd of [-1, 1]) { const gg = geo.clone(); if (sd < 0) { gg.scale(-1, 1, 1); } const p = gg.attributes.position, uv = new Float32Array(p.count * 2); for (let i = 0; i < p.count; i++) { uv[i * 2] = (p.getX(i) + 0.15) / 0.3; uv[i * 2 + 1] = (p.getY(i) + 0.09) / 0.18; } gg.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); if (sd < 0) { const ix = gg.index; if (ix) { const a = ix.array; for (let i = 0; i < a.length; i += 3) { const tmp = a[i]; a[i] = a[i + 1]; a[i + 1] = tmp; } } gg.computeVertexNormals(); } g.add(new THREE.Mesh(gg, mat)); }
  const km = d.knot ? (d.knot === '#d4a73a' ? new THREE.MeshPhongMaterial({ color: d.knot, shininess: 90, specular: '#fff3b0' }) : new THREE.MeshLambertMaterial({ color: d.knot })) : mat;
  const kn = new THREE.Mesh(new THREE.SphereGeometry(0.04, 14, 10), km); kn.scale.set(0.95, 1.2, 0.8); g.add(kn);
  if (d.deco === 'daisy') { for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2, pe = sph(0.022, lam('#fbf6ea'), 1, 1, 0.5); pe.position.set(Math.cos(a) * 0.03, Math.sin(a) * 0.03, 0.04); g.add(pe); } const c = sph(0.016, lam('#f2c230'), 1, 1, 0.7); c.position.z = 0.05; g.add(c); }
  if (d.deco === 'berry') { const b = sph(0.04, lam('#d93a3a'), 0.9, 1.05, 0.7); b.position.set(0, -0.005, 0.045); g.add(b); for (let i = 0; i < 5; i++) { const sd2 = sph(0.004, lam('#fbe9c8')); sd2.position.set(Math.cos(i * 1.3) * 0.02, Math.sin(i * 1.3) * 0.022 - 0.008, 0.073); g.add(sd2); } for (let i = 0; i < 4; i++) { const l = sph(0.016, lam('#4f8a3a'), 1.4, 0.5, 0.4); l.position.set(Math.cos(i * 1.57) * 0.014, 0.04, 0.05); l.rotation.z = i * 1.57; g.add(l); } }
  if (d.deco === 'pearl') { const r = new THREE.Mesh(new THREE.TorusGeometry(0.027, 0.006, 8, 24), new THREE.MeshPhongMaterial({ color: '#d4a73a', shininess: 90 })); r.position.z = 0.04; g.add(r); const p = sph(0.024, new THREE.MeshPhongMaterial({ color: '#f8f4ee', shininess: 100, specular: '#ffffff' }), 1, 1, 0.8); p.position.z = 0.045; g.add(p); }
  return g;
}
function tieMesh(id) { const it = TIES.find(x => x.id === id); if (!it || !it.d) return new THREE.Group(); if (!_tieC[id]) _tieC[id] = tieBuild(it.d); return _tieC[id].clone(); }
