// PC 버전 전용: 로비 배치(위 메뉴 줄 + 왼쪽 패널 + 가운데 캐릭터), 이모지 단축키 설정, 전체화면, Esc 메뉴
(() => {
  const D = window.aoxDesktop; if (!D) return;
  const $ = id => document.getElementById(id);
  const el = (tag, attrs = {}, html = '') => { const e = document.createElement(tag); for (const k in attrs) e.setAttribute(k, attrs[k]); if (html) e.innerHTML = html; return e; };
  document.documentElement.classList.add('pc');
  let full = false;
  const label = () => {
    const a = $('fsBtn'), b = $('fsBtn2'), c = $('pcFs');
    if (a) a.textContent = full ? '창 모드로 하기 (F11)' : '전체화면으로 하기 (F11)';
    if (b) b.textContent = full ? '창 모드' : '전체화면';
    if (c) c.textContent = full ? '창 모드로 하기' : '전체화면으로 하기';
  };
  D.onFullscreen(on => { full = on; label(); });
  D.isFullscreen().then(on => { full = on; label(); });
  document.addEventListener('fullscreenchange', () => setTimeout(label, 0));

  const TABS = [['play', '플레이'], ['char', '캐릭터'], ['closet', '옷장'], ['rank', '랭킹'], ['rules', '규칙'], ['set', '설정']];
  let tab = 'play';
  function showTab(t) {
    tab = t;
    for (const b of document.querySelectorAll('#pcTabs button')) b.classList.toggle('on', b.dataset.t === t);
    for (const s of document.querySelectorAll('#pcPanel section')) s.classList.toggle('on', s.dataset.t === t);
    const p = $('pcPanel'); if (p) p.scrollTop = 0;
  }

  // 원래 로비(세로 한 줄)의 요소들을 탭별로 옮겨요. 게임은 id로 찾기 때문에 옮겨도 그대로 동작해요.
  function layoutLobby() {
    const L = $('lobby'); if (!L || $('pcTop')) return;
    const kids = [...L.children];
    const top = el('div', { id: 'pcTop' }), tabs = el('nav', { id: 'pcTabs', 'aria-label': '로비 메뉴' }), topR = el('div', { id: 'pcTopR' });
    const left = el('div', { id: 'pcLeft' }), panel = el('div', { id: 'pcPanel' });
    const sec = {}; for (const [t] of TABS) { sec[t] = el('section', { 'data-t': t }); panel.appendChild(sec[t]); }
    const bottom = el('div', { id: 'pcBottom' }), bwrap = el('div', { id: 'pcBottomWrap' });
    let cur = 'char';
    for (const k of kids) {
      const txt = (k.textContent || '').trim();
      if (k.tagName === 'H1') { top.appendChild(k); continue; }
      if (k.classList.contains('sub')) continue;
      if (k.id === 'fsBtn' || k.id === 'fsNote') { sec.set.appendChild(k); continue; }
      if (k.id === 'nm' || k.id === 'lvBox') { bottom.appendChild(k); continue; }
      if (k.tagName === 'H3' && txt === '내 캐릭터') { cur = 'char'; }
      else if (k.tagName === 'H3' && txt.startsWith('색깔')) cur = 'closet';
      else if (k.id === 'vMain') cur = 'play';
      else if (k.id === 'rankH') cur = 'rank';
      else if (k.tagName === 'H3' && txt === '규칙') cur = 'rules';
      sec[cur].appendChild(k);
    }
    for (const [t, n] of TABS) { const b = el('button', { 'data-t': t }); b.textContent = n; b.onclick = () => showTab(t); tabs.appendChild(b); }
    const q = el('button', { id: 'pcTopQuit' }); q.textContent = '게임 종료'; q.onclick = () => D.quit();
    const m = el('button', { id: 'pcTopMenu' }); m.textContent = '메뉴 (Esc)'; m.onclick = openMenu;
    topR.append(m, q); top.append(tabs, topR);
    // 설정 탭: 조작키 + 이모지 단축키 + 화면
    sec.set.insertAdjacentHTML('afterbegin', `<h3>조작키</h3><table class="pcKeys"><tbody>
      <tr><td>이동</td><td><kbd>←</kbd> <kbd>↑</kbd> <kbd>↓</kbd> <kbd>→</kbd></td></tr>
      <tr><td>방향만 바꾸기</td><td><kbd>Shift</kbd> + 방향키</td></tr>
      <tr><td>점프</td><td><kbd>Q</kbd></td></tr><tr><td>기술 2 (알파카: 침뱉기)</td><td><kbd>W</kbd></td></tr>
      <tr><td>기술 1 (알파카: 뒷발차기)</td><td><kbd>E</kbd> 또는 <kbd>스페이스</kbd></td></tr><tr><td>뒤로 돌기</td><td><kbd>R</kbd></td></tr>
      <tr><td>이모지</td><td><kbd>1</kbd>~<kbd>5</kbd></td></tr><tr><td>메뉴 · 전체화면</td><td><kbd>Esc</kbd> · <kbd>F11</kbd></td></tr></tbody></table>
      <h3>이모지 단축키</h3><div id="pcEmo"><p class="cash">숫자 칸을 고른 다음 아래에서 이모지를 누르세요.</p><div class="slots"></div><div class="all"></div></div><h3>화면</h3>`);
    const pq = el('button', { id: 'pcQuit' }); pq.textContent = '게임 종료'; pq.style.cssText = 'width:100%;margin-top:6px;background:#ffe3e3'; pq.onclick = () => D.quit(); sec.set.appendChild(pq);
    left.appendChild(panel); bwrap.appendChild(bottom);
    L.append(top, left, bwrap);
    const ver = [...sec.play.querySelectorAll('p')].find(p => /^버전/.test(p.textContent.trim())); if (ver) ver.textContent += ' · PC';
    // 방에 들어가면(방 만들기·코드·초대) 플레이 탭으로
    const vr = $('vRoom'); if (vr) new MutationObserver(() => { if (!vr.classList.contains('hide')) showTab('play'); }).observe(vr, { attributes: true, attributeFilter: ['class'] });
    showTab('play');
  }

  let emoSlot = 0;
  function renderEmo() {
    const E = window.aoxEmo, box = $('pcEmo'); if (!E || !box) return;
    const s = E.slots();
    box.querySelector('.slots').innerHTML = s.map((k, i) => { const x = E.list.find(y => y.k === k); return `<button data-i="${i}" class="${i === emoSlot ? 'on' : ''}" aria-label="${i + 1}번 ${x ? x.n : ''}">${x ? x.e : '?'}<small>${i + 1}</small></button>`; }).join('');
    box.querySelector('.all').innerHTML = E.list.map(x => `<button data-k="${x.k}" class="${s[emoSlot] === x.k ? 'on' : ''}" title="${x.n}" aria-label="${x.n}">${x.e}</button>`).join('');
    box.querySelectorAll('.slots button').forEach(b => b.onclick = () => { emoSlot = +b.dataset.i; renderEmo(); });
    box.querySelectorAll('.all button').forEach(b => b.onclick = () => { E.set(emoSlot, +b.dataset.k); emoSlot = (emoSlot + 1) % 5; renderEmo(); });
  }

  const hook = () => {
    layoutLobby();
    for (const id of ['fsBtn', 'fsBtn2']) { const b = $(id); if (b) b.onclick = ev => { ev.preventDefault(); D.toggleFullscreen(); }; }
    renderEmo(); label();
  };
  window.addEventListener('load', () => setTimeout(hook, 0));

  const menu = () => $('pcMenu');
  function openMenu() {
    if (menu()) { closeMenu(); return; }
    const m = el('div', { id: 'pcMenu' }, `<div class="box" role="dialog" aria-label="메뉴"><h2 class="jua">메뉴</h2>
      <button id="pcResume" class="main">계속하기</button><button id="pcFs"></button><button id="pcSite">게임 웹사이트 열기</button>
      <button id="pcExit" style="background:#ffe3e3">게임 종료</button>
      <small>친구 방 초대 링크는 게임 웹사이트 주소로 보내져요. 친구는 웹이나 PC 어느 쪽으로도 들어올 수 있어요.</small></div>`);
    document.body.appendChild(m);
    $('pcResume').onclick = closeMenu; $('pcFs').onclick = () => D.toggleFullscreen();
    $('pcSite').onclick = () => D.openSite(); $('pcExit').onclick = () => D.quit();
    m.addEventListener('click', ev => { if (ev.target === m) closeMenu(); });
    label(); $('pcResume').focus();
  }
  function closeMenu() { const m = menu(); if (m) m.remove(); }
  window.aoxPc = { openMenu, closeMenu, showTab };
  window.addEventListener('keydown', ev => {
    if (ev.key === 'Escape') { const t = ev.target; if (t && t.tagName === 'INPUT') { t.blur(); return; } ev.preventDefault(); openMenu(); return; }
    if (menu() && ev.key !== 'Tab' && ev.key !== 'Enter' && ev.key !== ' ') ev.stopImmediatePropagation(); // 메뉴가 열려 있으면 게임 키 막기
  }, true);
})();
