// 場面導演：遊戲在「棋盤」以外的大場面，都從這裡切換。
//   open 開場短劇（第 1 站之前，看過就不自動播）、end 這站結束（隊伍在終點集合）、map 旅行地圖（投票）、還有換站時走過去的那一段
// 只看遊戲狀態決定該是哪個場面（want），狀態怎麼跳都追得上；換場一律先暗下來再亮，出錯或太久就放棄演出，直接讓遊戲繼續。
// GameView 會用到的：sync(g)（每次更新）、ready(場面)（面板可以出來了嗎）、holds（開場還沒演完）、travel(g)（換站）、reset()、safe(g)、key(e)、dispose()
import { store, h, esc } from '../util.js';
import { play } from '../audio.js';
import { Stage } from '../world/acts/stage.js';
import { at } from '../world/acts/common.js';
import { FX } from '../world/vfx.js';
import { preloadSprites, heroSheet, storyHead } from '../world/actors.js';
import { colorSolid, FACTIONS } from '../data.js';
import { P, finishExp } from '../engine.js';
import { crownCanvas } from '../crown.js';
import { jobVariant } from '../art.js';
import { icon, clean } from './icons.js';
import { Talk } from './talk.js';
import { setOpening, runOpening, openingSheets } from './opening.js';
import { playEnding, firstScene, endingLoc, endSheets } from './ending.js';
import * as THREE from 'three';

const wait = ms => new Promise(r => setTimeout(r, ms));
const limit = (p, ms) => Promise.race([p, wait(ms)]);

export class Flow {
  constructor(view) {
    this.v = view; this.w = view.w; this.mode = null; this.goal = null; this.running = null; this.at = null; this.arrived = new Set(); this.done = new Set();
    this.play = !store.get('opened', false); // 第一次玩才自動播開場
    this.g3 = new THREE.Group(); this.w.scene.add(this.g3); this.fx = new FX(this.w, this.g3); this.off = this.w.addTicker(dt => this.fx.tick(dt));
  }
  get dead() { return this.v.dead; }
  get holds() { return this.goal === 'open' || this.mode === 'open' || (this.goal === 'fin' && !this.finDone); }
  ready(m) { return this.mode === m && !this.running; }
  want(g) {
    if (g.phase === 'stopIntro' && g.stopNo === 1 && this.play && this.v.me) return 'open';
    if (g.phase === 'ending' && g.ending) return 'fin';
    return g.phase === 'vote' && g.vote ? 'map' : g.phase === 'stopEnd' ? 'end' : null;
  }
  sync(g) {
    this.at = g.stop.locId; this.arrivals(g); const w = this.want(g);
    if (w !== this.goal) { this.goal = w; this.go(); } else if (this.mode === 'map' && !this.running) this.map?.vote(g, this.v.s.myPid);
  }
  // 一直換到想要的場面為止（中途又改變主意也沒關係）
  go() { return this.running ||= (async () => {
    await null; // 先讓 running 記下來；不然沒事要做時會一路做完，running 反而永遠是舊的
    try { while (!this.dead && this.mode !== this.goal) { const to = this.goal; await this.leave(to); this.mode = null; if (this.dead) return; if (to) { this.mode = to; await this.enter(to); } } }
    catch (e) { console.error('換場出錯', e); if (this.goal === 'fin') this.finDone = true; this.clean(); this.w.fadeTo(0, 200); }
    finally { this.running = null; if (!this.dead) this.v.update(); }
  })(); }
  look(p) { const g = this.v.g; return { pid: p.pid, job: p.job, color: colorSolid(p.color), alt: jobVariant(g.players, p.pid) % 2 === 1, name: p.name, crown: g.crown === p.pid }; }
  clean() { this.talk?.remove(); this.talk = null; this.S?.dispose(); this.S = null; this.map?.hide(); if (!this.dead) { this.v.board.setActive(true); this.v.board.jump = true; } this.w.setMood(null); }
  async dark(ms = 240) { this.w.fadeHold(9000); await this.w.fadeTo(1, ms); }

