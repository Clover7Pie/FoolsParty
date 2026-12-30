// 事件舞台：把一個事件演出來。介面每次更新都會呼叫 sync()，這裡自己比對 ev.stage 有沒有變。
//   sync(g, ev, { heroOf(pid) → {job,color,alt,name}, myPid })；ev 是 null 就收掉舞台、回到棋盤
//   ready(ev)：結果的演出播完了沒（介面等它是 true 才秀結果文字；最多等 13 秒）
//   skip()：不管演到哪裡（進場、蓄力、結果）都一次演完；回傳有沒有東西可以跳過（等大家選的時候是 false）
//   headPos(pid)：這個人頭頂在畫面上的位置 { x, y }（介面的邏輯像素），沒有在台上就是 null
//   setGoods([{id,kind,sold,sel}])：商店現在擺什麼；onGood(i)：點到貨架上第 i 樣商品，onGoodHover(i|null)：指著哪一樣。
//     只要商店在台上就能點，跟這個玩家在不在事件裡無關（旁觀的人也能看說明，能不能買由介面決定）
//   onHurt(pid, delta)：這個人被打中的那個瞬間（delta 就是 ev.results[i].delta）；快轉時也會叫，每人每個事件一次
// 每個事件怎麼演寫在 acts/ 裡：battle.js（戰鬥）、village.js（新手村）、forest.js（迷霧森林）、market.js（哥布林市集）、volcano.js（火山礦坑）、capital.js（王都）、port.js（港口小鎮）、ruins.js（古代遺跡）、nest.js（龍之巢）、shop.js（商店）、generic.js（其他地點、魔王）
import * as THREE from 'three';
import { EVENTS, POTIONS, RELICS, CSKILLS } from '../data.js';
import { makeHero, makeProp, heroSheet, preloadSprites, trimFigures } from './actors.js';
import { SHEETS } from './sprites/data.js';
import { Stage } from './acts/stage.js';
import { vanish, seq, hurt, faint, losing } from './acts/common.js';
import { battle, foeSheets } from './acts/battle.js';
import * as village from './acts/village.js';
import * as forest from './acts/forest.js';
import * as market from './acts/market.js';
import * as volcano from './acts/volcano.js';
import * as capital from './acts/capital.js';
import * as port from './acts/port.js';
import * as ruins from './acts/ruins.js';
import * as nest from './acts/nest.js';
import { castle } from './acts/castle.js';
import { shop } from './acts/shop.js';
import { generic, genericSheets } from './acts/generic.js';

const actOf = ev => (ev.kind === 'shop' ? shop : EVENTS[ev.defId]?.boss ? castle : EVENTS[ev.defId]?.type === 'fight' ? battle : village[ev.defId] || forest[ev.defId] || market[ev.defId] || volcano[ev.defId] || capital[ev.defId] || port[ev.defId] || ruins[ev.defId] || nest[ev.defId] || generic);
const markOf = (act, ev) => (typeof act.mark === 'function' ? act.mark(ev.defId) : act.mark);
const BOX = new Map(); // 商品圖有畫東西的範圍（整個網頁只量一次）
const LIMIT = 11; // 保險：結果演這麼久還沒完（卡住了）才快轉。平常一定照原本的速度演完
// 沒有圖示時，商品用這些道具圖頂替
const GOOD = { p_str: 'pot_red', p_int: 'pot_violet', p_agi: 'pot_orange', p_end: 'pot_green', p_spi: 'pot_sky', p_dex: 'pot_gold', p_dice: 'pot_black', p_smoke: 'pot_white', p_blame: 'pot_poison', p_cure: 'pot_ruby', p_hourglass: 'pot_blue', r_flag: 'flag', r_rod: 'amulet3', r_ride: 'box', r_three: 'amulet', r_pair: 'ring', r_nose: 'amulet2', r_bank: 'coins_s', r_slipper: 'gem', r_ear: 'horn', r_carrot: 'carrot', r_book: 'book2' };

