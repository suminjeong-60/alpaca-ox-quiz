// 스토어 캡슐 이미지 초안 만들기:  npx electron test/capsules.js <저장폴더>   (node build.js web 먼저)
const { app, BrowserWindow } = require('electron');
const fs = require('fs'), path = require('path');
const OUTD = path.resolve(process.argv[process.argv.length - 1]); fs.mkdirSync(OUTD, { recursive: true });
const WEB = path.join(__dirname, '..', 'app', 'web');
const SIZES = [
  ['header_capsule', 920, 430, 'load-1.jpg', 'c'], ['small_capsule', 462, 174, 'load-1.jpg', 'c'],
  ['main_capsule', 1232, 706, 'load-2.jpg', 'c'], ['vertical_capsule', 748, 896, 'load-3.jpg', 'v'],
  ['library_capsule', 600, 900, 'load-3.jpg', 'v'], ['library_header', 920, 430, 'load-1.jpg', 'c'],
  ['library_hero', 3840, 1240, 'load-2.jpg', 'none'], ['library_logo', 1280, 720, null, 'logo'],
  ['page_background', 1438, 810, 'load-2.jpg', 'none'], ['community_icon', 184, 184, null, 'icon']
];
const f = n => 'file://' + path.join(WEB, n);
function html(w, h, bg, kind) {
  const fs1 = Math.round(Math.min(w * 0.13, h * (kind === 'v' ? 0.12 : 0.24)));
  const title = `<div class="t" style="font-size:${kind === 'logo' ? 230 : fs1}px">알파카 <b>O</b><i>X</i><br>퀴즈</div>`;
  return `<!doctype html><html><head><meta charset="utf-8"><link rel="stylesheet" href="${f('fonts/jua/index.css')}"><style>
  html,body{margin:0;width:${w}px;height:${h}px;overflow:hidden;background:${kind === 'logo' ? 'transparent' : '#9fdcff'}}
  .bg{position:absolute;inset:0;background:url('${bg ? f(bg) : ''}') center/cover no-repeat}
  .shade{position:absolute;inset:0;background:${kind === 'v' ? 'linear-gradient(180deg,rgba(255,255,255,.55),rgba(255,255,255,0) 45%)' : 'linear-gradient(90deg,rgba(255,255,255,.6),rgba(255,255,255,0) 55%)'}}
  .t{position:absolute;font-family:Jua;color:#2b2340;line-height:.95;-webkit-text-stroke:${Math.max(2, fs1 * 0.06)}px #fff;paint-order:stroke fill;text-shadow:0 ${fs1 * 0.05}px 0 rgba(60,40,20,.25);
     ${kind === 'v' ? 'top:5%;left:0;right:0;text-align:center' : kind === 'logo' ? 'inset:0;display:grid;place-items:center;text-align:center' : 'left:5%;top:50%;transform:translateY(-50%)'}}
  .t b{color:#2f8cff;font-weight:400}.t i{color:#ff4d6d;font-style:normal}
  .ic{position:absolute;inset:0;background:url('${f('../../assets/icon.png')}') center/cover}
  </style></head><body>${kind === 'icon' ? '<div class="ic"></div>' : `<div class="bg"></div>${kind === 'c' || kind === 'v' ? '<div class="shade"></div>' : ''}${kind === 'none' ? '' : title}`}</body></html>`;
}
app.on('window-all-closed', () => {});
app.whenReady().then(async () => {
  for (const [name, w, h, bg, kind] of SIZES) {
    const win = new BrowserWindow({ show: false, width: w, height: h, useContentSize: true, transparent: kind === 'logo', frame: false, webPreferences: { offscreen: true, deviceScaleFactor: 1 } });
    win.webContents.setFrameRate(5);
    const file = path.join(OUTD, '_' + name + '.html'); fs.writeFileSync(file, html(w, h, bg, kind));
    await win.loadFile(file); await win.webContents.executeJavaScript('document.fonts.ready.then(()=>1)'); await new Promise(r => setTimeout(r, 800));
    const img = await win.webContents.capturePage({ x: 0, y: 0, width: w, height: h });
    fs.writeFileSync(path.join(OUTD, `${name}_${w}x${h}.png`), img.toPNG()); fs.unlinkSync(file); win.destroy();
    console.log(name, img.getSize());
  }
  app.exit(0);
});
