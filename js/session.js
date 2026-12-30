// 房間與遊戲的連線邏輯：房主（HostSession）、訪客（GuestSession）、單人或接手（LocalSession）
import { VERSION } from './version.js';
import { RULES, COLORS, ANIMALS, JOBS, MOD_CAP, baseOf, PAIR_OF, STATS } from './data.js';
import { createGame, step, applyAction, shiftDeadlines, setAI, P } from './engine.js';
import { openPeer, connectTo, peerIdFor } from './net.js';
import { genCode, genToken, store, cmpVersion } from './util.js';

const PING_MS = 2000, DEAD_MS = 8000, COUNTDOWN_MS = 3000;
const HOLD_MS = 15000; // 在房間裡斷線的人，座位留這麼久等他連回來
const AWAY_GAP = 5000, AWAY_HOLD = 45000; // 房主自己離開過（計時器停了這麼久）：回來後座位多留一陣子，讓大家連回來

// 記在裝置上的識別碼：連回來時靠它認出是同一個人（不看名字）。
// 同一個瀏覽器開兩個分頁時，先問問其他分頁有沒有正在用，有的話這個分頁換一個新的，才不會搶別人的座位。
const inUse = new Set(); let tabs = null; const askId = Math.random().toString(36).slice(2);
try { tabs = new BroadcastChannel('foolsparty.next.token'); tabs.onmessage = e => { const m = e.data; if (m?.ask && inUse.has(m.ask)) tabs.postMessage({ mine: m.ask, to: m.from }); else if (m?.mine && m.to === askId) tabs.busy?.add(m.mine); }; } catch { /* 沒有就不問 */ }
export async function usedByOtherTab(token) {
  if (!tabs || !token) return false;
  tabs.busy = new Set(); tabs.postMessage({ ask: token, from: askId });
  await new Promise(ok => setTimeout(ok, 200));
  return tabs.busy.has(token);
}

class Emitter {
  constructor() { this.handlers = {}; }
  on(ev, fn) { (this.handlers[ev] ||= []).push(fn); return this; }
  emit(ev, ...a) { for (const fn of this.handlers[ev] || []) try { fn(...a); } catch (e) { console.error(e); } }
}

function snapshot(s) { const { ai, ...rest } = s; void ai; return rest; }

function aiPlayers(n, taken) {
  const free = COLORS.filter(c => !taken.includes(c.id));
  const names = ANIMALS.slice().sort(() => Math.random() - 0.5);
  const jobIds = Object.keys(JOBS);
  return Array.from({ length: n }, (_, i) => {
    // 電腦隊友隨機職業，自由點加在職業那一組能力
    const job = jobIds[Math.floor(Math.random() * jobIds.length)];
    const m = JOBS[job].main;
    const pair = PAIR_OF[m];
    const alloc = { str: 1, end: 1, int: 1, spi: 1, agi: 1, dex: 1 };
    alloc[m] += 3; alloc[pair] += 3;
    // 剩下 2 點隨機加在其他能力
    const others = STATS.filter(k => k !== m && k !== pair);
    for (let n = 0; n < 2; n++) alloc[others[Math.floor(Math.random() * others.length)]]++;
    return { pid: `ai${i}`, name: `電腦${names[i]}`, color: free[i % free.length].id, isAI: true, job, mods: {}, base: baseOf(job, {}), alloc };
  });
}

