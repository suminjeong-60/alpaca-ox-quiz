// 말 거르기: 욕설·성 관련 말은 글자 수만큼 ♡로(씨발 → ♡♡), 전화번호·링크도 가려요. 서버에서 해서 화면을 고쳐도 못 피해요.
import { BAD, DIGIT_BAD, OK } from './badwords.js';

const HB = 0xac00, HE = 0xd7a3;
const CHO = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ', JUNG = 'ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ', JONG = ' ㄱㄲㄳㄴㄵㄶㄷㄹㄺㄻㄼㄽㄾㄿㅀㅁㅂㅄㅅㅆㅇㅈㅊㅋㅌㅍㅎ';
const TENSE = { 'ㄲ': 'ㄱ', 'ㄸ': 'ㄷ', 'ㅃ': 'ㅂ', 'ㅆ': 'ㅅ', 'ㅉ': 'ㅈ' };
const VOWEL = { 'ㅟ': 'ㅣ', 'ㅢ': 'ㅣ', 'ㅔ': 'ㅐ', 'ㅖ': 'ㅐ', 'ㅒ': 'ㅐ', 'ㅞ': 'ㅙ', 'ㅚ': 'ㅙ', 'ㅝ': 'ㅓ', 'ㅕ': 'ㅓ', 'ㅑ': 'ㅏ', 'ㅛ': 'ㅗ', 'ㅠ': 'ㅜ' };
const LEET = { '0': 'o', '1': 'i', '!': 'i', '|': 'i', '3': 'e', '4': 'a', '@': 'a', '5': 's', '$': 's', '7': 't', '+': 't', '9': 'g', '8': 'b' };
const FULLWIDTH = c => { const n = c.charCodeAt(0); return n >= 0xff01 && n <= 0xff5e ? String.fromCharCode(n - 0xfee0) : c; };

// 한 글자를 비교용 글자로: 한글은 쌍자음·비슷한 모음을 하나로, 영어는 소문자
function normSyl(c) {
  const n = c.charCodeAt(0);
  if (n >= HB && n <= HE) {
    const i = n - HB, ch = CHO[Math.floor(i / 588)], ju = JUNG[Math.floor((i % 588) / 28)], jo = JONG[i % 28];
    const c2 = TENSE[ch] || ch, j2 = VOWEL[ju] || ju, o2 = jo === ' ' ? 0 : JONG.indexOf(TENSE[jo] || jo);
    return String.fromCharCode(HB + CHO.indexOf(c2) * 588 + JUNG.indexOf(j2) * 28 + o2);
  }
  if (TENSE[c]) return TENSE[c];
  if (VOWEL[c]) return VOWEL[c];
  return c.toLowerCase();
}
const isHangul = c => { const n = c.charCodeAt(0); return (n >= HB && n <= HE) || (n >= 0x3131 && n <= 0x318e); };
const isLatin = c => /[a-z]/i.test(c);

// 나눠 쓴 자모(ㅆㅣㅂㅏㄹ)를 글자로 합치기. 돌려주는 것: [{ c, from, to }] (원래 글자 자리)
function compose(units) {
  const out = [];
  for (let i = 0; i < units.length; i++) {
    const u = units[i], ci = CHO.indexOf(u.c), v = units[i + 1];
    if (ci >= 0 && v && JUNG.includes(v.c)) {
      let code = HB + ci * 588 + JUNG.indexOf(v.c) * 28, to = v.to; i++;
      const f = units[i + 1], after = units[i + 2];
      if (f && JONG.indexOf(f.c) > 0 && !(after && JUNG.includes(after.c))) { code += JONG.indexOf(f.c); to = f.to; i++; }
      out.push({ c: String.fromCharCode(code), from: u.from, to });
    } else out.push(u);
  }
  return out;
}
function prepare(words, keepDigits) { return words.map(w => units(w, keepDigits).map(x => x.c).join('')).filter(Boolean); }
// 비교용 글자 목록: 띄어쓰기·기호를 빼고(숫자는 keepDigits 일 때만 남기고), 영어 숫자 바꿔치기(f0ck)를 되돌려요
function units(s, keepDigits) {
  const raw = [];
  for (let i = 0; i < s.length; i++) {
    let c = FULLWIDTH(s[i]);
    if (/\s/.test(c)) continue;
    if (isHangul(c)) { raw.push({ c, from: i, to: i }); continue; }
    if (isLatin(c)) { raw.push({ c: c.toLowerCase(), from: i, to: i }); continue; }
    if (keepDigits && (/[0-9]/.test(c) || c === '凸')) { raw.push({ c, from: i, to: i }); continue; }
    if (!keepDigits && LEET[c]) { const prev = raw[raw.length - 1]; if (prev && isLatin(prev.c)) raw.push({ c: LEET[c], from: i, to: i }); continue; } // 영어 사이 숫자만 글자로
  }
  return compose(raw).map(u => ({ c: normSyl(u.c), from: u.from, to: u.to }));
}
const BAD_N = [...new Set(prepare(BAD, false))].sort((a, b) => b.length - a.length);
const DIGIT_N = [...new Set(prepare(DIGIT_BAD, true))].sort((a, b) => b.length - a.length);
const OK_N = [...new Set(prepare(OK, false))];

