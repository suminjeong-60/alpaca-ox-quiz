const fs=require('fs');
let src=fs.readFileSync('./edge.js','utf8');
const cut=src.indexOf('(async () => {');
eval(src.slice(0,cut)+`(async()=>{ await new Promise(r=>setTimeout(r,50));
 const b=d.getElementById('bots'); b.value='20'; b.dispatchEvent(new w.Event('input')); d.getElementById('start').click();
 const o=ox(); let seen={judge:0,pick:0,read:0}, bad=0, last='';
 for(let g=0; g<20000 && o.round<4; g++){ o.step(0.05); const ph=o.phase;
   const dancers=o.ents.filter(e=>e.dance);
   if(dancers.length){ seen[ph]=(seen[ph]||0)+1; const e=dancers.find(e=>e.alive); if(e && e.mesh.pose.rotation.x>-0.5) bad++; }
   if(ph==='answer' && dancers.length) throw new Error('dancing in answer');
   if(ph==='pick') await new Promise(r=>setTimeout(r,20));
   if(ph!==last){ if(ph==='answer') console.log('round',o.round,'prev dancers cleared'); last=ph; }
 }
 const q=o.Q[o.round-1];
 console.log('seen',JSON.stringify(seen),'badPose',bad,'errs',errs);
})();`);
