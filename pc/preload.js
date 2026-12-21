// 게임 화면에 PC 기능만 조금 열어 줘요(전체화면, 종료, 웹사이트 열기).
const { contextBridge, ipcRenderer } = require('electron');
const fsCbs = [];
ipcRenderer.on('aox:fullscreen', (e, on) => fsCbs.forEach(f => { try { f(!!on); } catch (err) {} }));
contextBridge.exposeInMainWorld('aoxDesktop', {
  platform: process.platform,
  toggleFullscreen: () => ipcRenderer.send('aox:toggle-fullscreen'),
  setFullscreen: on => ipcRenderer.send('aox:set-fullscreen', !!on),
  isFullscreen: () => ipcRenderer.invoke('aox:is-fullscreen'),
  onFullscreen: f => { if (typeof f === 'function') fsCbs.push(f); },
  quit: () => ipcRenderer.send('aox:quit'),
  openSite: () => ipcRenderer.send('aox:open-site')
});
