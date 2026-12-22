// 遊戲畫面（v0.4.0：整個畫面固定 16:9，不用捲動；事件、選擇和說明都用彈窗＋上一頁／下一頁）
import { STATS, STAT_NAME, RULES, POTIONS, RELICS, EVENTS, TIER_NAME, LOCATIONS, colorSolid, GAME_NAME, JOBS, baseOf, FACE_STAT, DMG_NAME, RACE_TRAITS, PAIR_OF, SKILLS, skillsForJob, LEVEL_EXP, FACTIONS,
  CSKILLS, MAX_CSKILLS, CSKILL_GROUPS, cskillGroup, cskillReqText, cskillGap } from '../data.js';
import {
  stepsFor, pullsFor, countFor, P, judgeInfo, partTotal, partTier, fateTier, canReroll, canFate, rerollCostFor,
  hpMax, mpMax, bonusOf, expToNext, priceFor, chanceAtLeast, tnBase, bossTn, isFailTier, pendingLevels, canLevelUp, tnLevelUp,
  maxPotions, buyBlock, itemDef, canRestock, canBrew, brewCost, declarables, canSpark, canDream, swapTargets, inheritTargets,
  canFlip, canNudge, canCut, canScout, tierWith, hasSkill, teamChance,
} from '../engine.js';
import { esc, nameTag, copyText, toast, h } from '../util.js';
import { play } from '../audio.js';
import { DiceTray } from './dice.js';
import { chatBox, loadChar, saveChar, infoBtn, showRule } from './widgets.js';
import { VERSION } from '../version.js';
import { jobFace, jobVariant, ART_CREDIT, BOSS_ART, artUrl } from '../art.js';
import { sceneHtml } from './scene.js';
import { Pager } from './pager.js';

const COLS = 7;
const GFX_NAME = { low: '低', mid: '中', high: '高' };
function loadGfx() { try { const v = localStorage.getItem('foolsparty.gfx'); return ['auto', 'low', 'mid', 'high', '2d'].includes(v) ? v : 'auto'; } catch { return 'auto'; } }
function readAutoGfx() { try { const v = localStorage.getItem('foolsparty.gfxAuto'); return GFX_NAME[v] ? v : null; } catch { return null; } }
function cellOf(i) {
  const row = Math.floor(i / COLS), c = i % COLS;
  return { row: row + 1, col: (row % 2 === 0 ? c : COLS - 1 - c) + 1 };
}
// 事件類型：戰鬥事件、力量事件、智慧事件・合力…（點了看規則）
const eventTypeName = def => (def.type === 'free' ? '劇情事件' : def.type === 'fight' ? '戰鬥事件' : `${STAT_NAME[def.stat]}事件${{ pool: '・合力', race: '・搶先' }[def.type === 'challenge' ? def.mode : ''] || ''}`);
// 點事件類型跳出來的規則
function eventRules(def, ev) {
  if (def.type === 'free') return ['不用判定，經驗 +1。'];
  if (def.type === 'fight') {
    const m = def.monster, gob = m.race === 'goblin';
    const res = ['str', 'int', 'agi'].map(k => { const v = gob ? 0 : m.resist[k] || 0; return `${STAT_NAME[k]} ${v < 0 ? '−' : '+'}${Math.abs(v)}`; }).join('、');
    return [
      '每人攻擊一次：戰士、騎士用力量，法師、僧侶用智慧，遊俠、盜賊用敏捷。',
      `打這隻怪物的加減：${res}。`,
      `怪物攻擊力 ${2 * ev.level + 6 + (gob ? 2 : 0)}，${DMG_NAME[m.dmg]}傷害，用${STAT_NAME[m.dmg]}÷3 減傷${m.dmg === 'spi' ? '，先扣魔力' : ''}。`,
      '獎勵看全隊最好的結果，不是大成功的人都會受傷。',
      ...(m.race ? [RACE_TRAITS[m.race]] : []),
    ];
  }
  if (def.type === 'crisis') return [`躲過拿經驗，失敗${def.lossCoins ? '扣金幣' : `扣體力${def.stat === 'spi' ? '（先扣魔力，不夠的部分 ×2 扣體力）' : ''}`}。`, '被拉進來的人目標值 −2。'];
  const out = [{ pool: '合力：最高的人當代表，其他人差 4 以內每人幫 +1（最多 +3）。', each: '各自判定，各拿各的結果。', race: '搶先：骰數多的先出手，失手換下一個。' }[def.mode]];
  if (def.nature === 'bad' && def.mode !== 'pool') out.push(`被拉進來的人改用${STAT_NAME[PAIR_OF[def.stat]]}躲開，目標值 −2。`);
  return out;
}
const div = (cls, html) => (html ? `<div class="${cls}">${html}</div>` : '');

export class GameView {
  constructor(root, session, app) {
    this.root = root; this.s = session; this.app = app;
    this.cache = new Map();
    this.prev = { diceId: null, turn: false, moveId: null, results: new Set(), phase: null, saved: false, countdownBeep: null };
    this.sceneHidden = new Set(); // 玩家自己收起來的事件畫面（事件 id）
    this.sceneShown = new Set(); // 輪到自己選點數時自動收起，但玩家又打開的事件
    this.pickedEv = null; // 同時模式有好幾個事件時，玩家點選要看的那個
    this.peek = null; // 點頭像看完整能力
    this.t2 = new Map(); this.t2Key = null; // v0.12.0：2D 棋子一格一格跳（pid → 顯示位置、還要走的格子）
    this.evSeen = new Map(); this.popHold = null; // v0.12.0：事件視窗等踩到的人落地
    root.innerHTML = `<div class="game">
      <header class="g-top"></header>
      <div class="g-main">
        <div class="g-play">
          <div class="g-field">
            <div class="g-col left"><div class="corner c0"></div><div class="corner c2"></div></div>
            <div class="g-center">
              <div class="board-wrap"><div class="board"></div><div class="tokens"></div></div>
              <div class="dice-wrap"><canvas class="dice"></canvas></div>
            </div>
            <div class="g-col right"><div class="corner c1"></div><div class="corner c3"></div></div>
          </div>
          <div class="g-box"><div class="box-pager"></div></div>
          <div class="peek"></div>
          <div class="lvpop"></div>
          <button class="pop-tab" data-scene="show"></button>
          <div class="ev-pop">
            <div class="pop-tabs"></div>
            <div class="pop-img"><div class="pop-scene"></div><canvas class="jdice"></canvas><div class="pop-jhead"></div>
              <button class="sc-hide" data-scene="hide" title="收起事件畫面，看場地">▲ 收起</button></div>
            <div class="pop-head"></div>
            <div class="pop-pager"></div>
          </div>
        </div>
        <aside class="g-side"><div class="g-me"></div><div class="g-log"></div><div class="g-chat"></div><div class="g-credit">${esc(ART_CREDIT)}</div></aside>
      </div>
      <div class="g-overlay"><div class="ov-card"><div class="ov-pager"></div></div></div>
      <div class="book-pop"><div class="ov-card book-card"><button type="button" class="small modal-x" data-book-close>✕ 關閉</button><div class="book-who"></div><div class="book-pager"></div></div></div>
    </div>`;
    this.el = sel => root.querySelector(sel);
    this.tray = new DiceTray(this.el('canvas.dice'));
    this.jtray = new DiceTray(this.el('canvas.jdice'));
    // v0.11.0：HD-2D 棋盤（載入失敗或選 2D 就用原本的格子棋盤）
    this.gfx = loadGfx(); this.b3 = null; this.fpsSamples = [];
    this.initB3();
    this.boxPager = new Pager(this.el('.box-pager'), { compact: true });
    this.popPager = new Pager(this.el('.pop-pager'));
    this.ovPager = new Pager(this.el('.ov-pager'), { fit: 'auto', maxH: 380 });
    this.bookPager = new Pager(this.el('.book-pager'));
    this.bookFor = null; // 打開誰的技能手冊
    this.forgetPick = null; // 商店：要學第 4 張共通技能時，選要忘掉哪張
    if (session.role !== 'solo') {
      this.chat = chatBox(session, (pid, name, color) => app.nameOf(pid, name, color));
      this.el('.g-chat').append(this.chat.el);
      this.el('.g-side').classList.add('multi');
    }
    root.addEventListener('click', e => this.onClick(e));
    root.addEventListener('mouseover', e => { const b = e.target.closest('[data-hl]'); this.tray.highlight(b ? +b.dataset.hl : this.defaultHl()); });
    // 藥水預覽只給滑鼠（手機點一下就選起來，不用滑過）
    root.addEventListener('pointerover', e => { const b = e.pointerType === 'mouse' && e.target.closest('[data-potsel]'); if (b) this.previewPotion(b); });
    root.addEventListener('pointerout', e => { const b = e.target.closest('[data-potsel]'); if (b && !b.contains(e.relatedTarget)) this.previewPotion(null); });
    root.addEventListener('mouseout', e => { if (e.target.closest('[data-hl]')) this.tray.highlight(this.defaultHl()); });
    this.onResize = () => { this.tray.resize(); this.jtray.resize(); this.cache.delete('tray'); this.cache.delete('jtray'); this.update(); };
    window.addEventListener('resize', this.onResize);
    this.raf = requestAnimationFrame(() => this.tickTimers());
    this.update();
  }
  destroy() { this.dead = true; this.b3?.dispose(); this.b3 = null; cancelAnimationFrame(this.raf); window.removeEventListener('resize', this.onResize); this.root.innerHTML = ''; }

  set(sel, html) { const el = this.el(sel); if (this.cache.get(sel) !== html) { this.cache.set(sel, html); el.innerHTML = html; } return el; }
  get g() { return this.s.game; }
  get me() { return this.g && P(this.g, this.s.myPid); }
  now() { return this.s.now(); }
  tag(pid) { const p = P(this.g, pid); return p ? nameTag(p.name, p.color, '', p.isAI ? 'ai' : '') : '?'; }
  defaultHl() { const g = this.g; if (g?.phase === 'pick' && g.pick && g.lastMove && g.pick.choices[g.lastMove.pid]) return g.lastMove.value; return null; }
  timer(end, total) { return `<div class="timer" data-end="${end}" data-total="${total}"><i></i><span></span></div>`; }
  // 等大家按確認：自己沒按就給按鈕，按了就列出還在等誰
  gateBox(g, label) {
    const gt = g.gate;
    if (!gt) return '';
    const waiting = g.players.filter(p => !p.isAI && !gt.ok[p.pid]);
    if (this.me && !this.me.isAI && !gt.ok[this.s.myPid] && this.me.growth?.length && gt.kind === 'stopEnd') return `<div class="muted gate-wait">先選完上面的成長擲骰</div>`;
    if (this.me && !this.me.isAI && !gt.ok[this.s.myPid]) return `<div class="gate-row"><button class="primary big-btn" data-ok="${gt.id}">${label}</button></div>`;
    return `<div class="muted gate-wait">${waiting.length ? `等 ${waiting.map(p => this.tag(p.pid)).join('')} 按下去…` : '馬上開始…'}</div>`;
  }
  gateMine(g) { return !!(g.gate && this.me && !this.me.isAI && !g.gate.ok[this.s.myPid]); }

  tickTimers() {
    const now = this.now();
    for (const t of this.root.querySelectorAll('.timer')) {
      const left = Math.max(0, +t.dataset.end - now);
      t.firstElementChild.style.width = `${Math.min(100, (left / +t.dataset.total) * 100)}%`;
      t.lastElementChild.textContent = `${Math.ceil(left / 1000)}`;
    }
    if (this.t2Step()) this.place2d();
    if (this.popHold != null && this.g) { const ev = this.g.events.find(e => e.id === this.popHold); if (!ev || !this.popWaiting(ev)) { this.popHold = null; this.update(); } }
    const cd = this.root.querySelector('.pg-body [data-countdown]');
    if (cd) {
      const n = Math.max(1, Math.ceil((+cd.dataset.countdown - now) / 1000));
      if (cd.textContent !== String(n)) { cd.textContent = n; if (this.prev.countdownBeep !== n) { this.prev.countdownBeep = n; play('beep'); } }
    }
    this.raf = requestAnimationFrame(() => this.tickTimers());
  }

