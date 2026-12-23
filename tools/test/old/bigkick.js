const fs=require('fs');
let src=fs.readFileSync('./edge.js','utf8');
const cut=src.indexOf('(async () => {');
eval(src.slice(0,cut)+`(async()=>{ await new Promise(r=>setTimeout(r,50));
 const b=d.getElementById('bots'); b.value='5'; b.dispatchEvent(new w.Event('input')); d.getElementById('start').click();
 let g=0; while(ox().phase!=='answer' && g++<5000){ ox().step(0.05); if(ox().phase==='pick') await new Promise(r=>setTimeout(r,20)); }
 const o=ox(), me=o.me, others=o.ents.filter(e=>e!==me);
 const occ=o.occ(); occ.fill(-1); for(const e of o.ents){e.gx=0;e.gy=0;}
 const put=(e,x,y,s)=>{e.size=s;e.gx=x;e.gy=y;e.alive=true;e.ghost=false;e.frozen=false;e.shield=false;e.fly=null;for(let i=0;i<s;i++)for(let j=0;j<s;j++)occ[(y+j)*o.W+x+i]=e.id;};
 // me 3x3 at x5..7 y5..7 facing up (fy=-1) -> back is y=8
 put(me,5,5,3); me.fx=0; me.fy=-1; me.kickCd=0; me.spitBan=0;
 put(others[0],5,8,1); put(others[1],6,8,1); put(others[2],7,8,1); put(others[3],15,3,1); put(others[4],16,3,1);
 for(const e of o.ents) if(!e.alive){} 
 o.kick(me);
 console.log('down', others.slice(0,3).map(e=>[e.gx,e.gy]));
 // facing right, back is x=4 column
 me.kickCd=0; me.fx=1; me.fy=0; for(const k of [0,1,2]){ occ[others[k].gy*o.W+others[k].gx]=-1; } put(others[0],4,5,1); put(others[1],4,6,1); put(others[2],4,7,1);
 o.kick(me); console.log('right', others.slice(0,3).map(e=>[e.gx,e.gy]));
 // blocked: wall behind one
 me.kickCd=0; for(const k of [0,1,2]){ occ[others[k].gy*o.W+others[k].gx]=-1; } occ.fill(-1); put(me,1,5,3); me.fx=1; me.fy=0; put(others[0],0,5,1); put(others[1],0,6,1); put(others[2],0,7,1);
 o.kick(me); console.log('wall', others.slice(0,3).map(e=>[e.gx,e.gy]));
 console.log('banner', d.getElementById('banner').textContent, 'errs', errs);
})();`);
