const fs=require('fs');
let src=fs.readFileSync('run.js','utf8');
src=src.replace("        stats.judgeOK++; lastPhase = 'judged';","        const cnt={O:0,X:0,N:0}; for (const e of o.ents) if (e.alive) cnt[e.region]++; console.log(`g${g} r${o.round} ans=${q.a} ★${q.stars} O=${cnt.O} X=${cnt.X} N=${cnt.N} me=${me.alive?me.region:'dead'} fx=${JSON.stringify(o.roundFx)}`);\n        stats.judgeOK++; lastPhase = 'judged';");
src=src.replace("for (let g = 0; g < 3; g++)","for (let g = 0; g < 1; g++)");
fs.writeFileSync('dbg_run.js',src);
