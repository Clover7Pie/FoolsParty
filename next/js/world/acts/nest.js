// 龍之巢的小劇場：從睡著的老龍旁邊偷搬財寶
import { ease, rand, pick } from './stage.js';
import { BIG, OK, BAD, at, enterHeroes, seq, cheer, launch, coinsTo, coinsPop, getItem, hurt } from './common.js';
import { item } from './volcano.js';
import { ART } from './capital-art.js';

const live = S => S.H.filter(h => !h.gone);
let SNOT = null; const snot = () => { if (!SNOT) { const [w, h, f] = ART.snot; SNOT = document.createElement('canvas'); SNOT.width = w; SNOT.height = h; f(SNOT.getContext('2d')); } return SNOT; };
const HOME = [[[-1.7, .5]], [[-2.4, .7], [-1.0, .25]], [[-3.0, .75], [-1.9, .15], [-.7, .75]], [[-3.6, .8], [-2.6, .15], [-1.5, .85], [-.5, .2]]];
// 老龍的鼻子在哪裡（臉朝左）
const nose = d => ({ x: d.root.position.x - d.width * .405, y: d.root.position.y + d.hop + d.height * (d.anim === 'down' ? .60 : .70), z: d.root.position.z + .25 });
// 睡覺的呼吸：鼻涕泡泡一大一小、鼻子前面的氣
function snore(S, d) {
  const b = item(S, snot(), .9, 0, -9, 0, { mid0: true, lit: false }); let t = 0, on = true; b.noShadow = true;
  const off = S.loop(dt => { if (!on) return; t += dt; const k = .5 - .5 * Math.cos(t * 2.1), n = nose(d); b.root.position.set(n.x - .1 - k * .22, n.y - .05 - k * .1, n.z); b.sx = b.sy = Math.max(.05, .18 + k * .95 * (S.big || 1)); d.sy = 1 + k * .016; });
  return { b, pop() { if (!on) return; on = false; off(); const p = b.root.position; S.sfx('pop'); S.fx.burst({ x: p.x, y: p.y, z: p.z }, 'water', 12, { size: 1.1 }); S.fx.ring({ x: p.x, y: p.y, z: p.z }, 1.2, '#d8f4ff', { dur: .25 }); b.opacity = 0; } };
}
// 躡手躡腳：一步一停
async function tiptoe(S, a, x, z, d) { const p = a.root.position, x0 = p.x, z0 = p.z, n = Math.max(2, Math.round(Math.abs(x - x0) / .5)); a.face(x > x0 ? 'right' : 'left').play('walk', { loop: true, speed: .7 }); await S.tween(d, k => { const q = k * n, i = Math.floor(q), f = q - i, e = Math.min(1, (i + Math.min(1, f * 1.7)) / n); p.x = x0 + (x - x0) * e; p.z = z0 + (z - z0) * e; a.hop = Math.max(0, Math.sin(Math.min(1, f * 1.7) * Math.PI)) * .1; }); a.hop = 0; }
export const hoard = {
  mark: 'field', sheets: ['dragon'],
  async setup(S) {
    const n = S.H.length, d = S.d = S.mon('dragon', 2.75, -1.35, 'left'); d.play('down', { hold: true }); S.sn = snore(S, d); S.H.forEach((h, i) => { const [x, z] = HOME[n - 1][i]; h.home = { x, z }; h.a.root.position.set(-6.2 - i * .5, 0, z); });
    await Promise.all(S.H.map((h, i) => S.wait(i * .08).then(() => tiptoe(S, h.a, h.home.x, h.home.z, 1.25)).then(() => { h.a.face('right').play('idle'); }))); live(S).forEach((h, i) => S.wait(i * .06).then(() => { if (!S.phase) S.bubble(h.a, i % 2 ? 'star' : 'ex', .8); }));
    // 等的時候：老龍動一下，大家就定住不動
    S.every(2.2, 3.4, async () => { if (S.phase) return; S.sfx('snort', { vol: .5 }); S.fx.burst(nose(d), 'smoke', 3, { size: .5, col: '#fff4e4' }); S.shakeA(d, .03, .3); live(S).forEach((h, i) => { h.a.face('right').play('shock'); if (!(i % 2)) S.bubble(h.a, 'sweat', .7); }); await S.wait(.75); if (!S.phase) live(S).forEach(h => h.a.play('idle')); });
    S.every(1.4, 2.4, () => { const h = pick(live(S)); if (!S.phase && h && h.a.anim === 'idle') { h.a.play('kneel'); S.fx.burst(at(h.a, .2, .35), 'star', 2, { spread: .3, col: ['#ffe08a', '#fff6d0'] }); S.wait(.5).then(() => { if (!S.phase) h.a.play('idle'); }); } });
  },
  // 每個人把金幣往袋子裡塞，袋子越來越大
  async roll(S) {
    S.phase = 1; S.cam({ zoom: .92 }, 2); live(S).forEach((h, i) => { h.a.face('right').play('kneel'); const s = h.sack = item(S, 'sack', .95, h.home.x + .62, 0, h.home.z + .06); let k0 = .35; s.sx = s.sy = k0; S.every(.16, .3, () => { if (S.phase !== 1) return; k0 = Math.min(1, k0 + .05); s.sy = k0 * 1.08; s.sx = k0; S.wait(.07).then(() => { if (S.phase === 1) s.sy = k0; }); S.sfx('coin', { vol: .22 }); S.fx.burst({ x: h.home.x + 1.1, y: .5, z: h.home.z }, 'coin', 1, { to: { x: h.home.x + .62, y: .7 * k0, z: h.home.z + .1 }, over: .2, floor: null, size: .7 }); }); void i; });
    S.sw = S.every(.5, .8, () => { S.fx.burst(nose(S.d), 'smoke', 2, { size: .45, col: '#fff4e4' }); const h = pick(live(S)); if (h) S.bubble(h.a, 'sweat', .5); });
  },
  async result(S, ev) {
    S.phase = 2; S.sw?.(); const d = S.d, hs = live(S), t = ev.groupTier; hs.forEach(h => { if (!h.sack) h.sack = item(S, 'sack', .95, h.home.x + .62, 0, h.home.z + .06); h.sack.sx = h.sack.sy = 1; h.a.root.position.set(h.home.x, 0, h.home.z); }); S.cam({ zoom: .88, x: -.2 }, 4); await (t === BIG ? sneak : t === OK ? grab : t === BAD ? wake : sneeze)(S, d, hs); S.cam({}, 2);
  },
};
const lift = (S, h, dx = 0) => { S.carry(h.a, h.sack, { up: -.1, dx }); h.a.play('cheer', { loop: true, speed: .25 }); };
// 大成功：大家一起扛著一個超大的袋子，一步一步走掉
async function sneak(S, d, hs) {
  hs.forEach(h => h.sack.kill()); const n = hs.length, big = item(S, 'sack', 1.5 + n * .16, 0, 0, .3), X = i => -3.1 + (i - (n - 1) / 2) * .82; const y = 1.42; S.sfx('chest'); big.root.position.set(X((n - 1) / 2) + 2, 0, .25); await Promise.all(hs.map((h, i) => S.go(h.a, X(i) + 2, [.32, .42][i % 2], { d: .2, end: null }))); hs.forEach(h => h.a.face('left').play('cheer', { loop: true, speed: .2 }));
  await S.tween(.22, k => { big.root.position.y = y * k; }, ease.back); S.sfx('hop', { vol: .5 }); const x0 = X((n - 1) / 2) + 2; hs.forEach(h => h.a.play('walk', { loop: true, speed: .8 }));
  await S.tween(1.15, k => { const q = k * 5, i = Math.floor(q), f = q - i, e = Math.min(1, (i + Math.min(1, f * 1.6)) / 5), dx = -2 * e, b = Math.sin(Math.min(1, f * 1.6) * Math.PI) * .09; big.root.position.set(x0 + dx, y + b, .25); big.rot = Math.sin(q * Math.PI) * .05; hs.forEach((h, j) => { h.a.root.position.x = X(j) + 2 + dx; h.a.hop = b; }); });
  hs.forEach(h => { h.a.hop = 0; }); await S.tween(.18, k => { big.root.position.y = y * (1 - k); big.root.position.z = .25 - .5 * k; }, ease.in); S.sfx('thud', { vol: .5 }); S.fx.burst({ x: x0 - 2, y: .1, z: .2 }, 'dust', 7); S.fx.burst(nose(d), 'smoke', 3, { size: .5, col: '#fff4e4' }); S.squash({ get sx() { return big.sx; }, set sx(v) { big.sx = v; }, get sy() { return big.sy; }, set sy(v) { big.sy = v; } }, .14, .2); await getItem(S, hs[0], 'amulet3', { x: x0 - 1.4, y: 1, z: .3 }); coinsPop(S, { x: x0 - 2, y: 1.4, z: .2 }, 10); hs.forEach(h => cheer(S, h, { big: true }));
}
// 成功：抓了就跑
async function grab(S, d, hs) {
  hs.forEach(h => lift(S, h)); S.sfx('coins'); await S.wait(.14); S.shakeA(d, .03, .4); S.bubble(d, 'dots', 1.2); await seq(S, hs, .07, async (h, i) => { const x = h.home.x - 1.5; await S.go(h.a, x, h.home.z, { v: 5.2, end: null }); h.a.face('right').play('idle'); S.fx.burst(at(h.a), 'dust', 4); coinsTo(S, at(h.a, h.a.height + .4), h, 3); void i; }); await S.wait(.16); hs.forEach((h, i) => cheer(S, h, { d: i * .05 }));
}
// 失敗：泡泡破掉，好大一個噴嚏
async function sneeze(S, d, hs) {
  hs.forEach(h => lift(S, h)); await S.wait(.12); S.big = 1.9; await S.wait(.26); S.sn.pop(); hs.forEach(h => { h.a.play('shock'); S.bubble(h.a, 'ex', .4); }); d.play('shock', { hold: true }); S.sfx('snort'); await S.tween(.32, k => { d.rot = -.05 * k; d.sy = 1 + .05 * k; }); S.sfx(['whoosh_big', 'burst']); d.play('attack', { hold: true, speed: 2.2 }); d.rot = .03; d.sy = 1; S.shake(.42); S.cam({ zoom: .84, x: -.6 }, 8); const p = nose(d); d.play('attack', { hold: true, speed: 2 });
  for (let i = 0; i < 3; i++) S.wait(i * .07).then(() => { S.fx.burst(p, 'smoke', 12, { size: 1.5, col: ['#ffffff', '#e4f2ff', '#ffeedd'], each: () => ({ vx: rand(-15, -8), vy: rand(-1.8, .8), vz: rand(-.2, 1), life: rand(.35, .7), a: .8, drag: 1.1 }) }); S.fx.burst(p, 'water', 9, { each: () => ({ vx: rand(-13, -7), vy: rand(-1, 2) }) }); });
  await seq(S, hs, .05, async (h, i) => { h.sack.kill(); S.fx.burst(at(h.a, 1.6), 'coin', 7, { each: () => ({ vx: rand(-9, -4), vy: rand(1.5, 5), life: rand(1.2, 2) }) }); await launch(S, h, Math.max(-S.edge + 1.2, -3.6 - i * .75), [.5, -.35, .95, .1][i], { hgt: 1.7 + i * .15, d: .5, spin: 2 }); h.dz = S.dizzy(h.a); });
  d.rot = 0; d.play('down', { hold: true }); S.big = 1; S.sn = snore(S, d); S.bubble(d, 'dots', 1); await S.wait(.1);
}
// 大失敗：老龍醒了
async function wake(S, d, hs) {
  hs.forEach(h => lift(S, h)); await S.wait(.18); S.sn.pop(); d.play('guard', { loop: true }); S.sfx('growl'); S.shake(.14); hs.forEach((h, i) => { h.a.face('right').play('shock'); S.bubble(h.a, i % 2 ? 'sweat' : 'ex', .7); }); S.cam({ zoom: .8, x: .5 }, 5); await S.tween(.5, k => { d.root.position.x = 2.75 - .5 * k; d.sy = d.sx = 1 + .07 * k; }, ease.back); S.bubble(d, 'anger', 1.4); await S.wait(.14);
  d.play('attack', { hold: true, speed: 1.5 }); S.cam({ zoom: .86, x: -.4 }, 7); await S.wait(.26); S.sfx(['fire', 'whoosh_big']); const p = nose(d);
  for (let i = 0; i < 11; i++) { S.fx.burst(p, 'spark', 9, { each: () => ({ cell: 'dot', vx: rand(-13, -7), vy: rand(-3.4, -.4), vz: rand(-.2, .8), s: rand(.5, 1.2), g: 0, drag: 1.1, life: rand(.4, .7), grow: 1.7 }), col: ['#ff7a2c', '#ffc04c', '#ff4a20', '#fff0b0'] }); if (i === 3) { S.flash('#ff8a30', .35); hs.forEach(h => { h.sack.kill(); h.a.setTint('#40363c', .92); h.a.play('panic', { loop: true }); hurt(S, h); S.fx.burst(at(h.a, 1.6), 'coin', 9); }); } S.shake(.12); await S.wait(.05); }
  await seq(S, hs, .05, h => S.arc(h.a, h.home.x - .7, h.home.z, { h: .5, d: .22, anim: 'fly' }).then(() => { h.a.play('down'); h.a.tint[1] = .6; S.sfx('thud', { vol: .6 }); S.every(.3, .6, () => S.fx.burst(at(h.a, .35), 'smoke', 1, { size: .7, col: ['#5a5460', '#8a8490'] })); })); d.play('guard', { loop: true }); S.fx.burst(nose(d), 'smoke', 6, { size: .8, col: ['#5a5460', '#8a8490'] }); S.every(1.2, 1.9, () => S.fx.burst(nose(d), 'smoke', 3, { size: .6, col: '#8a8490' })); await S.wait(.1);
}

