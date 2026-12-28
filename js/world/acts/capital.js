// 王都的小劇場：騎士選拔賽（騎小馬撞稻草騎士）、收稅官（走不完的稅單）、大神殿的祈禱（跪到天亮）；巷子裡的流氓是戰鬥（battle.js 會來拿下面的 crooks）
import * as THREE from 'three';
import { ease, rand, pick } from './stage.js';
import { BIG, OK, NG, BAD, good, at, enterHeroes, seq, cheer, sit, coinsPop, coinsTo, getItem, hurt } from './common.js';
import { pic } from './forest.js';
import { art, follow, puffs, say, confetti } from './market-art.js';
import { trophy } from './market.js';
import { item as lit } from './volcano.js';
import { CA } from './capital-art.js';

const live = S => S.H.filter(h => !h.gone), TAU = Math.PI * 2, by = (hs, ...t) => hs.filter(h => t.includes(h.tier));
const act = (a, n, alt = 'idle', o) => a.play(a.story ? n : alt, o);
const it = (S, n, h, x, y, z, o) => lit(S, CA(n), h, x, y, z, o);
const homes = (S, x0, gap, zs) => { const n = S.H.length; S.H.forEach((h, i) => { h.home = { x: x0[n - 1] - i * gap[n - 1], z: zs[i % zs.length] }; }); };
const halo = (S, p, size, col, { dur = .8, a = .55 } = {}) => { if (S.skipping) return; const q = pic(S, 'halo', size, p.x, p.y, p.z || 0, { mid0: true }); q.mat.blending = THREE.AdditiveBlending; q.mat.color.set(col); q.m.renderOrder = 6; q.opacity = 0; S.tween(dur, k => { q.opacity = a * Math.min(1, k * 7) * (1 - k) ** .7; q.m.scale.setScalar(.8 + k * .3); }).then(() => q.kill()); };
const pop = (S, o, d = .22) => S.tween(d, k => { o.sx = o.sy = Math.max(.02, k); }, ease.back);

