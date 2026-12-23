const fs=require('fs');
let src=fs.readFileSync('./edge.js','utf8');
const cut=src.indexOf('(async () => {');
eval(src.slice(0,cut)+`(async()=>{ await new Promise(r=>setTimeout(r,50));
 const b=d.getElementById('bots'); b.value='0'; b.dispatchEvent(new w.Event('input')); d.getElementById('start').click();
 const o=ox(); let g=0; while(o.phase!=='answer'&&g++<5000){o.step(0.05); if(o.phase==='pick') await new Promise(r=>setTimeout(r,20));}
 const me=o.me; me.fx=1; me.fy=0; const p=[me.gx,me.gy];
 d.getElementById('turnB').dispatchEvent(new w.Event('pointerdown')); o.step(0.02);
 console.log('after button', me.fx, me.fy, 'pos same', me.gx===p[0]&&me.gy===p[1], 'turnB hidden', d.getElementById('turnB').classList.contains('hide'));
 w.dispatchEvent(new w.KeyboardEvent('keydown',{key:'b'})); o.step(0.02); console.log('after B', me.fx, me.fy, 'errs', errs);
})();`);