// ---------------------------------------------------------------------------
// 單人或房主斷線後由自己接手
export class LocalSession extends Emitter {
  constructor(me, { state = null, offset = 0 } = {}) {
    super();
    this.role = 'solo';
    this.myPid = me.pid || 'me';
    this.offset = offset;
    this.me = me;
    if (state) {
      this.game = state;
      this.game.ai = this.game.ai || {};
      for (const p of this.game.players) p.isAI = p.pid !== this.myPid;
    } else {
      const players = [{ pid: this.myPid, name: me.name, color: me.color, isAI: false, ...charFields(me.char) }]
        .concat(aiPlayers(RULES.MAX_PLAYERS - 1, [me.color]));
      this.game = createGame({ players, turnMode: me.turnMode || 'turn' }, this.now());
    }
    this.room = null;
    this.timer = setInterval(() => this.tick(), 100);
  }
  now() { return Date.now() + this.offset; }
  tick() { if (this.game && step(this.game, this.now())) this.emit('game'); }
  act(a) { if (this.game && applyAction(this.game, this.myPid, a, this.now())) this.emit('game'); }
  chat() { /* 單人沒有聊天對象 */ }
  leave() { clearInterval(this.timer); this.game = null; }
}

// ---------------------------------------------------------------------------
export class HostSession extends Emitter {
  constructor(me) {
    super();
    this.role = 'host';
    this.me = me;
    this.myPid = 'h';
    this.offset = 0;
    this.conns = new Map(); // pid -> {conn, lastSeen}
    this.game = null;
    this.room = null;
    this.dirtyGame = false;
    this.lastGameSend = 0;
  }
  now() { return Date.now(); }

  async start() {
    let lastErr;
    for (let i = 0; i < 4; i++) {
      const code = genCode();
      try { this.peer = await openPeer(`foolsparty-room-${code.toLowerCase()}`); this.code = code; break; }
      catch (e) { lastErr = e; if (e.type !== 'unavailable-id') throw e; }
    }
    if (!this.peer) throw lastErr;
    this.room = {
      code: this.code, hostPid: 'h', phase: 'room', fillAI: true, turnMode: 'turn', countdown: null, pause: null, chat: [], seq: 1,
      members: [{ pid: 'h', name: this.me.name, color: this.me.color, ready: false, connected: true, char: this.me.char, joinOrder: 0, isHost: true }],
    };
    this.joinSeq = 1;
    this.run();
    return this.code;
  }
  run() {
    inUse.add(`host:${this.code}`);
    this.wirePeer(this.peer); this.lastTick = this.now();
    this.timer = setInterval(() => this.tick(), 100);
    this.pingTimer = setInterval(() => this.ping(), PING_MS);
  }

  // ---- 房主重新整理或網頁被手機清掉：房間記在瀏覽器裡，用同一個邀請碼接回來 ----
  // 結局已經看到了就只記房間，回來時大家在房間裡（結局的轉生不能算兩次）
  pack() {
    const over = this.game?.phase === 'ending', r = this.room;
    return { code: this.code, at: this.now(), joinSeq: this.joinSeq, game: over ? null : this.game, room: over ? { ...r, phase: 'room', pause: null, countdown: null } : r };
  }
  async resume(q) {
    this.code = q.code;
    // 連線伺服器有時還記得舊的連線，要等它忘掉（通常馬上，最久一分多鐘）
    for (const t0 = Date.now(); ;) {
      try { this.peer = await openPeer(peerIdFor(this.code)); break; }
      catch (e) { if (e.type !== 'unavailable-id' || Date.now() - t0 > 100000) throw e; this.emit('waiting'); await new Promise(ok => setTimeout(ok, 3000)); }
    }
    const now = this.now(), r = this.room = q.room, g = this.game = q.game || null;
    this.joinSeq = q.joinSeq; this.awayAt = now; r.countdown = null;
    for (const m of r.members) if (m.isHost) m.ready = false; else { m.connected = false; m.goneAt = now; }
    if (g) {
      g.ai ||= {};
      const gone = r.members.filter(m => !m.isHost && P(g, m.pid) && !P(g, m.pid).isAI).map(m => m.pid), pz = r.pause;
      if (pz) { pz.pids = gone; pz.votes = {}; pz.resumeAt = gone.length ? null : now + COUNTDOWN_MS; } // 本來就停著：從停下的時候算
      else { shiftDeadlines(g, now - q.at); if (gone.length) r.pause = { since: now, pids: gone, votes: {}, opened: false, resumeAt: null }; }
      this.dirtyGame = true;
    }
    this.run();
  }

