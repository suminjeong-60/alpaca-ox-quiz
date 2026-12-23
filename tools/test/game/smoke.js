const { w, d, errs } = require('./base.js');
(async () => {
  await new Promise(r => setTimeout(r, 4000));
  const ox = w.__ox; console.log('phase', ox && ox.phase, errs.slice(0,5));
  process.exit(0);
})();