export class Theatre {
  constructor(world, board) {
    this.world = world; this.board = board; this.cur = null; this.S = null; this.goods = []; this.goodsKey = '';
    this.offs = [world.addTicker((dt, t) => this.tick(dt, t)), world.addPicker({ hit: ray => this.hitGood(ray), onTap: x => this.onGood?.(x.i), onHover: x => { this.hov = x ? x.i : -1; this.onGoodHover?.(x ? x.i : null); }, cursor: 'pointer' })];
    // 商品圖的範圍趁有空的時候一張一張先量好（進商店那一刻顯示卡正忙，那時候才讀會卡住）
    const ids = [POTIONS, RELICS, CSKILLS].flatMap(o => Object.keys(o || {})), next = () => { if (this.dead || !ids.length) return; const id = ids.shift(), im = this.world.iconTexture?.(id)?.image; if (im?.width && BOX.get(id) === undefined) { BOX.set(id, null); this.scanBox(im, im.width, im.height).catch(() => [0, 0, im.width, im.height]).then(r => { if (r) BOX.set(id, r); else { BOX.delete(id); ids.push(id); } setTimeout(next, 60); }); } else setTimeout(next, 20); }; setTimeout(next, 1500);
  }
  sync(g, ev, ctx) {
    this.ctx = ctx || this.ctx; this.warm(g);
    if (!ev) { if (this.cur) this.leave(); return; }
    if (this.cur?.id !== ev.id) this.enter(ev, this.ctx);
    const c = this.cur; c.ev = ev; if (ev.kind !== 'shop' && c.stage !== 'result') c.fin = g?.final ? { round: g.final.round, score: g.final.score } : null; if (this.S && c.on) this.S.ev = ev;
    if (c.stage !== ev.stage) { c.stage = ev.stage; if (ev.stage === 'result') { c.resultAt = performance.now(); if (c.phase === 'enter' || (c.phase === 'roll' && !c.rolled)) this.S?.setSkip(true); } c.wake?.(); }
    if (ev.kind === 'shop' && c.on) for (const pt of ev.parts) { const n = pt.bought?.length || 0; if (n > (c.bought[pt.pid] || 0)) { const h = this.S.H.find(x => x.pid === pt.pid), b = pt.bought[n - 1]; if (h && ev.stage === 'shop') shop.bought(this.S, h, typeof b === 'string' ? b : b?.id); } c.bought[pt.pid] = n; }
  }
  // 舞台還在黑幕後面準備：事件的面板先不要出來，不然會看到面板浮在一片黑上面（太慢的裝置最多等 5 秒，不能擋住遊戲）
  get loading() { const c = this.cur; return !!c && !c.on && !c.done && performance.now() - c.at < 5000; }
  sheetsOf(act, defId) { return (act.sheets ? act.sheets.map(id => (SHEETS[id] ? id : id === 'shroom' ? 'granny' : 'elf')) : act === battle ? foeSheets(defId) : act === generic ? genericSheets(defId) : act === village.haunted ? ['ghost'] : act === shop ? ['shopkeeper'] : act === village.rabbit ? ['rabbit'] : act === village.tug ? ['strong1', 'guest1'] : ['elder', 'guest1']); }
  // 這一站會出場的人物，趁大家在擲骰子、走路的時候一位一位先畫好；離開這一站就把上一站的人物放掉（手機記憶體比較小）
  warm(g) {
    const fin = !!g?.final, key = `${g?.stopNo}|${g?.stop?.locId}|${fin}`; if (!g?.stop?.path || key === this.warmKey) return; this.warmKey = key;
    const list = fin ? ['prop', 'boss'] : [...new Set(['prop', ...(g.stop.path.some(q => q.type === 'shop') ? this.sheetsOf(shop) : []), ...g.stop.path.flatMap(q => q.type === 'shop' ? this.sheetsOf(shop) : q.type === 'event' && q.ev ? this.sheetsOf(actOf({ kind: 'event', defId: q.ev }), q.ev) : [])])];
    trimFigures([...list, 'rabbit', 'goblin1', 'babydragon', ...g.players.map(p => { const h = this.ctx?.heroOf(p.pid) || p; return heroSheet(h.job, h.alt); })]);
    this.prep = (async () => { for (const id of list) { if (this.dead || this.warmKey !== key) return; await preloadSprites([id]); await new Promise(r => setTimeout(r, 120)); } const pl = this.board.place; if (pl?.shopGroup && list.includes('shopkeeper')) { await this.world.prepare(pl.shopGroup, () => !this.dead && this.warmKey === key && this.board.place === pl);  } })().catch(() => {});
  }
  // 舞台要等黑幕全黑才換上去：棋盤上的人不會先不見；黑幕還沒蓋好事件就又收掉（介面改變主意）的話，什麼都不會閃
  enter(ev, ctx) {
    const from = this.cur, act = actOf(ev), c = this.cur = { id: ev.id, at: performance.now(), stage: null, phase: 'load', ev, act, done: false, on: false, bought: {} };
    if (this.S) { this.oldS?.dispose(); this.oldS = this.S; this.S = null; }
    for (const pt of ev.parts) c.bought[pt.pid] = pt.bought?.length || 0;
    const heroes = ev.parts.map(pt => ({ pid: pt.pid, ...ctx.heroOf(pt.pid) }));
    c.downs = (ev.downs || []).map(pid => ({ pid, ...ctx.heroOf(pid) })); // 昏倒的人：不參加，躺在旁邊
    const sheets = [...[...heroes, ...c.downs].map(h => heroSheet(h.job, h.alt)), 'prop', ...this.sheetsOf(act, ev.defId)];
    this.run(c, heroes, sheets, from).catch(e => { console.error('舞台演出出錯', e); c.done = true; if (this.cur === c) this.world.fadeTo(0, 200); });
  }
  // 一個事件從頭到尾：暗場 → 進場 → 等大家選 → 蓄力 → 演結果 → 收尾的姿勢（一直動到事件結束）
  async run(c, heroes, sheets) {
    const W = this.world, alive = () => this.cur === c; const late = c.ev.stage === 'result';
    const nap = ms => new Promise(r => setTimeout(r, ms)), pre = Promise.all([preloadSprites(sheets), c.act === shop ? this.prep : 0]), load = Promise.race([pre, nap(5200)]); await Promise.all([nap(90), Promise.race([pre, nap(3600)])]); if (!alive()) return; // 等一下下：同一瞬間又被收掉的事件不演；人物還沒畫好的話，先讓大家繼續看棋盤，不要在全黑的時候等
    c.fading = true; await W.fadeTo(1, 170); if (!alive()) return; c.black = true; this.clearStage(); this.board.setActive(false); await load; if (!alive()) return;
    const S = this.S = new Stage(W, this.board, this.board.place?.stageOf?.[c.ev.defId] || markOf(c.act, c.ev)), slots = S.slots(heroes.length); S.ev = c.ev; S.fin = c.fin; S.onHurt = (pid, d) => this.onHurt?.(pid, d); S.icon = id => this.icon(id, S);
    S.H = S.heroes = heroes.map((h, i) => ({ ...h, i, home: { x: slots[i][0], z: slots[i][1] }, a: S.add(makeHero(W, h), -9, 0, slots[i][1], 'right') }));
    c.downs.forEach((h, i) => { const a = S.add(makeHero(W, h), -3.9 - i * 1.3, 0, -1.35 + (i % 2) * .25, 'right'); a.play('down', { loop: true }); const k = S.actors.length, off = S.dizzy(a, 3), st = S.actors.slice(k); (S.downs ||= []).push({ a, z: -1.35 + (i % 2) * .25, wake() { off(); st.forEach(q => { if (!q.dead) S.drop(q); }); } }); });
    S.share = c.act.share; S.applyCam(true); c.on = true; if (this.wantGoods) this.setGoods(this.wantGoods); c.phase = 'enter'; const ent = c.act.setup(S, c.ev); W.fadeTo(0, 300); if (late || c.skipNow || c.stage === 'result') S.setSkip(true); await ent; if (!alive()) return; this.settle(S); c.phase = 'idle'; if (c.stage !== 'result') c.skipNow = false;
    const stageIs = (...a) => a.includes(c.stage), until = f => new Promise(r => { const t = () => { if (f()) { c.wake = null; r(); } }; c.wake = t; t(); });
    await until(() => stageIs('jroll', 'adjust', 'result')); if (!alive()) return;
    if (!stageIs('result')) { S.H.forEach(h => { const pt = c.ev.parts.find(p => p.pid === h.pid); h.leaving = pt?.slip || pt?.potion === 'p_smoke'; }); c.phase = 'roll'; await c.act.roll?.(S, c.ev); if (!alive()) return; c.rolled = true; if (c.stage !== 'result') S.setSkip(false); await until(() => stageIs('result')); if (!alive()) return; }
    // 結果
    c.phase = 'play'; S.setSkip(false); const ev = S.ev = c.ev; for (const h of S.H) h.tier = ev.results?.find(r => r.pid === h.pid)?.tier || 'success'; c.playing = true; if (c.skipNow) S.setSkip(true); const t0 = performance.now(); c.t0 = Math.max(t0 - 1500, c.resultAt || t0);
    const gone = S.H.filter(h => h.tier === 'escaped'); if (gone.length) await seq(S, gone, .1, h => vanish(S, h)); await this.raceShow(S, ev, c); if (S.H.some(h => !h.gone)) await c.act.result(S, ev); else { const q = S.actors.find(a => !a.still && !a.dead && !S.H.some(h => h.a === a)); if (q) { S.bubble(q, 'q', 0); S.hop(q, .12, .2, 2); } await S.wait(.5); } if (!alive()) return;
    // 還沒挨到那一下的人補上，再來是昏倒的人（最多多 1.5 秒；玩家按了快轉就直接擺好）
    c.playing = false; if (S.skipping && !c.skipNow) this.settle(S); const L = S.H.filter(h => !h.gone && losing(S, h)), rest = L.filter(h => !h.hit), out = L.filter(h => ev.results.find(r => r.pid === h.pid)?.delta?.faint);
    if (rest.length) { await seq(S, rest, .09, async h => { if (h.a.anim === 'idle' || h.a.anim === 'happy' || h.a.anim === 'cheer') h.a.play('sad'); hurt(S, h); }); await S.wait(.3); } if (out.length) await seq(S, out, .1, h => faint(S, h)); if (!alive()) return;
    this.settle(S); c.phase = 'done'; c.playing = false; c.done = true; this.lastMs = performance.now() - t0;
  }
  // 搶先事件：開演前每個人頭上亮出點數，最大的最快（this.onRace 由介面畫字）
  async raceShow(S, ev, c) {
    const L = EVENTS[ev.defId]?.mode === 'race' && ev.order ? ev.order.map(pid => ({ h: S.H.find(h => h.pid === pid), d: ev.results?.find(r => r.pid === pid)?.dice })).filter(x => x.h && !x.h.gone && x.d) : []; if (L.length < 2 || S.skipping) return;
    this.onRace?.(L.map((x, i) => ({ pid: x.h.pid, sum: x.d[0] + x.d[1], first: !i }))); S.sfx('ex'); S.hop(L[0].h.a, .2, .2, 2); await S.wait(1.35); this.onRace?.(null); if (c.t0) c.t0 = performance.now();
  }
  ready(ev) { if (!ev || ev.stage !== 'result') return true; const c = this.cur; return !c || c.id !== ev.id || c.done || performance.now() - (c.resultAt || Infinity) > (c.act.limit ? 14000 : 13000); }
  // 這個事件演到哪了（1 進場演完、2 擲骰演完）：電腦的事件要等畫面演完才會往下走
  seenRank(id) { const c = this.cur; if (!c || c.id !== id) return 0; if (c.done || c.rolled || c.phase === 'play') return 2; return ['load', 'enter'].includes(c.phase) ? 0 : 1; }
  skip() {
    const c = this.cur; if (!c || c.done) return false;
    if (c.phase === 'load') { c.skipNow = true; return true; } // 還在暗場：進場直接站好
    if (c.stage === 'result' && c.phase !== 'play') c.skipNow = true; // 結果已經出來了，但前面還沒演完：前面和結果都跳過
    if (c.phase === 'idle' && c.stage !== 'result') return false;
    if (c.phase === 'play') c.skipNow = true; this.S?.setSkip(true); return true;
  }
  // 快轉停下來：震動、慢動作都停掉，鏡頭直接就位
  settle(S) { if (S.skipping) { this.world.shakeAmp = 0; S.applyCam(false); Object.assign(this.world.cam, this.world.camGoal); } S.setSkip(false); }
  headPos(pid) { const h = this.S?.H?.find(x => x.pid === pid); return h && !h.gone ? this.S.headPos(h.a) : null; }
  // ---------- 貨架 ----------
  icon(id, S) {
    const t = this.world.iconTexture?.(id); let m; if (t) { const im = t.image, k = 1 / 32, f = Math.min(1, 1.1 * 32 / Math.max(im?.width || 24, im?.height || 24)), w = (im?.width || 24) * k * f, h = (im?.height || 24) * k * f; m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, alphaTest: .4 })); m.userData.free = () => { m.geometry.dispose(); m.material.dispose(); }; if (S) { S.g.add(m); S.actors.push({ dispose: () => { m.removeFromParent(); m.userData.free(); }, root: m, dead: false }); } return m; }
    const p = makeProp(this.world, GOOD[id] || 'scroll'); p.noShadow = true; if (S) S.add(p); return p.root;
  }
  setGoods(list) {
    this.wantGoods = list; if (!this.cur?.on || this.cur.act !== shop) return; const key = list.map(g => g.id).join();
    if (key !== this.goodsKey) { this.clearGoods(); this.goodsKey = key; this.goods = list.map((g, i) => { const t = this.world.iconTexture?.(g.id); let root, free; if (t) { root = this.icon(g.id); free = root.userData.free; root.material.color.setScalar(1.05); } else { const a = makeProp(this.world, GOOD[g.id] || 'scroll'); a.noShadow = true; root = a.root; root.scale.setScalar(1.3); free = () => a.dispose(); } this.world.scene.add(root); return { i, id: g.id, root, free, flat: !!t, y: 0, s: 1 }; }); }
    list.forEach((g, i) => { const q = this.goods[i]; if (!q) return; if (g.sold && !q.sold && this.S && !this.S.dead) { const p = this.goodPos(i), o = this.S.g.position; this.S.fx.burst({ x: p[0] - o.x, y: p[1] - o.y + .3, z: p[2] - o.z + .1 }, 'star', 12, { spread: .5 }); } q.sold = !!g.sold; q.sel = !!g.sel; });
  }
  // 貨架上的圖：量出真正有畫東西的範圍，切掉空白邊，底邊貼著架子、大小剛好放得進一格
  // 讀像素會讓顯示卡停下來等（慢的電腦會卡好幾秒），所以走 toBlob 在背景讀，每種商品只讀一次
  fitGood(q) {
    const im = q.root.material.map.image, W = im?.width, H = im?.height, B = BOX; if (!W || !H) return; const b = B.get(q.id);
    if (b === undefined) { B.set(q.id, null); this.scanBox(im, W, H).catch(() => [0, 0, W, H]).then(r => { if (r) B.set(q.id, r); else setTimeout(() => B.delete(q.id), 120); }); return; } if (!b) return; // 圖還沒載好，等一下再看
    q.fit = true; const [x0, y0, w, h] = b, s = Math.min(1.35 / 32, 1.25 / w, 1.2 / h), g = q.root.geometry, p = g.attributes.position, u = g.attributes.uv, X = w * s / 2, Y = h * s; [[-X, Y, x0, y0], [X, Y, x0 + w, y0], [-X, 0, x0, y0 + h], [X, 0, x0 + w, y0 + h]].forEach(([a, c, d, e], i) => { p.setXYZ(i, a, c, 0); u.setXY(i, d / W, 1 - e / H); }); p.needsUpdate = u.needsUpdate = true; g.computeBoundingSphere();
  }
  async scanBox(im, W, H) {
    let src = im; if (im.toBlob) { const blob = await new Promise(r => im.toBlob(r)); src = await createImageBitmap(blob); }
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const cx = cv.getContext('2d', { willReadFrequently: true }); cx.drawImage(src, 0, 0); src.close?.(); const d = cx.getImageData(0, 0, W, H).data; let x0 = W, x1 = -1, y0 = H, y1 = -1;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (d[(y * W + x) * 4 + 3] > 100) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    return x1 < 0 ? null : [x0, y0, x1 - x0 + 1, y1 - y0 + 1];
  }
  goodPos(i) { const L = this.board.place?.goods || []; return L[i % Math.max(1, L.length)] || [0, -50, 0]; }
  hitGood(ray) { if (!this.goods.length || !this.cur?.on || this.cur.act !== shop) return null; let best = null, bd = 1e9; const v = new THREE.Vector3(); for (const q of this.goods) { if (q.sold) continue; const p = this.goodPos(q.i); v.set(p[0], p[1] + .6, p[2]); const d = ray.ray.distanceToPoint(v); if (d < .86 && d < bd) { bd = d; best = q; } } return best; }
  clearGoods() { this.goods.forEach(q => { q.root.removeFromParent(); q.free(); }); this.goods = []; this.goodsKey = ''; }
  tick(dt, t) { const c = this.cur; if (c?.playing && !c.done && !this.noLimit && performance.now() - c.t0 > (c.act.limit?.(this.S) || LIMIT) * 1000 && !this.S.skipping) this.S.setSkip(true);
    for (const q of this.goods) { const p = this.goodPos(q.i), up = q.sel ? .04 + Math.sin(t * 5) * .02 : this.hov === q.i ? .04 : 0, sc = q.sold ? 0 : q.sel ? 1.13 : this.hov === q.i ? 1.08 : 1; if (q.flat && !q.fit) this.fitGood(q); q.y += (up - q.y) * Math.min(1, dt * 12); q.s += (sc - q.s) * Math.min(1, dt * 12); q.root.visible = q.s > .03 && (!q.flat || !!q.fit); q.root.position.set(p[0], p[1] + q.y, p[2] + .02 + Math.max(0, q.s - 1) * 1.6); q.root.scale.setScalar(Math.max(.01, q.s)); if (q.flat) { q.root.rotation.y = this.world.cam.yaw; q.root.material.color.setScalar(q.sel ? 1.35 + Math.sin(t * 6) * .15 : 1.05); } } }
  // ---------- 收場 ----------
  clearStage() { this.oldS?.dispose(); this.oldS = null; this.clearGoods(); }
  drop() { this.S?.dispose(); this.S = null; this.cur = null; this.clearStage(); }
  leave() { const W = this.world; this.wantGoods = null; const c = this.cur; c.ended = true; this.cur = null;
    if (this.S) { this.oldS?.dispose(); this.oldS = this.S; this.S = null; }
    if (!c.black && !this.oldS) { if (c.fading) W.fadeTo(0, 90); this.leaving = Promise.resolve(); return; } // 還沒真的上台：棋盤根本沒動過，黑幕收掉就好
    // 暗場後再收：中間如果又開了新的事件，就只收舊的舞台
    this.going = true; /* 棋盤還沒回來 */ this.leaving = W.fadeTo(1, 160).then(() => { this.going = false; if (this.cur || this.dead) return; this.clearStage(); this.board.setActive(true); this.board.jump = true; W.fadeTo(0, 260); });
  }
  dispose() { this.dead = true; const had = !!this.cur; this.drop(); this.offs.forEach(f => f()); if (had) { this.board.setActive(true); this.world.fadeTo(0, 10); } }
}