  // ---- 房主和連線伺服器 ----
  wirePeer(peer) { peer.on('connection', conn => this.onConn(conn)); peer.on('error', () => { /* serverTick 會再試 */ }); }
  // 沒連上就每 3 秒用同一個邀請碼再登記一次；朋友要靠它才找得到房主
  serverTick(now) {
    const p = this.peer;
    if (p.open) { this.closedAt = 0; return; }
    this.closedAt ||= now; if (now - this.closedAt > 3000) this.awayAt = now;
    if (now < (this.nextTry || 0) || this.reopening) return;
    this.nextTry = now + 3000;
    try {
      if (p.destroyed) { this.reopening = true; openPeer(peerIdFor(this.code)).then(q => { if (this.left) { q.destroy(); return; } this.peer = q; this.wirePeer(q); }).catch(() => {}).finally(() => { this.reopening = false; }); }
      else if (p.disconnected) { this.triedAt = now; p.reconnect(); } else if (now - (this.triedAt || this.closedAt) > 10000) { p.disconnect(); this.nextTry = 0; } // 卡在連線中太久：重來
    } catch { /* 下次再試 */ }
  }
  // 手機切出去太久，連線伺服器常常已經把房主除名，但這邊看起來還連著：主動重新登記
  refreshServer() { const n = Date.now(); if (n - (this.refreshed || 0) < 10000 || !this.peer.open) return; this.refreshed = n; try { this.peer.disconnect(); } catch { /* */ } this.nextTry = 0; }
  // 房主的網頁停了一段時間（切去別的 App）：不要把這段時間算在朋友頭上，遊戲從停下的地方接著走
  wake(gap) {
    const n = Date.now(), r = this.room; this.awayAt = n;
    for (const c of this.conns.values()) c.lastSeen = n;
    if (r.countdown) { r.countdown = null; this.checkCountdown(); this.pushRoom(); }
    if (this.game && !r.pause) shiftDeadlines(this.game, gap);
    if (gap > 15000) this.refreshServer();
    this.ping();
  }

  member(pid) { return this.room.members.find(m => m.pid === pid); }
  send(pid, msg) { const c = this.conns.get(pid); if (c?.conn.open) try { c.conn.send(msg); } catch { /* */ } }
  broadcast(msg, except) { for (const pid of this.conns.keys()) if (pid !== except) this.send(pid, msg); }
  publicRoom() {
    return { ...this.room, members: this.room.members.map(({ token, ...m }) => { void token; return m; }) };
  }
  pushRoom() { const r = this.publicRoom(); this.broadcast({ t: 'room', room: r, now: this.now() }); this.emit('room'); }

  onConn(conn) {
    let pid = null;
    const seen = () => { if (pid && this.conns.get(pid)) this.conns.get(pid).lastSeen = Date.now(); };
    conn.on('data', msg => {
      if (!msg || typeof msg !== 'object') return;
      if (msg.t === 'hello') { pid = this.onHello(conn, msg); return; }
      if (!pid) return;
      if (this.conns.get(pid)?.conn !== conn) return; // 已經換成新的連線，舊的不理
      seen();
      this.onMsg(pid, msg);
    });
    conn.on('close', () => { if (pid && this.conns.get(pid)?.conn === conn) this.dropped(pid); });
    conn.on('error', () => { if (pid && this.conns.get(pid)?.conn === conn) this.dropped(pid); });
  }

  reject(conn, reason, extra = {}) {
    try { conn.send({ t: 'reject', reason, hostV: VERSION, ...extra }); } catch { /* */ }
    setTimeout(() => { try { conn.close(); } catch { /* */ } }, 800);
    return null;
  }

