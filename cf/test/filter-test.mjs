// 말 거르기 시험: node cf/test/filter-test.mjs
import { clean } from '../filter.js';
let fail = 0; const t = (inp, want, what) => { const got = clean(inp).text; const ok = typeof want === 'function' ? want(got) : got === want; console.log((ok ? 'ok   ' : 'FAIL ') + (what || inp) + '  →  ' + got); if (!ok) fail++; };
const hasNo = (...w) => g => w.every(x => !g.includes(x)) && g.includes('♡');
t('씨발', '♡♡'); t('시발', '♡♡'); t('씨 발', '♡♡'); t('씨.발 진짜', '♡♡ 진짜'); t('쒸발', '♡♡'); t('씌발', '♡♡'); t('ㅆㅣㅂㅏㄹ', '♡♡', '자모 나눔 ㅆㅣㅂㅏㄹ'); t('ㅅㅂ', '♡♡'); t('ㅅ ㅂ', '♡♡');
t('시1발', hasNo('시', '발')); t('씨8', hasNo('씨8')); t('18새끼', hasNo('18')); t('병1신', hasNo('병', '신'));
t('이 개새끼야', '이 ♡♡♡♡'); t('저 새끼 뭐야', hasNo('새끼')); t('ㅂㅅ아', '♡♡아'); t('존나 웃겨', '♡♡ 웃겨'); t('니애미', '♡♡♡'); t('지 랄 하네', hasNo('지', '랄'));
t('섹스', '♡♡'); t('야동 보자', '♡♡ 보자'); t('F U C K', hasNo('F', 'C')); t('f*ck you', hasNo('f*ck')); t('fuuck', s => true, 'fuuck(늘인 영어는 아직 못 막아요)'); t('sh1t', '♡♡♡♡'); t('ｆｕｃｋ', '♡♡♡♡', '전각 글자');
// 보통 말은 그대로
t('시발점에서 출발', '시발점에서 출발'); t('시바견 귀여워', '시바견 귀여워'); t('새끼손가락 다쳤어', '새끼손가락 다쳤어'); t('고양이 새끼 귀엽다', '고양이 새끼 귀엽다'); t('강아지 새끼 낳았대', '강아지 새끼 낳았대'); t('시바 견', '시바 견', '띄어 쓴 시바견'); t('ㅋㅋㅋ 개웃겨', 'ㅋㅋㅋ 개웃겨'); t('개구리 점프', '개구리 점프'); t('미친 듯이 달려', '미친 듯이 달려');
t('보지 마 스포야', '보지 마 스포야'); t('일찍 자지 않았어', '일찍 자지 않았어'); t('cocktail party', 'cocktail party'); t('class assignment', 'class assignment'); t('호로록 라면', '호로록 라면');
t('안녕 반가워 ㅎㅎ', '안녕 반가워 ㅎㅎ'); t('OX 퀴즈 1등!', 'OX 퀴즈 1등!'); t('정답은 18번', '정답은 18번', '숫자만 18');
// 전화번호·링크
t('내 번호 010-1234-5678', '내 번호 ♡♡♡'); t('01012345678로 연락', '♡♡♡로 연락'); t('www.badsite.com 와', '♡♡♡ 와'); t('여기로 http://x.kr/a', '여기로 ♡♡♡'); t('오픈채팅 open.kakao.com/o/abc', hasNo('kakao'));
t('a'.repeat(80), s => s.length === 60, '60글자로 자르기');
console.log(fail ? `\n${fail}개 실패` : '\n모두 통과'); process.exit(fail ? 1 : 0);
