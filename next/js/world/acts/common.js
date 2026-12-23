// 大家共用的演技：進場、出招、慶祝、摔倒、飛出去……每個動作都是「S（舞台）、h（一位主角 { a, job, home, tier }）」
import { ease, rand, pick } from './stage.js';

export const BIG = 'bigSuccess', OK = 'success', NG = 'fail', BAD = 'bigFail';
export const good = t => t === BIG || t === OK;
export const at = (a, up = 0, dx = 0) => ({ x: a.root.position.x + dx, y: a.root.position.y + a.hop + up, z: a.root.position.z + .05 });
export const mid = a => at(a, a.height * .5);
const JC = { warrior: ['#ff8a3c', '#fff0c8'], knight: ['#6ab8ff', '#f0fbff'], mage: ['#a070ff', '#e8d8ff'], monk: ['#ffd860', '#fffbe0'], ranger: ['#7ee06a', '#f0ffd8'], rogue: ['#ff5a8a', '#ffe0ec'] };
export const jobCol = h => JC[h.job] || JC.warrior;

// ---------- 受傷 ----------
// 這個人這次有沒有吃虧（失敗、大失敗，或真的掉了體力）
export const resOf = (S, h) => S.ev?.results?.find(r => r.pid === h.pid);
export const losing = (S, h) => { const r = resOf(S, h); return !!r && (r.tier === NG || r.tier === BAD || (r.delta?.hp || 0) < 0); };
// 被打中的那一下：全身白→紅閃、往後震、畫面晃（大失敗更重），有賠錢就噴出金幣。每個人每個事件只演一次；
// 同一個瞬間通知介面（S.onHurt）跳出紅色數字。快轉的時候只通知，不演
export function hurt(S, h) {
  if (h.hit || !losing(S, h)) return; h.hit = true; const r = resOf(S, h), d = r.delta || {}, a = h.a, big = r.tier === BAD || d.faint; S.onHurt?.(h.pid, d); if (S.skipping || S.dead) return;
  a.flash('#ffffff', 90); S.wait(.09).then(() => a.flash('#ff2618', big ? 300 : 210)); S.fx.hit(mid(a), big ? 2.1 : 1.4, '#ff5a3a', { n: big ? 18 : 9 }); S.shake(big ? .34 : .17); S.sfx(big ? 'heavy' : 'hit');
  const m = a.pivot.position, w = big ? .5 : .28; S.tween(.34, k => { m.x = -w * Math.sin(Math.min(1, k * 1.25) * Math.PI) * (1 - k * .3); }).then(() => { m.x = 0; }); spill(S, h, -(d.coins || 0) + Math.min(0, -(d.faintCoins || 0)));
}
// 金幣從身上噴出來，掉在地上彈幾下（賠越多噴越多）
export function spill(S, h, n) { if (n <= 0 || S.skipping) return; S.sfx('coins'); const q = Math.min(18, 3 + Math.ceil(n * 1.4)); S.fx.burst(at(h.a, h.a.height * .55), 'coin', q, { each: () => ({ life: rand(1.6, 2.6), vx: rand(-2.6, 2.2), vy: rand(2.6, 5), vz: rand(.1, 1.5) }) }); }
// 昏倒：整個人往後倒平、星星在頭上轉，身上的錢撒一地
export async function faint(S, h) {
  const a = h.a, d = resOf(S, h)?.delta || {}, p = a.root.position; h.party?.(); a.bub?.end(); if (S.skipping) { a.play('down'); h.dz ||= S.dizzy(a); return; }
  if (a.anim !== 'down') { a.flash('#ff2618', 160); a.play('hurt', { loop: true }); await S.shakeA(a, .07, .2); await S.arc(a, p.x - .3, p.z, { h: .4, d: .24, anim: 'fly', y: p.y > .5 ? 0 : p.y }); } a.play('down'); a.hop = 0; a.rot = 0; S.sfx('thud'); S.shake(.22); S.squash(a, .32, .22); S.fx.burst(at(a), 'dust', 12, { size: 1.4 }); spill(S, h, d.faintCoins || 0); h.dz ||= S.dizzy(a, 4); await S.wait(.45);
}

// 進場：從左邊跑進來站好（一開始畫面還是黑的，所以從畫面裡面偏左的地方起跑就好）
export async function enterHeroes(S, { pose = 'idle', from = -6.4, v = 6.5 } = {}) {
  await Promise.all(S.H.map((h, i) => { h.a.root.position.set(from - i * .55, 0, h.home.z); return S.wait(i * .07).then(() => S.go(h.a, h.home.x, h.home.z, { v })).then(() => { h.a.face('right').play(pose); S.fx.burst(at(h.a), 'dust', 3); }); }));
}
export const pose = (h, p = 'idle', f) => { if (f) h.a.face(f); return h.a.play(p); };
export const all = (S, f) => Promise.all(S.H.filter(h => !h.gone).map(f));
// 依序每個人做一次，間隔 gap 秒，前一個還沒做完下一個就可以開始
export const seq = (S, list, gap, f) => Promise.all(list.map((h, i) => S.wait(i * gap).then(() => f(h, i))));

