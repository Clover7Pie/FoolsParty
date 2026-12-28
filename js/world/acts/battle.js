// 戰鬥：隊伍在左、敵人在右，照《歧路旅人》的側面站法
import * as THREE from 'three';
import { ease, rand, pick, puddle } from './stage.js';
import { BIG, OK, BAD, good, at, mid, enterHeroes, all, seq, cheer, faceplant, launch, sit, coinsPop, coinsTo, strike, jobCol, sweat, getItem, pile, hurt } from './common.js';
import { pic } from './forest.js';
import { salam } from './volcano.js';
import { gang } from './market.js';
import { crooks } from './capital.js';
import { tied } from './port.js';

// 每種敵人：ids 上場的是誰、怎麼進場、怎麼攻擊、贏了和輸了的演法
const FOES = {
  boar: { ids: ['boar'], enter: 'charge', win: 'parade', lose: 'ram', dust: true },
  scout: { ids: ['scout'], enter: 'drop', win: 'letter', lose: 'steal', scale: 1.06 },
  wisp: { ids: ['wisp', 'wisp', 'wisp'], enter: 'mist', win: 'fade', lose: 'bite', worst: 'chase', ghost: .82 },
  slime: { ids: ['slime'], enter: 'plop', win: 'splat', lose: 'swallow' },
  goblins: { ids: gang.ids, pos: gang.pos, enter: 'gang', win: 'gang', lose: 'gang' },
  salamander: { ids: ['salamander'], enter: 'lava', win: 'lava', lose: 'scorch' },
  thugs: { ids: ['thug1', 'thug2'], pos: crooks.pos, pre: crooks.pre, enter: 'alley', win: 'alley', lose: 'alley' },
  pirates: { ids: ['pirate1', 'pirate2'], enter: 'charge', win: 'flee', lose: 'mob', worst: 'mast', chest: true },
  whelp: { ids: ['whelp'], enter: 'fly', win: 'flyaway', lose: 'breath' },
};
const FP = [[2.2, .05], [3.3, -.7], [3.65, .6]], FW = [[1.6, .5], [3.05, -1.15], [4.5, .15]]; // FW：身體寬的動物站開一點，三隻都要看得到臉
export const foeSheets = id => FOES[id]?.ids || ['scout'];

