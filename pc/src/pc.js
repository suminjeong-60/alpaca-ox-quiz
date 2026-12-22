// PC(Electron) 전용: 창 모드·전체화면 상태, Esc 메뉴, 게임 종료 버튼. 로비 배치는 desk.js, 상점·환경설정은 game.js가 해요.
(() => {
  const D = window.aoxDesktop; if (!D) return;
  const $ = id => document.getElementById(id);
  document.documentElement.classList.add('pc');
  const css = document.createElement('style');
  css.textContent = `#pcMenu{position:fixed;inset:0;z-index:200;display:grid;place-items:center;background:rgba(30,24,50,.45)}
#pcMenu .box{width:min(360px,90vw);background:var(--card,#fffdf8);border-radius:20px;padding:20px;display:grid;gap:10px;box-shadow:0 10px 40px rgba(0,0,0,.3);text-align:center}
#pcMenu h2{margin:0 0 4px;font-size:28px}#pcMenu small{color:#6b6480}`;
  document.head.appendChild(css);
  const setFull = on => { window.__aoxFull = on; const b = $('fsBtn2'); if (b) b.textContent = on ? '창 모드' : '전체화면'; const c = $('pcFs'); if (c) c.textContent = on ? '창 모드로 하기' : '전체화면으로 하기'; window.dispatchEvent(new Event('aoxscreen')); };
  D.onFullscreen(setFull); D.isFullscreen().then(setFull);
  window.addEventListener('load', () => setTimeout(() => {
    const b = $('fsBtn2'); if (b) b.onclick = ev => { ev.preventDefault(); D.toggleFullscreen(); };
    const q = document.createElement('button'); q.id = 'pcQuit'; q.textContent = '게임 종료'; q.onclick = () => D.quit();
    if (window.aoxDesk) window.aoxDesk.topR.appendChild(q);
    setFull(!!window.__aoxFull);
  }, 0));
  const menu = () => $('pcMenu');
  function closeMenu() { const m = menu(); if (m) m.remove(); }
  function openMenu() {
    if (menu()) { closeMenu(); return; }
    const m = document.createElement('div'); m.id = 'pcMenu';
    m.innerHTML = `<div class="box" role="dialog" aria-label="메뉴"><h2 class="jua">메뉴</h2>
      <button id="pcResume" class="main">계속하기</button><button id="pcSet">환경설정</button><button id="pcFs"></button><button id="pcSite">게임 웹사이트 열기</button>
      <button id="pcExit" style="background:#ffe3e3">게임 종료</button></div>`;
    document.body.appendChild(m);
    $('pcResume').onclick = closeMenu; $('pcFs').onclick = () => D.toggleFullscreen();
    $('pcSet').onclick = () => { closeMenu(); if (window.aoxUi) window.aoxUi.openSettings(); };
    $('pcSite').onclick = () => D.openSite(); $('pcExit').onclick = () => D.quit();
    m.addEventListener('click', ev => { if (ev.target === m) closeMenu(); });
    setFull(!!window.__aoxFull); $('pcResume').focus();
  }
  window.aoxPc = { openMenu, closeMenu };
  window.addEventListener('keydown', ev => {
    if (ev.key === 'Escape') {
      const t = ev.target; if (t && t.tagName === 'INPUT') { t.blur(); return; }
      ev.preventDefault();
      const open = ['mShop', 'mSet'].map($).find(x => x && !x.classList.contains('hide'));
      if (open && !menu()) { open.classList.add('hide'); return; }
      openMenu(); return;
    }
    if (menu() && ev.key !== 'Tab' && ev.key !== 'Enter' && ev.key !== ' ') ev.stopImmediatePropagation(); // 메뉴가 열려 있으면 게임 키 막기
  }, true);
})();
