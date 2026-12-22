import { VERSION } from './version.js';
import { GAME_NAME, COLORS, RULES } from './data.js';
import { store, randomAnimal, esc, nameTag, nameSuffixes, copyText, toast, h, CODE_CHARS } from './util.js';
import { settings, applySettings, unlock, play } from './audio.js';
import { LocalSession, HostSession, GuestSession, versionAdvice } from './session.js';
import { nameInput, colorPicker, charPanel, chatBox, loadChar, saveChar, bindInfo } from './ui/widgets.js';
import { GameView } from './ui/game.js';
import { Pager } from './ui/pager.js';
import { World } from './world/world.js';

const root = document.getElementById('app');
const cursorsEl = document.getElementById('cursors');

// 介面的邏輯尺寸：至少 960×540，照視窗比例變寬或變高，整體放大到剛好鋪滿視窗，不用捲動、沒有黑邊。
// 介面元件請貼著邊排（left/right/top/bottom），不要假設寬度一定是 960。
export const STAGE_W = 960, STAGE_H = 540;
function fitStage() {
  const s = Math.min(window.innerWidth / STAGE_W, window.innerHeight / STAGE_H) || 1;
  window.__stageScale = s;
  root.style.setProperty('--s', s);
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
  session: null, view: null, screen: null, fromMulti: false, roomParts: null,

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
    this.view?.destroy?.(); this.view = null;
    this.roomParts = null;
    clearInterval(this.roomTimer);
    cursorsEl.innerHTML = '';
    root.innerHTML = '';
  },

  header() {
    const el = h(`<header class="app-head"><h1>${GAME_NAME} <small>${VERSION}</small></h1><div class="settings">
      <button class="small" data-howto>📖 怎麼玩</button>
      <button class="small" data-full>⛶ 全螢幕</button>
      <label title="背景音樂"><input type="checkbox" data-set="music" ${settings.music ? 'checked' : ''}> 🎵 音樂</label>
      <label title="音效"><input type="checkbox" data-set="sfx" ${settings.sfx ? 'checked' : ''}> 🔊 音效</label></div></header>`);
    el.addEventListener('change', e => { const k = e.target.dataset.set; if (k) { settings[k] = e.target.checked; applySettings(); unlock(); } });
    el.querySelector('[data-howto]').addEventListener('click', () => { play('click'); showHowto(); });
    el.querySelector('[data-full]').addEventListener('click', () => { play('click'); toggleFullscreen(); });
    return el;
  },

  // ---------------- 大廳 ----------------
  showLobby(msg) {
    this.clear();
    this.screen = 'lobby';
    this.fromMulti = false;
    const el = h(`<div class="lobby"></div>`);
    el.append(this.header());
    // 排成一頁：左邊 ID 和開始按鈕、右邊創角色
    const top = h(`<div class="lobby-col"><div class="panel id-box"><h3>遊戲 ID</h3></div>
      <div class="panel lobby-btns">
        <button class="primary big" data-a="solo">單人開始遊戲</button>
        <button class="big" data-a="host">創建房間（房主）</button>
        <div class="join"><input class="code-input" maxlength="6" placeholder="邀請碼" autocomplete="off" spellcheck="false"><button class="big" data-a="join">加入房間（訪客）</button></div>
        <div class="lobby-msg">${esc(msg || '')}</div>
      </div></div>`);
    const idBox = top.querySelector('.id-box');
    idBox.append(nameInput(me.name, v => { me.name = v; saveMe(); }));
    const cp = () => colorPicker(me.color, [], c => { me.color = c; saveMe(); idBox.querySelector('.colors').replaceWith(cp()); });
    idBox.append(cp());
    const grid = h(`<div class="lobby-grid"></div>`);
    grid.append(top, charPanel(me.char, c => { me.char = c; }));
    el.append(grid);
    root.append(el);
    const codeIn = top.querySelector('.code-input');
    codeIn.value = store.get('lastCode', '') || '';
    let composing = false;
    codeIn.addEventListener('compositionstart', () => { composing = true; });
    codeIn.addEventListener('compositionend', () => { composing = false; codeIn.value = clean(codeIn.value); });
    const clean = v => v.toUpperCase().split('').filter(ch => CODE_CHARS.includes(ch) || /[A-Z0-9]/.test(ch)).join('').slice(0, 6);
    codeIn.addEventListener('input', () => { if (!composing) codeIn.value = clean(codeIn.value); });
    codeIn.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); if (composing || e.isComposing || e.keyCode === 229) return; this.joinRoom(codeIn.value); } });
    top.addEventListener('click', e => {
      const b = e.target.closest('button[data-a]'); if (!b) return;
      play('click');
      if (b.dataset.a === 'solo') this.startSolo();
      if (b.dataset.a === 'host') this.createRoom();
      if (b.dataset.a === 'join') this.joinRoom(codeIn.value);
    });
  },
  lobbyMsg(t) { const m = root.querySelector('.lobby-msg'); if (m) m.textContent = t; },
  busy(on) { for (const b of root.querySelectorAll('.lobby-btns button')) b.disabled = on; },

  startSolo() {
    this.session?.leave?.();
    this.session = new LocalSession({ ...me, pid: 'me' });
    this.session.on('game', () => this.view?.update());
    this.fromMulti = false;
    this.showGame();
  },

  async createRoom() {
    this.busy(true); this.lobbyMsg('正在開房間…');
    const s = new HostSession({ ...me });
    try {
      const code = await s.start();
      this.session = s;
      this.wire(s);
      store.set('lastCode', code);
      this.showRoom();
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
    s.on('room', () => {
      if (this.session !== s) return;
      if (s.room?.phase === 'game') { if (this.screen !== 'game' && s.game) this.showGame(); else this.view?.update(); }
      else if (this.screen === 'room') this.updateRoom(); else if (this.screen !== 'room' && s.room) this.showRoom();
    });
    s.on('start', () => { if (this.session === s && this.screen !== 'game') this.showGame(); });
    s.on('game', () => { if (this.session !== s) return; if (this.screen !== 'game') this.showGame(); else this.view?.update(); });
    s.on('back', () => { if (this.session === s && this.screen !== 'room') this.showRoom(); });
    s.on('chat', () => { this.roomChat?.render(); this.view?.chat?.render(); play('pop'); });
    s.on('cursor', (pid, x, y) => this.showCursor(pid, x, y));
    s.on('closed', () => { this.session = null; this.showLobby('房主關閉了房間。'); toast('房主關閉了房間'); });
    s.on('reconnecting', () => toast('連線中斷，正在重新連線…', 4000));
    s.on('reconnected', () => toast('重新連上了'));
    s.on('hostLost', () => {
      if (this.session !== s) return;
      const g = s.game;
      if (g && s.room?.phase === 'game' && g.phase !== 'ending') {
        toast('房主斷線，其他玩家皆以AI代理', 4000);
        const local = new LocalSession({ ...me, pid: s.myPid }, { state: g, offset: s.offset });
        local.on('game', () => this.view?.update());
        this.session = local;
        this.fromMulti = true;
        this.showGame();
      } else {
        this.session = null;
        this.showLobby('房主斷線，房間解散了。');
      }
    });
  },

  leave() {
    const s = this.session;
    this.session = null;
    s?.leave?.();
    this.showLobby();
  },

  // ---------------- 房間 ----------------
  showRoom() {
    const s = this.session;
    this.clear();
    this.screen = 'room';
    const el = h(`<div class="room"></div>`);
    el.append(this.header());
    // 三欄排成一頁：左邊房間（邀請碼、玩家、準備）、中間自己的 ID 顏色和聊天、右邊創角色
    const col = h(`<div class="lobby-col room-col"></div>`);
    const col2 = h(`<div class="lobby-col room-col2"><section class="panel my-id"><div class="my-name"></div><div class="my-colors"></div></section></div>`);
    const top = h(`<div class="room-top panel"><div class="code-box">邀請碼 <button class="code-btn big" data-copy>${s.room.code}</button><small>點一下複製</small></div>
      <button class="small" data-a="exit">退出房間</button></div>`);
    const main = h(`<div class="room-main"><section class="panel members"><h3>玩家</h3><div class="mlist"></div></section>
      <section class="panel my"><div class="fill-ai"></div><button class="ready-btn big"></button></section></div>`);
    const myM = () => s.room.members.find(m => m.pid === s.myPid);
    col2.querySelector('.my-name').append(nameInput(myM()?.name || me.name, v => { me.name = v; saveMe(); s.setName(v); }));
    this.roomChat = chatBox(s, (pid, name, color) => this.nameOf(pid, name, color));
    col.append(top, main);
    col2.append(this.roomChat.el);
    const grid = h(`<div class="lobby-grid room-grid"></div>`);
    grid.append(col, col2, charPanel(me.char, c => { me.char = c; s.setChar(c); }));
    el.append(grid);
    el.append(h(`<div class="room-cd"></div>`));
    root.append(el);
    // 同步一次自己的角色（可能在大廳改過）
    s.setChar(me.char);

    top.addEventListener('click', e => {
      if (e.target.closest('[data-copy]')) copyText(s.room.code).then(() => toast('已複製邀請碼'));
      if (e.target.closest('[data-a="exit"]')) { play('click'); this.leave(); }
    });
    main.querySelector('.ready-btn').addEventListener('click', () => {
      const m = myM(); play('click'); s.setReady(!m?.ready);
    });
    main.querySelector('.fill-ai').addEventListener('change', e => {
      if (e.target.matches('input[type=checkbox]')) s.setFillAI(e.target.checked);
      if (e.target.matches('input[name=turnMode]')) s.setTurnMode(e.target.value);
    });
    this.roomParts = { el, main, col2 };
    this.updateRoom();
    // 滑鼠位置
    let last = 0;
    el.addEventListener('mousemove', e => {
      const n = performance.now(); if (n - last < 60) return; last = n;
      const r = root.getBoundingClientRect();
      s.cursor((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height);
    });
    // 倒數
    let lastN = null;
    this.roomTimer = setInterval(() => {
      const cd = s.room?.countdown;
      const box = el.querySelector('.room-cd');
      if (!cd) { box.classList.remove('show'); lastN = null; return; }
      const n = Math.max(1, Math.ceil((cd.endsAt - s.now()) / 1000));
      box.classList.add('show');
      if (n !== lastN) { lastN = n; box.innerHTML = `<div class="countdown">${n}</div><p>倒數中，按「取消準備」可以停下來</p>`; play('beep'); }
    }, 50);
  },

  updateRoom() {
    const s = this.session;
    if (!this.roomParts || !s?.room) return;
    const { main, col2 } = this.roomParts;
    const r = s.room;
    const sfx = nameSuffixes(r.members);
    const members = r.members.slice().sort((a, b) => (b.isHost ? 1 : 0) - (a.isHost ? 1 : 0) || a.joinOrder - b.joinOrder);
    main.querySelector('.members h3').textContent = `玩家 ${r.members.length} / ${RULES.MAX_PLAYERS}`;
    main.querySelector('.mlist').innerHTML = members.map(m => `<div class="mrow ${m.pid === s.myPid ? 'me' : ''}">
      ${m.isHost ? '<span title="房主">👑</span>' : '<span></span>'}${nameTag(m.name, m.color, sfx[m.pid])}${m.pid === s.myPid ? '<small>（你）</small>' : ''}
      <span class="rd ${m.ready ? 'ok' : ''}">${m.ready ? '準備' : '未準備'}</span></div>`).join('');
    const myM = r.members.find(m => m.pid === s.myPid);
    const taken = r.members.filter(m => m.pid !== s.myPid).map(m => m.color);
    col2.querySelector('.my-colors').replaceChildren(colorPicker(myM?.color || me.color, taken, c => { me.color = c; saveMe(); s.setColor(c); }));
    const fill = main.querySelector('.fill-ai');
    const tm = r.turnMode === 'simul' ? 'simul' : 'turn';
    const tmName = { turn: '輪流（一個人的事件結束才換下一個）', simul: '同時（事件可以同時進行）' };
    const fillHtml = s.role === 'host'
      ? `<label><input type="checkbox" ${r.fillAI ? 'checked' : ''} ${r.countdown ? 'disabled' : ''}> 不到 ${RULES.MAX_PLAYERS} 人時用電腦隊友補滿</label>
        <div class="mode-pick">回合方式：${['turn', 'simul'].map(k => `<label><input type="radio" name="turnMode" value="${k}" ${tm === k ? 'checked' : ''} ${r.countdown ? 'disabled' : ''}> ${tmName[k]}</label>`).join('')}</div>`
      : `<small>${r.fillAI ? `不到 ${RULES.MAX_PLAYERS} 人時會用電腦隊友補滿` : '不補電腦隊友'}</small><div class="mode-pick"><small>回合方式：${tmName[tm]}（房主設定）</small></div>`;
    if (fill.innerHTML !== fillHtml) fill.innerHTML = fillHtml;
    const rb = main.querySelector('.ready-btn');
    rb.textContent = myM?.ready ? '按下取消準備' : '準備開始';
    rb.classList.toggle('readied', !!myM?.ready);
    rb.classList.toggle('primary', !myM?.ready);
    this.roomChat?.render();
    // 移除已離開玩家的游標
    for (const c of cursorsEl.children) if (!r.members.some(m => m.pid === c.dataset.pid)) c.remove();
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
    this.screen = 'game';
    this.view = new GameView(root, this.session, this);
  },
};

setInterval(() => { for (const c of [...cursorsEl.children]) if (Date.now() - +c.dataset.t > 6000) c.remove(); }, 2000);

// 怎麼玩：按大廳右上角的按鈕才彈出來，字多就分頁
const HOWTO = `<li>大家是一支<b>勇者團</b>，一起旅行到魔王出現、打完最後一戰，看會走到哪個結局。沒有輸贏。</li>
    <li>先<b>選職業</b>：主打的能力 14、配對的能力 10、其他 6，再自由分配 12 點（每項最多 17）。戰士、騎士用力量打怪，法師、僧侶用智慧，遊俠、盜賊用敏捷。</li>
    <li>每回合大家<b>一起擲骰</b>：每人從自己那一邊把 2 顆骰子丟上桌。桌上的 2 顆<b>共用骰</b>（金框）一直留著，被撞到才會翻成新點數。</li>
    <li><b>落後的人先選</b>：從自己的骰子挑一個點數，走那麼多格，事件結束才換下一個人選。後面的人可以選一樣的點數。</li>
    <li>別人的骰子裡也有你選的點數，就會被<b>拉進你的事件</b>。共用骰加自己骰子裡有幾顆這個點數，就是你的<b>骰數</b>，多 1 顆 +2。</li>
    <li><b>判定</b>：大家在判定骰桌上一起丟 2 顆骰子，達成值 ＝ 2D6 ＋ 等級 ＋ 能力÷3 ＋ 骰數加成 ＋ 藥水，對目標值（12 ＋ 第幾站，後面幾站再多加一點）。超過 4 以上大成功、達到就成功、差 4 以內失敗、更低大失敗；6-6 一定大成功，1-1 一定大失敗。</li>
    <li>丟完還能改：花<b>魔力</b>重丟其中 1 顆，或用每站一次的<b>命運變轉</b>把兩顆都翻到背面（1↔6、2↔5、3↔4）。</li>
    <li>事件有三種：<b>挑戰</b>用指定能力；<b>戰鬥</b>每人照職業攻擊（目標值多 2），獎勵看全隊最好的結果，不是大成功的人都會受傷；<b>危機</b>用耐力、精神或靈巧躲。被拉進別人的壞事件只做危機判定。</li>
    <li>事件給<b>經驗</b>和金幣，一場大約能升到 10 級。經驗夠了你的<b>頭像會發光</b>，點一下就升級：所有判定 +1，單數級主能力 +1、雙數級配對能力 +1，再丟 2 顆成長骰選一項 +1。輪到你選點數前、或別人的事件進行時都能點；選了點數就要等你的事件做完。</li>
    <li>每個職業在 <b>3、5、7 級自動學會技能</b>，例如戰士的全力一擊、騎士的掩護、僧侶的治療，點頭像可以看到下一個技能。</li>
    <li>每站結束丟 2 顆<b>成長骰</b>，選一項能力 +1。體力歸零會昏倒，下次只能走 1 格。</li>
    <li>每站 ${RULES.ROUNDS} 回合，結束後全隊看傳聞<b>投票</b>選下一站。世界上的勢力會在背後偷偷變化。</li>
    <li>結局後角色會<b>轉生</b>：這局的大成功、大失敗會留下加減（每項最多 ±3），跟著角色走，換職業也一樣。</li>`;
function showHowto() {
  const old = root.querySelector('.modal'); if (old) old.remove();
  const m = h(`<div class="modal show"><div class="ov-card wide howto"><button class="small modal-x" data-close>✕ 關閉</button><h2>怎麼玩</h2><div class="ov-pager"></div></div></div>`);
  root.append(m);
  const pager = new Pager(m.querySelector('.ov-pager'), { fit: 'auto', maxH: 370 });
  const blocks = [...h(`<ul>${HOWTO}</ul>`).children].map(li => `<div class="howto-li">${li.innerHTML}</div>`);
  pager.update('howto', [{ id: 'a', blocks }]);
  m.addEventListener('click', e => { if (e.target === m || e.target.closest('[data-close]')) { play('click'); m.remove(); } });
}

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
