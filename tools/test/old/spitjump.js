const fs=require('fs');
let src=fs.readFileSync('./edge.js','utf8');
const cut=src.indexOf('(async () => {');
eval(src.slice(0,cut)+`(async()=>{ await new Promise(r=>setTimeout(r,50));
 const b=d.getElementById('bots'); b.value='0'; b.dispatchEvent(new w.Event('input')); d.getElementById('start').click();
 const o=ox(); let g=0; while(o.phase!=='answer'&&g++<5000){o.step(0.05); if(o.phase==='pick') await new Promise(r=>setTimeout(r,20));}
 const me=o.me; me.fx=0; me.fy=-1; const p0=[me.gx,me.gy]; me.spitBan=5; me.jumpCd=0;
 w.dispatchEvent(new w.KeyboardEvent('keydown',{key:'l'})); o.step(0.02);
 console.log('banned jump moved?', me.gx!==p0[0]||me.gy!==p0[1], 'jc', me.jc|0, 'banner', d.getElementById('banner').textContent);
 me.spitBan=0; w.dispatchEvent(new w.KeyboardEvent('keydown',{key:'l'})); o.step(0.02);
 console.log('free jump jc', me.jc|0, 'errs', errs);
})();`);
