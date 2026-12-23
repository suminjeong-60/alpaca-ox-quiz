const fs=require('fs');
let src=fs.readFileSync('./edge.js','utf8');
const cut=src.indexOf('(async () => {');
eval(src.slice(0,cut)+`(async()=>{ await new Promise(r=>setTimeout(r,50));
 const b=d.getElementById('bots'); b.value='5'; b.dispatchEvent(new w.Event('input')); d.getElementById('start').click();
 const o=ox(); let g=0; while(o.phase!=='answer'&&g++<5000){o.step(0.05); if(o.phase==='pick') await new Promise(r=>setTimeout(r,20));}
 // 모두 중립 칸(가운데 길)으로 보내 탈락시키기
 const occ=o.occ(); occ.fill(-1); o.ents.forEach((e,i)=>{ e.gx=11+(i%2); e.gy=2+Math.floor(i/2); e.size=1; occ[e.gy*o.W+e.gx]=e.id; e.score = i*10; e.bot = {decided:true, side:null, knows:false, tx:e.gx, ty:e.gy, stuck:0, cd:9}; });
 o.setSpeed(1); let t=0; while(o.phase!=='result' && t++<4000) { o.ents.forEach(e=>{ if(e.bot) e.bot.cd=9; }); o.step(0.05); if(o.phase==='pick') await new Promise(r=>setTimeout(r,20)); }
 console.log('round', o.round, 'phase', o.phase, 'alive', o.ents.filter(e=>e.alive).length);
 console.log(d.getElementById('res').textContent.slice(0,260), 'errs', errs);
})();`);