// ==================== 騎士選拔賽 ====================
const RIDE = .56, COAT = ['#ffffff', '#ffd9a8', '#d8d4ee', '#ffc9c0'];
// 小馬跟著騎的人跑：h.gal 跑步、p.on 有沒有人騎
function saddle(S, h, i) {
  const A = [it(S, 'pony0', 1.3, 0, 0, 0), it(S, 'pony1', 1.3, 0, 0, 0)], L = it(S, 'lance', .3, 0, 0, 0, { mid0: true }), p = h.pony = { on: true, dir: 1, tip: 0, aim: .16, root: A[0].root, A, L, height: 1.3, hop: 0, anim: '', x: -20, z: 0, get dead() { return S.dead; } }; A.forEach(o => o.mat.color.set(COAT[(h.i ?? i) % 4]));
  let ph = i * .7; S.loop(dt => { ph += dt * (h.gal ? 15 : 2.2); const r = h.a.root.position; if (p.on) { p.x = r.x; p.z = r.z; } const q = Math.sin(ph), up = h.gal ? Math.abs(q) * .17 : 0; p.hop = (p.jump || 0) + up; const f = h.gal ? (q > 0 ? 1 : 0) : 0; A.forEach((o, k) => { o.opacity = f === k ? 1 : 0; o.root.position.set(p.x + .06 * p.dir, 0, p.z + .1); o.hop = p.hop; o.sx = p.dir; o.sy = h.gal ? 1 : 1 + q * .012; o.rot = (h.gal ? Math.cos(ph) * .09 : 0) * p.dir + p.tip; });
    if (p.on) { h.a.hop = p.hop + p.tip * .5 * p.dir; h.a.rot = (h.gal ? Math.cos(ph) * .05 : 0) + p.tip * .5; L.root.position.set(r.x + .62 * p.dir, r.y + .62 + p.hop, p.z + .2); L.sx = p.dir; L.rot = p.aim * p.dir; } });
  return p;
}
const trot = (S, h, x, z, v) => { h.gal = 1; h.a.play('guard'); return S.go(h.a, x, z, { v, anim: null, end: null }); };
export const knight = {
  mark: 'field', sheets: ['officer', 'guest1', 'guest3', 'villager2', 'kid1'],
  async setup(S) {
    homes(S, [-2.7, -2.1, -1.7, -1.45], [0, 1.75, 1.45, 1.2], [.25, -.75, .95, -.2]); const D = S.dummy = it(S, 'dummy', 2.05, 2.75, 0, 0); D.spin = 0; let sw = 0; S.loop((dt, t) => { if (D.free) return; D.spin = Math.max(0, D.spin - dt * 5.5); sw += dt * D.spin * 1.5; D.sx = D.spin > .1 ? Math.cos(sw) || .05 : 1; D.rot = Math.sin(t * 1.6) * .02 + Math.sin(sw * 2) * .02 * D.spin; });
    const j = S.judge = S.npc('officer', 4.75, .1, 'left'); act(j, 'write', 'idle', { loop: true }); S.cup = art(S, 'cup', .8, 5.45, .02, .5, { k: 1 }); S.fans = [['guest1', -.55], ['kid1', .4], ['villager2', 1.35], ['guest3', 4.15]].map(([id, x], i) => { const a = S.npc(id, x, -2.35 + (i % 2) * .12, 'down'); a.play('happy'); return a; }); S.every(.3, .6, () => { if (S.crash) return; const a = pick(S.fans); S.hop(a, .16, .2, 2); if (!S.phase && Math.random() < .25) S.bubble(a, pick(['note', 'star', 'heart']), .8); });
    S.sfx('gallop'); await Promise.all(S.H.map(async (h, i) => { saddle(S, h, i); h.a.root.position.set(S.offX(-6) - i * .8, RIDE, h.home.z); h.a.face('right'); await S.wait(i * .1); await trot(S, h, h.home.x, h.home.z, 8.5); h.gal = 0; S.tween(.34, k => { h.pony.tip = Math.sin(k * Math.PI) * .3; }).then(() => { h.pony.tip = 0; }); S.fx.burst({ x: h.home.x - .4, y: 0, z: h.home.z }, 'dust', 6); }));
    S.sfx('snort'); S.bubble(live(S)[0].a, 'ex', .7); act(j, 'talk', 'point', { loop: true }); await S.wait(.3); S.every(1, 1.8, () => { if (S.phase) return; const h = pick(live(S)); if (!h || h.gal) return; S.tween(.3, k => { h.pony.jump = Math.sin(k * Math.PI) * .14; }); S.fx.burst({ x: h.pony.x + .9, y: .75, z: h.pony.z + .2 }, 'smoke', 2, { size: .35, vx: 1 }); });
  },
  // 馬在原地刨地，長槍放平
  async roll(S) { S.phase = 1; S.cam({ zoom: .92, x: .1 }, 2); live(S).forEach(h => { h.pony.aim = 0; h.sw = S.every(.16, .3, () => S.fx.burst({ x: h.pony.x - .6, y: 0, z: h.pony.z }, 'dust', 2, { vx: -1.6 })); h.lk = S.loop((dt, t) => { h.pony.tip = Math.sin(t * 13 + h.i) * .045; }); }); },
  async result(S, ev) {
    S.phase = 2; const hs = live(S); hs.forEach(h => { h.sw?.(); h.lk?.(); h.pony.tip = 0; h.pony.aim = 0; }); S.cam({ zoom: .86, x: .3 }, 4); const run = hs.filter(h => h.tier !== 'miss').sort((a, b) => good(a.tier) + (a.tier === BIG) - good(b.tier) - (b.tier === BIG)), gap = run.length > 2 ? .42 : .6;
    by(hs, 'miss').forEach(h => { h.pony.aim = .5; h.a.play('sad'); S.wait(.5).then(() => { S.bubble(h.a, 'dots', 0); S.tween(.3, k => { h.pony.tip = -.09 * k; }); }); });
    S.spot = i => 1.35 - (run.length - 1 - i) * 1.4; S.lastI = run.length - 1; await seq(S, run, gap, (h, i) => KN[h.tier](S, h, i)); if (!hs.some(h => good(h.tier))) { act(S.judge, 'no', 'sad', { loop: true }); S.bubble(S.judge, 'dots', 0); } S.cam({}, 2); await S.wait(.1);
  },
};
// 刺完的人騎回自己的位子，讓下一個人有路可以衝
const park = async (S, h, i) => { if (i >= S.lastI) return; const p = h.pony; p.dir = -1; await trot(S, h, S.spot(i), h.home.z, 8); h.gal = 0; p.dir = 1; h.a.face('right'); };
const KN = {
  // 一槍刺中：稻草騎士轉個不停，評審把獎盃送過來
  async [OK](S, h, i = 0) { const p = h.pony; S.sfx('gallop'); await trot(S, h, 1.3, .1, 10.5); const D = S.dummy; D.spin = 12; S.sfx(['hit', 'plank']); S.stop(.08); S.shake(.18); S.fx.hit({ x: 2.5, y: 1, z: .2 }, 1.9, '#ffd060'); straw(S, 2.65, 1.2, 10); h.gal = 0; await S.tween(.3, k => { p.tip = Math.sin(k * Math.PI) * .34; }); p.tip = 0; act(S.judge, 'nod', 'happy', { loop: true }); await park(S, h, i); S.cup.kill(); p.aim = .9; await trophy(S, h, { x: 4.7, y: 1, z: .1 }); await S.wait(.25); },
  // 連評審一起撂倒：國王跳下來親自頒獎
  async [BIG](S, h) {
    const p = h.pony, D = S.dummy, j = S.judge; S.sfx(['gallop', 'dash']); h.aura = S.fx.ring({ x: h.home.x, y: 0, z: h.home.z }, 2.2, '#ffe08a'); await trot(S, h, 1.3, .1, 13); D.free = true; D.sx = 1; S.sfx(['heavy', 'whoosh']); S.stop(.12); S.shake(.34); S.flash('#fff4c0', .3); S.fx.hit({ x: 2.5, y: 1, z: .2 }, 2.8, '#ffd060'); straw(S, 2.65, 1.2, 26); h.gal = 0; S.tween(.4, k => { p.tip = Math.sin(k * Math.PI) * .42; }).then(() => { p.tip = 0; }); p.aim = .9; j.play('shock'); S.bubble(j, 'ex', .3);
    await S.arc(D, 4.6, .1, { h: .8, d: .26, spin: -1 }); S.sfx('heavy'); S.shake(.2); S.fx.hit(at(j, .9), 1.8, '#ffb060'); S.cup.kill(); S.arc(D, 5.9, -.9, { h: 1.6, d: .5, spin: -1.25 }).then(() => { D.rot = -1.5; }); await S.arc(j, 4.9, .25, { h: 1.3, d: .42, spin: 1, anim: 'fly' }); j.play('sit'); S.dizzy(j); S.fx.burst(at(j), 'dust', 9);
    const K = it(S, 'king', 1.75, 2.75, 0, -2.6); S.sfx('slide_up'); await S.arc(K, 2.75, .2, { h: 2.6, d: .5 }); S.sfx('thud'); S.shake(.2); S.squash(K, .3, .26); S.fx.burst({ x: 2.75, y: 0, z: .3 }, 'dust', 12, { size: 1.3 }); S.loop((dt, t) => { K.hop = Math.abs(Math.sin(t * 6)) * .14; K.rot = Math.sin(t * 6) * .05; }); S.fans.forEach(a => a.play('cheer', { loop: true })); await trophy(S, h, { x: 2.6, y: 1.4, z: .3 }, { size: 1.05, big: true }); await S.wait(.15);
  },
  // 馬在靶子前面突然煞車，人飛出去；馬還轉過身來看
  async [NG](S, h, i = 0) { const p = h.pony, z = h.home.z, a = h.a; S.sfx('gallop'); const X = S.spot(i) - .9; await trot(S, h, X, z, 9.5); h.gal = 0; S.sfx('slide_down'); S.fx.burst({ x: X + .4, y: 0, z }, 'dust', 10, { vx: 1.5 }); S.tween(.36, k => { p.tip = -Math.sin(k * Math.PI) * .42; }).then(() => { p.tip = 0; }); await S.wait(.1); p.on = false; p.L.opacity = 0; a.rot = 0; await S.arc(a, X + 1.15, z + .5, { h: 1.3, d: .44, spin: -1, anim: 'fly' }); a.play('prone'); hurt(S, h); S.sfx('thud'); S.shake(.12); S.squash(a, .3, .2); S.fx.burst(at(a), 'dust', 9); h.dz = S.dizzy(a); S.bubble(p, 'note', 0); p.dir = -1; S.loop((dt, t) => { p.tip = Math.sin(t * 5) * .05; }); await S.wait(.25); },
  // 騎錯方向，衝進觀眾席：小孩騎著馬跑掉了
  async [BAD](S, h) {
    const p = h.pony, a = h.a, F = S.fans, kid = F[1]; S.sfx(['gallop', 'ex']); S.bubble(a, 'ex', .5); h.gal = 1; a.play('panic', { loop: true }); const r = a.root.position, x0 = r.x, z0 = r.z; await S.tween(.62, k => { r.x = x0 + (1.1 - x0) * k + Math.sin(k * Math.PI) * .9; r.z = z0 + (-1.75 - z0) * k * k; }); S.crash = 1; hurt(S, h); S.sfx(['heavy', 'burst']); S.shake(.4); S.stop(.09); puffs(S, { x: 1.2, y: .6, z: -1.3 }, 12, { size: 1.15, spread: .9 }); p.on = false; p.L.opacity = 0; a.rot = 0;
    F.forEach((f, i) => { f.bub?.end(); if (f !== kid) S.arc(f, [-1.7, 0, 3.6, 4.6][i], [-1.5, 0, -1.3, -1.7][i], { h: 1.5 + i * .25, d: .62, spin: i % 2 ? 1 : -1, anim: 'fly' }).then(() => { f.play(i === 3 ? 'sit' : 'down'); S.dizzy(f, 2); S.fx.burst(at(f), 'dust', 5); }); });
    p.dir = 1; const o = { x: 1.1 }; kid.play('cheer', { loop: true }); S.tween(1.5, k => { p.x = o.x + k * 9; p.z = -1.75 + k * .9; kid.root.position.set(p.x, RIDE, p.z - .02); kid.hop = p.hop; }, ease.in); await S.arc(a, 1.15, -.55, { h: 1.9, d: .6, spin: -2, anim: 'fly' }); a.play('down'); S.sfx('thud'); S.shake(.15); S.squash(a, .35, .22); S.fx.burst(at(a), 'dust', 10); h.dz = S.dizzy(a, 4); act(S.judge, 'angry', 'shock', { loop: true }); S.bubble(S.judge, 'anger', 0); await S.wait(.45);
  },
};
const straw = (S, x, y, n) => S.fx.burst({ x, y, z: .2 }, 'petal', n, { col: ['#f0c860', '#ffe08a', '#c8923a'], each: () => ({ cell: 'square', vx: rand(-1, 3.2), vy: rand(1, 4), vz: rand(-.3, .8), g: 5, life: rand(.7, 1.3), s: rand(.1, .26), vr: rand(-9, 9), floor: .05 }) });

