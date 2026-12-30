// 遊戲畫面（v0.14.0 重做）：3D 世界鋪滿視窗，介面貼著邊浮在上面。
//   平常：左上地名、左邊隊伍名牌、上面中間順序、右上小地圖和選單、下面一行說明＋我的骰子
//   擲骰：骰桌從下面滑上來，丟完自己收走；事件：上面演出、下面對話框；只有電腦隊友的事件用小字幕
// 這個檔案管流程和操作；每一塊的 HTML 在 events / shop / sheet / overlays / vote / kit。
import { RULES, EVENTS, LOCATIONS, LUCKY_EVENTS, colorSolid, JOBS, baseOf, CSKILLS, MAX_CSKILLS, TIER_NAME } from '../data.js';
import { stepsFor, pullsFor, countFor, P, partTier, pendingFor, hpMax, mpMax, pendingLevels, canLevelUp, canFlip, canNudge, canCut, canScout, mustStand, standInfo } from '../engine.js';
import { TABLE } from '../physics.js';
import { esc, copyText, toast, h } from '../util.js';
import { play, music, stinger, ambience } from '../audio.js';
import { Dice3D } from '../world/dice3d.js';
import { Board } from '../world/board.js';
import { Theatre } from '../world/theatre.js';
import { chatBox, loadChar, saveChar, showRule, ask } from './widgets.js';
import { icon, item, die, thing, evIcon } from './icons.js';
import { clean, face, faces, pct, squareInfo, eventTypeName, eventTypeIcon, eventRules } from './kit.js';
import { MiniMap } from './minimap.js';
import { raceLine, decideHtml, fxHtml, adjustParts, scareHtml, resultBlocks, headTier, gotTier, portrait, odds } from './events.js';
import { crownImg } from '../crown.js';
import { shopHtml, shopTools, watchHtml } from './shop.js';
import { sheetHtml, bookHtml } from './sheet.js';
import { introHtml, stopEndHtml, stopEndFoot, bossHtml, pauseHtml, endingSections, levelHtml, gateBox, roundsHtml } from './overlays.js';
import { voteHtml } from './vote.js';
import { openMenu, fixLog } from './panels.js';
import { Pace } from './pace.js';
import { Feel } from './feel.js';
import { Pager } from './pager.js';
import { Flow } from './flow.js';
import { jobVariant } from '../art.js';

const FF = `<button type="button" class="btn ff" data-ff="1">快轉${icon('next')}</button>`;
const STUFFED = `${icon(evIcon('wedding'), 'gold')}吃太撐，`; // 喜宴的後果：下一次走路少一顆骰子
const EDGE = '<svg class="pl-e" viewBox="0 0 66 60" preserveAspectRatio="none"><path d="M13.500 1H65L52.500 59H1Z"/></svg>';

export class GameView {
  constructor(root, session, app) {
    this.root = root; this.s = session; this.app = app;
    this.cache = new Map();
    this.prev = { diceId: null, turn: false, moveId: null, results: new Set(), phase: null, saved: false, countdownBeep: null };
    this.hiddenEv = new Set(); this.shownEv = new Set(); // 玩家自己收起來／打開的事件
    this.pickedEv = null; // 同時模式有好幾個事件時，玩家點選要看的那個
    this.peek = null; this.bookFor = null; this.sheetTab = 'stat'; this.bookTab = 'lv';
    this.evSeen = new Map(); this.evOpen = new Set(); this.popHold = null; this.resSt = new Map(); this.resOk = new Set(); // resSt：結果演到哪（演出 → 大標題 → 結果板）；resOk：結果板可以出來了
    this.holdT = 0; this.holdJ = 0; this.jDone = 0; this.chooser = null; this.hot = null; this.lastPtr = 'mouse';
    root.innerHTML = `<div class="b3-ov"></div><div class="game">
      <div class="lb"></div>
      <div class="place hud"></div><div class="order hud"></div>
      <div class="mmap fr"><canvas></canvas><button type="button" class="mini-x" data-mini aria-label="收起小地圖">${icon('minus')}</button><button type="button" class="mini-o" data-mini aria-label="打開小地圖">${icon('map')}</button></div>
      <button type="button" class="btn follow" data-follow hidden>${icon('follow')}跟隨</button>
      <button type="button" class="btn menu-btn" data-menu aria-label="選單">${icon('menu')}</button>
      <div class="party"></div>
      <div class="hand"></div><div class="guide" aria-live="polite"></div>
      <div class="tray" data-t="t"><div class="tbox"></div><div class="tns"></div></div>${icon('hand', 'drag-h')}<div class="tray-t" hidden></div><div class="throw" hidden></div>
      <div class="ev pan"><div class="ev-pt"></div><div class="ev-h"></div><div class="ev-tabs"></div>
        <div class="ev-b"><div class="vb"></div>
          <div class="adj" hidden><div class="adj-d"></div><div class="adj-r"></div><div class="adj-s"><div class="adj-p"></div><div class="adj-go"></div></div></div>
          <div class="res" hidden><div class="res-p"></div><div class="xt"></div><div class="ack"></div></div></div></div>
      <div class="tray" data-t="j"><div class="tbox"></div><div class="tns"></div></div><div class="tray-t j" hidden></div>
      <div class="cap hit"></div><div class="tier" aria-live="assertive"></div><div class="sq-l" hidden></div>
      <div class="modal ov"></div><div class="modal vote"></div>
      <div class="modal ending-m"><div class="pan win endw"><div class="end-pg"></div></div></div>
      <div class="modal sheet-m"><div class="pan win sheet"></div></div><div class="modal book-m"><div class="pan win book"></div></div><div class="modal lv-m"></div>
    </div>`;
    this.el = sel => root.querySelector(sel); this.game = this.el('.game');
    const w = this.w = app.world;
    this.board = new Board(w, this.el('.b3-ov'), { onPick: (sq, vals) => this.pickSquare(sq, vals), onHero: pid => { if (this.modalOn || this.peek) return; play('click'); this.peek = pid; this.sheetTab = 'stat'; this.update(); }, onSquare: i => this.squareLabel(i), onHoverTarget: sq => this.setHot(sq == null ? null : this.targets?.[sq]?.[0] ?? null, true) });
    this.board.onFree = f => { this.el('.follow').hidden = !f; };
    this.theatre = new Theatre(w, this.board); this.theatre.onGood = i => this.selectGood(i);
    this.feel = new Feel(this); this.theatre.onRace = L => this.raceTags(L); this.theatre.onHurt = pid => this.feel.hit(pid); // 演到誰被打，那個人的名牌才扣
    this.tray = new Dice3D(w); this.tray.anchor(this.el('.tray[data-t="t"] .tbox'));
    this.jtray = new Dice3D(w); this.jtray.anchor(this.el('.tray[data-t="j"] .tbox'));
    this.tray.onFling = () => this.throwDice();
    this.tray.onSettle = () => { this.holdT = performance.now() + 1250; };
    this.jtray.onSettle = () => { this.holdJ = performance.now() + (this.scared && this.featured(this.g)?.id === this.scared ? 2600 : 1050); }; // 被嚇到的時候多停一下，讓人看完那句話
    this.map = new MiniMap(this.el('.mmap'), this.board, w);
    this.resPager = new Pager(this.el('.res-p')); this.adjPager = new Pager(this.el('.adj-p')); this.endPager = new Pager(this.el('.end-pg'));
    if (session.role !== 'solo') {
      this.chat = chatBox(session, (pid, name, color) => app.nameOf(pid, name, color));
      const dock = h('<div class="chat-dock pan"></div>'); dock.append(this.chat.el); this.game.append(h(`<button type="button" class="btn chat-btn" data-chat aria-label="聊天">${icon('chat', 'gold')}<b hidden></b></button>`), dock); this.unread = 0;
    }
    this.pace = new Pace(this); if (app.resumeUi) { const u = app.resumeUi; app.resumeUi = null; if (u.lvSeen != null) this.prev.lvSeen = u.lvSeen; this.introOk = u.introOk; }
    this.flow = new Flow(this); this.onC = e => this.onClick(e); root.addEventListener('click', this.onC);
    this.onP = e => { this.lastPtr = e.pointerType; }; root.addEventListener('pointerdown', this.onP, true);
    // 藥水預覽、骰子對應的格子：滑鼠移上去就看得到
    this.onO = e => { if (e.pointerType !== 'mouse') return; const b = e.target.closest?.('[data-potsel]'); if (b) this.previewPotion(b); const d = e.target.closest?.('.dbtn[data-pick]'); if (d) this.setHot(+d.dataset.pick); const vs = e.target.closest?.('[data-vsel]'); if (vs) this.mapPick(vs.dataset.vsel, true); };
    this.onU = e => { const b = e.target.closest?.('[data-potsel]'); if (b && !b.contains(e.relatedTarget)) this.previewPotion(null); const d = e.target.closest?.('.dbtn[data-pick]'); if (d && e.pointerType === 'mouse' && !d.contains(e.relatedTarget)) this.setHot(null); };
    root.addEventListener('pointerover', this.onO); root.addEventListener('pointerout', this.onU);
    this.onK = e => { if (e.repeat || e.target.closest?.('input')) return; if (!document.querySelector('.info-modal') && this.flow.key(e)) { e.preventDefault(); return; } if (e.key === 'Enter' || e.key === ' ') { if (e.target.closest?.('button')) return; if (this.g?.phase === 'vote') { const q = this.voteSel && root.querySelector(`[data-vote="${this.voteSel}"]`); if (q) { e.preventDefault(); q.click(); } return; } const b = [...root.querySelectorAll('.btn.go:not(:disabled)')].filter(x => x.offsetParent).pop(); if (b) { e.preventDefault(); this.keyAt = performance.now(); b.click(); } else if (this.waitingShow || this.pace.can(this.g)) { e.preventDefault(); if (performance.now() - (this.keyAt || 0) > 800 || this.waitingShow && this.isMine(this.waitingShow)) this.pace.hurry(); } } if (e.key === 'Escape') { if (this.win && !this.peek && !this.bookFor) { this.endLook(); this.update(); return; } if (this.peek || this.bookFor || this.chooser) { this.peek = this.bookFor = this.chooser = null; this.update(); } } };
    document.addEventListener('keydown', this.onK);
    // 點空的地方只會跳過我自己的結果；電腦隊友的演出要按「快轉」（或 Enter）才快轉，免得隨手一點就突然變快
    w.onTapEmpty = () => { if (this.chooser) { this.chooser = null; this.update(); } else if (this.waitingShow && this.isMine(this.waitingShow)) this.pace.hurry(); };
    this.onResize = () => { for (const p of [this.resPager, this.adjPager, this.endPager]) if (p.key != null) p.relayout(); this.cache.delete('tray'); this.cache.delete('jtray'); this.update(); };
    window.addEventListener('resize', this.onResize);
    document.fonts?.ready.then(() => { if (!this.dead) this.onResize(); });
    this.raf = requestAnimationFrame(() => this.loop());
    this.update();
  }
  destroy() {
    this.dead = true; this.flow.dispose(); this.theatre.dispose(); this.board.dispose(); this.tray.dispose(); this.jtray.dispose(); this.w.onTapEmpty = null; cancelAnimationFrame(this.raf); window.removeEventListener('resize', this.onResize); document.removeEventListener('keydown', this.onK);
    for (const [t, f] of [['click', this.onC], ['pointerover', this.onO], ['pointerout', this.onU]]) this.root.removeEventListener(t, f); this.root.removeEventListener('pointerdown', this.onP, true);
    this.root.innerHTML = ''; this.w.setSafeArea({});
  }

