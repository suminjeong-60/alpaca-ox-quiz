const { make, rest, OX } = require('./rigm.js'); const { ALL } = require('./lib.js');
(async () => { const sps = ALL.filter(s => OX.GAIT[s]), M = []; const base = {}; for (const s of sps) base[s] = await make(s, null); const T = global.THREE;
  for (let i = 0; i < 100; i++) { const b = base[sps[i % sps.length]], root = new T.Group(), pose = new T.Group(); root.add(pose); const B = OX.bones(b.M.rig); pose.add(B.bones[0]); const ms = { root, pose, bones: B.bones, sp: b.sp }; OX.setup(ms, b.M.rig); M.push([ms, { rx: 0, rz: 0, id: i }]); }
  const run = n => { let t = 0; for (let f = 0; f < n; f++) { for (const [ms, e] of M) e.rz += 0.149; const a = process.hrtime.bigint(); for (const [ms, e] of M) { OX.track(e, ms, 1 / 60, true); OX.pose(e, ms, 1 / 60, 0, false); } t += Number(process.hrtime.bigint() - a) / 1e6; for (const [ms] of M) rest(ms); } return t / n; };
  run(300); console.log('100마리 걸음 계산 한 장면', run(600).toFixed(3), 'ms'); process.exit(0); })();
