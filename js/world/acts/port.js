// 港口小鎮的小劇場：釣魚大賽（對手是戴草帽的貓）、暴風雨（抱緊木樁等大浪）、幫忙修船（一人補一個洞）
import * as THREE from 'three';
import { ease, rand, pick, rope } from './stage.js';
import { BIG, OK, NG, BAD, good, at, enterHeroes, seq, cheer, sit, coinsPop, coinsTo, hurt } from './common.js';
import { pic } from './forest.js';
import { puffs, confetti } from './market-art.js';
import { item as lit } from './volcano.js';
import { PO } from './port-art.js';

const live = S => S.H.filter(h => !h.gone), by = (hs, ...t) => hs.filter(h => t.includes(h.tier));
const it = (S, n, h, x, y, z, o) => lit(S, PO(n), h, x, y, z, o);
const homes = (S, x0, gap, zs) => { const n = S.H.length; S.H.forEach((h, i) => { h.home = { x: x0[n - 1] - i * gap[n - 1], z: zs[i % zs.length] }; }); };
const halo = (S, p, size, col, { dur = .8, a = .55 } = {}) => { if (S.skipping) return; const q = pic(S, 'halo', size, p.x, p.y, p.z || 0, { mid0: true }); q.mat.blending = THREE.AdditiveBlending; q.mat.color.set(col); q.m.renderOrder = 6; q.opacity = 0; S.tween(dur, k => { q.opacity = a * Math.min(1, k * 7) * (1 - k) ** .7; q.m.scale.setScalar(.8 + k * .3); }).then(() => q.kill()); };
const pop = (S, o, d = .22) => S.tween(d, k => { o.sx = o.sy = Math.max(.02, k); }, ease.back);
// 水花：n 越大越高
const splash = (S, p, n = 18, pow = 1, quiet = false) => { if (!quiet) S.sfx('splash'); S.fx.burst(p, 'water', n, { size: 1.05, pow, floor: p.y - .1 }); S.fx.burst(p, 'smoke', Math.min(5, n >> 2), { col: ['#f4fdff', '#d4f0fa'], size: .62, pow: pow * .6 }); S.fx.ring({ x: p.x, y: p.y, z: p.z }, .8 + n * .05, '#e4faff', { dur: .5 }); };
const drip = (S, a, k = 1) => S.every(.16 / k, .4 / k, () => { if (!a.dead && a.opacity > .5) S.fx.burst(at(a, a.height * rand(.3, .9), rand(-.2, .2)), 'water', 1, { size: .55, pow: .15 }); });