  set(sel, html) { const el = this.el(sel); if (this.cache.get(sel) !== html) { this.cache.set(sel, html); el.innerHTML = html; } return el; }
  get g() { return this.s.game; }
  get me() { return this.g && P(this.g, this.s.myPid); }
  now() { return this.s.now(); }
  gateMine(g) { return !!(g.gate && this.me && !this.me.isAI && !g.gate.ok[this.s.myPid]); }
  busyEvents(g) { return g.turnMode !== 'simul' && (g.events.length || g.queue.length); }
  myTurn(g) { return g.phase === 'pick' && g.pick?.order[g.pick.idx] === this.s.myPid && !this.busyEvents(g) && !this.trayUp && !this.theatre.going && (g.turnMode === 'simul' || !this.walking()); } // 舞台還沒收、棋盤還沒回來之前，先不要請人選格子
  // 棋盤上還有人在走（走路的動畫沒完）。超過 4 秒都沒有前進就當作走完了，不會一直卡住
  walking() {
    const hs = [...this.board.heroes.values()].filter(h => h.mv || h.queue.length); if (!hs.length) { this.walkQ = null; return false; }
    const now = performance.now(), at = hs.map(h => `${h.pid}${h.shown}${h.queue.length}${h.mv ? 1 : 0}`).join(); if (this.walkQ?.at !== at) this.walkQ = { at, t: now }; return now - this.walkQ.t <= 4000;
  }
  // 電腦隊友還在走、事件的舞台還沒收：先讓它演完，骰桌才出來
  calm(g) { return g.turnMode === 'simul' || (!this.walking() && !this.theatre.going && !this.theatre.cur); }
  // 我的畫面演到哪了，告訴遊戲規則：電腦隊友的下一步會等我看完
  tellSeen(g, now) {
    if (!this.me || this.me.isAI) return; const T = this.told ||= { move: 0, ev: new Map() }, hid = document.hidden, m = (hid ? g.lastMove?.id : this.boardMove) || 0;
    if (m > T.move && (hid || this.moving || !this.walking())) { T.move = m; this.s.act({ type: 'seen', move: m }); }
    for (const ev of g.events) {
      const want = { reveal: 1, jroll: 2, result: 3 }[ev.stage]; if (!want || (T.ev.get(ev.id) || 0) >= want) continue;
      let r = 0; if (hid || this.win || (this.popHold !== ev.id && this.view?.id !== ev.id && (this.featured(g)?.id !== ev.id || this.isHidden(g, ev)))) r = 3; // 沒在看這個事件：不用等我
      else if (this.view?.id === ev.id) { r = this.theatre.seenRank(ev.id); if (want === 3) r = this.resOk.has(ev.id) && now - (this.resSt.get(ev.id)?.t || now) > (this.s.role === 'solo' ? 0 : 2200) ? 3 : 0; }
      if (r >= want) { T.ev.set(ev.id, want); this.s.act({ type: 'seen', eid: ev.id, stage: ev.stage }); }
    }
    if (T.ev.size > 40) for (const k of [...T.ev.keys()].slice(0, 20)) T.ev.delete(k);
  }
  introOpen(g) { return g.phase === 'stopIntro' && (this.introOk !== g.stopNo || this.flow.holds); }

  // ---------------- 每一格畫面 ----------------
  loop() {
    if (this.dead) return; this.raf = requestAnimationFrame(() => this.loop());
    const g = this.g, now = performance.now(); if (!g) return;
    // 事件的主人落地了、骰桌該收了、演出播完了 → 重畫
    let dirty = false;
    if (this.popHold != null) { const ev = g.events.find(e => e.id === this.popHold); if (!ev || !this.popWaiting(ev)) { this.popHold = null; dirty = true; } }
    const up = !!(this.trayWant || now < this.holdT || this.tray.animating); if (up !== !!this.trayUp) dirty = true;
    const ju = !!(this.jWant || now < this.holdJ || this.jtray.animating); if (ju !== !!this.jUp) dirty = true;
    if (this.waitingShow && this.resPhase(this.waitingShow) !== this.resShown) dirty = true;
    if (this.adjHold && now >= this.adjHold.until) { this.adjHold = null; dirty = true; }
    if (this.wasGoing !== !!this.theatre.going) { this.wasGoing = !!this.theatre.going; dirty = true; }
    if (this.wasLoad !== this.theatre.loading) { this.wasLoad = this.theatre.loading; dirty = true; }
    const wk = this.walking(); if (wk !== this.wasWalk) { this.wasWalk = wk; dirty = true; } if (this.wasCalm !== undefined && this.calm(g) !== this.wasCalm) dirty = true;
    this.pace.tick(now); this.feel.tick(now); this.tellSeen(g, now);
    if (dirty) this.update();
    if (this.trayUp) this.placeNames(this.tray, 't', g); if (this.jUp) this.placeNames(this.jtray, 'j', g);
    this.map.draw(g, this.me, this.targets || {}, now);
    if (this.chooser) this.placeChooser();
    if (this.sqAt != null) this.placeSquareLabel(now);
    this.pinTargets();
    const cd = this.root.querySelector('[data-countdown]');
    if (cd) { const n = Math.max(1, Math.ceil((+cd.dataset.countdown - this.now()) / 1000)); if (cd.textContent !== String(n)) { cd.textContent = n; if (this.prev.countdownBeep !== n) { this.prev.countdownBeep = n; play('beep'); } } }
  }

  // ---------------- 更新 ----------------
  update() {
    const g = this.g; if (!g || this.dead || this.inUp || this.moving) return;
    // 到新的地點：先蓋黑幕，換好場景再淡入
    const spot = `${g.stopNo}|${g.phase === 'final' || g.phase === 'ending'}`;
    if (this.spot && this.spot !== spot) { this.moving = true; this.flow.travel(g).catch(e => console.error(e)).then(() => this.dead || this.app.cover(true)).then(() => { if (this.dead) return; this.flow.reset(); this.moving = false; this.spot = null; this.chooser = null; this.update(); this.app.cover(false); }); return; }
    this.spot = spot; this.inUp = true; if (document.hidden) queueMicrotask(() => { if (!this.dead && this.g) this.tellSeen(this.g, performance.now()); }); // 切到別的分頁：每一格的迴圈停了，這裡代替
    try {
      this.flow.sync(g); this.keepLook(g);
      this.renderTray(g);
      this.renderBoard(g); // 要先讓棋盤知道新的位置：這樣才曉得有人正要走過去，事件不會先閃一下
      const ev = this.stageEvent(g); // 現在在演的事件（已經把骰桌還沒收好的時間算進去）
      this.sounds(g, ev);
      this.view = ev;
      this.theatre.sync(g, ev, { myPid: this.s.myPid, heroOf: pid => this.look(g, P(g, pid)) }); this.wasLoad = this.theatre.loading; this.wasGoing = !!this.theatre.going; // 記下這次畫面用的狀態：兩次檢查之間就變回來的話，也要補畫
      if (ev?.kind === 'shop') this.theatre.setGoods(ev.offers.map((o, i) => { const pt = ev.parts.find(x => x.pid === this.s.myPid); return { id: o.id, kind: o.kind, sold: o.kind !== 'potion' && !!pt?.bought.some(b => b.id === o.id), sel: this.goodSel?.eid === ev.id && this.goodSel.i === i }; }));
      const mode = this.renderEvent(g, ev);
      this.renderHud(g, ev, mode); this.renderParty(g, ev, mode); this.renderPick(g, ev, mode); this.renderModals(g); this.renderChat();
      this.safeArea(g, mode);
    } finally { this.inUp = false; }
  }
  look(g, p) { return { pid: p.pid, job: p.job, color: colorSolid(p.color), alt: jobVariant(g.players, p.pid) % 2 === 1, name: p.name, crown: g.crown === p.pid }; }
  safeArea(g, mode) {
    const s = this.flow.safe(g) || (mode === 'event' ? { top: 56, bottom: 234 } : mode === 'acting' ? { top: 60, bottom: 100 } : this.introOpen(g) ? { left: 500, bottom: 20 } : mode === 'cap' ? { top: 60, bottom: 80, left: 185 } : this.trayUp ? { top: 40, bottom: 330 } : this.modalOn ? {} : { top: 50, left: 150, bottom: this.myTurn(g) ? 130 : 50 });
    this.w.setSafeArea(s);
  }

