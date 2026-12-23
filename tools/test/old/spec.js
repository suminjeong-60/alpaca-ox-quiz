const fs=require('fs');
let src=fs.readFileSync('./edge.js','utf8');
const cut=src.indexOf('(async () => {');
eval(src.slice(0,cut)+`(async()=>{ await new Promise(r=>setTimeout(r,50));
 const b=d.getElementById('bots'); b.value='10'; b.dispatchEvent(new w.Event('input')); d.getElementById('start').click();
 const o=ox(); let g=0; while(o.phase!=='answer'&&g++<5000){o.step(0.05); if(o.phase==='pick') await new Promise(r=>setTimeout(r,20));}
 const me=o.me; me.alive=false; me.outRound=1; o.step(0.05);
 const bar=d.getElementById('specBar'); console.log('bar shown', !bar.classList.contains('hide'), d.getElementById('specName').textContent, 'body spec', d.body.classList.contains('spec'));
 d.getElementById('specNext').click(); o.step(0.05); console.log('next', d.getElementById('specName').textContent);
 d.getElementById('specNext').click(); o.step(0.05); console.log('next', d.getElementById('specName').textContent);
 d.getElementById('specPrev').click(); o.step(0.05); console.log('prev', d.getElementById('specName').textContent);
 d.getElementById('specAll').click(); o.step(0.05); console.log('all', d.getElementById('specName').textContent, 'errs', errs);
})();`);
