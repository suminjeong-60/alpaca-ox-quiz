// 알파카 모험(솔플 RPG) 계정 저장 · 코인 지갑(12-28 jeong "서버에 더해줘")
// 새 길(/api/rpg…)과 새 표(rpg)만 더해요. 지갑은 퀴즈와 같은 users.coins 하나예요.
// 금액은 폰이 아니라 여기 표에서 정해요. 노가다 코인(몬스터·팔기·다시 깨기)은 하루 600까지, 퀘스트·첫 클리어·의뢰판은 한 번씩만(claims 표).
import { kstDay } from './quests.js';

export const RPG = {
  REGS: ['beach', 'cyber', 'jungle', 'desert', 'sea', 'cave', 'gate'],
  DAY_CAP: 600,          // 하루 노가다 코인
  GRIND_MAX_CALL: 300,   // 한 번에 받을 수 있는 노가다 코인(상점에서 한꺼번에 팔 때)
  QUEST: [30, 40, 50],   // 지역마다 퀘스트 1·2·3
  FIRST: 100,            // 지역 처음 깨기
  BOARD: 30, BOARD_MAX: 3, // 의뢰판(하루 3번)
  POT_PRICE: 30, REVIVE: 100, POT_DROP_DAY: 40, POT_MAX: 99,
  IMPORT_MAX_COINS: 3000, IMPORT_MAX_POTS: 20, IMPORT_MAX_ITEMS: 12,
  DATA_MAX: 16000,       // 진행 기록 한 줄 크기(글자)
  REWARD: { beach: 'g:clear:wavetie', cyber: 'g:clear:neonshades', jungle: 'g:clear:leafglasses', desert: 'g:clear:pharaohcap', sea: 'g:clear:captainhat', cave: 'g:clear:crystalshades', gate: 'char:penguin' }, // 12-28 저녁: 그림대로 만든 액세서리(전에 준 임시 소품은 그대로)
  ITEMS: new Set(['g:clear:wavetie', 'g:clear:neonshades', 'g:clear:leafglasses', 'g:clear:pharaohcap', 'g:clear:captainhat', 'g:clear:crystalshades', "g:beach:tiara","g:beach:glasses","g:beach:lei","g:beach:shellhat","hm8","hw3","hw8","hw12","hm4","hw4","gm9","gm13","gw4","tb4","g:cyber:vr","g:cyber:headset","g:cyber:tie","g:cyber:pack","gm11","gw18","gw16","gw17","gw13","hm9","hw2","hw10","tb13","tb5","g:jungle:safari","g:jungle:vineglass","g:jungle:lei","g:jungle:banana","hm2","hm6","hm7","hw14","hw1","gm6","gw5","tb3","tb8","tb10","g:desert:nemes","g:desert:goggles","g:desert:scarf","g:desert:scarab","g:desert:straw","hm15","hw11","hm3","gm1","gw6","gw2","gw15","tb2","tb12","tb6","g:sea:coraltiara","g:sea:divehelm","g:sea:goggle","g:sea:pearls","hw15","hm1","hw9","hm11","gw11","gm3","gw1","tb7","tb11","tb14","g:crystal:miner","g:crystal:gemglass","g:crystal:gemneck","g:crystal:mushcap","hm5","hw5","hm13","hw13","hw6","gm4","gw12","gm7","tb15","tb1","g:palace:gat","g:palace:roundglass","g:palace:norigae","g:palace:crown","hm14","hm10","hw7","gm2","gm5","gw3","gw7","gm8","gw10","tb9"]),
};
const OWN_KEYS = ['coins', 'pots', 'items', 'giftPen', 'gift', 'day', 'dayCoins']; // 서버가 정하는 것(폰이 보낸 값은 안 써요)
class RpgErr extends Error { constructor(code, msg, status) { super(msg); this.code = code; this.status = status || 400; } }
const bad = (c, m, s) => { throw new RpgErr(c, m, s); };
export { RpgErr };