// ==================== 釣魚大賽 ====================
const LR = 1.42; // 釣竿多長
// 一根釣竿：手的位置（隨人動）、角度 ang、線連到浮標
function tackle(S, who, { hx = .26, hy = .72, bx = 1.2, bz = 0, ang = .72 } = {}) {
  const W = S.W, q = { ang, on: true, bob: it(S, 'float', .3, 0, 0, 0, { mid0: true, shadow: false }), rod: it(S, 'rod', LR * 30 / 340, 0, 0, 0, { mid0: true }), y: 0, bend: 0, who }, tip = { x: 0, y: 0, z: 0 }, B = q.b = { x: who.root.position.x + bx, y: W.y, z: W.z + bz }; let ph = rand(0, 6);
  S.loop((dt, t) => { ph += dt; if (!q.on) return; const p = who.root.position, x = p.x + hx, y = p.y + (who.hop || 0) + hy, z = p.z + .14, a = q.ang + Math.sin(ph * 1.7) * .02 + q.bend * Math.sin(t * 46) * .05, c = Math.cos(a), s = Math.sin(a); q.rod.root.position.set(x + c * LR * .42, y + s * LR * .42, z); q.rod.rot = a; tip.x = x + c * LR * .92; tip.y = y + s * LR * .92; tip.z = z; q.bob.root.position.set(B.x + (q.follow ? 0 : Math.sin(ph * .9) * .05), B.y + .06 + Math.sin(ph * 2.3) * .035 + q.y, B.z); });
  q.line = rope(S, () => [q.on ? tip : { x: 0, y: -30, z: 0 }, q.on ? q.bob.root.position : { x: 0, y: -30, z: 0 }, q.bend ? .02 : .28], { col: '#f6f2e8', n: 7, w: .02 }); q.line.castShadow = false; return q;
}
const letGo = q => { q.on = false; q.rod.kill(); q.bob.kill(); };
export const fishing = {
  mark: 'well', sheets: [],
  async setup(S) {
    const sp = S.mark.spot; S.W = sp ? { y: sp[1], z: sp[2] } : { y: 0, z: -1.9 }; homes(S, [-1.7, -1.0, -.62, -.38], [0, 1.95, 1.65, 1.42], [-.55, .15, -.6, .1]);
    const c = S.cat = it(S, 'catf', 1.62, 3.35, 0, -.35); S.loop((dt, t) => { if (!c.fly) { c.sy = 1 + Math.sin(t * 2) * .012; } }); S.catT = tackle(S, { root: c.root, hop: 0 }, { hx: -.12, hy: .72, bx: 1.25, bz: .2, ang: .86 });
    await enterHeroes(S, { v: 6.2 }); await seq(S, S.H, .1, async h => { const a = h.a; a.face('right').play('attack', { speed: 1.5, hold: true }); await S.wait(.14); S.sfx('whoosh', { vol: .6 }); h.t = tackle(S, a, { bz: (h.i % 2) * .45 }); const B = h.t.b, tx = B.x, tz = B.z, ty = B.y; await S.tween(.3, k => { B.x = tx - 1.0 * (1 - k); B.y = ty + (1 - k) * 1.4 + Math.sin(k * Math.PI) * .9; B.z = tz + (1 - k) * 3; }); splash(S, { x: tx, y: ty, z: tz }, 7, .6, h.i > 0); a.play('give'); });
    S.bubble(c, 'note', 1); S.every(.7, 1.3, () => { if (S.phase > 1) return; const h = pick(live(S)); if (h?.t?.on) S.fx.ring({ x: h.t.b.x, y: S.W.y, z: h.t.b.z }, .75, '#dff6ff', { dur: .7 }); }); S.every(1.6, 2.8, () => { if (S.phase) return; const h = pick(live(S)); if (h) S.bubble(h.a, pick(['note', 'dots', 'star']), .9); });
  },
  // 水底有黑影游過去，每個人的浮標都在抖
  async roll(S) {
    S.phase = 1; S.cam({ zoom: .92, x: .1 }, 2); S.sfx('drip'); const L = live(S);
    [0, 1, 2].forEach(i => { const f = it(S, i ? 'fish0' : 'king', i ? .8 : 1.5, -7 - i * 2.2, S.W.y + .04, S.W.z + .1 + (i % 2) * .55, { floor: true, lit: false }); f.mat.color.set('#0c3c66'); f.opacity = .42; S.loop(dt => { f.root.position.x += dt * (4.4 - i * .5); if (f.root.position.x > 9) f.root.position.x = -9; if (S.phase > 1) f.opacity = Math.max(0, f.opacity - dt * 2); }); });
    L.forEach(h => { h.a.play('pull'); h.lk = S.loop((dt, t) => { h.t.y = -.05 + Math.sin(t * 13 + h.i * 2) * .06; h.t.bend = .3; }); h.sw = S.every(.3, .55, () => S.fx.burst({ x: h.t.b.x, y: S.W.y + .05, z: h.t.b.z }, 'water', 2, { size: .6, pow: .5 })); }); S.every(.5, .9, () => { if (S.phase === 1) { const h = pick(L); if (h) S.bubble(h.a, pick(['ex', 'sweat']), .5); } });
  },
  async result(S) {
    S.phase = 2; const hs = live(S), win = by(hs, OK, BIG)[0], ng = by(hs, NG), bad = by(hs, BAD), miss = by(hs, 'miss'); hs.forEach(h => { h.lk?.(); h.sw?.(); h.t.y = 0; h.t.bend = 0; h.a.bub?.end(); }); S.cam({ zoom: .86, x: .25 }, 4);
    const P = []; ng.forEach((h, i) => P.push(S.wait(i * .22).then(() => FI[NG](S, h)))); bad.forEach((h, i) => P.push(S.wait(.15 + i * .3).then(() => FI[BAD](S, h, i)))); if (win) P.push(S.wait(ng.length || bad.length ? .5 : .1).then(() => FI[win.tier](S, win)));
    else P.push(S.wait(.8).then(async () => { const t = S.catT, f = it(S, 'fish1', .62, t.b.x, S.W.y, t.b.z, { mid0: true }); splash(S, { x: t.b.x, y: S.W.y, z: t.b.z }, 16); t.ang = 1.35; t.on = false; t.bob.kill(); await S.arc(f, 3.35, -.2, { h: 1.7, d: .55, y: 1.86, spin: -1, anim: null }); S.sfx('good'); f.rot = .1; S.bubble(S.cat, 'star', 0); S.loop((dt, k) => { S.cat.hop = Math.abs(Math.sin(k * 6)) * .06; f.hop = S.cat.hop; f.rot = Math.sin(k * 12) * .12; }); }));
    miss.forEach((h, i) => P.push(S.wait(1.15 + i * .12).then(() => { h.t.ang = .2; h.a.play('sad'); S.bubble(h.a, 'dots', 0); }))); await Promise.all(P); S.cam({ x: .15 }, 2);
  },
};
const FI = {
  // 魚跳出來，自己跳進懷裡
  async [OK](S, h) { const a = h.a, t = h.t, b = { x: t.b.x, y: S.W.y, z: t.b.z }; S.bubble(a, 'ex', .3); t.y = -.3; splash(S, b, 8, .7); a.play('pull'); t.bend = 1; S.tween(.45, k => { t.ang = .72 + k * .55; }); await S.wait(.45); const f = it(S, 'fish0', .86, b.x, b.y, b.z, { mid0: true }); splash(S, b, 26, 1.25); letGo(t); S.sfx('slide_up'); a.play('happy'); await S.arc(f, a.root.position.x, a.root.position.z + .06, { h: 1.7, d: .58, y: a.height + .42, spin: -1, anim: null }); S.sfx(['item', 'good']); S.squash(a, .2, .2); cheer(S, h); S.loop((dt, k) => { const p = a.root.position; f.root.position.set(p.x, a.height + .42, p.z + .06); f.hop = a.hop; f.rot = Math.sin(k * 15) * .13; }); S.every(.2, .5, () => S.fx.burst({ x: a.root.position.x + rand(-.4, .4), y: a.height + .3, z: .2 }, 'water', 1, { size: .5, pow: .3 })); S.fx.burst(at(a, 1.8), 'star', 12); await S.wait(.4); },
  // 比人還大的魚王飛過棧橋，整座棧橋跳起來；釣到的人站在牠背上
  async [BIG](S, h) {
    const a = h.a, t = h.t, b = { x: t.b.x, y: S.W.y, z: t.b.z }; S.bubble(a, 'ex', .5); S.sfx('rumble'); S.shake(.12); a.play('pull'); t.bend = 1.4; S.tween(.6, k => { t.ang = .72 - k * .7 + Math.sin(k * 40) * .05; }); const bb = S.every(.05, .1, () => S.fx.burst({ x: b.x + rand(-1, 1), y: b.y, z: b.z + rand(-.3, .3) }, 'smoke', 1, { col: '#eefcff', size: .5, pow: .5 })); await S.wait(.7); bb(); letGo(t);
    const K = it(S, 'king', 2.15, b.x, b.y - 1.2, b.z - .2); S.sfx(['splash', 'heavy', 'whoosh_big']); S.shake(.34); S.stop(.08); for (const d of [-.9, 0, .9]) splash(S, { x: b.x + d, y: b.y, z: b.z }, 24, 1.8 - Math.abs(d) * .4, true); S.slow(.45, 420); K.rot = .5; const lx = S.H.length > 2 ? 1.95 : 1.6; S.cat.fly = 1; letGo(S.catT);
    S.wait(.5).then(() => { S.bubble(S.cat, 'ex', .3); }); await S.tween(.86, k => { K.root.position.set(b.x + (lx - b.x) * k, b.y - 1.2 + (1.2 - b.y) * k + Math.sin(k * Math.PI) * 2.0, b.z - .2 + (.25 - b.z + .2) * k); K.rot = .55 - k * .62; }); K.rot = 0; S.sfx(['heavy', 'thud']); S.shake(.5); S.squash(K, .24, .3); S.fx.burst({ x: lx, y: 0, z: .5 }, 'dust', 20, { size: 1.6, spread: 2 }); splash(S, { x: lx, y: .1, z: .6 }, 24, 1.1); S.arc(S.cat, 5.0, -.6, { h: 1.1, d: .5, anim: null }).then(() => S.squash(S.cat, .2, .2)); live(S).forEach(q => { if (q !== h) S.hop(q.a, .5, .34); });
    S.loop((dt, k) => { K.sy = 1 + Math.sin(k * 7) * .018; K.rot = Math.max(0, Math.sin(k * 2.2) - .8) * .3; }); S.sfx('hop'); await S.arc(a, lx - .15, .3, { h: 1.5, d: .5, y: 1.62, spin: 1 }); S.sfx(['great', 'cheer']); cheer(S, h, { big: true }); S.loop(() => { a.root.position.y = 1.62 + (K.sy - 1) * 1.7; }); halo(S, { x: lx, y: 2.6, z: -.6 }, 5, '#ffe9a0', { dur: 1.5, a: .5 }); confetti(S, 46, lx); S.fx.burst(at(a, 1.4), 'star', 18); await S.wait(.4);
  },
  // 用力一拉：一隻舊靴子正中腦門
  async [NG](S, h) { const a = h.a, t = h.t, b = { x: t.b.x, y: S.W.y, z: t.b.z }; S.bubble(a, 'star', .3); a.play('pull'); t.bend = 1; S.tween(.4, k => { t.ang = .72 + k * .5; }); await S.wait(.4); const f = it(S, 'boot', .56, b.x, b.y, b.z, { mid0: true }); splash(S, b, 14, .9); letGo(t); a.play('happy'); await S.arc(f, a.root.position.x + .06, a.root.position.z + .08, { h: 1.6, d: .52, y: a.height + .2, spin: -2, anim: null }); S.sfx(['hit', 'slime']); S.fx.hit(at(a, a.height), 1.2, '#ffe0a0'); hurt(S, h); a.play('shock'); S.squash(a, .3, .22); await S.wait(.28); a.play('sad'); S.bubble(a, 'dots', 0, { up: .34 }); S.loop(() => { const p = a.root.position; f.root.position.set(p.x + .04, a.height + .13, p.z + .08); f.hop = a.hop; f.rot = -.24; }); S.every(.4, .8, () => S.fx.burst(at(f, .1), 'water', 1, { size: .6, pow: .2 })); await S.wait(.2); },
  // 被魚拖下水，還被拖著在海上滑了一圈
  async [BAD](S, h, i = 0) {
    const a = h.a, t = h.t, b = { x: t.b.x, y: S.W.y, z: t.b.z }, r = a.root.position; S.bubble(a, 'ex', .4); a.play('pull'); t.bend = 1.5; S.sfx(['ex', 'slide_down']); S.tween(.5, k => { t.ang = .72 - k * .95; }); const x0 = r.x, z0 = r.z, du = S.every(.05, .08, () => S.fx.burst(at(a), 'dust', 1)); await S.tween(.55, k => { r.x = x0 + .5 * k; r.z = z0 + (-1.75 - z0) * k * k; a.rot = -.22 * k; }); du(); a.rot = 0; letGo(t); hurt(S, h);
    await S.arc(a, b.x, b.z, { h: .9, d: .34, y: b.y - 1.0, spin: -.5, anim: 'fly' }); splash(S, b, 30, 1.4); S.shake(.18); a.rot = 0; a.noShadow = true; const f = it(S, 'fish1', 1.05, b.x + 1.1, b.y - .2, b.z, { mid0: true }); a.play('panic', { loop: true }); let v = 1, x = b.x, on = true; const xr = 4.6 - i * .5, xl = -4.4 + i * .5;
    S.loop((dt, k) => { if (!on) { r.y = b.y - .72 + Math.sin(k * 2.6 + i) * .05; f.root.position.y = b.y - .1 + Math.max(0, Math.sin(k * 3.4)) * .75; f.rot = f.sx * Math.cos(k * 3.4) * .7; return; } x += v * dt * 7.4; if (x > xr) v = -1; if (x < xl) v = 1; r.x = x; r.y = b.y - .42 + Math.abs(Math.sin(k * 11)) * .14; r.z = b.z - .1; a.face(v > 0 ? 'right' : 'left'); f.sx = v; f.root.position.set(x + v * 1.25, b.y + .06 + Math.abs(Math.sin(k * 7)) * .3, b.z); f.rot = Math.cos(k * 7) * .3 * v; if (Math.random() < dt * 32) S.fx.burst({ x: x - v * .3, y: b.y, z: b.z + .1 }, 'water', 3, { size: .8, pow: .8, vx: -v * 2 }); });
    S.sfx('dash'); await S.wait(1.35); S.sfx('splash'); on = false; a.face('down').play('sad'); r.x = Math.max(-3.4, Math.min(.4, x)); f.root.position.x = r.x + 1.3; f.sx = -1; S.bubble(a, 'sweat', 0); S.every(.5, .9, () => S.fx.ring({ x: r.x, y: b.y, z: b.z }, 1.2, '#dff6ff', { dur: .8 })); await S.wait(.25);
  },
};