  // ---------------- 更新 ----------------
  update() {
    const g = this.g;
    if (!g) return;
    this.sounds(g);
    this.renderTop(g);
    this.renderBoard(g);
    this.renderCorners(g);
    this.renderTray(g);
    this.renderLvPop(g);
    this.renderBox(g);
    this.renderPop(g);
    this.b3?.setPaused(this.el('.ev-pop').classList.contains('show') || this.el('.g-overlay').classList.contains('show'));
    this.renderPeek(g);
    this.renderMe(g);
    this.renderLog(g);
    this.renderOverlay(g);
    this.renderBook(g);
    this.chat?.render();
  }

  sounds(g) {
    const pv = this.prev;
    if (g.lastMove && g.lastMove.id !== pv.moveId) { pv.moveId = g.lastMove.id; play('step'); }
    const myTurn = g.phase === 'pick' && g.pick?.order[g.pick.idx] === this.s.myPid;
    if (myTurn && !pv.turn) play('turn');
    pv.turn = myTurn;
    for (const ev of g.events) {
      if (ev.results && !pv.results.has(ev.id)) {
        pv.results.add(ev.id);
        const mine = ev.results.find(r => r.pid === this.s.myPid);
        const t = mine?.tier || ev.groupTier;
        play(t === 'bigSuccess' ? 'great' : t === 'success' ? 'good' : t === 'bigFail' ? 'awful' : t === 'fail' ? 'bad' : 'pop');
      }
    }
    if (g.phase !== pv.phase) {
      if (g.phase === 'stopIntro' || g.phase === 'final' || g.phase === 'ending') play('great');
      if (g.phase === 'vote') play('pop');
      pv.phase = g.phase;
    }
    if (g.phase === 'ending' && !pv.saved) this.saveRebirth(g);
  }

  saveRebirth(g) {
    this.prev.saved = true;
    const mine = g.ending?.personal.find(x => x.pid === this.s.myPid);
    if (!mine) return;
    const c = loadChar();
    c.mods = { ...mine.rebirth };
    c.base = baseOf(c.job, c.mods);
    c.gen = (c.gen || 1) + 1;
    c.lastMarks = mine.marks;
    saveChar(c);
  }

  renderTop(g) {
    const me = this.me;
    const phase = { stopIntro: '抵達新地點', ready: '準備擲骰', roll: '擲骰中', pick: '選點數', stopEnd: '這站結束', vote: '投票選下一站', final: '最後一戰', ending: '結局' }[g.phase] || '';
    this.set('.g-top', `<div class="gt-stop">${g.stop.emoji} 第 ${g.stopNo} 站・${esc(g.stop.name)}</div>
      ${g.phase === 'final' || g.phase === 'ending' ? '<div class="gt-round">魔王城</div>' : `<div class="gt-round">回合 ${Math.min(g.round, g.stop.maxRounds)} / ${g.stop.maxRounds}</div>`}
      <div class="gt-phase">${phase}</div>
      ${me ? `<div class="gt-me">Lv${me.lv} ❤️${me.hp}/${hpMax(me)} 🔷${me.mp}/${mpMax(me)} ${'⭐'.repeat(me.fate)}${me.fainted ? ' 💫' : ''} 💰 ${me.coins}</div>` : ''}
      ${this.s.room ? `<button class="small code-btn" data-copy="${this.s.room.code}" title="點一下複製邀請碼">邀請碼 ${this.s.room.code}</button>` : ''}
      <button class="small" data-act="gfx" title="棋盤畫質：自動、低、中、高、2D（原本的格子棋盤）">${this.gfxLabel()}</button>
      <button class="small" data-act="full" title="全螢幕">⛶</button><button class="small" data-act="exit">離開</button>`);
  }

  // ---------------- HD-2D 棋盤（v0.11.0） ----------------
  gfxLabel() {
    if (this.gfx === '2d') return '畫質 2D';
    if (this.gfx === 'auto') return `畫質 自動${this.b3 ? `（${GFX_NAME[this.b3.q]}）` : ''}`;
    return `畫質 ${GFX_NAME[this.gfx]}`;
  }
  initB3() {
    if (this.gfx === '2d' || this.b3 || this.b3Loading) return;
    this.b3Loading = true;
    import('./board3d.js').then(m => {
      this.b3Loading = false;
      if (this.dead || this.b3 || this.gfx === '2d') return;
      if (!m.Board3D.supported()) throw new Error('沒有 WebGL');
      const wrap = this.el('.board-wrap');
      wrap.classList.add('hd');
      const q = this.gfx === 'auto' ? (readAutoGfx() || 'mid') : this.gfx;
      this.b3 = new m.Board3D(wrap, { quality: q, onLost: () => this.b3Fail('3D 棋盤被裝置中斷了，先改用 2D 棋盤'), onFps: f => this.onFps(f) });
      this.relayout();
    }).catch(err => { this.b3Loading = false; console.warn('3D 棋盤', err); this.b3Fail('這台裝置不能顯示 3D 棋盤，先用 2D 棋盤'); });
  }
  b3Fail(msg) {
    this.b3?.dispose(); this.b3 = null;
    this.el('.board-wrap').classList.remove('hd');
    if (!this.dead) { toast(msg, 3500); this.relayout(); }
  }
  relayout() { this.tray.resize(); this.cache.delete('tray'); this.cache.delete('.g-top'); this.cache.delete('.board'); this.update(); }
  // 自動畫質：第一次用中畫質量幾秒，太慢就降、很順就升，記在瀏覽器裡
  onFps(f) {
    if (this.gfx !== 'auto' || readAutoGfx() || !this.b3) return;
    this.fpsSamples.push(f);
    if (this.fpsSamples.length < 5) return;
    const avg = this.fpsSamples.slice(1).reduce((a, b) => a + b, 0) / (this.fpsSamples.length - 1);
    const q = avg < 28 ? 'low' : avg >= 55 ? 'high' : 'mid';
    try { localStorage.setItem('foolsparty.gfxAuto', q); } catch { /* */ }
    if (q !== this.b3.q) this.b3.setQuality(q);
    this.cache.delete('.g-top'); this.update();
  }
  cycleGfx() {
    const order = ['auto', 'low', 'mid', 'high', '2d'];
    this.gfx = order[(order.indexOf(this.gfx) + 1) % order.length];
    try { localStorage.setItem('foolsparty.gfx', this.gfx); } catch { /* */ }
    if (this.gfx === '2d') { this.b3?.dispose(); this.b3 = null; this.el('.board-wrap').classList.remove('hd'); this.relayout(); }
    else if (!this.b3) this.initB3();
    else { this.b3.setQuality(this.gfx === 'auto' ? (readAutoGfx() || 'mid') : this.gfx); this.cache.delete('.g-top'); this.update(); }
    toast(this.gfx === '2d' ? '棋盤改成 2D（原本的格子）' : `棋盤畫質：${this.gfxLabel().replace('畫質 ', '')}`);
  }

  renderBoard(g) {
    const me = this.me;
    const ear = me?.relics.includes('r_ear');
    const targets = {};
    if (g.phase === 'pick' && g.pick?.order[g.pick.idx] === this.s.myPid) {
      for (const v of new Set(g.dice.own[this.s.myPid] || [])) {
        const to = Math.min(me.pos + stepsFor(g, me.pid, v), RULES.PATH_LEN);
        (targets[to] ||= []).push(v);
      }
    }
    const rows = Math.ceil((RULES.PATH_LEN + 1) / COLS);
    const cells = g.stop.path.map((sq, i) => {
      const { row, col } = cellOf(i);
      let icon = '❓', title = '事件', cls = 'ev';
      if (sq.type === 'start') { icon = '🚩'; title = '起點'; cls = 'start'; }
      else if (sq.type === 'goal') { icon = '🏁'; title = '終點'; cls = 'goal'; }
      else if (sq.type === 'shop') { icon = '🛒'; title = '商店'; cls = 'shop'; }
      else if (sq.lucky) { icon = '🍀'; title = `好運：${EVENTS[sq.ev].name}`; cls = 'lucky'; }
      else if (ear) { icon = EVENTS[sq.ev].emoji; title = EVENTS[sq.ev].name; }
      const t = targets[i];
      return `<div class="sq ${cls} ${t ? 'target' : ''}" data-i="${i}" style="grid-row:${row};grid-column:${col}" title="${esc(title)}"><span class="sq-n">${i}</span><span class="sq-i">${icon}</span>${t ? `<span class="sq-t">${t.join('/')} 點</span>` : ''}</div>`;
    }).join('');
    const board = this.set('.board', cells);
    board.style.gridTemplateRows = `repeat(${rows}, 1fr)`;
    if (this.b3) {
      this.t2.clear(); this.t2Key = null;
      const cur = g.phase === 'pick' && g.pick ? g.pick.order[g.pick.idx] : null;
      const end = g.phase === 'final' || g.phase === 'ending';
      this.b3.update({
        stopKey: `${g.stopNo}|${end ? 'final' : g.stop.locId}`, locId: end ? 'final' : g.stop.locId, seed: g.stopNo, path: g.stop.path,
        players: g.players.map(p => ({
          pid: p.pid, job: p.job, color: colorSolid(p.color), alt: jobVariant(g.players, p.pid) % 2 === 1,
          chip: p.isAI && p.name.startsWith('電腦') && p.name.length > 2 ? p.name.slice(2, 3) : p.name.slice(0, 1),
          pos: p.pos, fainted: !!p.fainted, glow: pendingLevels(p) > 0, me: p.pid === this.s.myPid, turn: cur === p.pid,
        })),
        targets, ear, emojiOf: sq => EVENTS[sq.ev]?.emoji || '❓',
      });
      return;
    }
    // 棋子（v0.12.0：一格一格跳，跟 3D 一樣一格約 0.34 秒）
    const key = `${g.stopNo}|${g.phase === 'final' || g.phase === 'ending' ? 'f' : g.stop.locId}`;
    if (key !== this.t2Key) { this.t2Key = key; this.t2.clear(); }
    for (const p of g.players) {
      let st = this.t2.get(p.pid);
      if (!st) { st = { shown: p.pos, queue: [], next: 0, landAt: 0 }; this.t2.set(p.pid, st); }
      const last = st.queue.length ? st.queue[st.queue.length - 1] : st.shown;
      if (p.pos !== last) {
        const dir = p.pos > last ? 1 : -1;
        for (let k = last + dir; dir > 0 ? k <= p.pos : k >= p.pos; k += dir) st.queue.push(k);
        if (st.queue.length > 10) { st.queue = []; st.shown = p.pos; }
      }
    }
    for (const pid of [...this.t2.keys()]) if (!g.players.some(p => p.pid === pid)) this.t2.delete(pid);
    this.t2Step();
    this.place2d();
  }

  // 2D 棋子往前走一格（時間到才走）；有走就回傳 true
  t2Step() {
    if (this.b3 || !this.t2.size) return false;
    const now = performance.now();
    let moved = false;
    for (const [pid, st] of this.t2) {
      if (!st.queue.length || now < st.next) continue;
      st.shown = st.queue.shift(); st.next = now + 340; moved = true;
      if (!st.queue.length) st.landAt = now + 320;
      const t = this.el('.tokens')?.querySelector(`[data-pid="${pid}"]`);
      if (t) { t.classList.remove('hop'); void t.offsetWidth; t.classList.add('hop'); }
    }
    return moved;
  }

  place2d() {
    const g = this.g;
    if (!g || this.b3) return;
    const tokens = this.el('.tokens'), board = this.el('.board');
    for (const p of g.players) {
      let t = tokens.querySelector(`[data-pid="${p.pid}"]`);
      if (!t) { t = h(`<div class="token" data-pid="${p.pid}" title="${esc(p.name)}"></div>`); tokens.append(t); }
      t.style.background = colorSolid(p.color);
      // 電腦隊友的名字都是「電腦○○」，棋子上改寫第三個字才分得出來
      t.textContent = p.isAI && p.name.startsWith('電腦') && p.name.length > 2 ? p.name.slice(2, 3) : p.name.slice(0, 1);
      t.classList.toggle('me', p.pid === this.s.myPid);
      const at = this.t2.get(p.pid)?.shown ?? p.pos;
      const sq = board.querySelector(`[data-i="${at}"]`);
      if (sq) {
        const same = g.players.filter(q => (this.t2.get(q.pid)?.shown ?? q.pos) === at);
        const k = same.indexOf(p);
        t.style.left = `${sq.offsetLeft + 3 + (k % 2) * 18}px`;
        t.style.top = `${sq.offsetTop + sq.offsetHeight - 21 - Math.floor(k / 2) * 14}px`;
      }
    }
  }

