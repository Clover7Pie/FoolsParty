import { VERSION } from './version.js';
import { COLORS, RULES } from './data.js';
import { store, randomAnimal, nameTag, nameSuffixes, copyText, toast, h } from './util.js';
import { unlock, play } from './audio.js';
import { LocalSession, HostSession, GuestSession, versionAdvice, usedByOtherTab } from './session.js';
import { loadChar, bindInfo, openModal, ask } from './ui/widgets.js';
import { initIcons, iconTexture } from './ui/icons.js';
import { titleView, createView, roomView } from './ui/lobby.js';
import { GameView } from './ui/game.js';
import { logFixes } from './ui/panels.js';
import { bindNav } from './ui/nav.js';
import { makeHero, preloadSprites, heroSheet } from './world/actors.js';
import { World } from './world/world.js';

const root = document.getElementById('app');
const cursorsEl = document.getElementById('cursors');

// 介面的邏輯尺寸：至少 960×540，照視窗比例變寬或變高，整體放大到剛好鋪滿視窗，不用捲動、沒有黑邊。
// 介面元件請貼著邊排（left/right/top/bottom），不要假設寬度一定是 960。
export const STAGE_W = 960, STAGE_H = 540;
function fitStage() {
  const s = Math.min(window.innerWidth / STAGE_W, window.innerHeight / STAGE_H) || 1;
  window.__stageScale = s;
  document.documentElement.style.setProperty('--s', s);
  root.style.width = `${window.innerWidth / s}px`; root.style.height = `${window.innerHeight / s}px`;
}
fitStage();
window.addEventListener('resize', fitStage); // 要比遊戲畫面的 resize 先跑

const saved = store.get('me', {});
const me = {
  name: saved.name || randomAnimal(),
  color: COLORS.some(c => c.id === saved.color) ? saved.color : COLORS[Math.floor(Math.random() * 6)].id,
  char: loadChar(),
};
const saveMe = () => store.set('me', { name: me.name, color: me.color });
saveMe();

initIcons();
bindNav(); // 方向鍵
bindInfo(); // 藥水、遺物、技能點一下看說明
document.addEventListener('pointerdown', () => unlock(), { once: true });
document.addEventListener('keydown', () => unlock(), { once: true });

// 3D 世界：整個網頁只有一個，鋪在介面後面
const GFX = ['auto', 'low', 'mid', 'high'];
let gfx = store.get('gfx', 'auto'); if (!GFX.includes(gfx)) gfx = 'auto';
const touch = matchMedia?.('(pointer: coarse)').matches;
const world = World.supported() ? new World(document.getElementById('world'), {
  quality: gfx === 'auto' ? store.get('gfxAuto') || (touch ? 'low' : 'mid') : gfx,
  onLost: () => toast('3D 畫面被裝置中斷了，請重新整理', 6000), onFps: f => app.onFps(f),
}) : null;
if (world) world.iconTexture = iconTexture;