// ==================== 暴風雨 ====================
export const storm = {
  mark: 'barn', sheets: [],
  async setup(S) {
    S.world.setMood(S.mark.mood || null, { instant: true }); homes(S, [-1.4, -.7, -.15, .3], [0, 2.0, 1.75, 1.5], [.1, -.55, .25, -.45]); S.rain = 1; S.wind = 1;
    // 兩層雨、海上一排一排的浪、閃電
    const R = [[-1.6, 11, 1.5, .55], [1.7, 8, 1.1, .8]].map(([z, hh, rep, op], i) => { const o = it(S, 'rain', hh, 0, 3.4, z, { mid0: true, lit: false, front: !!i }), m = o.mat.map; m.wrapS = m.wrapT = THREE.RepeatWrapping; o.sx = 2; m.repeat.set(2 * rep, rep); o.op = op; return o; }); S.loop((dt, t) => { const m = R[0].mat.map; m.offset.x = (t * .55) % 1; m.offset.y = (t * 1.9) % 1; R.forEach(o => { o.opacity = o.op * S.rain; }); });
    const V = [0, 1, 2, 3].map(i => { const w = it(S, 'wave', 3.1 + (i % 2) * .5, -9 + i * 5.4, -2.5, -8.4 - (i % 2) * .5, { shadow: false }); w.mat.color.set('#a8bcd8'); return w; }); S.loop((dt, t) => V.forEach((w, i) => { const p = w.root.position; p.x += dt * (1.3 + S.wind * .9); if (p.x > 11) p.x -= 21.6; p.y = -2.7 + Math.sin(t * 1.5 + i * 1.9) * .4 + S.wind * .25; }));
    S.bolt = S.every(1.7, 3.4, () => { if (S.rain < .5) return; S.flash('#dce8ff', .42); S.sfx('rumble'); });
    S.H.forEach(h => { h.po = it(S, 'post', 1.5, h.home.x + .42, -.06, h.home.z + .04); });
    await enterHeroes(S, { v: 6.4 }); live(S).forEach(h => { h.a.face('right').play('pull'); S.sfx('rope', { vol: .5 }); h.lean = S.loop((dt, t) => { if (h.free) return; h.a.rot = -.07 * S.wind - .035 * Math.sin(t * 9 + h.i) * S.wind; }); });
    S.every(.12, .3, () => { if (S.rain > .5) S.fx.burst({ x: rand(-6, 6), y: .03, z: rand(-1, 1.6) }, 'water', 2, { size: .5, pow: .35 }); }); S.every(.5, 1.1, () => { if (S.wind > .5) S.fx.burst({ x: -7, y: rand(.6, 2.6), z: rand(-1, 1) }, 'leaf', 1, { vx: 7, pow: .4 }); }); S.every(1.2, 2, () => { if (S.phase) return; const h = pick(live(S)); if (h) S.bubble(h.a, pick(['sweat', 'ex']), .7); });
  },
  // 小浪先一道一道打過來
  async roll(S) {
    S.phase = 1; S.wind = 2; S.cam({ zoom: .94 }, 2); (async () => { for (let n = 0; S.phase === 1 && n < 9; n++) { const w = it(S, 'wave', 1.5, -9, -.25, 1.1, { shadow: false }); S.sfx('whoosh', { vol: .7 }); await S.tween(.85, k => { w.root.position.x = -9 + 18 * k; live(S).forEach(h => { if (h.hitN !== n && w.root.position.x > h.home.x) { h.hitN = n; splash(S, at(h.a, .3, -.2), 9, .9, h.i > 0); S.shakeA(h.a, .06, .25); S.shake(.07); } }); }); w.kill(); } })();
  },
  async result(S) {
    S.phase = 2; const hs = live(S), any = hs.some(h => good(h.tier)); hs.forEach(h => h.a.bub?.end()); S.cam({ zoom: 1.12, y: .5 }, 3); S.sfx('rumble'); S.shake(.2); hs.forEach(h => S.bubble(h.a, 'ex', .5));
    // 一面牆那麼高的大浪
    const w = it(S, 'wave', 5.9, -15, -.7, 1.5, { shadow: false, lit: false, front: true }), foam = [0, 1].map(i => { const f = it(S, 'foam', 3.0, -16 - i * 2, -2.2, 1.6 + i * .1, { shadow: false, lit: false, front: true }); return f; }); w.mat.color.set('#c4d4ec'); foam.forEach(f => f.mat.color.set('#d8e4f4')); await S.wait(.25); S.sfx('whoosh_big'); let crash = false;
    const late = []; await S.tween(1.0, k => { const x = -15 + 28 * k; w.root.position.x = x; w.root.position.y = -.7 + Math.sin(k * Math.PI) * .4; foam.forEach((f, i) => { f.root.position.x = x - 2.2 - i * 3; f.root.position.y = -2.2 + Math.sin(k * 9 + i) * .15; }); hs.forEach(h => { if (h.gulp || x < h.home.x - .3) return; h.gulp = true; if (!crash) { crash = true; S.sfx(['splash', 'heavy']); S.shake(.5); S.flash('#eaf8ff', .5); } splash(S, at(h.a, .5), 22, 1.4, true); ST[h.tier].swallow(S, h); }); });
    w.kill(); foam.forEach(f => f.kill()); puffs(S, { x: 5, y: .4, z: 1 }, 6, { col: '#eefaff', spread: 1.4 }); S.cam({ zoom: .9 }, 4); await S.wait(.12); if (any) { S.wind = .3; S.tween(1.2, k => { S.rain = 1 - k; }); S.bolt(); } hs.forEach((h, i) => late.push(S.wait(i * .1).then(() => ST[h.tier].after(S, h, i)))); await Promise.all(late); S.cam({}, 2);
  },
};
const ST = {
  // 動也不動，手上還多了一條魚
  [BIG]: { swallow(S, h) { h.free = true; h.a.rot = 0; h.a.face('down').play('guard'); }, async after(S, h) { const a = h.a, p = a.root.position, x = p.x; S.sfx('great'); halo(S, { x, y: 1.1, z: -.5 }, 4.6, '#fff0b8', { dur: 1.6, a: .7 }); await S.wait(.25); const f = it(S, 'fish1', .82, x + 1.6, 3.6, p.z + .1, { mid0: true }); await S.arc(f, x, p.z + .08, { h: .5, d: .4, y: a.height + .4, spin: -1, anim: null }); S.sfx('item'); S.squash(a, .16, .18); cheer(S, h, { big: true }); S.loop((dt, k) => { f.root.position.set(p.x, a.height + .4, p.z + .08); f.hop = a.hop; f.rot = Math.sin(k * 15) * .14; }); S.fx.burst(at(a, 1.8), 'star', 14); drip(S, a, .6); await S.wait(.3); } },
  // 還抱著木樁，全身滴水、打噴嚏
  [OK]: { swallow(S, h) { h.a.setTint('#78b4e8', .22); }, async after(S, h) { const a = h.a; h.free = true; a.rot = 0; drip(S, a, 1.6); await S.wait(.1); a.face('down').play('happy'); await S.tween(.34, k => { a.rot = Math.sin(k * 40) * .13 * (1 - k); if (Math.random() < .5) S.fx.burst(at(a, 1.1), 'water', 3, { size: .7, pow: 1.1 }); }); a.rot = 0; S.sfx('good'); cheer(S, h); await S.wait(.3); S.every(1.6, 2.4, () => { S.fx.burst(at(a, 1.0, .3), 'smoke', 2, { size: .4, vx: 1.6 }); S.hop(a, .1, .14); }); } },
  // 被捲走，再被海「呸」地吐回來，臉上黏著一隻海星
  [NG]: { swallow(S, h) { h.free = true; h.a.rot = 0; h.a.opacity = 0; S.bubble(h.a, 'ex', .2); }, async after(S, h, i) { const a = h.a, p = a.root.position, x = h.home.x + 1.0; await S.wait(.15); p.set(S.offX(7), 1, .4); a.opacity = 1; a.face('left'); S.sfx(['splash', 'fly']); S.fx.burst({ x: 5.4, y: .6, z: .6 }, 'water', 22, { pow: 1.3, vx: -3 }); await S.arc(a, x, h.home.z + .55, { h: 1.9, d: .62, spin: 2, anim: 'fly' }); a.play('sit'); hurt(S, h); S.sfx(['thud', 'slime']); S.shake(.16); S.squash(a, .34, .22); splash(S, at(a, .1), 12, .8, true); a.setTint('#78b4e8', .22); const st = it(S, 'starf', .44, 0, 0, 0, { mid0: true, shadow: false }); S.loop((dt, t) => { st.root.position.set(p.x - .02, p.y + a.hop + .98, p.z + .16); st.rot = Math.sin(t * 3 + i) * .16; }); pop(S, st); h.dz = S.dizzy(a, 2); drip(S, a, 1.5); for (let k = 0; k < 3; k++) S.wait(.3 + k * .35).then(() => S.fx.burst(at(a, .75, .2), 'water', 5, { size: .7, vx: 1.4, pow: .7 })); await S.wait(.4); } },
  // 被沖到隔壁的小島，再自己游回來
  [BAD]: { swallow(S, h) { h.free = true; h.a.rot = 0; h.a.opacity = 0; }, async after(S, h, i) {
    const a = h.a, p = a.root.position, ix = 5.6 - (i % 2) * .5, sea = -1.35, z = -8.0; if (!S.isle) { S.isle = it(S, 'isle', 2.5, 5.75, sea - .12, z - .2, { shadow: false }); S.isle.mat.color.set('#d8e4f8'); pop(S, S.isle, .3); } await S.wait(.15); p.set(ix, sea + .55, z); a.root.scale.setScalar(.62); a.opacity = 1; a.noShadow = true; a.face('down').play('panic', { loop: true }); S.bubble(a, 'ex', .8); S.sfx('ex'); S.hop(a, .4, .2, 3); await S.wait(.6);
    S.sfx('splash'); a.face('left').play('run', { loop: true }); await S.arc(a, ix - 1.1, z + .4, { h: .8, d: .3, y: sea - .5, anim: 'fly' }); splash(S, { x: ix - 1.1, y: sea, z: z + .4 }, 14, .8, true); a.play('panic', { loop: true }); const x1 = 4.9, sp = S.every(.06, .1, () => S.fx.burst({ x: p.x, y: sea, z: p.z + .1 }, 'water', 2, { size: .6, pow: .7 })); await S.tween(.5, k => { p.x = ix - 1.1 + (x1 + 1.2 - ix + 1.1) * k; p.y = sea - .5 + Math.abs(Math.sin(k * 14)) * .16; }); sp(); a.opacity = 0; await S.wait(.1);
    p.set(5.3, -.9, 1.2 - (i % 2) * .9); a.root.scale.setScalar(1); a.opacity = 1; a.noShadow = false; a.setTint('#78b4e8', .25); a.face('left'); await S.arc(a, 3.7 - (i % 2) * 1.1, 1.0 - (i % 2) * .8, { h: .9, d: .34, anim: 'fly' }); a.play('prone'); hurt(S, h); S.sfx('thud'); S.squash(a, .3, .2); splash(S, at(a, .1), 14, .8); h.dz = S.dizzy(a, 4); drip(S, a, 1.6); await S.wait(.3); } },
  miss: { swallow() {}, async after() {} },
};

