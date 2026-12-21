// 알파카 OX 퀴즈 PC 빌드 스크립트
//   node build.js web    → app/web 에 웹 게임 + PC용 수정본 모으기 (저장소 루트의 웹 게임을 그대로 가져와요)
//   node build.js all    → web + 윈도우 64비트 빌드(out/win) + 스팀 업로드 폴더(out/steam) + zip
//   node build.js linux  → web + 리눅스 빌드(시험용)
// 웹 게임(index.html, game.js)은 고치지 않아요. PC에서만 필요한 차이는 아래 PATCH 로 빌드 때 적용해요.
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const PC = __dirname;
const ROOT = path.resolve(PC, process.env.AOX_WEB_SRC || '..');   // 웹 게임 원본 폴더
const WEB = path.join(PC, 'app', 'web');
const OUT = path.join(PC, 'out');
const pkg = require('./package.json');
const NM = path.join(PC, 'node_modules');

function rmrf(p) { fs.rmSync(p, { recursive: true, force: true }); }
function cp(a, b) { fs.mkdirSync(path.dirname(b), { recursive: true }); fs.copyFileSync(a, b); }
function patch(text, file, from, to, opt = {}) {
  const n = text.split(from).length - 1;
  if (opt.soft) { if (n === 0) console.warn(`  (건너뜀) ${file}: ${from.slice(0, 50)}`); return text.split(from).join(to); }
  if (n !== 1) throw new Error(`${file}: 고칠 곳을 ${n}번 찾았어요(1번이어야 해요): ${from.slice(0, 80)}`);
  return text.replace(from, () => to);
}

// ---------- PC에서만 다른 점 ----------
const EXTRA_EMOS = [['👍', '좋아'], ['👋', '안녕'], ['😎', '멋짐'], ['😍', '반함'], ['😱', '깜짝'], ['🤔', '생각'], ['🥳', '축하'], ['😭', '엉엉'], ['🙏', '부탁'], ['🔥', '불타'], ['❤️', '하트'], ['🤣', '빵터짐'], ['😴', '졸림'], ['👏', '박수'], ['💪', '힘내'], ['🎉', '파티']];
const PC_KEYS = '이동: 방향키 · 방향만: Shift+방향키 · 점프: Q · 침뱉기: W · 뒷발차기: E·스페이스 · 뒤로 돌기: R · 이모지: 1~5 · 메뉴: Esc · 전체화면: F11';