export async function cheer(S, h, { big = false, d = 0 } = {}) { if (d) await S.wait(d); h.a.face(big ? 'down' : 'right').play('cheer'); if (big) { S.fx.burst(at(h.a, h.a.height * .6), 'star', 8); S.sfx('cheer'); } h.party?.(); h.party = S.loop((dt, t) => { h.a.hop = Math.max(0, Math.sin(t * 9 + h.i * 1.3)) * (big ? .26 : .14); }); }
export async function sweat(S, h, n = 3) { for (let i = 0; i < n; i++) { S.fx.burst(at(h.a, h.a.height * .9), 'sweat', 2); await S.wait(.16); } }
// 撲倒：往前跌個狗吃屎
export async function faceplant(S, h, { dx = .5, star = true } = {}) { const a = h.a, p = a.root.position; a.play('panic'); S.sfx('slide_down'); await S.arc(a, p.x + dx, p.z, { h: .35, d: .26, anim: 'fly' }); a.play('prone'); hurt(S, h); S.sfx('thud'); S.fx.burst(at(a), 'dust', 8, { size: 1.2 }); S.shake(.08); S.squash(a, .3, .2); if (star) h.dz = S.dizzy(a); await S.wait(.1); }
// 被打飛：轉圈飛出去，掉在 (x, z)
export async function launch(S, h, x, z, { hgt = 2.6, d = .8, spin = -2, y = 0 } = {}) { const a = h.a; a.bub?.end(); hurt(S, h); S.sfx('fly'); S.fx.hit(mid(a), 1.5, '#ffd070'); a.flash('#ffffff', 90); await S.arc(a, x, z, { h: hgt, d, spin, anim: 'fly', y }); a.play('down'); S.sfx('thud'); S.fx.burst(at(a), 'dust', 10, { size: 1.4 }); S.shake(.14); S.squash(a, .35, .22); }
export async function sit(S, h, star = true) { const a = h.a; a.play('sit'); hurt(S, h); S.sfx('thud', { vol: .7 }); S.squash(a, .3, .2); S.fx.burst(at(a), 'dust', 5); if (star) h.dz = S.dizzy(a); }
// 錢從某個地方飛向某人
export function coinsTo(S, from, h, n = 8) { S.sfx('coin'); S.fx.burst(from, 'coin', n, { to: at(h.a, h.a.height * .6), over: .18, floor: null, size: .95 }); }
export function coinsPop(S, p, n = 12, o = {}) { S.sfx('coins'); S.fx.burst(p, 'coin', n, o); }
// 拿到東西：從 from 彈到頭上，閃光
export async function getItem(S, h, name, from, { hold = true, glow = '#fff0a0' } = {}) { const it = S.prop(name, from.x, from.y, from.z); it.noShadow = true; const p = it.root.position, a = h.a, x0 = p.x, y0 = p.y, z0 = p.z; await S.tween(.34, k => { const q = a.root.position; p.set(x0 + (q.x - x0) * k, y0 + (q.y + a.height + .1 - y0) * k + Math.sin(k * Math.PI) * .7, z0 + (q.z + .05 - z0) * k); }); S.sfx('item'); S.fx.glow(at(a, a.height + .3), 1.6, glow, { dur: .6 }); S.fx.burst(at(a, a.height + .3), 'star', 10, { spread: .5 }); if (hold) { S.carry(a, it); a.face('down').play('cheer'); } return it; }
// 溜走的人：煙霧彈
export async function vanish(S, h) { const a = h.a; h.gone = true; a.bub?.end(); h.aura?.stop(); h.au?.stop(); for (const k of ['auraOff', 'sw', 'l', 'lk', 'sh']) h[k]?.(); if (h.pot) h.pot.opacity = 0; a.face('down').play('cheer'); await S.wait(.12); S.fx.burst(at(a), 'smoke', 16, { size: 1.1 }); S.sfx('smoke'); a.opacity = 0; await S.wait(.1); }