// ==================== 幫忙修船 ====================
const BX = .85, BH = 3.55; // 漁船的位置、多高
export const repair = {
  mark: 'field', sheets: ['guest2'],
  async setup(S) {
    const n = S.H.length, xs = [[.3], [1.7, -.4], [2.35, .7, -.95], [2.7, 1.15, -.4, -1.95]][n - 1]; S.H.forEach((h, i) => { h.home = { x: xs[i], z: -.85 + (i % 2) * .16 }; });
    // 船跟著水浮沉；洞、補丁都黏在船身上（座標是「離船多遠」）
    const B = S.boat = it(S, 'boat0', BH, BX, -.5, -2.25), st = S.st = { y: 0, rot: 0, on: true }; S.stuck = []; S.loop((dt, t) => { const y = -.5 + st.y + Math.sin(t * 1.7) * .04, r = st.rot + Math.sin(t * 1.2) * .012; B.root.position.y = y; B.rot = r; if (S.nu) { S.nu.root.position.y = y; S.nu.rot = r; } for (const q of S.stuck) { const c = Math.cos(r), s = Math.sin(r); q.o.root.position.set(BX + q.x * c - q.y * s, y + q.x * s + q.y * c, -2.25 + q.z); q.o.rot = r + (q.r || 0); } });
    S.glue = (name, h, x, y, z, r = 0) => { const o = it(S, name, h, 0, -9, 0, { mid0: true, shadow: false }), q = { o, x, y, z, r }; S.stuck.push(q); return q; }; S.H.forEach((h, i) => { h.hole = S.glue('hole', .6, h.home.x + .80 - BX, 1.2 + (i % 2) * .14, .05, i * 1.3); });
    S.jet = (q, k = 1, dir = 1) => S.every(.05, .1, () => { const p = q.o.root.position; if (p.y > -.2) S.fx.burst({ x: p.x, y: p.y, z: p.z + .15 }, 'water', 2, { size: .72, pow: .32, each: () => ({ vx: rand(-.3, .9) * dir, vy: rand(.6, 1.5) * k, vz: rand(1.4, 2.4) * k }) }); });
    S.H.forEach(h => { h.leak = S.jet(h.hole, .8); }); const f = S.man = S.npc('guest2', 5.1, -.2, 'left'); f.play('sad'); S.bubble(f, 'sweat', 0);
    S.H.forEach(h => { h.a.noShadow = false; }); await enterHeroes(S, { v: 6.6 }); live(S).forEach(h => { h.a.face('right').play('kneel'); h.ml = it(S, 'mallet', .62, 0, 0, 0, { mid0: true }); h.sw = 0; S.loop(() => { const p = h.a.root.position, a = .5 - h.sw * 1.35, d = h.a.dir === 'left' ? -1 : 1; if (h.ml.dead) return; h.ml.root.position.set(p.x + d * (.36 + Math.sin(-a) * -.12), p.y + h.a.hop + .74 + Math.cos(a) * .16, p.z + .12); h.ml.rot = -a * -.9 * d - .5; }); }); S.sfx('plank'); f.play('point'); S.bubble(f, 'ex', .7);
  },
  // 叮叮咚咚，一人補一個
  async roll(S) { S.phase = 1; S.cam({ zoom: .92, x: .25 }, 2); live(S).forEach((h, i) => { let t = i * .11; h.ham = S.loop(dt => { const o = t; t += dt * 2.9; const k = t % 1; h.sw = k < .55 ? k / .55 * .8 : 1 - (k - .55) / .45 * 1; if (o % 1 < .6 && k >= .6) { S.sfx(i % 2 ? 'plank' : 'hit', { vol: .45 }); const p = h.hole.o.root.position; S.fx.burst({ x: p.x - .1, y: p.y, z: p.z + .2 }, 'spark', 4, { col: ['#fff2c0', '#ffc860'], size: .8 }); S.shakeA(h.a, .02, .1); } }); }); },
  async result(S, ev) {
    S.phase = 2; const hs = live(S), T = ev?.groupTier && ev.groupTier !== 'miss' ? ev.groupTier : hs[0]?.tier || OK, f = S.man; S.cam({ zoom: .88, x: .35 }, 4); f.bub?.end();
    const patchAll = () => seq(S, hs, .13, async h => { h.leak?.(); h.leak = null; const q = h.hole, p = S.glue('patch', .74, q.x, q.y, .08, (h.i % 2 ? 1 : -1) * .1); await pop(S, p.o, .2); q.o.kill(); S.stuck.splice(S.stuck.indexOf(q), 1); S.sfx('plank'); S.fx.burst({ x: p.x + BX, y: 1, z: -2 }, 'star', 4); });
    const stop = () => hs.forEach(h => { h.ham?.(); h.sw = 0; }); 
    if (T === OK) { await patchAll(); stop(); S.fx.ring({ x: BX, y: -.05, z: -2.1 }, 4, '#e4faff'); S.sfx('good'); S.tween(.8, k => { S.st.y = Math.sin(k * Math.PI) * .22; }); S.squash(S.boat, .05, .3); f.play('cheer', { loop: true }); S.hop(f, .2, .24, 2); hs.forEach((h, i) => { h.ml.kill(); S.wait(i * .06).then(() => cheer(S, h)); coinsTo(S, at(f, 1), h, 6); }); await S.wait(.7); }
    else if (T === BIG) {
      await patchAll(); stop(); S.sfx('charge'); halo(S, { x: BX, y: 1.2, z: -1.9 }, 6, '#fff4c0', { dur: 1, a: .8 }); puffs(S, { x: BX, y: .8, z: -1.9 }, 14, { size: 1.2, spread: 1.8 }); await S.wait(.3); S.boat.opacity = 0; S.stuck.forEach(q => q.o.kill()); S.stuck.length = 0; const n = S.nu = it(S, 'boat1', BH * 362 / 322 * 1.06, BX, -.5, -2.24); S.sfx(['great', 'bell', 'cheer']); S.flash('#fff6d0', .4); S.squash(n, .12, .34); S.fx.burst({ x: BX, y: 2, z: -1.8 }, 'star', 26, { spread: 2 }); confetti(S, 56, BX);
      S.every(.25, .6, () => S.fx.burst({ x: BX + rand(-2.2, 2.2), y: rand(.4, 2.6), z: -2 }, 'star', 1, { size: .8 })); f.play('shock'); S.bubble(f, 'heart', 0); await S.wait(.2); hs.forEach((h, i) => { h.ml.kill(); S.wait(i * .07).then(() => cheer(S, h, { big: true })); }); const c = it(S, 'sack', 1.15, 4.8, 0, .15); await S.arc(c, 4.05, .45, { h: 1.6, d: .42, anim: null }); f.play('cheer', { loop: true }); S.sfx(['heavy', 'coins']); S.shake(.14); S.squash(c, .24, .24); coinsPop(S, { x: 4.05, y: 1.1, z: .5 }, 20); hs.forEach(h => coinsTo(S, { x: 4.05, y: 1, z: .5 }, h, 6)); await S.wait(.35);
    } else if (T === NG) {
      await patchAll(); stop(); const h = hs[0]; await S.wait(.12); h.sw = .9; await S.wait(.12); h.sw = 0; S.sfx(['heavy', 'stone']); S.shake(.16); await S.wait(.1); const xs = hs.map(q => q.home.x + .08 - BX); S.bubble(h.a, 'dots', .4); await S.wait(.28); S.sfx('burst'); await seq(S, hs, .1, async (q, i) => { const o = S.glue('hole', .7, xs[i], 1.1, .12, i); o.o.m.renderOrder = 1; pop(S, o.o, .16); S.jet(o, 1.5, .3); q.ml.kill(); S.fx.burst({ x: o.x + BX, y: .9, z: -1.9 }, 'straw', 5); S.sfx('splash'); q.a.setTint('#78b4e8', .2); await S.arc(q.a, q.home.x - .1, .35 + (i % 2) * .35, { h: .8, d: .32, anim: 'fly' }); sit(S, q); drip(S, q.a, 1.4); }); f.play('sad'); S.bubble(f, 'dots', 0); S.tween(1, k => { S.st.y = -.14 * k; S.st.rot = -.04 * k; }); await S.wait(.4);
    } else {
      stop(); S.sfx(['plank', 'ex']); hs.forEach(h => { h.leak?.(); S.jet(h.hole, 1.7); S.bubble(h.a, 'ex', .5); h.a.play('shock'); }); f.play('shock'); S.shake(.2); await S.wait(.35); hs.forEach((h, i) => { h.ml.kill(); S.arc(h.a, h.home.x - .25, .35 + (i % 2) * .4, { h: .6, d: .3, anim: 'jump' }).then(() => h.a.face('right').play('shock')); }); S.sfx('slide_down'); const bb = S.every(.03, .07, () => S.fx.burst({ x: BX + rand(-2, 2), y: -.08, z: -1.9 }, 'smoke', 1, { col: ['#f0fcff', '#c4ecf8'], size: .6, pow: .6 })); await S.tween(1.25, k => { S.st.y = -3.1 * k * k; S.st.rot = -.24 * Math.sin(k * 1.6); }, ease.lin); bb(); S.boat.opacity = 0; S.stuck.forEach(q => { q.o.opacity = 0; }); splash(S, { x: BX, y: -.05, z: -2 }, 26, 1.2); S.sfx('awful');
      const m = it(S, 'sunk', 1.35, hs.length > 1 ? (hs[0].home.x + hs[1].home.x) / 2 - .25 : hs[0].home.x + 1.1, -1.2, -2.2); S.tween(.4, k => { m.root.position.y = -1.2 + 1.02 * k; }, ease.back).then(() => S.loop((dt, t) => { m.rot = Math.sin(t * 2) * .06; m.hop = Math.sin(t * 2.6) * .03; })); hs.forEach(h => { hurt(S, h); h.a.face('down').play('sad'); S.bubble(h.a, 'dots', 0); }); f.play('panic'); S.bubble(f, 'anger', 0); const b = it(S, 'bill', .7, 4.55, 1.1, -.1, { mid0: true, shadow: false }); pop(S, b); S.loop((dt, t) => { b.rot = Math.sin(t * 9) * .1; b.root.position.y = 1.15 + Math.abs(Math.sin(t * 5)) * .08; }); await S.wait(.45);
    } S.cam({ x: .2 }, 2);
  },
};