  // 配樂和提示音：看現在是哪個場面，換場面才換歌（同一首不會重來）
  sounds(g, ev) {
    const pv = this.prev, F = this.flow, alive = () => !this.dead, home = g.stop.locId === 'village' ? 'village' : 'journey', scene = F.goal || F.mode, now = performance.now();
    // 骰桌升起來、換人看的時候舞台會空一下，事件還沒完就繼續放它的音樂；人還在走路就還沒有 ev，不會先換歌
    if (ev) pv.mev = ev.id;
    ev ||= g.events.find(x => x.id === pv.mev); const def = ev && EVENTS[ev.defId], over = ev && pv.results.has(ev.id);
    const my = this.myTurn(g); if (my && !pv.turn) play('turn'); pv.turn = my;
    if (g.phase !== pv.phase) {
      if (g.phase === 'stopIntro' && scene !== 'open') stinger('arrive', { duck: .3 }); if (g.phase === 'stopEnd') stinger('stopclear', { duck: .05 }); if (g.phase === 'vote') stinger('vote', { duck: .3 });
      if (g.phase === 'final' || g.phase === 'ending') play('great'); pv.phase = g.phase;
    }
    const lv = this.me?.lv; if (pv.lv && lv > pv.lv) stinger('levelup', { duck: .25 }); pv.lv = lv;
    // 打完了就換回地圖的音樂；撿錢包這種一下子就過去的小事不換歌
    const m = scene === 'open' ? 'story' : scene === 'map' ? 'map' : g.phase === 'ending' ? (this.flow.cred || this.flow.finDone ? 'title' : 'story') : g.phase === 'final' ? 'battle' : ev?.kind === 'shop' ? 'shop' : !def || over || LUCKY_EVENTS.includes(ev.defId) ? home : def.type === 'fight' ? 'battle' : ['haunted', 'curse', 'trap', 'lost'].includes(ev.defId) ? 'spooky' : 'event';
    music(m, { resume: m !== 'battle', fade: m === 'battle' ? .5 : 1.2, alive });
    ambience(ev?.kind === 'shop' ? 'shop' : scene === 'map' || g.phase === 'final' || home !== 'village' ? null : ev?.defId === 'haunted' ? 'night' : 'village');
    if (g.phase === 'ending' && !pv.saved) this.saveRebirth(g);
  }
  resultSound(ev) {
    if (this.prev.results.has(ev.id)) return; this.prev.results.add(ev.id);
    const t = headTier(ev, this.s.myPid); if (t === 'miss') play('aww'); else if (t === 'escaped' || !t) play('pop'); else stinger(t);
  }
  saveRebirth(g) {
    this.prev.saved = true;
    const mine = g.ending?.personal.find(x => x.pid === this.s.myPid); if (!mine) return;
    const c = loadChar(); c.mods = { ...mine.rebirth }; c.base = baseOf(c.job, c.mods); c.gen = (c.gen || 1) + 1; c.lastMarks = mine.marks; saveChar(c);
  }

  // ---------------- 骰桌 ----------------
  // 吃太撐（喜宴）：這次走路只有一顆骰子。丟之前看 stuffed；丟出去規則就把它歸零了，改看手上有幾顆（中途連回來也對）
  oneDie(g, p) { return g.phase === 'stopIntro' || g.phase === 'ready' ? p?.stuffed > 0 : g.dice?.own?.[p?.pid]?.length === 1; }
  renderTray(g) {
    const now = performance.now(), mineGate = this.gateMine(g), pre = (g.phase === 'stopIntro' && !this.introOpen(g)) || g.phase === 'ready';
    const rolling = g.phase === 'roll' || (g.phase === 'final' && g.final?.sub === 'roll'), paused = !!this.s.room?.pause;
    // 還沒擲過骰：桌上只有共用骰
    const dice = g.dice || { id: 0, pos: { shared: g.tableShared || [], own: {} } }, ids = g.players.map(p => p.pid);
    const look = { shared: { fill: '#fff3cf', pip: '#4a2d14', ring: '#c9962c' } }; for (const p of g.players) look[p.pid] = { fill: colorSolid(p.color), pip: '#fff' };
    // 我丟了、別人還沒丟（連線時）：骰子在手邊轉著等，不會不見
    const late = pre && !mineGate && this.me && !this.me.isAI ? g.players.filter(p => !p.isAI && !g.gate?.ok[p.pid]) : [];
    // 丟之前先把上一輪各自的骰子收回手上
    const shown = pre && !this.tray.animating ? { ...dice, pos: { shared: g.tableShared || dice.pos.shared, own: {} } } : dice;
    const key = JSON.stringify([shown.id, shown.pos, ids, this.w.w, this.w.h]);
    if (this.cache.get('tray') !== key) {
      this.cache.set('tray', key); const fresh = dice.id !== this.prev.diceId; if (!pre) this.prev.diceId = dice.id;
      this.tray.set({ dice: shown, look, players: g.players, rollId: pre ? `pre${g.stopNo}.${g.round}` : dice.id, animate: fresh && rolling });
    }
    const calm = this.wasCalm = this.calm(g);
    this.trayWant = !paused && !this.win && (pre && calm || rolling);
    const armed = pre && mineGate && !this.me.isAI; if (late.length && this.tray.hand?.gone) { if (performance.now() - this.tray.hand.gone > 280) this.tray.arm(null); else setTimeout(() => this.update(), 320); } this.tray.arm(armed || late.length ? this.s.myPid : null, look[this.s.myPid], this.me?.seat || 0, this.me?.stuffed > 0 ? 1 : 2);
    const up = !!(this.trayWant || now < this.holdT || this.tray.animating); this.slide('t', this.tray, up); if (this.trayUp && !up) { this.tray.highlight(null); this.el('.drag-h').style.display = 'none'; } this.trayUp = up;
    const own = g.dice?.own?.[this.s.myPid], settled = up && !pre && !this.tray.animating && now < this.holdT;
    const full = this.me && this.oneDie(g, this.me) ? `<div class="stf">${STUFFED}這回合只有一顆骰子</div>` : '';
    const t = this.el('.tray-t'); t.hidden = !up || (!pre && !settled);
    if (up && pre) { const w = g.players.filter(p => !p.isAI && !g.gate?.ok[p.pid]); this.set('.tray-t', (armed ? (g.phase === 'stopIntro' ? '第 1 回合，把骰子丟出去！' : `第 ${g.round} 回合，把骰子丟出去！`) : w.length ? `你丟好了，等 ${faces(g, w)} 擲骰…` : '骰子丟出去了！') + full); }
    else if (settled) this.set('.tray-t', `你擲出 ${(own || []).map(x => die(x, '', look[this.s.myPid].fill)).join(' ')}${full}`);
    const th = this.el('.throw'); th.hidden = !armed || !up; if (armed) this.set('.throw', `<button type="button" class="btn go cta" data-ok="${g.gate.id}" data-throw="1">${icon('die')}擲骰</button>`);
    // 判定骰：我有份的事件才把骰桌拿出來
    const je = this.win ? null : this.featured(g), jr = je?.jroll && !this.popWaiting(je) && (je.stage === 'jroll' || this.jtray.animating || this.jtrayId === je.jroll.id && now < this.holdJ) && this.isMine(je) && !this.isHidden(g, je) ? je : null;
    this.jWant = !!(jr && jr.stage === 'jroll' && this.jDone !== jr.jroll.id && !paused);
    if (jr && this.jtrayId !== jr.jroll.id && jr.jroll.track) { this.jtrayId = jr.jroll.id; this.jtray.set({ dice: jr.jroll, look, players: g.players, rollId: jr.jroll.id, animate: true }); }
    const ju = !!(this.jWant || now < this.holdJ || (this.jtray.animating && je)); if (this.jUp && !ju) this.jDone = this.jtrayId; this.slide('j', this.jtray, ju); this.jUp = ju;
    const jt = this.el('.tray-t.j'); jt.hidden = !ju; if (ju && jr) { const pt = jr.parts.find(x => x.pid === this.s.myPid); if (pt?.dice) { const o = odds(g, jr, pt); this.set('.tray-t.j', `${scareHtml(pt)}${o.pool ? `全隊合力，目標 <b>${o.tn}</b>` : `要擲 <b>${o.need}</b> 以上`}`); if (pt.noMp && this.scared !== jr.id) { this.scared = jr.id; play('ghost'); setTimeout(() => this.dead || this.feel.scare(this.s.myPid), 200); } } else this.set('.tray-t.j', `目標值 <b>${jr.tn}</b>`); }
  }
  slide(k, tray, up) {
    const el = this.el(`.tray[data-t="${k}"]`); if (up === el.classList.contains('open')) return;
    el.classList.toggle('open', up); el.classList.toggle('out', !up); clearTimeout(el._t); tray.show(true); if (!up) el._t = setTimeout(() => { tray.show(false); el.classList.remove('out'); }, 400);
  }
  placeNames(tray, k, g) {
    const box = this.el(`.tray[data-t="${k}"] .tns`), W = TABLE.W, H = TABLE.H, ev = k === 'j' ? this.view : null, list = g.players.filter(p => !ev || ev.parts.some(x => x.pid === p.pid)), one = p => k === 't' && p.pid !== this.s.myPid && this.oneDie(g, p) /* 自己的寫在上面那行 */, key = list.map(p => p.pid + (one(p) ? '!' : '')).join();
    if (box.childElementCount !== list.length || box.dataset.k !== key) { box.dataset.k = key; box.innerHTML = list.map(p => `<span class="tn" style="--pc:${colorSolid(p.color)}">${esc(p.name)}${p.pid === this.s.myPid ? '（你）' : ''}${one(p) ? `<small>${STUFFED}只有一顆</small>` : ''}</span>`).join(''); }
    const host = box.getBoundingClientRect(), s = window.__stageScale || 1;
    // 第一次丟骰子：手指示範往外拖
    if (k === 't') { const e = this.el('.drag-h'), q = !this.thrown && tray.handPoint?.(); e.style.display = q ? 'block' : 'none'; if (q) { e.style.left = `${q.x - 4}px`; e.style.top = `${q.y - 8}px`; } }
    list.forEach((p, i) => { const at = [[W / 2, H + 6], [W / 2, -14], [-4, H / 2], [W + 4, H / 2]][p.seat % 4], q = tray.tablePoint(at[0], at[1], .3); if (!q) return; const e = box.children[i];
      if (one(p)) { const pl = this.el('.party'); if (p.seat % 4 === 1) q.y -= 10; else if (q.x - e.offsetWidth / 2 < 210) q.y = Math.max(q.y, pl.offsetTop + pl.offsetHeight + e.offsetHeight / 2 + 4); } // 多了一行字：對面的往上挪，不蓋到桌上的骰子；左邊的移到名牌下面，不蓋到名牌
      e.style.transform = `translate(${(q.x - host.left / s).toFixed(1)}px,${(q.y - host.top / s).toFixed(1)}px) translate(-50%,-50%)`; });
  }
  throwDice() { const g = this.g, gt = g?.gate; if (gt && this.gateMine(g)) { this.thrown = true; play('roll'); this.s.act({ type: 'ok', gid: gt.id }); } }

