const fs=require('fs');
let src=fs.readFileSync('/home/user/test/edge.js','utf8');
const cut=src.indexOf('(async () => {');
eval(src.slice(0,cut)+`(async()=>{ await new Promise(r=>setTimeout(r,50));
 const stats={}; 
 for (const sp of ['cat','bichon','bird','lizard','mole','alpaca']) {
  d.querySelector('#spk button[data-k="'+sp+'"]').click();
  const b=d.getElementById('bots'); b.value='60'; b.dispatchEvent(new w.Event('input')); d.getElementById('start').click();
  const o=ox(); let g=0; const st={sp, me: o.me.sp};
  while(o.phase!=='result' && g++<30000){
    const me=o.me;
    if (o.phase==='answer' && me.alive && Math.random()<0.05) { w.dispatchEvent(new w.KeyboardEvent('keydown',{key:' '})); w.dispatchEvent(new w.KeyboardEvent('keyup',{key:' '})); }
    if (o.phase==='answer' && me.alive && Math.random()<0.03) { w.dispatchEvent(new w.KeyboardEvent('keydown',{key:'j'})); }
    o.step(1/20); check(sp+' r'+o.round+o.phase);
    for (const e of o.ents) { if (e.under) st.under=(st.under||0)+1; if (e.ride>=0) st.ride=(st.ride||0)+1; if (e.stun>0) st.stun=(st.stun||0)+1; if (e.spitBan>0) st.ban=(st.ban||0)+1; }
    st.pud=Math.max(st.pud||0, o.puddles? o.puddles.size:0);
    if (o.phase==='pick') await new Promise(r=>setTimeout(r,15));
  }
  st.rounds=o.round; st.meKc=o.me.kc; stats[sp]=st;
  d.getElementById('toLobby').click();
 }
 console.log(JSON.stringify(stats)); console.log('errs', errs);
})().catch(e=>{console.log('FAIL', e.message); console.log('errs', errs); process.exit(1);});`);
