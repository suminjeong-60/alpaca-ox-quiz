const { w, d, errs, shot } = require('./harness.js');
(async () => {
  await new Promise(r => setTimeout(r, 9000));
  const R = JSON.parse(process.env.RECT); // [left, top, width, height] of #bigView in CSS px
  const bv = d.getElementById('bigView'); bv.getBoundingClientRect = () => ({ left: R[0], top: R[1], width: R[2], height: R[3], right: R[0] + R[2], bottom: R[1] + R[3] });
  const ox = w.__ox; if (process.env.SP) { ox.P.sp = process.env.SP; ox.P.ownSp.push(process.env.SP); }
  if (process.env.FOLD) { ox.P; w.eval && 0; d.getElementById('lbFold').click(); }
  for (let i = 0; i < 4; i++) { try { w.__render(0.016); } catch (e) {} await new Promise(r => setTimeout(r, 30)); }
  for (let i = 0; i < 160; i++) { try { w.__render(0.05); } catch (e) { errs.push('r ' + e.message); break; } }
  shot(process.env.OUT);
  console.log('errs', errs.slice(0, 3)); process.exit(0);
})();