// ==================== 收稅官 ====================
const LEN = 9.6; // 稅單有多長（跟畫的比例一樣）
export const taxman = {
  mark: 'stall', sheets: ['officer'],
  async setup(S) {
    homes(S, [-1.7, -1.3, -1, -.8], [0, 1.35, 1.15, 1.05], [-.05, -.4, .1, -.45]); const o = S.off1 = S.npc('officer', 7, .1, 'left'), inH = enterHeroes(S); await S.go(o, 2.5, .1, { v: 6.5, anim: 'walk' }); o.face('left'); act(o, 'read', 'point', { loop: true }); await inH; live(S).forEach(h => h.a.play('idle'));
    // 稅單掉在地上，一路滾過大家腳邊
    const Z = .96, X = 2.1, B = S.bill = it(S, 'strip', LEN * 150 / 1460, X, .17, Z, { floor: true }), R = S.rol = it(S, 'roll', .62, X, .42, Z + .1, { mid0: true }); S.len = 0; B.sx = .001; const show = k => { S.len = k; B.sx = Math.max(.001, k); B.root.position.x = X - LEN * k / 2; R.root.position.x = X - LEN * k; R.rot = k * 24; R.sx = R.sy = 1.15 - k * .5; }; S.showBill = show; S.sfx('slide_down'); const seen = new Set(); await S.tween(.95, k => { show(k); live(S).forEach(h => { if (!seen.has(h) && R.root.position.x < h.home.x + .3) { seen.add(h); h.a.face('left').play('shock'); S.bubble(h.a, 'ex', .6); S.hop(h.a, .2, .2); } }); }, ease.io);
    live(S).forEach(h => { h.a.face('right').play('idle'); }); act(o, 'inspect', 'happy', { loop: true }); S.every(1, 1.7, () => { if (S.phase) return; const h = pick(live(S)); if (h) S.bubble(h.a, pick(['sweat', 'dots', 'q']), 1); });
  },
  // 蓋章蓋章蓋章：每一下大家都抖一下
  async roll(S) { S.phase = 1; S.cam({ zoom: .92 }, 2); act(S.off1, 'stamp', 'attack', { loop: true }); live(S).forEach(h => h.a.face('right').play('guard')); S.st = S.every(.42, .46, () => { S.sfx('plank', { vol: .7 }); S.shake(.05); const n = pic(S, 'halo', .5, 2.1, .7, .3, { mid0: true }); n.mat.color.set('#ff8a70'); S.tween(.2, k => { n.opacity = .5 * (1 - k); }).then(() => n.kill()); live(S).forEach(h => S.hop(h.a, .07, .12)); }); },
  async result(S) {
    S.phase = 2; S.st?.(); const hs = live(S), o = S.off1; act(o, 'inspect', 'idle', { loop: true }); S.cam({ zoom: .86 }, 5); const bigs = by(hs, BIG), lost = by(hs, NG, BAD); await seq(S, hs, hs.length > 2 ? .34 : .5, (h, i) => TX[h.tier]?.(S, h, i));
    if (bigs.length) { o.play('kneel'); S.bubble(o, 'sweat', 0); S.loop((dt, t) => { o.rot = Math.max(0, Math.sin(t * 6)) * .26; }); } else if (lost.length) { act(o, 'laugh', 'cheer', { loop: true }); const b = it(S, 'bag', .95, 3.35, 0, .35); pop(S, b); S.sfx('coin'); S.every(.4, .7, () => S.fx.burst({ x: 3.35, y: .9, z: .5 }, 'star', 1, { spread: .3 })); } else { o.play('sad'); S.bubble(o, 'dots', 0); }
    S.cam({}, 2); await S.wait(.15);
  },
};
const TX = {
  // 拿放大鏡找到錯：紅圈一圈，收稅官倒退錢
  async [BIG](S, h) {
    const a = h.a, o = S.off1, x = h.home.x + .95; a.play('point'); const g = it(S, 'lens', .95, x - .9, .75, .98, { mid0: true, lit: false }); S.sfx('whoosh'); await S.tween(.3, k => { g.root.position.x = x - .9 + k * 1.1; g.hop = Math.sin(k * 6) * .06; }, ease.out); const m = it(S, 'mark', .8, x + .1, .19, .96, { floor: true }); S.sfx(['ex', 'good']); S.bubble(a, 'idea', .8); await pop(S, m, .2); o.play('shock'); S.bubble(o, 'ex', .5); S.stop(.06); S.fx.ring({ x: x + .1, y: 0, z: .92 }, 1.8, '#ff7060'); S.hop(o, .3, .24); await S.wait(.2); S.tween(.25, k => { g.opacity = 1 - k; });
    const b = it(S, 'bag', 1.2, 2.3, 0, .3); S.sfx('fly'); await S.arc(b, h.home.x + .85, h.home.z + .4, { h: 1.9, d: .46, spin: -1 }); S.sfx(['thud', 'coins']); S.shake(.12); S.squash(b, .3, .22); coinsPop(S, { x: h.home.x + .85, y: .9, z: h.home.z + .5 }, 14); halo(S, at(a, 1), 3, '#ffe28a'); cheer(S, h, { big: true }); S.every(.5, .9, () => S.fx.burst({ x: b.root.position.x, y: 1, z: b.root.position.z }, 'star', 1, { spread: .3 }));
  },
  // 講到他點頭：蓋一張「不用繳」
  async [OK](S, h) { const a = h.a, o = S.off1; act(a, 'point', 'point'); const s = say(S, a, 0); S.sfx('cheer_small'); act(o, 'think', 'idle', { loop: true }); S.bubble(o, 'q', .4); await S.wait(.42); act(o, 'nod', 'happy', { loop: true }); s.end(); const p = it(S, 'yes', .85, 2.3, .9, .3, { mid0: true }); await S.tween(.34, k => { const q = a.root.position; p.root.position.set(2.3 + (q.x - 2.3) * k, .9 + (q.y + a.height + .42 - .9) * k + Math.sin(k * Math.PI) * .7, .3 + (q.z + .1 - .3) * k); p.rot = -k * TAU; }); p.rot = 0; S.sfx(['item', 'good']); halo(S, at(a, a.height + .4), 2.2, '#b8f0b0'); S.loop((dt, t) => { const q = a.root.position; p.root.position.set(q.x, q.y + a.hop + a.height + .42, q.z + .1); p.rot = Math.sin(t * 5) * .08; }); cheer(S, h); a.face('down'); await S.wait(.15); },
  // 乖乖繳：錢一枚一枚飛走，翻開口袋只剩一隻蛾
  async [NG](S, h) { await pay(S, h, 5); const a = h.a; a.play('sad'); const m = art(S, 'moth', .34, 0, -9, 0, { mid0: true, order: 9 }); let t0 = 0; follow(S, m, (q, t, g, dt) => { t0 += dt; const p = a.root.position; q.set(p.x + .4 + Math.sin(t0 * 2.6) * .3, p.y + .7 + Math.min(1.2, t0 * .8) + Math.sin(t0 * 7) * .06, p.z + .16); g.scale.x = .35 + Math.abs(Math.sin(t0 * 17)) * .75; }); S.bubble(a, 'dots', 0, { dx: -.25 }); await S.wait(.3); },
  // 遲交費：再來一捲，把人從頭到腳捲起來
  async [BAD](S, h) {
    const a = h.a, o = S.off1; await pay(S, h, 8); act(o, 'angry', 'attack', { loop: true }); S.bubble(o, 'anger', .7); const r = it(S, 'roll', .7, 2.3, 1.2, .3, { mid0: true }); S.sfx('fly'); await S.arc(r, h.home.x, h.home.z + .1, { h: 1.3, d: .36, spin: 3, y: .9 }); r.kill(); S.sfx(['whoosh', 'slide_up']); a.play('shock', { loop: true }); const w = it(S, 'wrap', 1.32, 0, -9, 0); let u = 0; S.loop((dt, t) => { const p = a.root.position; w.root.position.set(p.x, p.y + a.hop + .06, p.z + .13); w.sy = Math.max(.02, u); w.sx = u < 1 ? Math.cos(t * 20) * .5 + .7 : 1; w.rot = a.rot; }); await S.tween(.46, k => { u = k; a.sx = Math.cos(k * TAU * 2); }); a.sx = 1; u = 1; S.fx.burst(at(a), 'dust', 6); h.dz = S.dizzy(a); S.loop((dt, t) => { a.rot = Math.sin(t * 3 + h.i) * .13; a.hop = Math.abs(Math.sin(t * 5 + h.i)) * .08; }); await S.wait(.2);
  },
};
async function pay(S, h, n) { const a = h.a, o = S.off1; a.play('give'); act(o, 'laugh', 'give', { loop: true }); S.sfx('coins'); for (let i = 0; i < n; i++) S.wait(i * .045).then(() => S.fx.burst(at(a, .7), 'coin', 1, { to: at(o, .8), floor: null, over: .05, size: .95 })); await S.wait(.24); hurt(S, h); await S.wait(.16); }