  // ---------------- 事件：挑哪一個來演、現在演到哪 ----------------
  isMine(ev) { return ev.parts.some(pt => pt.pid === this.s.myPid) && !this.me?.isAI; }
  // 玩家點選的優先，再來是有自己的那個，不然就第一個
  featured(g) { return g.events.find(ev => ev.id === this.pickedEv) || g.events.find(ev => ev.parts.some(pt => pt.pid === this.s.myPid)) || g.events[0] || null; }
  isHidden(g, ev) { const my = g.phase === 'pick' && g.turnMode === 'simul' && g.pick?.order[g.pick.idx] === this.s.myPid && !this.isMine(ev); return this.hiddenEv.has(ev.id) || (my && !this.shownEv.has(ev.id)); }
  // 事件的主人還在走（或剛落地不到 0.4 秒）就先不翻開。慢的手機要走很久，所以是看「多久沒有前進」：4 秒都沒動才放棄等
  popWaiting(ev) {
    if (ev.owner == null || ev.boss || this.evOpen.has(ev.id)) return false; const h = this.board.heroes.get(ev.owner); if (!h || !this.board.busy(ev.owner)) { this.evSeen.delete(ev.id); return false; }
    const now = performance.now(), at = `${h.shown}|${h.queue.length}|${h.mv ? 1 : 0}`; let q = this.evSeen.get(ev.id); if (q?.at !== at) this.evSeen.set(ev.id, q = { at, t: now }); return now - q.t <= 4000;
  }
  // 站在店外看：挑了一樣商品就把那一刻的商店留在畫面上，按「看完了」才放手。單人時順便把時鐘停住；連線時別人照常往下玩
  keepLook(g) { const k = this.win; if (k && (!['pick', 'ready'].includes(g.phase) || g.stopNo !== k.stop || this.isModal(g))) this.endLook(); }
  endLook() { this.win = null; this.goodSel = null; }
  watching(ev) { return !!(ev?.kind === 'shop' && this.me && !this.me.isAI && !ev.parts.some(x => x.pid === this.s.myPid)); }
  stageEvent(g) {
    if (this.win) return this.win.ev;
    const ev = this.featured(g); if (!ev) { this.pickedEv = null; this.popHold = null; return null; }
    if (this.popWaiting(ev)) { this.popHold = ev.id; return null; } this.popHold = null; this.evOpen.add(ev.id); // 翻開過就不再等（乘勝追擊：結果還在演，主人就又往前走了）
   
    if (this.isHidden(g, ev) || this.trayUp) return null;
    // 剛剛才改過骰子：先讓人看清楚新的點數，再演結果
    if (this.adjHold?.eid === ev.id && performance.now() < this.adjHold.until && ev.stage === 'result') return { ...ev, stage: 'adjust', results: null, groupTier: null };
    // 骰桌還沒收好：演出和文字都先停在擲骰那一步
    return this.jUp && ev.jroll && ev.stage !== 'jroll' && this.jtrayId === ev.jroll.id ? { ...ev, stage: 'jroll', results: null, groupTier: null } : ev;
  }
  // 結果分三步：act 先把演出看完（包括最後的笑點）→ ban 大標題從上面掉下來 → panel 縮成結果板上的小字。點一下就快一步
  resPhase(ev) {
    // brief：連線時別人按了「知道了」就會收掉，大標題早一點出來
    const now = performance.now(), brief = this.s.role !== 'solo' && !this.isMine(ev) && ev.parts.some(x => !P(this.g, x.pid)?.isAI); let s = this.resSt.get(ev.id); if (!s) this.resSt.set(ev.id, s = { ph: 'act', t: now, end: 0 });
    if (s.ph === 'act') {
      const hurry = this.skipAt > s.t; if (hurry) s.hy ||= this.skipAt; const done = now - s.t > 250 && this.theatre.ready(ev); if (done && !s.end) { s.end = now; this.feel.release(ev.id); } // 演完了還沒扣的，現在扣
      const gap = Math.max(420, this.feel.lossAt + 1150 - (s.end || now)); // 扣血扣錢的數字先飛完，大標題再出來，才不會疊在一起
      if ((s.end && now - s.end > (hurry ? 60 : gap)) || now - s.t > (brief ? 2300 : 14000) || (hurry && now - s.hy > 900)) { s.ph = headTier(ev, this.s.myPid) ? 'ban' : 'panel'; s.t = now; }
    } else if (s.ph === 'ban' && (now - s.t > (brief ? 600 : 1250) || this.skipAt > s.t)) { s.ph = 'panel'; s.t = now; }
    if (s.ph === 'panel') this.resOk.add(ev.id); return s.ph;
  }

