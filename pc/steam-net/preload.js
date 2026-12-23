// 게임 화면에 PC 기능만 조금 열어 줘요(전체화면, 종료, 웹사이트 열기).
const { contextBridge, ipcRenderer } = require('electron');
const fsCbs = [];
ipcRenderer.on('aox:fullscreen', (e, on) => fsCbs.forEach(f => { try { f(!!on); } catch (err) {} }));
// Steam 연결(로비·P2P). Steam이 꺼져 있으면 on: false 예요
const steamInfo = (() => { try { return ipcRenderer.sendSync('aox:steam:info') || { on: false }; } catch (e) { return { on: false }; } })();
const steamCbs = { packet: [], members: [], invited: [] };
for (const k of Object.keys(steamCbs)) ipcRenderer.on('aox:steam:' + k, (e, v) => steamCbs[k].forEach(f => { try { f(v); } catch (err) {} }));
contextBridge.exposeInMainWorld('aoxSteam', {
  on: !!steamInfo.on, me: steamInfo.me || '', name: steamInfo.name || '',
  host: code => ipcRenderer.invoke('aox:steam:host', String(code)),
  find: code => ipcRenderer.invoke('aox:steam:find', String(code)),
  joinInvite: id => ipcRenderer.invoke('aox:steam:joinInvite', String(id)),
  send: (to, s) => ipcRenderer.send('aox:steam:send', String(to), String(s)),
  leave: () => ipcRenderer.send('aox:steam:leave'),
  invite: () => ipcRenderer.send('aox:steam:invite'),
  onPacket: f => { if (typeof f === 'function') steamCbs.packet.push(f); },
  onMembers: f => { if (typeof f === 'function') steamCbs.members.push(f); },
  onInvited: f => { if (typeof f === 'function') steamCbs.invited.push(f); }
});
contextBridge.exposeInMainWorld('aoxDesktop', {
  platform: process.platform,
  toggleFullscreen: () => ipcRenderer.send('aox:toggle-fullscreen'),
  setFullscreen: on => ipcRenderer.send('aox:set-fullscreen', !!on),
  isFullscreen: () => ipcRenderer.invoke('aox:is-fullscreen'),
  onFullscreen: f => { if (typeof f === 'function') fsCbs.push(f); },
  quit: () => ipcRenderer.send('aox:quit'),
  openSite: () => ipcRenderer.send('aox:open-site')
});
