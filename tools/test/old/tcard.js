const fs=require('fs');
let src=fs.readFileSync('./edge.js','utf8');
const cut=src.indexOf('(async () => {');
eval(src.slice(0,cut)+`(async()=>{ await new Promise(r=>setTimeout(r,50));
 const b=d.getElementById('bots'); b.value='30'; b.dispatchEvent(new w.Event('input')); d.getElementById('start').click();
 const o=ox(); const res={}; let lastR=0, ty=['send','leash','ice','send','leash','ice'], k=0;
 for(let g=0; g<40000 && o.round<8; g++){
   if(o.phase==='pick' && o.roundFirst && !o.roundFirst.isPlayer && o.pending && !o.pending.forced){ o.setPending({holder:o.roundFirst.id,type:ty[k++%6],target:null,forced:1}); }
   o.step(0.05); check('r'+o.round+o.phase);
   if(o.phase==='pick') await new Promise(r=>setTimeout(r,20));
   if(o.phase==='answer'||o.phase==='read'){ for(const e of o.ents){ if(e.fly) res.fly=(res.fly||0)+1; if(e.leashBy>=0) res.leash=(res.leash||0)+1; if(e.frozen) res.frozen=(res.frozen||0)+1; if(e.ice) res.holding=(res.holding||0)+1; } }
 }
 // 내가 카드 들고 목록으로 쓰기
 console.log('bots used', JSON.stringify(res), 'forced', k, 'errs', errs);
})();`);
