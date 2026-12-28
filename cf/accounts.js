// 계정·저장 서버(Durable Object, SQLite). 이메일 가입·로그인, 닉네임, 대표펫, 가진 펫·아이템, 레벨·경험치·코인, 친구목록.
// - 비밀번호는 PBKDF2-SHA256(10만 번, 솔트 16바이트) 해시로만 저장해요. 원래 비밀번호는 어디에도 남지 않아요.
// - 이메일은 본인에게만 보여요. 다른 사람에게는 닉네임·대표펫·레벨만 보여요.
// - 코인 차감과 잠금 해제는 여기서 한 번에(트랜잭션) 처리해서, 화면만 고쳐서는 열 수 없어요.
// - 비밀번호 해시는 계산이 무거워서(Worker 무료 CPU 10ms를 넘어요) Worker가 아니라 이 객체 안에서 해요(요청마다 30초까지).
import { DurableObject } from 'cloudflare:workers';
import * as C from './catalog.js';
import * as Q from './quests.js';
import { isClean } from './filter.js';
import { RpgStore, rpgMigrate, RpgErr } from './rpg.js'; // 알파카 모험 저장·지갑(12-28, 새 길·새 표만)

const PBKDF2_ITER = 100000;            // Cloudflare Workers 가 허용하는 최대
const SESSION_DAYS = 90;
const FAIL_MAX = 5, FAIL_LOCK_MIN = 15; // 비밀번호 5번 틀리면 15분 잠금
const SIGNUP_PER_IP_HOUR = 5;
const FRIENDS_MAX = 100, FR_REQ_DAYS = 7; // 친구 요청은 7일 지나면 사라져요
const NICK_RE = /^[0-9A-Za-z가-힣_]{2,10}$/;
const RESERVED = ['관리자', '운영자', 'admin', 'administrator', 'gm', '알파카운영'];
const EMAIL_RE = /^[^\s@]{1,64}@[^\s@]{1,190}\.[A-Za-z]{2,24}$/;