  renderEvent(g, ev) {
    const box = this.el('.ev'), cap = this.el('.cap'), hid = !ev && !this.trayUp && this.popHold == null ? this.featured(g) : null, mine = ev?.parts.find(pt => pt.pid === this.s.myPid && !this.me?.isAI);
    this.waitingShow = null; const watch = this.watching(ev), full = !!mine || watch, def = !ev || ev.kind === 'shop' ? null : EVENTS[ev.defId], res = def && ev.stage === 'result' && ev.results;
    const ph = res ? this.resPhase(ev) : null, ready = ph === 'panel'; this.resShown = ph; if (res && !ready) this.waitingShow = ev; if (res) fixLog(g, ev);
    // 小字幕：只有電腦隊友（或別人）的事件，不擋住我
    const c = ev && !full ? ev : hid;
    cap.classList.toggle('show', !!c && !(ev && this.wasLoad)); if (c) this.set('.cap', this.capHtml(g, c, !!hid));
    box.classList.toggle('show', full && !this.wasLoad); box.classList.toggle('away', !!this.jUp); box.classList.toggle('shop', ev?.kind === 'shop');
    box.classList.toggle('slim', !!(res && !ready)); // 先決定框的大小再排版，分頁才量得準
    if (!full) { this.showTier(ev, ph, true); return c && ev ? 'cap' : 'board'; }
    this.set('.ev-h', `<div class="ev-n fr">${icon(def ? evIcon(ev.defId) : 'shop', 'gold')}${def ? esc(def.name) : watch ? `${esc(ev.parts.map(x => P(g, x.pid).name).join('、'))} 在逛商店` : ev.passBy ? '商店（順路採買）' : '商店'}</div>${watch ? `<div class="ev-type fr only">${icon('info')}只能看</div>` : ''}${def ? `<button type="button" class="ev-type fr" data-rule="${ev.id}">${icon(eventTypeIcon(def))}${eventTypeName(def)}</button>` : ''}${ev.boss ? roundsHtml(g, ev, ready) : ''}`);
    const others = g.events.filter(e => e.id !== ev.id);
    this.set('.ev-tabs', (g.turnMode === 'simul' || others.length ? `${others.map(e => `<button type="button" class="btn" data-evtab="${e.id}">${icon(e.kind === 'shop' ? 'shop' : evIcon(e.defId), 'gold')}${esc(P(g, e.owner).name)} 的事件</button>`).join('')}<button type="button" class="btn" data-scene="hide" data-sid="${ev.id}">${icon('map', 'gold')}看棋盤</button>` : '') + (def || watch ? '' : shopTools(this, g, ev, mine)));
    const pt = portrait(g, res && !ready ? { ...ev, stage: 'jroll' } : ev, this.s.myPid); this.set('.ev-pt', pt.url ? `<img src="${pt.url}" alt="" style="--bw2:${pt.w}px;--by:${pt.by}px">` : '');
    const view = ev.kind === 'shop' ? 'vb' : ready ? 'res' : ev.stage === 'adjust' && mine.dice ? 'adj' : 'vb';
    this.el('.vb').hidden = view !== 'vb'; this.el('.adj').hidden = view !== 'adj'; this.el('.res').hidden = view !== 'res';
    if (view === 'vb') this.set('.vb', watch ? watchHtml(this, g, ev, this.pace.can(g) ? FF : '') : ev.kind === 'shop' ? shopHtml(this, g, ev, mine) : res ? `<div class="ev-act1 ${def.type === 'free' ? 'tx' : ''}"><span>${def.type === 'free' ? esc(clean(def.intro)) : { fight: '大家一起上！', crisis: '撐住！' }[def.type] ?? { pool: '大家一起用力！', race: '快，搶先出手！' + raceLine(g, ev) }[def.mode] ?? '結果是……'}</span>${FF}</div>` : decideHtml(this, g, ev, mine));
    if (view === 'adj') { const a = adjustParts(g, ev, mine); this.set('.adj-d', a.dice); this.spinDice(ev, mine); this.set('.adj-r', a.mid); this.set('.adj-go', a.go); this.adjPager.update(`a${ev.id}`, [{ id: 'a', blocks: a.skills }]); }
    if (view === 'res') {
      this.resultSound(ev); const t = headTier(ev, this.s.myPid); this.set('.res .xt', t ? `<span class="t-${t}">${TIER_NAME[t]}</span>` : '');
      this.resPager.update(`r${ev.id}`, [{ id: 'r', blocks: resultBlocks(g, ev, this.s.myPid) }]);
      const left = ev.parts.filter(x => !P(g, x.pid).isAI && !x.ack).map(x => P(g, x.pid));
      this.set('.res .ack', mine.ack ? `<div class="aw">${left.length ? `等 ${faces(g, left)} 看完…` : ''}</div>` : `<button type="button" class="btn go cta" data-ack="${ev.id}">知道了</button>`);
    }
    this.showTier(ev, ph); return res && !ready ? 'acting' : 'event';
  }
  // 搶先事件開演前：頭上亮出每個人的點數，最快的那個放大
  raceTags(L) {
    this.game.querySelectorAll('.race-t').forEach(e => e.remove()); for (const x of L || []) { const q = this.theatre.headPos(x.pid); if (!q || q.behind) continue; const n = h(`<div class="race-t ${x.first ? 'f' : ''}">${x.first ? '<small>最快！</small>' : ''}<b>${x.sum}</b>${x.first ? ' 點' : ''}</div>`); n.style.left = `${q.x}px`; n.style.top = `${q.y}px`; this.game.append(n); }
  }
  // 重丟、翻面以後，變了的那顆轉一圈，看得出來真的有丟
  spinDice(ev, mine) {
    const q = this.lastDice, now = mine.dice; this.lastDice = { eid: ev.id, d: now.slice() }; if (q?.eid !== ev.id) return;
    now.forEach((x, k) => { if (x !== q.d[k] || this.rolled === k) this.el(`.adj-d [data-die="${k}"] .die`)?.animate([{ transform: 'rotate(-540deg) scale(.55) translateY(-26px)' }, { transform: 'rotate(20deg) scale(1.16)', offset: .7 }, { transform: 'none' }], { duration: 460, easing: 'cubic-bezier(.2,.8,.4,1)' }); }); this.rolled = null;
  }
  // 大標題（大成功！／沒搶到…）：貼著畫面上緣、在大家頭頂上面，不擋臉；停一下就飛進結果板右上角
  showTier(ev, ph, small) {
    const el = this.el('.tier'), t = ph && headTier(ev, this.s.myPid), id = t ? String(ev.id) : '', hide = () => { el.className = 'tier'; el.dataset.id = ''; };
    if (ph !== 'ban') {
      if (!el.dataset.id || el.classList.contains('fly')) return; if (ph !== 'panel' || el.dataset.id !== id) { hide(); return; }
      const a = el.firstElementChild, to = !small && this.el('.res .xt span')?.getBoundingClientRect(), r = a.querySelector('span').getBoundingClientRect(), s = window.__stageScale || 1; el.classList.add('fly');
      const x = to?.width ? `translate(${((to.left + to.right - r.left - r.right) / 2 / s).toFixed(1)}px, ${((to.top + to.bottom - r.top - r.bottom) / 2 / s).toFixed(1)}px) scale(${(to.height / r.height).toFixed(3)})` : 'translateY(-24px)';
      const an = a.animate([{ transform: 'none', opacity: 1 }, { transform: x, opacity: to?.width ? .9 : 0 }], { duration: 300, easing: 'cubic-bezier(.5,0,.7,.6)', fill: 'forwards' }); an.onfinish = hide; setTimeout(() => { if (el.classList.contains('fly')) hide(); }, 700); return;
    }
    if (el.dataset.id === id) return; el.dataset.id = id;
    el.className = `tier show ${t} ${small ? 'small' : ''}`; el.innerHTML = `<div class="tt"><span>${TIER_NAME[t]}${t === 'bigSuccess' ? '！' : ''}</span></div>`; this.resultSound(ev);
    if (t === 'bigSuccess') this.w.flash?.('#fff2c0', .5); if (t === 'bigFail') this.w.shake?.(.35);
  }
  capHtml(g, ev, hidden) {
    const o = P(g, ev.owner), def = ev.kind === 'shop' ? null : EVENTS[ev.defId], ps = ev.parts.map(x => P(g, x.pid));
    const name = `${icon(def ? evIcon(ev.defId) : 'shop', 'gold')} <span class="se">${def ? esc(def.name) : '商店'}</span>`;
    if (hidden) { const need = this.isMine(ev) && pendingFor(g, this.s.myPid).some(x => x.eid === ev.id); // 我的事件收起來了，還有事等我做：講清楚大家在等我
      return `${need ? '<b class="need">大家在等你</b>　' : ''}${face(g, o, 'mini')} ${name}<button type="button" class="btn ${need ? 'go cta' : ''}" data-scene="show" data-sid="${ev.id}">${this.isMine(ev) ? '回到事件' : '去看看'}</button>`; }
    let t = ev.boss ? '' : esc(def ? def.intro : `${o.name} 正在逛商店`);
    if (ev.stage === 'adjust' && ev.parts.some(x => x.dice)) t = ev.parts.filter(x => x.dice).map(x => `${face(g, P(g, x.pid), 'mini')} ${x.dice.map(d => die(d, '', colorSolid(P(g, x.pid).color))).join('')}`).join('　');
    if (ev.stage === 'result' && ev.results && !this.waitingShow) t = ev.results.map(r => `${face(g, P(g, r.pid), 'mini')} ${def.type === 'free' ? esc(r.text) : `<b class="t-${gotTier(r)}">${TIER_NAME[gotTier(r)]}</b>`}`).join('　');
    if (ev.downs?.length && ev.stage !== 'result') t += `<br><small class="mut">${faces(g, ev.downs.map(id => P(g, id)))} 昏倒了，躺在旁邊</small>`;
    if (ev.stage === 'result' && !def) t = ps.map((p, i) => (ev.parts[i].bought.length ? `${face(g, p, 'mini')} 買了 ${ev.parts[i].bought.map(b => thing(b.kind, b.id)).join('')}` : '')).filter(Boolean).join('　') || '大家只是看看';
    const q = g.queue[0]; return `${name}　${ps.map(p => face(g, p, 'mini')).join('')}${this.pace.can(g) ? FF : ''}<br>${t}${q ? `<br><small class="mut">接著是 ${esc(P(g, q.owner).name)} 的${q.kind === 'shop' ? '商店' : esc(EVENTS[q.defId].name)}</small>` : ''}`;
  }