  // ---------- 進場、退場 ----------
  async leave(to) {
    if (!this.mode) return; const was = this.mode; await this.dark(); if (this.dead) return;
    this.talk?.remove(); this.talk = null; this.S?.dispose(); this.S = null; if (was === 'map') this.map?.hide();
    if (!to) { this.w.setMood(null, { instant: true }); this.v.board.setActive(true); this.v.board.jump = true; await wait(60); this.w.fadeTo(0, 320); }
  }
  async enter(m) {
    const g = this.v.g, W = this.w, B = this.v.board; if (this.v.theatre.leaving) await limit(this.v.theatre.leaving, 600);
    if (m === 'end') { await this.landed(); if (this.dead || this.goal !== m) return; }
    const load = m === 'fin' ? preloadSprites([...endSheets(g), ...g.players.map(p => heroSheet(p.job, this.look(p).alt))]) : m === 'open' ? preloadSprites(openingSheets(g.players.map(p => this.look(p)))) : m === 'end' ? preloadSprites(['rabbit', ...g.players.map(p => heroSheet(p.job, this.look(p).alt))]) : null;
    await this.dark(m === 'open' ? 60 : 240); if (load) await limit(load, 2500); if (this.dead) return; if (m === 'fin') for (const id of endSheets(g)) if (!/prop|rabbit|villager/.test(id)) storyHead(id); // 先畫好說話時的臉
    B.setActive(false); if (m === 'open') this.opening(g); if (m === 'end') this.gather(g); if (m === 'map') await this.openMap(g); if (m === 'fin') this.fin(g);
    if (this.dead) return; if (this.goal !== m && !this.mode) { this.clean(); W.fadeTo(0, 200); return; } // 等太久，遊戲已經往前走了
    W.setSafeArea(this.safe(g) || {}); await wait(90); W.fadeTo(0, m === 'open' ? 900 : 420);
  }
  safe() { return this.cred || this.credSafe ? { top: 36, bottom: 36, right: 600 } : this.finDone && this.mode === 'fin' ? {} : this.holds ? { top: 36, bottom: 196 } : this.goal === 'end' || this.mode === 'end' ? { top: 26, bottom: 322 } : this.goal === 'map' || this.mode === 'map' ? this.map?.safe || { top: 80, bottom: 170 } : null; }

  // ---------- 開場 ----------
  opening(g) {
    const o = setOpening(this.w, this.v.board, g, this.v.s.myPid); this.S = o.S; const talk = this.talk = new Talk(this.v.root, { skipLabel: '跳過開場' });
    runOpening(o, talk).catch(e => console.error('開場出錯', e)).then(() => { if (this.dead) return; store.set('opened', true); this.play = false; this.v.update(); });
  }
  // ---------- 結局、片尾 ----------
  place(loc) { if (this.endLoc === loc) return; this.endLoc = loc; this.v.renderBoard(this.v.g); this.v.board.setActive(false); }
  fin(g) {
    this.place(endingLoc(g)); const o = firstScene(this, g); this.S = o.S; o.S.applyCam(true);
    playEnding(this, g, o).catch(e => console.error('結局演出出錯', e)).then(() => { if (this.dead) return; this.talk?.remove(); this.talk = null; this.cred?.remove(); this.cred = null; this.finDone = true; this.v.update(); });
  }
  // 結局裡換一個地方：暗下來、換場景、再亮
  async swap(loc, make, safe) {
    await this.dark(260); if (this.dead || this.goal !== 'fin') return; this.S?.dispose(); this.S = null; this.credSafe = !!safe; this.place(loc);
    this.S = make(); this.w.setSafeArea(safe || this.safe() || {}); this.S.applyCam(true); await wait(90); this.w.fadeTo(0, 420);
  }
  replay() { this.play = true; this.v.update(); }

  // ---------- 走到終點：棋盤上小小慶祝一下 ----------
  arrivals(g) {
    if (this.stop !== g.stopNo) { this.stop = g.stopNo; this.arrived = new Set(g.players.filter(p => p.arrived).map(p => p.pid)); return; }
    for (const p of g.players) if (p.arrived && !this.arrived.has(p.pid)) { this.arrived.add(p.pid); this.party = (this.party || Promise.resolve()).then(() => this.cheer(p.pid, g.stopNo)).catch(() => {}); }
  }
  async cheer(pid, stop) {
    const B = this.v.board, t0 = performance.now(); while (!this.dead && B.busy(pid) && performance.now() - t0 < 6000) await wait(80);
    const a = B.heroes.get(pid)?.actor, g = this.v.g; if (this.dead || !a || !B.active || g.stopNo !== stop) return; const p = P(g, pid), o = a.root.position, q = { x: o.x, y: o.y, z: o.z };
    a.play('cheer', { loop: true }); this.fx.ring(q, 2.4, '#ffd860'); this.fx.beam(q, 1.3, 5, '#ffe08a', { dur: .7 }); this.fx.burst({ ...q, y: q.y + .8 }, 'star', 16); this.fx.burst({ ...q, y: q.y + 1.4 }, 'petal', 16, { spread: .4, floor: q.y }); play('good');
    const n = h(`<div class="arrive">${icon('goal', 'gold')}<b>${esc(p.name)}</b> 第 ${p.arrivedOrder || '1'} 個到終點！　<small>這站結束拿 ${finishExp(p.arrivedOrder || 1, g.stopNo)} 經驗</small></div>`); this.v.game.append(n); setTimeout(() => n.remove(), 2300);
    await wait(1250); if (!a.dead && a.anim === 'cheer') a.play('idle');
  }
  async landed() { const B = this.v.board, t0 = performance.now(); while (!this.dead && performance.now() - t0 < 6000 && this.v.g.players.some(p => B.busy(p.pid))) await wait(100); if (this.party) await limit(this.party, 2600); await wait(250); }