  // v0.12.0：事件的主人還在走（或剛落地不到 0.4 秒）就先不彈事件視窗；最多等 6 秒以防萬一
  popWaiting(ev) {
    if (ev.owner == null) return false;
    const now = performance.now();
    if (!this.evSeen.has(ev.id)) this.evSeen.set(ev.id, now);
    if (now - this.evSeen.get(ev.id) > 6000) return false;
    if (this.b3) return this.b3.busy(ev.owner);
    const st = this.t2.get(ev.owner);
    return !!(st && (st.queue.length || now < st.landAt + 400));
  }

  // 四角頭像：照座位順序放在場地四個角落，點一下看完整能力
  renderCorners(g) {
    const ev = this.featuredEvent(g);
    const inEv = new Set(ev ? ev.parts.map(pt => pt.pid) : []);
    const cur = g.phase === 'pick' && g.pick ? g.pick.order[g.pick.idx] : null;
    for (let i = 0; i < 4; i++) {
      const p = g.players[i];
      let html = '';
      if (p) {
        const face = jobFace(p.job, jobVariant(g.players, p.pid));
        const job = JOBS[p.job];
        const hm = hpMax(p), mm = mpMax(p);
        const pct = (v, m) => Math.max(0, Math.min(100, (v / Math.max(1, m)) * 100));
        const member = this.s.room?.members.find(m => m.pid === p.pid);
        const off = member && !member.connected && !p.isAI;
        const isMe = p.pid === this.s.myPid;
        const lvn = pendingLevels(p);
        const lvTitle = isMe && lvn ? (canLevelUp(g, p.pid) ? `點一下升到 ${p.lv + lvn} 級！` : `可以升到 ${p.lv + lvn} 級，這個事件做完就能點`) : `點一下看 ${esc(p.name)} 的能力`;
        html = `<div class="cn ${isMe ? 'me' : ''} ${inEv.has(p.pid) ? 'in-ev' : ''} ${cur === p.pid ? 'turn' : ''} ${p.fainted ? 'faint' : ''} ${this.peek === p.pid ? 'peeking' : ''} ${lvn ? 'lvup' : ''}" style="--pc:${colorSolid(p.color)}" data-peek="${p.pid}" ${isMe && lvn ? (canLevelUp(g, p.pid) ? 'data-lvup="1"' : 'data-lvwait="1"') : ''} title="${lvTitle}">
          ${face ? `<img src="${face}" alt="" draggable="false">` : `<div class="cn-noart">${esc(p.name.slice(0, 1))}</div>`}
          <div class="cn-tag"><b>${esc(p.name)}${p.pid === this.s.myPid ? '（你）' : ''}</b><small>${job ? job.name : ''} Lv${p.lv}${off ? '・斷線' : ''}</small>
            <div class="cn-bars"><i class="hp" style="width:${pct(p.hp, hm)}%"></i></div><div class="cn-bars"><i class="mp" style="width:${pct(p.mp, mm)}%"></i></div></div>
          ${p.fainted ? '<span class="cn-badge">💫</span>' : cur === p.pid ? '<span class="cn-badge">▶</span>' : ''}
          ${lvn ? `<span class="cn-lv">⬆️ ${isMe ? (canLevelUp(g, p.pid) ? '點我升級' : '事件後升級') : '可升級'}</span>` : ''}</div>`;
      }
      this.set(`.corner.c${i}`, html);
    }
  }

  // 一個人的完整能力卡（右欄的自己、點頭像看別人都用這個）
  playerCard(g, p) {
    const stats = STATS.map(k => `<span class="ps" title="${STAT_NAME[k]} ${p.stats[k]}，判定加成 +${bonusOf(p.stats[k])}">${STAT_NAME[k][0]}<b>${p.stats[k]}</b><i>+${bonusOf(p.stats[k])}</i></span>`).join('');
    // v0.9.0：藥水、遺物點一下開說明（手機也能看）
    const pots = p.potions.map(id => infoBtn('potion', id, POTIONS[id].emoji, 'it')).join('');
    // 技能手冊：點開看所有共通技能（不是一般的說明小彈窗）
    const bookBtn = (pid, inner, cls) => `<button type="button" class="info-b relic ${cls}" data-book="${pid}" aria-label="通用技能手冊">${inner}</button>`;
    const rels = p.relics.map(id => (id === 'r_book' ? bookBtn(p.pid, RELICS[id].emoji, 'it') : infoBtn('relic', id, RELICS[id].emoji, 'it'))).join('');
    const member = this.s.room?.members.find(m => m.pid === p.pid);
    const off = member && !member.connected && !p.isAI;
    const hm = hpMax(p), mm = mpMax(p), nx = expToNext(p);
    const bar = (cls, v, max, label) => `<div class="bar ${cls}" title="${label} ${v}/${max}"><i style="width:${Math.max(0, Math.min(100, (v / Math.max(1, max)) * 100))}%"></i><span>${label} ${v}/${max}</span></div>`;
    const names = [...p.potions.map(id => infoBtn('potion', id, `${POTIONS[id].emoji} ${esc(POTIONS[id].name)}`, 'nm')), ...p.relics.map(id => (id === 'r_book' ? bookBtn(p.pid, `${RELICS[id].emoji} ${esc(RELICS[id].name)}`, 'nm') : infoBtn('relic', id, `${RELICS[id].emoji} ${esc(RELICS[id].name)}`, 'nm')))];
    return `<div class="pc ${p.pid === this.s.myPid ? 'me' : ''}" style="--pc:${colorSolid(p.color)}">
      <div class="pc-h">${this.tag(p.pid)}${p.job ? `<span class="badge job">${JOBS[p.job].emoji}${JOBS[p.job].name}</span>` : ''}${p.isAI ? '<span class="badge">AI</span>' : ''}${off ? '<span class="badge off">斷線</span>' : ''}${p.fainted ? '<span class="badge off">昏倒</span>' : ''}
      </div>
      <div class="pc-lv"><b>Lv${p.lv}</b> <small>經驗 ${p.exp}${nx ? `/${nx}` : '（滿級）'}</small> <span class="pc-fate" title="命運變轉：兩顆判定骰翻面，每站 1 次">${'⭐'.repeat(p.fate) || '☆'}</span></div>
      <div class="pc-lv2"><span class="pc-pos">${p.arrived ? `🏁 第${p.arrivedOrder}個到` : `第${p.pos}格`}</span><span class="pc-coin">💰${p.coins}</span><span class="pc-pot" title="藥水最多 ${maxPotions(p)} 瓶">🧪${p.potions.length}/${maxPotions(p)}</span></div>
      <div class="pc-bars">${bar('hp', p.hp, hm, '體力')}${bar('mp', p.mp, mm, '魔力')}</div>
      <div class="pc-stats">${stats}</div>
      <div class="pc-items">${pots || '<small>沒有藥水</small>'}<span class="sep"></span>${rels}</div>
      ${names.length ? `<div class="pc-names">${names.join('')}</div>` : ''}
      ${this.skillLine(p)}${this.cskillLine(p)}</div>`;
  }

  // 共通技能：學會的（最多 3 張）＋預知夢的點數
  cskillLine(p) {
    const list = p.cskills || [];
    if (!list.length) return '';
    const chips = list.map(id => infoBtn('cskill', id, `${CSKILLS[id].emoji}${esc(CSKILLS[id].name)}`, 'sk', true)).join('');
    const dream = p.dream ? `<small class="sk-next">🔮 預知夢 ${p.dream.join('・')}</small>` : '';
    return `<div class="pc-skills cs"><small>共通 ${list.length}/${MAX_CSKILLS}</small>${chips}${dream}</div>`;
  }

  // 技能：學會的 + 下一個要幾級
  skillLine(p) {
    const all = skillsForJob(p.job);
    if (!all.length) return '';
    // v0.9.0：三個技能都列出來，還沒學的是灰色，一樣可以點開看效果
    const next = all.find(k => !p.skills?.includes(k.id));
    const chips = all.map(k => {
      const have = !!p.skills?.includes(k.id);
      return infoBtn('skill', k.id, `${have ? '' : `<small>Lv${k.lv}</small>`}${k.emoji}${esc(k.name)}`, `sk ${have ? '' : 'off'}`, have);
    }).join('');
    const nx = next ? `<small class="sk-next">${p.exp < LEVEL_EXP[next.lv] ? `再 ${LEVEL_EXP[next.lv] - p.exp} 經驗` : '點頭像升級'}</small>` : '';
    return `<div class="pc-skills">${chips}${nx}</div>`;
  }

  // 升級彈窗：點發光的頭像以後跳出來，說明這次拿到什麼
  renderLvPop(g) {
    const me = this.me;
    const el = this.el('.lvpop');
    if (this.prev.lvSeen === undefined) this.prev.lvSeen = me?.lvUp?.id ?? 0; // 剛進畫面：不重播舊的
    if (me?.lvUp && me.lvUp.id !== this.prev.lvSeen) this.lvShow = me.lvUp;
    const u = this.lvShow;
    if (!u) { if (el.className !== 'lvpop') { el.className = 'lvpop'; this.set('.lvpop', ''); } return; }
    const n = u.to - u.from;
    const gains = {};
    for (const k of u.gains) gains[k] = (gains[k] || 0) + 1;
    const lines = [
      `所有判定 +${n}`,
      `職業成長：${Object.entries(gains).map(([k, v]) => `${STAT_NAME[k]} +${v}`).join('、')}`,
      `體力上限 +${n * RULES.HP_PER_LV + (u.learned.includes('w_tough') ? 6 : 0)}、魔力上限 +${n * RULES.MP_PER_LV}`,
    ];
    // 每升 1 級多一次成長骰：還沒選的放按鈕，選完的寫已選
    const rolls = (u.rolls || []).map(r => {
      const head = `<span class="label">🎲 ${r.lv} 級成長骰：<span class="die-chip">${r.a}</span><span class="die-chip">${r.b}</span></span>`;
      if (r.auto) return `<div class="grow-box lv-roll">${head}<b>兩顆一樣：${STAT_NAME[r.auto]} +1</b></div>`;
      const g = me.growth.find(x => x.id === r.id);
      if (!g) return `<div class="grow-box lv-roll">${head}<b>選好了 ✓</b></div>`;
      const ka = FACE_STAT[g.a], kb = FACE_STAT[g.b];
      const btn = k => `<button class="grow-btn" data-grow="${g.id}" data-k="${k}">${STAT_NAME[k]} ${me.stats[k]} → ${me.stats[k] + 1}${bonusOf(me.stats[k] + 1) > bonusOf(me.stats[k]) ? ' <small>加成 +1！</small>' : ''}</button>`;
      return `<div class="grow-box lv-roll">${head}選一項 +1：${btn(ka)}${btn(kb)}</div>`;
    }).join('');
    const waiting = (u.rolls || []).some(r => !r.auto && me.growth.some(x => x.id === r.id));
    const skills = u.learned.map(id => `<div class="lv-sk"><b>✨ 學會 ${SKILLS[id].emoji} ${esc(SKILLS[id].name)}</b><span>${esc(SKILLS[id].desc)}</span></div>`).join('');
    const next = skillsForJob(me.job).find(k => !me.skills?.includes(k.id));
    el.className = 'lvpop show';
    this.set('.lvpop', `<div class="lv-card"><h2>⬆️ 升到 ${u.to} 級！</h2><ul>${lines.map(x => `<li>${x}</li>`).join('')}</ul>${rolls}${skills}
      ${next ? `<p class="muted">下一個技能：Lv${next.lv} ${next.emoji}${esc(next.name)}</p>` : '<p class="muted">三個職業技能都學會了！</p>'}
      <button class="primary" data-lvclose="${u.id}" ${waiting ? 'disabled' : ''}>${waiting ? '先選成長骰' : '好！'}</button></div>`);
  }

  renderMe(g) {
    const me = this.me;
    this.set('.g-me', me ? this.playerCard(g, me) : '');
  }