// ==================== 大神殿的祈禱 ====================
export const prayer = {
  mark: 'barn', sheets: ['priest'],
  async setup(S) {
    homes(S, [-1.3, -.8, -.45, -.2], [0, 1.5, 1.3, 1.15], [.1, -.35, .4, -.2]); const P = S.pr1 = S.npc('priest', 2.75, -.25, 'left'); act(P, 'bless', 'happy', { loop: true });
    // 夜色：蓋在前面的一層深藍；月亮從左邊走到右邊
    const N = S.own(new THREE.Mesh(new THREE.PlaneGeometry(60, 34), new THREE.MeshBasicMaterial({ color: '#141c5c', transparent: true, opacity: 0, depthTest: false, depthWrite: false, fog: false }))); N.position.set(0, 2, 3.2); N.renderOrder = 5; S.night = 0; let n = 0; S.loop(dt => { n += (S.night - n) * Math.min(1, dt * 4); N.material.opacity = n; N.visible = n > .01; });
    S.candles = [-3.9, -2.4, 1.2, 4.1].map((x, i) => { const c = it(S, 'candle', .62, x, 0, 1.15 + (i % 2) * .15), f = it(S, 'flame', .34, x, .72, 1.17 + (i % 2) * .15, { mid0: true, lit: false }), g = pic(S, 'halo', 1.7, x, .75, 1.2, { mid0: true }); g.mat.blending = THREE.AdditiveBlending; g.mat.color.set('#ffb050'); g.m.renderOrder = 6; c.on = 1; f.m.renderOrder = 7; S.loop((dt, t) => { f.sy = 1 + Math.sin(t * 13 + i * 2) * .12; f.rot = Math.sin(t * 7 + i) * .09; f.opacity = c.on; g.opacity = c.on * (.2 + n * .7 + Math.sin(t * 11 + i) * .03); }); return c; });
    await enterHeroes(S, { v: 6 }); act(P, 'bell', 'cheer', { loop: true }); S.sfx('sparkle'); S.fx.ring({ x: 2.25, y: 1.5, z: -2.2 }, 3, '#ffe9a0', { ground: false }); await S.wait(.2); live(S).forEach((h, i) => S.wait(i * .07).then(() => { h.a.face('right').play('kneel'); S.squash(h.a, .14, .2); })); await S.wait(.4); act(P, 'pray', 'idle', { loop: true });
    S.night = .3; S.every(1.6, 2.6, () => { if (S.phase) return; const h = pick(live(S)); if (h) S.bubble(h.a, pick(['dots', 'note', 'q']), .9); }); S.every(.25, .5, () => S.night > .1 && S.fx.burst({ x: rand(-6, 6), y: rand(2.2, 4.2), z: -1.8 }, 'star', 1, { spread: .1, pow: .1, size: .55 }));
  },
  async roll(S) { S.phase = 1; S.night = .5; S.cam({ zoom: .93 }, 2); S.sfx('charge', { vol: .4 }); const m = S.moon = pic(S, 'moon', 1.15, -6, 1, -1.4, { mid0: true, k: 1 }); m.m.renderOrder = 7; let u = 0; S.loop(dt => { u = Math.min(1.15, u + dt * .55); m.m.position.set(-5.2 + u * 9.2, 2.1 + Math.sin(Math.min(1, u) * Math.PI) * 1.25, -1.4); m.opacity = S.day ? 0 : Math.min(1, u * 6); }); live(S).forEach(h => { h.a.play('kneel'); h.sw = S.loop((dt, t) => { h.a.rot = Math.sin(t * 2.2 + h.i * 1.4) * .05; }); }); },
  async result(S) {
    S.phase = 2; const hs = live(S), P = S.pr1, bigs = by(hs, BIG), bad = by(hs, BAD); S.cam({ zoom: .87, x: .1 }, 4); by(hs, NG, BAD).forEach(h => { h.sw?.(); });
    // 天亮了：太陽神的臉從鐘後面升起來
    const sun = S.sun = [it(S, 'sun0', 1.9, 1.25, 1.4, -1.1, { mid0: true, lit: false }), it(S, 'sun1', 1.9, 1.25, 1.4, -1.1, { mid0: true, lit: false })]; sun[1].opacity = 0; S.wink = 0; S.tween(.55, k => { S.sunY = 1.2 + k * 2.05; }, ease.back); S.loop((dt, t) => sun.forEach((o, i) => { o.root.position.set(1.25, S.sunY ?? 1.2, -1.1); o.opacity = (S.wink > 0) === !!i ? 1 : 0; o.rot = Math.sin(t * 1.5) * .06; })); S.day = 1; S.night = bad.length ? .16 : 0; S.sfx('sparkle'); halo(S, { x: 1.25, y: 3.1, z: -1.2 }, 6, '#ffe09a', { dur: 1.4 });
    await S.wait(.2); await seq(S, hs, hs.length > 2 ? .28 : .45, (h, i) => PY[h.tier]?.(S, h, i)); if (!bigs.length && !bad.length) act(P, by(hs, NG).length ? 'doze' : 'bless', 'happy', { loop: true }); S.night = 0; S.cam({}, 2); await S.wait(.15);
  },
};
const nap = (S, h, size) => { const b = it(S, 'snot', .6, 0, -9, 0, { mid0: true, lit: false }); b.m.renderOrder = 9; b.k = 0; let off = S.loop((dt, t) => { if (b.gone) return; const p = h.a.root.position, d = h.a.anim === 'down' || h.a.anim === 'prone', s = size * b.k * (.72 + .28 * Math.sin(t * 4 + h.i)); b.sx = b.sy = Math.max(.02, s); b.root.position.set(p.x + (d ? .1 : .3) + s * .24, p.y + (d ? .5 : .82) + s * .22, p.z + .3); }); b.end = () => { b.gone = true; off(); b.kill(); }; S.tween(.4, k => { b.k = k; }); return b; };
const PY = {
  // 神像眨了一下眼睛：金光灑下來，祭司送聖水
  async [BIG](S, h) { const a = h.a, P = S.pr1; h.sw?.(); a.rot = 0; S.wink = 1; S.sfx(['sparkle', 'great']); S.fx.burst({ x: 1.65, y: 3.35, z: -.8 }, 'star', 9, { spread: .3 }); S.fx.quad('beam', { x: a.root.position.x, y: 4, z: a.root.position.z - .1 }, 1.9, 8, 1.6, { col: '#ffe9a0', core: '#ffeeb8', k: .16, kc: .22, G: 40 }); halo(S, at(a, .9), 3, '#ffe28a', { dur: 1.3, a: .4 }); a.face('down').play('happy'); await S.tween(.45, k => { a.hop = k * .55; }, ease.out); act(P, 'wake', 'shock'); S.bubble(P, 'ex', .5); await S.wait(.18); P.play('give'); S.tween(.3, k => { a.hop = .55 * (1 - k); }); await getItem(S, h, 'pot_white', { x: 2.4, y: .9, z: .1 }); S.wink = 0; confetti(S, 24, a.root.position.x); cheer(S, h, { big: true }); act(P, 'bless', 'cheer', { loop: true }); },
  // 神清氣爽：站起來伸個懶腰
  async [OK](S, h) { const a = h.a; h.sw?.(); a.rot = 0; a.face('down').play('happy'); S.sfx('good'); await S.tween(.3, k => { a.sy = 1 + Math.sin(k * Math.PI) * .16; a.sx = 1 - Math.sin(k * Math.PI) * .08; }); a.sx = a.sy = 1; halo(S, at(a, .9), 2.6, '#c8f0ff'); S.fx.ring(at(a), 1.8, '#a8e4ff'); S.fx.burst(at(a, 1.1), 'star', 9, { spread: .7, col: ['#ffffff', '#a8e4ff', '#fff0a0'] }); cheer(S, h); await S.wait(.1); },
  // 跪著跪著就睡著了：泡泡越吹越大，歪倒，啵
  async [NG](S, h) { const a = h.a, b = nap(S, h, 1.05); a.play('kneel'); await S.tween(.55, k => { a.rot = -Math.sin(k * 7) * .1 - k * .16; }); a.rot = 0; a.play('down'); hurt(S, h); S.sfx('thud'); S.squash(a, .3, .2); S.fx.burst(at(a), 'dust', 6); S.bubble(a, 'dots', 0); void b; await S.wait(.25); },
  // 打呼打到蠟燭都熄了：香油錢箱自己走過來張嘴要錢
  async [BAD](S, h) {
    const a = h.a, P = S.pr1; a.play('down'); S.sfx('thud'); const b = nap(S, h, 2.3), snore = async () => { S.sfx('snort'); S.shake(.16); puffs(S, { x: a.root.position.x + .7, y: .7, z: a.root.position.z + .2 }, 6, { size: .6, spread: .3, vx: 2.6 }); S.fx.ring({ x: a.root.position.x + .4, y: .7, z: a.root.position.z + .2 }, 2.6, '#ffffff', { ground: false }); await S.tween(.26, k => { P.rot = -Math.sin(k * Math.PI) * .2; S.sun.forEach(o => { o.sx = 1 + Math.sin(k * 18) * .05; }); }); P.rot = 0; }; await S.wait(.28); act(P, 'angry', 'shock', { loop: true }); await snore(); S.candles.forEach(c => { if (c.on) { c.on = 0; S.fx.burst({ x: c.root.position.x, y: .8, z: c.root.position.z }, 'smoke', 3, { size: .5, col: '#c8c8d8' }); } }); S.bubble(P, 'anger', 0); await snore();
    b.end(); S.sfx('pop'); S.fx.burst(at(a, .8, .6), 'water', 10); a.face('right').play('sit'); S.bubble(a, 'ex', .5); const x = h.home.x + 1.05, B = it(S, 'alms', .95, 3.6, 0, h.home.z + .45); for (let i = 0; i < 2; i++) { S.sfx('hop'); await S.arc(B, 3.6 + (x - 3.6) * (i + 1) / 2, h.home.z + .45, { h: .5, d: .2 }); S.squash(B, .25, .14); } B.rot = 0; hurt(S, h); a.play('give'); S.sfx('coins'); for (let i = 0; i < 5; i++) S.wait(i * .05).then(() => S.fx.burst(at(a, .7), 'coin', 1, { to: { x, y: .55, z: h.home.z + .5 }, floor: null, over: .05 })); await S.wait(.36); S.loop((dt, t) => { B.sy = 1 + Math.abs(Math.sin(t * 7)) * .1; }); a.play('sad'); S.bubble(a, 'sweat', 0);
  },
};

