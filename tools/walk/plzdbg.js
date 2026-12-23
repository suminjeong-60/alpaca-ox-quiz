const { w, d, errs, shot } = require('./harnessP.js');
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  w.__pzOthers = [['u2', { n: '몽실늑대', sp: 'wolf', c: '#ffffff', h: 'none', g: 'none', t: 'none', lv: 7 }, 8, 6, 0, 0], ['u3', { n: '보송펭귄', sp: 'penguin', c: '#ffffff', h: 'none', g: 'none', t: 'none', lv: 3 }, 7, 4, 0, 0.5]];
  await sleep(+process.env.WAIT || 6000);
  const R = JSON.parse(process.env.RECT); const bv = d.getElementById('bigView'); bv.getBoundingClientRect = () => ({ left: R[0], top: R[1], width: R[2], height: R[3], right: R[0] + R[2], bottom: R[1] + R[3] });
  if (!w.__ox) { console.log('noox', errs.slice(0,5)); process.exit(1); } const ox = w.__ox;
  for (let i = 0; i < 20; i++) { ox.pzTick(0.05); await sleep(20); }
  if (process.env.VIEW === 'all') d.getElementById('viewBtn').click();
  if (process.env.SP) { ox.P.ownSp.push(process.env.SP); d.querySelector(`#spk button[data-k="${process.env.SP}"]`).click(); await sleep(50); }
  await Promise.all(['chest', 'ice', 'ice-cracked'].map(n => w.OXProps.load(n).catch(e => errs.push('load ' + n + ' ' + e.message))));
  const me2 = ox.me; me2.gx = 9; me2.gy = 5; me2.fx = -1; me2.fy = 0; me2.rx = 9 - 11.5; me2.rz = 5 - 6.5;
  for (let i = 0; i < 30; i++) { ox.pzTick(0.05); w.__render(0.05, 1000 + i * 50); }
  // 상자 하나 열기, 얼음 하나 금 가게
  const o = w.__pz.o; o.on.obj(0, 3, 0, 'u2'); o.on.obj(5, 2, 1, 'u2');
  const ch = d.getElementById('chatIn'); ch.value = process.env.CHAT || '안녕 다들 반가워요 오늘도'; d.getElementById('chatF').dispatchEvent(new w.Event('submit', { cancelable: true }));
  o.on.chat('u2', '같이 놀자', '몽실늑대');
  for (let i = 0; i < 40; i++) { ox.pzTick(0.03); w.__render(0.03, 3000 + i * 30); }
  { const C = w.__cam, M = ox.me; const T = w.THREE, p = new T.Vector3(); M.mesh.root.getWorldPosition(p); p.project(C); console.log('scr', Math.round((p.x+1)/2*390), Math.round((1-p.y)/2*844), 'vis', M.mesh.root.visible, 'fov', C.fov, C.aspect, C.zoom); console.log('me', M.rx, M.rz, M.sp, 'cam', C.position.x, C.position.y, C.position.z, 'view', C.view ? C.view.offsetY : 'none', 'root', M.mesh.root.position.y); }
  { const M = ox.me.mesh; let n = 0, v = 0; M.root.traverse(o => { if (o.isMesh || o.isSkinnedMesh) { n++; let p = o, vis = true; while (p) { if (!p.visible) vis = false; p = p.parent; } if (vis) v++; } }); console.log('meshes', n, 'visible', v, 'model', !!M.model, 'lod', M.lo && M.lo.visible, M.hi && M.hi.visible); }
  { const m = ox.me.mesh; m.hi.skeleton.update && 0; console.log('arch', m.arch && m.arch.value, 'shellK', m.shellK, 'e.spitT', ox.me.spitT, 'kick', ox.me.kickT, 'bones', m.bones.map((b, i) => i + ':' + b.matrixWorld.elements.map(v => +v.toFixed(2)).join(',')).join('\n')); console.log('pose', m.pose.scale.toArray(), m.pose.position.toArray(), 'mat', m.mat.side, m.mat.transparent, m.mat.depthTest, m.mat.depthWrite, m.mat.alphaTest);
   const g = m.gait && m.gait; if (g) console.log('gait', g.w, g.p, g.busy, g.v, g.g.position.toArray(), g.g.quaternion.toArray()); }
  shot(process.env.OUT);
  shot(process.env.OUT);
  { const C = w.__cam; C.clearViewOffset(); C.position.set(-2.5, 9, 9); C.lookAt(-2.5, 0, -1.5); w.__rend.render(w.__scene, C); shot('/tmp/plz_far.png'); }
  console.log('objs', ox.pzObjs.map(q => q.mk).join(','), 'errs', errs.slice(0, 4)); process.exit(0);
})();
