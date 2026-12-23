// 시험판(preview/)을 맨 위 폴더 모양으로 풀어 놓은 사본을 만들어요. 시험할 때(G 폴더)와 웹판으로 옮길 때 써요.
// 쓰기: node tools/preview-as-root.js <새 폴더>     저장소의 파일은 바꾸지 않아요
const fs = require('fs'), path = require('path');
const R = path.join(__dirname, '..'), O = process.argv[2]; if (!O || fs.existsSync(O)) { console.error('아직 없는 새 폴더 이름을 주세요'); process.exit(2); }
fs.mkdirSync(O, { recursive: true });
for (const n of fs.readdirSync(R)) if (/^(questions\.json|manifest\.webmanifest|desk\.css|[a-z-]+-game\.glb|arena-.*\.jpg|load-\d\.jpg|items|props|square|walk)$/.test(n)) fs.cpSync(path.join(R, n), path.join(O, n), { recursive: true });
for (const n of ['game.js', 'desk.js', 'walk.js', 'privacy.html']) fs.copyFileSync(path.join(R, 'preview', n), path.join(O, n));
const h = fs.readFileSync(path.join(R, 'preview', 'index.html'), 'utf8');
const one = (s, a, b) => { if (s.split(a).length !== 2) throw new Error('index.html 에서 한 번만 나와야 해요: ' + a); return s.replace(a, b); };
let t = one(one(h, '<base href="../">', ''), '<title>[시험] 알파카 OX 퀴즈</title>', '<title>알파카 OX 퀴즈</title>'); t = t.split('src="preview/').join('src="');
fs.writeFileSync(path.join(O, 'index.html'), t); console.log('만들었어요:', path.resolve(O), (t.match(/preview\//g) || []).length ? '(preview/ 주소가 아직 남아 있어요)' : '');