// ==================== 巷子裡的流氓（戰鬥） ====================
export const crooks = {
  pos: [[2.1, .15], [3.5, -.45]],
  pre(S) { const W = S.wash = it(S, 'wash', 2.35, 2.85, 0, .55); let w = 0; S.loop((dt, t) => { if (!W.free) W.rot = Math.sin(t * 1.3) * .006; }); void w; },
  // 躲在曬著的床單後面，一腳踢開跳出來
  async enter(S, a) { const i = S.foes.indexOf(a), W = S.wash, { x, z } = a.home; a.root.position.set(x, 0, z); a.opacity = 0; if (i) { while (!S.kicked && !S.dead) await S.wait(.03); } else { await S.wait(.25); S.H.forEach(h => { h.a.play('idle'); S.bubble(h.a, 'q', .4); }); await S.tween(.3, k => { W.sx = 1 + Math.sin(k * 40) * .02; W.rot = Math.sin(k * 34) * .02; }); W.free = true; S.kicked = 1; S.sfx(['whoosh', 'plank']); S.shake(.18); S.tween(.34, k => { W.sy = Math.max(.02, 1 - k); W.root.position.z = .55 + k * .5; }, ease.in).then(() => { W.kill(); puffs(S, { x: 2.8, y: .1, z: .9 }, 9, { size: .7, spread: 1.4, up: .3 }); S.sfx('thud'); }); }
    a.opacity = 1; a.face('left').play('attack'); S.sfx('growl'); await S.arc(a, x - .15, z, { h: .9, d: .3, anim: 'jump' }); a.play('attack'); S.fx.burst(at(a), 'dust', 8); await S.wait(.18); a.play('idle'); if (!i) S.H.forEach(h => h.a.play('guard')); },
  async win(S, big) {
    const F = S.foes, X = a => a.root.position; if (!big) { S.sfx(['ex', 'run']); F.forEach((a, i) => { S.bubble(a, 'ex', .3); a.play('shock'); if (i) return; const b = it(S, 'boxers', .55, X(a).x, 3, .1, { mid0: true }); let u = 0; S.tween(.26, k => { u = k; }, ease.in); S.loop((dt, t) => { const p = X(a); b.root.position.set(p.x, p.y + a.hop + a.height - .1 + (1 - u) * 1.6, p.z + .1); b.rot = Math.sin(t * 12) * .12; b.opacity = a.opacity; }); }); await S.wait(.34); F.forEach((a, i) => S.wait(i * .08).then(async () => { a.face('right'); S.bubble(a, 'sweat', .8); await S.go(a, 9 + i, X(a).z, { v: 7.5, anim: 'panic', end: null }); a.opacity = 0; })); coinsPop(S, { x: 1.9, y: .5, z: .2 }, 9); await S.wait(.55); return; }
    // 兩個疊在一起，衛兵過來敬禮、發獎金
    await Promise.all(F.map((a, i) => S.arc(a, 3.35 + i * .1, .05 - i * .05, { h: 1.6 + i * .7, d: .42 + i * .16, spin: i ? -2 : 2, y: i * .42, anim: 'fly' }).then(() => { a.play('down'); if (i) a.noShadow = true; S.sfx('thud'); S.shake(.14); S.fx.burst(at(a), 'dust', 9); S.squash(a, .3, .2); }))); S.dizzy(F[1], 4); const g = S.npc('officer', 6.5, .75, 'left'); await S.go(g, 2.05, .75, { v: 9, anim: 'walk', end: null }); g.face('left'); act(g, 'salute', 'cheer'); S.sfx('good'); const h = S.H.find(q => !q.gone && good(q.tier)) || S.H[0], b = it(S, 'bag', 1.05, 1.9, 0, .8); await S.arc(b, h.home.x + .95, .7, { h: 1.2, d: .34, spin: -1 }); S.sfx(['thud', 'coins']); S.squash(b, .3, .2); coinsPop(S, { x: h.home.x + .95, y: .8, z: .8 }, 14); await S.wait(.15);
  },
  // 來回劃三趟：衣服碎片滿天飛；大失敗連衣服都被搶走，只能套個木桶
  async lose(S, bad, hs) {
    const F = S.foes, L = Math.min(...hs.map(h => h.home.x)) - 1.3, R = 1.3; S.sfx('growl'); F.forEach(a => a.play('attack')); hs.forEach(h => h.a.play('shock')); await S.wait(.2);
    for (let n = 0; n < (bad ? 3 : 2); n++) { S.sfx(['dash', 'whoosh']); const to = n % 2 ? R : L; F.forEach((a, i) => S.go(a, to + i * .4, (i ? -.55 : .5) * (n % 2 ? -1 : 1), { d: .2, anim: 'run', end: null })); await S.wait(.07); hs.forEach((h, i) => S.wait(i * .03).then(() => { S.fx.slash(at(h.a, .8, .1), { size: 1.7, col: '#ffffff', core: '#ffffff', style: pick(['up', 'thin', 'down']), dir: n % 2 ? -1 : 1, dur: .18 }); if (n === (bad ? 1 : 0)) hurt(S, h); shred(S, h, bad ? 9 : 5); S.shakeA(h.a, .06, .14); })); await S.wait(.16); }
    if (bad) { S.sfx('smoke'); hs.forEach(h => puffs(S, at(h.a, .5), 7, { size: .85, spread: .5 })); await S.wait(.14); hs.forEach((h, i) => { const a = h.a, t = it(S, 'tub', 1.02, 0, -9, 0); a.face('down').play('shock'); S.loop((dt, q) => { const p = a.root.position; t.root.position.set(p.x, p.y + a.hop + .12, p.z + .13); t.rot = Math.sin(q * 4 + i) * .04; }); S.squash(t, .3, .24); S.every(.7, 1.2, () => S.hop(a, .07, .16, 2)); S.bubble(a, i % 2 ? 'dots' : 'sweat', 0); }); S.sfx('pop'); }
    else hs.forEach((h, i) => { i % 2 ? sit(S, h) : (h.a.play('sad'), S.bubble(h.a, 'sweat', 0)); });
    await Promise.all(F.map((a, i) => S.go(a, a.home.x + (bad ? .4 : 0), a.home.z, { v: 9, end: null }))); F.forEach((a, i) => { a.face('left').play('cheer', { loop: true }); if (bad) { const s = it(S, i ? 'boxers' : 'swag', i ? .55 : 1, 0, -9, 0, { mid0: true }); S.loop((dt, t) => { const p = a.root.position; s.root.position.set(p.x + (i ? 0 : .5), p.y + a.hop + (i ? a.height + .22 : .95), p.z + (i ? .1 : -.1)); s.rot = Math.sin(t * 7) * (i ? .2 : .06); }); } }); S.sfx('cheer_small'); await S.wait(.3);
  },
};
const shred = (S, h, n) => S.fx.burst(at(h.a, .7), 'petal', n, { col: ['#5a78c8', '#f6efe6', '#c86a5a', '#e8c070'], each: () => ({ cell: 'square', vx: rand(-2.4, 2.4), vy: rand(1, 3.4), vz: rand(-.2, .8), g: 3.2, life: rand(.8, 1.6), s: rand(.14, .3), vr: rand(-8, 8), sway: .5, floor: .05 }) });
void coinsTo; void cheer;