// ==================== 海盜（戰鬥）====================
// 大失敗：被五花大綁吊在桅杆上，太陽曬得直冒汗，海盜在下面跳舞（battle.js 會來拿）
export async function tied(S, hs) {
  const ship = S.mark.mood === 'port_battle', X = ship ? -2.7 : -2.4, Z = ship ? -1.95 : -.7; if (!ship) it(S, 'post', 4.2, X, 0, Z - .1); const n = hs.length, at4 = [[[0, .35]], [[-.42, .25], [.42, .25]], [[-.42, .2], [.42, .2], [0, 1.45]], [[-.42, .2], [.42, .2], [-.42, 1.5], [.42, 1.5]]][Math.min(4, n) - 1];
  await seq(S, hs, .14, async (h, i) => { const a = h.a, [dx, y] = at4[i % 4]; h.dz?.(); a.bub?.end(); S.sfx('rope'); a.noShadow = true; await S.arc(a, X + dx, Z + .1, { h: 1.1, d: .36, y, spin: 1, anim: 'fly' }); a.rot = 0; a.face('down').play('sad'); S.squash(a, .14, .18); });
  const top = n > 2 ? 2 : 1; for (let k = 0; k < top; k++) { const b = it(S, 'bind', .74, X, .42 + k * 1.25, Z + .3, { shadow: false }); b.sx = n < 2 ? .62 : 1; S.squash(b, .3, .24); S.sfx('grunt_rope'); }
  const sun = pic(S, 'sun', 1.5, X - 1.5, 2.75, Z - .4, { mid0: true, solid: true }); S.loop((dt, t) => { sun.m.rotation.z = t * .35; sun.m.scale.setScalar(1 + Math.sin(t * 3) * .04); }); halo(S, { x: X - 1.5, y: 2.75, z: Z - .5 }, 5, '#ffb050', { dur: 2.4, a: .7 });
  S.every(.16, .34, () => { const h = pick(hs); if (!h.a.dead) S.fx.burst(at(h.a, h.a.height * .9), 'sweat', 1); }); hs.forEach((h, i) => S.loop((dt, t) => { h.a.rot = Math.sin(t * 2.6 + i) * .035; })); S.bubble(hs[0].a, 'sweat', 0); await S.wait(.2);
}
