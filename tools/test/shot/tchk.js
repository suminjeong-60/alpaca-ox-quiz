const H = require(__dirname + '/harness.js');
setTimeout(() => { console.log(H.errs.slice(0,3), !!H.w.__ox, !!H.w.__render); process.exit(0); }, 9000);
