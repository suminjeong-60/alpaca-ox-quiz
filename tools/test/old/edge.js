const { JSDOM } = require('jsdom');
const fs = require('fs');
const G = (require('path').resolve(__dirname, '../../..') + '/');
let html = fs.readFileSync(G + 'index.html', 'utf8').replace(/<script src="https:[^"]+"><\/script>/g, '').replace('<script src="game.js"></script>', '');
const dom = new JSDOM(html, { runScripts: 'outside-only', pretendToBeVisual: true, url: 'https://example.test/' });
const w = dom.window, d = w.document;
const errs = [];
w.addEventListener('error', e => errs.push(e.message));
w.requestAnimationFrame = () => 0;
w.matchMedia = q => ({ matches: true }); w.HTMLElement.prototype.setPointerCapture=function(){}; w.HTMLElement.prototype.getBoundingClientRect=function(){return {left:0,top:500,width:150,height:150}};
const ctx = new Proxy({}, { get: (t, k) => k === 'measureText' ? () => ({ width: 10 }) : (typeof k === 'string' ? (t[k] ?? (() => {})) : undefined), set: (t, k, v) => (t[k] = v, true) });
w.HTMLCanvasElement.prototype.getContext = function () { return ctx; };
const Q = JSON.parse(fs.readFileSync(G + 'questions.json', 'utf8'));
w.fetch = async () => ({ json: async () => Q });
w.eval(fs.readFileSync(require.resolve('three/build/three.min.js'), 'utf8'));
w.eval(`THREE.WebGLRenderer = class { constructor(){ } setPixelRatio(){} setSize(){} render(){} };`);
w.eval(fs.readFileSync(G + 'game.js', 'utf8'));
const ox = () => w.__ox;
function check(tag) {
  const o = ox(), occ = o.occ(), seen = new Map();
  let cells = 0;
  for (const e of o.ents) {
    if (!e.alive || e.ghost || e.under || e.ride >= 0) continue;
    for (let i = 0; i < e.size; i++) for (let j = 0; j < e.size; j++) {
      const x = e.gx + i, y = e.gy + j;
      if (x < 0 || y < 0 || x >= o.W || y >= o.H) throw new Error(tag + ' out of bounds ' + e.name);
      if (occ[y * o.W + x] !== e.id) { const oo = o.ents[occ[y * o.W + x]]; throw new Error(`${tag} occ mismatch ${e.name}(${e.sp}) at ${x},${y} -> ${occ[y * o.W + x]} ${oo ? oo.name + "(" + oo.sp + ") under=" + oo.under + " ride=" + oo.ride + " g=" + oo.gx + "," + oo.gy + " alive=" + oo.alive : ""}`); }
      cells++;
    }
  }
  let n = 0; for (const v of occ) if (v >= 0) n++;
  if (n !== cells) { const bad = []; occ.forEach((v, i) => { if (v >= 0) { const q = o.ents[v]; if (!q.alive || q.ghost || q.under || q.ride >= 0) bad.push(q.name + "(" + q.sp + ") alive=" + q.alive + " under=" + q.under + " ride=" + q.ride + " ghost=" + q.ghost + " at " + (i % o.W) + "," + Math.floor(i / o.W) + " g=" + q.gx + "," + q.gy); } }); throw new Error(`${tag} occ count ${n} vs ${cells} ${bad.join(" | ")}`); }
}
(async () => {
  await new Promise(r => setTimeout(r, 50));
  { const joy=d.getElementById('joy'); console.log('joy hidden?', joy.classList.contains('hide'), 'pad gone', !d.getElementById('pad'));
    const E=(t,x,y)=>{const ev=new w.MouseEvent(t,{clientX:x,clientY:y,bubbles:true}); Object.defineProperty(ev,'pointerId',{value:1}); joy.dispatchEvent(ev);};
    E('pointerdown',75,575); E('pointermove',95,578); console.log('light push knob color', d.getElementById('knob').style.background); E('pointermove',140,580); console.log('knob', d.getElementById('knob').style.transform); E('pointerup',140,580); console.log('knob after', d.getElementById('knob').style.transform); }
  const stats = { games: 0, rounds: 0, kicks: 0, cardsUsed: {}, meFirst: 0, judgeOK: 0 };
  const TYPES = ['ghost', 'fast', 'ice', 'cat', 'shield', 'all', 'send', 'fling', 'leash', 'big', 'blank'];
  for (let g = 0; g < 1; g++) {
    { const b = d.getElementById('bots'); b.value = String([0, 5, 99][g]); b.dispatchEvent(new w.Event('input')); console.log('start label', d.getElementById('start').textContent); }
    d.getElementById('start').click(); console.log('ents', ox().ents.length);
    if (ox().phase !== 'intro') throw new Error('no intro');
    stats.games++;
    let lastRound = 0, guard = 0, forced = 0, lastPhase = '';
    const smart = g % 3 !== 2; // 짝수 판: 내가 정답으로 이동
    while (ox().phase !== 'result' && guard++ < 200000) {
      const o = ox(), me = o.me;
      // 판이 시작될 때 카드 종류를 강제로 돌려가며 시험
      if (o.phase === 'pick' && o.pending && o.roundFirst && !o.roundFirst.isPlayer && lastPhase !== 'pick') {
        const type = TYPES[forced++ % TYPES.length];
        const others = o.ents.filter(e => e.alive && e !== o.roundFirst);
        const tgt = type === 'cat' ? null : (type === 'send' || type === 'leash') ? (Math.random() < 0.5 ? me.alive ? me : others[0] : others[0]) : null;
        o.setPending({ holder: o.roundFirst.id, type, target: type === 'cat' ? 1 : tgt ? tgt.id : null });
        stats.cardsUsed[type] = (stats.cardsUsed[type] || 0) + 1;
      }
      // 내가 1등이면 카드 모달을 눌러 본다
      if (o.phase === 'pick') await new Promise(r => setTimeout(r, 20));
      const mc = d.getElementById('mCard');
      if (!mc.classList.contains('hide')) { const b = d.querySelector('#cards button'); if (b && !b.classList.contains('open')) { b.click(); stats.meFirst++; } }
      const mt = d.getElementById('mTgt');
      if (!mt.classList.contains('hide')) { const b = d.querySelector('#tgt button'); b && b.click(); }
      if (o.phase === 'answer' && me.alive && smart) {
        const q = o.Q[o.round - 1];
        if (me.region !== q.a && me.moveCd <= 0) {
          const tx = q.a === 'O' ? 5 : 18, ty = 7;
          const dx = Math.sign(tx - me.gx), dy = Math.sign(ty - me.gy);
          if (!(dx && o.tryMove(me, dx, 0)) && !(dy && o.tryMove(me, 0, dy))) o.tryMove(me, 0, Math.random() < .5 ? 1 : -1);
          me.moveCd = 0.12;
        }
        if (Math.random() < 0.02) { const before = me.kickCd; o.kick(me); if (me.kickCd > before) stats.kicks++; }
        if (Math.random() < 0.02) w.dispatchEvent(new w.KeyboardEvent('keydown',{key:'j'}));
      }
      // 판정 직후: 살아남은 알파카는 모두 정답 칸에 있어야 한다 (무적·전체 생존 예외)
      if (o.phase === 'judge' && o.judgeStage === 2 && lastPhase !== 'judged') {
        const q = o.Q[o.round - 1];
        const bad = o.ents.filter(e => e.alive && e.region !== q.a && !o.roundFx.all);
        // 무적으로 산 경우는 shield가 소비된 뒤라 확인 불가 → 수만 기록
        if (bad.length > 3) throw new Error('judge: many alive in wrong region ' + bad.length);
        stats.judgeOK++; lastPhase = 'judged';
      }
      if (o.phase !== 'judge' && lastPhase === 'judged') lastPhase = '';
      if (o.phase === 'pick') lastPhase = 'pick'; else if (lastPhase === 'pick') lastPhase = '';
      if (o.phase === 'answer') {
        for (const e of o.ents) { if (e.alive && e.size === 3) stats.sawBig = (stats.sawBig||0)+1; if (e.alive && e.leashBy >= 0) { const h = o.ents[e.leashBy]; stats.leashDist = Math.max(stats.leashDist||0, Math.max(Math.abs(h.gx-e.gx), Math.abs(h.gy-e.gy))); stats.sawLeash=(stats.sawLeash||0)+1; } if (e.shield) stats.sawShield=(stats.sawShield||0)+1; }
      }
      if (o.phase === 'judge') for (const e of o.ents) if (e.fly) stats.sawFly = (stats.sawFly||0)+1;
      if (o.phase==='answer') for (const e of o.ents) { if (e.alive && e.spitBan>0) stats.banned=(stats.banned||0)+1; if (e.alive && e.spitBan>0 && e.kickCd>0.99 && e.kickT>0.34) stats.kickWhileBanned=(stats.kickWhileBanned||0)+1; }
      if (o.phase==='answer' && o.round>1) { const gold=o.ents.filter(e=>e.mesh.mat.color.getHexString()==='ffc928'); stats.goldMax=Math.max(stats.goldMax||0,gold.length); if(gold.length) stats.goldSeen=(stats.goldSeen||0)+1; }
      if (o.phase === 'read' && o.pt < 0.05 && o.Q[o.round-1].cat === '수도') stats.capRounds = (stats.capRounds||0)+1;
      if (o.phase === 'read' && o.round === 3 && me.alive && !me.iceTried) { me.iceTried = true; me.ice = true; d.getElementById('iceBtn').classList.remove('hide'); d.getElementById('iceBtn').click(); const bt = d.querySelector('#tgt button'); if (bt) { bt.click(); stats.meIce = o.ents.filter(e => e.frozen).length; } }
      if (o.phase === 'answer') { const fr = o.ents.filter(e => e.frozen && e.alive); stats.frozenSeen = Math.max(stats.frozenSeen||0, fr.length); for (const e of fr) { const k = e.gx+','+e.gy; if (e.frzPos && e.frzPos !== k && e.frzR === o.round) stats.frozenMoved = (stats.frozenMoved||0)+1; e.frzPos = k; e.frzR = o.round; } }
      if (o.phase === 'answer' && o.round === 2 && me.alive && !me.edgeTest) { me.edgeTest = true; const occ = o.occ(); occ[me.gy*o.W+me.gx] = -1; me.gx = 0; me.gy = 0; occ[0] = me.id; me.fx = -1; me.fy = 0; w.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'l' })); console.log('edge jump -> alive', me.alive, 'outRound', me.outRound, 'banner', d.getElementById('banner').textContent); }
      if (false) { const before = me.jc || 0; w.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'l' })); if ((me.jc||0) > before) stats.meJumps = (stats.meJumps||0)+1; }
      if (o.phase === 'answer') { for (const e of o.ents) { if (e.ghost) stats.ghost = (stats.ghost||0)+1; if (e.fast) stats.fast = (stats.fast||0)+1; if (e.jump) stats.jumpAnim = (stats.jumpAnim||0)+1; } }
      o.step(1 / 30);
      check(`g${g} r${o.round} ${o.phase}`);
      if (o.round !== lastRound) { lastRound = o.round; stats.rounds++; }
      // 모달 타이머(실시간)를 기다리지 않도록 잠깐 양보
      if (guard % 300 === 0) await new Promise(r => setTimeout(r, 0));
      if (!smart && !me.alive && o.phase === 'answer' && o.round < 18 && Math.random() < 0.002) { d.getElementById('quit').click(); }
    }
    const res = d.getElementById('res').textContent;
    console.log(`game ${g}: rounds=${ox().round} alive=${ox().ents.filter(e => e.alive).length} meAlive=${ox().me.alive} meScore=${ox().me.score} | ${res.slice(0, 80)}`);
    d.getElementById('toLobby').click();
    if (ox().phase !== 'lobby') throw new Error('not back to lobby');
    // 대기실 기능: 색, 모자 사기
    d.querySelector('#sw button').click();
    d.querySelector('#hats button[data-h="crown"]').click();
  }
  const st = JSON.parse(w.localStorage.getItem('alpacaOX.v1'));
  console.log('stats', JSON.stringify(stats));
  console.log('profile', JSON.stringify(st.profile), 'games', st.games, 'me pts', st.rank['@me']);
  console.log('rank text', d.getElementById('rank').textContent.slice(0, 160));
  console.log('errors', errs);
  process.exit(0);
})().catch(e => { console.error('FAIL', e.stack || e); console.log('errors', errs); process.exit(1); });