function gamePatches(js) {
  const f = 'game.js';
  // 1) 이동은 방향키만 (W·E·R을 기술에 써야 해서 WASD 이동은 뺌)
  js = patch(js, f,
    "const KEYMAP = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0], w: [0, -1], s: [0, 1], a: [-1, 0], d: [1, 0], W: [0, -1], S: [0, 1], A: [-1, 0], D: [1, 0] };",
    "const KEYMAP = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] };");
  // 2) 한글 입력 상태에서도 Q·W·E·R이 먹게 키 위치(code)로 읽기
  js = patch(js, f,
    "const CODEK = { KeyW: 'w', KeyA: 'a', KeyS: 's', KeyD: 'd', KeyJ: 'j', KeyK: 'k', KeyL: 'l' };",
    "const CODEK = { KeyQ: 'q', KeyW: 'w', KeyE: 'e', KeyR: 'r', KeyA: 'a', KeyS: 's', KeyD: 'd', KeyJ: 'j', KeyK: 'k', KeyL: 'l', KeyB: 'b' };");
  // 3) Q 점프, W 침뱉기, E 뒷발차기, R 뒤로 돌기
  js = patch(js, f,
    "if (ev.key === 'j' || ev.key === 'J') { act('spit'); ev.preventDefault(); }",
    "if (ev.key === 'q') { act('jump'); ev.preventDefault(); } if (ev.key === 'w') { act('spit'); ev.preventDefault(); } if (ev.key === 'e') { act('kick'); ev.preventDefault(); } if (ev.key === 'r') { act('turn'); ev.preventDefault(); }\n  if (ev.key === 'j' || ev.key === 'J') { act('spit'); ev.preventDefault(); }");
  // 4) 숫자 1~5: 내가 고른 이모지
  js = patch(js, f, "sendEmo(+ev.key)", "sendEmo(emoSlotK(+ev.key))");
  // 5) 고를 수 있는 이모지 늘리기 (1~5번은 웹과 같아서 웹 친구와 같이 해도 그대로 보여요)
  js = patch(js, f, "{ e: '😄', n: '기쁨' }];", "{ e: '😄', n: '기쁨' }, " + EXTRA_EMOS.map(([e, n]) => `{ e: '${e}', n: '${n}' }`).join(', ') + "];");
  // 6) 이모지 바를 단축키 5칸으로, 설정은 PC 로비(pc.js)에서
  js = patch(js, f,
    "[...$('emoBar').children].forEach(b => b.addEventListener('click', ev => { ev.preventDefault(); sendEmo(+b.dataset.k); }));",
    `[...$('emoBar').children].forEach(b => b.addEventListener('click', ev => { ev.preventDefault(); sendEmo(+b.dataset.k); }));
const EMO_DEF = [1, 2, 3, 4, 5];
function emoSlots() { try { const a = JSON.parse(localStorage.getItem('aoxEmoKeys') || 'null'); if (Array.isArray(a) && a.length === 5) return a.map((k, i) => EMOS[k | 0] ? k | 0 : EMO_DEF[i]); } catch (e) {} return EMO_DEF.slice(); }
function emoSlotK(n) { return emoSlots()[n - 1] || n; }
function emoBarBuild() { const s = emoSlots(); $('emoBar').innerHTML = s.map((k, i) => \`<button data-k="\${k}" aria-label="\${EMOS[k].n}">\${EMOS[k].e}<small>\${i + 1} \${EMOS[k].n}</small></button>\`).join(''); [...$('emoBar').children].forEach(b => b.addEventListener('click', ev => { ev.preventDefault(); sendEmo(+b.dataset.k); })); }
emoBarBuild();
window.aoxEmo = { list: EMOS.map((x, i) => x && { k: i, e: x.e, n: x.n }).filter(Boolean), slots: emoSlots, set(slot, k) { const s = emoSlots(); if (slot >= 0 && slot < 5 && EMOS[k]) { s[slot] = k; try { localStorage.setItem('aoxEmoKeys', JSON.stringify(s)); } catch (e) {} emoBarBuild(); } } };`);
  // 7) 로비 캐릭터를 화면 가운데에 (PC 로비는 양옆에 메뉴가 있어요)
  js = patch(js, f, "camera.setViewOffset(vw, vh, Math.min(220, vw * 0.25), 0, vw, vh)", "camera.setViewOffset(vw, vh, 0, 0, vw, vh)");
  // 7-2) 게임 중 넓은 화면: 경기장을 조금 아래로 내려 빈 바닥을 줄이기
  js = patch(js, f, "else if (camera.view && camera.view.enabled) camera.clearViewOffset();", "else if (!narrow) camera.setViewOffset(vw, vh, 0, -vh * 0.09, vw, vh); else if (camera.view && camera.view.enabled) camera.clearViewOffset();");
  // 8) 화면 아래 조작 안내
  js = patch(js, f, "`이동: 방향키·WASD · 방향만: Shift+방향키 · ${S.A}: 스페이스 · ${S.B}: J · 점프: L · 뒤로 돌기: B · 이모지: 1~5`",
    "`이동: 방향키 · 방향만: Shift+방향키 · 점프: Q · ${S.B}: W · ${S.A}: E·스페이스 · 뒤로 돌기: R · 이모지: 1~5 · 메뉴: Esc`");
  if (process.env.AOX_TEST) js = patch(js, f, "function setKeysHint() {", "window.__aoxMe = () => me && ({ gx: me.gx, gy: me.gy, fx: me.fx, fy: me.fy, kc: me.kc, sc: me.sc, jc: me.jc || 0 });\nfunction setKeysHint() {");
  // 9) 초대 링크는 게임 웹사이트 주소로 (친구는 웹이나 PC로 들어와요)
  js = patch(js, f, "location.origin + location.pathname + '?room='", "SITE + '?room='");
  return js;
}