// ---------- 出招 ----------
// power：1 普通、2 大招；target 是敵人（Actor）；hit(力道) 由戰鬥決定敵人怎麼反應
export async function strike(S, h, target, hit, { power = 1, miss = false } = {}) {
  const a = h.a, [c, core] = jobCol(h), home = h.home, tp = () => target.root.position, big = power > 1; const near = () => tp().x - target.width * .5 - .42;
  a.face('right');
  if (miss) { // 沒打中：衝過去自己絆倒
    a.play('run', { loop: true }); await S.go(a, near() - .7, tp().z + .3, { v: 9 }); await faceplant(S, h, { dx: .35 }); return;
  }
  const back = async () => { await S.arc(a, home.x, home.z, { h: .5, d: .28, anim: 'jump' }); a.face('right').play('guard'); S.fx.burst(at(a), 'dust', 3); };
  if (h.job === 'warrior' || h.job === 'knight') {
    const kn = h.job === 'knight'; S.sfx('dash'); S.fx.burst(at(a), 'dust', 5); if (kn) S.fx.ring(at(a), 1.6, c, { dur: .3 }); await S.go(a, near(), tp().z + .12, { v: big ? 13 : 11, end: null });
    a.play('attack', { speed: 1.7, hold: true }); await S.wait(.13); S.fx.slash(at(a, .85, .75), { size: big ? 3 : 2.1, col: c, core, style: big ? 'wide' : kn ? 'down' : 'up' }); if (big) S.fx.slash(at(a, .9, .8), { size: 2.6, col: c, core, style: 'down', dur: .3 }); S.sfx('whoosh'); await S.wait(.05); hit(power, c); await S.wait(big ? .26 : .14); await back();
  } else if (h.job === 'rogue') {
    S.fx.burst(at(a, .3), 'smoke', 6, { size: .7 }); a.opacity = .01; await S.wait(.12); a.root.position.set(tp().x + target.width * .5 + .45, tp().y, tp().z + .1); a.opacity = 1; a.face('left').play('attack', { speed: 2.4, loop: true }); S.fx.burst(at(a, .4), 'smoke', 5, { size: .7 });
    for (let i = 0; i < (big ? 4 : 3); i++) { S.fx.slash({ ...mid(target), x: tp().x + rand(-.25, .3), y: tp().y + target.hop + target.height * rand(.35, .75) }, { size: rand(1.2, 1.7), col: c, core, style: pick(['up', 'thin', 'down']), dir: i % 2 ? 1 : -1, dur: .16 }); hit(i === (big ? 3 : 2) ? power : .4, c); await S.wait(.07); }
    await S.arc(a, home.x, home.z, { h: 1.2, d: .34, spin: 1 }); a.face('right').play('guard');
  } else if (h.job === 'ranger') {
    a.play('shoot', { speed: 1.9, hold: true }); const n = big ? 5 : 3; await S.wait(.18);
    for (let i = 0; i < n; i++) { S.sfx('arrow_shot'); arrow(S, at(a, .92, .4), () => ({ x: tp().x, y: tp().y + target.hop + target.height * (.4 + .12 * (i % 3)), z: tp().z }), c, () => hit(i === n - 1 ? power : .4, c)); await S.wait(.07); }
    await S.wait(.16); a.play('guard');
  } else { // 法師、僧侶
    const mk = h.job === 'monk', cir = S.fx.circle(at(a), big ? 2.6 : 2, c, { dur: .75 }); a.play('cast', { speed: 1.5, hold: true }); S.fx.burst(at(a), 'up', 14, { col: [c, core], over: .3 }); S.sfx('charge'); await S.wait(.32); void cir;
    if (mk) { S.fx.circle(at(target), 2.4, c, { dur: .6 }); await S.wait(.06); S.sfx('holy'); S.fx.beam(at(target), big ? 2.6 : 1.7, 7, c, { dur: .55 }); if (big) S.fx.beam(at(target), 1.2, 8, '#ffffff', { dur: .4 }); await S.wait(.06); hit(power, c); S.fx.burst(at(target), 'star', 12, { col: [c, core] }); }
    else { const n = big ? 3 : 1; for (let i = 0; i < n; i++) orb(S, at(a, 1.3, .35), () => mid(target), c, core, () => { S.sfx('burst', { vol: big ? 1 : .8 }); S.fx.hit(mid(target), big ? 2.8 : 2.1, c, { n: 20 }); S.fx.ring(at(target), 2.4, c); hit(i === n - 1 ? power : .5, c); }, i); await S.wait(.3 + n * .05); }
    await S.wait(.12); a.play('guard');
  }
}
async function arrow(S, p, to, col, done) { const m = S.fx.quad('glow', p, .95, .13, 9, { col, G: 16, a0: 0, sweep: 1.6, k: 2, kc: 3, loop: true, face: false }), x0 = p.x, y0 = p.y, z0 = p.z; m.u.sweep.value = 1.4; await S.tween(.12, k => { const q = to(); m.m.position.set(x0 + (q.x - x0) * k, y0 + (q.y - y0) * k + Math.sin(k * Math.PI) * .12, z0 + (q.z - z0) * k + .1); m.m.rotation.z = Math.atan2(q.y - y0, q.x - x0); }); m.stop(); S.fx.hit(to(), .9, col, { n: 5 }); S.sfx('arrow_hit'); done(); }
async function orb(S, p, to, col, core, done, i) { const m = S.fx.quad('glow', p, 1, 1, 9, { col, core, G: 20, sweep: 1.5, k: 1.6, kc: 3, loop: true }); const y0 = p.y, x0 = p.x, z0 = p.z; await S.wait(i * .07); let n = 0; await S.tween(.24, k => { const q = to(); m.m.position.set(x0 + (q.x - x0) * k, y0 + (q.y - y0) * k + Math.sin(k * Math.PI) * (.7 - i * .7), z0 + (q.z - z0) * k + .1); if (++n % 2) S.fx.burst(m.m.position, 'up', 1, { col }); }, ease.in); m.stop(); done(); }
// 倒下的人疊在哪裡：前後三排錯開，每個人都看得到
export const pile = (S, i, n) => { const [x, z] = n < 2 ? [-1.8, .1] : [[-3.3, -.55], [-1.3, -.35], [-2.5, .55], [-.5, .7]][i % 4]; return { x, z }; };
