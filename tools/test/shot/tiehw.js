const { w } = require('./harness.js');
(async () => { await new Promise(r => setTimeout(r, 9000)); const T = w.THREE, b = new T.Box3();
  for (const id of ['tb1', 'tb2', 'tb9', 'tb13']) { b.setFromObject(w.__items.tieMesh(id)); console.log(id, b.min.toArray().map(v => v.toFixed(3)).join(','), b.max.toArray().map(v => v.toFixed(3)).join(',')); }
  process.exit(0); })();
