const fs=require('fs');
let src=fs.readFileSync('./edge.js','utf8');
const cut=src.indexOf('(async () => {');
eval(src.slice(0,cut)+`(async()=>{ await new Promise(r=>setTimeout(r,50));
 const b=d.getElementById('bots'); b.value='3'; b.dispatchEvent(new w.Event('input')); d.getElementById('start').click();
 const o=ox(); let g=0; while(o.phase!=='answer'&&g++<5000){o.step(0.05); if(o.phase==='pick') await new Promise(r=>setTimeout(r,20));}
 const me=o.me, t=o.ents[1]; const occ=o.occ(); occ.fill(-1);
 const put=(e,x,y)=>{e.gx=x;e.gy=y;e.size=1;occ[y*o.W+x]=e.id;}; for(const e of o.ents) {e.gx=-5;} 
 put(me,5,5); put(t,5,6); put(o.ents[2],15,3); put(o.ents[3],16,3); me.fx=0; me.fy=-1; me.kickCd=0;
 o.kick(me); console.log('t pos', t.gx,t.gy,'stun', t.stun);
 console.log('move while stunned', o.tryMove(t,1,0), t.gx); o.step(1.05); console.log('stun after 1s', t.stun.toFixed(2), 'move', o.tryMove(t,1,0), t.gx, 'errs', errs);
})();`);