  renderPeek(g) {
    const i = g.players.findIndex(p => p.pid === this.peek);
    const el = this.el('.peek');
    if (i < 0) { this.peek = null; el.className = 'peek'; this.set('.peek', ''); return; }
    el.className = `peek show at${i}`;
    this.set('.peek', `<button class="small peek-x" data-peek-close>✕</button>${this.playerCard(g, g.players[i])}`);
  }

  // 畫面上要演的事件：玩家點選的優先，再來是有自己的那個，不然就第一個
  featuredEvent(g) {
    return g.events.find(ev => ev.id === this.pickedEv) || g.events.find(ev => ev.parts.some(pt => pt.pid === this.s.myPid)) || g.events[0] || null;
  }

  renderTray(g) {
    // 還沒擲過骰：桌上只有共用骰
    const dice = g.dice || { id: 0, pos: { shared: g.tableShared || [], own: {} } };
    const look = { shared: { fill: '#fff8dc', pip: '#3e2723', ring: '#c9a227' } };
    for (const p of g.players) look[p.pid] = { fill: colorSolid(p.color), pip: '#fff' };
    const players = g.players.map(p => ({ seat: p.seat, color: colorSolid(p.color), label: p.name + (p.pid === this.s.myPid ? '（你）' : '') }));
    const key = JSON.stringify([dice.id, dice.pos, players, this.tray.W, this.tray.H, window.__stageScale]);
    if (this.cache.get('tray') === key) return;
    this.cache.set('tray', key);
    const fresh = dice.id !== this.prev.diceId;
    this.prev.diceId = dice.id;
    this.tray.set({ dice, look, players, rollId: dice.id, animate: fresh && (g.phase === 'roll' || (g.phase === 'final' && g.final?.sub === 'roll')) });
    this.tray.highlight(this.defaultHl());
  }

  // ---------------- 最下面的訊息框：選點數、擲骰、成長 ----------------
  renderBox(g) {
    const me = this.me;
    const secs = [];
    const lvRollIds = new Set((this.lvShow?.rolls || []).map(r => r.id));
    const boxGrow = me?.growth?.filter(x => !lvRollIds.has(x.id)) || [];
    // v0.8.0：在終點休息的成長骰不打斷你，這站結束時一起選
    if (boxGrow.length && g.phase !== 'stopEnd') secs.push({ id: 'grow', blocks: [`<div class="hint">🌱 在終點休息的成長骰已經有 ${boxGrow.length} 次，這站結束時一起選。</div>`] });
    const blocks = [];
    let gate = false;
    if (g.phase === 'pick' && g.pick) {
      const pk = g.pick;
      const order = pk.order.map((pid, i) => {
        const st = i < pk.idx ? (pk.choices[pid] ? `✓ ${pk.choices[pid]} 點` : '🏋️ 被扛走') : i === pk.idx ? (g.turnMode !== 'simul' && (g.events.length || g.queue.length) ? '下一個' : '▶ 選擇中') : '等待';
        return `<span class="po ${i === pk.idx ? 'cur' : ''} ${i < pk.idx ? 'done' : ''}">${this.tag(pid)}<small>${st}</small></span>`;
      }).join('<span class="po-arrow">›</span>');
      const myPick = pk.order[pk.idx] === this.s.myPid && !(g.turnMode !== 'simul' && (g.events.length || g.queue.length));
      // 輪到你選的時候不放順序列（頭像上有 ▶），讓點數按鈕跟說明放在同一頁
      if (!myPick) blocks.push(`<div class="pick-order" title="${g.turnMode === 'simul' ? '落後的先選' : '落後的先選，走完事件才換下一個'}"><span class="label">順序</span>${order}</div>`);
      const cur = pk.order[pk.idx];
      const busy = g.turnMode !== 'simul' && (g.events.length || g.queue.length);
      if (cur && busy) {
        const owner = g.events[0] ? P(g, g.events[0].owner) : null;
        blocks.push(`<div class="box-line">${owner ? `${this.tag(owner.pid)} 的事件還沒結束，` : ''}結束後換 ${this.tag(cur)} 選點數…</div>`);
        const tools = this.pickTools(g);
        if (tools) blocks.push(tools);
      } else if (cur === this.s.myPid) {
        gate = true;
        const vals = [...new Set(g.dice.own[me.pid] || [])].sort((a, b) => a - b);
        const btns = vals.map(v => {
          const to = Math.min(me.pos + stepsFor(g, me.pid, v), RULES.PATH_LEN);
          const sq = g.stop.path[to];
          const where = sq.type === 'goal' ? '🏁 終點' : sq.type === 'shop' ? '🛒 商店' : sq.lucky ? `🍀 ${EVENTS[sq.ev].name}` : me.relics.includes('r_ear') ? `${EVENTS[sq.ev].emoji} ${EVENTS[sq.ev].name}` : '❓ 事件';
          const done = sq.type !== 'goal' && (g.pick?.joined?.[me.pid] || []).includes(to);
          const pulls = sq.type === 'goal' || done ? [] : pullsFor(g, me.pid, v);
          const info = done ? `這格這回合處理過了，會改遇到別的事 · 骰數 ${countFor(g, me.pid, v)}${pullsFor(g, me.pid, v).length ? ` · 會拉到 ${pullsFor(g, me.pid, v).map(pid => esc(P(g, pid).name)).join('、')}` : ''}`
            : `骰數 ${countFor(g, me.pid, v)}${pulls.length ? ` · 會拉到 ${pulls.map(pid => esc(P(g, pid).name)).join('、')}` : ' · 不會拉到人'}`;
          const btn = `<button class="pick-btn" data-pick="${v}" data-hl="${v}"><b class="pv">${v}</b><span>走 ${to - me.pos} 格 → 第 ${to} 格 ${where}</span>
            <small>${info}</small></button>`;
          // 踩點：會停在壞事件就多一個「停前一格」
          if (!canScout(g, me.pid, v)) return btn;
          const sq2 = g.stop.path[to - 1];
          const w2 = sq2.type === 'shop' ? '🛒 商店' : sq2.lucky ? `🍀 ${EVENTS[sq2.ev].name}` : me.relics.includes('r_ear') ? `${EVENTS[sq2.ev].emoji} ${EVENTS[sq2.ev].name}` : '❓ 事件';
          return btn + `<button class="pick-btn scout" data-pick="${v}" data-short="1" data-hl="${v}"><b class="pv">${v}</b><span>💨 踩點：第 ${to} 格是壞事，改停第 ${to - 1} 格 ${w2}</span>
            <small>${CSKILLS.c_scout.emoji} 踩點・骰數 ${countFor(g, me.pid, v)}${pullsFor(g, me.pid, v).length ? ` · 會拉到 ${pullsFor(g, me.pid, v).map(pid => esc(P(g, pid).name)).join('、')}` : ''}</small></button>`;
        }).join('');
        blocks.push(`<div class="box-say">輪到你了！選一顆自己的骰子走（沒有限時）</div>`);
        if (me.fainted) blocks.push('<div class="box-line">💫 你昏倒了，這次不管選幾點都只能被拖著走 1 格，走完會醒來（體力回到一半）</div>');
        blocks.push(`<div class="pick-btns">${btns}</div>`);
        const tools = this.pickTools(g);
        if (tools) blocks.push(tools);
      } else if (cur) {
        blocks.push(`<div class="box-line">等 ${this.tag(cur)} 選點數…</div>`);
        const tools = this.pickTools(g);
        if (tools) blocks.push(tools);
        if (me?.arrived) blocks.push('<div class="hint">你已經到終點了，回合結束時會擲骰加能力，但還是可能被拉進別人的事件。</div>');
      } else blocks.push(`<div class="box-line">${g.events.length || g.queue.length ? '等事件結算完…' : '回合結束'}</div>`);
    } else if (g.phase === 'roll') blocks.push('<div class="box-say big">🎲 大家一起擲骰！共用骰（金框）被撞到才會換點數</div>');
    else if (g.phase === 'ready') {
      blocks.push(`<div class="box-say">第 ${g.round} / ${g.stop.maxRounds} 回合　看完上一回合了嗎？大家都按了才會一起擲骰</div>`);
      blocks.push(this.gateBox(g, '🎲 擲骰！'));
      gate = this.gateMine(g);
      if (this.me?.arrived) blocks.push('<div class="hint">你已經到終點了，還是會擲骰，也還是可能被拉進別人的事件。</div>');
    } else if (g.phase === 'final' && g.final) {
      const fi = g.final;
      blocks.push(`<div class="final-bar">😈 最後一戰 第 ${Math.min(fi.round + 1, 3)} / 3 回合（目標值 ${bossTn(g)}，全隊合力）　目前戰果 ${fi.rounds.map(r => `${EVENTS[r.defId].emoji}${TIER_NAME[r.tier]}`).join(' ') || '—'}</div>`);
      if (fi.sub === 'roll') blocks.push('<div class="box-line">大家擲骰，每人取自己出現最多的點數當骰數（每多 1 顆 +2）。</div>');
    } else blocks.push(`<div class="box-line muted">${{ stopIntro: '抵達新地點', stopEnd: '這站結束', vote: '投票選下一站', ending: '旅程結束' }[g.phase] || ''}</div>`);
    if (g.queue.length) blocks.push(`<div class="ev-queue">排隊中的事件：${g.queue.map(ev => `${ev.kind === 'shop' ? '🛒 商店' : `${EVENTS[ev.defId].emoji} ${EVENTS[ev.defId].name}`}（${esc(P(g, ev.owner).name)}）`).join('、')}　<small>有人還在別的事件裡，等他結束再開始。</small></div>`);
    // v0.8.0：升級提示放在最後，不會把選點數的按鈕擠到下一頁
    if (me && pendingLevels(me)) {
      blocks.push(canLevelUp(g, me.pid)
        ? `<div class="box-lv" data-lvup="1">✨ 你可以升到 ${me.lv + pendingLevels(me)} 級了！點你發光的頭像升級</div>`
        : `<div class="box-lv wait">✨ 可以升到 ${me.lv + pendingLevels(me)} 級了，這個事件做完就能點頭像升級</div>`);
    }
    secs.push({ id: 'main', blocks, gate });
    this.boxPager.update(`${g.phase}:${g.stopNo}:${g.round}:${g.pick?.idx ?? ''}`, secs);
  }

  // 選點數時可以用的共通技能：掀桌、手巧、插隊
  pickTools(g) {
    const me = this.me;
    if (!me || me.isAI) return '';
    const b = [];
    if (canFlip(g, me.pid)) b.push(`<button class="small" data-flip="1" title="${esc(CSKILLS.c_flip.desc)}">🪓 掀桌：共用骰全部重丟（這站剩 ${me.flipLeft} 次）</button>`);
    if (canNudge(g, me.pid)) {
      const own = g.dice.own[me.pid] || [];
      own.forEach((v, k) => {
        if (v > 1) b.push(`<button class="small" data-nudge="${k}" data-d="-1">🎲 ${v} → ${v - 1}</button>`);
        if (v < 6) b.push(`<button class="small" data-nudge="${k}" data-d="1">🎲 ${v} → ${v + 1}</button>`);
      });
      b.push(`<small>手巧這站剩 ${me.nudgeLeft} 次</small>`);
    }
    if (canCut(g, me.pid)) {
      const pk = g.pick;
      const i = pk.order.indexOf(me.pid);
      if (i > pk.idx) b.push('<button class="small" data-cut="first">⚡ 插隊：下一個換我選</button>');
      if (i < pk.order.length - 1) b.push('<button class="small" data-cut="last">⚡ 插隊：我最後再選</button>');
    }
    return b.length ? `<div class="skill-tools">${b.join('')}</div>` : '';
  }

  growthBlocks(me) {
    return me.growth.map(gr => {
      const ka = FACE_STAT[gr.a], kb = FACE_STAT[gr.b];
      const btn = k => `<button class="grow-btn" data-grow="${gr.id}" data-k="${k}">${STAT_NAME[k]} ${me.stats[k]} → ${me.stats[k] + 1}${bonusOf(me.stats[k] + 1) > bonusOf(me.stats[k]) ? ' <small>加成 +1！</small>' : ''}</button>`;
      return `<div class="grow-box"><span class="label">🌱 成長擲骰（${esc(gr.why)}）：擲出 <span class="die-chip">${gr.a}</span><span class="die-chip">${gr.b}</span>，選一項 +1</span>${btn(ka)}${btn(kb)}</div>`;
    });
  }