export const battle = {
  mark: 'battle',
  async setup(S, ev) {
    const F = S.F = FOES[ev.defId] || FOES.scout; S.foes = F.ids.map((id, i) => { const [x, z] = F.ids.length === 1 ? [2.7, 0] : (F.pos || (F.ghost ? FW : FP))[i]; const a = S.mon(id, 7 + i, z, 'left'); a.home = { x, z }; if (F.ghost) a.opacity = F.ghost; if (F.scale) a.root.scale.setScalar(F.scale); return a; });
    S.foe = S.foes[0]; F.pre?.(S); S.cam({ zoom: 1.06 }); const inH = enterHeroes(S, { pose: 'guard' });
    await S.wait(.32); await Promise.all(S.foes.map((a, i) => S.wait(i * .12).then(() => entrance(S, a, F.enter)))); await inH;
    S.H.forEach((h, i) => S.wait(i * .05).then(() => S.bubble(h.a, 'ex', .7))); S.cam({}, 3);
    // 等大家選藥水的時候：敵人挑釁、主角小跳步
    S.every(1.6, 3, () => { if (S.phase) return; const a = pick(S.foes); taunt(S, a); });
    S.every(1.2, 2.4, () => { if (S.phase) return; const h = pick(S.H); if (!h.gone && h.a.anim === 'guard') S.hop(h.a, .1, .2, 2); });
  },
  async roll(S) { // 丟骰的時候：蓄力對峙
    S.phase = 'roll'; S.cam({ zoom: .93, y: -.05 }, 2); all(S, h => { h.a.face('right').play('guard'); const c = jobCol(h)[0]; h.aura = S.fx.circle(at(h.a), 1.5, c, { loop: true, spin: .5 }); h.auraOff = S.every(.12, .25, () => S.fx.burst(at(h.a), 'up', 1, { col: c })); });
    S.foes.forEach(a => { a.play(a.has('cast') ? 'cast' : 'guard', { loop: true }); a.trem = S.loop((dt, t) => { a.pivot.position.x = Math.sin(t * 40) * .015; }); });
  },
  async result(S, ev) {
    const g = ev.groupTier, F = S.F; S.phase = 'end'; S.H.forEach(h => { h.aura?.stop(); h.auraOff?.(); }); S.foes.forEach(a => { a.trem?.(); a.pivot.position.x = 0; a.play('idle'); });
    if (good(g)) await win(S, F, g === BIG); else await lose(S, F, g === BAD);
  },
};
async function entrance(S, a, how) {
  const { x, z } = a.home;
  if (how === 'charge') { S.sfx(a.id === 'boar' ? 'gallop' : 'run'); a.root.position.set(S.offX(6), 0, z); await S.go(a, x + .5, z, { v: 12, end: null }); a.play('run'); S.fx.burst(at(a, 0, -.6), 'dust', 14, { size: 1.5 }); S.shake(.12); await S.go(a, x, z, { d: .22, anim: null, e: ease.out }); a.play('attack'); S.sfx('snort'); await S.hop(a, .2, .24); a.play('idle'); }
  else if (how === 'drop') { a.root.position.set(x, 0, z); a.hop = 5; a.play('fly'); await S.tween(.34, k => { a.hop = 5 * (1 - k); }, ease.in); a.hop = 0; a.play('idle'); S.fx.burst(at(a), 'dust', 14, { size: 1.4 }); S.fx.ring(at(a), 2.6, '#c08aff'); S.shake(.16); S.sfx('thud'); S.squash(a, .3); await S.wait(.12); taunt(S, a); await S.wait(.3); }
  else if (how === 'mist') { S.sfx('ghost'); a.root.position.set(x, 0, z); const o = a.opacity; a.opacity = .02; S.fx.burst(at(a, .2), 'smoke', 14, { col: ['#b8d8ff', '#8cb0f0'], size: 1.3 }); await S.tween(.5, k => { a.opacity = .02 + (o - .02) * k; }); }
  else if (how === 'lava') await salam.enter(S, a);
  else if (how === 'gang') await gang.enter(S, a);
  else if (how === 'alley') await crooks.enter(S, a);
  else if (how === 'plop') { a.root.position.set(x, 0, z); a.hop = 4; await S.tween(.36, k => { a.hop = 4 * (1 - k); }, ease.in); S.shake(.18); S.sfx('slime'); S.squash(a, .5, .35); S.fx.burst(at(a), 'mud', 16, { col: ['#5ccc6c', '#a4f088', '#2a9858'] }); await S.wait(.3); }
  else { const X = S.offX(6); a.root.position.set(X, 0, z); a.play('fly'); a.hop = 2.4; a.face('left'); await S.tween(.7, k => { a.root.position.x = X + (x - X) * k; a.hop = 2.4 * (1 - k * k); }, ease.out); a.play('idle'); S.fx.burst(at(a), 'dust', 10); }
}
function taunt(S, a) { if (a.id === 'boar') { if (Math.random() < .45) S.sfx('snort', { vol: .4 }); a.play('cast', { loop: false }); S.hop(a, .06, .14, 3); S.fx.burst(at(a, 0, .5), 'dust', 4, { vx: 1.5 }); S.fx.burst(at(a, .75, -.8), 'smoke', 3, { size: .5, vx: -1 }); } else if (a.id === 'slime') S.squash(a, .3, .5); else { a.play(a.has('cheer') ? 'cheer' : 'attack', { loop: false }); S.hop(a, .14, .2, 2); if (Math.random() < .5) S.bubble(a, 'note', .8); } }
// 敵人被打中
function reactor(S, a) {
  let push = 0; return (p, c, last) => { if (a.dead) return; a.flash('#ffffff', 90); a.play('hurt', { loop: true }); S.fx.hit(mid(a), p > 1 ? 2.1 : p < 1 ? .9 : 1.6, c, { n: p > 1 ? 24 : p < 1 ? 5 : 14 }); if (p >= 1) { S.stop(p > 1 ? .13 : .06); S.shake(p > 1 ? .3 : .13); S.sfx(p > 1 ? 'heavy' : 'hit'); push += .16; S.tween(.12, k => { a.root.position.x = a.home.x + push + Math.sin(k * Math.PI) * .22; }); } if (last) S.flash(c, .22); };
}
async function win(S, F, big) {
  const hs = S.H.filter(h => !h.gone), a = S.foe, hits = S.foes.map(f => reactor(S, f)); const order = hs.slice().sort((x, y) => (good(x.tier) ? 1 : 0) - (good(y.tier) ? 1 : 0) || (x.tier === BIG ? 1 : 0) - (y.tier === BIG ? 1 : 0)), last = order[order.length - 1];
  S.cam({ zoom: .9, x: .35 }, 6);
  const gap = order.length > 3 ? .2 : order.length > 2 ? .26 : .36; const rest = seq(S, order.slice(0, -1), gap, (h, i) => strike(S, h, S.foes[i % S.foes.length], hits[i % S.foes.length], { miss: !good(h.tier) })); await Promise.race([rest, S.wait(order.length > 1 ? gap * (order.length - 2) + .52 : .01)]);
  // 最後一擊：前面的人快收招時就出手
  const far = !['warrior', 'knight', 'rogue'].includes(last.job); // 站在後面出招的人也要拍到
  if (big) { S.cam(far ? { zoom: .86, x: -.1, yaw: .06 } : { zoom: .7, x: .7, yaw: .1 }, 7); S.fx.burst(at(last.a), 'up', 12, { col: jobCol(last)[0] }); S.fx.ring(at(last.a), 2, jobCol(last)[0], { dur: .3 }); await S.wait(.08); } else S.cam(far ? { zoom: .92 } : { zoom: .82, x: .5 }, 7);
  let once = false; await strike(S, last, a, (p, c) => { hits[0](p, c, p >= 1 && big); S.foes.slice(1).forEach((f, i) => p >= 1 && hits[i + 1](1, c)); if (p >= 1 && !once) { once = true; if (big) { S.cam({ zoom: .74, x: .8 }, 9); S.slow(.25, 300); S.fx.ring(mid(a), 4, c, { ground: false, dur: .5 }); S.fx.slash(mid(a), { size: 3.6, col: c, core: '#ffffff', style: 'wide', dur: .3 }); } } }, { power: big ? 2 : 1 });
  S.cam({ zoom: 1 }, 4); await (WIN[F.win] || WIN.flee)(S, big, hs);
  hs.forEach(h => { if (h.dz) { h.dz(); h.dz = null; } }); hs.forEach((h, i) => { if (!h.busy) cheer(S, h, { big, d: i * .06 }); });
}
const fleeOne = async (S, a, i = 0, d = .8) => { S.bubble(a, 'sweat', .8); a.face('right'); S.hop(a, .3, .2); await S.wait(.16 + i * .06); S.go(a, 8 + i, a.root.position.z, { v: 7.5, anim: a.has('panic') ? 'panic' : 'run', end: null }); await S.wait(d); };
const WIN = {
  alley: crooks.win, // 流氓：頂著內褲逃跑；大成功疊成一堆，衛兵來發獎金
  gang: gang.win, // 哥布林：丟下棍子和贓物，一哄而散
  lava: salam.win, // 火蜥蜴：打回岩漿裡，或自己游走
  async flee(S, big, hs) { await Promise.all(S.foes.map((a, i) => fleeOne(S, a, i, .35))); if (big && S.F.chest) S.prop('chest_open', 2, 0, 0); coinsPop(S, { x: 1.9, y: .5, z: .2 }, big ? 20 : 10); if (big) S.fx.burst({ x: 1.9, y: .4, z: 0 }, 'star', 14); void hs; await S.wait(.35); },
  async ko(S, big) { await Promise.all(S.foes.map((a, i) => S.arc(a, a.home.x + .7 + i * .2, a.home.z, { h: .7, d: .36, spin: 1, anim: 'fly' }).then(() => { a.play('down'); S.fx.burst(at(a), 'dust', 8); S.dizzy(a); }))); coinsPop(S, { x: 1.9, y: .4, z: .2 }, big ? 18 : 9); await S.wait(.2); },
  // 幻影狼：化成霧往上飄走；大成功整群打碎，霧裡慢慢掉下一個精靈的小東西
  async fade(S, big, hs) {
    S.foes.forEach((a, i) => S.wait(i * .07).then(() => { a.play(big ? 'hurt' : 'cheer', { loop: true }); S.fx.burst(at(a, .4), 'smoke', big ? 20 : 14, { col: ['#b8d8ff', '#8cb0f0', '#e4f4ff'], size: big ? 1.7 : 1.3, vy: 1 }); if (big) { S.fx.ring(mid(a), 3, '#a8dcff', { ground: false }); S.fx.burst(mid(a), 'star', 10, { col: ['#a8ecff', '#ffffff'], spread: 1.4 }); } S.tween(big ? .22 : .55, k => { a.opacity = .82 * (1 - k); a.hop = k * .7; a.sx = a.sy = 1 + k * .25; }); })); S.sfx(['ghost', 'smoke']);
    if (!big) { S.every(.2, .4, () => S.fx.burst({ x: rand(1, 4.6), y: .2, z: rand(-.8, .4) }, 'smoke', 1, { col: '#b8d8ff', size: 1.1, pow: .4 })); await S.wait(.5); coinsPop(S, { x: 2.2, y: .5, z: .2 }, 8); return; }
    await S.wait(.3); const L = S.prop('amulet3', 1.6, 3.6, .1), h = hs[hs.length - 1]; L.noShadow = true; h.busy = true; S.sfx('sparkle'); S.fx.quad('beam', { x: 1.5, y: 3, z: -.2 }, 1.8, 7, 1.1, { col: '#8cdcff', core: '#c8f4ff', k: .5, kc: .7, G: 40 }); S.go(h.a, 1.4, .1, { v: 8 }); await S.tween(.6, k => { L.root.position.set(1.4 + Math.sin(k * 9) * .3 * (1 - k), 3.6 - k * 1.8, .12); L.rot = Math.sin(k * 9) * .35; }); L.rot = 0; h.a.face('down').play('cheer'); S.carry(h.a, L, { up: .08 }); S.sfx('item'); S.fx.glow(at(h.a, h.a.height + .4), 2.4, '#a8ecff', { dur: .8 }); S.fx.burst(at(h.a, h.a.height + .3), 'star', 14, { spread: .7 }); cheer(S, h, { big: true }); await S.wait(.1);
  },
  // 大史萊姆：炸成一地果凍；普通成功就縮成一小團，哭著跳走
  async splat(S, big, hs) {
    const a = S.foe, G = ['#5ccc6c', '#a4f088', '#9bd93c', '#e8ffc8'], x = a.root.position.x;
    if (big) { a.play('full', { loop: true }); await S.tween(.3, k => { a.sx = a.sy = 1 + k * .3 + Math.sin(k * 30) * .05; }); S.sfx(['burst', 'slime']); S.flash('#d8ffb0', .3); S.shake(.32); S.stop(.06); S.fx.burst(at(a, .6), 'mud', 60, { col: G, size: 1.7, pow: 1.35 }); S.fx.ring(at(a), 5, '#a4f088'); a.opacity = 0; a.noShadow = true; const C = ['#3f8a2c', '#74b933', '#9bd93c', '#ecffb6']; puddle(S, x, .1, 1.15, .42, C); puddle(S, x - 1.7, .55, .5, .2, C); puddle(S, x + 1.5, -.5, .6, .22, C); hs.forEach(h => { if (Math.random() < .6) S.fx.burst(at(h.a, 1.2), 'mud', 4, { col: G, pow: .5 }); }); await S.wait(.22); await getItem(S, hs[hs.length - 1], 'gem', { x, y: .3, z: .2 }, { glow: '#c8ffb0' }); coinsPop(S, { x, y: .4, z: .2 }, 10); }
    else { a.play('sad', { loop: true }); S.sfx('slime'); await S.tween(.35, k => { a.sx = a.sy = 1 - k * .64; }); S.bubble(a, 'sweat', .8); a.face('right'); for (let i = 0; i < 2; i++) { S.sfx('hop', { vol: .7 }); await S.arc(a, a.root.position.x + 1.1, 0, { h: .55, d: .22, anim: 'run' }); S.fx.burst(at(a), 'mud', 4, { col: G, pow: .5 }); } S.arc(a, 9, 0, { h: 1, d: .8, anim: 'run' }); await S.wait(.2); coinsPop(S, { x: 1.9, y: .4, z: 0 }, 8); }
  },
  async flyaway(S, big, hs) { const a = S.foe; a.play('fly'); a.face('right'); S.tween(1.2, k => { a.hop = k * 5; a.root.position.x = a.home.x + k * 5; }, ease.in); for (let i = 0; i < 3; i++) { S.fx.burst(at(a, 1), 'sweat', 3); await S.wait(.13); } if (big) await getItem(S, hs[0], 'lamp', { x: 1.9, y: .3, z: 0 }); },
  // 野豬：大成功扛起來遊街，成功是夾著尾巴逃回森林
  async parade(S, big, hs) {
    const a = S.foe; if (!big) { await fleeOne(S, a, 0, .4); coinsPop(S, { x: 1.7, y: .5, z: .2 }, 9); await S.wait(.3); return; }
    await S.arc(a, a.home.x + .2, 0, { h: 1.4, d: .4, spin: 1.5, anim: 'hurt' }); a.play('hurt'); a.rot = Math.PI; S.fx.burst(at(a), 'dust', 12, { size: 1.4 }); S.shake(.2); await S.wait(.12);
    const n = hs.length, w = Math.min(2.1, .62 * (n - 1) + .001); hs.forEach(h => { h.busy = true; h.dz?.(); h.dz = null; }); await Promise.all(hs.map((h, i) => S.go(h.a, .55 - w / 2 + (n > 1 ? i / (n - 1) * w : 0), -.06 + (i % 2) * .12, { d: .26, end: null })));
    a.play('hurt', { loop: true, speed: .3 }); a.noShadow = true; hs.forEach(h => { h.a.face('down').play('cheer'); }); S.sfx('cheer'); let t = 0; const p0 = hs.map(h => h.a.root.position.x);
    S.loop(dt => { t += dt; const dx = Math.sin(t * .9) * .55, b = Math.abs(Math.sin(t * 7)) * .12; hs.forEach((h, i) => { h.a.root.position.x = p0[i] + dx; h.a.hop = Math.abs(Math.sin(t * 7 + i * .5)) * .1; }); a.root.position.set(.55 + dx, 1.42 + b, .02); a.rot = Math.PI + Math.sin(t * 7) * .05; }); S.every(.35, .6, () => S.fx.burst({ x: a.root.position.x, y: 2.3, z: 0 }, 'note', 1)); S.cam({ zoom: .86, x: .5, y: .1 }, 3); S.fx.burst({ x: .5, y: 2, z: 0 }, 'star', 20); await S.wait(.1);
  },
  // 斥候：被打跑（大成功飛成一顆星，留下一封信）
  async letter(S, big, hs) {
    const a = S.foe; if (!big) { await fleeOne(S, a, 0, .4); coinsPop(S, { x: 1.7, y: .5, z: .2 }, 8); await S.wait(.3); return; }
    a.play('fly', { loop: true }); S.sfx(['fly', 'slide_up']); S.tween(.7, k => { a.root.position.x = a.home.x + k * 4.4; a.hop = Math.sin(k * 1.7) * 4.6; a.rot = -k * 14; a.sx = a.sy = 1 - k * .75; }).then(() => { a.opacity = 0; const p = { x: 6, y: 4, z: -1 }; S.fx.glow(p, 1.4, '#ffffff', { dur: .5 }); S.fx.burst(p, 'star', 8, { spread: .3 }); });
    await S.wait(.3); const L = S.prop('letter', 2.2, 3.4, .1); L.noShadow = true; const h = hs[hs.length - 1]; h.busy = true; h.a.play('run'); S.go(h.a, 1.6, .1, { v: 7 }); await S.tween(.62, k => { L.root.position.set(1.7 + Math.sin(k * 9) * .35 * (1 - k), 3.4 - k * 1.7, .12); L.rot = Math.sin(k * 9) * .4; }); L.rot = 0; h.a.face('down').play('cheer'); S.carry(h.a, L, { up: .06 }); S.fx.glow(at(h.a, 1.9), 1.7, '#ff7080', { dur: .6 }); S.bubble(hs[0].a, 'q', hs[0] === h ? .1 : 1); S.sfx('item'); await S.wait(.15);
  },
};
async function lose(S, F, bad) { const hs = S.H.filter(h => !h.gone); S.cam({ zoom: .92 }, 5); await (LOSE[bad && F.worst || F.lose] || LOSE.ram)(S, bad, hs); }
const LOSE = {
  // 海盜的大失敗：先圍毆，再綁在桅杆上曬太陽
  async mast(S, bad, hs) { await LOSE.mob(S, false, hs); await tied(S, hs); S.foes.forEach(a => a.face('left').play('cheer', { loop: true })); },
  alley: crooks.lose, // 流氓：來回亂劃；大失敗衣服被搶光，套著木桶
  gang: gang.lose, // 哥布林：圍毆；大失敗滿頭包，還被摸走一枚
  scorch: salam.lose, // 火蜥蜴：燙成捲捲頭；大失敗烤成番薯色
  // 野豬衝過來把大家頂上天；大失敗連錢包都掛在獠牙上帶走
  async ram(S, bad, hs) {
    const f = S.foes; f.forEach(a => { a.play('cast', { loop: true }); S.fx.burst(at(a, 0, .7), 'dust', 8, { vx: 1.6 }); }); S.sfx(['growl', 'gallop']); hs.forEach(h => { h.a.play('shock'); S.bubble(h.a, 'ex', .5); }); await S.wait(.34);
    const tops = S.mark.roof ? [[-2.6, 3.5], [.2, 3.8], [3, 3.5], [-5.2, 3.6]].map(([x, y]) => ({ x, y, z: -3.1 })) : null; // 掛在樹梢上（要在樹葉前面才看得到）
    const run = Promise.all(f.map((a, i) => S.wait(i * .12).then(() => S.go(a, -6.4, a.home.z * .4, { v: 10.5, end: null })))); S.shake(.1); let left = hs.slice(); const RC = { zoom: 1.08, y: .22, foc: 8 }; if (tops) S.wait(.5).then(() => S.cam(RC, 4));
    const ends = [], hitOne = h => { left = left.filter(q => q !== h); const i = hs.indexOf(h), q = tops?.[i % tops.length] || pile(S, i, hs.length); S.stop(.05); S.shake(.28); S.sfx('heavy'); if (bad) coinsPop(S, at(h.a, 1), 7, { vx: -2 });
      ends.push(launch(S, h, q.x, q.z, { hgt: 2.9, d: .95 + i * .08, spin: -2, y: q.y || 0 }).then(() => { h.a.rot = 0; if (tops) { h.a.play('prone'); h.a.noShadow = true; S.fx.burst(at(h.a), 'leaf', 14); S.loop((dt, t) => { h.a.hop = Math.sin(t * 2.2 + i) * .04; }); } h.dz = S.dizzy(h.a); })); };
    const off = S.loop(() => { const x = f[0].root.position.x; for (const h of left.slice()) if (x < h.a.root.position.x + .75) hitOne(h); });
    if (bad) { const w = S.prop('wallet', 0, 0, 0); w.noShadow = true; S.carry(f[0], w, f[0].story ? { up: -f[0].height * .58, dx: -f[0].width * .36 } : { up: -.62, dx: -.55 }); }
    await run; off(); left.slice().forEach(hitOne); await Promise.all(ends);
    { // 得意地跑回來（大失敗時亮一下錢包）
      const a = f[0]; a.root.position.set(S.offX(-5.6), 0, .55); a.face('right'); await S.go(a, 2.4, .4, { v: 14, end: null }); a.face('left').play('attack', { loop: false }); S.hop(a, .22, .2, 3); S.fx.burst(at(a, 1.2), 'note', 3); S.cam(tops ? RC : {}, 3); }
    S.every(1, 1.8, () => S.fx.burst(at(pick(hs).a, .3), 'dust', 2)); await S.wait(.1);
  },
  // 斥候：一閃而過，大家轉圈倒下，東西被拿走；大失敗回頭大笑、寫報告
  async steal(S, bad, hs) {
    const a = S.foe, W = S.prop('wallet', 0, -9, 0); W.noShadow = true; a.play('guard'); S.fx.glow(at(a, 1.1, -.2), 1.4, '#ff5060', { dur: .35 }); S.sfx('dash'); await S.wait(.22); S.fx.burst(at(a, .4), 'smoke', 6);
    a.play('attack', { loop: true, speed: 2 }); const x1 = -3.6; const run = S.tween(.34, k => { a.root.position.x = a.home.x + (x1 - a.home.x) * k; a.root.position.z = .2; }, ease.io);
    await S.wait(.1); await seq(S, hs, .06, async h => { S.fx.slash(mid(h.a), { size: 2, col: '#ff5a6a', core: '#fff', style: pick(['up', 'thin', 'down']), dir: -1 }); hurt(S, h); S.sfx('hit'); S.shake(.14); h.a.play('fly'); await S.tween(.42, k => { h.a.hop = Math.sin(k * Math.PI) * .5; h.a.sx = Math.cos(k * Math.PI * 4); }); h.a.sx = 1; h.a.hop = 0; if (bad) { const q = pile(S, hs.indexOf(h), hs.length); h.a.root.position.set(q.x, 0, q.z); h.a.play('down'); S.fx.burst(at(h.a), 'dust', 6); h.dz = S.dizzy(h.a); } else sit(S, h); coinsPop(S, at(h.a, 1), 3); });
    await run; S.carry(a, W, { up: .05 }); a.face('right').play('cheer'); await S.wait(.18); await S.arc(a, 2.1, .1, { h: 2.2, d: .5, spin: 1 }); a.face('left'); S.fx.burst(at(a), 'dust', 6);
    if (!bad) { a.play('cheer'); await S.hop(a, .2, .2, 2); a.face('right'); S.go(a, 8, 0, { v: 7, end: null }); await S.wait(.4); }
    else { S.drop(W); const sc = S.prop('report', 0, 0, 0); S.carry(a, sc); a.play('cheer'); S.every(.4, .7, () => { S.fx.burst(at(a, a.height), 'note', 1); S.hop(a, .12, .18, 2); }); S.cam({ x: .1, zoom: .96 }, 3); await S.wait(.4); }
  },
  async mob(S, bad, hs) { // 圍毆：一團煙塵，伸出手腳和星星
    S.foes.forEach((a, i) => S.go(a, -1.4 + i * .5, (i - 1) * .35, { v: 9, end: null })); hs.forEach(h => { h.a.play('shock'); S.go(h.a, -1.5 + h.i * .2, 0, { v: 4, anim: 'panic', end: null }); }); await S.wait(.32); [...S.foes, ...hs.map(h => h.a)].forEach(a => { a.opacity = 0; });
    for (let i = 0; i < 9; i++) { S.fx.burst({ x: -1.3 + rand(-.5, .5), y: .3, z: .2 }, 'smoke', 7, { size: 1.5, col: ['#e8dcc4', '#c8b898'] }); S.fx.hit({ x: -1.3 + rand(-.8, .8), y: rand(.3, 1.5), z: .4 }, rand(.8, 1.5), pick(['#ffd060', '#ff8a60']), { n: 4 }); S.shake(.16); if (i % 2) S.sfx('hit'); await S.wait(.1); }
    hs.forEach((h, i) => { const q = pile(S, i, hs.length); h.a.opacity = 1; h.a.root.position.set(q.x, 0, q.z); h.a.play('down'); hurt(S, h); h.dz = S.dizzy(h.a); }); S.foes.forEach((a, i) => { a.opacity = 1; a.root.position.set(a.home.x, 0, a.home.z); a.face('left').play('cheer'); if (bad) S.carry(a, S.prop(i ? 'coin3' : 'wallet')); S.every(.6, 1.2, () => S.hop(a, .16, .2, 2)); }); await S.wait(.2);
  },
  async breath(S, bad, hs) { // 噴火：大家黑得冒煙
    const a = S.foe; a.play('attack', { speed: .9, hold: true }); hs.forEach(h => { h.a.play('shock'); S.bubble(h.a, 'ex', .5); }); await S.wait(.4); S.sfx('fire'); S.cam({ zoom: .95, x: -.4 }, 5);
    for (let i = 0; i < 12; i++) { S.fx.burst(at(a, a.height * .6, -a.width * .4), 'spark', 8, { each: () => ({ cell: 'dot', vx: rand(-11, -6), vy: rand(-1.6, 1), s: rand(.4, 1), g: 0, drag: 1.2, life: rand(.4, .7), grow: 1.6 }), col: ['#ff7a2c', '#ffc04c', '#ff4a20', '#fff0b0'] }); if (i === 4) { S.flash('#ff8a30', .35); hs.forEach(h => { h.a.setTint('#40363c', .92); h.a.play('panic'); hurt(S, h); }); } S.shake(.12); await S.wait(.055); }
    hs.forEach(h => { h.a.play(bad ? 'down' : 'sit'); h.a.tint[1] = .62; S.every(.25, .6, () => S.fx.burst(at(h.a, bad ? .3 : 1), 'smoke', 1, { size: .7, col: ['#5a5460', '#8a8490'] })); }); a.play('idle'); await S.wait(.3);
  },
  // 史萊姆：撲上來黏住，怎麼跑都被扯回去；大失敗一個一個吞進肚子，嚼一嚼再吐出來
  async swallow(S, bad, hs) {
    const a = S.foe, G = ['#5ccc6c', '#a4f088', '#9bd93c'], n = hs.length, cx = hs.reduce((q, h) => q + h.home.x, 0) / n, drip = h => S.every(.3, .6, () => S.fx.burst(at(h.a, rand(.5, 1.3)), 'mud', 1, { col: G, pow: .2, size: .8 }));
    a.play('cast', { loop: false }); S.sfx('growl'); hs.forEach(h => { h.a.play('shock'); S.bubble(h.a, 'ex', .5); }); await S.squash(a, .22, .26);
    if (!bad) {
      const tx = Math.max(-2.4, cx + .5); await S.arc(a, .9, .1, { h: .9, d: .26, anim: 'jump' }); S.shake(.1); S.sfx('slime'); a.play('cast', { loop: true }); await S.arc(a, tx, -.1, { h: 1.7, d: .34, anim: null }); a.play('happy', { loop: true }); S.shake(.26); S.sfx(['slime', 'thud']); S.squash(a, .45, .3); S.fx.burst(at(a, .3), 'mud', 26, { col: G, size: 1.3 }); hs.forEach(h => { h.a.setTint('#8fdc4a', .5); hurt(S, h); drip(h); });
      // 往外跑 → 被扯回來，兩次；第三次啪的一聲彈開
      const D = hs.map((h, i) => (n === 1 ? -1 : i < n / 2 ? 1 : -1)), Z = hs.map((h, i) => .35 + (i % 2) * .3); hs.forEach((h, i) => { h.a.face(D[i] > 0 ? 'right' : 'left').play('run', { loop: true, speed: 1.7 }); }); await S.tween(1.05, k => { const w = Math.abs(Math.sin(k * Math.PI * 2)) ** .6; hs.forEach((h, i) => { const p = h.a.root.position; p.x = tx + D[i] * (.35 + (i % 2) * .4 + w * .85); p.z = Z[i]; h.a.sx = 1 + w * .16; h.a.rot = -D[i] * .16 * w; }); a.sx = 1 + w * .22; a.sy = 1 - w * .14; if (Math.random() < .3) S.fx.burst(at(pick(hs).a, .6), 'mud', 1, { col: G, pow: .4 }); });
      a.sx = a.sy = 1; S.sfx(['pop', 'boing']); await Promise.all(hs.map((h, i) => { h.a.sx = 1; h.a.rot = 0; return S.arc(h.a, tx + D[i] * (1.5 + (i % 2) * .95), Z[i], { h: .7, d: .3, anim: 'fly' }).then(() => { h.a.face('down'); sit(S, h); S.fx.burst(at(h.a), 'mud', 8, { col: G }); }); })); a.face('left'); await S.arc(a, 2.6, 0, { h: 1.4, d: .4, anim: 'jump' }); S.shake(.1); a.play('happy', { loop: true }); 
    } else {
      await S.arc(a, .55, .05, { h: 1, d: .28, anim: 'jump' }); S.shake(.14); S.sfx('slime'); S.squash(a, .3, .16); a.play('attack', { loop: false, speed: .8 }); S.sfx('whoosh'); let fat = 0; const M = () => ({ x: a.root.position.x - .25, y: .35 });
      await seq(S, hs.slice().sort((x, y) => y.home.x - x.home.x), .11, async h => { const p = h.a.root.position, x0 = p.x, z0 = p.z; h.a.play('panic', { loop: true }); h.a.noShadow = true; await S.tween(.34, k => { const m = M(); p.x = x0 + (m.x - x0) * k; p.z = z0 + (.2 - z0) * k; h.a.hop = m.y * k + Math.sin(k * Math.PI) * .7; h.a.rot = -k * 1.2; h.a.sx = h.a.sy = 1 - k * .45; }, ease.in); h.a.opacity = 0; h.a.bub?.end(); fat++; a.sx = a.sy = 1 + fat * .07; S.sfx('pop'); S.fx.burst({ ...at(a, .7), x: M().x }, 'mud', 6, { col: G }); });
      a.play('full', { loop: true }); for (let i = 0; i < 2; i++) { S.sfx('slime', { vol: .6 }); await S.squash(a, .14, .2); } a.play('chew', { loop: true, speed: 1.4 }); for (let i = 0; i < 2; i++) { S.sfx('step'); S.fx.burst(at(a, 1), 'star', 2); await S.squash(a, .1, .2); }
      a.play('spit', { loop: false, speed: 1.5 }); await S.wait(.2); S.sfx(['pop', 'whoosh_big']); S.shake(.25); S.tween(.3, k => { a.sx = a.sy = 1 + fat * .07 * (1 - k); }); await seq(S, hs, .1, async (h, i) => { const m = M(), q = pile(S, i, n), g = h.a; g.root.position.set(m.x - .3, .3, .2); g.hop = 0; g.rot = 0; g.opacity = 1; g.noShadow = false; S.tween(.2, k => { g.sx = g.sy = .55 + .45 * k; }); g.setTint('#8fdc4a', .55); S.fx.burst(at(a, .8, -.7), 'mud', 12, { col: G, vx: -3 }); await launch(S, h, q.x - .75, q.z, { hgt: 1.5, d: .5, spin: 1 }); S.fx.burst(at(g), 'mud', 12, { col: G }); h.dz = S.dizzy(g); drip(h); }); await S.arc(a, 2.3, 0, { h: .9, d: .34, anim: 'jump' }); a.play('happy', { loop: true });
    }
    S.every(1, 1.8, () => S.squash(a, .18, .3));
  },
  // 幻影狼：穿過身體一口一口咬，每個人都被咬得原地打轉
  async bite(S, bad, hs) {
    const F = S.foes; F.forEach(a => a.play('cheer', { loop: true })); S.sfx(['ghost', 'growl']); hs.forEach(h => { h.a.play('shock'); S.bubble(h.a, 'ex', .5); }); await S.wait(.42);
    const mist = p => S.fx.burst(p, 'smoke', 4, { col: ['#b8d8ff', '#8cb0f0'], size: .8 }); hs.forEach(h => { h.n = 0; });
    const bitten = h => { h.n++; S.fx.hit(at(h.a, h.a.height * .55, .1), 1.3, '#8fd8ff', { n: 8 }); S.fx.slash(mid(h.a), { size: 1.7, col: '#8fd8ff', core: '#ffffff', style: pick(['up', 'thin', 'down']), dir: -1 }); S.sfx('hit', { vol: .7 }); S.shake(.1); if (h.n === 1) { hurt(S, h); S.bubble(h.a, 'ex', .3); h.a.play('panic', { loop: true }); let t = 0; h.spin = S.loop(dt => { t += dt; h.a.sx = Math.cos(t * 15); }); } };
    await Promise.all(F.map((a, i) => S.wait(i * .2).then(async () => { const run = async (x, z, v) => { const p = a.root.position; let x0 = p.x; const off = S.loop(() => { for (const h of hs) { const q = h.a.root.position.x; if ((x0 - q) * (p.x - q) < 0 && (hs.indexOf(h) + i) % Math.min(2, hs.length) === 0) bitten(h); } x0 = p.x; if (Math.random() < .4) mist(at(a, .5)); }); await S.go(a, x, z, { v, anim: 'run', end: null }); off(); }; a.play('attack', { speed: 1.4 }); S.sfx('dash'); await run(-5.2, [-.1, -.7, .5][i], 13); await run(a.home.x, a.home.z, 12); a.face('left').play('idle'); })));
    hs.forEach(h => { h.spin?.(); h.a.sx = 1; if (!h.n) bitten(h); h.spin?.(); h.a.sx = 1; }); await seq(S, hs, .08, async h => { await S.tween(.3, k => { h.a.rot = Math.sin(k * 10) * .2; }); h.a.rot = 0; sit(S, h); S.bubble(h.a, 'q', 0, { up: .35 }); }); F.forEach((a, i) => S.wait(i * .12).then(() => { a.play('cheer', { loop: true }); })); S.sfx('ghost'); await S.wait(.15);
  },
  // 追著幻影一直跑，跑到天黑；霧散了才發現抓到的是自己人
  async chase(S, bad, hs) {
    const F = S.foes, n = hs.length, dark = S.own(new THREE.Mesh(new THREE.PlaneGeometry(60, 30), new THREE.MeshBasicMaterial({ color: '#080c2a', transparent: true, opacity: 0, depthTest: false, depthWrite: false, fog: false }))); dark.position.set(0, 4, 2.4); dark.renderOrder = 7;
    const mo = pic(S, 'moon', 1.05, -6, 0, -1.6, { mid0: true, k: 1.05, front: true }); mo.opacity = 0; F.forEach(a => { a.face('right').play('run', { loop: true }); }); hs.forEach(h => { S.bubble(h.a, 'anger', .8); h.a.play('run', { loop: true, speed: 1.6 }); }); S.sfx(['ghost', 'run']); S.cam({ zoom: 1 }, 4);
    const all2 = [...F.map((a, i) => ({ a, o: .9 + i * .75 })), ...hs.map((h, i) => ({ a: h.a, o: -.35 - i * .42, h }))], P0 = all2.map(q => [q.a.root.position.x, q.a.root.position.z]), was = [];
    await S.tween(1.7, (k, raw) => { const w = raw * TAU * 1.9, e = Math.min(1, raw * 6); all2.forEach((q, i) => { const an = Math.PI * .75 - q.o - w, x = Math.cos(an) * 3.3, z = -.1 + Math.sin(an) * .95, p = q.a.root.position, dx = P0[i][0] + (x - P0[i][0]) * e - p.x; p.x += dx; p.z = P0[i][1] + (z - P0[i][1]) * e; const f = dx > 0 ? 1 : -1; if (f !== was[i] && Math.abs(dx) > .002) { was[i] = f; q.a.face(f > 0 ? 'right' : 'left'); } if (Math.random() < .12) S.fx.burst(at(q.a), q.h ? 'dust' : 'smoke', 1, { size: .8, col: q.h ? undefined : '#b8d8ff' }); }); dark.material.opacity = .62 * raw; mo.m.position.set(-4.2 + raw * 6.6, 2.4 + Math.sin(raw * 2) * 1.5, -1.6); mo.opacity = raw; });
    F.forEach(a => { S.fx.burst(mid(a), 'smoke', 10, { col: ['#b8d8ff', '#8cb0f0'] }); S.tween(.25, k => { a.opacity = .82 * (1 - k); }); }); S.sfx('smoke'); const cx = -1; hs.forEach(h => { h.a.play('attack'); S.go(h.a, cx + rand(-.3, .3), 0, { v: 9, end: null }); }); await S.wait(.24); hs.forEach(h => { h.a.opacity = 0; h.a.bub?.end(); });
    for (let i = 0; i < 9; i++) { S.fx.burst({ x: cx + rand(-.6, .6), y: .3, z: .2 }, 'smoke', 7, { size: 1.6, col: ['#c8c4e0', '#a8a0c8'] }); S.fx.hit({ x: cx + rand(-.9, .9), y: rand(.3, 1.6), z: .4 }, rand(.8, 1.5), pick(['#ffd060', '#ff8a60']), { n: 4 }); const h = hs[i % n]; h.a.opacity = i % 3 ? 1 : 0; h.a.root.position.set(cx + rand(-.8, .8), 0, .1); h.a.hop = rand(.2, .9); h.a.rot = rand(-1, 1); h.a.play('panic'); S.shake(.16); if (i % 2) S.sfx('hit'); await S.wait(.085); }
    hs.forEach((h, i) => { const x = n === 1 ? cx : cx + (i - (n - 1) / 2) * 1.35, a = h.a; a.opacity = 1; a.hop = 0; a.rot = 0; a.root.position.set(x, 0, .1 + (i % 2) * .4); a.face(i % 2 ? 'left' : 'right').play(i % 3 === 1 ? 'down' : 'sit'); hurt(S, h); h.dz = S.dizzy(a); if (i % 3 !== 1) S.bubble(a, n > 1 ? 'anger' : 'q', 0, { up: .35 }); S.fx.burst(at(a), 'dust', 6); });
    F.forEach((a, i) => { a.root.position.set([2.6, 4.1, -4.7][i], 0, [-.4, -1.2, -1.2][i]); a.face(i === 2 ? 'right' : 'left').play('cheer', { loop: true }); S.tween(.4, k => { a.opacity = .82 * k; }); }); S.sfx('ghost'); await S.wait(.3);
  },
};
const TAU = Math.PI * 2;
void sweat; void coinsTo; void OK; void faceplant;