const enc = new TextEncoder();
const b64u = buf => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unb64u = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
const rand = n => crypto.getRandomValues(new Uint8Array(n));
const sha = async s => b64u(await crypto.subtle.digest('SHA-256', enc.encode(s)));
async function pbkdf2(pw, salt, iter) {
  const k = await crypto.subtle.importKey('raw', enc.encode(pw), 'PBKDF2', false, ['deriveBits']);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: iter }, k, 256));
}
async function hashPw(pw) { const salt = rand(16); return `pbkdf2$${PBKDF2_ITER}$${b64u(salt)}$${b64u(await pbkdf2(pw, salt, PBKDF2_ITER))}`; }
async function checkPw(pw, stored) {
  const [alg, it, s, h] = String(stored).split('$'); if (alg !== 'pbkdf2') return false;
  const a = await pbkdf2(pw, unb64u(s), +it), b = unb64u(h); if (a.length !== b.length) return false;
  let d = 0; for (let i = 0; i < a.length; i++) d |= a[i] ^ b[i]; return d === 0;
}
const recoveryCode = () => { const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', r = rand(12); let s = ''; for (let i = 0; i < 12; i++) { s += A[r[i] % A.length]; if (i % 4 === 3 && i < 11) s += '-'; } return s; };
const now = () => Math.floor(Date.now() / 1000);
const cleanEmail = e => String(e || '').trim().toLowerCase();
const okPw = p => typeof p === 'string' && p.length >= 8 && p.length <= 128;

class HttpErr extends Error { constructor(status, code, msg) { super(msg); this.status = status; this.code = code; } }
const bad = (code, msg, status = 400) => { throw new HttpErr(status, code, msg); };

export class Acct extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env); this.sql = ctx.storage.sql; this.env = env;
    ctx.blockConcurrencyWhile(async () => { this.migrate(); if (this.keepSec() > 0 && !(await ctx.storage.getAlarm())) await ctx.storage.setAlarm(Date.now() + this.tick()); });
  }
  tick() { return +(this.env && this.env.TEST_RETAIN_SEC) > 0 ? 2000 : 86400000; } // 정리 간격: 하루(시험 때 2초)
  keepSec() { const t = +(this.env && this.env.TEST_RETAIN_SEC); return t > 0 ? t : C.RETAIN_DAYS * 86400; } // TEST_RETAIN_SEC 는 시험 때만(배포 설정에는 없어요)
  purge() { // 오래 안 들어온 계정과 끝난 로그인 지우기
    const keep = this.keepSec(); let n = 0;
    if (keep > 0) for (const r of this.all('SELECT id FROM users WHERE seen < ?', now() - keep)) {
      this.ctx.storage.transactionSync(() => { this.sql.exec('DELETE FROM owned WHERE uid = ?', r.id); this.sql.exec('DELETE FROM sessions WHERE uid = ?', r.id); this.sql.exec('DELETE FROM friends WHERE a = ? OR b = ?', r.id, r.id); this.sql.exec('DELETE FROM qstate WHERE uid = ?', r.id); this.sql.exec('DELETE FROM claims WHERE uid = ?', r.id); this.sql.exec('DELETE FROM revives WHERE uid = ?', r.id); this.sql.exec('DELETE FROM users WHERE id = ?', r.id); }); n++;
    }
    this.sql.exec('DELETE FROM sessions WHERE exp < ?', now()); this.sql.exec('DELETE FROM rl WHERE until < ?', now());
    this.sql.exec("DELETE FROM claims WHERE k LIKE 'd:%' AND at < ?", now() - 3 * 86400); // 지난 오늘 퀘스트 수령 기록은 3일 뒤 지워요
    this.sql.exec('DELETE FROM revives WHERE at < ?', now() - 2 * 86400); // 부활 기록은 이틀 뒤 지워요(한 판 안에서만 필요해요)
    return n;
  }
  async alarm() { // 하루에 한 번 정리(시험 때는 2초마다)
    try { this.purge(); } catch (e) { console.error(e); }
    if (this.keepSec() > 0) await this.ctx.storage.setAlarm(Date.now() + this.tick());
  }
  migrate() {
    this.sql.exec(`CREATE TABLE IF NOT EXISTS users(
      id INTEGER PRIMARY KEY, email TEXT UNIQUE NOT NULL, pw TEXT NOT NULL, nick TEXT NOT NULL, nick_key TEXT UNIQUE NOT NULL,
      pet TEXT NOT NULL, xp INTEGER NOT NULL DEFAULT 0, coins INTEGER NOT NULL DEFAULT 0, games INTEGER NOT NULL DEFAULT 0, wins INTEGER NOT NULL DEFAULT 0,
      eh TEXT NOT NULL DEFAULT 'none', eg TEXT NOT NULL DEFAULT 'none', et TEXT NOT NULL DEFAULT 'none', ec TEXT NOT NULL DEFAULT '',
      rec TEXT, fails INTEGER NOT NULL DEFAULT 0, lock_until INTEGER NOT NULL DEFAULT 0, imported INTEGER NOT NULL DEFAULT 0,
      last_result INTEGER NOT NULL DEFAULT 0, last_gid TEXT NOT NULL DEFAULT '', created INTEGER NOT NULL, seen INTEGER NOT NULL)`);
    this.sql.exec(`CREATE TABLE IF NOT EXISTS owned(uid INTEGER NOT NULL, kind TEXT NOT NULL, id TEXT NOT NULL, at INTEGER NOT NULL, PRIMARY KEY(uid, kind, id))`);
    this.sql.exec(`CREATE TABLE IF NOT EXISTS sessions(tok TEXT PRIMARY KEY, uid INTEGER NOT NULL, exp INTEGER NOT NULL)`);
    this.sql.exec(`CREATE INDEX IF NOT EXISTS sessions_uid ON sessions(uid)`);
    this.sql.exec(`CREATE TABLE IF NOT EXISTS friends(a INTEGER NOT NULL, b INTEGER NOT NULL, st TEXT NOT NULL, at INTEGER NOT NULL, PRIMARY KEY(a, b))`); // st: 'req'(a가 b에게 신청) | 'ok'
    this.sql.exec(`CREATE TABLE IF NOT EXISTS rl(k TEXT PRIMARY KEY, n INTEGER NOT NULL, until INTEGER NOT NULL)`);
    // 퀘스트·업적(새 표만 더해요. users 표는 그대로): 누적 값·오늘 진행은 한 사람 한 줄(JSON), 받은 보상은 claims 에 한 줄씩(같은 보상 두 번 못 받게)
    this.sql.exec(`CREATE TABLE IF NOT EXISTS qstate(uid INTEGER PRIMARY KEY, day TEXT NOT NULL, dj TEXT NOT NULL, sj TEXT NOT NULL, title TEXT NOT NULL DEFAULT '', at INTEGER NOT NULL)`);
    this.sql.exec(`CREATE TABLE IF NOT EXISTS revives(uid INTEGER NOT NULL, gid TEXT NOT NULL, n INTEGER NOT NULL, coins INTEGER NOT NULL, tk TEXT NOT NULL, at INTEGER NOT NULL, PRIMARY KEY(uid, gid, n))`);
    this.sql.exec(`CREATE INDEX IF NOT EXISTS revives_tk ON revives(tk)`); // 코인 부활(한 판 3번까지)
    this.sql.exec(`CREATE TABLE IF NOT EXISTS claims(uid INTEGER NOT NULL, k TEXT NOT NULL, coins INTEGER NOT NULL, at INTEGER NOT NULL, PRIMARY KEY(uid, k))`);
    rpgMigrate(this.sql); // 알파카 모험 표(rpg)
  }

  // ── 퀘스트·업적·칭호
  qs(u) { // 내 퀘스트 상태(처음이면 지금 기록으로 시작: 판·1등 수는 users 에서 가져와요)
    let r = this.one('SELECT * FROM qstate WHERE uid = ?', u.id); const t = now(), day = Q.kstDay(t);
    if (!r) { const st = {}; for (const k of Q.STAT_KEYS) st[k] = 0; st.games = u.games | 0; st.wins = u.wins | 0;
      this.sql.exec('INSERT INTO qstate(uid, day, dj, sj, title, at) VALUES(?, ?, ?, ?, ?, ?)', u.id, day, '{}', JSON.stringify(st), '', t); r = this.one('SELECT * FROM qstate WHERE uid = ?', u.id); }
    const S = JSON.parse(r.sj), D = r.day === day ? JSON.parse(r.dj) : {};
    S.lv = C.lvOf(u.xp); return { day, S, D, title: r.title, rowDay: r.day };
  }
  qSave(u, q) { const S = Object.assign({}, q.S); delete S.lv; this.sql.exec('UPDATE qstate SET day = ?, dj = ?, sj = ?, at = ? WHERE uid = ?', q.day, JSON.stringify(q.D), JSON.stringify(S), now(), u.id); }
  owned(u, kind) { return new Set(this.all('SELECT id FROM owned WHERE uid = ? AND kind = ?', u.id, kind).map(o => o.id)); }
  achCheck(u, q) { // 조건을 넘은 업적을 저절로 달성(칭호·캐릭터 열림). 새로 얻은 것을 돌려줘요
    const done = this.owned(u, 'ach'), got = [], t = now();
    for (const a of Q.ACH) {
      if (done.has(a.id)) continue; let ok = true; for (const k in a.need) if ((q.S[k] || 0) < a.need[k]) { ok = false; break; } if (!ok) continue;
      this.sql.exec('INSERT OR IGNORE INTO owned(uid, kind, id, at) VALUES(?, ?, ?, ?)', u.id, 'ach', a.id, t);
      this.sql.exec('INSERT OR IGNORE INTO owned(uid, kind, id, at) VALUES(?, ?, ?, ?)', u.id, a.kind === 'title' ? 'title' : 'unlock', a.reward, t);
      got.push({ id: a.id, kind: a.kind, reward: a.reward });
    }
    return got;
  }
  claimKeys(u) { return new Set(this.all('SELECT k FROM claims WHERE uid = ?', u.id).map(r => r.k)); }
  questView(u, q) {
    const ck = this.claimKeys(u), resetAt = Q.kstNext(now());
    const daily = Q.dailyFor(q.day).map(d => { const n = Math.min(d.need, q.D[d.k] || 0), done = n >= d.need, claimed = ck.has('d:' + q.day + ':' + d.id); return { id: 'd:' + d.id, name: d.name, k: d.k, need: d.need, n, coins: d.coins, done, claimed, ready: done && !claimed }; });
    const perm = Q.PERM.map(p => { const n = q.S[p.k] || 0; const steps = p.steps.map(([need, coins]) => { const done = n >= need, claimed = ck.has('p:' + p.id + ':' + need); return { id: 'p:' + p.id + ':' + need, need, coins, done, claimed, ready: done && !claimed }; });
      return { id: p.id, name: p.name, k: p.k, n, steps, next: (steps.find(x => !x.claimed) || null) }; });
    const ready = daily.filter(x => x.ready).length + perm.reduce((a, p) => a + p.steps.filter(x => x.ready).length, 0);
    return { day: q.day, resetAt, daily, perm, ready, glow: ready > 0, winsToday: q.D.wins || 0, winDayMax: Q.WIN_DAY_MAX };
  }
  unlockedPets(u) { const s = new Set(['alpaca', u.pet]); for (const id of this.owned(u, 'unlock')) s.add(id); for (const id of this.owned(u, 'pet')) s.add(id); return [...s]; }
  achView(u, q) {
    const done = this.owned(u, 'ach'), titles = this.owned(u, 'title');
    const list = Q.ACH.map(a => { const prog = {}; for (const k in a.need) prog[k] = Math.min(a.need[k], q.S[k] || 0);
      const t = a.kind === 'title' ? Q.TITLES.find(x => x.id === a.reward) : null;
      return { id: a.id, kind: a.kind, reward: a.reward, name: t ? t.name : a.reward, color: t ? t.color : undefined, border: t ? t.border : undefined, need: a.need, prog, done: done.has(a.id) }; });
    return { list, titles: Q.TITLES.filter(t => titles.has(t.id)), allTitles: Q.TITLES, title: q.title && titles.has(q.title) ? q.title : '', unlocked: this.unlockedPets(u), lock: !!(this.env && this.env.ACH_LOCK === '1'), stats: q.S };
  }
  one(q, ...a) { const r = this.sql.exec(q, ...a).toArray(); return r[0] || null; }
  all(q, ...a) { return this.sql.exec(q, ...a).toArray(); }

  async fetch(req) {
    const url = new URL(req.url), path = url.pathname.replace(/^\/api\//, '');
    try {
      const body = req.method === 'POST' ? await req.json().catch(() => ({})) : {};
      const ip = req.headers.get('CF-Connecting-IP') || '';
      const tok = (req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '');
      const out = await this.route(req.method, path, body, tok, ip, url);
      return Response.json(out);
    } catch (e) {
      if (e instanceof HttpErr) return Response.json({ error: e.code, msg: e.message }, { status: e.status });
      console.error(e); return Response.json({ error: 'server', msg: '서버 오류가 났어요' }, { status: 500 });
    }
  }

  async auth(tok) {
    if (!tok || tok.length > 100) bad('login', '로그인이 필요해요', 401);
    const s = this.one('SELECT uid, exp FROM sessions WHERE tok = ?', await sha(tok));
    if (!s || s.exp < now()) bad('login', '로그인이 끝났어요. 다시 로그인해 주세요', 401);
    if (s.exp - now() < (SESSION_DAYS - 1) * 86400) this.sql.exec('UPDATE sessions SET exp = ? WHERE tok = ?', now() + SESSION_DAYS * 86400, await sha(tok));
    const u = this.one('SELECT * FROM users WHERE id = ?', s.uid); if (!u) bad('login', '계정이 없어요', 401);
    this.sql.exec('UPDATE users SET seen = ? WHERE id = ?', now(), u.id);
    return u;
  }
  async newSession(uid) { const t = b64u(rand(32)); this.sql.exec('INSERT INTO sessions(tok, uid, exp) VALUES(?, ?, ?)', await sha(t), uid, now() + SESSION_DAYS * 86400); return t; }
  me(u) {
    u = this.one('SELECT * FROM users WHERE id = ?', u.id);
    const own = this.all('SELECT kind, id FROM owned WHERE uid = ?', u.id);
    return { email: u.email, nick: u.nick, pet: u.pet, pets: own.filter(o => o.kind === 'pet').map(o => o.id), items: own.filter(o => o.kind === 'item').map(o => o.id),
      equip: { h: u.eh, g: u.eg, t: u.et, c: u.ec }, xp: u.xp, lv: C.lvOf(u.xp), coins: u.coins, games: u.games, wins: u.wins, created: u.created };
  }
  pub(u) { const r = this.one('SELECT title FROM qstate WHERE uid = ?', u.id); return { nick: u.nick, pet: u.pet, lv: C.lvOf(u.xp), c: u.ec, tt: r ? r.title : '' }; } // 다른 사람에게 보이는 것(이메일 없음). tt = 지금 쓰는 칭호
  limit(k, max, sec) {
    if (Math.random() < 0.05) this.sql.exec('DELETE FROM rl WHERE until < ?', now()); // 지난 접속 기록은 지워요(IP는 1시간 넘게 남지 않아요)
    const r = this.one('SELECT n, until FROM rl WHERE k = ?', k), t = now();
    if (!r || r.until < t) { this.sql.exec('INSERT OR REPLACE INTO rl(k, n, until) VALUES(?, 1, ?)', k, t + sec); return; }
    if (r.n >= max) bad('slow', '잠시 뒤에 다시 해 주세요', 429);
    this.sql.exec('UPDATE rl SET n = n + 1 WHERE k = ?', k);
  }
  nickCheck(nick, selfId = 0) {
    nick = String(nick || '').trim();
    if (!NICK_RE.test(nick)) bad('nick', '닉네임은 2~10자, 한글·영문·숫자·_ 만 돼요');
    const key = nick.toLowerCase(); if (RESERVED.includes(key) || !isClean(nick)) bad('nick', '쓸 수 없는 닉네임이에요');
    const o = this.one('SELECT id FROM users WHERE nick_key = ?', key); if (o && o.id !== selfId) bad('nick_taken', '이미 쓰는 닉네임이에요', 409);
    return [nick, key];
  }

  async route(m, p, b, tok, ip, url) {
    // ── 가입: 이메일·비밀번호 → 닉네임 → 대표펫 (한 번에 보내요)
    if (m === 'POST' && p === 'signup') {
      if (b.age14 !== true) bad('age', '만 14세 이상만 가입할 수 있어요. 14세 미만은 가입 없이 이 기기에서 놀 수 있어요');
      if (b.agree !== true) bad('agree', '개인정보 수집·이용에 동의해야 가입할 수 있어요');
      const email = cleanEmail(b.email); if (!EMAIL_RE.test(email)) bad('email', '이메일 주소를 확인해 주세요');
      if (!okPw(b.password)) bad('pw', '비밀번호는 8자 이상이에요');
      const [nick, key] = this.nickCheck(b.nick);
      if (!C.FIRST_PETS.includes(b.pet)) bad('pet', '대표펫을 골라 주세요');
      if (this.one('SELECT id FROM users WHERE email = ?', email)) bad('email_taken', '이미 가입된 이메일이에요', 409);
      if (ip) this.limit('su:' + ip, SIGNUP_PER_IP_HOUR, 3600);
      const pw = await hashPw(b.password), rec = recoveryCode(), t = now();
      // 폰에 있던 기록 옮기기(한 번만, 한도 안에서)
      let xp = 0, coins = 0, items = [];
      if (b.import && typeof b.import === 'object') {
        xp = Math.max(0, Math.min(C.LV_NEED[C.IMPORT_MAX_LV] || 0, Math.floor(+b.import.xp || 0)));
        coins = Math.max(0, Math.min(C.IMPORT_MAX_COINS, Math.floor(+b.import.coins || 0)));
        items = [...new Set(Array.isArray(b.import.items) ? b.import.items : [])].filter(i => C.ITEMS[i]).slice(0, C.IMPORT_MAX_ITEMS);
      }
      let uid;
      this.ctx.storage.transactionSync(() => {
        this.sql.exec(`INSERT INTO users(email, pw, nick, nick_key, pet, xp, coins, rec, imported, created, seen) VALUES(?,?,?,?,?,?,?,?,?,?,?)`, email, pw, nick, key, b.pet, xp, coins, null, b.import ? 1 : 0, t, t);
        uid = this.one('SELECT id FROM users WHERE email = ?', email).id;
        this.sql.exec('INSERT INTO owned(uid, kind, id, at) VALUES(?, ?, ?, ?)', uid, 'pet', b.pet, t);
        for (const i of items) this.sql.exec('INSERT INTO owned(uid, kind, id, at) VALUES(?, ?, ?, ?)', uid, 'item', i, t);
      });
      this.sql.exec('UPDATE users SET rec = ? WHERE id = ?', await sha(rec.replace(/-/g, '')), uid);
      return { token: await this.newSession(uid), recovery: rec, me: this.me({ id: uid }) };
    }
    if (m === 'GET' && p === 'revive-ok') { // 방장 확인용(로그인 없이): 손님이 보낸 부활 표 tk 가 이 판(gid)에서 정말 코인을 낸 것인지
      this.limit('rvok:' + ip, 300, 60);
      const tk = String(url.searchParams.get('tk') || '').slice(0, 40), gid = String(url.searchParams.get('gid') || '').slice(0, 40);
      const r = tk && this.one('SELECT r.n, r.gid, u.nick FROM revives r JOIN users u ON u.id = r.uid WHERE r.tk = ?', tk);
      return r && r.gid === gid ? { ok: true, n: r.n, nick: r.nick } : { ok: false };
    }
    if (m === 'GET' && p === 'nick-ok') { try { this.nickCheck(url.searchParams.get('n')); return { ok: true }; } catch (e) { return { ok: false, msg: e.message }; } }
    if (m === 'POST' && p === 'login') {
      const email = cleanEmail(b.email), u = this.one('SELECT * FROM users WHERE email = ?', email);
      if (ip) this.limit('li:' + ip, 30, 600);
      if (!u) { await hashPw('dummy-' + email); bad('cred', '이메일이나 비밀번호가 맞지 않아요', 401); } // 있는 이메일인지 알 수 없게 같은 시간 쓰기
      if (u.lock_until > now()) bad('locked', `비밀번호를 여러 번 틀려서 ${Math.ceil((u.lock_until - now()) / 60)}분 뒤에 다시 할 수 있어요`, 429);
      if (!(await checkPw(String(b.password || ''), u.pw))) {
        const f = u.fails + 1; this.sql.exec('UPDATE users SET fails = ?, lock_until = ? WHERE id = ?', f >= FAIL_MAX ? 0 : f, f >= FAIL_MAX ? now() + FAIL_LOCK_MIN * 60 : 0, u.id);
        bad('cred', '이메일이나 비밀번호가 맞지 않아요', 401);
      }
      this.sql.exec('UPDATE users SET fails = 0, lock_until = 0, seen = ? WHERE id = ?', now(), u.id);
      this.sql.exec('DELETE FROM sessions WHERE exp < ?', now());
      return { token: await this.newSession(u.id), me: this.me(u) };
    }
    if (m === 'POST' && p === 'recover') { // 비밀번호 잊음: 가입 때 받은 복구 코드로 새 비밀번호
      const email = cleanEmail(b.email), u = this.one('SELECT * FROM users WHERE email = ?', email);
      if (ip) this.limit('rc:' + ip, 10, 3600);
      if (!u || !u.rec || u.rec !== await sha(String(b.code || '').toUpperCase().replace(/[^A-Z0-9]/g, ''))) bad('code', '이메일이나 복구 코드가 맞지 않아요', 401);
      if (!okPw(b.password)) bad('pw', '비밀번호는 8자 이상이에요');
      const rec = recoveryCode();
      this.sql.exec('UPDATE users SET pw = ?, rec = ?, fails = 0, lock_until = 0 WHERE id = ?', await hashPw(b.password), await sha(rec.replace(/-/g, '')), u.id);
      this.sql.exec('DELETE FROM sessions WHERE uid = ?', u.id);
      return { token: await this.newSession(u.id), recovery: rec, me: this.me(u) };
    }

    const u = await this.auth(tok);
    if (p === 'rpg' || p.startsWith('rpg/')) { try { return new RpgStore(this).route(m, p, b, u); } catch (e) { if (e instanceof RpgErr) bad(e.code, e.message, e.status); throw e; } } // 알파카 모험
    if (m === 'GET' && p === 'me') return { me: this.me(u) };
    if (m === 'POST' && p === 'logout') { this.sql.exec('DELETE FROM sessions WHERE tok = ?', await sha(tok)); return { ok: true }; }
    if (m === 'POST' && p === 'nick') { const [nick, key] = this.nickCheck(b.nick, u.id); this.sql.exec('UPDATE users SET nick = ?, nick_key = ? WHERE id = ?', nick, key, u.id); return { me: this.me(u) }; }
    if (m === 'POST' && p === 'pet') { // 대표펫 바꾸기(가진 펫만)
      if (!this.one('SELECT 1 AS x FROM owned WHERE uid = ? AND kind = ? AND id = ?', u.id, 'pet', String(b.sp))) bad('locked', '아직 없는 펫이에요');
      this.sql.exec('UPDATE users SET pet = ? WHERE id = ?', String(b.sp), u.id); return { me: this.me(u) };
    }
    if (m === 'POST' && p === 'buy') { // 펫·아이템 사기: 코인 차감과 잠금 해제를 한 번에
      const kind = b.kind === 'pet' ? 'pet' : b.kind === 'item' ? 'item' : bad('kind', '살 수 없는 물건이에요');
      const id = String(b.id || ''), price = kind === 'pet' ? (C.PETS.includes(id) ? C.PET_PRICE : null) : C.ITEMS[id];
      if (price == null) bad('id', '없는 물건이에요');
      if (kind === 'pet' && this.env && this.env.ACH_LOCK === '1' && !this.unlockedPets(u).includes(id)) bad('ach', '업적을 달성해야 열리는 캐릭터예요'); // 정식판: 업적으로 열린 캐릭터만 살 수 있어요(베타는 꺼 둠)
      const on = kind === 'item' ? this.env && this.env.ITEM_PRICES === '1' : this.env && this.env.PET_PRICES === '1';
      const cost = on ? price : 0; // 베타 동안 펫·모자·안경·넥타이 모두 무료(코인 안 줄어요). wrangler.jsonc 의 PET_PRICES / ITEM_PRICES 를 "1"로 바꾸면 값을 받아요(펫 1,000코인)
      this.ctx.storage.transactionSync(() => {
        if (this.one('SELECT 1 AS x FROM owned WHERE uid = ? AND kind = ? AND id = ?', u.id, kind, id)) bad('owned', '이미 가지고 있어요', 409);
        const left = this.one('SELECT coins FROM users WHERE id = ?', u.id).coins;
        if (left < cost) bad('coins', `코인이 ${cost - left}개 모자라요`, 402);
        this.sql.exec('UPDATE users SET coins = coins - ? WHERE id = ?', cost, u.id);
        this.sql.exec('INSERT INTO owned(uid, kind, id, at) VALUES(?, ?, ?, ?)', u.id, kind, id, now());
      });
      return { me: this.me(u), paid: cost };
    }
    if (m === 'POST' && p === 'equip') { // 착용: 가진 것만
      const e = b.equip || {}, set = {};
      for (const k of ['h', 'g', 't']) if (e[k] !== undefined) { const v = String(e[k]); if (v !== 'none' && !this.one('SELECT 1 AS x FROM owned WHERE uid = ? AND kind = ? AND id = ?', u.id, 'item', v)) bad('locked', '아직 없는 아이템이에요'); set[k] = v; }
      if (e.c !== undefined) { if (!/^(#[0-9a-fA-F]{6})?$/.test(String(e.c))) bad('color', '색 값이 이상해요'); set.c = String(e.c); }
      for (const k in set) this.sql.exec(`UPDATE users SET e${k} = ? WHERE id = ?`, set[k], u.id);
      return { me: this.me(u) };
    }
    if (m === 'POST' && p === 'result') { // 한 판 끝: 경험치·코인 받기(서버가 한도 안에서 계산)
      const t = now(), gid = String(b.gid || '').slice(0, 40);
      if (!gid) bad('gid', '판 번호가 없어요');
      if (gid === u.last_gid) return { me: this.me(u), dup: true };
      if (t - u.last_result < C.RESULT_GAP_SEC) bad('slow', '판 결과를 너무 자주 보냈어요', 429);
      let coins = 0, win = 0;
      if (b.mode === 'team') { win = b.win ? 1 : 0; coins = win ? C.COIN_TEAM_WIN : C.COIN_TEAM_LOSE; }
      else { const pl = Math.floor(+b.place || 99); coins = pl >= 1 && pl <= 3 ? C.COIN_SOLO[pl - 1] : b.alive ? C.COIN_SURVIVE : C.COIN_OUT; win = pl === 1 ? 1 : 0; }
      const bx = b.box || {}; let box = 0; for (const k in C.COIN_BOX) box += Math.max(0, Math.min(50, Math.floor(+bx[k] || 0))) * C.COIN_BOX[k];
      coins += Math.min(C.COIN_BOX_MAX, box);
      const rw = b.rw && typeof b.rw === 'object' ? b.rw : null; let rwX = 0; // 맞힌 만큼 보상: rw 를 보내는 판(12-27 시험판부터)만. 맞힌 수는 판의 맞힌 수(st.correct)를 넘을 수 없어요
      if (rw) { const n = Math.max(0, Math.min(C.RW_ROUNDS, Math.floor(+rw.n || 0), Math.floor(+(b.st && b.st.correct) || 0))), [mx, mc] = C.rwMaxFor(n); rwX = Math.max(0, Math.min(mx, Math.floor(+rw.x || 0))); coins += Math.max(0, Math.min(mc, Math.floor(+rw.c || 0))); }
      const xpGain = Math.max(0, Math.min(C.XP_MAX_GAME + rwX, Math.floor(+b.xp || 0)));
      const lv0 = C.lvOf(u.xp), lv1 = C.lvOf(u.xp + xpGain), lvCoins = Math.max(0, lv1 - lv0) * C.COIN_PER_LV;
      if (b.qv === 1) this.qs(u); // 퀘스트 기록이 처음이면 이번 판을 더하기 전 값으로 시작(안 그러면 첫 판의 판·1등이 두 번 세져요)
      this.sql.exec('UPDATE users SET xp = xp + ?, coins = coins + ?, games = games + 1, wins = wins + ?, last_result = ?, last_gid = ? WHERE id = ?', xpGain, coins + lvCoins, win, t, gid, u.id);
      const out = { me: this.me(u), got: { xp: xpGain, coins, lvUp: lv1 - lv0, lvCoins } };
      if (b.qv === 1) { // 퀘스트·업적 진행도도 세요(12-25부터 본판·시험판 모두 qv 를 보내요. 예전 판은 안 보내서 그대로)
        const u2 = this.one('SELECT * FROM users WHERE id = ?', u.id), q = this.qs(u2), g = Q.gainOf(b);
        if (q.rowDay !== q.day) q.S.days = (q.S.days || 0) + 1;
        if (g.wins && (q.D.wins || 0) >= Q.WIN_DAY_MAX) { g.wins = 0; g.teamwin = 0; g.capped = true; } // 오늘 1등 상한을 넘으면 퀘스트·업적에는 안 셈
        for (const k in g) { q.S[k] = (q.S[k] || 0) + g[k]; q.D[k] = (q.D[k] || 0) + g[k]; }
        q.S.lv = C.lvOf(u2.xp); this.qSave(u2, q);
        const newAch = this.achCheck(u2, q), v = this.questView(u2, q);
        out.quest = { glow: v.glow, ready: v.ready, newAch, gain: g };
      }
      return out;
    }
    if (m === 'GET' && p === 'quests') { const q = this.qs(u); const newAch = this.achCheck(u, q); return Object.assign(this.questView(u, q), { newAch }); }
    if (m === 'POST' && p === 'claim') { // 수령하기: 다 한 퀘스트의 코인을 받아요(같은 보상은 한 번만). id 'all' 이면 받을 수 있는 것 모두
      this.limit('claim:' + u.id, 30, 60);
      const q = this.qs(u), v = this.questView(u, q), want = String(b.id || '');
      const all = [...v.daily, ...v.perm.flatMap(p => p.steps)], pick = want === 'all' ? all.filter(x => x.ready) : all.filter(x => x.id === want);
      if (!pick.length) bad('id', '없는 퀘스트예요', 404);
      if (want !== 'all' && pick[0].claimed) bad('claimed', '이미 받았어요', 409);
      if (want !== 'all' && !pick[0].done) bad('notdone', '아직 다 하지 않았어요', 409);
      let total = 0; const got = [], t = now();
      this.ctx.storage.transactionSync(() => {
        for (const x of pick) { if (!x.ready) continue; const key = x.id.startsWith('d:') ? 'd:' + q.day + ':' + x.id.slice(2) : x.id;
          const r = this.sql.exec('INSERT OR IGNORE INTO claims(uid, k, coins, at) VALUES(?, ?, ?, ?)', u.id, key, x.coins, t); if (!r.rowsWritten) continue; total += x.coins; got.push(x.id); }
        if (total) this.sql.exec('UPDATE users SET coins = coins + ? WHERE id = ?', total, u.id);
      });
      const v2 = this.questView(u, q); return { me: this.me(u), got: { coins: total, ids: got }, quests: v2 };
    }
    if (m === 'POST' && p === 'revive') { // 코인 부활: { gid: 판 번호(결과 때와 같은 값), n: 이번 판 몇 번째(1~3) }. 같은 n 을 다시 보내면 코인을 또 빼지 않고 그대로 돌려줘요
      this.limit('revive:' + u.id, 20, 60);
      const gid = String(b.gid || '').slice(0, 40), n = Math.floor(+b.n || 0); if (!gid) bad('gid', '판 번호가 없어요');
      if (gid === u.last_gid) bad('ended', '이미 끝난 판이에요', 409);
      if (n < 1 || n > Q.REVIVE_COINS.length) bad('max', '부활은 한 판에 3번까지예요');
      const cost = Q.REVIVE_COINS[n - 1]; let dup = false;
      this.ctx.storage.transactionSync(() => {
        if (this.one('SELECT 1 AS x FROM revives WHERE uid = ? AND gid = ? AND n = ?', u.id, gid, n)) { dup = true; return; }
        const have = this.one('SELECT COUNT(*) AS c FROM revives WHERE uid = ? AND gid = ?', u.id, gid).c;
        if (have !== n - 1) bad('order', `이번 판은 ${have + 1}번째 부활 차례예요`, 409);
        const left = this.one('SELECT coins FROM users WHERE id = ?', u.id).coins; if (left < cost) bad('coins', '코인이 모자라요', 402);
        this.sql.exec('UPDATE users SET coins = coins - ? WHERE id = ?', cost, u.id);
        this.sql.exec('INSERT INTO revives(uid, gid, n, coins, tk, at) VALUES(?, ?, ?, ?, ?, ?)', u.id, gid, n, cost, b64u(rand(12)), now());
      });
      const tk = this.one('SELECT tk FROM revives WHERE uid = ? AND gid = ? AND n = ?', u.id, gid, n).tk;
      return { me: this.me(u), paid: dup ? 0 : cost, n, dup, tk, next: n < Q.REVIVE_COINS.length ? Q.REVIVE_COINS[n] : null }; // tk: 방장이 '정말 냈는지' 확인할 표
    }
    if (m === 'GET' && p === 'achievements') { const q = this.qs(u); const newAch = this.achCheck(u, q); return Object.assign(this.achView(u, q), { newAch }); }
    if (m === 'POST' && p === 'title') { // 지금 쓰는 칭호 바꾸기(얻은 것만, '' 이면 떼기)
      const id = String(b.id || ''); this.qs(u);
      if (id && !this.owned(u, 'title').has(id)) bad('locked', '아직 얻지 않은 칭호예요');
      this.sql.exec('UPDATE qstate SET title = ? WHERE uid = ?', id, u.id); return { title: id, me: this.me(u) };
    }
    if (m === 'GET' && p === 'friends') {
      this.sql.exec(`DELETE FROM friends WHERE st IN ('req', 'no') AND at < ?`, now() - FR_REQ_DAYS * 86400); // 7일 지난 요청·거절 기록은 지워요
      const ok = this.all(`SELECT u.* FROM friends f JOIN users u ON u.id = f.b WHERE f.a = ? AND f.st = 'ok' ORDER BY u.nick`, u.id).map(x => this.pub(x));
      const inc = this.all(`SELECT u.*, f.at AS rat FROM friends f JOIN users u ON u.id = f.a WHERE f.b = ? AND f.st = 'req' AND NOT EXISTS (SELECT 1 FROM friends g WHERE g.a = f.b AND g.b = f.a AND g.st = 'ok') ORDER BY f.at`, u.id).map(x => this.pub(x));
      const out = this.all(`SELECT u.* FROM friends f JOIN users u ON u.id = f.b WHERE f.a = ? AND f.st IN ('req', 'no')`, u.id).map(x => this.pub(x));
      return { friends: ok, incoming: inc, outgoing: out };
    }
    if (m === 'POST' && p === 'friends') {
      const o = this.one('SELECT * FROM users WHERE nick_key = ?', String(b.nick || '').trim().toLowerCase());
      if (!o) bad('nobody', '그런 닉네임이 없어요', 404); if (o.id === u.id) bad('self', '나는 친구로 추가할 수 없어요');
      const ab = this.one('SELECT st FROM friends WHERE a = ? AND b = ?', u.id, o.id), ba = this.one('SELECT st FROM friends WHERE a = ? AND b = ?', o.id, u.id);
      if (b.act === 'add') {
        if (ab && ab.st === 'ok') return { ok: true, st: 'ok' };
        const n = this.one(`SELECT COUNT(*) AS n FROM friends WHERE a = ? AND st != 'no'`, u.id).n; if (n >= FRIENDS_MAX) bad('full', `친구는 ${FRIENDS_MAX}명까지예요`);
        if (ba && ba.st === 'req') { // 상대가 먼저 신청했으면 바로 친구
          this.ctx.storage.transactionSync(() => { this.sql.exec(`INSERT OR REPLACE INTO friends(a, b, st, at) VALUES(?, ?, 'ok', ?)`, u.id, o.id, now()); this.sql.exec(`UPDATE friends SET st = 'ok' WHERE a = ? AND b = ?`, o.id, u.id); });
          return { ok: true, st: 'ok' };
        }
        const ab2 = this.one('SELECT st, at FROM friends WHERE a = ? AND b = ?', u.id, o.id);
        if (ab2 && (ab2.st === 'req' || ab2.st === 'no') && now() - ab2.at < 86400) { if (ab2.st === 'req') return { ok: true, st: 'req', again: true }; return { ok: true, st: 'req' }; } // 같은 사람에게는 하루에 한 번만(거절된 것도 상대에게 알리지 않고 '보냄'으로 보여요)
        this.limit('fr:' + u.id, 30, 3600);
        this.sql.exec(`INSERT OR REPLACE INTO friends(a, b, st, at) VALUES(?, ?, 'req', ?)`, u.id, o.id, now()); return { ok: true, st: 'req' };
      }
      if (b.act === 'accept') {
        const ba2 = this.one('SELECT st, at FROM friends WHERE a = ? AND b = ?', o.id, u.id); if (!ba2 || ba2.st !== 'req' || now() - ba2.at > FR_REQ_DAYS * 86400) bad('noreq', '받은 친구 신청이 없어요');
        this.ctx.storage.transactionSync(() => { this.sql.exec(`INSERT OR REPLACE INTO friends(a, b, st, at) VALUES(?, ?, 'ok', ?)`, u.id, o.id, now()); this.sql.exec(`UPDATE friends SET st = 'ok' WHERE a = ? AND b = ?`, o.id, u.id); });
        return { ok: true, st: 'ok' };
      }
      if (b.act === 'decline') { this.sql.exec(`UPDATE friends SET st = 'no' WHERE a = ? AND b = ? AND st = 'req'`, o.id, u.id); return { ok: true, st: 'none' }; } // 거절: 보낸 사람에게는 알리지 않고, 하루 동안 다시 못 보내게 기록만
      if (b.act === 'remove') { this.sql.exec('DELETE FROM friends WHERE (a = ? AND b = ?) OR (a = ? AND b = ?)', u.id, o.id, o.id, u.id); return { ok: true, st: 'none' }; } // 친구 삭제는 양쪽에서
      bad('act', '알 수 없는 요청이에요');
    }
    if (m === 'POST' && p === 'password') {
      if (!(await checkPw(String(b.old || ''), u.pw))) bad('cred', '지금 비밀번호가 맞지 않아요', 401);
      if (!okPw(b.password)) bad('pw', '비밀번호는 8자 이상이에요');
      this.sql.exec('UPDATE users SET pw = ? WHERE id = ?', await hashPw(b.password), u.id);
      const keep = await sha(tok); this.sql.exec('DELETE FROM sessions WHERE uid = ? AND tok != ?', u.id, keep); // 다른 기기는 로그아웃
      return { ok: true };
    }
    if (m === 'POST' && p === 'delete') { // 탈퇴: 모든 기록 지우기
      if (!(await checkPw(String(b.password || ''), u.pw))) bad('cred', '비밀번호가 맞지 않아요', 401);
      this.ctx.storage.transactionSync(() => {
        this.sql.exec('DELETE FROM owned WHERE uid = ?', u.id); this.sql.exec('DELETE FROM sessions WHERE uid = ?', u.id);
        this.sql.exec('DELETE FROM friends WHERE a = ? OR b = ?', u.id, u.id); this.sql.exec('DELETE FROM qstate WHERE uid = ?', u.id); this.sql.exec('DELETE FROM claims WHERE uid = ?', u.id); this.sql.exec('DELETE FROM revives WHERE uid = ?', u.id); this.sql.exec('DELETE FROM users WHERE id = ?', u.id);
      });
      return { ok: true };
    }
    bad('notfound', '없는 요청이에요', 404);
  }
}
