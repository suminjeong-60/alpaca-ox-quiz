const { w, d, errs, shot } = require('./harness.js');
setTimeout(() => { console.log('ox', !!w.__ox, errs.slice(0, 8)); process.exit(0); }, 5000);