  onHello(conn, msg) {
    if (msg.v !== VERSION) return this.reject(conn, 'version');
    const r = this.room;
    const byToken = msg.token ? r.members.find(m => m.token === msg.token) : null;
    // 原玩家回來（房間中、倒數中、遊戲中）。房主還沒發現他斷線也一樣，用新的連線換掉舊的
    if (byToken) return this.attach(conn, byToken, msg, true);
    if (r.countdown) return this.reject(conn, 'countdown');
    if (r.phase === 'game') {
      const open = r.pause?.opened ? r.members.find(m => !m.connected && r.pause.pids.includes(m.pid)) : null;
      if (!open) return this.reject(conn, 'ingame');
      // 接手開放席位：沿用該席位的資源與顏色
      open.name = msg.name;
      if (this.game) { const gp = P(this.game, open.pid); if (gp) { gp.name = msg.name; gp.isAI = false; } }
      return this.attach(conn, open, msg, false);
    }
    if (r.members.length >= RULES.MAX_PLAYERS) return this.reject(conn, 'full');
    const taken = r.members.map(m => m.color);
    const color = taken.includes(msg.color) ? COLORS.find(c => !taken.includes(c.id)).id : msg.color;
    const m = { pid: `g${this.joinSeq}`, name: msg.name, color, ready: false, connected: true, char: msg.char, joinOrder: this.joinSeq++, token: genToken() };
    r.members.push(m);
    this.unreadyAll();
    return this.attach(conn, m, msg, false);
  }

  attach(conn, m, msg, returning) {
    const old = this.conns.get(m.pid), wasGone = !m.connected;
    this.conns.set(m.pid, { conn, lastSeen: Date.now() }); // 先換成新的再關舊的，關掉時才不會被當成離開
    if (old && old.conn !== conn) try { old.conn.close(); } catch { /* */ }
    m.connected = true; delete m.goneAt;
    if (!returning) m.token = typeof msg.token === 'string' && /^[\w-]{8,64}$/.test(msg.token) ? msg.token : genToken();
    else if (this.room.phase === 'room' && !this.room.countdown && validChar(msg.char)) m.char = msg.char; // 斷線時改的角色
    conn.send({ t: 'welcome', pid: m.pid, token: m.token, room: this.publicRoom(), now: this.now(), returning });
    if (this.game) {
      const gp = P(this.game, m.pid);
      if (gp) gp.isAI = false;
      conn.send({ t: 'game', s: snapshot(this.game), now: this.now() });
    }
    const pz = this.room.pause;
    if (pz) {
      pz.pids = pz.pids.filter(x => x !== m.pid);
      if (!pz.pids.length) pz.resumeAt = this.now() + COUNTDOWN_MS;
    }
    if (!returning) this.sysChat(`${m.name} 進入房間`); else if (wasGone && this.room.phase === 'game') this.sysChat(`${m.name} 回來了`);
    this.checkCountdown(); this.pushRoom();
    return m.pid;
  }

  // left：自己按離開（或等太久），座位馬上空出來；斷線的先留著座位
  dropped(pid, left = false) {
    const m = this.member(pid);
    this.conns.delete(pid);
    if (!m || (!m.connected && !left)) return;
    const r = this.room;
    if (r.phase === 'room' && !left) { m.connected = false; m.goneAt = Date.now(); r.countdown = null; } else if (r.phase === 'room') {
      r.members = r.members.filter(x => x.pid !== pid);
      this.unreadyAll();
      this.sysChat(`${m.name} 離開了`);
    } else {
      m.connected = false;
      const gp = this.game && P(this.game, pid);
      if (gp && !gp.isAI && this.game.phase !== 'ending') {
        if (!r.pause) r.pause = { since: this.now(), pids: [], votes: {}, opened: false, resumeAt: null };
        if (!r.pause.pids.includes(pid)) r.pause.pids.push(pid);
        r.pause.resumeAt = null;
        this.sysChat(`${m.name} 斷線了，遊戲暫停`);
      }
    }
    if (!left && !r.members.some(x => !x.isHost && x.connected)) this.refreshServer(); // 朋友全都不見了：說不定是房主自己斷線
    this.pushRoom();
  }