  // ---------- 這站結束：大家在終點集合，沒走到的人最後才跑來 ----------
  gather(g) {
    this.fx.clear();
    const B = this.v.board, M = B.place.marks, q = B.place.squares.at(-1); if (q) M.goal = { pos: [q.x, q.y - .1, q.z + .55], cam: { dist: 13.2, pitch: .2, yaw: 0, fov: 26, y: 1.25, foc: 4, dof: 1 }, w: 7 };
    const S = this.S = new Stage(this.w, B, 'goal'), sum = g.stopSummary?.players || [], ps = g.players.slice().sort((a, b) => { const o = p => { const x = sum.find(s => s.pid === p.pid); return x?.arrived ? x.order : 9; }; return o(a) - o(b); }), n = ps.length;
    S.baseZoom = .98; S.H = ps.map((p, i) => ({ ...this.look(p), i, late: !sum.find(s => s.pid === p.pid)?.arrived, x: (i - (n - 1) / 2) * 1.35, z: i % 2 ? .1 : .5 }));
    for (const x of S.H) { x.a = S.add(S.hero({ ...x, crown: false }), x.late ? -8 - x.i : x.x, 0, x.z, x.late ? 'right' : 'down'); if (!x.late) { x.a.play('cheer'); S.wait(.5 + x.i * .12).then(() => S.hop(x.a, .22, .26, 3)).then(() => S.wait(.8)).then(() => x.a.face('down').play('happy')); } }
    S.wait(.6).then(() => S.fx.burst({ x: 0, y: 2.8, z: 0 }, 'petal', 24)); const first = S.H.find(x => !x.late); if (first) S.wait(.9).then(() => S.bubble(first.a, 'star', 1.6));
    S.H.filter(x => x.late).forEach((x, k) => S.wait(.9 + k * .5).then(async () => { await S.go(x.a, x.x, x.z, { v: 3.4 }); x.a.face('down').play('kneel'); S.fx.burst(at(x.a), 'dust', 4); S.bubble(x.a, 'sweat', 0); }));
    S.every(1.4, 2.6, () => { const x = S.H[Math.floor(Math.random() * n)]; if (x.a.anim === 'happy' || x.a.anim === 'idle') S.hop(x.a, .12, .22, 2); });
    // 這站表現最好的人：王冠從天上掉到頭上
    const best = S.H.find(x => x.pid === g.stopSummary?.crown); if (best) S.wait(best.late ? 4 : 2.1).then(() => this.crownDrop(S, best)).catch(() => {});
    // 兔子也來湊熱鬧
    S.wait(3.2).then(async () => { const r = S.mon('rabbit', 6.5, 1, 'left'); for (let i = 0; i < 3; i++) await S.arc(r, 5 - i * 1.15, .95, { h: .5, d: .3, anim: 'run' }); r.face('left').play('tongue'); await S.wait(1.6); for (let i = 0; i < 4; i++) { r.face('right'); await S.arc(r, 3.9 + i * 1.3, .95, { h: .5, d: .26, anim: 'run' }); } S.drop(r); });
    S.applyCam(true); this.w.setMood(null, { instant: true });
    setTimeout(() => { if (!this.dead) this.makeMap().then(() => this.map?.build(9)).catch(e => console.error(e)); }, 2200); // 趁大家在選成長骰，先把旅行地圖蓋好
  }