export function rpgMigrate(sql) {
  sql.exec(`CREATE TABLE IF NOT EXISTS rpg(uid INTEGER PRIMARY KEY, data TEXT NOT NULL, own TEXT NOT NULL, ver INTEGER NOT NULL DEFAULT 0, imported INTEGER NOT NULL DEFAULT 0, day TEXT NOT NULL DEFAULT '', earned INTEGER NOT NULL DEFAULT 0, pdrop INTEGER NOT NULL DEFAULT 0, at INTEGER NOT NULL)`);
  // 계정을 지우면(탈퇴·오래 안 들어온 계정 정리) 모험 기록도 같이 지워요. users 표와 지우는 코드는 그대로 두고 새 표에만 걸어요
  sql.exec(`CREATE TRIGGER IF NOT EXISTS rpg_user_gone AFTER DELETE ON users BEGIN DELETE FROM rpg WHERE uid = OLD.id; END`);
}

const now = () => Math.floor(Date.now() / 1000);
const regAt = r => RPG.REGS.indexOf(r);
function cleanData(d) { // 진행 기록: 객체만, 서버가 정하는 칸은 빼고, 크기 제한
  if (!d || typeof d !== 'object' || Array.isArray(d)) return {};
  const o = {}; for (const k of Object.keys(d)) if (!OWN_KEYS.includes(k) && /^[A-Za-z][A-Za-z0-9_]{0,23}$/.test(k)) o[k] = d[k];
  const s = JSON.stringify(o); if (s.length > RPG.DATA_MAX) bad('big', '모험 기록이 너무 커요');
  return JSON.parse(s);
}
const regVal = (d, r, k) => d && (d.reg === r ? d[k] : d.rs && d.rs[r] ? d.rs[r][k] : 0); // 지금 지역은 바로, 다른 지역은 rs 안에
const own0 = () => ({ pots: { hp: 2, mp: 2 }, items: [], giftPen: 0, gift: 0 });

export class RpgStore {
  constructor(acct) { this.a = acct; }
  row(u) {
    let r = this.a.one('SELECT * FROM rpg WHERE uid = ?', u.id);
    if (!r) { this.a.sql.exec('INSERT INTO rpg(uid, data, own, at) VALUES(?, ?, ?, ?)', u.id, '{}', JSON.stringify(own0()), now()); r = this.a.one('SELECT * FROM rpg WHERE uid = ?', u.id); }
    const day = kstDay(now()); if (r.day !== day) { this.a.sql.exec('UPDATE rpg SET day = ?, earned = 0, pdrop = 0 WHERE uid = ?', day, u.id); r.day = day; r.earned = 0; r.pdrop = 0; }
    return r;
  }
  view(u, r) {
    r = r || this.row(u); const c = this.a.one('SELECT coins FROM users WHERE id = ?', u.id).coins;
    return { coins: c, data: JSON.parse(r.data), own: JSON.parse(r.own), ver: r.ver, imported: r.imported, earned: r.earned, cap: RPG.DAY_CAP, pdrop: r.pdrop };
  }
  claim(u, k, coins) { // 한 번만 받는 보상: 처음이면 true
    const w = this.a.sql.exec('INSERT OR IGNORE INTO claims(uid, k, coins, at) VALUES(?, ?, ?, ?)', u.id, k, coins, now());
    return !!w.rowsWritten;
  }
  has(u, k) { return !!this.a.one('SELECT 1 AS x FROM claims WHERE uid = ? AND k = ?', u.id, k); }
  addCoins(u, n) { if (n > 0) this.a.sql.exec('UPDATE users SET coins = coins + ? WHERE id = ?', n, u.id); }