  unreadyAll() {
    for (const m of this.room.members) m.ready = false;
    if (this.room.countdown) { this.room.countdown = null; }
  }

  sysChat(text) { this.addChat({ pid: null, text, sys: true }); }
  addChat(msg) {
    msg.id = this.room.seq++;
    msg.at = Date.now();
    this.room.chat.push(msg);
    if (this.room.chat.length > 60) this.room.chat.shift();
    this.broadcast({ t: 'chat', msg });
    this.emit('chat', msg);
  }

  onMsg(pid, msg) {
    const m = this.member(pid);
    if (!m) return;
    const r = this.room;
    const cd = !!r.countdown;
    switch (msg.t) {
      case 'ping': break;
      case 'leave': this.dropped(pid, true); break;
      case 'chat': if (typeof msg.text === 'string' && msg.text.trim()) this.addChat({ pid, name: m.name, color: m.color, text: msg.text.slice(0, 200) }); break;
      case 'cursor': this.broadcast({ t: 'cursor', pid, x: msg.x, y: msg.y }, pid); this.emit('cursor', pid, msg.x, msg.y); break;
      case 'name': if (!cd && r.phase === 'room' && typeof msg.name === 'string') { m.name = msg.name.slice(0, 16); this.pushRoom(); } break;
      case 'color': if (!cd && r.phase === 'room' && !r.members.some(x => x.color === msg.color && x.pid !== pid)) { m.color = msg.color; this.pushRoom(); } break;
      case 'char': if (!cd && r.phase === 'room' && validChar(msg.char)) { m.char = msg.char; this.pushRoom(); } break;
      case 'ready': if (r.phase === 'room') { if (cd && msg.on) break; m.ready = !!msg.on; if (!m.ready) r.countdown = null; this.checkCountdown(); this.pushRoom(); } break;
      case 'act': if (this.game && !r.pause && applyAction(this.game, pid, msg.a, this.now())) this.dirtyGame = true; break;
      case 'pauseVote': this.pauseVote(pid, msg.choice); break;
      default: break;
    }
  }

  // ---- 房主自己的操作 ----
  setName(name) { const m = this.member('h'); if (this.room.countdown) return; m.name = name; this.me.name = name; this.pushRoom(); }
  setColor(color) { if (this.room.countdown) return; if (this.room.members.some(x => x.color === color && x.pid !== 'h')) return; this.member('h').color = color; this.pushRoom(); }
  setChar(char) { if (this.room.countdown) return; this.member('h').char = char; this.pushRoom(); }
  setReady(on) { const r = this.room; if (r.phase !== 'room') return; if (r.countdown && on) return; this.member('h').ready = on; if (!on) r.countdown = null; this.checkCountdown(); this.pushRoom(); }
  setFillAI(on) { if (this.room.countdown) return; this.room.fillAI = on; this.pushRoom(); }
  // 回合方式只有房主能改：turn 輪流（預設）／simul 事件同時進行
  setTurnMode(mode) { if (this.room.countdown || !['turn', 'simul'].includes(mode)) return; this.room.turnMode = mode; this.pushRoom(); }
  chat(text) { const m = this.member('h'); this.addChat({ pid: 'h', name: m.name, color: m.color, text: text.slice(0, 200) }); }
  cursor(x, y) { this.broadcast({ t: 'cursor', pid: 'h', x, y }); }
  act(a) { if (this.game && !this.room.pause && applyAction(this.game, 'h', a, this.now())) { this.dirtyGame = true; this.emit('game'); } }
  pauseVote(pid, choice) {
    const pz = this.room.pause;
    if (!pz || !['wait', 'ai', 'open', 'forceAI', 'forceOpen'].includes(choice)) return;
    if ((choice === 'forceAI' || choice === 'forceOpen') && pid !== 'h') return;
    if (choice === 'open' && pz.opened) return;
    if (choice === 'forceAI') return this.makeAI();
    if (choice === 'forceOpen') { pz.opened = true; this.sysChat('房主開放了席位'); return this.pushRoom(); }
    pz.votes[pid] = choice;
    const voters = this.room.members.filter(m => m.connected);
    if (voters.every(m => pz.votes[m.pid] === 'ai')) return this.makeAI();
    if (!pz.opened && voters.every(m => pz.votes[m.pid] === 'open')) { pz.opened = true; this.sysChat('大家同意開放席位'); }
    this.pushRoom();
  }
  makeAI() {
    const pz = this.room.pause;
    for (const pid of pz.pids) { setAI(this.game, pid, true); const m = this.member(pid); if (m) this.sysChat(`${m.name} 改由 AI 代理`); }
    pz.pids = [];
    pz.resumeAt = this.now() + COUNTDOWN_MS;
    this.pushRoom();
  }