  // ---------------- 棋盤 ----------------
  pulls(g, v, to) { const me = this.me, sq = g.stop.path[to]; return sq.type === 'goal' ? [] : pullsFor(g, me.pid, v).map(pid => P(g, pid)).filter(p => !p.fainted); }
  renderBoard(g) {
    const me = this.me, targets = {}, my = this.myTurn(g);
    if (my && !mustStand(me)) for (const v of new Set(g.dice.own[me.pid] || [])) (targets[Math.min(me.pos + stepsFor(g, me.pid, v), RULES.PATH_LEN)] ||= []).push(v);
    this.targets = targets; const cur = g.phase === 'pick' && g.pick ? g.pick.order[g.pick.idx] : null, end = g.phase === 'final' || g.phase === 'ending';
    if (this.chooser && !targets[this.chooser.sq]) this.chooser = null;
    this.boardMove = g.lastMove?.id || 0;
    this.board.update({
      stopKey: `${g.stopNo}|${end ? this.flow.endLoc || 'final' : g.stop.locId}`, locId: end ? this.flow.endLoc || 'final' : g.stop.locId, seed: g.stopNo, path: g.stop.path,
      players: g.players.map(p => ({ ...this.look(g, p), pos: p.pos, fainted: !!p.fainted, glow: pendingLevels(p) > 0, me: p.pid === this.s.myPid, turn: cur === p.pid && !this.busyEvents(g) })),
      targets, ear: me?.relics.includes('r_ear'), evOf: sq => EVENTS[sq.ev],
      targetHtml: (sq, vals) => { const i = squareInfo(g, me, sq), col = colorSolid(me.color), who = [...new Map(vals.flatMap(v => this.pulls(g, v, sq)).map(p => [p.pid, p])).values()];
        return `<span class="tg">${vals.map(v => die(v, '', col)).join('')}${icon(i.icon, 'gold')}<span>${esc(i.name)}</span>${who.length ? `<span class="fs">${faces(g, who)}</span>` : ''}</span>`; },
    });
    this.el('.b3-ov').style.visibility = this.trayUp || this.modalOn ? 'hidden' : '';
    this.setHot(this.hot && my ? this.hot : null, true);
  }
  // 格子上的按鈕如果跑到畫面外，就貼在邊上（還是點得到）
  pinTargets() {
    const L = this.board.tgtLabels; if (!L || !Object.keys(this.targets || {}).length || !this.board.place) return; const W = this.root.clientWidth, H = this.root.clientHeight, q = [];
    for (const e of L) { if (e.hidden) continue; const s = this.board.place.squares[+e.dataset.i], p = this.w.project({ x: s.x, y: s.y + .1, z: s.z + .55 }), hw = e.offsetWidth / 2 || 60; q.push({ e, p, hw, x: p.x, y: Math.max(96, Math.min(H - 246, p.y + 8)) }); }
    // 兩個格子靠太近，按鈕會疊在一起：左右各讓一半
    q.sort((a, b) => a.p.x - b.p.x); for (let i = 1; i < q.length; i++) { const a = q[i - 1], b = q[i], k = a.hw + b.hw + 6 - (b.x - a.x); if (k > 0 && Math.abs(a.y - b.y) < 50) { a.x -= k / 2; b.x += k / 2; } }
    for (const { e, p, hw, x: x0, y } of q) { const x = Math.max(214 + hw, Math.min(W - hw - 10, x0)), dx = p.x - x; e.classList.toggle('pin', Math.abs(dx) > hw - 14 || Math.abs(y - p.y - 8) > 3); e.style.setProperty('--ax', `${dx.toFixed(1)}px`); e.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,0)`; }
  }
  // 點還不能走的格子：旁邊跳出小標籤說這是什麼（有八卦耳朵就寫事件名），一下子就收掉
  squareLabel(i) {
    const g = this.g, n = g?.stop.path[i]; if (!n || this.modalOn || this.trayUp) return; play('click'); const q = squareInfo(g, this.me, i), el = this.el('.sq-l');
    el.innerHTML = `${icon(q.icon, 'gold')}<b>${esc(q.name)}</b><small>${i ? `第 ${i} 格` : ''}</small>`; el.hidden = false; this.sqAt = i; this.sqEnd = performance.now() + 2600; el.style.animation = 'none'; void el.offsetWidth; el.style.animation = ''; this.placeSquareLabel(performance.now());
  }
  placeSquareLabel(now) {
    const el = this.el('.sq-l'), s = this.board.place?.squares[this.sqAt]; if (!s || now > this.sqEnd || !this.board.active || this.trayUp || this.modalOn) { el.hidden = true; this.sqAt = null; return; }
    const p = this.w.project({ x: s.x, y: s.y + .1, z: s.z + .5 }), hw = el.offsetWidth / 2, W = this.root.clientWidth, H = this.root.clientHeight;
    el.style.transform = `translate(${Math.max(hw + 8, Math.min(W - hw - 8, p.x)).toFixed(1)}px,${Math.max(70, Math.min(H - 60, p.y)).toFixed(1)}px) translate(-50%,0)`;
  }
  setHot(v, quiet) {
    if (this.hot === v && !quiet) return; this.hot = v; if (v == null) this.armedPick = null;
    const g = this.g, sq = v == null ? null : +Object.keys(this.targets || {}).find(k => this.targets[k].includes(v)); this.tray.highlight(v);
    for (const b of this.root.querySelectorAll('.dbtn[data-pick]')) { b.classList.toggle('hot', +b.dataset.pick === v); b.classList.toggle('armed', this.armedPick === +b.dataset.pick); }
    for (const e of this.board.tgtLabels || []) e.classList.toggle('hot', !e.hidden && +e.dataset.i === sq);
    if (!quiet && g) this.board.focus?.(Number.isNaN(sq) ? null : sq);
  }
  // 點了發光的格子：只有一種走法就直接走，有兩種（兩顆骰子到同一格、踩點）就在格子旁邊問
  options(sq, vals) { const g = this.g, me = this.me; return vals.flatMap(v => [{ v, to: sq }, ...(canScout(g, me.pid, v) ? [{ v, to: sq - 1, short: true }] : [])]); }
  pickSquare(sq, vals) {
    if (!this.myTurn(this.g)) return; const o = this.options(sq, vals);
    if (o.length === 1) { this.doPick(o[0].v, false); return; }
    play('click'); this.chooser = { sq, vals }; this.update();
  }
  doPick(v, short) { this.chooser = null; this.hot = null; this.armedPick = null; play('click'); this.s.act({ type: 'pick', value: v, short: !!short }); this.update(); }
  chooserHtml(g) {
    const me = this.me, col = colorSolid(me.color);
    return `<h3>要怎麼走？</h3>${this.options(this.chooser.sq, this.chooser.vals).map(o => { const i = squareInfo(g, me, o.to), who = this.pulls(g, o.v, o.to), n = countFor(g, me.pid, o.v);
      return `<button type="button" class="btn" data-choose="1" data-pick="${o.v}" ${o.short ? 'data-short="1"' : ''}>${die(o.v, '', col)}<span>${o.short ? `踩點：停在前一格的${esc(i.name)}` : `停在${esc(i.name)}`}<small>${o.short ? '原本那格是壞事件，' : ''}骰數 ${n}${who.length ? `，拉進 ${faces(g, who)}` : ''}</small></span></button>`; }).join('')}`;
  }
  placeChooser() {
    const el = this.el('.chooser'); if (!el || !this.board.place) return; const s = this.board.place.squares[this.chooser.sq], p = this.w.project({ x: s.x, y: s.y, z: s.z }), W = this.root.clientWidth, H = this.root.clientHeight, w = el.offsetWidth, hh = el.offsetHeight;
    el.style.transform = `translate(${Math.max(214, Math.min(W - w - 10, p.x - w / 2)).toFixed(0)}px,${Math.max(80, Math.min(H - hh - 106, p.y - hh - 20)).toFixed(0)}px)`;
  }

  // 投票：點地圖上的旗子或卡片，鏡頭靠過去看
  mapPick(id, quiet) { if (!this.g?.vote || this.voteSel === id) return; if (!quiet) play('click'); this.voteSel = id; this.flow.map?.select(id); for (const e of this.root.querySelectorAll('[data-vsel]')) e.classList.toggle('sel', e.dataset.vsel === id); this.cache.delete('.vote'); }

  // ---------------- 四周的介面 ----------------
  renderHud(g, ev, mode) {
    const G = this.game, evOn = mode === 'event' || mode === 'acting', my = this.myTurn(g), over = this.modalOn = this.isModal(g);
    G.classList.toggle('ev-on', evOn); G.classList.toggle('my-turn', my && !evOn);
    const hide = evOn || over, fin = g.phase === 'final' || g.phase === 'ending';
    for (const s of ['.place', '.mmap', '.order', '.guide', '.hand']) this.el(s).style.display = hide || (this.trayUp && s !== '.place' && s !== '.mmap') ? 'none' : '';
    this.el('.party').style.display = over || this.jUp && false ? 'none' : ''; this.el('.menu-btn').hidden = over && g.phase === 'ending';
    if (this.el('.follow').hidden === false && (hide || this.trayUp)) this.el('.follow').style.visibility = 'hidden'; else this.el('.follow').style.visibility = '';
    this.set('.place', `${icon(fin ? 'final' : g.stop.locId, 'big gold')}<h2>${fin ? '魔王城' : esc(g.stop.name)}</h2><div class="pips">${fin ? (g.final ? roundsHtml(g) : '最後一戰') : `第 ${g.stopNo} 站　${Array.from({ length: g.stop.maxRounds }, (_, i) => `<i class="${i + 1 === g.round ? 'on' : i + 1 < g.round ? 'past' : ''}"></i>`).join('')}　第 ${Math.min(g.round, g.stop.maxRounds)} 回合`}</div>`);
    // 順序
    const pk = g.phase === 'pick' ? g.pick : null, ord = this.el('.order'); ord.hidden = !pk;
    if (pk) this.set('.order', `<span class="ol">順序</span>${pk.order.map((pid, i) => { const p = P(g, pid), past = i < pk.idx; return `<span class="o1 ${i === pk.idx ? 'cur' : past ? 'past' : ''}" title="${esc(p.name)}">${face(g, p)}${past && pk.choices[pid] ? die(pk.choices[pid], '', colorSolid(p.color)) : ''}</span>`; }).join(icon('next', 'ch'))}`);
    // 一行說明
    let t = '', soft = true; const cur = pk && pk.order[pk.idx], me = this.me;
    if (my && mustStand(me)) { t = '你昏倒了，這次不能走。<b>站起來繼續冒險！</b>'; soft = false; } else if (my) { t = this.armedPick ? '再點一次<b>同一顆骰子</b>，就出發' : '輪到你了：點<b>發光的格子</b>，或選一顆骰子'; soft = false; } else if (pk && cur && !this.busyEvents(g) && cur !== me?.pid) t = `等 ${face(g, P(g, cur), 'mini')} ${esc(P(g, cur).name)} 選點數…`;
    if (pk && me?.arrived && !my) t = `你到終點了，休息中${me.growth.length ? `（成長骰存了 ${me.growth.length} 次，這站結束一起選）` : ''}`;
    if (this.featured(g) && !this.trayUp && !evOn) t = my ? t : '';
    const gd = this.el('.guide'); gd.hidden = !t || !!this.chooser; gd.classList.toggle('soft', soft); this.set('.guide', t);
  }
  isModal(g) { const pz = this.s.room?.pause; return !!((pz && this.s.role !== 'solo') || this.introOpen(g) || (g.phase === 'stopEnd') || (g.phase === 'vote' && g.vote) || (g.phase === 'final' && g.final?.sub === 'intro' && g.final.round === 0) || (g.phase === 'ending' && g.ending)); }

  // 隊伍名牌：元素固定，只改數字，血條才會滑動
  renderParty(g, ev, mode) {
    const box = this.el('.party'), key = g.players.map(p => p.pid + p.job).join();
    if (this.partyKey !== key) { this.partyKey = key; box.innerHTML = g.players.map(p => `<button type="button" class="plate" data-peek="${p.pid}" style="--pc:${colorSolid(p.color)}"><span class="pl-bg"></span>${face(g, p)}${EDGE}<span class="pl-t"></span><span class="pl-l"></span><span class="pl-b"><i class="bar hp"><i></i></i><i class="bar mp"><i></i></i></span><span class="pl-g">${icon('coin')}<b></b></span><span class="pl-p"></span><span class="pl-x"></span><span class="pl-s"></span></button>`).join(''); }
    const evOn = mode === 'event' || mode === 'acting', cur = g.phase === 'pick' && g.pick && !this.busyEvents(g) ? g.pick.order[g.pick.idx] : null;
    this.feel.sync(g, ev);
    g.players.forEach((real, i) => {
      const p = { ...real, ...this.feel.shown(real) }; // 還沒演到被打之前，先顯示原本的數字
      const e = box.children[i], q = s => e.querySelector(s), me = p.pid === this.s.myPid, pt = ev?.parts.find(x => x.pid === p.pid), n = pt && (this.adjHold || this.waitingShow) ? 0 : pendingLevels(p) /* 結果還在演：先不要露餡 */, can = me && n && canLevelUp(g, p.pid), hm = hpMax(p), mem = this.s.room?.members.find(m => m.pid === p.pid), off = mem && !mem.connected && !p.isAI, stf = !evOn && (['roll', 'pick'].includes(g.phase) || ['stopIntro', 'ready'].includes(g.phase) && !this.waitingShow) && this.oneDie(g, p);
      e.className = `plate ${me ? 'me' : ''} ${cur === p.pid && !this.trayUp ? 'turn' : ''} ${p.fainted ? 'faint' : ''} ${n && me ? 'lvup' : ''} ${evOn && !pt && !(me && this.watching(ev)) ? 'out' : ''}`; e.setAttribute('aria-label', `${p.name}，${JOBS[p.job].name} ${p.lv} 級，體力 ${p.hp}/${hm}，魔力 ${p.mp}/${mpMax(p)}，金幣 ${p.coins}`);
      const put = (s, html) => { const x = q(s); if (x._h !== html) { x._h = html; x.innerHTML = html; } };
      put('.pl-t', esc(p.name)); put('.pl-l', `Lv ${p.lv}`); put('.pl-p', `${icon('potion')}${p.potions.length}`); q('.pl-p').classList.toggle('zero', !p.potions.length); const hb = q('.bar.hp'); hb.classList.toggle('low', p.hp <= hm * .34); hb.firstElementChild.style.width = `${pct(p.hp, hm)}%`; q('.bar.mp').firstElementChild.style.width = `${pct(p.mp, mpMax(p))}%`;
      put('.pl-x', `${g.crown === p.pid ? crownImg() : ''}${p.fainted ? '<span class="pl-f">昏倒</span>' : ''}${me ? '<span class="you">你</span>' : off ? '<span class="pl-off">斷線</span>' : ''}${stf && !p.fainted && !off ? '<span class="pl-one">吃太撐</span>' : ''}${me && n ? `<span class="lvb ${can ? '' : 'wait'}" ${can ? 'data-lvup="1"' : 'data-lvwait="1"'}>${can ? '升級！' : '可升級'}</span>` : ''}`);
      let st = ''; if (pt && ev.kind === 'shop') st = pt.bought.map(b => thing(b.kind, b.id)).join('') + (pt.done ? icon('success', 'gold') : '');
      else if (pt && evOn) { const def = EVENTS[ev.defId]; if (pt.dice && ['adjust', 'result'].includes(ev.stage) && !this.waitingShow) { const r = ev.results?.find(r => r.pid === p.pid), t = (def.mode === 'race' ? gotTier(r) : r?.tier) || partTier(g, ev, pt); st = `${pt.dice.map(d => die(d, '', colorSolid(p.color))).join('')}<b class="t-${t}">${TIER_NAME[t]}</b>${pt.noMp && ev.stage === 'adjust' ? '<b class="sc">嚇到了</b>' : ''}`; } else if (def.type !== 'free' && ['potion', 'jroll', 'reveal'].includes(ev.stage)) st = `骰數 ${pt.count}${ev.stage === 'potion' && pt.decided ? icon('success', 'gold') : ''}`; }
      put('.pl-s', st); q('.pl-s').style.display = st ? '' : 'none';
    });
  }

  // 我的骰子和小工具
  renderPick(g, ev, mode) {
    const me = this.me, my = this.myTurn(g), pk = g.phase === 'pick' ? g.pick : null, el = this.el('.hand'); let html = '';
    if (pk && me && !me.isAI && !me.arrived && mode !== 'event' && mode !== 'acting' && (my || pk.order.indexOf(me.pid) >= pk.idx)) {
      const own = g.dice.own[me.pid] || [], col = colorSolid(me.color), vals = [...new Set(own)], tools = this.toolBtns(g);
      const st = my && mustStand(me) ? standInfo(g, me.pid) : null;
      if (st) html = `<div class="card stand">${own.map(v => die(v, '', col)).join('')}<span class="sv"><span>${icon('hp')}體力回復 <b>${st.pct}%</b></span><span>${icon('coin')}金幣 <b class="${st.coins ? 'dn' : ''}">${st.coins ? `−${st.coins}` : '沒有可以扣'}</b></span></span><button type="button" class="btn go cta" data-stand="1">站起來</button></div>`;
      else if (my) html = vals.map(v => { const to = Math.min(me.pos + stepsFor(g, me.pid, v), RULES.PATH_LEN), i = squareInfo(g, me, to), done = g.stop.path[to].type !== 'goal' && (pk.joined?.[me.pid] || []).includes(to), who = this.pulls(g, v, to), n = countFor(g, me.pid, v);
        return `<button type="button" class="card dbtn" data-pick="${v}">${die(v, '', col)}<span><span class="w">走 ${to - me.pos} 格${to >= RULES.PATH_LEN ? '，到終點' : ''}</span><span class="s">${icon(i.icon, 'gold')}${esc(done ? '換成別的事' : i.name)}</span><span class="s">${to >= RULES.PATH_LEN ? '' : `骰數 ${n}${who.length ? `　拉進 ${faces(g, who)}` : ''}`}</span></span></button>`; }).join('');
      else html = `<div class="mydice"><span class="mut">你的骰子</span>${own.map(v => die(v, '', col)).join('')}</div>`;
      if (this.oneDie(g, me)) html += `<div class="stf">${STUFFED}<br>這回合只有一顆骰子</div>`;
      if (tools && !st) html += `<div class="tools">${tools}</div>`;
    }
    el.classList.toggle('wait', !my); this.set('.hand', html); if (my) this.setHot(this.hot, true);
    let ch = this.el('.chooser'); if (this.chooser) { if (!ch) { ch = h('<div class="chooser pan"></div>'); this.game.append(ch); } const x = this.chooserHtml(g); if (ch._h !== x) { ch._h = x; ch.innerHTML = x; } this.placeChooser(); } else ch?.remove();
  }
  // 選點數時可以用的共通技能：掀桌、手巧、插隊
  toolBtns(g) {
    const me = this.me, b = [];
    if (canFlip(g, me.pid)) b.push(`<button type="button" class="btn tall" data-flip="1" title="${esc(CSKILLS.c_flip.desc)}">${icon('c_flip')}掀桌（${me.flipLeft}）</button>`);
    if (canNudge(g, me.pid)) (g.dice.own[me.pid] || []).forEach((v, k, own) => { if (own.indexOf(v) < k) return; const col = colorSolid(me.color); if (v > 1) b.push(`<button type="button" class="btn" data-nudge="${k}" data-d="-1" title="手巧：這站剩 ${me.nudgeLeft} 次">${die(v, '', col)}→${die(v - 1, '', col)}</button>`); if (v < 6) b.push(`<button type="button" class="btn" data-nudge="${k}" data-d="1" title="手巧：這站剩 ${me.nudgeLeft} 次">${die(v, '', col)}→${die(v + 1, '', col)}</button>`); });
    if (canCut(g, me.pid)) { const pk = g.pick, i = pk.order.indexOf(me.pid); if (i > pk.idx) b.push(`<button type="button" class="btn" data-cut="first">${icon('c_cut')}插隊先選</button>`); if (i < pk.order.length - 1) b.push(`<button type="button" class="btn" data-cut="last">${icon('c_cut')}最後再選</button>`); }
    return b.join('');
  }

  // ---------------- 面板 ----------------
  renderModals(g) {
    const pz = this.s.room?.pause; let o = null, vote = false, end = false;
    if (pz && this.s.role !== 'solo') o = ['win pz', pauseHtml(this, g, pz)];
    else if (this.introOpen(g)) { if (!this.flow.holds) o = ['', introHtml(this, g)]; this.stopLoc = g.stop.locId; }
    else if (g.phase === 'stopEnd') o = !this.flow.ready('end') ? null : ['win send', stopEndHtml(this, g)];
    else if (g.phase === 'final' && g.final?.sub === 'intro' && g.final.round === 0) o = ['win boss-w', bossHtml(this, g)];
    else if (g.phase === 'vote' && g.vote) vote = this.flow.ready('map'); else if (g.phase === 'ending' && g.ending) end = !!this.flow.finDone;
    const ov = this.el('.ov'); ov.classList.toggle('show', !!o); ov.classList.toggle('clear', !!o && !o[0]); ov.classList.toggle('low', g.phase === 'stopEnd' && !!o); { const was = this.cache.get('.ov'); this.set('.ov', o ? (o[0] ? `<div class="pan ${o[0]}">${o[1]}</div>` : o[1]) : ''); if (this.cache.get('.ov') !== was) this.cache.delete('.se-f'); if (ov.querySelector('.se-f')) this.set('.se-f', stopEndFoot(this, g)); }
    const vo = this.el('.vote'); vo.classList.toggle('show', vote); if (!vote) this.voteSel = null; this.set('.vote', vote ? voteHtml(this, g) : '');
    this.el('.ending-m').classList.toggle('show', end); if (end) this.endPager.update('ending', endingSections(this, g));
    // 角色資料、手冊
    const p = this.peek && P(g, this.peek); if (!p) this.peek = null; this.el('.sheet-m').classList.toggle('show', !!p); this.set('.sheet', p ? sheetHtml(this, g, p) : '');
    let b = this.bookFor && P(g, this.bookFor); if (!b?.relics.includes('r_book')) b = this.bookFor = null; this.el('.book-m').classList.toggle('show', !!b); this.set('.book', b ? bookHtml(this, g, b) : '');
    // 升級
    const me = this.me; if (this.prev.lvSeen === undefined) this.prev.lvSeen = me?.lvUp?.id ?? 0; // 剛進畫面：不重播舊的
    if (me?.lvUp && me.lvUp.id !== this.prev.lvSeen) this.lvShow = me.lvUp;
    this.el('.lv-m').classList.toggle('show', !!this.lvShow); this.set('.lv-m', this.lvShow ? `<div class="pan win lvw">${levelHtml(this, g, this.lvShow)}</div>` : '');
  }
  renderChat() { if (!this.chat) return; const n = this.s.room?.chat?.length || 0, open = this.el('.chat-dock').classList.contains('show'); if (open || this.chatN === undefined) this.chatN = n; const b = this.el('.chat-btn b'), k = n - this.chatN; b.hidden = k <= 0; b.textContent = Math.min(99, k); if (open) this.chat.render(); }
  onChat() { this.renderChat(); }
  selectedPotion(ev, p) { const x = this.potSel; return x && x.eid === ev.id && p.potions[x.i] === x.id ? x : null; }
  // 滑鼠移到藥水上：只換算式那一塊；移開就變回選起來的那瓶
  previewPotion(b) {
    const g = this.g, box = this.el('.vb .fx'); if (!g || !box) return; const ev = g.events.find(x => x.id === +box.dataset.eid), pt = ev?.parts.find(x => x.pid === this.s.myPid);
    if (!pt || pt.decided || pt.slip || ev.stage !== 'potion') return; const html = fxHtml(g, ev, pt, b ? b.dataset.potsel : this.selectedPotion(ev, this.me)?.id); if (box.innerHTML !== html) { box.innerHTML = html; this.cache.delete('.vb'); }
  }
  selectGood(i) { const ev = this.view; if (ev?.kind !== 'shop' || !ev.offers[i]) return; play('click'); if (this.watching(ev)) this.win ||= { ev: structuredClone(ev), stop: this.g.stopNo, off: Date.now() + (this.s.offset || 0) }; this.goodSel = { eid: ev.id, i }; this.forgetPick = null; this.brewing = null; this.update(); }

  // ---------------- 操作 ----------------
  async onClick(e) {
    if (e.target.closest('[data-info], .info-modal')) return; // 說明小窗自己處理（widgets.js）
    const t = s => e.target.closest(s), act = a => this.s.act(a), g0 = this.g; if (!g0) return;
    if (t('[data-stand]')) { play('great'); act({ type: 'stand' }); this.update(); return; }
    const bk = t('[data-book]'); if (bk) { play('click'); this.bookFor = bk.dataset.book; this.update(); return; }
    if (t('[data-book-close]') || (this.bookFor && e.target.classList.contains('book-m'))) { play('click'); this.bookFor = null; this.update(); return; }
    if (t('[data-peek-close]') || (this.peek && e.target.classList.contains('sheet-m'))) { play('click'); this.peek = null; this.update(); return; }
    if (t('[data-ff]') || (this.waitingShow && t('.ev.slim'))) { this.pace.hurry(); return; }
    if (t('[data-lvwait]')) { toast('你的事件還沒做完，做完才能升級'); return; }
    if (t('[data-lvup]')) { if (canLevelUp(g0, this.s.myPid)) { play('great'); this.peek = null; act({ type: 'levelUp' }); this.update(); } else toast('你的事件還沒做完，做完才能升級'); return; }
    const pk = t('[data-peek]'); if (pk) { play('click'); this.peek = pk.dataset.peek; this.sheetTab = 'stat'; this.update(); return; }
    const vs = t('[data-vsel]'); if (vs && !t('[data-vote]')) { this.mapPick(vs.dataset.vsel); return; }
    const b = t('button, [data-copy]'); if (!b || b.disabled) return; const d = b.dataset;
    if (d.relpage) { play('click'); this.relPage = +d.relpage; this.update(); return; }
    if (d.tab) { play('click'); this.relPage = 0; this.sheetTab = d.tab; this.update(); return; }
    if (d.booktab) { play('click'); this.bookTab = d.booktab; this.update(); return; }
    if ('menu' in d) { play('click'); openMenu(this.app, { g: g0, onLeave: async () => { const solo = this.s.role === 'solo'; if (await ask(solo ? '要放棄這一局嗎？' : '確定要離開遊戲嗎？', solo ? '放棄' : '離開', solo ? '繼續玩' : '取消', solo ? '放棄就不能接著玩了。只是想休息的話，直接關掉網頁就好，下次可以從標題「繼續冒險」。' : '')) this.app.leave(); } }); return; }
    if ('mini' in d) { play('click'); this.el('.mmap').classList.toggle('min'); return; }
    if ('follow' in d) { play('click'); this.board.setFree(false); return; }
    if ('chat' in d) { play('click'); this.el('.chat-dock').classList.toggle('show'); this.renderChat(); return; }
    if (d.copy) { copyText(d.copy).then(() => toast('已複製邀請碼')); return; }
    if (d.lvclose) { play('click'); this.prev.lvSeen = +d.lvclose; this.lvShow = null; this.update(); return; }
    if (d.evtab) { play('click'); this.pickedEv = +d.evtab; this.hiddenEv.delete(+d.evtab); this.shownEv.add(+d.evtab); this.update(); return; }
    if (d.scene) { play('click'); const id = +d.sid; if (d.scene === 'hide') { this.hiddenEv.add(id); this.shownEv.delete(id); } else { this.hiddenEv.delete(id); this.shownEv.add(id); } this.update(); return; }
    if (d.pick) {
      const v = +d.pick; if (d.choose) { this.doPick(v, !!d.short); return; } const sq = +Object.keys(this.targets).find(k => this.targets[k].includes(v)); if (Number.isNaN(sq)) return;
      // 手機：先點一下看會到哪裡，再點一次才出發
      if (this.lastPtr === 'touch' && e.isTrusted && this.armedPick !== v) { play('click'); this.armedPick = v; this.hot = null; this.setHot(v); this.armedPick = v; this.update(); return; }
      this.pickSquare(sq, [v]); return;
    }
    if (['reroll', 'fate', 'spark', 'dream', 'swap', 'fategive'].some(k => d[k] !== undefined)) this.adjHold = { eid: +(d.eid ?? d.fate ?? d.spark ?? d.dream), until: performance.now() + 1500 };
    if (d.declare && d.eid) { play('click'); act({ type: 'declare', eid: +d.eid, what: d.declare }); return; }
    if (d.spark) { play('great'); act({ type: 'spark', eid: +d.spark }); return; }
    if (d.dream) { play('great'); act({ type: 'dream', eid: +d.dream }); return; }
    if (d.swap && d.eid) { play('roll'); act({ type: 'swap', eid: +d.eid, to: d.swap }); return; }
    if (d.fategive && d.eid) { play('great'); act({ type: 'fateGive', eid: +d.eid, to: d.fategive }); return; }
    if (d.flip) { play('roll'); act({ type: 'flip' }); return; }
    if (d.nudge !== undefined) { play('click'); act({ type: 'nudge', k: +d.nudge, d: +d.d }); return; }
    if (d.cut) { play('click'); act({ type: 'cut', where: d.cut }); return; }
    if (d.good !== undefined) { this.selectGood(+d.good); return; }
    if (d.restock) { play('coin'); this.goodSel = null; act({ type: 'restock', eid: +d.restock }); return; }
    if (d.brewopen) { play('click'); this.brewing = +d.brewopen; this.update(); return; }
    if (d.brewno) { play('click'); this.brewing = null; this.update(); return; }
    if (d.brew && d.eid) { play('good'); this.brewing = null; act({ type: 'brew', eid: +d.eid, potion: d.brew }); return; }
    if (d.forgetno) { play('click'); this.forgetPick = null; this.update(); return; }
    if (d.rule) { const ev = g0.events.find(x => x.id === +d.rule), def = ev && EVENTS[ev.defId]; if (def) { play('click'); showRule({ glyph: evIcon(ev.defId), name: def.name, type: eventTypeName(def), lines: eventRules(def, ev) }); } return; }
    if (d.potsel) { play('click'); const x = this.potSel; this.potSel = x && x.eid === +d.eid && x.i === +d.i && x.id === d.potsel ? null : { eid: +d.eid, i: +d.i, id: d.potsel }; this.cache.delete('.vb'); this.update(); return; }
    if (d.potion !== undefined && d.eid) { play('click'); act({ type: 'potion', eid: +d.eid, potion: d.potion || null }); return; }
    if (d.norr) { play('error'); toast(d.norr); return; }
    if (d.reroll !== undefined && d.eid) { play('roll'); this.rolled = +d.reroll; act({ type: 'reroll', eid: +d.eid, k: +d.reroll }); return; }
    if (d.fate) { play('great'); act({ type: 'fate', eid: +d.fate, k: d.k === undefined ? undefined : +d.k }); return; }
    if (d.adjdone) { play('click'); act({ type: 'adjustDone', eid: +d.adjdone }); return; }
    if (d.sepage !== undefined) { play('click'); this.sePage = +d.sepage; this.seSeen = g0.stopNo; /* 揭曉只演一次 */ this.update(); return; }
    if (d.grow) { play('good'); act({ type: 'grow', gid: +d.grow, k: d.k }); return; }
    if (d.growauto) { play('good'); act({ type: 'growAuto' }); return; }
    if (d.buy !== undefined && d.eid) {
      const o = g0.events.find(x => x.id === +d.eid)?.offers?.[+d.buy];
      // 共通技能滿 3 張：先選要忘掉哪張
      if (o?.kind === 'skill' && !d.forget && this.me?.cskills.length >= MAX_CSKILLS) { play('click'); this.forgetPick = { eid: +d.eid, idx: +d.buy, id: o.id }; this.update(); return; }
      play('coin'); this.forgetPick = null; act({ type: 'buy', eid: +d.eid, idx: +d.buy, forget: d.forget || undefined }); return;
    }
    if (d.lookdone) { play('click'); this.endLook(); this.update(); return; }
    if (d.shopdone) { play('click'); act({ type: 'shopDone', eid: +d.shopdone }); return; }
    if (d.opening) { play('click'); this.flow.replay(); return; }
    if (d.go) { play('click'); this.introOk = +d.go; this.update(); return; }
    if (d.throw) { if (this.tray.fling) this.tray.fling(); else this.throwDice(); return; }
    if (d.ok) { play('click'); act({ type: 'ok', gid: +d.ok }); return; }
    if (d.ack) { if (performance.now() - (this.resSt.get(+d.ack)?.t || 0) < 450) return; play('click'); // 剛才還在連點「快轉」：結果板一出來不會被順手按掉
      act({ type: 'ack', eid: +d.ack }); return; }
    if (d.vote) { play('click'); act({ type: 'vote', locId: d.vote }); return; }
    if (d.pz) { play('click'); if (this.s.role === 'host') this.s.pauseVote('h', d.pz); else this.s.pauseVote(d.pz); return; }
    if (d.act === 'exit') { if (await ask('確定要離開遊戲嗎？', '離開')) this.app.leave(); return; }
    if (d.act === 'backToRoom') { this.s.backToRoom(); return; }
    if (d.act === 'again') { this.app.startSolo(); return; }
    if (d.act === 'lobby') { this.app.leave(); }
  }
}
export { LOCATIONS, gateBox, item };