  // ---------------- 事件彈窗：上面是圖（判定時變成骰桌），下面是文字和按鈕，字多就分頁 ----------------
  renderPop(g) {
    const pop = this.el('.ev-pop'), tab = this.el('.pop-tab');
    const ev = this.featuredEvent(g);
    if (!ev) {
      pop.classList.remove('show'); tab.classList.remove('show'); this.cache.delete('jtray');
      this.pickedEv = null; this.popHold = null;
      return;
    }
    if (this.popWaiting(ev)) { pop.classList.remove('show'); tab.classList.remove('show'); this.popHold = ev.id; return; }
    this.popHold = null;
    const pk = g.pick;
    const myPickTurn = g.phase === 'pick' && pk && pk.order[pk.idx] === this.s.myPid && g.turnMode === 'simul';
    // v0.8.0：只有電腦隊友的事件先收起來，不蓋住棋盤（上面的按鈕可以打開來看）
    const aiOnly = ev.parts.length > 0 && ev.parts.every(pt => P(g, pt.pid)?.isAI);
    const hidden = this.sceneHidden.has(ev.id) || ((myPickTurn || aiOnly) && !this.sceneShown.has(ev.id));
    const def = ev.kind === 'shop' ? null : EVENTS[ev.defId];
    const owner = P(g, ev.owner);
    const title = ev.kind === 'shop' ? '🛒 商店' : `${def.emoji} ${def.name}`;
    tab.dataset.sid = ev.id;
    tab.textContent = `▼ 打開事件畫面：${title}`;
    tab.classList.toggle('show', hidden);
    pop.classList.toggle('show', !hidden);
    pop.classList.toggle('boss', !!ev.boss);
    if (hidden) return;
    // 同時有好幾個事件：上方小按鈕切換
    this.set('.pop-tabs', g.events.length > 1 ? g.events.map(e => {
      const t = e.kind === 'shop' ? '🛒 商店' : `${EVENTS[e.defId].emoji} ${EVENTS[e.defId].name}`;
      const mine = e.parts.some(pt => pt.pid === this.s.myPid);
      return `<button class="small ${e.id === ev.id ? 'on' : ''}" data-evtab="${e.id}">${t}（${esc(P(g, e.owner).name)}）${mine ? ' ★' : ''}</button>`;
    }).join('') : '');
    pop.classList.toggle('tabs', g.events.length > 1);
    this.el('.sc-hide').dataset.sid = ev.id;

    // 圖：判定骰在丟的時候，圖片那塊變成骰桌
    const rolling = !!(ev.jroll && ev.stage === 'jroll');
    pop.classList.toggle('rolling', rolling);
    // 選藥水的時候圖矮一點，算式和藥水才放得進同一頁
    pop.classList.toggle('deciding', ev.kind !== 'shop' && def.type !== 'free' && (ev.stage === 'reveal' || ev.stage === 'potion'));
    const myPt = ev.parts.find(pt => pt.pid === this.s.myPid);
    pop.classList.toggle('tight', ev.stage === 'potion' && !!myPt && !myPt.decided && declarables(g, ev, myPt).length > 0);
    const heroes = ev.parts.map(pt => P(g, pt.pid)).filter(Boolean).map(p => ({ name: p.name, color: p.color, job: p.job, v: jobVariant(g.players, p.pid) }));
    const locId = g.phase === 'final' || ev.boss ? 'final' : g.stop.locId;
    let scene;
    if (ev.kind === 'shop') scene = sceneHtml({ locId, kind: 'shop', heroes, emoji: '🛒' });
    else {
      // v0.8.0：各自判定時顯示你自己的結果；不用判定的事件不顯示成功／失敗
      const myRes = ev.results?.find(r => r.pid === this.s.myPid);
      const teamTier = def.mode === 'pool' || def.type === 'fight';
      const tier = ev.stage === 'result' && def.type !== 'free' ? ((teamTier && ev.groupTier) || myRes?.tier || ev.groupTier || ev.results?.[0]?.tier) : null;
      scene = sceneHtml({
        locId, kind: def.type === 'fight' ? 'fight' : 'event', boss: !!ev.boss, defId: ev.defId, heroes,
        emoji: def.emoji,
        tier, tierName: tier ? `${TIER_NAME[tier]}！` : '',
      });
    }
    this.set('.pop-scene', scene);
    this.renderJudge(g, ev, rolling);

    // 標題列
    const stage = ev.kind === 'shop' ? { reveal: '開門中', shop: '大家同時逛', result: '打烊' }[ev.stage] || ''
      : { reveal: '翻開事件', potion: '決定要不要用藥水', jroll: '擲判定骰', adjust: '可以改骰子', result: '結果' }[ev.stage] || '';
    this.set('.pop-head', `<span class="ev-emoji">${ev.kind === 'shop' ? '🛒' : def.emoji}</span><b>${ev.kind === 'shop' ? '商店' : esc(def.name)}</b>
      ${ev.kind === 'shop' ? '' : `<button type="button" class="ev-type" data-rule="${ev.id}" title="點一下看規則">${eventTypeName(def)}</button>`}<span class="ev-stage">${stage}</span>${this.me && pendingLevels(this.me) && canLevelUp(g, this.me.pid) ? '<button class="small lv-chip" data-lvup="1" title="事件畫面蓋住頭像時，也可以在這裡升級">⬆️ 可以升級！</button>' : ''}`);
    const secs = ev.kind === 'shop' ? this.shopSections(g, ev) : this.eventSections(g, ev);
    this.popPager.update(`ev${ev.id}`, secs);
  }

  renderJudge(g, ev, rolling) {
    const hd = this.el('.pop-jhead');
    if (!rolling) { this.cache.delete('jtray'); if (hd.innerHTML) hd.innerHTML = ''; return; }
    const def = EVENTS[ev.defId];
    const head = `🎲 判定骰・${def.emoji} ${esc(def.name)}　大家一起丟！`;
    if (hd.innerHTML !== head) hd.innerHTML = head;
    const look = {};
    for (const p of g.players) look[p.pid] = { fill: colorSolid(p.color), pip: '#fff' };
    const players = ev.parts.filter(pt => pt.dice).map(pt => { const p = P(g, pt.pid); return { seat: p.seat, color: colorSolid(p.color), label: p.name + (p.pid === this.s.myPid ? '（你）' : '') }; });
    const key = JSON.stringify([ev.jroll.id, ev.jroll.pos, players, this.jtray.W, window.__stageScale]);
    if (this.cache.get('jtray') === key) return;
    this.cache.set('jtray', key);
    this.jtray.set({ dice: ev.jroll, look, players, rollId: ev.jroll.id, animate: true });
  }

  // 一個人這次判定的算式：2D6＋等級＋能力加成＋骰子加成＝2D6＋7＋藥水。目標值N，要擲N以上，約N%
  // potion：試算喝這瓶會怎樣（不給就看他已經用掉的）
  formula(g, ev, pt, potion = pt.potion) {
    const p = P(g, pt.pid);
    const sg = v => `${v < 0 ? '－' : '＋'}${Math.abs(v)}`;
    const base = judgeInfo(g, ev, { ...pt, potion: null });
    const cur = { ...pt, potion };
    const info = potion ? judgeInfo(g, ev, cur) : base;
    const plus = info.base - base.base;
    // items：等級、能力（或戰術指導）、骰數，其他（怪物抗性、遺物、技能）有加減才會在裡面
    const name = n => esc(n.replace(/（.*）/, ''));
    const dice = base.items.find(([n]) => /^骰數\d/.test(n));
    const [, stat, ...rest] = base.items;
    const statName = stat[0].startsWith('戰術指導') ? '戰術指導' : STAT_NAME[base.stat];
    const extra = rest.filter(x => x !== dice).map(([n, v]) => `${v < 0 ? '－' : '＋'}${name(n)}${Math.abs(v)}`).join('');
    // 身上有這次能加點數的藥水、還沒選：算式後面留「＋藥水」
    const canAdd = !potion && ev.stage === 'potion' && !pt.decided && p.potions.some(id => this.potionPlus(g, ev, pt, id) > 0);
    const tail = plus ? `<b class="fx-pot">${sg(plus)}</b>` : canAdd ? '<span class="fx-q">＋藥水</span>' : '';
    const text = `2D6＋等級${p.lv}${stat[1] < 0 ? '－' : '＋'}${statName}${Math.abs(stat[1])}＋骰子加成${dice ? dice[1] : 0}${extra}＝2D6${sg(base.base)}${tail}。${this.chanceText(g, ev, info, cur)}`;
    return { info, plus, text };
  }
  potionPlus(g, ev, pt, id) { return judgeInfo(g, ev, { ...pt, potion: id }).base - judgeInfo(g, ev, { ...pt, potion: null }).base; }
  // 合力事件看全隊，其他看自己。6-6 一定成功、1-1 一定失敗，所以要擲的數字在 3～12 之間
  chanceText(g, ev, info, pt) {
    const pc = c => `約${c <= 0 ? 0 : c >= 1 ? 100 : Math.min(99, Math.max(1, Math.round(c * 100)))}%`;
    if (EVENTS[ev.defId].mode === 'pool') return `目標值<b>${ev.tn}</b>，全隊${pc(teamChance(g, ev, pt))}`;
    const need = Math.min(12, Math.max(3, info.tn - info.base));
    return `目標值<b>${info.tn}</b>，要擲<b>${need}</b>以上，${pc(chanceAtLeast(need))}`;
  }
  // 選到不會加點數的藥水時，算式下面寫它會做什麼
  potionNote(g, ev, pt, id) {
    if (!id) return '';
    const d = POTIONS[id];
    if (id === 'p_smoke' && pt.pid === ev.owner) return '事件是你踩到的，不能溜走，喝了沒有效果。';
    if (d.stat && !this.potionPlus(g, ev, pt, id)) return `這次用${STAT_NAME[judgeInfo(g, ev, pt).stat]}判定，喝${d.name}不會加點數。`;
    return d.stat || id === 'p_dice' ? '' : d.desc;
  }
  potionHtml(g, ev, pt, id) { return `<div class="fx-line">${this.formula(g, ev, pt, id || null).text}</div><div class="fx-note">${esc(this.potionNote(g, ev, pt, id))}</div>`; }
  // 選起來的那瓶（還沒喝）；換事件或藥水變了就不算
  selectedPotion(ev, p) { const x = this.potSel; return x && x.eid === ev.id && p.potions[x.i] === x.id ? x : null; }
  // 滑鼠移到藥水上：只換算式那一塊，不重畫整頁；移開就變回選起來的那瓶
  previewPotion(b) {
    const g = this.g, box = this.el('.pop-pager .pg-body .fx');
    if (!g || !box) return;
    const ev = g.events.find(x => x.id === +box.dataset.eid);
    const pt = ev?.parts.find(x => x.pid === this.s.myPid);
    if (!pt || pt.decided || ev.stage !== 'potion') return;
    const html = this.potionHtml(g, ev, pt, b ? b.dataset.potsel : this.selectedPotion(ev, this.me)?.id);
    if (box.innerHTML !== html) box.innerHTML = html;
  }

  // 選藥水那一步可以宣告的技能（再按一次取消）
  declareBtns(g, ev, pt) {
    const can = declarables(g, ev, pt);
    if (!can.length) return '';
    const p = P(g, pt.pid);
    const label = {
      allin: on => `🎯 孤注一擲${on ? '：已宣告（超過 2 就大成功，沒成功就大失敗）' : '：超過目標值 2 就大成功，沒成功就大失敗'}`,
      brute: on => `💪 蠻幹${on ? '：已改用力量（目標值 +2）' : `：改用力量 ${p.stats.str}（目標值 +2）`}`,
      sacrifice: on => `🦾 捨身${on ? '：已宣告（骰數 +2，照失敗受傷）' : '：骰數多算 2 顆（+4），但照失敗受傷'}`,
      slip: on => `🏃 腳底抹油${on ? '：取消，留下來' : `：溜走往前 1 格（這站剩 ${p.slipLeft} 次）`}`,
    };
    return `<div class="skill-tools">${can.map(w => `<button class="small ${pt[w] ? 'on' : ''}" data-declare="${w}" data-eid="${ev.id}">${label[w](pt[w])}</button>`).join('')}</div>`;
  }