  checkCountdown() {
    const r = this.room;
    if (r.phase !== 'room' || r.countdown) return;
    if (r.members.length && r.members.every(m => m.ready && m.connected)) r.countdown = { endsAt: this.now() + COUNTDOWN_MS };
  }

  startGame() {
    const r = this.room;
    r.countdown = null;
    const players = r.members.map(m => ({ pid: m.pid, name: m.name, color: m.color, isAI: false, ...charFields(m.char) }));
    if (r.fillAI && players.length < RULES.MAX_PLAYERS) players.push(...aiPlayers(RULES.MAX_PLAYERS - players.length, players.map(p => p.color)));
    this.game = createGame({ players, turnMode: r.turnMode }, this.now());
    r.phase = 'game';
    r.pause = null;
    for (const m of r.members) m.ready = false;
    this.dirtyGame = true;
    this.pushRoom();
    this.emit('start');
  }

  backToRoom() {
    const r = this.room;
    this.game = null;
    r.phase = 'room'; r.pause = null; r.countdown = null;
    r.members = r.members.filter(m => m.connected);
    for (const m of r.members) m.ready = false;
    this.broadcast({ t: 'backToRoom' });
    this.pushRoom();
    this.emit('back');
  }

  tick() {
    const now = this.now(), gap = now - this.lastTick; this.lastTick = now;
    if (gap > AWAY_GAP) this.wake(gap);
    this.serverTick(now);
    const r = this.room;
    if (r.countdown && now >= r.countdown.endsAt) this.startGame();
    if (this.game) {
      const pz = r.pause;
      if (pz) {
        if (pz.resumeAt && now >= pz.resumeAt) {
          shiftDeadlines(this.game, now - pz.since);
          r.pause = null; this.dirtyGame = true; this.pushRoom();
        }
      } else if (step(this.game, now)) this.dirtyGame = true;
      if ((this.dirtyGame && now - this.lastGameSend > 90) || now - this.lastGameSend > 1000) {
        this.broadcast({ t: 'game', s: snapshot(this.game), now });
        this.lastGameSend = now;
        if (this.dirtyGame) this.emit('game');
        this.dirtyGame = false;
      }
    }
    // 心跳逾時
    for (const [pid, c] of this.conns) if (Date.now() - c.lastSeen > DEAD_MS) { try { c.conn.close(); } catch { /* */ } this.dropped(pid); }
    if (r.phase === 'room') for (const m of r.members.filter(x => !x.connected && Date.now() > Math.max(x.goneAt + HOLD_MS, (this.awayAt || 0) + AWAY_HOLD))) this.dropped(m.pid, true);
  }
  ping() { this.broadcast({ t: 'ping', now: this.now() }); }

  leave() {
    this.left = true; inUse.delete(`host:${this.code}`); this.broadcast({ t: 'closed', reason: 'hostLeft' });
    clearInterval(this.timer); clearInterval(this.pingTimer);
    setTimeout(() => { try { this.peer.destroy(); } catch { /* */ } }, 300);
  }
}