  async crownDrop(S, x) {
    const a = x.a, tex = new THREE.CanvasTexture(await crownCanvas()); tex.colorSpace = THREE.SRGBColorSpace; if (S.dead || a.dead) { tex.dispose(); return; }
    const m = new THREE.Mesh(new THREE.PlaneGeometry(.42, .315), new THREE.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: .3 })); S.own(m); S.atEnd(() => { tex.dispose(); m.geometry.dispose(); m.material.dispose(); }); a.bub?.end();
    const p = a.root.position, y1 = p.y + a.height + .06; S.sfx('sparkle'); S.fx.beam(at(a), 1.6, 7, '#ffe08a', { dur: 1.1 }); a.face('down').play('happy');
    await S.tween(.75, k => { m.position.set(p.x, y1 + 2.6 * (1 - k) ** 2, p.z + .08); m.rotation.z = Math.sin(k * 9) * .22 * (1 - k); });
    m.visible = false; a.setCrown(true); a.play('cheer', { loop: true }); S.sfx(['great', 'cheer']); S.squash(a, .22, .2); S.fx.ring(at(a), 3, '#ffd860'); S.fx.burst(at(a, a.height), 'star', 22); S.fx.burst(at(a, a.height + .5), 'petal', 18); S.hop(a, .26, .26, 3);
    S.H.filter(q => q !== x && !q.late).forEach((q, i) => S.wait(.3 + i * .12).then(() => S.bubble(q.a, 'dots', 1.2)));
  }

  // ---------- 旅行地圖 ----------
  async makeMap() { const { Map3D } = await import('../world/map3d.js'); if (this.dead || this.map) return; this.map = new Map3D(this.w, this.v.game); this.map.onPick = id => this.v.mapPick?.(id); }
  async openMap(g) {
    this.w.fadeHold(15000); await this.makeMap(); if (this.dead) return; this.w.fadeHold(15000);
    await this.map.show({ at: this.at, players: g.players.map(p => this.look(p)), place: this.v.board.place }); this.map.vote(g, this.v.s.myPid, true);
  }
  // 換站：從原本的地方走到新的地方。GameView 這時候不會更新畫面，演完才換場景
  async travel(g) {
    const boss = g.phase === 'final', from = this.at, to = boss ? 'final' : g.stop.locId; if (this.dead || !(boss ? g.final?.sub === 'intro' : g.phase === 'stopIntro') || from === to) return;
    const box = h(`<div class="flow trip-l hit"><div class="bar-t"></div><div class="bar-b"></div><div class="trip-cap"></div><button type="button" class="btn dlg-skip" data-skip="1">跳過${icon('next')}</button></div>`), root = this.v.root; this.v.game.classList.add('trip'); root.append(box); this.tripBox = box;
    let stop; const skip = new Promise(r => { stop = r; }); box.addEventListener('click', e => { e.stopPropagation(); play('click'); stop(); }); this.tripSkip = stop;
    try {
      this.goal = 'map'; await limit(this.go(), 16000); if (this.dead || !this.map) return;
      const vt = g.lastVote, res = !boss && vt?.chosen === to ? vt.tally.filter(x => x.n).sort((a, b) => b.n - a.n).map(x => `${esc(clean(x.name))} ${x.n} 票`).join('、') + (vt.tie ? '，同票抽籤' : '') : '';
      box.querySelector('.trip-cap').innerHTML = boss ? '<h2>天突然黑了</h2><p>魔王軍多到滿出來。這次不用投票，一陣怪風把大家捲去了魔王城。</p>' : `<h2>前往 ${esc(clean(g.stop.name))}</h2>${res ? `<p>投票結果：${res}</p>` : ''}${!boss && vt?.chosen === to && vt.grew?.length ? `<p>沒去的地方，${vt.grew.map(k => `<b>${FACTIONS[k].name}</b>`).join('、')}變強了</p>` : ''}`; box.classList.add('show');
      this.w.setSafeArea({ top: 40, bottom: 110 }); const anim = boss ? this.map.boss(from) : this.map.walk(from, to); await limit(Promise.race([anim, skip]), window.__tripMax || 9000);
    } catch (e) { console.error('旅行演出出錯', e); } finally { this.tripSkip = null; }
  }
  // 換到新的地點之前：黑幕已經蓋上，把大場面都收掉
  reset() { this.tripBox?.remove(); this.tripBox = null; this.v.game.classList.remove('trip'); this.clean(); this.w.setMood(null, { instant: true }); this.mode = this.goal = null; this.running = null; this.w.fadeTo(0, 10); }
  key(e) { if (this.cred && !this.cred.dead) return this.cred.key_(e); if (this.talk && !this.talk.dead) return this.talk.key_(e); if (this.tripSkip && (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape')) { this.tripSkip(); return true; } return false; }
  dispose() { this.talk?.remove(); this.cred?.remove(); this.tripBox?.remove(); this.S?.dispose(); this.map?.dispose(); this.off(); this.fx.dispose(); this.g3.removeFromParent(); this.w.setMood(null); this.w.fadeTo(0, 60); }
}
