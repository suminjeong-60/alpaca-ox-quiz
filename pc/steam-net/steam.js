// Steam 연결(메인 프로세스): Steam 로비로 친구를 찾고, Steam P2P(밸브 중계망 포함)로 게임 메시지를 주고받아요.
// Steam이 꺼져 있거나 앱 ID가 없으면 조용히 꺼지고, 게임은 웹판과 같은 연결(직접 연결·Cloudflare 중계)을 써요.
// 앱 ID: Steam에서 실행하면 자동. 개발 중에는 환경변수 AOX_STEAM_APPID(시험용 480) 또는 exe 옆 steam_appid.txt.
const { ipcMain } = require('electron');

const LOBBY_MAX = 12;
let sw = null, client = null, lobby = null, win = null, pump = 0;
const handles = [];

function start() {
  if (client) return true;
  try {
    sw = require('steamworks.js');
    const id = parseInt(process.env.AOX_STEAM_APPID || '', 10);
    client = Number.isFinite(id) && id > 0 ? sw.init(id) : sw.init();
    sw.electronEnableSteamOverlay(); // 창 위에 Steam 오버레이(Shift+Tab, 친구 초대 창)
  } catch (e) { client = null; return false; }
  return true;
}

const send = (ch, v) => { try { if (win && !win.isDestroyed()) win.webContents.send(ch, v); } catch (e) {} };
const sid = p => p && p.steamId64 !== undefined ? String(p.steamId64) : String(p);
const members = () => { try { return lobby ? lobby.getMembers().map(sid) : []; } catch (e) { return []; } };
const ownerOf = l => { try { return sid(l.getOwner()); } catch (e) { return ''; } };

function leave() { if (lobby) { try { lobby.leave(); } catch (e) {} lobby = null; } }

function setup(window) {
  win = window;
  if (!start()) { ipcMain.on('aox:steam:info', e => { e.returnValue = { on: false }; }); return; }
  const C = sw.SteamCallback || (client.callback && client.callback.SteamCallback) || {};
  const reg = (k, f) => { try { handles.push(client.callback.register(k, f)); } catch (e) {} };
  // 같은 로비 사람이 보낸 P2P 요청만 받아요
  reg(C.P2PSessionRequest ?? 6, v => { const r = String(v.remote); if (members().includes(r)) client.networking.acceptP2PSession(BigInt(r)); });
  reg(C.LobbyChatUpdate ?? 5, v => { if (lobby && String(v.lobby) === String(lobby.id)) send('aox:steam:members', { members: members(), owner: ownerOf(lobby) }); });
  reg(C.GameLobbyJoinRequested ?? 8, v => send('aox:steam:invited', { lobby: String(v.lobby_steam_id) })); // Steam 친구 초대로 들어왔을 때
  // 받은 P2P 메시지를 화면 쪽으로 넘겨요
  pump = setInterval(() => {
    try {
      client.runCallbacks && client.runCallbacks();
      for (let n = client.networking.isP2PPacketAvailable(), k = 0; n > 0 && k < 200; n = client.networking.isP2PPacketAvailable(), k++) {
        const p = client.networking.readP2PPacket(n); const from = sid(p.steamId);
        if (members().includes(from)) send('aox:steam:packet', { from, data: p.data.toString('utf8') });
      }
    } catch (e) {}
  }, 8);

  ipcMain.on('aox:steam:info', e => { let me = '', name = ''; try { me = sid(client.localplayer.getSteamId()); name = client.localplayer.getName(); } catch (er) {} e.returnValue = { on: true, me, name }; });
  // 방장: 방 코드를 붙인 로비를 열어요
  ipcMain.handle('aox:steam:host', async (e, code) => {
    leave();
    const l = await client.matchmaking.createLobby(2 /* Public: 방 코드로 찾을 수 있게 */, LOBBY_MAX);
    l.mergeFullData({ aox: '1', code: String(code).toUpperCase() }); l.setJoinable(true); lobby = l;
    return { lobby: String(l.id), owner: ownerOf(l) };
  });
  // 손님: 방 코드로 로비를 찾아 들어가요(없으면 null)
  ipcMain.handle('aox:steam:find', async (e, code) => {
    leave(); code = String(code).toUpperCase();
    const list = await client.matchmaking.getLobbies();
    const hit = list.find(l => { try { return l.getData('aox') === '1' && l.getData('code') === code; } catch (er) { return false; } });
    if (!hit) return null;
    const l = await hit.join(); lobby = l;
    return { lobby: String(l.id), owner: ownerOf(l), members: members() };
  });
  // Steam 친구 초대로 받은 로비에 들어가서 방 코드를 알려 줘요
  ipcMain.handle('aox:steam:joinInvite', async (e, id) => {
    leave(); const l = await client.matchmaking.joinLobby(BigInt(id)); lobby = l;
    return { lobby: String(l.id), owner: ownerOf(l), code: l.getData('code') || '' };
  });
  ipcMain.on('aox:steam:send', (e, to, s) => { try { if (members().includes(String(to)) && typeof s === 'string' && s.length < 900000) client.networking.sendP2PPacket(BigInt(to), 2 /* Reliable */, Buffer.from(s, 'utf8')); } catch (er) {} });
  ipcMain.on('aox:steam:leave', () => leave());
  ipcMain.on('aox:steam:invite', () => { try { if (lobby) lobby.openInviteDialog(); } catch (e) {} });
}

function stop() { clearInterval(pump); leave(); for (const h of handles) { try { h.disconnect(); } catch (e) {} } }

module.exports = { setup, stop, start };