function validChar(c) {
  if (!c || typeof c !== 'object' || !JOBS[c.job]) return false;
  let sum = 0;
  for (const k of ['str', 'end', 'int', 'spi', 'agi', 'dex']) {
    const md = c.mods?.[k] ?? 0, a = c.alloc?.[k] ?? 0;
    if (!Number.isInteger(md) || !Number.isInteger(a) || Math.abs(md) > MOD_CAP || a < 0) return false;
    sum += a;
  }
  if (sum > RULES.FREE_POINTS) return false;
  const base = baseOf(c.job, c.mods);
  return ['str', 'end', 'int', 'spi', 'agi', 'dex'].every(k => base[k] + (c.alloc?.[k] ?? 0) <= Math.max(RULES.CREATE_CAP, base[k]));
}

// 房主自己用職業＋轉生加減算基礎數值，不信任傳來的 base
function charFields(c) {
  if (!c || !validChar(c)) return { job: 'warrior', mods: {}, base: baseOf('warrior', {}), alloc: { str: 2, end: 2, int: 2, spi: 2, agi: 2, dex: 2 } };
  return { job: c.job, ...(c.look === 0 || c.look === 1 ? { look: c.look } : {}), mods: { ...c.mods }, base: baseOf(c.job, c.mods), alloc: { ...c.alloc } };
}

// ---------------------------------------------------------------------------
export class GuestSession extends Emitter {
  constructor(me) {
    super();
    this.role = 'guest';
    this.me = me;
    this.myPid = null;
    this.offset = 0;
    this.game = null;
    this.room = null;
    this.lastSeen = Date.now();
    this.closedByMe = false;
  }
  now() { return Date.now() + this.offset; }

  async join(code) {
    code = code.toUpperCase();
    this.code = code;
    this.peer = await openPeer(null);
    await this.connect();
    this.hb = setInterval(() => this.heartbeat(), PING_MS);
  }

  async connect() {
    const conn = await connectTo(this.peer, this.code);
    if (this.closedByMe) { conn.close(); return; }
    const old = this.conn; this.conn = conn; if (old && old !== conn) try { old.close(); } catch { /* */ }
    // 同一個分頁重新整理時優先用分頁自己的記錄，避免同瀏覽器開兩個分頁時互相蓋掉
    let saved = null;
    try { saved = JSON.parse(sessionStorage.getItem(`foolsparty.next.token.${this.code}`) || 'null'); } catch { /* */ }
    saved = saved || store.get(`token.${this.code}`);
    // 還沒進過這個房間就自己先取一個；第一次沒連成、再按一次時也認得出是同一個人
    if (!this.token) { this.token = saved?.token && !(await usedByOtherTab(saved.token)) ? saved.token : genToken(); inUse.add(this.token); }
    return new Promise((resolve, reject) => {
      let settled = false;
      conn.on('data', msg => {
        if (conn !== this.conn) return;
        this.lastSeen = Date.now();
        if (msg?.t === 'reject' && !settled) { settled = true; reject(Object.assign(new Error('rejected'), { type: 'rejected', reason: msg.reason, hostV: msg.hostV })); return; }
        if (msg?.t === 'welcome' && !settled) { settled = true; resolve(); }
        this.onMsg(msg);
      });
      conn.on('close', () => { if (conn === this.conn) this.lost(); });
      conn.send({ t: 'hello', v: VERSION, name: this.me.name, color: this.me.color, char: this.me.char, token: this.token });
      setTimeout(() => { if (!settled) { settled = true; reject(Object.assign(new Error('房主沒有回應'), { type: 'timeout' })); } }, 9000);
    });
  }

  sync(now) { if (typeof now === 'number') this.offset = now - Date.now(); }