const app = {
  world, fps: [],
  get gfx() { return gfx; },
  // 自動畫質：第一次量幾秒，太慢就降、很順就升，記在瀏覽器裡
  onFps(f) {
    if (gfx !== 'auto' || store.get('gfxAuto') || !this.view) return;
    this.fps.push(f); if (this.fps.length < 6) return;
    const avg = this.fps.slice(2).reduce((a, b) => a + b, 0) / (this.fps.length - 2);
    const q = avg < 28 ? 'low' : avg >= 55 ? 'high' : 'mid'; store.set('gfxAuto', q); if (q !== world.q) world.setQuality(q);
  },
  setGfx(v) { gfx = v; store.set('gfx', v); if (v === 'auto') { store.del('gfxAuto'); this.fps = []; } world.setQuality(v === 'auto' ? (touch ? 'low' : 'mid') : v); },
  session: null, view: null, screen: null, fromMulti: false, roomV: null, staged: false, hero: null, heroKey: null,

  nameOf(pid, fallbackName, fallbackColor) {
    const s = this.session;
    const list = s?.room?.members || [];
    const m = list.find(x => x.pid === pid);
    if (m) return nameTag(m.name, m.color, nameSuffixes(list)[pid]);
    const gp = s?.game?.players.find(p => p.pid === pid);
    if (gp) return nameTag(gp.name, gp.color);
    return nameTag(fallbackName || '?', fallbackColor || 'red');
  },

  clear() {
    this.titleHero(null);
    this.view?.destroy?.(); this.view = null;
    this.roomV?.destroy(); this.roomV = null;
    cursorsEl.innerHTML = '';
    root.innerHTML = '';
  },

  // ---------------- 標題、創角色 ----------------
  showLobby(msg) {
    this.cover(false); this.clear(); this.screen = 'lobby'; this.fromMulti = false; this.stage(true);
    const el = titleView(this, msg); root.append(el); this.reveal(el);
  },
  // 標題慢慢亮起來：全黑 → 黃昏的村子 → 標題的字一個一個閃出來 → 選單滑進來。只有第一次；按任何鍵或點一下就直接完成
  async reveal(el) {
    if (this.revealed || !world) return; this.revealed = true; el.classList.add('pre'); world.fadeTo(1, 0); world.fadeHold(20000);
    let end; const skip = new Promise(r => { end = r; }), wait = ms => Promise.race([skip, new Promise(r => setTimeout(r, ms))]), on = e => { if (e.type === 'keydown' && ['Shift', 'Control', 'Alt', 'Meta', 'F12'].includes(e.key)) return; e.preventDefault(); e.stopImmediatePropagation(); this.skipped = true; end(); };
    document.addEventListener('pointerdown', on, true); document.addEventListener('keydown', on, true); const eat = e => { if (el.classList.contains('pre')) { e.stopImmediatePropagation(); e.preventDefault(); } }; document.addEventListener('click', eat, true);
    try { await Promise.race([this.stageP, new Promise(r => setTimeout(r, 15000))]); await new Promise(r => setTimeout(r, 120)); if (!this.skipped) { world.fadeTo(0, 2600); await wait(1100); el.classList.add('r1'); await wait(1500); el.classList.add('r2'); await wait(900); } }
    finally { document.removeEventListener('pointerdown', on, true); document.removeEventListener('keydown', on, true); if (this.skipped) { el.classList.add('now'); world.fadeTo(0, 350); } el.classList.remove('pre'); el.classList.add('r1', 'r2'); setTimeout(() => document.removeEventListener('click', eat, true), 400); if (matchMedia?.('(hover: hover)').matches && el.isConnected && !document.querySelector('.modal.show')) el.querySelector('.mi')?.focus({ focusVisible: false, preventScroll: true }); }
  },
  showCreate() {
    this.clear(); this.screen = 'create'; this.stage(true);
    root.append(createView(me, { onName: saveMe, onColor: saveMe, onDone: () => this.startSolo(), onBack: () => this.showLobby(), onHero: this.titleHero }));
  },
  // 標題畫面的 3D 村子
  stage(on) { if (on === this.staged) return; this.staged = on; this.stageP = Promise.resolve(world?.showTitle?.(on)); world?.setSafeArea({}); if (!on) this.titleHero(null); },
  // 創角色時站在村子裡的像素小人；look 是 null 就收掉，鏡頭回去慢慢逛
  titleHero: async look => {
    const key = look && JSON.stringify(look); if (key === app.heroKey) return; app.heroKey = key;
    if (!look) { app.hero?.dispose(); app.hero = null; app.heroOn = false; world?.titleFocus?.(false); world?.setSafeArea({}); return; }
    await Promise.all([app.stageP, preloadSprites([heroSheet(look.job, look.alt)]).catch(() => {})]); if (app.heroKey !== key || !world?.titleSpot) return; // 新的載好才換掉舊的
    preloadSprites([heroSheet(look.job, !look.alt)]).catch(() => {}); // 另一種長相先載著，按「換外觀」馬上就換
    app.hero?.dispose(); const a = app.hero = makeHero(world, look); a.root.position.set(...world.titleSpot.pos); world.scene.add(a.root);
    if (!app.heroOn) { app.heroOn = true; const wide = root.clientWidth - 444 - 516 > 170, top = wide ? 170 : 384, c = world.titleSpot.cam; c.dist0 ||= c.dist; c.dist = c.dist0 * Math.max(1, 270 / (root.clientHeight - top)); world.setSafeArea(wide ? { left: 516, right: 444, top } : { left: 280, right: 444, top }); world.titleFocus?.(true); } // 寬螢幕站在中間，窄的站在立繪下面
    a.play('cheer').then(() => { if (app.hero === a) a.play('idle', { loop: true }); });
  },
  // 換場景的黑幕
  cover(on) {
    let c = document.getElementById('cover'); if (!c) { c = h('<div id="cover"></div>'); document.body.append(c); void c.offsetWidth; }
    if (on) { c.classList.add('on'); return new Promise(r => setTimeout(r, 280)); }
    return new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => { c.classList.remove('on'); r(); })));
  },
  lobbyMsg(t) { const m = root.querySelector('.lobby-msg'); if (m) m.textContent = t; else if (t) toast(t, 3500); },
  busy(on) { for (const b of root.querySelectorAll('.t-menu button')) b.disabled = on; },
  saveMe, toggleFullscreen,

  startSolo() {
    this.session?.leave?.(); this.dropSave(); logFixes.load([]); this.fromMulti = false;
    this.playLocal(new LocalSession({ ...me, pid: 'me' })); this.saveSolo(true);
  },
  playLocal(s) { this.session = s; s.on('game', () => { this.view?.update(); this.saveSolo(); }); this.showGame(); },

  // ---------------- 單人進度 ----------------
  // 存在瀏覽器裡：遊戲狀態＋存檔時遊戲裡的時間（接著玩時用 offset 接上，計時不會亂）。結局或自己放棄才刪掉
  saveSolo(now) {
    const s = this.session; if (!(s instanceof LocalSession) || !s.game || this.fromMulti && this.keepOld) return;
    if (!now) { this.saveT ||= setTimeout(() => { this.saveT = null; this.saveSolo(true); }, 700); return; }
    if (s.game.phase === 'ending') { this.dropSave(); return; }
    const v = this.view; store.set('solo', { v: VERSION, now: s.now(), pid: s.myPid, multi: this.fromMulti, game: s.game, ui: { lvSeen: v?.prev.lvSeen, introOk: v?.introOk }, log: logFixes.save() });
  },
  dropSave() { clearTimeout(this.saveT); this.saveT = null; store.del('solo'); },
  // 有沒有可以接著玩的一局（版本不一樣就不能接）
  saved() { const q = store.get('solo'); if (!q) return null; if (q.v !== VERSION || !q.game?.players?.length || q.game.phase === 'ending') { store.del('solo'); return null; } return q; },
  resumeSolo() {
    const q = this.saved(); if (!q) { this.showLobby('找不到上次的進度。'); return; }
    logFixes.load(q.log); this.resumeUi = q.ui || {}; this.fromMulti = !!q.multi; this.keepOld = false;
    this.playLocal(new LocalSession({ ...me, pid: q.pid }, { state: q.game, offset: q.now - Date.now() }));
  },

  // ---------------- 房主的房間 ----------------
  // 也存在瀏覽器裡：房主重新整理、網頁被手機清掉，都能用同一個邀請碼接回來。自己按離開才刪掉
  saveRoom(now) {
    const s = this.session; if (!(s instanceof HostSession) || !s.room) return;
    if (!now) { this.roomT ||= setTimeout(() => { this.roomT = null; this.saveRoom(true); }, 700); return; }
    const v = this.view; store.set('room', { v: VERSION, ...s.pack(), ui: { lvSeen: v?.prev.lvSeen, introOk: v?.introOk }, log: logFixes.save() });
  },
  dropRoom() { clearTimeout(this.roomT); this.roomT = null; store.del('room'); },
  // 還在等人的房間留 1 小時，玩到一半的留 1 天；版本不一樣就不能接
  savedRoom() {
    const q = store.get('room'); if (!q) return null;
    if (q.v !== VERSION || !q.code || !q.room?.members?.length || Date.now() - q.at > (q.game ? 24 : 1) * 3600e3) { store.del('room'); return null; }
    return q;
  },
  async resumeRoom() {
    const q = this.savedRoom(); if (!q) { this.showLobby('找不到剛才的房間，請重新開一間。'); return; }
    this.busy(true); this.lobbyMsg('正在回到房間…');
    const s = new HostSession({ ...me });
    try {
      if (await usedByOtherTab(`host:${q.code}`)) { this.busy(false); this.lobbyMsg('這個房間正在另一個分頁開著。'); return; }
      s.on('waiting', () => this.lobbyMsg('正在回到房間，可能要等一分鐘左右…'));
      await s.resume(q);
      this.session = s; this.wire(s); store.set('lastCode', q.code); this.fromMulti = false;
      const others = s.room.members.length > 1;
      if (s.game) { logFixes.load(q.log); this.resumeUi = q.ui || {}; this.showGame(); } else this.showRoom();
      this.saveRoom(true); toast(others ? '回到房間了，朋友會自動連回來' : '回到房間了', 3500);
    } catch (e) {
      console.error(e); this.busy(false);
      this.lobbyMsg(e.type === 'unavailable-id' ? '房間還在用舊的連線，請過一下再按一次。' : '連不上連線伺服器，請稍後再試。房間還留著。');
    }
  },

  async createRoom() {
    const q = this.savedRoom();
    if (q?.game && !await usedByOtherTab(`host:${q.code}`) && !await ask('要開新的房間嗎？', '開新的', '取消', `房間 ${q.code} 還沒玩完。開了新的房間，舊的就會不見。`)) return;
    this.busy(true); this.lobbyMsg('正在開房間…');
    const s = new HostSession({ ...me });
    try {
      const code = await s.start();
      this.session = s;
      this.wire(s);
      store.set('lastCode', code);
      this.showRoom(); this.saveRoom(true);
      const ok = await copyText(code);
      toast(ok ? '已複製邀請碼' : `邀請碼 ${code}（請手動複製）`);
    } catch (e) {
      console.error(e);
      this.busy(false);
      this.lobbyMsg(`開房間失敗：${e.type === 'network' || e.type === 'server-error' || e.type === 'timeout' ? '連不上連線伺服器，請稍後再試。' : e.message}`);
    }
  },

  async joinRoom(code) {
    code = (code || '').trim().toUpperCase();
    if (code.length !== 6) { this.lobbyMsg('邀請碼是 6 個英文字母或數字。'); return; }
    // 房主輸入自己的邀請碼：那是要回自己的房間
    if (this.savedRoom()?.code === code && !await usedByOtherTab(`host:${code}`)) { this.resumeRoom(); return; }
    this.busy(true); this.lobbyMsg('正在加入…');
    const s = new GuestSession({ ...me });
    try {
      this.wire(s);
      await s.join(code);
      this.session = s;
      store.set('lastCode', code);
      if (s.room?.phase === 'game' && s.game) this.showGame(); else this.showRoom();
    } catch (e) {
      console.error(e);
      s.cleanup?.();
      this.busy(false);
      let t = '找不到這個房間，請確認邀請碼。';
      if (e.type === 'rejected') {
        t = { version: `版本不同，不能加入。${versionAdvice(VERSION, e.hostV || '?')}（房主 ${e.hostV}，你 ${VERSION}）`, countdown: '房間正在倒數開始，暫時不能加入。', ingame: '這個房間正在遊戲中，沒有空的席位。', full: `房間滿了（最多 ${RULES.MAX_PLAYERS} 人）。` }[e.reason] || '房主拒絕了加入。';
      } else if (e.type === 'network' || e.type === 'server-error') t = '連不上連線伺服器，請稍後再試。';
      this.lobbyMsg(t);
    }
  },

  wire(s) {
    if (s instanceof HostSession) for (const ev of ['room', 'game', 'start', 'back', 'chat']) s.on(ev, () => { if (this.session === s) this.saveRoom(); });
    s.on('room', () => {
      if (this.session !== s) return;
      if (s.room?.phase === 'game') { if (this.screen !== 'game' && s.game) this.showGame(); else this.view?.update(); }
      else if (this.screen === 'room') this.updateRoom(); else if (this.screen !== 'room' && s.room) this.showRoom();
    });
    s.on('start', () => { if (this.session === s && this.screen !== 'game') this.showGame(); });
    s.on('game', () => { if (this.session !== s) return; if (this.screen !== 'game') this.showGame(); else this.view?.update(); });
    s.on('back', () => { if (this.session === s && this.screen !== 'room') this.showRoom(); });
    s.on('chat', () => { this.roomV?.chat.render(); this.view?.onChat?.(); play('pop'); });
    s.on('cursor', (pid, x, y) => this.showCursor(pid, x, y));
    s.on('closed', () => { this.hostWaitEnd(); this.session = null; this.showLobby('房主關閉了房間。'); toast('房主關閉了房間'); });
    s.on('reconnecting', () => { toast('連線中斷，正在重新連線…', 2500); clearTimeout(this.waitT); this.waitT = setTimeout(() => { if (this.session === s && s.recovering) this.hostWait(s); }, 2500); });
    s.on('reconnected', () => { this.hostWaitEnd(); toast('重新連上了'); });
    s.on('refused', e => { if (this.session === s) this.hostWait(s, e); });
  },
  // 連不上房主：蓋一張視窗，後面一直自動重試。離開和自己繼續玩隨時都能按，不會自己變成單人
  hostWait(s, refused) {
    this.hostWaitEnd(); const g = s.game, inGame = g && s.room?.phase === 'game' && g.phase !== 'ending';
    if (g?.phase === 'ending' && this.screen === 'game' && !refused) return; // 結局可以自己慢慢看完
    if (refused && !inGame) { s.cleanup(); this.session = null; this.showLobby('回不去原本的房間了，請再輸入一次邀請碼。'); return; }
    this.waitM = openModal(`<h2>${refused ? '回不去原本的房間了' : '等房主重新連線'}</h2><p class="ask-n">${refused ? '位置已經給別人了，你可以自己把這局玩完。' : `${inGame ? '遊戲先停在這裡。' : ''}房主回來就會自動接上，你的位置還在。`}</p><div class="acts"><button type="button" class="btn" data-n>離開房間</button>${inGame ? '<button type="button" class="btn go" data-y>自己繼續玩</button>' : ''}</div>`, {
      cls: 'ask hostwait', dismiss: false, onClick: e => { const y = e.target.closest('[data-y]'), n = e.target.closest('[data-n]'); if (!y && !n) return; play('click'); this.hostWaitEnd(); if (y) this.goAlone(s); else this.leave(); } });
  },
  hostWaitEnd() { clearTimeout(this.waitT); this.waitM?.close(); this.waitM = null; },
  goAlone(s) {
    const local = new LocalSession({ ...me, pid: s.myPid }, { state: s.game, offset: s.offset }); s.cleanup(); toast('其他人換電腦代打', 3000);
    const old = this.saved(); this.keepOld = !!old && !old.multi; this.fromMulti = true; this.playLocal(local); // 自己原本有一局單人進度的話，留著那一局
  },

  leave() {
    this.hostWaitEnd(); const s = this.session; if (s instanceof LocalSession && !(this.fromMulti && this.keepOld)) this.dropSave(); if (s instanceof HostSession) this.dropRoom();
    this.session = null;
    s?.leave?.();
    this.showLobby();
  },

  // ---------------- 房間 ----------------
  showRoom() {
    this.cover(false); this.clear(); this.screen = 'room'; this.stage(true);
    this.roomV = roomView(this, me); root.append(this.roomV.el);
    this.session.setChar(me.char); // 同步一次自己的角色（可能在大廳改過）
  },
  updateRoom() {
    const s = this.session; if (!this.roomV || !s?.room) return;
    this.roomV.update();
    // 移除已離開玩家的游標
    for (const c of [...cursorsEl.children]) if (!s.room.members.some(m => m.pid === c.dataset.pid)) c.remove();
  },

  showCursor(pid, x, y) {
    if (this.screen !== 'room' || pid === this.session?.myPid) return;
    const m = this.session?.room?.members.find(q => q.pid === pid);
    if (!m) return;
    let c = cursorsEl.querySelector(`[data-pid="${pid}"]`);
    const col = COLORS.find(k => k.id === m.color);
    if (!c) { c = h(`<div class="rcursor" data-pid="${pid}"><svg width="18" height="22" viewBox="0 0 18 22"><path d="M1 1 L1 19 L6 14 L10 21 L13 19.5 L9 13 L16 13 Z" stroke="#fff" stroke-width="1.5"/></svg><span></span></div>`); cursorsEl.append(c); }
    c.querySelector('path').setAttribute('fill', col?.solid || col?.css || '#333');
    const label = c.querySelector('span');
    label.textContent = m.name + (nameSuffixes(this.session.room.members)[pid] || '');
    label.style.background = col?.css || '#333';
    const r = root.getBoundingClientRect();
    c.style.left = `${r.left + x * r.width}px`;
    c.style.top = `${r.top + y * r.height}px`;
    c.dataset.t = Date.now();
  },

  // ---------------- 遊戲 ----------------
  showGame() {
    this.clear();
    this.screen = 'game'; const s = this.session;
    // 蓋上黑幕再蓋地點（要一兩秒），蓋好才淡入
    this.cover(true).then(() => { if (this.session !== s || this.screen !== 'game' || this.view) return; this.stage(false); this.view = new GameView(root, s, this); this.cover(false); });
  },
};

// 關掉或切走網頁：馬上存一次
for (const [t, e] of [[window, 'pagehide'], [document, 'visibilitychange']]) t.addEventListener(e, () => { if (e === 'pagehide' || document.hidden) { app.saveSolo(true); app.saveRoom(true); } });
setInterval(() => { for (const c of [...cursorsEl.children]) if (Date.now() - +c.dataset.t > 6000) c.remove(); }, 2000);

// 全螢幕（手機上可以多出瀏覽器網址列那一塊，字會更大）
export function toggleFullscreen() {
  const d = document;
  if (d.fullscreenElement) { d.exitFullscreen?.(); return; }
  const el = d.documentElement;
  const p = el.requestFullscreen?.({ navigationUI: 'hide' });
  p?.then(() => screen.orientation?.lock?.('landscape').catch(() => {})).catch(() => toast('這個瀏覽器不能切換全螢幕'));
  if (!p) toast('這個瀏覽器不能切換全螢幕');
}
window.__toggleFullscreen = toggleFullscreen;

app.showLobby();
window.__app = app;
if (!world) toast('這個裝置不能顯示 3D 畫面，請換一個瀏覽器試試', 8000);
