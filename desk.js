// 넓은 화면(PC·노트북) 로비: 위쪽 메뉴 줄, 가운데 캐릭터, 왼쪽 시작 버튼과 패널, 오른쪽 친구 목록
// 휴대폰·태블릿(손가락 화면)은 예전처럼 세로 패널이에요. 게임은 id로 요소를 찾아서 옮겨도 그대로 동작해요.
(() => {
  const PC = !!window.aoxDesktop;
  const wide = matchMedia('(min-width: 1000px) and (min-height: 560px) and (pointer: fine)').matches;
  if (!PC && !wide) return;
  const $ = id => document.getElementById(id), L = $('lobby'); if (!L) return;
  document.documentElement.classList.add('desk');
  const el = (tag, attrs = {}) => { const e = document.createElement(tag); for (const k in attrs) e.setAttribute(k, attrs[k]); return e; };
  const TABS = [['play', '플레이'], ['char', '캐릭터'], ['rank', '랭킹'], ['rules', '규칙']];
  const top = el('div', { id: 'dkTop' }), tabs = el('nav', { id: 'dkTabs', 'aria-label': '로비 메뉴' }), topR = el('div', { id: 'dkTopR' });
  const left = el('div', { id: 'dkLeft' }), panel = el('div', { id: 'dkPanel' }), bwrap = el('div', { id: 'dkBottomWrap' }), bottom = el('div', { id: 'dkBottom' });
  const sec = {}; for (const [t] of TABS) { sec[t] = el('section', { 'data-t': t }); panel.appendChild(sec[t]); }
  let cur = 'char';
  for (const k of [...L.children]) {
    const txt = (k.textContent || '').trim();
    if (k.tagName === 'H1') { top.appendChild(k); continue; }
    if (k.classList.contains('sub') || k.id === 'fsBtn' || k.id === 'fsNote') { k.classList.add('dkHide'); continue; }
    if (k.id === 'lobBtns') { topR.appendChild(k); continue; }
    if (k.id === 'nm' || k.id === 'lvBox') { bottom.appendChild(k); continue; }
    if (k.id === 'vMain') cur = 'play';
    else if (k.id === 'rankH') cur = 'rank';
    else if (k.tagName === 'H3' && txt === '규칙') cur = 'rules';
    sec[cur].appendChild(k);
  }
  function showTab(t) {
    for (const b of tabs.children) b.classList.toggle('on', b.dataset.t === t);
    for (const s of panel.children) s.classList.toggle('on', s.dataset.t === t);
    panel.scrollTop = 0;
  }
  for (const [t, n] of TABS) { const b = el('button', { 'data-t': t }); b.textContent = n; b.onclick = () => showTab(t); tabs.appendChild(b); }
  top.append(tabs, topR); left.appendChild(panel); bwrap.appendChild(bottom);
  L.append(top, left, bwrap);
  // 방에 들어가면(방 만들기·코드·초대 수락) 플레이 탭으로
  const vr = $('vRoom'); if (vr) new MutationObserver(() => { if (!vr.classList.contains('hide')) showTab('play'); }).observe(vr, { attributes: true, attributeFilter: ['class'] });
  showTab('play');
  window.aoxDesk = { showTab, topR };
})();
