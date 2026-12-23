// 알파카 OX 퀴즈 PC(Windows) 버전 — Electron 메인 프로세스
// 웹 게임(app/web)을 app://game/ 주소로 띄워요. 인터넷 없이도 혼자 하기는 돼요(친구 방만 인터넷 필요).
const { app, BrowserWindow, protocol, net, shell, ipcMain, Menu, powerSaveBlocker } = require('electron');
const path = require('path');
const fs = require('fs');
const { pathToFileURL } = require('url');
const steam = require('./steam'); // Steam 로비·P2P(Steam이 꺼져 있으면 조용히 꺼져요)

const SCHEME = 'app', HOST = 'game';
const WEB_DIR = app.isPackaged ? path.join(process.resourcesPath, 'web') : path.join(__dirname, 'app', 'web');
const SITE = 'https://suminjeong-60.github.io/alpaca-ox-quiz/';

// 스팀 오버레이(Shift+Tab)가 Electron 창 위에 그려지게 하는 설정
app.commandLine.appendSwitch('in-process-gpu');
app.commandLine.appendSwitch('disable-direct-composition');
// 방장이 다른 창을 봐도 게임이 멈추지 않게
app.commandLine.appendSwitch('disable-renderer-backgrounding');
app.commandLine.appendSwitch('disable-background-timer-throttling');
app.commandLine.appendSwitch('disable-backgrounding-occluded-windows');
app.commandLine.appendSwitch('disable-component-update');
if (process.env.AOX_SOFTWARE_GL) { app.commandLine.appendSwitch('use-angle', 'swiftshader'); app.commandLine.appendSwitch('enable-unsafe-swiftshader'); }

protocol.registerSchemesAsPrivileged([{ scheme: SCHEME, privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true, stream: true } }]);

if (!app.requestSingleInstanceLock()) { app.quit(); }
steam.start(); // 오버레이 설정 때문에 창을 만들기 전에 켜요

// 설정(전체화면 여부, 창 크기) 저장
const settingsFile = () => path.join(app.getPath('userData'), 'pc-settings.json');
function loadSettings() { try { return JSON.parse(fs.readFileSync(settingsFile(), 'utf8')); } catch (e) { return { fullscreen: true, w: 1280, h: 720 }; } }
function saveSettings(s) { try { fs.writeFileSync(settingsFile(), JSON.stringify(s)); } catch (e) {} }

let win = null;
const settings = { fullscreen: true, w: 1280, h: 720 };

function setFull(on) {
  if (!win) return;
  win.setFullScreen(!!on);
}

function createWindow() {
  Object.assign(settings, loadSettings());
  win = new BrowserWindow({
    width: settings.w || 1280, height: settings.h || 720, minWidth: 960, minHeight: 540,
    fullscreen: !!settings.fullscreen, backgroundColor: '#9fdcff', title: '알파카 OX 퀴즈', show: false,
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false, sandbox: true,
      backgroundThrottling: false, devTools: !app.isPackaged || !!process.env.AOX_DEVTOOLS, spellcheck: false
    }
  });
  win.once('ready-to-show', () => win.show());
  steam.setup(win);
  const sendFs = () => { settings.fullscreen = win.isFullScreen(); saveSettings(settings); win.webContents.send('aox:fullscreen', settings.fullscreen); };
  win.on('enter-full-screen', sendFs); win.on('leave-full-screen', sendFs);
  win.on('resize', () => { if (!win.isFullScreen() && !win.isMaximized()) { const [w, h] = win.getSize(); settings.w = w; settings.h = h; saveSettings(settings); } });

  // 게임 밖 주소는 기본 웹브라우저로 열기, 창 안에서는 게임 화면만
  win.webContents.setWindowOpenHandler(({ url }) => { if (/^https:\/\//.test(url)) shell.openExternal(url); return { action: 'deny' }; });
  win.webContents.on('will-navigate', (ev, url) => { if (!url.startsWith(`${SCHEME}://${HOST}/`)) { ev.preventDefault(); if (/^https:\/\//.test(url)) shell.openExternal(url); } });

  // F11, Alt+Enter: 전체화면 전환 (게임 쪽 키 처리보다 먼저)
  win.webContents.on('before-input-event', (ev, input) => {
    if (input.type !== 'keyDown') return;
    if (input.key === 'F11' || (input.alt && input.key === 'Enter')) { ev.preventDefault(); setFull(!win.isFullScreen()); }
    if (input.key === 'F12' && !app.isPackaged) win.webContents.toggleDevTools();
  });
  win.loadURL(`${SCHEME}://${HOST}/index.html`);
  // 자체 점검: AOX_SELFTEST=결과파일 로 실행하면 로비가 뜨는지 확인하고 닫혀요
  if (process.env.AOX_SELFTEST) {
    const t0 = Date.now();
    const tick = async () => {
      let ok = false; try { ok = await win.webContents.executeJavaScript("!document.getElementById('lobby').classList.contains('hide') && !!document.getElementById('pcTop')"); } catch (e) {}
      if (ok || Date.now() - t0 > 90000) { fs.writeFileSync(process.env.AOX_SELFTEST, JSON.stringify({ ok, ms: Date.now() - t0, web: WEB_DIR, packaged: app.isPackaged })); app.quit(); } else setTimeout(tick, 1000);
    };
    win.webContents.once('did-finish-load', tick);
  }
}

ipcMain.on('aox:toggle-fullscreen', () => setFull(!(win && win.isFullScreen())));
ipcMain.on('aox:set-fullscreen', (e, on) => setFull(on));
ipcMain.handle('aox:is-fullscreen', () => !!(win && win.isFullScreen()));
ipcMain.on('aox:quit', () => app.quit());
ipcMain.on('aox:open-site', () => shell.openExternal(SITE));

app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });

app.whenReady().then(() => {
  Menu.setApplicationMenu(null);
  const root = path.resolve(WEB_DIR);
  protocol.handle(SCHEME, req => {
    const u = new URL(req.url);
    let rel = decodeURIComponent(u.pathname);
    if (rel === '/' || rel === '') rel = '/index.html';
    const file = path.resolve(root, '.' + rel);
    if (u.host !== HOST || (file !== root && !file.startsWith(root + path.sep)) || !fs.existsSync(file)) return new Response('not found', { status: 404 });
    return net.fetch(pathToFileURL(file).toString());
  });
  powerSaveBlocker.start('prevent-display-sleep');
  createWindow();
});
app.on('window-all-closed', () => app.quit());
app.on('will-quit', () => steam.stop());