function htmlPatches(h) {
  const f = 'index.html';
  h = patch(h, f, '<link rel="preconnect" href="https://fonts.googleapis.com">\n', '');
  h = patch(h, f, '<link href="https://fonts.googleapis.com/css2?family=Jua&family=Gowun+Dodum&display=swap" rel="stylesheet">',
    '<link href="fonts/jua/index.css" rel="stylesheet"><link href="fonts/gowun-dodum/index.css" rel="stylesheet">');
  h = patch(h, f, '<script src="https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js"></script>', '<script src="vendor/three.min.js"></script>');
  h = patch(h, f, '<script src="https://unpkg.com/peerjs@1.5.4/dist/peerjs.min.js"></script>', '<script src="vendor/peerjs.min.js"></script>');
  h = patch(h, f, '<script src="game.js', '<script src="pc.js"></script>\n<script src="game.js');
  h = patch(h, f, '</head>', '<link href="pc.css" rel="stylesheet">\n</head>');
  h = h.replace(/(<div class="keys" id="keys">)[^<]*(<\/div>)/, (m, a, b) => a + PC_KEYS + b);
  // 규칙 설명의 키 이름 (없으면 건너뜀)
  for (const [a, b] of [['방향키(WASD)로 움직이고 스페이스로 뒷발차기를 해요', '방향키로 움직이고 E(또는 스페이스)로 뒷발차기를 해요'], ['L(폰은 점프 버튼)로', 'Q(폰은 점프 버튼)로'], ['B키나', 'R키나'], ['J로 침을 뱉어요', 'W로 침을 뱉어요'], ['스페이스·J 또는', 'E·W 또는']]) h = patch(h, f, a, b, { soft: true });
  return h;
}

function buildWeb() {
  console.log('▶ 웹 게임 모으기:', ROOT);
  rmrf(WEB); fs.mkdirSync(WEB, { recursive: true });
  const files = fs.readdirSync(ROOT).filter(n => /^(questions\.json|[a-z]+-game\.glb|arena-[a-z]+\.jpg|load-\d\.jpg)$/.test(n));
  for (const n of files) cp(path.join(ROOT, n), path.join(WEB, n));
  const js = fs.readFileSync(path.join(ROOT, 'game.js'), 'utf8');
  for (const m of js.matchAll(/url: '([a-z0-9-]+\.glb)'/g)) if (!files.includes(m[1])) throw new Error('모델 파일이 없어요: ' + m[1]);
  fs.writeFileSync(path.join(WEB, 'game.js'), gamePatches(js));
  fs.writeFileSync(path.join(WEB, 'index.html'), htmlPatches(fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8')));
  cp(path.join(PC, 'src', 'pc.js'), path.join(WEB, 'pc.js'));
  cp(path.join(PC, 'src', 'pc.css'), path.join(WEB, 'pc.css'));
  // 인터넷 없이도 열리게 라이브러리·글꼴을 함께 넣기
  cp(path.join(NM, 'three', 'build', 'three.min.js'), path.join(WEB, 'vendor', 'three.min.js'));
  cp(path.join(NM, 'peerjs', 'dist', 'peerjs.min.js'), path.join(WEB, 'vendor', 'peerjs.min.js'));
  for (const fnt of ['jua', 'gowun-dodum']) {
    const src = path.join(NM, '@fontsource', fnt), dst = path.join(WEB, 'fonts', fnt);
    const css = fs.readFileSync(path.join(src, 'index.css'), 'utf8').replace(/,\s*url\([^)]*\.woff\) format\('woff'\)/g, '');
    fs.mkdirSync(path.join(dst, 'files'), { recursive: true });
    fs.writeFileSync(path.join(dst, 'index.css'), css);
    for (const m of css.matchAll(/url\(\.\/files\/([^)]+\.woff2)\)/g)) cp(path.join(src, 'files', m[1]), path.join(dst, 'files', m[1]));
    cp(path.join(src, 'LICENSE'), path.join(dst, 'LICENSE-OFL.txt'));
  }
  const bytes = files.concat(['game.js', 'index.html']).reduce((s, n) => s + fs.statSync(path.join(WEB, n)).size, 0);
  console.log(`  파일 ${files.length + 2}개 + 라이브러리·글꼴, 약 ${(bytes / 1e6).toFixed(1)}MB`);
}

