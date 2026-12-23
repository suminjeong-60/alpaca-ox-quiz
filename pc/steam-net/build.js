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
// 조작키·이모지·상점·환경설정·친구·넓은 화면 로비는 웹 게임(game.js, desk.js)에 같이 들어 있어요.
function gamePatches(js) {
  const f = 'game.js';
  if (process.env.AOX_TEST) js = patch(js, f, "function setKeysHint() {", "window.__aoxMe = () => me && ({ gx: me.gx, gy: me.gy, fx: me.fx, fy: me.fy, kc: me.kc, sc: me.sc, jc: me.jc || 0, gl: me.gl, ti: me.ti, sp: me.sp });\nwindow.__aoxAcc = () => { const ms = me && me.mesh; if (!ms) return null; const b = new THREE.Box3().setFromObject(ms.pose); const inv = new THREE.Matrix4().copy(ms.pose.matrixWorld).invert(); b.applyMatrix4(inv); return { pos: accPos(ms), box: [b.min.toArray().map(v => +v.toFixed(2)), b.max.toArray().map(v => +v.toFixed(2))], rig: !!(ms.model && ms.model.isSkinnedMesh) || JSON.stringify(Object.keys(ms)), gl: !!ms.gl, ti: !!ms.ti }; };\nwindow.__aoxDbg = () => ({ soc: { ok: SOC.ok, on: Object.assign({}, SOC.on), chans: Object.keys(SOC.chans), note: SOC.note }, friends: Object.keys(store.friends), view, mode, roomCode, hostOpen, roster: roster.map(p => p.name), phase, coins: P.coins, gl: P.gl, ti: P.ti, hat: P.hat, mute: P.mute });\nfunction setKeysHint() {");
  return js;
}

function htmlPatches(h) {
  const f = 'index.html';
  h = patch(h, f, '<link rel="preconnect" href="https://fonts.googleapis.com">\n', '');
  h = patch(h, f, '<link href="https://fonts.googleapis.com/css2?family=Jua&family=Gowun+Dodum&display=swap" rel="stylesheet">',
    '<link href="fonts/jua/index.css" rel="stylesheet"><link href="fonts/gowun-dodum/index.css" rel="stylesheet">');
  h = patch(h, f, '<script src="https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js"></script>', '<script src="vendor/three.min.js"></script>');
  h = patch(h, f, '<script src="https://unpkg.com/peerjs@1.5.4/dist/peerjs.min.js"></script>', '<script src="vendor/peerjs.min.js"></script>');
  h = patch(h, f, '<script src="game.js', '<script src="pc.js"></script>\n<script src="steamnet.js"></script>\n<script src="game.js');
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
  cp(path.join(PC, 'src', 'steamnet.js'), path.join(WEB, 'steamnet.js')); // Steam판 친구 방 연결
  for (const n of ['desk.js', 'desk.css']) cp(path.join(ROOT, n), path.join(WEB, n));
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
  for (const n of ['main.js', 'preload.js', 'steam.js']) cp(path.join(PC, n), path.join(stage, n));
  // Steam 연결 라이브러리(steamworks.js): 이 플랫폼 파일만 넣어요. .node·.dll 은 asar 밖에 풀어 둬야 읽혀요
  const swSrc = path.join(NM, 'steamworks.js'), swDst = path.join(stage, 'node_modules', 'steamworks.js');
  if (fs.existsSync(swSrc)) {
    for (const n of ['index.js', 'package.json', 'LICENSE']) cp(path.join(swSrc, n), path.join(swDst, n));
    const sub = platform === 'win32' ? 'win64' : platform === 'linux' ? 'linux64' : 'osx';
    for (const n of fs.readdirSync(path.join(swSrc, 'dist', sub))) cp(path.join(swSrc, 'dist', sub, n), path.join(swDst, 'dist', sub, n));
  } else console.log('  ※ steamworks.js 가 없어서 Steam 연결 없이 만들어요 (npm install 로 받아요)');
  fs.writeFileSync(path.join(stage, 'package.json'), JSON.stringify({ name: 'alpaca-ox-quiz', productName: pkg.productName, version: pkg.version, description: pkg.description, author: 'Alpaca OX Quiz', main: 'main.js' }, null, 2));
  const [dir] = await packager({
    dir: stage, out: path.join(OUT, 'pack'), platform, arch: 'x64', overwrite: true, asar: { unpack: '**/*.{node,dll,so,dylib}' }, prune: false,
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