  onMsg(msg) {
    if (!msg || typeof msg !== 'object') return;
    switch (msg.t) {
      case 'welcome':
        this.myPid = msg.pid; this.room = msg.room; this.sync(msg.now); this.token = msg.token; inUse.add(msg.token); if (msg.room.phase === 'room') this.game = null;
        store.set(`token.${this.code}`, { token: msg.token, pid: msg.pid });
        try { sessionStorage.setItem(`foolsparty.next.token.${this.code}`, JSON.stringify({ token: msg.token, pid: msg.pid })); } catch { /* */ }
        this.emit('room'); break;
      case 'room': this.room = msg.room; this.sync(msg.now); this.emit('room'); break;
      case 'game': this.game = msg.s; this.sync(msg.now); this.emit('game'); break;
      case 'chat': if (this.room) { this.room.chat.push(msg.msg); if (this.room.chat.length > 60) this.room.chat.shift(); } this.emit('chat', msg.msg); break;
      case 'cursor': this.emit('cursor', msg.pid, msg.x, msg.y); break;
      case 'ping': this.sync(msg.now); this.send({ t: 'ping' }); break;
      case 'backToRoom': this.game = null; this.emit('back'); break;
      case 'closed': this.closedByMe = true; this.cleanup(); this.emit('closed', msg.reason); break;
      default: break;
    }
  }

  send(msg) { if (this.conn?.open) try { this.conn.send(msg); } catch { /* */ } }
  heartbeat() {
    if (this.closedByMe) return;
    this.send({ t: 'ping' });
    if (Date.now() - this.lastSeen > DEAD_MS) this.lost();
  }

  async lost() {
    if (this.closedByMe || this.recovering) return;
    this.recovering = true;
    this.emit('reconnecting');
    // 一直試到連上為止（房主可能只是切出去傳邀請碼）；要不要放棄由玩家自己按
    let fresh = false;
    while (!this.closedByMe) {
      try {
        if (fresh || this.peer.destroyed || this.peer.disconnected || !this.peer.open) { const p = await openPeer(null); if (this.closedByMe) { p.destroy(); return; } try { this.peer.destroy(); } catch { /* */ } this.peer = p; fresh = false; }
        await this.connect();
        if (this.closedByMe) return;
        this.lastSeen = Date.now(); this.recovering = false;
        this.emit('reconnected');
        return;
      } catch (e) {
        if (this.closedByMe) return;
        if (e.type === 'rejected' && e.reason !== 'countdown') { this.recovering = false; this.cleanup(); this.emit('refused', e); return; }
        fresh = e.type !== 'peer-unavailable' && e.type !== 'rejected'; // 沒有回應：自己這邊的連線也可能壞了，換一條新的
        await new Promise(r => setTimeout(r, 2000));
      }
    }
  }

  cleanup() { inUse.delete(this.token); clearInterval(this.hb); this.closedByMe = true; try { this.conn?.close(); } catch { /* */ } setTimeout(() => { try { this.peer?.destroy(); } catch { /* */ } }, 300); }

  setName(name) { this.send({ t: 'name', name }); }
  setColor(color) { this.send({ t: 'color', color }); }
  setChar(char) { this.send({ t: 'char', char }); }
  setReady(on) { this.send({ t: 'ready', on }); }
  chat(text) { this.send({ t: 'chat', text }); }
  cursor(x, y) { this.send({ t: 'cursor', x, y }); }
  act(a) { this.send({ t: 'act', a }); }
  pauseVote(choice) { this.send({ t: 'pauseVote', choice }); }
  leave() { this.send({ t: 'leave' }); this.cleanup(); }
}

export function versionAdvice(mine, host) {
  const c = cmpVersion(mine, host);
  if (c < 0) return `你的版本 ${mine} 比房主 ${host} 舊，請重新整理頁面更新。`;
  if (c > 0) return `房主的版本 ${host} 比你 ${mine} 舊，請房主重新整理頁面更新。`;
  return '';
}
