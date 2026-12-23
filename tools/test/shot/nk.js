const { w } = require('./harness.js');
(async () => { await new Promise(r => setTimeout(r, 9000)); const ms = w.makeAlpacaMesh('#ffffff', 'snake'); console.log('nk', JSON.stringify(w.SNK.nk)); process.exit(0); })();