  route(m, p, b, u) {
    const S = this.a.sql, tx = f => this.a.ctx.storage.transactionSync(f);
    if (m === 'GET' && p === 'rpg') return this.view(u);
    this.a.limit('rpg:' + u.id, 120, 60); // 1분에 120번까지
    if (m === 'POST' && p === 'rpg/import') { // 폰 기록 옮기기(계정마다 한 번)
      let out;
      tx(() => {
        const r = this.row(u); if (r.imported) bad('imported', '모험 기록은 이미 옮겼어요', 409);
        const d = cleanData(b.data), coins = Math.max(0, Math.min(RPG.IMPORT_MAX_COINS, Math.floor(+b.coins || 0)));
        const o = own0(), bp = b.pots && typeof b.pots === 'object' ? b.pots : {};
        for (const k of ['hp', 'mp']) o.pots[k] = Math.max(0, Math.min(RPG.IMPORT_MAX_POTS, Math.floor(+bp[k] || 0)));
        const cleared = RPG.REGS.filter(g => regVal(d, g, 'caveClear'));
        o.items = [...new Set(Array.isArray(b.items) ? b.items.map(String) : [])].filter(i => RPG.ITEMS.has(i)).slice(0, Math.min(RPG.IMPORT_MAX_ITEMS, cleared.length + 2));
        o.giftPen = cleared.includes('gate') && b.giftPen ? 1 : 0; o.gift = d.allClear && b.gift ? 1 : 0;
        for (const g of cleared) this.claim(u, 'r:f:' + g, 0); // 이미 깬 지역의 첫 보상·퀘스트는 다시 못 받게
        for (const g of RPG.REGS) { const qi = Math.max(0, Math.min(3, Math.floor(+regVal(d, g, 'qi') || 0))); for (let i = 0; i < qi; i++) this.claim(u, 'r:q:' + g + ':' + i, 0); }
        this.addCoins(u, coins);
        S.exec('UPDATE rpg SET data = ?, own = ?, ver = ver + 1, imported = 1, at = ? WHERE uid = ?', JSON.stringify(d), JSON.stringify(o), now(), u.id);
        out = { got: coins };
      });
      return Object.assign(this.view(u), out, { me: this.a.me(u) });
    }
    if (m === 'POST' && p === 'rpg/save') { // 진행 저장(같은 판 번호일 때만, 다른 기기가 먼저 저장했으면 그 기록을 돌려줘요)
      const r = this.row(u); if (Math.floor(+b.ver) !== r.ver) return Object.assign(this.view(u, r), { conflict: true });
      const d = cleanData(b.data), o = JSON.parse(r.own), bp = b.pots && typeof b.pots === 'object' ? b.pots : null;
      if (bp) for (const k of ['hp', 'mp']) if (bp[k] != null) o.pots[k] = Math.max(0, Math.min(o.pots[k] || 0, Math.floor(+bp[k] || 0))); // 물약은 줄기만(마신 만큼)
      S.exec('UPDATE rpg SET data = ?, own = ?, ver = ver + 1, at = ? WHERE uid = ?', JSON.stringify(d), JSON.stringify(o), now(), u.id);
      return { ver: r.ver + 1 };
    }
    if (m === 'POST' && p === 'rpg/earn') {
      const k = String(b.k || ''), g = String(b.reg || ''); let got = 0, item = null;
      tx(() => {
        const r = this.row(u), o = JSON.parse(r.own);
        if (k === 'grind') { // 몬스터 코인·팔기·다시 깨기: 하루 600까지
          const n = Math.max(0, Math.min(RPG.GRIND_MAX_CALL, Math.floor(+b.n || 0))); got = Math.min(n, Math.max(0, RPG.DAY_CAP - r.earned));
          if (got) { this.addCoins(u, got); S.exec('UPDATE rpg SET earned = earned + ? WHERE uid = ?', got, u.id); }
        } else if (k === 'quest') {
          const i = Math.floor(+b.i); if (regAt(g) < 0 || !(i >= 0 && i < RPG.QUEST.length)) bad('bad', '알 수 없는 퀘스트예요');
          if (i > 0 && !this.has(u, 'r:q:' + g + ':' + (i - 1))) bad('order', '앞 퀘스트를 먼저 끝내요', 409);
          if (this.claim(u, 'r:q:' + g + ':' + i, RPG.QUEST[i])) { got = RPG.QUEST[i]; this.addCoins(u, got); }
        } else if (k === 'first') { // 지역 처음 깨기: 앞 지역을 깼어야 해요. 코인 100 + 정해진 보상
          const at = regAt(g); if (at < 0) bad('bad', '알 수 없는 지역이에요');
          if (at > 0 && !this.has(u, 'r:f:' + RPG.REGS[at - 1])) bad('order', '앞 지역을 먼저 깨요', 409);
          if (this.claim(u, 'r:f:' + g, RPG.FIRST)) { got = RPG.FIRST; this.addCoins(u, got); item = RPG.REWARD[g]; this.claim(u, 'r:fi:' + g, 0);
            if (item === 'char:penguin') o.giftPen = 1; else if (!o.items.includes(item)) o.items.push(item);
            S.exec('UPDATE rpg SET own = ? WHERE uid = ?', JSON.stringify(o), u.id); }
        } else if (k === 'clearitem') { // 전에 깬 지역의 새 액세서리(한 번, 코인 없음)
          if (regAt(g) < 0 || RPG.REWARD[g] === 'char:penguin') bad('bad', '알 수 없는 지역이에요');
          if (!this.has(u, 'r:f:' + g)) bad('order', '아직 안 깬 지역이에요', 409);
          if (this.claim(u, 'r:fi:' + g, 0)) { item = RPG.REWARD[g]; if (!o.items.includes(item)) { o.items.push(item); S.exec('UPDATE rpg SET own = ? WHERE uid = ?', JSON.stringify(o), u.id); } }
        } else if (k === 'board') { // 의뢰판: 하루 3번, 순서대로
          const n = Math.floor(+b.n); if (!(n >= 1 && n <= RPG.BOARD_MAX)) bad('bad', '오늘 의뢰는 3번까지예요');
          if (n > 1 && !this.has(u, 'd:r:bd:' + r.day + ':' + (n - 1))) bad('order', '앞 의뢰를 먼저 끝내요', 409);
          if (this.claim(u, 'd:r:bd:' + r.day + ':' + n, RPG.BOARD)) { got = RPG.BOARD; this.addCoins(u, got); } // d: 로 시작해 3일 뒤 저절로 지워져요
        } else if (k === 'pot') { // 몬스터가 떨어뜨린 물약 줍기: 하루 40개까지
          const pk = b.pot === 'mp' ? 'mp' : 'hp'; if (r.pdrop < RPG.POT_DROP_DAY && (o.pots[pk] || 0) < RPG.POT_MAX) { o.pots[pk] = (o.pots[pk] || 0) + 1; got = 1; S.exec('UPDATE rpg SET own = ?, pdrop = pdrop + 1 WHERE uid = ?', JSON.stringify(o), u.id); }
        } else bad('bad', '알 수 없는 보상이에요');
      });
      return Object.assign(this.view(u), { got, item, me: this.a.me(u) });
    }
    if (m === 'POST' && p === 'rpg/spend') { // 상점 물약(30코인)·코인 부활(100코인)
      const k = String(b.k || ''); let paid = 0;
      tx(() => {
        const r = this.row(u), o = JSON.parse(r.own), left = this.a.one('SELECT coins FROM users WHERE id = ?', u.id).coins;
        const cost = k === 'pot' ? RPG.POT_PRICE : k === 'revive' ? RPG.REVIVE : 0; if (!cost) bad('bad', '알 수 없는 물건이에요');
        if (k === 'pot' && (o.pots[b.pot === 'mp' ? 'mp' : 'hp'] || 0) >= RPG.POT_MAX) bad('full', '물약을 더 들 수 없어요');
        if (left < cost) bad('coins', '코인이 모자라요', 402);
        S.exec('UPDATE users SET coins = coins - ? WHERE id = ?', cost, u.id); paid = cost;
        if (k === 'pot') { const pk = b.pot === 'mp' ? 'mp' : 'hp'; o.pots[pk] = (o.pots[pk] || 0) + 1; S.exec('UPDATE rpg SET own = ? WHERE uid = ?', JSON.stringify(o), u.id); }
      });
      return Object.assign(this.view(u), { paid, me: this.a.me(u) });
    }
    bad('notfound', '없는 요청이에요', 404);
  }
}