function findBad(u, list, okList) {
  const s = u.map(x => x.c).join(''), hits = [];
  for (const w of list) {
    let k = s.indexOf(w);
    while (k >= 0) {
      const covered = okList && okList.some(o => { const oi = o.indexOf(w); if (oi < 0) return false; const st = k - oi; return st >= 0 && s.substr(st, o.length) === o; });
      if (!covered) hits.push([k, k + w.length]);
      k = s.indexOf(w, k + 1);
    }
  }
  return hits;
}

// 가리기: 걸린 부분을 원래 글자 자리로 되돌려, 그 사이를 걸린 글자 수만큼의 ♡로 바꿔요
function maskHits(text, u, hits, marks) {
  // 겹치는 걸림은 비교 글자 자리에서 먼저 합쳐요(개새끼+새끼야 → 개새끼야 = ♡♡♡♡)
  hits.sort((x, y) => x[0] - y[0]); const m = [];
  for (const h of hits) { const l = m[m.length - 1]; if (l && h[0] <= l[1]) l[1] = Math.max(l[1], h[1]); else m.push(h.slice()); }
  for (const [a, b] of m) marks.push([u[a].from, u[b - 1].to, b - a]);
}
const PHONE = /(?:\+?82[\s.-]?)?0\d{1,2}[\s.-]?\d{3,4}[\s.-]?\d{4}|\d{3,4}[\s.-]\d{4}(?![\d])|\d{9,}/g;
const LINK = /(?:https?:\/\/|www\.)\S+|\b[\w-]+(?:\.[\w-]+)*\.(?:com|net|org|kr|co|io|me|gg|xyz|app|dev|ly|link|site|info|tv|kakao)\b(?:\/\S*)?|open\.kakao\S*/gi;

export function clean(text, max = 60) {
  let s = String(text == null ? '' : text).replace(/[\u0000-\u001f\u007f<>]/g, '').replace(/[\u200b-\u200f\u2060\ufeff]/g, '').trim().slice(0, max);
  const marks = [];
  for (const re of [PHONE, LINK]) { re.lastIndex = 0; let m; while ((m = re.exec(s))) marks.push([m.index, m.index + m[0].length - 1, 3]); } // 전화번호·링크는 ♡♡♡
  const u1 = units(s, true); maskHits(s, u1, findBad(u1, DIGIT_N, null), marks);
  const u2 = units(s, false); maskHits(s, u2, findBad(u2, BAD_N, OK_N), marks);
  if (!marks.length) return { text: s, bad: false };
  marks.sort((a, b) => a[0] - b[0] || b[1] - a[1]);
  const merged = []; for (const m of marks) { const l = merged[merged.length - 1]; if (l && m[0] <= l[1]) { if (m[1] > l[1]) { l[1] = m[1]; l[2] += m[2]; } else l[2] = Math.max(l[2], m[2]); } else merged.push(m.slice()); }
  let out = '', i = 0; for (const [a, b, n] of merged) { out += s.slice(i, a) + '♡'.repeat(Math.max(1, n)); i = b + 1; } out += s.slice(i);
  return { text: out, bad: true };
}
export const isClean = text => !clean(text, 200).bad;
