const fs=require('fs');
let src=fs.readFileSync('/home/user/test/edge.js','utf8');
const cut=src.indexOf('(async () => {');
eval(src.slice(0,cut)+`(async()=>{ await new Promise(r=>setTimeout(r,50));
 const b=d.getElementById('bots'); b.value='6'; b.dispatchEvent(new w.Event('input')); d.getElementById('start').click();
 const o=ox(); let g=0; while(o.phase!=='answer'&&g++<5000){o.step(0.05); if(o.phase==='pick') await new Promise(r=>setTimeout(r,20));}
 const E=o.ents, occ=o.occ();
 const reset=()=>{ occ.fill(-1); E.forEach((e,i)=>{ e.gx=0; e.gy=0; e.size=1; e.under=0; e.ride=-1; e.rider=-1; e.ghost=false; e.frozen=false; e.shield=false; e.stun=0; e.spitBan=0; e.kickCd=0; e.spitCd=0; e.alive=true; e.fly=null; e.bot={decided:true,side:null,knows:true,tx:0,ty:0,stuck:0,cd:99}; }); o.puddles.clear(); };
 const put=(e,x,y,sp)=>{ e.sp=sp||e.sp; e.gx=x; e.gy=y; occ[y*o.W+x]=e.id; };
 const [me,a,bb,c,dd]=E; const pos=e=>[e.gx,e.gy];
 // 고양이 펀치
 reset(); E.slice(5).forEach((e,i)=>put(e,20,i+1)); put(me,5,5,'cat'); me.fx=1; me.fy=0; put(a,6,5); o.skillA(me); console.log('cat punch: a', pos(a), 'stun', a.stun);
 // 하악질
 reset(); E.slice(5).forEach((e,i)=>put(e,20,i+1)); put(me,5,5,'cat'); me.fx=0; me.fy=-1; put(a,5,3); put(bb,4,4); put(c,6,2); o.skillB(me); for(let i=0;i<20;i++) o.step(0.05); console.log('hiss bans', a.spitBan>0, bb.spitBan>0, c.spitBan>0);
 // 뱁새 날개
 reset(); E.slice(5).forEach((e,i)=>put(e,20,i+1)); put(me,5,5,'bird'); me.fx=0; me.fy=-1; put(a,4,5); put(bb,6,5); o.skillA(me); console.log('wing: a', pos(a), 'b', pos(bb));
 // 비숑 오줌 + 미끄러짐
 reset(); E.slice(5).forEach((e,i)=>put(e,20,i+1)); put(me,5,5,'bichon'); me.fx=1; me.fy=0; o.skillA(me); console.log('pee puddles', [...o.puddles.keys()].map(k=>[k%o.W,Math.floor(k/o.W)]));
 put(a,4,7); a.moveCd=0; o.tryMove(a,0,-1); console.log('a stepped to', pos(a), '(expect 4,6)'); o.tryMove(a,0,-1); console.log('a after puddle', pos(a), '(expect slid to 4,4)');
 // 도마뱀 올라타기
 reset(); E.slice(5).forEach((e,i)=>put(e,20,i+1)); put(me,5,5,'lizard'); me.fx=1; me.fy=0; put(a,6,5,'alpaca'); o.skillA(me); console.log('ride', me.ride===a.id, 'occ at me cell', occ[5*o.W+5]);
 o.tryMove(a,1,0); o.step(0.05); console.log('rider follows', pos(me), pos(a)); for(let i=0;i<65;i++) o.step(0.05); console.log('after 3s ride', me.ride, pos(me), 'kickCd', me.kickCd.toFixed(1));
 // 두더지
 reset(); E.slice(5).forEach((e,i)=>put(e,20,i+1)); put(me,5,5,'mole'); me.fx=1; me.fy=0; put(a,6,5); put(bb,7,5); o.skillA(me); console.log('under', me.under>0, 'occ', occ[5*o.W+5]);
 me.moveCd=0; o.tryMove(me,1,0); console.log('moved under onto', pos(me)); o.skillB(me); console.log('emerged', me.under, pos(me), 'dir', me.fx, me.fy, 'jump', !!me.jump, 'alive', me.alive);
 console.log('errs', errs);
})();`);