  diceChips(d) { return d ? d.map(v => `<span class="die-chip">${v}</span>`).join('') : ''; }

  // 事件的每一段：劇情 → 誰被捲進來和藥水 → 判定骰和改骰子 → 結果總結 → 每人一頁（你先）
  eventSections(g, ev) {
    const me = this.s.myPid;
    const mine = ev.parts.find(pt => pt.pid === me);
    const def = EVENTS[ev.defId];
    const meP = P(g, me);
    const secs = [];
    const partsHtml = ev.parts.map(pt => {
      let st = `骰數 ${pt.count}`;
      if (ev.stage === 'potion') st += pt.decided ? ' ✓' : ' …';
      if (ev.stage === 'adjust' && pt.dice) st = `${pt.dice.join('+')} ${pt.adjusted ? '✓' : '…'}`;
      return `<span class="ep">${this.tag(pt.pid)}<small>${st}</small></span>`;
    }).join('');
    const story = [div('ev-intro', esc(def.intro))];
    if (def.type === 'free') story.push(div('ev-parts', partsHtml));
    secs.push({ id: 'story', blocks: story });

    // 誰在這個事件裡、算式、藥水（算式和藥水是同一塊，不會被分頁拆開）
    if (def.type !== 'free') {
      const b = [div('ev-parts', partsHtml)];
      let gate = false;
      if (ev.stage === 'potion' && mine && !mine.decided) {
        gate = true;
        const decl = this.declareBtns(g, ev, mine);
        if (mine.slip) b.push(`<div class="choice">${decl}<div class="choice-t">🏃 你要腳底抹油溜走（這站剩 ${meP.slipLeft} 次）：不參加、沒損失，往前走 1 格。</div><div class="pots"><button class="pot none primary" data-potion="" data-eid="${ev.id}">溜！</button></div></div>`);
        else {
          const sel = this.selectedPotion(ev, meP);
          const pots = meP.potions.map((id, i) => {
            const d = POTIONS[id];
            const off = (d.stat && !this.potionPlus(g, ev, mine, id)) || (id === 'p_smoke' && ev.owner === me);
            return `<button class="pot ${off ? 'meh' : ''} ${sel?.i === i ? 'on' : ''}" data-potsel="${id}" data-eid="${ev.id}" data-i="${i}" aria-pressed="${sel?.i === i}"><span class="pot-n">${d.emoji} ${d.name}</span><small class="pot-d">${d.short || `${STAT_NAME[d.stat]} +${RULES.POTION_BONUS + (hasSkill(meP, 'r_brew') ? 1 : 0)}`}</small></button>`;
          }).join('');
          const go = !meP.potions.length ? '擲骰' : !sel ? '不用藥水，擲骰' : sel.id === 'p_smoke' && ev.owner !== me ? '用煙霧彈，溜走' : `用${POTIONS[sel.id].name}，擲骰`;
          b.push(`<div class="choice"><div class="fx" data-eid="${ev.id}">${this.potionHtml(g, ev, mine, sel?.id)}</div>${decl}<div class="pots">${pots}<button class="pot none primary" data-potion="${sel ? sel.id : ''}" data-eid="${ev.id}">${go}</button></div></div>`);
        }
      } else if (mine) {
        const used = mine.potion && ev.stage !== 'reveal' ? `　${POTIONS[mine.potion].emoji} 用了${POTIONS[mine.potion].name}` : '';
        b.push(`<div class="ev-me">${this.formula(g, ev, mine).text}${used}</div>`);
        if (ev.stage === 'potion') b.push('<div class="ev-wait">等其他人決定藥水…</div>');
      } else {
        b.push(div('ev-meta', `目標值<b>${ev.tn}</b>`));
        if (ev.stage === 'potion') b.push('<div class="ev-wait">他們正在決定要不要用藥水…</div>');
      }
      secs.push({ id: 'who', blocks: b, gate });
    }

    // 判定骰、改骰子
    if (ev.jroll && ['jroll', 'adjust', 'result'].includes(ev.stage)) {
      const b = [`<div class="sec-t">🎲 判定骰</div>`];
      let gate = false;
      if (ev.stage === 'jroll') b.push('<div class="ev-wait">大家在上面的骰桌一起丟 2 顆判定骰…</div>');
      else {
        for (const pt of ev.parts.filter(x => x.dice)) {
          const t = partTier(g, ev, pt), tot = partTotal(g, ev, pt), tn = judgeInfo(g, ev, pt).tn;
          b.push(`<div class="er ${pt.pid === me ? 'me' : ''}">${this.tag(pt.pid)} ${this.diceChips(pt.dice)} <small>${tot} / ${tn}</small><span class="tb tier-${t}">${TIER_NAME[t]}</span>${pt.fear && !pt.fear.ok ? '<small>😱 嚇到了，不能用魔力</small>' : ''}${ev.stage === 'adjust' && pt.adjusted ? '<small>✓</small>' : ''}</div>`);
        }
        if (ev.stage === 'adjust' && mine && mine.dice && !mine.adjusted) {
          gate = true;
          const cost = rerollCostFor(g, ev, mine);
          const ft = fateTier(g, ev, mine);
          const rr = canReroll(g, ev, mine);
          const btns = mine.dice.map((v, k) => `<button class="small" data-reroll="${k}" data-eid="${ev.id}" ${rr ? '' : 'disabled'}>${cost ? `🔷 花 ${cost} 魔力重丟 ${v}` : `🗝️ 免費重丟 ${v}（匠之技）`}</button>`).join('')
            + `<button class="small" data-fate="${ev.id}" ${canFate(g, ev, mine) ? '' : 'disabled'}>⭐ 命運變轉（翻成 ${mine.dice.map(v => 7 - v).join('+')}，會變${TIER_NAME[ft]}）</button>`
            + this.adjustSkillBtns(g, ev, mine)
            + `<button class="primary small" data-adjdone="${ev.id}">就這樣</button>`;
          const myT = partTier(g, ev, mine), myTot = partTotal(g, ev, mine), myTn = judgeInfo(g, ev, mine).tn;
          b.push(`<div class="choice"><div class="choice-t">你擲出 ${this.diceChips(mine.dice)} ＝ ${myTot} / ${myTn}，<span class="tb tier-${myT}">${TIER_NAME[myT]}</span>。要改骰子嗎？魔力 ${meP.mp}${mine.noMp ? '（這場嚇到了，不能用魔力）' : ''}・命運變轉剩 ${meP.fate} 次（每站 1 次）</div><div class="pots">${btns}</div></div>`);
        } else if (ev.stage === 'adjust' && mine) b.push('<div class="ev-wait">你決定好了，等其他人…</div>');
        else if (ev.stage === 'adjust') b.push('<div class="ev-wait">他們正在決定要不要改骰子…</div>');
      }
      secs.push({ id: 'judge', blocks: b, gate });
    }

    // 結果
    if (ev.stage === 'result' && ev.results) {
      const ack = this.ackBlock(g, ev, mine);
      let group = '';
      if (def.mode === 'pool' && ev.pool) group = `<div class="ev-tier tier-${ev.groupTier}">${TIER_NAME[ev.groupTier]}！<small>代表 ${esc(P(g, ev.pool.rep).name)} 加上 ${ev.pool.helpers} 個幫手 ＝ ${ev.pool.val} / ${ev.tn}</small></div>`;
      else if (def.type === 'fight') group = `<div class="ev-tier tier-${ev.groupTier}">全隊最好：${TIER_NAME[ev.groupTier]}${isFailTier(ev.groupTier) ? '（全部失敗，各自照自己的結果）' : '，大家都拿這個獎勵'}</div>`;
      else if (ev.results.length === 1) group = `<div class="ev-tier tier-${ev.results[0].tier}">${TIER_NAME[ev.results[0].tier]}！</div>`;
      const rows = ev.results.map(r => `<div class="er ${r.pid === me ? 'me' : ''}">${this.tag(r.pid)} ${this.diceChips(r.dice)}
        <span class="tb tier-${r.tier}">${TIER_NAME[r.tier]}</span>
        ${r.reward && r.reward !== r.tier ? `<small>拿${TIER_NAME[r.reward]}的獎勵</small>` : ''}
        ${r.val != null ? `<small>${STAT_NAME[r.stat]} ${r.val}/${r.tn}${r.role === 'crisis' && def.type !== 'crisis' ? '（危機判定）' : ''}</small>` : ''}
        ${r.potion ? `<small>${POTIONS[r.potion].emoji}</small>` : ''}</div>`);
      // v0.8.0：「知道了」放在最後面（故事和獎勵之後），不會一按就跳過好笑的結果
      if (def.type === 'free') secs.push({ id: 'sum', blocks: [] });
      else secs.push({ id: 'sum', blocks: ['<div class="sec-t">結果</div>', group, ...rows] });
      const sorted = ev.results.slice().sort((a, b) => (b.pid === me) - (a.pid === me));
      const tb = [`<div class="sec-t">${def.type === 'free' ? '結果' : '發生了什麼'}</div>`];
      // 同一段故事的人排在一起（你那段先），故事和它的人放在同一塊，不會被分頁拆開
      const groups = [];
      for (const r of sorted) {
        let gp = groups.find(x => x.text === (r.text || ''));
        if (!gp) groups.push(gp = { text: r.text || '', rows: [] });
        gp.rows.push(`<div class="er-c-row ${r.pid === me ? 'me' : ''}">${this.tag(r.pid)}${r.pid === me ? '<b>（你）</b>' : ''}${def.type === 'free' ? '' : ` <span class="tb tier-${r.tier}">${TIER_NAME[r.tier]}</span>`}
          <span class="er-c">${r.changes.length ? r.changes.map(esc).join('、') : '沒有變化'}</span></div>`);
      }
      for (const gp of groups) tb.push(`<div class="er-grp">${gp.text ? div('er-t big', esc(gp.text)) : ''}${gp.rows.join('')}</div>`);
      tb.push(ack);
      secs.push({ id: 'tale', blocks: tb });
    }
    return secs;
  }

  // 改骰子那一步的共通技能：祈願、靈光一閃、預知夢、偷天換日、傳承
  adjustSkillBtns(g, ev, mine) {
    const meP = P(g, mine.pid);
    const out = [];
    if (hasSkill(meP, 'c_wish') && canFate(g, ev, mine)) {
      mine.dice.forEach((v, k) => out.push(`<button class="small" data-fate="${ev.id}" data-k="${k}">🙏 祈願：只翻 ${v} → ${7 - v}（會變${TIER_NAME[fateTier(g, ev, mine, k)]}）</button>`));
    }
    if (canSpark(g, ev, mine)) out.push(`<button class="small" data-spark="${ev.id}">💡 靈光一閃：花 ${meP.lv} 魔力改成成功（每站 1 次）</button>`);
    if (canDream(g, ev, mine)) out.push(`<button class="small" data-dream="${ev.id}">🔮 換成預知夢 ${meP.dream.join('+')}（會變${TIER_NAME[tierWith(g, ev, mine, meP.dream)]}）</button>`);
    for (const o of swapTargets(g, ev, mine)) {
      out.push(`<button class="small" data-swap="${o.pid}" data-eid="${ev.id}">🃏 跟 ${esc(P(g, o.pid).name)} 交換（${mine.dice.join('+')} ↔ ${o.dice.join('+')}，你會變${TIER_NAME[tierWith(g, ev, mine, o.dice)]}、對方會變${TIER_NAME[tierWith(g, ev, o, mine.dice)]}，這站剩 ${meP.swapLeft} 次）</button>`);
    }
    for (const o of inheritTargets(g, ev, mine)) {
      out.push(`<button class="small" data-fategive="${o.pid}" data-eid="${ev.id}">🤝 把命運變轉給 ${esc(P(g, o.pid).name)}（翻成 ${o.dice.map(v => 7 - v).join('+')}，會變${TIER_NAME[fateTier(g, ev, o)]}）</button>`);
    }
    return out.join('');
  }