async function pack(platform) {
  const { packager } = require('@electron/packager');
  const stage = path.join(OUT, 'stage');
  rmrf(stage); fs.mkdirSync(stage, { recursive: true });
  for (const n of ['main.js', 'preload.js']) cp(path.join(PC, n), path.join(stage, n));
  fs.writeFileSync(path.join(stage, 'package.json'), JSON.stringify({ name: 'alpaca-ox-quiz', productName: pkg.productName, version: pkg.version, description: pkg.description, author: 'Alpaca OX Quiz', main: 'main.js' }, null, 2));
  const [dir] = await packager({
    dir: stage, out: path.join(OUT, 'pack'), platform, arch: 'x64', overwrite: true, asar: true, prune: false,
    name: 'AlpacaOXQuiz', executableName: 'AlpacaOXQuiz', appVersion: pkg.version, electronVersion: require(path.join(NM, 'electron', 'package.json')).version,
    extraResource: [WEB], appCopyright: 'Alpaca OX Quiz'
  });
  rmrf(stage);
  return dir;
}

// 윈도우 exe에 아이콘·이름 넣기 (wine 없이)
async function setExeInfo(exe) {
  const ResEdit = require('resedit'); const PE = require('pe-library');
  const data = fs.readFileSync(exe);
  const exeObj = PE.NtExecutable.from(data, { ignoreCert: true });
  const res = PE.NtExecutableResource.from(exeObj);
  const ico = ResEdit.Data.IconFile.from(fs.readFileSync(path.join(PC, 'assets', 'icon.ico')));
  ResEdit.Resource.IconGroupEntry.replaceIconsForResource(res.entries, 1, 1033, ico.icons.map(i => i.data));
  const vi = ResEdit.Resource.VersionInfo.fromEntries(res.entries)[0];
  const v = pkg.version.split('.').map(Number);
  vi.setFileVersion(v[0], v[1], v[2], 0, 1033); vi.setProductVersion(v[0], v[1], v[2], 0, 1033);
  vi.setStringValues({ lang: 1033, codepage: 1200 }, { FileDescription: '알파카 OX 퀴즈', ProductName: '알파카 OX 퀴즈', OriginalFilename: 'AlpacaOXQuiz.exe', InternalName: 'AlpacaOXQuiz', CompanyName: 'Alpaca OX Quiz', LegalCopyright: 'Alpaca OX Quiz' });
  vi.outputToResourceEntries(res.entries);
  res.outputResource(exeObj);
  fs.writeFileSync(exe, Buffer.from(exeObj.generate()));
}

async function main() {
  const what = process.argv[2] || 'web';
  buildWeb();
  if (what === 'web') return;
  if (what === 'linux') { console.log('▶ 리눅스 빌드:', await pack('linux')); return; }
  console.log('▶ 윈도우 64비트 빌드');
  const dir = await pack('win32');
  await setExeInfo(path.join(dir, 'AlpacaOXQuiz.exe'));
  // 스팀 업로드 폴더: out/steam/content/windows = 게임 폴더 그대로
  const steam = path.join(OUT, 'steam'); rmrf(steam);
  fs.mkdirSync(path.join(steam, 'content'), { recursive: true });
  fs.cpSync(dir, path.join(steam, 'content', 'windows'), { recursive: true });
  fs.cpSync(path.join(PC, 'steam', 'scripts'), path.join(steam, 'scripts'), { recursive: true });
  fs.mkdirSync(path.join(steam, 'output'), { recursive: true });
  const zip = path.join(OUT, `AlpacaOXQuiz-win64-${pkg.version}.zip`); rmrf(zip);
  execFileSync('zip', ['-qr9', zip, '.'], { cwd: dir });
  console.log('✔ 완료:', dir, '\n  ', zip, (fs.statSync(zip).size / 1e6).toFixed(1) + 'MB\n  ', steam);
}
main().catch(e => { console.error('✖', e.message); process.exit(1); });
