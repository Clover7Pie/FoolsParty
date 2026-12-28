// 魔王城：最後一戰，三回合。鐵拳 → 謎之咒語 → 魔王的寶座。
// S.fin = { round, score }（這一回合之前的分數，theatre.js 給的）：第三回合演完，總分到 3 就接「最後一擊」，不到就演收場或打輸。
import { ease, rand, pick } from './stage.js';
import { BIG, OK, NG, BAD, good, at, enterHeroes, seq, cheer, launch, strike, jobCol, hurt, sit } from './common.js';
import { item } from './volcano.js';
import { RULES } from '../../data.js';

const live = S => S.H.filter(h => !h.gone), R = '#ff3a60', V = '#9a4aff', HOME = { x: 3.1, z: -.1 }, STEP = { [BIG]: 2, [OK]: 1, [NG]: 0, [BAD]: -1 };
const total = (S, ev) => (S.fin?.score || 0) + (STEP[ev.groupTier] || 0), last = S => (S.fin?.round ?? 0) >= 2;

// ---------- 小道具的圖（跟人物一樣有描邊） ----------
const INK = '#2a1420', path = (g, d, f, w = 5) => { const p = new Path2D(d); if (f) { g.fillStyle = f; g.fill(p); } if (w) { g.strokeStyle = INK; g.lineWidth = w; g.lineJoin = g.lineCap = 'round'; g.stroke(p); } };
const cv = {}, make = (k, w, h, f) => () => { if (!cv[k]) { const c = cv[k] = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d')); } return cv[k]; };
const oval = (x, y, a, b = a) => `M${x - a} ${y}a${a} ${b} 0 1 0 ${a * 2} 0a${a} ${b} 0 1 0 ${-a * 2} 0Z`;
const frogArt = make('frog', 260, 210, g => {
  path(g, 'M40 196C4 196 4 150 34 136C30 110 54 96 82 110L96 176C96 190 70 198 40 196Z', '#4f9a44'); path(g, 'M220 196C256 196 256 150 226 136C230 110 206 96 178 110L164 176C164 190 190 198 220 196Z', '#4f9a44');
  path(g, 'M58 112C58 62 96 44 130 44C164 44 202 62 202 112C206 166 176 194 130 194C84 194 54 166 58 112Z', '#76bf55'); path(g, 'M82 140C86 112 174 112 178 140C182 178 158 188 130 188C102 188 78 178 82 140Z', '#eef2c0', 0);
  for (const x of [84, 176]) { path(g, oval(x, 46, 30), '#76bf55'); path(g, oval(x, 44, 19), '#ffffff', 3); path(g, oval(x + 3, 46, 10, 13), INK, 0); path(g, oval(x - 1, 40, 4), '#ffffff', 0); }
  path(g, 'M84 100C108 122 152 122 176 100', null, 5); path(g, oval(72, 100, 11, 7), '#f59a86', 0); path(g, oval(188, 100, 11, 7), '#f59a86', 0); path(g, 'M72 74C62 92 62 110 70 124', null, 0); g.globalAlpha = .5; path(g, 'M70 92C74 72 90 60 104 56C92 68 80 82 76 104Z', '#b4e07c', 0); g.globalAlpha = 1;
  path(g, 'M62 196l-14 8M74 198l-6 9M86 198l2 9M198 196l14 8M186 198l6 9M174 198l-2 9', null, 6);
});
const throneArt = make('throne', 300, 440, g => {
  path(g, 'M58 420L52 250L36 70C70 92 78 60 80 34C104 66 126 40 150 6C174 40 196 66 220 34C222 60 230 92 264 70L248 250L242 420Z', '#c78a30', 7); path(g, 'M80 262L70 118C100 118 122 96 150 62C178 96 200 118 230 118L220 262Z', '#b3223e', 5); path(g, 'M94 254L86 134C112 128 132 112 150 90L150 254Z', '#d8445a', 0);
  for (const [x, y] of [[110, 160], [150, 138], [190, 160], [130, 205], [170, 205]]) path(g, oval(x, y, 7), '#e6b043', 3); path(g, 'M36 70C70 92 78 60 80 34C104 66 126 40 150 6C174 40 196 66 220 34C222 60 230 92 264 70L262 92C232 108 216 90 214 72C190 92 172 72 150 40C128 72 110 92 86 72C84 90 68 108 38 92Z', '#e6b043', 5); path(g, 'M150 34l13 16l-13 18l-13 -18Z', '#e02a40', 4);
  path(g, 'M46 268C46 252 254 252 254 268L250 316L50 316Z', '#d8445a', 6); path(g, 'M50 316L250 316L250 344L50 344Z', '#e6b043', 5); path(g, 'M58 344L88 344L82 420L52 420Z', '#c78a30', 6); path(g, 'M212 344L242 344L248 420L218 420Z', '#c78a30', 6);
  for (const s of [0, 1]) { g.save(); if (s) { g.translate(300, 0); g.scale(-1, 1); } path(g, 'M18 236C18 216 62 216 62 238L62 322L34 322L34 264C20 262 18 252 18 236Z', '#d49a3c', 6); path(g, 'M18 236C18 216 62 216 62 238L60 246L20 246Z', '#e6b043', 5); g.restore(); }
});
const throne = (S, x, z) => item(S, throneArt(), 2.35, x, 0, z);

// ---------- 共用 ----------
const hb = b => b.height * b.root.scale.y, bp = (b, k = .5, dx = 0) => at(b, hb(b) * k, dx), poof = (S, p, n = 22, c = '#5a3a78') => { S.fx.burst(p, 'smoke', n, { size: 1.8, col: c, spread: 1.2 }); S.fx.burst(p, 'spark', 14, { col: [R, V] }); S.sfx('smoke'); };
const laugh = (S, b) => { b.play('laugh', { loop: true }); S.sfx('growl'); S.every(.6, 1, () => { if (b.anim === 'laugh') S.fx.burst(bp(b, 1), 'note', 1); }); };
const ready = (S, k = 1) => live(S).forEach(h => { h.a.face('right').play('guard'); if (!k) return; h.au = S.fx.circle(at(h.a), 1.5, jobCol(h)[0], { loop: true }); h.sw = S.every(.1, .2, () => S.fx.burst(at(h.a), 'up', 1, { col: jobCol(h)[0] })); }), calm = S => live(S).forEach(h => { h.au?.stop(); h.sw?.(); h.au = null; });
const ouch = (S, b, p = 1, c = '#ffd070', anim = 'hurt') => { b.flash(); if (anim) b.play(anim); S.fx.hit(bp(b, rand(.4, .7), rand(-.2, .2)), p >= 1 ? 2.6 : 1.1, c); if (p >= 1) { S.shake(.24); S.stop(.07); } };
const home = async (S, h, v = 5) => { const a = h.a; a.sy = 1; if (Math.hypot(a.root.position.x - h.home.x, a.root.position.z - h.home.z) > .1) await S.go(a, h.home.x, h.home.z, { v }); a.face('right').play('guard'); };
// 撞到後面的牆：碎石、灰塵、金幣大的星星
const crash = (S, p) => { S.sfx(['heavy', 'rumble']); S.shake(.55); S.stop(.09); S.flash('#fff0e0', .35); S.fx.ring({ ...p, y: p.y + 1.2 }, 5, '#ffe0b0', { ground: false, dur: .35 }); S.fx.burst({ ...p, y: p.y + 1.4 }, 'dust', 22, { size: 2, spread: 1.6 }); S.fx.burst({ ...p, y: p.y + 1.6 }, 'spark', 22, { col: ['#b3a6c8', '#6c5e8c', '#fff2c0'], size: 1.6, vy: 3 }); };

// 頭上轉圈的星星：回傳的函式會把星星一起收掉
const dz = (S, a, n = 3) => { const k = S.actors.length, off = S.dizzy(a, n), st = S.actors.slice(k); return () => { off(); st.forEach(q => { if (!q.dead) S.drop(q); }); }; };

// ---------- 三回合 ----------
const ACTS = {
  // 鐵拳
  boss_str: {
    async setup(S, b) { b.play('taunt', { loop: true }); S.every(1.6, 2.4, () => { if (S.phase) return; b.play(pick(['taunt', 'talk', 'point'])); S.fx.burst(bp(b, .9), 'star', 1); }); },
    async roll(S, b) { b.play('angry', { loop: true }); S.orb = S.fx.glow(at(b, hb(b) * .5, -.75), 2, '#ffb040', { loop: true, a: 1 }); S.sw = S.every(.08, .14, () => S.fx.burst(at(b, hb(b) * .48, -.7), 'spark', 2, { col: ['#ffb040', R] })); ready(S); },
    async result(S, b, hs, t) {
      const lead = hs[0], x1 = lead.home.x + 1.95; await S.go(b, x1 + .3, lead.home.z + .1, { d: .24, anim: 'run', end: null }); b.play('punch', { hold: true }); S.sfx('charge'); await S.wait(.42);
      if (t === BIG) { // 一起頂住拳頭，推回去，魔王飛去撞牆
        hs.forEach((h, i) => { h.a.root.position.set(lead.home.x + .15 - i * .42, 0, (i % 2 ? .3 : -.1)); h.a.play('pull', { loop: true }); }); S.sfx('heavy'); S.shake(.4); S.stop(.1); S.fx.ring(at(lead.a, .9, .6), 3, '#ffe08a', { ground: false, dur: .3 }); S.fx.hit(at(lead.a, .9, .7), 2.4, '#ffd070'); S.cam({ zoom: .82, x: .3 }, 8);
        await S.tween(.62, k => { const j = Math.sin(k * 40) * .03; b.root.position.x = x1 + .3 + j + k * k * .5; hs.forEach((h, i) => { h.a.root.position.x = lead.home.x + .15 - i * .42 + j + k * k * .5; }); if (Math.random() < .5) S.fx.burst(at(lead.a, .1), 'dust', 1); }); hs.forEach(h => { h.a.play('attack', { hold: true, speed: 1.6 }); S.fx.slash(at(h.a, .9, .6), { size: 1.8, col: jobCol(h)[0] }); }); ouch(S, b, 2, '#ffe08a', null); S.flash('#ffffff', .4); S.slow(.35, 260); S.cam({ zoom: .95, x: 1.2, y: .4 }, 7);
        await S.arc(b, 2.5, -6.2, { h: 1.9, d: .55, spin: 1, anim: 'fly', y: 1.2 }); crash(S, at(b)); b.play('stagger', { loop: true }); await S.wait(.25); b.play('beaten', { hold: true }); (S.bz = dz(S, b)); hs.forEach((h, i) => cheer(S, h, { big: true, d: i * .06 })); await S.wait(.7);
      } else if (t === OK) { // 接住了，輪流還手
        S.sfx('heavy'); S.shake(.3); S.stop(.08); S.fx.ring(at(lead.a, .9, .6), 2.6, '#9ad0ff', { ground: false, dur: .3 }); S.fx.hit(at(lead.a, .9, .7), 1.8, '#9ad0ff'); lead.a.play('guard'); await S.tween(.18, k => { hs.forEach(h => { h.a.root.position.x = h.home.x - k * .3; }); }); b.play('hurt'); S.bubble(b, 'sweat', .7); await S.wait(.18); await seq(S, hs, .2, h => strike(S, h, b, (p, c) => { ouch(S, b, p, c); b.root.position.x += p >= 1 ? .14 : 0; })); b.play('stagger', { loop: true });
      } else if (t === NG) { // 大家被打飛，又爬回來
        S.fx.hit(at(lead.a, .9), 3, '#ffb040'); S.shake(.5); S.flash('#fff0d0', .35); await seq(S, hs, .05, (h, i) => launch(S, h, h.home.x - 1.5 - i * .15, h.home.z, { hgt: 2.4, d: .62, spin: -2 })); laugh(S, b); await S.wait(.35); await seq(S, hs, .12, async h => { h.a.play('kneel'); S.fx.burst(at(h.a, 1), 'sweat', 2); await S.wait(.35); await home(S, h, 3.4); h.a.play('kneel'); });
      } else { // 一拳一個，全部打進地板裡
        const drop = async (h, i) => { const a = h.a, x = a.root.position.x; await S.arc(b, x + .55, h.home.z - .1, { h: 1.5, d: i ? .2 : .1, anim: 'jump' }); b.play('punch', { hold: true, speed: 3 }); await S.wait(.1); S.sfx(['thud', 'burst']); S.shake(.4); S.stop(.05); S.fx.ring(at(a), 2.6, '#ffd0a0', { dur: .35 }); S.fx.burst(at(a), 'dust', 12, { size: 1.5 }); hurt(S, h); a.play('shock'); a.flash('#ffffff', 90); a.root.position.y = -a.height * .52; h.sunk = 1; hole(S, x, h.home.z); };
        for (const [i, h] of hs.entries()) await drop(h, i); await S.arc(b, HOME.x, HOME.z, { h: 1.6, d: .3, anim: 'jump' }); laugh(S, b); hs.forEach(h => { h.dz = dz(S, h.a); }); await S.wait(.4);
      }
    },
  },
  // 謎之咒語
  boss_int: {
    async setup(S, b) { b.play('think'); S.every(1.3, 2.2, () => { if (S.phase) return; b.play(pick(['think', 'talk', 'sing'])); S.bubble(b, pick(['dots', 'q', 'idea']), .9); }); },
    async roll(S, b) { b.play('cast', { loop: true }); S.rune = S.fx.circle(at(b), 4.4, V, { loop: true, spin: 1.4 }); S.orb = orbOf(S, at(b, hb(b) * 1.12, -.2), 2.2); S.sfx('charge'); S.sw = S.every(.07, .12, () => S.fx.burst(at(b, .1, rand(-1.4, 1.4)), 'up', 2, { col: [R, V, '#ffb0ff'] })); ready(S); },
    async result(S, b, hs, t) {
      const lead = hs[0]; S.orb ||= orbOf(S, at(b, hb(b) * 1.12, -.2), 2.2); const o = S.orb; b.play('throw', { hold: true }); await S.wait(.22); const to = async (x, y, z, d, e) => { const m = o.m.position, a = [m.x, m.y, m.z]; await S.tween(d, k => { m.set(a[0] + (x - a[0]) * k, a[1] + (y - a[1]) * k, a[2] + (z - a[2]) * k); S.fx.burst(m, 'spark', 1, { col: [V, R] }); }, e); };
      if (t === BIG) { // 唸錯字：咒語飛到一半停住，掉頭回來
        await to(.7, 1.6, .3, .34); b.play('talk'); S.bubble(b, 'q', .9); S.sfx('boing'); await S.tween(.45, k => { o.m.position.x = .7 + Math.sin(k * 22) * .07; o.m.scale.setScalar(1 + k * .5); }); hs.forEach(h => S.bubble(h.a, 'ex', .6)); b.play('shock', { hold: true }); S.sfx('fly'); await to(b.root.position.x, 1.5, .1, .2, ease.in); boom(S, o, bp(b), 1); await S.arc(b, 4.3, -1.2, { h: 1.1, d: .4, spin: 1, anim: 'fly' }); b.play('beaten', { hold: true }); S.squash(b, .25, .2); S.fx.burst(at(b), 'smoke', 6, { size: 1.1, col: '#4a3558' }); (S.bz = dz(S, b)); hs.forEach((h, i) => cheer(S, h, { big: true, d: i * .07 })); await S.wait(.7);
      } else if (t === OK) { // 還沒唸完就被打斷
        b.play('cast', { loop: true }); await seq(S, hs, .22, h => strike(S, h, b, (p, c) => { ouch(S, b, p, c); if (o.on) { boom(S, o, o.m.position, 0); } })); b.play('stagger', { loop: true }); S.bubble(b, 'anger', 1);
      } else if (t === NG) { // 頭好暈
        const m = hs[Math.floor(hs.length / 2)].home; await to(m.x, 2.5, m.z, .3); await S.tween(.5, k => { o.m.position.x = m.x + Math.cos(k * 12) * 1.1; o.m.position.z = m.z + Math.sin(k * 12) * .5; S.fx.burst(o.m.position, 'spark', 1, { col: [V, '#ffb0ff'] }); }); boom(S, o, o.m.position, 0); hs.forEach(h => { hurt(S, h); h.a.play('panic', { loop: true, speed: .5 }); h.dz = dz(S, h.a, 4); }); laugh(S, b); await S.tween(.8, k => { hs.forEach((h, i) => { h.a.root.position.x = h.home.x + Math.sin(k * 9 + i * 1.7) * .32; h.a.face(Math.cos(k * 9 + i * 1.7) > 0 ? 'right' : 'left'); }); }); await seq(S, hs, .06, h => sit(S, h, false));
      } else { // 全隊變成青蛙
        const m = hs[Math.floor(hs.length / 2)].home; await to(m.x, 1.2, m.z + .3, .3, ease.in); boom(S, o, o.m.position, 1); hs.forEach((h, i) => { hurt(S, h); poof(S, at(h.a, .6), 12, '#7ac060'); h.a.opacity = 0; const f = h.frog = item(S, frogArt(), .82, h.home.x, 0, h.home.z); f.t = i * .4; });
        laugh(S, b); S.loop(dt => hs.forEach((h, i) => { const f = h.frog; if (!f || f.dead) return; f.t += dt; const q = (f.t % 1.3) / .42, k = q < 1 ? Math.sin(q * Math.PI) : 0; f.root.position.y = k * .55; f.sy = 1 + k * .16 - (q > 1 && q < 1.25 ? .18 : 0); f.sx = 2 - f.sy; f.root.position.x = h.home.x + Math.sin(f.t * .8 + i) * .22; })); S.frogs = hs; await S.wait(1.2);
      }
    },
  },
  // 魔王的寶座
  boss_agi: {
    async setup(S, b) { b.play('throne', { loop: true }); S.every(1.8, 2.8, () => { if (S.phase) return; S.bubble(b, pick(['note', 'star', 'dots']), .9); }); },
    async roll(S, b) { ready(S); b.play('ride', { loop: true }); S.sfx('boing'); S.sw = S.loop(dt => { S.rt = (S.rt || 0) + dt; b.root.position.x = HOME.x + Math.sin(S.rt * 3) * .5; if (Math.random() < .2) S.fx.burst(at(b), 'dust', 1); }); hsEx(S); },
    async result(S, b, hs, t) {
      const run = (h, x, z, d) => { const p = h.a.root.position, x0 = p.x, z0 = p.z; h.a.face(x > x0 ? 'right' : 'left').play('run', { loop: true, speed: 1.6 }); return S.tween(d, k => { p.x = x0 + (x - x0) * k; p.z = z0 + (z - z0) * k; if (Math.random() < .2) S.fx.burst(at(h.a), 'dust', 1); }); };
      if (t === BIG) { // 一夥人把寶座抽走，魔王一屁股坐到地上
        b.play('throne', { loop: true }); b.root.position.x = HOME.x; hs.forEach(h => S.fx.burst(at(h.a, .3), 'dust', 4)); await Promise.all(hs.map((h, i) => run(h, HOME.x - 1.5 - i * .45, HOME.z + .35 + (i % 2) * .25, .3))); S.sfx('whoosh'); const c = S.chair = throne(S, HOME.x, HOME.z + .12); b.play('shock', { hold: true }); b.hop = .55; const n = hs.length; hs.forEach((h, i) => { h.a.face('left').play('pull', { loop: true }); });
        S.bubble(b, 'ex', .5); await Promise.all([S.tween(.34, k => { c.root.position.x = HOME.x - 3.6 * k; }, ease.out), ...hs.map((h, i) => { h.a.play('run', { loop: true }); return S.tween(.34, k => { h.a.root.position.x = HOME.x - 1.5 - i * .45 - 3.1 * k; }, ease.out); }), S.wait(.22).then(() => S.tween(.14, k => { b.hop = .55 * (1 - k * k); })).then(() => { b.hop = 0; b.play('beaten', { hold: true }); S.sfx('thud'); S.shake(.4); S.stop(.06); S.squash(b, .35, .25); S.fx.ring(at(b), 3.4, '#ffd0a0', { dur: .4 }); S.fx.burst(at(b), 'dust', 16, { size: 1.6 }); (S.bz = dz(S, b)); })]);
        void n; hs[0].a.face('right').play('sit'); hs[0].a.root.position.set(c.root.position.x, .98, HOME.z + .2); S.fx.burst(at(hs[0].a, .8), 'star', 8); hs.slice(1).forEach((h, i) => { h.a.root.position.set(c.root.position.x + [-1.25, 1.25, -2.1][i], 0, h.home.z + .3); cheer(S, h, { big: true, d: i * .06 }); }); await S.wait(.8);
      } else if (t === OK) { // 追上了，一人一下
        const x = 4.0; await Promise.all([S.go(b, x, HOME.z, { d: .45, anim: null, face: false, end: null }), ...hs.map((h, i) => run(h, x - 1.6 - i * .5, HOME.z + .3 + (i % 2) * .3, .5))]); S.bubble(b, 'ex', .5); hs.forEach(h => { h.a.face('right').play('attack', { hold: true, speed: 1.5 }); S.fx.slash(at(h.a, .9, .6), { size: 1.9, col: jobCol(h)[0] }); }); await S.wait(.12); ouch(S, b, 2, '#ffd070', null); S.sfx('burst'); const c = S.chair = throne(S, x + .5, HOME.z - .4); await Promise.all([S.arc(b, HOME.x + .2, HOME.z, { h: 1.3, d: .42, spin: 1, anim: 'fly' }), S.arc(c, x + 1.6, -1.4, { h: .7, d: .42, anim: null }), ...hs.map(h => S.arc(h.a, h.home.x, h.home.z, { h: .5, d: .38, anim: 'jump' }))]); c.rot = -1.35; b.play('kneel', { loop: true }); S.fx.burst(at(b), 'dust', 8); hs.forEach(h => h.a.face('right').play('guard')); await S.wait(.3);
      } else if (t === NG) { // 繞著大家跑，誰也追不到
        const c = -1.9; await Promise.all([S.tween(1.35, k => { const a = k * Math.PI * 2, x = c + 5 * Math.cos(a), z = -.4 + Math.sin(a) * -1.9; b.face(Math.sin(a) > 0 ? 'left' : 'right'); b.root.position.set(x, 0, z); if (Math.random() < .3) S.fx.burst(at(b), 'dust', 1); }), ...hs.map((h, i) => S.wait(i * .05).then(() => run(h, 1.4 - i * .5, h.home.z, .5)).then(() => run(h, h.home.x - .6, h.home.z, .6)))]); b.root.position.set(HOME.x, 0, HOME.z); b.face('left').play('throne', { loop: true }); S.bubble(b, 'note', 0); await seq(S, hs, .08, async h => { hurt(S, h); h.a.face('right').play('kneel'); S.fx.burst(at(h.a, 1), 'sweat', 3); await S.wait(.3); });
      } else { // 大家從兩邊衝，撞成一團
        const P = [[-1.2, 0], [-.5, .25], [-2, .2], [-1.2, .5]]; await Promise.all([S.arc(b, HOME.x, HOME.z, { h: 1.6, d: .5, anim: null }), ...hs.map((h, i) => { h.a.root.position.x = h.home.x; return run(h, -.9 + (i % 2 ? .35 : -.35), .1, .42); })]); b.play('throne', { loop: true }); S.sfx(['burst', 'thud']); S.shake(.5); S.stop(.08); S.fx.hit({ x: -.9, y: .9, z: .4 }, 3, '#ffd070'); S.fx.burst({ x: -.9, y: .6, z: .4 }, 'star', 14); S.fx.burst({ x: -.9, y: .2, z: .4 }, 'dust', 16, { size: 1.7 });
        await Promise.all(hs.map((h, i) => { hurt(S, h); return S.arc(h.a, P[i][0] - .2, P[i][1], { h: 1.1 + i * .3, d: .42, spin: i % 2 ? 1 : -1, anim: 'fly' }).then(() => { h.a.play(i % 2 ? 'prone' : 'down', { hold: true }); h.a.face(i % 2 ? 'left' : 'right'); S.fx.burst(at(h.a), 'dust', 4); }); })); hs[0].dz = dz(S, hs[0].a, 4); S.bubble(b, 'note', 0); await S.wait(.45);
      }
    },
  },
};
const hsEx = S => live(S).forEach((h, i) => S.wait(i * .06).then(() => S.bubble(h.a, 'ex', .7)));
function hole(S, x, z) { const c = cv.hole ||= (() => { const c = document.createElement('canvas'); c.width = 256; c.height = 128; const g = c.getContext('2d'); g.fillStyle = 'rgba(26,16,48,.95)'; g.beginPath(); for (let i = 0; i < 22; i++) { const a = i / 22 * 6.283, r = i % 2 ? .62 : .95; g[i ? 'lineTo' : 'moveTo'](128 + Math.cos(a) * 118 * r, 64 + Math.sin(a) * 56 * r); } g.closePath(); g.fill(); return c; })(); const o = item(S, c, 1.0, x, .04, z + .02, { floor: true, lit: false, shadow: false }); o.noShadow = true; return o; }
function orbOf(S, p, s) { const a = S.fx.quad('glow', p, s, s, 9, { col: '#7a2ae0', core: '#b060ff', G: 32, sweep: 1, k: .8, kc: .9, loop: true }), b = S.fx.quad('glow', { ...p, z: p.z + .04 }, s * .3, s * .3, 9, { col: '#e080ff', core: '#ffd8ff', G: 20, sweep: 1.2, k: .9, kc: 1.2, loop: true }), o = { on: true, m: a.m, stop() { if (!o.on) return; o.on = false; off(); a.stop(); b.stop(); } }, off = S.loop(() => { b.m.position.copy(a.m.position); b.m.position.z += .05; }); return o; }
function boom(S, o, p, big) { p = { x: p.x, y: p.y, z: p.z }; o.stop(); S.sfx('burst'); S.fx.hit(p, big ? 4 : 2.2, V, { n: 24 }); S.fx.ring(p, big ? 5 : 3, '#d8a0ff', { ground: false, dur: .4 }); S.fx.burst(p, 'smoke', 10, { size: 1.4, col: '#6a4a90' }); S.shake(big ? .45 : .2); if (big) S.flash('#d0a0ff', .45); }

// 第三回合之後：把人從地上、坑裡、青蛙裡弄回來
async function regroup(S, hs) { S.bz?.(); S.bz = null; S.foe.root.position.y = 0; if (S.chair) { poof(S, at(S.chair, 1), 12); S.chair.kill(); S.chair = null; } await Promise.all(hs.map(async h => { h.dz?.(); h.dz = null; h.a.bub?.end(); h.a.sy = 1; h.a.root.position.y = 0; if (h.frog) { poof(S, at(h.a, .5), 8, '#7ac060'); h.frog.kill(); h.frog = null; h.a.opacity = 1; } await home(S, h, 9); })); }
// 最後一擊：全隊一起衝，魔王飛出圓窗那邊的牆、掉下來坐在地上，帽子蓋住眼睛
async function finish(S, b, hs) {
  await regroup(S, hs); const p = b.root.position; b.bub?.end(); b.face('left'); if (Math.hypot(p.x - HOME.x, p.z - HOME.z) > .2) await S.arc(b, HOME.x, HOME.z, { h: .6, d: .24, anim: 'jump' }); b.play('stagger', { loop: true }); S.bubble(b, 'sweat', 1); hs.forEach(h => { h.a.play('cast', { hold: true }); S.fx.circle(at(h.a), 1.8, jobCol(h)[0], { dur: .8 }); S.fx.burst(at(h.a), 'up', 10, { col: jobCol(h) }); }); S.sfx('charge'); S.cam({ zoom: .84, x: .5 }, 6); await S.wait(.42);
  await seq(S, hs, .17, h => strike(S, h, b, (q, c) => { ouch(S, b, q >= 1 ? 1 : .5, c, 'hurt'); }, { power: 2 })); S.flash('#ffffff', .8); S.sfx(['great', 'burst']); S.slow(.22, 420); ouch(S, b, 2, '#fff0a8', null); S.fx.ring(bp(b), 7, '#ffe08a', { ground: false, dur: .6 }); S.shake(.6); S.cam({ zoom: 1, x: .6, y: .8 }, 6);
  await S.arc(b, 0, -6.2, { h: 3.2, d: .75, spin: 2, anim: 'fly', y: 1.2 }); crash(S, at(b, .6)); S.fx.burst(at(b, 3), 'spark', 30, { col: ['#ff6a62', '#ffb04a', '#a866e8'], size: 1.8, spread: 2.4 }); b.play('beaten', { hold: true }); S.squash(b, .3, .25); (S.bz = dz(S, b, 4)); S.cam({ zoom: .94, x: 0, y: .2 }, 3);
  hs.forEach((h, i) => cheer(S, h, { big: true, d: .1 + i * .07 })); (S.downs || []).forEach((d, i) => { d.wake(); d.a.root.position.x -= 1.1; d.a.play('cheer', { loop: true }); S.fx.burst(at(d.a, .8), 'star', 4); void i; }); S.every(.35, .6, () => { const h = pick(live(S)); if (h) { S.fx.burst({ x: rand(-4, 4), y: 4.4, z: rand(-.6, .8) }, 'star', 3, { col: ['#ffe08a', '#ff8aa0', '#9ad0ff'], vy: 0 }); } }); await S.wait(1);
}
// 兩邊都沒力氣了
async function draw(S, b, hs) {
  await regroup(S, hs); const p = b.root.position; b.bub?.end(); if (Math.hypot(p.x - HOME.x, p.z - HOME.z) > .2) await S.arc(b, HOME.x, HOME.z, { h: .5, d: .24, anim: 'jump' }); b.face('left').play('kneel', { loop: true }); hs.forEach(h => { h.a.play('kneel'); S.fx.burst(at(h.a, 1), 'sweat', 2); }); S.fx.burst(bp(b, 1), 'sweat', 4); await S.wait(.7);
  b.play('down', { hold: true }); S.sfx('thud'); S.shake(.3); S.fx.burst(at(b), 'dust', 14, { size: 1.6 }); (S.bz = dz(S, b, 4)); await seq(S, hs, .14, async (h, i) => { h.a.play(i % 2 ? 'prone' : 'down', { hold: true }); S.fx.burst(at(h.a), 'dust', 4); if (!(i % 2)) dz(S, h.a, 3); await S.wait(.1); }); await S.wait(.7);
}
// 打輸：魔王飛起來，一大顆黑魔法把全隊轟到城外
async function defeat(S, b, hs) {
  await regroup(S, hs); const p = b.root.position; b.bub?.end(); b.face('left'); p.y = 0; hs.forEach(h => { h.a.play('kneel'); S.bubble(h.a, 'sweat', .9); }); b.play('hover', { loop: true }); S.sfx('growl'); const x0 = p.x, z0 = p.z; await S.tween(.45, k => { b.hop = k * 1.3; p.x = x0 + (HOME.x - .2 - x0) * k; p.z = z0 + (HOME.z - z0) * k; }); S.cam({ zoom: 1.06, y: .4 }, 4);
  const o = orbOf(S, at(b, hb(b) * 1.14, -.4), 3.2); S.sfx('charge'); await S.tween(.45, k => { o.m.scale.setScalar(1 + k * .9); }); hs.forEach(h => h.a.play('shock')); const m = o.m.position, a = [m.x, m.y, m.z], q = hs[Math.floor(hs.length / 2)].home; await S.tween(.22, k => { m.set(a[0] + (q.x - a[0]) * k, a[1] + (.7 - a[1]) * k, a[2] + (q.z + .3 - a[2]) * k); }, ease.in); boom(S, o, m, 1); S.shake(.8); S.flash('#c080ff', .5);
  (S.downs || []).forEach((d, i) => { d.wake(); S.arc(d.a, -8.4 - i * .5, d.z, { h: 3.4, d: .8, spin: -3, anim: 'fly', y: 1.5 }).then(() => { d.a.opacity = 0; }); });
  await Promise.all(hs.map((h, i) => { hurt(S, h); S.sfx('fly'); h.a.flash('#ffffff', 90); return S.arc(h.a, -8.6 - i * .4, h.home.z, { h: 4.2 + i * .3, d: .75, spin: -3, anim: 'fly', y: 1.5 }).then(() => { h.a.opacity = 0; S.fx.burst({ x: -5.2, y: 4.2 - i * .4, z: 0 }, 'star', 4); }); })); S.beat = true; await S.tween(.3, k => { b.hop = 1.3 * (1 - k); }); b.play('pose', { hold: true }); S.shake(.2); await S.wait(.45); laugh(S, b); await S.wait(.6);
}

export const castle = {
  mark: 'battle', sheets: ['boss'],
  // 結果最多演多久（秒）：第三回合要接收場，長一點
  limit: S => (last(S) ? 9.5 : 5),
  async setup(S, ev) {
    const b = S.foe = S.mon('boss', HOME.x, HOME.z), r = S.fin?.round ?? 0, A = S.A = ACTS[ev.defId] || ACTS.boss_str, hurtB = (S.fin?.score || 0) >= 2; b.home = HOME; b.root.scale.setScalar(1.55);
    if (!r) { // 進城：魔王翹腳坐在寶座上等，看到人來就跳下來，張開翅膀報上名號
      b.play('throne', { loop: true }); S.cam({ zoom: .86, x: 2.4 }, 9); await S.wait(.45); S.cam({}, 2.4); live(S).forEach((h, i) => h.a.root.position.set(-6.8 - i * .5, 0, h.home.z)); await enterHeroes(S, { pose: 'shock', from: -6.4, v: 6 }); live(S).forEach(h => S.bubble(h.a, 'ex', .7)); await S.wait(.25);
      const c = throne(S, HOME.x + .2, HOME.z - .5); b.play('jump', { hold: true }); S.sfx('whoosh'); await S.arc(b, HOME.x - .5, HOME.z + .1, { h: 1.3, d: .42 }); poof(S, at(c, 1.2)); c.kill(); b.play('pose', { hold: true }); S.shake(.35); S.flash('#c070ff', .35); S.sfx('growl'); S.fx.ring(at(b), 5, R, { dur: .5 }); S.fx.burst(bp(b, .4), 'up', 26, { col: [R, V], spread: 2 }); await S.wait(.75); b.root.position.x = HOME.x; live(S).forEach(h => h.a.play('guard'));
    } else { live(S).forEach(h => h.a.root.position.set(h.home.x - 1.6, 0, h.home.z)); if (ev.defId === 'boss_agi') { b.play('stagger', { loop: true }); await Promise.all(live(S).map(h => home(S, h, 5))); b.play('point', { hold: true }); poof(S, at(b, 1.2)); await S.wait(.12); } else await Promise.all(live(S).map(h => home(S, h, 5))); }
    await A.setup(S, b); if (hurtB) S.every(1, 1.7, () => { if (!S.phase) S.fx.burst(bp(b, 1), 'sweat', 2); }); S.every(.16, .3, () => S.fx.burst(at(b, 0, rand(-1.2, 1.2)), 'up', 1, { col: [R, V] }));
  },
  async roll(S) { S.phase = 1; S.cam({ zoom: .94 }, 2); await S.A.roll(S, S.foe); },
  async result(S, ev) {
    S.phase = 2; const b = S.foe, hs = live(S), t = ev.groupTier; S.sw?.(); S.rune?.stop(); calm(S); if (ev.defId !== 'boss_int') S.orb?.stop(); b.bub?.end();
    await S.A.result(S, b, hs, t, ev); S.orb?.stop();
    if (last(S)) { const n = total(S, ev); await S.wait(.25); await (n >= RULES.BOSS_SCORE ? finish : n >= 1 ? draw : defeat)(S, b, hs); return; }
    if (!good(t) && b.anim !== 'laugh' && b.anim !== 'throne') laugh(S, b); S.cam({}, 2);
  },
};
