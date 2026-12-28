// PeerJS 連線包裝（房主權威式 P2P）
const PREFIX = 'foolsparty-room-';
export const peerIdFor = code => PREFIX + code.toLowerCase();

function PeerCtor() {
  if (!window.Peer) throw new Error('連線元件沒有載入，請檢查網路後重新整理。');
  return window.Peer;
}

export function openPeer(id) {
  return new Promise((resolve, reject) => {
    const Peer = PeerCtor();
    const peer = id ? new Peer(id, { debug: 1 }) : new Peer({ debug: 1 });
    let done = false;
    const t = setTimeout(() => { if (!done) { done = true; try { peer.destroy(); } catch { /* */ } reject(Object.assign(new Error('連線伺服器沒有回應'), { type: 'timeout' })); } }, 12000);
    peer.on('open', () => { if (done) return; done = true; clearTimeout(t); resolve(peer); });
    peer.on('error', err => { if (done) return; done = true; clearTimeout(t); try { peer.destroy(); } catch { /* */ } reject(err); });
  });
}

export function connectTo(peer, code, timeout = 9000) {
  return new Promise((resolve, reject) => {
    const conn = peer.connect(peerIdFor(code), { reliable: true });
    let done = false;
    const fail = err => { if (done) return; done = true; clearTimeout(t); peer.off?.('error', onErr); try { conn?.close(); } catch { /* */ } reject(err); };
    const onErr = err => fail(err);
    if (!conn) { reject(Object.assign(new Error('還沒連上連線伺服器'), { type: 'disconnected' })); return; }
    const t = setTimeout(() => fail(Object.assign(new Error('找不到房間'), { type: 'timeout' })), timeout);
    peer.on('error', onErr);
    conn.on('open', () => { if (done) return; done = true; clearTimeout(t); peer.off?.('error', onErr); resolve(conn); });
    conn.on('error', fail);
  });
}