  // 「知道了」：每一頁結果下面都有，不想看別人的可以直接按
  ackBlock(g, ev, mine) {
    const humans = ev.parts.filter(pt => !P(g, pt.pid).isAI);
    if (mine && !this.me.isAI && !mine.ack) return `<div class="ev-ack"><button class="primary" data-ack="${ev.id}">知道了</button></div>`;
    if (humans.length) {
      const left = humans.filter(pt => !pt.ack);
      return left.length ? `<div class="ev-ack muted">等 ${left.map(pt => this.tag(pt.pid)).join('')} 看完…</div>` : '';
    }
    return '';
  }

  shopSections(g, ev) {
    const me = this.s.myPid;
    const mine = ev.parts.find(pt => pt.pid === me);
    const meP = P(g, me);
    const canShop = ev.stage === 'shop' && mine && !mine.done;
    const who = ev.parts.map(pt => `<span class="ep">${this.tag(pt.pid)}<small>${pt.bought.length ? pt.bought.map(b => itemDef(b).emoji).join('') : ''}${pt.done ? ' ✓' : ''}</small></span>`).join('');
    // 共通技能 3 張滿了：先選要忘掉哪張
    const fp = this.forgetPick && this.forgetPick.eid === ev.id && canShop && ev.offers[this.forgetPick.idx]?.id === this.forgetPick.id ? this.forgetPick : null;
    if (fp) {
      const o = ev.offers[fp.idx];
      const btns = meP.cskills.map(id => `<button class="small" data-forget="${id}" data-buy="${fp.idx}" data-eid="${ev.id}">忘掉 ${CSKILLS[id].emoji}${esc(CSKILLS[id].name)}</button>`).join('');
      return [{ id: 'forget', gate: true, blocks: [
        `<div class="sec-t">共通技能最多 ${MAX_CSKILLS} 張</div>`,
        `<div class="ev-me">要學 ${CSKILLS[o.id].emoji}<b>${esc(CSKILLS[o.id].name)}</b>，得先忘掉一張。忘掉的不退錢，之後在別間商店可以再買回來。</div>`,
        `<div class="choice"><div class="pots">${btns}<button class="small" data-forgetno="1">不學了</button></div></div>`,
      ] }];
    }
    const items = ev.offers.map((o, i) => {
      const d = itemDef(o);
      const price = meP ? priceFor(meP, o) : o.price;
      const why = meP ? buyBlock(g, ev, meP, o) : '';
      const can = canShop && !why;
      const kindName = o.kind === 'relic' ? (o.id === 'r_book' ? '遺物・永遠 1 金幣' : '遺物') : o.kind === 'skill' ? `共通技能・${cskillReqText(o.id)}` : '藥水';
      const full = o.kind === 'skill' && meP && meP.cskills.length >= MAX_CSKILLS && !why;
      const label = why === '錢不夠' ? `買 💰${price}` : why || (full ? `換學 💰${price}` : `買 💰${price}`);
      const nameBtn = o.kind === 'skill' ? infoBtn('cskill', o.id, `<b>${d.name}</b>`, 'nm') : `<b>${d.name}</b>`;
      return `<div class="si ${o.kind}"><span class="si-e">${d.emoji}</span>${nameBtn}<small>${kindName} · ${esc(d.desc)}</small>
        ${canShop ? `<button class="small" data-buy="${i}" data-eid="${ev.id}" ${can ? '' : 'disabled'}>${label}</button>` : `<span class="price">💰${price}</span>`}</div>`;
    });
    const head = [`<div class="ev-parts">${who}</div>`, `<div class="ev-meta">${ev.passBy ? '🍀 順路採買：只有你逛，只能買 1 樣' : ''}${meP ? `${ev.passBy ? '・' : ''}你有 💰${meP.coins}` : ''}</div>`];
    const extra = [];
    if (canShop && canRestock(g, ev, me)) extra.push(`<div class="skill-tools"><button class="small" data-restock="${ev.id}">🏷️ 殺價：叫店家換一批（每次逛 1 次）</button></div>`);
    if (canShop && canBrew(g, ev, me)) {
      const used = brewCost(meP).map(u => POTIONS[u.id].name).join('＋');
      extra.push(`<div class="choice"><div class="choice-t">🧴 調藥：用掉 ${esc(used)}，換 1 瓶</div><div class="pots">${Object.entries(POTIONS).map(([id, pd]) => `<button class="small" data-brew="${id}" data-eid="${ev.id}">${pd.emoji}${esc(pd.name)}</button>`).join('')}</div></div>`);
    }
    const tail = canShop ? `<div class="choice"><button class="primary" data-shopdone="${ev.id}">逛完了</button> <small>你有 💰${meP.coins}</small></div>`
      : ev.stage === 'shop' && mine ? '<div class="ev-wait">你逛完了，等其他人…</div>' : '';
    return [{ id: 'shop', blocks: [...head, ...items, ...extra, tail], gate: canShop }];
  }

  // 技能手冊：所有共通技能，一頁一種條件，標出已學習／可學習／差幾點
  bookSections(g, p) {
    return CSKILL_GROUPS.map(gr => {
      const ids = Object.keys(CSKILLS).filter(id => cskillGroup(id) === gr.key);
      const rows = ids.map(id => {
        const d = CSKILLS[id];
        const gap = cskillGap(p, id);
        const have = p.cskills.includes(id);
        const st = have ? '<span class="bk-st have">已學習</span>'
          : gap ? `<span class="bk-st gap">差 ${gap} ${d.req.lv ? '級' : '點'}</span>`
            : `<span class="bk-st ok">可學習${p.cskills.length >= MAX_CSKILLS ? '（已滿 3 張）' : ''}</span>`;
        return `<div class="bk-row ${have ? 'have' : gap ? 'gap' : 'ok'}"><div class="bk-h"><span>${d.emoji}</span><b>${esc(d.name)}</b><small>${cskillReqText(id)}・約 💰${d.price}</small>${st}</div><div class="bk-d">${esc(d.desc)}</div></div>`;
      });
      const now = gr.key === 'lv' ? `你現在 Lv${p.lv}` : `你現在 ${gr.name} ${p.stats[gr.key]}`;
      return { id: gr.key, brk: true, blocks: [`<div class="sec-t">${gr.emoji || ''}${gr.name}條件　<small>${now}</small></div>`, ...rows] };
    });
  }

  renderBook(g) {
    const el = this.el('.book-pop');
    const p = this.bookFor ? P(g, this.bookFor) : null;
    if (!p || !p.relics.includes('r_book')) {
      this.bookFor = null;
      if (el.classList.contains('show')) el.classList.remove('show');
      return;
    }
    if (!el.classList.contains('show')) { el.classList.add('show'); requestAnimationFrame(() => this.bookPager.relayout()); }
    this.set('.book-who', `📘 通用技能手冊${p.pid === this.s.myPid ? '' : `（${esc(p.name)} 的）`}　<small>共通技能 ${p.cskills.length}/${MAX_CSKILLS}・條件看現在的等級和能力，在商店買</small>`);
    this.bookPager.update(`book${p.pid}`, this.bookSections(g, p));
  }

  renderLog(g) {
    this.set('.g-log', `<div class="log-h">紀錄</div>${g.log.slice(-30).reverse().map(l => `<div class="ll ${l.c}">${esc(l.t)}</div>`).join('')}`);
  }

  // ---------------- 中間跳出的卡片：每站開頭、這站結束、投票、魔王出現、結局、斷線暫停 ----------------
  renderOverlay(g) {
    const ov = this.el('.g-overlay'), card = this.el('.ov-card');
    let o = null;
    const pz = this.s.room?.pause;
    if (pz && this.s.role !== 'solo') o = this.pauseOverlay(g, pz);
    else if (g.phase === 'stopIntro') o = { key: `intro${g.stopNo}`, cls: 'intro', secs: [{ id: 'a', gate: this.gateMine(g), blocks: [`<div class="big-emoji">${g.stop.emoji}</div>`, `<h2>第 ${g.stopNo} 站</h2>`, `<h1>${esc(g.stop.name)}</h1>`, this.voteLine(g), `<p>${g.stop.maxRounds} 回合內走到終點 🏁</p>`, `<p class="muted">這站的目標值 ${tnBase(g)}（12 + 第 ${g.stopNo} 站${tnLevelUp(g.stopNo) ? `，大家等級變高 +${tnLevelUp(g.stopNo)}` : ''}${g.stop.diff ? `，地點 ${g.stop.diff > 0 ? '+' : ''}${g.stop.diff}` : ''}${g.factions.demon >= 50 ? '，魔王軍 +' + (g.factions.demon >= 65 ? 2 : 1) : ''}）・體力、魔力回滿，命運變轉回復 1 次</p>`, this.gateBox(g, '出發！')] }] };
    else if (g.phase === 'stopEnd') {
      const rows = g.stopSummary.players.slice().sort((a, b) => (b.arrived - a.arrived) || (a.order - b.order) || (b.pos - a.pos)).map(x => { const p = P(g, x.pid); return `<div class="se-row">${this.tag(x.pid)} ${x.arrived ? `第 ${x.order} 個到終點` : `停在第 ${x.pos} 格`}・經驗 +${x.exp ?? 0}・Lv${p.lv}${p.growth.length ? '・選成長中…' : ''}</div>`; });
      const grow = this.me?.growth?.length ? this.growthBlocks(this.me) : [];
      if (this.me?.growth?.length > 1) grow.unshift(`<div class="gate-row"><button data-growauto="1" title="加成會變高的優先，再來是你職業的攻擊能力">🤖 ${this.me.growth.length} 次成長骰都交給電腦幫我選</button></div>`);
      o = { key: `end${g.stopNo}`, cls: '', secs: [{ id: 'a', gate: !!grow.length || this.gateMine(g), blocks: [`<h2>${g.stopSummary.emoji} ${esc(g.stopSummary.name)} 結束</h2>`, ...rows, ...grow, '<p class="muted">世界在你們看不到的地方悄悄變化……</p>', this.gateBox(g, '繼續')] }] };
    } else if (g.phase === 'vote' && g.vote) o = this.voteOverlay(g);
    else if (g.phase === 'final' && g.final?.sub === 'intro' && g.final.round === 0) o = { key: 'boss', cls: 'boss', secs: [{ id: 'a', gate: this.gateMine(g), blocks: [BOSS_ART ? `<img class="boss-art" src="${artUrl(BOSS_ART)}" alt="魔王" draggable="false">` : '<div class="big-emoji">😈</div>', '<h1>😈 魔王出現了！</h1>', `<p>最後一戰在魔王城。三回合全隊合力（目標值 ${bossTn(g)}），看能打出什麼結局。體力、魔力回滿。</p>`, this.gateBox(g, '開打！')] }] };
    else if (g.phase === 'ending' && g.ending) o = this.endingOverlay(g);
    ov.classList.toggle('show', !!o);
    if (!o) return;
    card.className = `ov-card ${o.cls}`;
    this.ovPager.update(o.key, o.secs);
  }

  // 上一站投票的結果，寫在新地點的卡片上
  voteLine(g) {
    const v = g.lastVote;
    if (!v || v.chosen !== g.stop.locId) return '';
    const t = v.tally.filter(x => x.n).sort((a, b) => b.n - a.n).map(x => `${x.emoji} ${esc(x.name)} ${x.n} 票`).join('、');
    return `<p class="vote-res">🗳️ 投票結果：${t}${v.tie ? '（同票，抽籤決定）' : ''}</p>`;
  }

