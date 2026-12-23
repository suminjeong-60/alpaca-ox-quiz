// 광장 겹침 시험: 한 칸에 한 사람, 들어올 때 겹치면 옮기기, 공이 있는 칸(밀 수 있으면 밀고 막히면 멈춤)
// 쓰는 법: SERVER=http://127.0.0.1:8787 node cf/test/plaza-collide-test.js
global.window = global; global.location = { origin: process.env.SERVER || 'http://127.0.0.1:8787' };
require('../../square/plaza.js');
const sleep = ms => new Promise(r => setTimeout(r, ms));
let fail = 0; const check = (ok, what, more) => { console.log((ok ? 'ok   ' : 'FAIL ') + what + (ok || !more ? '' : ' ' + more)); if (!ok) fail++; };
const ns = process.env.NS || 'aox1p';
const mk = (n, x, z) => { const L = { fix: [], move: [], add: [] }; const P = AoxPlaza.connect({ ns, me: { n, sp: 'alpaca', c: '#ffffff', lv: 1 }, x, z, d: 0, on: { fix: (a, b) => L.fix.push([a, b]), move: (id, a, b) => L.move.push([id, a, b]), add: (id, info, a, b) => L.add.push([info.n, a, b]) } }); return { P, L }; };
(async () => {
  const A = mk('가', 3, 3), B = mk('나', 5, 3); await sleep(800);
  A.P.move(4, 3, 1.57); B.P.move(4, 3, -1.57); await sleep(600);
  const fixed = [A, B].filter(o => o.L.fix.length).length;
  check(fixed === 1, '두 사람이 같은 칸에 동시에 들어가면 한 명만 들어가고 한 명은 제자리로', JSON.stringify([A.L.fix, B.L.fix]));
  const C = mk('다', 4, 3); await sleep(800);
  const taken = A.L.fix.length ? '3,3' : '5,3'; const cx = C.L.fix[0]; check(!!cx && cx.join() !== '4,3' && cx.join() !== taken, '들어올 때 자리가 겹치면 가까운 빈칸으로 옮김', JSON.stringify(C.L.fix));
  const seen = B.L.add.find(a => a[0] === '다'); check(!!seen && cx && seen[1] === cx[0] && seen[2] === cx[1], '다른 사람 화면에도 옮긴 자리로 보임', JSON.stringify(seen));
  // 공
  await sleep(300); const b0 = A.P.ball; const bx = Math.round(b0.x), bz = Math.round(b0.z);
  const pushDir = bx > 11 ? -1 : 1; // 공 왼쪽(또는 오른쪽)에서 밀기
  const D = mk('라', bx - pushDir, bz); await sleep(700);
  const ds = D.L.fix.length ? D.L.fix[D.L.fix.length - 1] : [bx - pushDir, bz];
  if (ds[0] === bx - pushDir && ds[1] === bz) { D.P.move(bx, bz, 0); await sleep(700); const b1 = A.P.ball; check(Math.abs(b1.x - bx) >= 0.9 || Math.abs(b1.z - bz) >= 0.9, '공이 있는 칸으로 가면 공이 밀려나요', JSON.stringify([bx, bz, b1])); }
  else check(true, '공 앞자리가 비지 않아 공 밀기 시험은 건너뜀');
  await sleep(2500); const b2 = A.P.ball; const ex = Math.round(b2.x), ez = Math.round(b2.z);
  const E2 = mk('마', ex + 1, ez); const F = mk('바', ex - 1, ez); await sleep(800);
  const fpos = F.L.fix.length ? F.L.fix[F.L.fix.length - 1] : [ex - 1, ez], epos = E2.L.fix.length ? E2.L.fix[E2.L.fix.length - 1] : [ex + 1, ez];
  if (fpos[0] === ex - 1 && fpos[1] === ez && epos[0] === ex + 1 && epos[1] === ez) { const n0 = F.L.fix.length; F.P.move(ex, ez, 1.57); await sleep(700); check(F.L.fix.length > n0, '공 너머에 사람이 있어 못 밀면 그 앞에서 멈춰요', JSON.stringify(F.L.fix)); }
  else check(true, '공 양옆이 비지 않아 막힘 시험은 건너뜀');
  for (const o of [A, B, C, D, E2, F]) o.P.close();
  console.log(fail ? `FAIL ${fail}` : 'all ok'); process.exit(fail ? 1 : 0);
})();