  pauseOverlay(g, pz) {
    const room = this.s.room;
    const gone = pz.pids.map(pid => this.tag(pid)).join('、');
    const myVote = pz.votes[this.s.myPid];
    const isHost = this.s.role === 'host';
    if (pz.resumeAt) return { key: 'resume', cls: '', secs: [{ id: 'a', blocks: ['<h2>人到齊了，準備繼續</h2>', `<div class="countdown" data-countdown="${pz.resumeAt}">3</div>`] }] };
    const votes = room.members.filter(m => m.connected).map(m => `<div class="se-row">${this.app.nameOf(m.pid)}：${{ wait: '等待', ai: 'AI 代理', open: '開放席位' }[pz.votes[m.pid]] || '還沒選'}</div>`);
    return {
      key: 'pause', cls: 'pause', secs: [{
        id: 'a', blocks: [`<h2>⏸ ${gone} 斷線了，遊戲暫停</h2>`,
          `<p>原玩家可以用邀請碼回來：<button class="code-btn" data-copy="${room.code}">${room.code}</button></p>`,
          `<div class="pz-btns"><button data-pz="wait" class="${myVote === 'wait' ? 'on' : ''}">等待</button><button data-pz="ai" class="${myVote === 'ai' ? 'on' : ''}">AI 代理</button><button data-pz="open" class="${myVote === 'open' ? 'on' : ''}" ${pz.opened ? 'disabled' : ''}>${pz.opened ? '已開放' : '開放席位'}</button></div>`,
          isHost ? `<div class="pz-btns host"><button data-pz="forceAI" class="danger">強制 AI 代理</button><button data-pz="forceOpen" class="danger" ${pz.opened ? 'disabled' : ''}>強制開放席位</button></div>` : '',
          pz.opened ? '<p class="muted">席位已開放：任何人用邀請碼進來就會接手這個位置的資源。</p>' : '',
          ...votes, '<p class="muted">大家都選 AI 代理就繼續；都選開放席位就讓別人接手。選擇隨時可以改。</p>'],
      }],
    };
  }

  voteOverlay(g) {
    const v = g.vote;
    const opts = v.options.map(o => {
      const voters = Object.entries(v.votes).filter(([, x]) => x === o.locId).map(([pid]) => this.tag(pid)).join('');
      const mine = v.votes[this.s.myPid] === o.locId;
      return `<div class="vo ${mine ? 'on' : ''}"><div class="vo-e">${o.emoji}</div><b>${esc(o.name)}</b><p>「${esc(o.rumor)}」</p>
        <div class="vo-v">${voters}</div><button class="${mine ? '' : 'primary'}" data-vote="${o.locId}">${mine ? '已投這裡' : '投這裡'}</button></div>`;
    });
    // 博學：只有自己看得到
    const lore = v.lore?.[this.s.myPid];
    const loreLine = lore ? `<p class="vote-lore">📖 博學：聽說${esc(lore.rumor)}另外，${esc(lore.faction)}。</p>` : '';
    // 選項太多放不下時，每頁放得下幾個就放幾個
    return { key: `vote${g.stopNo}`, cls: 'wide', secs: [{ id: 'a', blocks: ['<h2>🗳️ 下一站要去哪裡？</h2>', '<p class="muted">只聽得到傳聞。大家都投完才會出發，票數一樣就抽籤。</p>', loreLine, `<div class="vote-opts">${opts.join('')}</div>`] }] };
  }

  endingOverlay(g) {
    const e = g.ending;
    const rows = e.personal.map(x => {
      const p = P(g, x.pid);
      const crowns = STATS.filter(k => e.bests[k].includes(x.pid)).map(k => STAT_NAME[k]).join('、');
      return `<div class="end-p ${x.pid === this.s.myPid ? 'me' : ''}">${this.tag(x.pid)}<b class="end-title">「${esc(x.title)}」</b><div>${esc(x.story)}</div>
        ${crowns ? `<small>👑 ${crowns} 第一名</small>` : ''}
        <div class="stats-mini">Lv${p.lv} · ${STATS.map(k => `${STAT_NAME[k]} ${p.stats[k]}`).join(' · ')}</div></div>`;
    });
    // 你自己的排第一個
    const myI = e.personal.findIndex(x => x.pid === this.s.myPid);
    if (myI > 0) rows.unshift(rows.splice(myI, 1)[0]);
    const mine = e.personal.find(x => x.pid === this.s.myPid);
    const me = this.me;
    const reb = mine ? `<div class="rebirth"><b>🔄 轉生</b>：角色身上的加減（跟職業分開，每項最多 ±3）${STATS.map(k => {
      const v = mine.rebirth[k] || 0, d = v - (me.mods?.[k] || 0);
      return `${STAT_NAME[k]} ${v > 0 ? '+' : ''}${v}${d ? `<small class="${d > 0 ? 'up' : 'down'}">(${d > 0 ? '+' : ''}${d})</small>` : ''}`;
    }).join(' · ')}<br><small>已存到你的角色。下一局可以換職業，加減會跟著角色走；也可以開新角色。</small></div>` : '';
    let btns = '';
    if (this.s.role === 'host') btns = '<button class="primary" data-act="backToRoom">回到房間</button>';
    else if (this.s.role === 'guest') btns = '<span class="muted">等房主帶大家回房間…</span> <button data-act="exit">離開房間</button>';
    else btns = `${this.app.fromMulti ? '' : '<button class="primary" data-act="again">再玩一局</button>'}<button data-act="lobby">回大廳</button>`;
    // 勢力：寫名字，跟一開始比變多或變少
    const fx = Object.entries(e.factions).map(([k, v]) => { const f = FACTIONS[k]; const d = v - (f?.start ?? v); return `<span>${f ? `${f.emoji} ${f.name}` : k}<b>${v}</b>${d ? `<small class="${d > 0 ? 'fx-hi' : 'fx-lo'}">（${d > 0 ? '+' : ''}${d}）</small>` : ''}</span>`; }).join('');
    return {
      key: 'ending', cls: 'wide ending', secs: [
        { id: 'world', blocks: [`<h1>${esc(e.world.title)}</h1>`, `<p>${esc(e.world.text)}</p>`, `<p class="muted">最後一戰得分 ${e.score}。旅途中暗中變化的勢力（括號是跟出發時比）：</p>`, `<div class="fx-list">${fx}</div>`] },
        { id: 'people', blocks: rows },
        { id: 'end', blocks: [reb, `<div class="end-btns">${btns}</div>`] },
      ],
    };
  }

  // ---------------- 操作 ----------------
  onClick(e) {
    if (e.target.closest('[data-info], .info-modal')) return; // 說明小彈窗自己處理（widgets.js）
    const bk = e.target.closest('[data-book]');
    if (bk) { play('click'); this.bookFor = bk.dataset.book; this.cache.delete('.book-who'); this.update(); return; }
    if (e.target.closest('[data-book-close]') || (this.bookFor && e.target.classList.contains('book-pop'))) { play('click'); this.bookFor = null; this.update(); return; }
    if (this.bookFor && e.target.closest('.book-pop')) return;
    const lc = e.target.closest('[data-lvclose]');
    if (lc) { if (lc.disabled) return; this.prev.lvSeen = +lc.dataset.lvclose; this.lvShow = null; this.update(); return; }
    if (e.target.closest('[data-lvwait]')) { toast('你的事件還沒做完，做完才能升級'); return; }
    const lu = e.target.closest('[data-lvup]');
    const g0 = this.s.game;
    if (lu && g0) {
      if (canLevelUp(g0, this.s.myPid)) { play('great'); this.s.act({ type: 'levelUp' }); }
      else toast('你的事件還沒做完，做完才能升級');
      return;
    }
    const pk = e.target.closest('[data-peek]');
    if (pk) { play('click'); this.peek = this.peek === pk.dataset.peek ? null : pk.dataset.peek; this.cache.delete('.peek'); this.update(); return; }
    if (this.peek && !e.target.closest('.peek') || e.target.closest('[data-peek-close]')) { this.peek = null; this.update(); if (e.target.closest('[data-peek-close]')) return; }
    const b = e.target.closest('button, [data-copy]');
    if (!b) return;
    const d = b.dataset;
    if (d.copy) { copyText(d.copy).then(() => toast('已複製邀請碼')); return; }
    if (d.evtab) { this.pickedEv = +d.evtab; this.update(); return; }
    if (d.scene) { const id = +d.sid; if (d.scene === 'hide') { this.sceneHidden.add(id); this.sceneShown.delete(id); } else { this.sceneHidden.delete(id); this.sceneShown.add(id); } this.update(); return; }
    if (d.pick) { play('click'); this.s.act({ type: 'pick', value: +d.pick, short: !!d.short }); return; }
    if (d.declare && d.eid) { play('click'); this.s.act({ type: 'declare', eid: +d.eid, what: d.declare }); return; }
    if (d.spark) { play('great'); this.s.act({ type: 'spark', eid: +d.spark }); return; }
    if (d.dream) { play('great'); this.s.act({ type: 'dream', eid: +d.dream }); return; }
    if (d.swap && d.eid) { play('roll'); this.s.act({ type: 'swap', eid: +d.eid, to: d.swap }); return; }
    if (d.fategive && d.eid) { play('great'); this.s.act({ type: 'fateGive', eid: +d.eid, to: d.fategive }); return; }
    if (d.flip) { play('roll'); this.s.act({ type: 'flip' }); return; }
    if (d.nudge !== undefined) { play('click'); this.s.act({ type: 'nudge', k: +d.nudge, d: +d.d }); return; }
    if (d.cut) { play('click'); this.s.act({ type: 'cut', where: d.cut }); return; }
    if (d.restock) { play('coin'); this.s.act({ type: 'restock', eid: +d.restock }); return; }
    if (d.brew && d.eid) { play('good'); this.s.act({ type: 'brew', eid: +d.eid, potion: d.brew }); return; }
    if (d.forgetno) { play('click'); this.forgetPick = null; this.update(); return; }
    if (d.rule) {
      const ev = this.g?.events.find(x => x.id === +d.rule), def = ev && EVENTS[ev.defId];
      if (def) { play('click'); showRule({ emoji: def.emoji, name: def.name, type: eventTypeName(def), lines: eventRules(def, ev) }); }
      return;
    }
    if (d.potsel) {
      play('click');
      const x = this.potSel;
      this.potSel = x && x.eid === +d.eid && x.i === +d.i && x.id === d.potsel ? null : { eid: +d.eid, i: +d.i, id: d.potsel };
      this.update(); return;
    }
    if (d.potion !== undefined && d.eid) { play('click'); this.s.act({ type: 'potion', eid: +d.eid, potion: d.potion || null }); return; }
    if (d.reroll !== undefined && d.eid) { play('roll'); this.s.act({ type: 'reroll', eid: +d.eid, k: +d.reroll }); return; }
    if (d.fate) { play('great'); this.s.act({ type: 'fate', eid: +d.fate, k: d.k === undefined ? undefined : +d.k }); return; }
    if (d.adjdone) { play('click'); this.s.act({ type: 'adjustDone', eid: +d.adjdone }); return; }
    if (d.grow) { play('good'); this.s.act({ type: 'grow', gid: +d.grow, k: d.k }); return; }
    if (d.growauto) { play('good'); this.s.act({ type: 'growAuto' }); return; }
    if (d.buy !== undefined && d.eid) {
      const ev = this.g?.events.find(x => x.id === +d.eid);
      const o = ev?.offers?.[+d.buy];
      // 共通技能滿 3 張：先選要忘掉哪張
      if (o?.kind === 'skill' && !d.forget && this.me?.cskills.length >= MAX_CSKILLS) { play('click'); this.forgetPick = { eid: +d.eid, idx: +d.buy, id: o.id }; this.update(); return; }
      play('coin'); this.forgetPick = null;
      this.s.act({ type: 'buy', eid: +d.eid, idx: +d.buy, forget: d.forget || undefined });
      return;
    }
    if (d.shopdone) { play('click'); this.s.act({ type: 'shopDone', eid: +d.shopdone }); return; }
    if (d.ok) { play('click'); this.s.act({ type: 'ok', gid: +d.ok }); return; }
    if (d.ack) { play('click'); this.s.act({ type: 'ack', eid: +d.ack }); return; }
    if (d.vote) { play('click'); this.s.act({ type: 'vote', locId: d.vote }); return; }
    if (d.pz) { play('click'); if (this.s.role === 'host') this.s.pauseVote('h', d.pz); else this.s.pauseVote(d.pz); return; }
    if (d.act === 'full') { window.__toggleFullscreen?.(); return; }
    if (d.act === 'gfx') { play('click'); this.cycleGfx(); return; }
    if (d.act === 'exit') { if (confirm('確定要離開遊戲嗎？')) this.app.leave(); return; }
    if (d.act === 'backToRoom') { this.s.backToRoom(); return; }
    if (d.act === 'again') { this.app.startSolo(); return; }
    if (d.act === 'lobby') { this.app.leave(); return; }
  }
}

export { LOCATIONS };
