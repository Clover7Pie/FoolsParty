// 新手村的小劇場：每個事件演它自己的笑點
import { ease, rand, pick, puddle, rope } from './stage.js';
import { BIG, OK, NG, BAD, good, at, mid, enterHeroes, all, seq, cheer, sweat, faceplant, launch, sit, coinsTo, coinsPop, getItem, pile, hurt } from './common.js';

const live = S => S.H.filter(h => !h.gone);
const crowd = (S, list) => list.map(([id, x, z, f]) => { const a = S.npc(id, x, z, f || (x > 0 ? 'left' : 'right')); a.speed = rand(.8, 1.1); return a; });
// 觀眾：偶爾跳一下
const murmur = (S, L, a = 1, b = 2.4) => S.every(a, b, () => { const q = pick(L); if (q && !q.dead && q.anim === 'idle') S.hop(q, .1, .2, 2); });

export const riddle = {
  mark: 'plaza',
  async setup(S) {
    const e = S.npc('elder', 2.1, 0); S.e = e; S.crowd = crowd(S, [['villager2', 3.4, -1.1], ['kid1', 2.95, -.95], ['villager1', -5.1, -1.35, 'right']]); await enterHeroes(S); e.play('cast', { loop: false }); await S.squash(e, .1, .3); S.bubble(e, 'q', 0); S.H.forEach((h, i) => S.wait(i * .1).then(() => S.bubble(h.a, 'dots', 1.4)));
    S.every(1.4, 2.6, () => { if (S.phase) return; if (Math.random() < .4) { S.hop(e, .08, .18, 2); e.play('sing', { loop: false }); } else { const h = pick(live(S)); if (h) { S.bubble(h.a, pick(['q', 'dots', 'q']), 1.2); if (Math.random() < .4) h.a.face(pick(['left', 'right', 'down'])); } } }); murmur(S, S.crowd);
  },
  async roll(S) { S.phase = 1; S.cam({ zoom: .92 }, 2); live(S).forEach(h => { h.a.face('down').play('sing'); S.bubble(h.a, 'dots', 0); h.sw = S.every(.8, 1.4, () => S.fx.burst(at(h.a, 1.4), 'sweat', 1)); }); S.e.play('happy'); S.trem = S.every(.3, .5, () => S.hop(S.e, .06, .16)); },
  async result(S) {
    const e = S.e, hs = live(S); S.trem?.(); hs.forEach(h => { h.sw?.(); h.a.bub?.end(); }); e.bub?.end(); e.play('idle'); S.cam({ zoom: .84, x: .35 }, 5);
    await seq(S, hs, hs.length > 2 ? .42 : .6, async h => {
      const t = h.tier, a = h.a; a.face('right').play('idle'); await S.go(a, h.home.x + .45, h.home.z, { v: 6 });
      if (good(t)) { S.bubble(a, 'idea', .6); S.sfx('turn'); a.play('point'); await S.wait(.36); S.bubble(a, 'ok', 1); S.hop(e, .16, .2, 2); if (t === BIG) { S.sfx(['sparkle', 'cheer_small']); S.fx.burst(at(e, 1.2), 'sweat', 8, { col: '#9ad8ff' }); S.bubble(e, 'heart', 1.4); e.play('cheer'); for (let i = 0; i < 3; i++) { coinsTo(S, at(e, 1.1), h, 6); await S.wait(.13); } } else { e.play('happy'); coinsTo(S, at(e, 1), h, 4); } cheer(S, h, { big: t === BIG }); }
      else if (t === BAD) { a.play('point'); S.bubble(a, 'q', .5); await S.wait(.3); S.sfx('awful'); e.play('cheer'); S.fx.burst(at(e, 1.6), 'note', 3); for (let i = 0; i < 4; i++) await S.hop(e, .22, .12); S.fx.hit(at(e, .7, .2), 1.3, '#ff6060'); S.shake(.18); S.stop(.12); e.play('kneel'); S.bubble(e, 'anger', 0); S.back = true; a.play('shock'); sweat(S, h, 3); }
      else { a.play('point'); S.bubble(a, 'q', .5); await S.wait(.3); S.bubble(e, 'anger', .7); S.sfx('bad'); e.play('point'); await S.shakeA(e, .05, .24); await S.go(a, h.home.x + .1, h.home.z + .3, { v: 5 }); a.face('down').play('sing'); h.sing = true; S.every(.35, .6, () => S.fx.burst(at(a, a.height), 'note', 1)); S.loop((dt, t2) => { a.rot = Math.sin(t2 * 5 + h.i) * .06; }); }
    });
    if (hs.some(h => h.sing)) S.crowd.forEach(c => { c.play('shock'); S.bubble(c, 'sweat', 1.2); }); else if (!S.back) S.crowd.forEach(c => c.play('cheer'));
    if (S.back) { S.crowd.forEach(c => { c.play('shock'); }); S.go(S.crowd[0], 2.65, -.1, { v: 5, anim: 'panic', end: 'shock' }); }
    S.cam({}, 2);
  },
};

export const rabbit = {
  mark: 'field',
  async setup(S) {
    const r = S.r = S.mon('rabbit', 3.2, 0, 'left'); r.play('carry'); S.kids = crowd(S, [['kid2', 3.6, -1.3]]); S.fx.burst({ x: 2, y: 0, z: -.5 }, 'leaf', 6); S.arc(r, 1.7, .1, { h: .6, d: .3, anim: 'run' }).then(() => r.play('carry')); await enterHeroes(S); live(S).forEach(h => S.bubble(h.a, 'ex', .8));
    let dir = -1; S.every(1.1, 1.9, async () => { if (S.phase) return; const x = r.root.position.x; dir = x > 2.3 ? -1 : x < 1.1 ? 1 : pick([-1, 1]); r.face(dir < 0 ? 'left' : 'right'); await S.arc(r, x + dir * .7, rand(-.3, .4), { h: .5, d: .28, anim: 'run' }); if (S.phase) return; S.fx.burst(at(r), 'dust', 2); r.face('left').play('carry'); });
  },
  async roll(S) { S.phase = 1; S.cam({ zoom: .92 }, 2); S.r.play('alert'); live(S).forEach(h => { h.a.face('right').play('pull'); h.l = S.every(.3, .5, () => S.fx.burst(at(h.a, 0, -.2), 'dust', 1)); }); S.every(.5, .8, () => { if (S.phase === 1) S.hop(S.r, .1, .14, 2); }); },
  async result(S, ev) {
    S.phase = 2; const r = S.r, hs = live(S); hs.forEach(h => { h.l?.(); h.a.play('idle'); }); const order = (ev.order || ev.parts.map(p => p.pid)).map(id => hs.find(h => h.pid === id)).filter(Boolean); S.cam({ zoom: .86, x: .3 }, 5); let won = null; r.play('carry'); r.hop = 0; await S.arc(r, 1.5, .1, { h: .3, d: .12, anim: 'run' }); const q = order.length > 2 ? .8 : 1;
    for (const h of order) { if (won) break; const a = h.a, p = () => r.root.position;
      if (good(h.tier)) { won = h; const side = p().x > 1 ? -1 : 1; void side; await S.go(a, p().x - .75, p().z + .05, { v: 8.5, end: null }); await S.arc(a, p().x - .1, p().z + .05, { h: .55, d: .2 }); S.fx.burst(at(a, .2), 'smoke', 10, { size: .9 }); S.shake(.12); S.sfx(['thud', 'pop']); S.stop(.08); r.play('hurt', { loop: true }); r.face('right'); r.noShadow = true; a.face('down').play('cheer'); S.loop((dt, t) => { r.root.position.set(a.root.position.x, a.hop + a.height - .1, a.root.position.z + .05); r.rot = Math.sin(t * 11) * .13; }); S.bubble(r, 'sweat', 0, { up: .1 }); await S.wait(.16);
        const it = S.prop(h.tier === BIG ? 'amulet' : 'ring', p().x, 1.5, .2); it.noShadow = true; it.sx = it.sy = .2; S.sfx(h.tier === BIG ? ['item', 'sparkle'] : 'item'); await S.tween(.45, k => { it.root.position.set(a.root.position.x + .95 * k, 1.9 + Math.sin(k * Math.PI) * .7 - k * .7, .35); it.sx = it.sy = .3 + .8 * k; }, ease.out); S.fx.glow(at(it, .4), h.tier === BIG ? 2.4 : 1.5, '#fff0a0', { dur: .8 }); S.fx.burst(at(it, .4), 'star', h.tier === BIG ? 22 : 8); S.loop((dt, t) => { it.hop = .1 + Math.sin(t * 4) * .07; }); S.every(.3, .6, () => S.fx.burst(at(it, .4), 'star', 1, { spread: .6 })); if (h.tier === BIG) { S.flash('#fff6c0', .3); S.cam({ zoom: .78, x: a.root.position.x * .75, y: .42 }, 6); } S.loop((dt, t) => { a.hop = Math.max(0, Math.sin(t * 8)) * .1; }); }
      else { // 撲空
        await S.go(a, p().x - .9, p().z + .1, { v: 8.5 * q, end: null }); const x0 = p().x; const away = S.arc(r, x0 < 1.6 && h.tier !== BAD ? x0 + 1.1 : x0 - 1.5, rand(-.35, .1), { h: 1.15, d: .34, anim: 'run' }); 
        if (h.tier === BAD) { S.sfx('slide_down'); const nd = S.nd = (S.nd || 0) + 1, px = 2.75 + (nd - 1) * .62, pz = .78 - (nd - 1) * .1; if (nd === 1) puddle(S, 3.2, .8, 1.35, .42, ['#1c3448', '#2c5a78', '#3c7ca0', '#8cd0e8']); S.go(a, px - .5, .55, { v: 8, anim: 'panic', end: null }).then(async () => { h.ditch = true; await S.arc(a, px, pz, { h: .7, d: .26, spin: .5, anim: 'fly' }); a.hop = -.75; a.noShadow = true; a.play('shock'); a.face('down'); S.fx.burst({ x: px, y: .1, z: pz + .1 }, 'water', 26, { size: 1.2 }); hurt(S, h); S.shake(.14); S.loop((dt, t) => { a.hop = -.78 + Math.sin(t * 5) * .05; }); S.every(.4, .8, () => S.fx.burst({ x: px, y: .1, z: pz + .1 }, 'water', 2, { pow: .5 })); }); await away; }
        else { await S.wait(.03); faceplant(S, h, { dx: .8 }); await away; }
        r.face('left').play('tongue'); S.sfx('boing'); await S.wait(order.length > 2 ? .18 : .4); r.play('carry');
      } }
    hs.forEach(h => { if (h !== won && !order.slice(0, order.indexOf(won)).includes(h) && won) { h.a.play('shock'); S.bubble(h.a, 'ex', .7); S.wait(.5).then(() => { h.a.play('sad'); S.bubble(h.a, 'dots', 1.4); }); } });
    if (!won) { await S.arc(r, .6, .4, { h: .8, d: .3, anim: 'run' }); r.play('tongue'); S.fx.burst(at(r, .8), 'note', 3); S.cam({ zoom: .82, x: S.nd ? 1.35 : .6 }, 5); S.every(.7, 1.1, () => S.hop(r, .16, .16, 2)); S.sfx('aww'); await S.wait(.2); } else S.kids.forEach(k => k.play('cheer'));
  },
};

export const wedding = {
  mark: 'plaza',
  async setup(S) {
    S.bride = S.npc('bride', 2.5, -.55, 'left'); S.groom = S.npc('groom', 1.75, -.55, 'right'); S.guests = crowd(S, S.board.place?.group?.getObjectByName('place:market') ? [['guest1', 3.35, -.3], ['goblin3', 4.2, .1], ['guest3', -5.35, -1.5, 'right'], ['goblin1', 3.75, .85]] : [['guest1', 3.35, -.3], ['guest2', 4.15, .1], ['guest3', -5.35, -1.5, 'right'], ['kid1', 3.8, .85]]); /* 哥布林市集：哥布林也來吃喜酒 */ S.table = S.prop('table', -.25, 0, -.75); S.bou = S.prop('bouquet', 2.5, .55, -.45); S.bou.noShadow = true; S.fx.burst({ x: 0, y: 0, z: 0 }, 'petal', 26, { over: 1.5 }); S.every(.25, .5, () => S.fx.burst({ x: 0, y: 0, z: 0 }, 'petal', 2)); S.every(1.2, 2, () => S.fx.burst(at(S.bride, 1.6, -.35), 'heart', 1)); murmur(S, S.guests, .5, 1.1); S.guests.forEach(g => g.play('happy')); [S.bride, S.groom].forEach(a => a.play('happy'));
    await enterHeroes(S); await seq(S, S.H, .1, async h => { h.a.play('give', { speed: 1.6 }); await S.wait(.14); S.sfx('coin'); S.fx.burst(at(h.a, .9, .4), 'coin', 1, { to: at(S.groom, 1), floor: null }); });
  },
  async result(S) {
    const hs = live(S), T = S.table.root.position; S.cam({ zoom: .84, x: -.2, y: -.05 }, 3); await Promise.all(hs.map((h, i) => { const n = hs.length, x = T.x + (i - (n - 1) / 2) * .85; h.x = x; return S.go(h.a, x, T.z + .62 + (i % 2) * .16, { v: 5 }); }));
    // 狂吃：食物一直往嘴裡飛
    hs.forEach(h => { h.a.face('up').play('cast', { loop: true, speed: 2.6 }); h.eat = S.every(.07, .13, () => S.fx.burst(at(h.a, 1.1), 'mud', 1, { col: ['#ffd8a0', '#c87848', '#fff4e0', '#ff9ab0'], pow: .5, size: .6 })); h.b = S.loop((dt, t) => { h.a.sy = 1 + Math.sin(t * 22 + h.i) * .05; }); }); const cl = S.every(.12, .2, () => S.sfx('step')); await S.wait(.95); cl(); hs.forEach(h => { h.eat(); h.b(); h.a.sy = 1; });
    S.table.play?.('table'); await seq(S, hs, .1, async h => {
      const a = h.a; a.face('down');
      if (h.tier !== BIG) { a.play('happy'); S.fx.burst(at(a, 1), 'up', 14, { col: ['#8cf08a', '#d8ffc8'] }); S.bubble(a, 'heart', 1.6); S.squash(a, .12, .3); a.sx = 1.06; S.loop((dt, t) => { a.hop = Math.abs(Math.sin(t * 4 + h.i)) * .06; }); }
      else { a.play('happy'); S.sfx('boing'); await S.tween(.3, k => { a.sx = 1 + .42 * k; }, ease.back); await S.wait(.16); a.play('shock'); S.bubble(a, 'ex', .5); S.tween(.3, k => a.setTint('#7ce060', .62 * k)); await S.shakeA(a, .07, .42); a.face(h.x < T.x ? 'left' : 'right').play('kneel'); a.face('down'); S.sfx(['slime', 'awful']); const d = h.x < T.x ? -1 : 1; S.fx.burst(at(a, .55, d * .2), 'rainbow', 34, { over: .7, each: () => ({ vx: d * rand(.5, 1.7) }) }); await S.tween(.6, k => { a.sx = 1.42 - .42 * k; }); S.every(.8, 1.4, () => S.fx.burst(at(a, 1), 'sweat', 2)); h.dz = S.dizzy(a, 2); }
    });
    [S.bride, S.groom, ...S.guests].forEach(a => a.play('cheer')); S.guests.forEach((a, i) => S.wait(i * .1).then(() => S.hop(a, .2, .24, 3))); const b = S.bou; S.tween(.9, k => { b.root.position.set(2.5 - k * 3.4, .9 + Math.sin(k * Math.PI) * 1.9 + k * .6, .1); b.rot = k * 6; }).then(() => { S.fx.burst(at(b), 'petal', 12, { spread: .3 }); S.drop(b); }); S.cam({}, 2);
  },
};

export const merchant = {
  mark: 'stall',
  async setup(S) {
    const m = S.m = S.npc('merchant', 2, -.05); S.shelf = [['pot_violet', 1.25, .5], ['pot_green', 1.55, .62], ['pot_sky', 2.5, .62], ['pot_orange', 2.85, .48]].map(([n, x, z]) => S.prop(n, x, 0, z)); await enterHeroes(S); m.play('give', { loop: false }); S.bubble(m, 'star', 1.2); S.hop(m, .08, .16, 3); S.H.forEach((h, i) => S.wait(i * .12).then(() => S.bubble(h.a, 'q', 1)));
    S.every(1.3, 2.4, () => { if (S.phase) return; if (Math.random() < .6) { m.play('give', { loop: false }); S.hop(m, .05, .12, 4); S.fx.burst(at(m, 1.2, -.3), 'star', 3); } else m.face(pick(['left', 'down'])); }); S.every(.5, 1, () => { const p = pick(S.shelf); if (!p.dead) S.fx.burst(at(p, .5), 'up', 1, { size: .6, col: '#d8b0ff', spread: .3 }); });
  },
  async roll(S) { S.phase = 1; S.cam({ zoom: .92, x: .1 }, 2); S.m.face('left').play('happy'); const C = ['pot_violet', 'pot_green', 'pot_sky', 'pot_orange']; live(S).forEach((h, i) => { h.a.face('down').play('sing'); const p = h.pot = S.prop(C[i % 4]); S.carry(h.a, p, { up: .08 }); h.lk = S.loop((dt, t) => { p.hop = Math.sin(t * 5 + i) * .05; p.rot = Math.sin(t * 7 + i) * .15; }); }); },
  async result(S) {
    const m = S.m, hs = live(S); let sneaky = false, cry = false; S.cam({ zoom: .84, x: -.1 }, 5); hs.forEach((h, i) => { if (!h.pot) { h.pot = S.prop('pot_violet'); S.carry(h.a, h.pot); } S.fx.burst(at(h.a, 1), 'coin', 2, { to: at(m, 1), floor: null, delay: i * .05 }); }); S.sfx('coin');
    await seq(S, hs, hs.length > 2 ? .3 : .45, async (h, i) => {
      const a = h.a, p = h.pot; h.lk?.(); p.rot = 0;
      if (good(h.tier)) { a.face('right').play('point'); S.bubble(m, 'sweat', .8); S.fx.glow(at(a, 1.9), 1.4, '#a0ffd8', { dur: .5 }); S.sfx('sparkle'); await S.wait(.3); S.fx.burst(at(a, 1.9), 'star', 10); if (h.tier === BIG) { cry = true; m.play('shock'); await S.shakeA(m, .05, .2); const p2 = S.prop('pot_gold', m.root.position.x, 1, 0); p2.noShadow = true; await S.tween(.35, k => p2.root.position.set(m.root.position.x + (a.root.position.x + .3 - m.root.position.x) * k, 1 + Math.sin(k * Math.PI) * 1.1 + k * .75, .1)); S.carry(a, p2, { up: .08, dx: .3 }); p.S && S.carry(a, p, { up: .1, dx: -.3 }); S.sfx('sparkle'); S.fx.burst(at(a, 1.9), 'star', 16); } a.face('down').play('cheer'); cheer(S, h, { big: h.tier === BIG }); }
      else { // 喝下去：彩色糖水
        sneaky = true; a.play('cast', { loop: false }); await S.tween(.26, k => { p.rot = -k * 2.2; p.hop = -.35 * k; }); S.fx.burst(at(a, 1), 'rainbow', 14, { each: () => ({ vx: rand(-1, 1), vy: rand(.4, 1.6) }) }); S.sfx('potion'); p.opacity = 0; await S.wait(.2);
        hurt(S, h); if (h.tier === NG) { a.face('down').play('sad'); S.bubble(a, 'dots', 0); S.sfx('bad'); S.loop((dt, t) => { a.sy = .97 + Math.sin(t * 2.4) * .02; }); }
        else { S.sfx('slide_up'); a.setTint('#c08aff', .42); a.play('shock'); S.bubble(a, 'ex', .5); await S.shakeA(a, .08, .4); const x = a.root.position.x; await S.go(a, x + .7, h.home.z + .2, { v: 9, anim: 'panic', end: null }); await S.go(a, x + .1, h.home.z + .3, { v: 9, anim: 'panic', end: null }); a.face('down').play('kneel'); S.loop((dt, t) => { a.pivot.position.x = Math.sin(t * 45) * .025; }); S.every(.35, .7, () => S.fx.burst(at(a, .9), 'sweat', 2)); }
      } void i;
    });
    if (sneaky && !cry) { S.shelf.slice(0, 2).forEach(p => S.drop(p)); m.play('cheer'); S.fx.burst(at(m, 1.7), 'note', 3); await S.hop(m, .16, .16, 3); S.go(m, 7.5, -.4, { v: 3.6, anim: 'walk', end: null }); const w = S.prop('coins_s'); S.carry(m, w, { up: -.1 }); } else if (cry) { m.face('left').play('kneel'); S.every(.25, .45, () => S.fx.burst(at(m, .9), 'sweat', 2, { col: '#8cd0ff' })); } else { m.play('sad'); S.bubble(m, 'dots', 1.6); }
    S.cam({}, 2);
  },
};

export const haunted = {
  mark: 'barn',
  async setup(S) {
    const g = S.gh = S.mon('ghost', 2.1, -.2, 'left'); g.opacity = 0; g.hop = .5; g.mat.emissiveIntensity = .42; g.u.uRim.value = .25; S.hay = S.prop('hay', -4.1, 0, .85); S.props = [S.prop('barrel', 3.4, 0, -.9), S.prop('bucket', 1.2, 0, .7)]; S.loop((dt, t) => { if (!S.gone) g.hop = .45 + Math.sin(t * 2.2) * .13; }); const P = S.board.place; P?.barnDoor?.(1); S.atEnd(() => P?.barnDoor?.(1)); await enterHeroes(S, { v: 2.6 }); await S.tween(.17, k => P?.barnDoor?.(1 - k), ease.in); S.sfx('heavy'); for (const x of [-1.8, -.6, .6]) S.fx.burst({ x, y: .1, z: -3.2 }, 'dust', 4, { size: .8 }); S.flash('#a8c0ff', .3); S.shake(.2); S.sfx(['rumble', 'ghost']); live(S).forEach(h => { h.a.play('shock'); S.bubble(h.a, 'ex', .7); }); S.tween(.7, k => { g.opacity = k * .9; g.sx = g.sy = .6 + .4 * k; }); S.fx.glow({ x: 2.1, y: 1.3, z: -.3 }, 4, '#7090ff', { dur: 1.2, a: .6 }); await S.wait(.5);
    live(S).forEach(h => { h.a.play('shock'); h.sh = S.loop((dt, t) => { h.a.pivot.position.x = Math.sin(t * 38 + h.i) * .016; }); }); S.every(1, 2, () => { if (S.phase) return; if (Math.random() < .5) { g.play('attack', { loop: false, speed: .8 }); S.arc(g, rand(1.4, 2.4), rand(-.5, .3), { h: 0, d: .8, anim: null, e: ease.io }); S.fx.glow(at(g, .9), 3.4, '#8098ff', { dur: .8, a: .45 }); } else { const h = pick(live(S)); if (h) { S.bubble(h.a, 'sweat', .8); S.hop(h.a, .1, .14); } } }); S.every(.2, .4, () => S.fx.burst(at(g, .2), 'up', 1, { col: '#90a8ff', size: .8 }));
  },
  async roll(S) { S.phase = 1; const g = S.gh; S.cam({ zoom: .9 }, 2); g.play('attack', { loop: true, speed: .6 }); S.tween(.8, k => { g.sx = g.sy = 1 + .35 * k; }); S.arc(g, .9, 0, { h: 0, d: .9, anim: null, e: ease.io }); live(S).forEach(h => { h.a.play('kneel'); }); },
  async result(S) {
    const g = S.gh, hs = live(S), best = hs.some(h => h.tier === BIG) ? BIG : hs.some(h => h.tier === OK) ? OK : NG; const hide = hs.some(h => h.tier === NG); S.cam(hide ? { zoom: .95, x: -.95 } : { zoom: .84, x: -.2 }, 5); /* 有人要躲乾草堆：鏡頭往左讓乾草堆入鏡 */ hs.forEach(h => { h.a.play('shock'); }); g.play('attack'); S.arc(g, .7, .1, { h: 0, d: .3, anim: null }); S.sfx('ghost'); S.shake(.2); S.flash('#90a8ff', .25); await S.wait(.36);
    // 膽小的先出事
    await seq(S, hs.filter(h => !good(h.tier)), .22, async h => { const a = h.a; h.sh?.(); a.pivot.position.x = 0;
      if (h.tier === BAD) { S.sfx('slide_down'); a.play('fall'); const q = pile(S, hs.indexOf(h), hs.length), x0 = a.root.position.x, z0 = a.root.position.z; await S.tween(.4, k => { a.root.position.x = x0 + (q.x - x0) * k; a.root.position.z = z0 + (q.z - z0) * k; }); a.play('down'); hurt(S, h); S.fx.burst(at(a), 'dust', 8); const s = S.mon('soul', a.root.position.x, a.root.position.z); s.noShadow = true; s.mat.emissiveIntensity = .6; S.sfx('sigh'); S.tween(1.1, k => { s.hop = .1 + k * 1; s.opacity = .15 + .77 * k; s.root.position.x = a.root.position.x + Math.sin(k * 7) * .22; }, ease.out).then(() => S.loop((dt, t) => { s.hop = 1.1 + Math.sin(t * 2) * .14; s.root.position.x = a.root.position.x + Math.sin(t * 1.3) * .2; })); S.every(.2, .4, () => S.fx.burst({ x: a.root.position.x, y: .4 + s.hop * .5, z: a.root.position.z }, 'up', 1, { col: '#c8dcff', size: .5, spread: .25 })); }
      else { const b = S.hay.root.position; h.hid = true; const n = hs.filter(q => q.hid).length; await S.go(a, b.x + (n - 1) * .5, b.z - .25, { v: 8, anim: 'panic', end: null }); a.face('down').play('kneel'); S.fx.burst(at(a, .3), 'straw', 10); S.loop((dt, t) => { a.pivot.position.x = Math.sin(t * 50) * .028; if (n === 1) S.hay.pivot.position.x = Math.sin(t * 50 + 1) * .016; }); S.every(.6, 1.1, () => { S.fx.burst(at(a, .8), 'sweat', 2); S.fx.burst(at(a, .4), 'straw', 1); }); } });
    const w = hs.filter(h => good(h.tier)); w.forEach(h => { h.sh?.(); h.a.pivot.position.x = 0; });
    if (best === BIG) { const h = w.find(q => q.tier === BIG), a = h.a; await S.go(a, -.6, .15, { v: 7 }); a.face('right').play('cheer', { speed: .5 }); S.sfx(['cheer', 'heavy']); S.cam({ zoom: .72, x: .1 }, 7); for (let i = 0; i < 4; i++) { S.fx.ring({ x: a.root.position.x + .4 + i * .25, y: 1, z: .1 }, 1.4 + i * .9, i % 2 ? '#fff0a0' : '#ffb060', { ground: false, dur: .4 }); S.shake(.22); await S.wait(.06); } g.play('hurt'); g.flash(); S.stop(.1); S.gone = true; g.sx = g.sy = 1.1; S.bubble(g, 'ex', .6); await S.shakeA(g, .1, .24); g.face('right'); S.tween(1, k => { g.root.position.x = .7 + k * 6.4; g.hop = .5 + k * 2.6 + Math.sin(k * 20) * .2; g.opacity = .9 * (1 - k * .8); g.rot = -k * .5; }, ease.in); for (let i = 0; i < 4; i++) { S.fx.burst(at(g, 1), 'sweat', 4); await S.wait(.1); } S.fx.burst(at(a, 1.4), 'star', 14); }
    else if (best === OK) { S.gone = true; S.fx.burst(at(g, .5), 'smoke', 20, { size: 1.2 }); S.sfx('smoke'); g.opacity = 0; const c = S.mon('cat', .7, .3, 'left'); const b = S.props[1]; b.root.position.set(1.25, 0, .5); await S.tween(.25, k => { b.rot = -1.5 * k; c.hop = Math.sin(k * Math.PI) * .3; }); S.fx.burst(at(b, .2), 'water', 14); S.sfx('splash'); S.bubble(c, 'note', 1.4); await S.wait(.15); w.forEach(h => { h.a.play('idle'); S.bubble(h.a, 'dots', .8); }); await S.wait(.35); S.every(1.5, 2.6, () => S.hop(c, .1, .2)); }
    else { g.play('attack'); g.face('left'); S.every(.8, 1.3, () => S.hop(g, .2, .24, 2)); S.fx.burst(at(g, 1.8), 'note', 3); }
    w.forEach((h, i) => cheer(S, h, { big: h.tier === BIG, d: i * .05 })); S.cam(hide ? { x: -.95 } : {}, 2);
  },
};

export const tug = {
  mark: 'field',
  async setup(S) {
    S.mud = puddle(S, .25, .15, 1, .5); S.str = [['strong1', 1.95, 0], ['strong2', 2.6, .12], ['strong3', 3.25, -.05]].map(([id, x, z]) => { const a = S.npc(id, 7, z); a.home = { x, z }; return a; }); S.crowd = crowd(S, [['villager1', -.9, -1.6, 'down'], ['kid1', .3, -1.5, 'down'], ['guest3', 1.6, -1.65, 'down']]); murmur(S, S.crowd, .5, 1);
    S.off2 = 0; S.sag = .16; S.slip = 0; const n = S.H.length; S.H.forEach((h, i) => { h.home = { x: -1.25 - i * .62, z: (i % 2) * .14 }; }); S.str.forEach((a, i) => S.go(a, a.home.x, a.home.z, { v: 5 }).then(() => { if (S.ready2) { a.face('left').play('pull'); return; } a.face('left').play('cheer'); S.hop(a, .14, .2, 2); void i; })); await enterHeroes(S); await S.wait(.25);
    const tail = -1.25 - (n - 1) * .62 - .35; S.flag = S.prop('b_heart', .25, 0, 0); S.flag.opacity = 0; rope(S, t => { const o = S.off2 + (S.phase === 'roll' ? Math.sin(t * 6) * .1 : Math.sin(t * 2.4) * .04), y = .74; if (S.snap) { const k = Math.min(1, (t - S.snap) * 3); return [{ x: tail - k * .2, y: .1, z: .1 }, { x: 0, y: .06, z: .1 }, 0]; } if (S.lost) { const k = Math.min(1, (t - S.lost) * 2.2); return [{ x: tail + k * 2.4, y: y - k * .66, z: .1 }, { x: 3.6, y: y - k * .3, z: 0 }, .1]; } if (S.won) { const k = Math.min(1, (t - S.won) * 2.2); return [{ x: tail, y: y - k * .1, z: .1 }, { x: 2, y: y - k * .66, z: .1 }, .1]; } return [{ x: tail + o, y, z: .16 }, { x: 3.6 + o, y, z: .06 }, S.sag]; });
    S.H.forEach(h => h.a.face('right').play('pull')); S.str.forEach(a => a.face('left').play('pull')); S.loop((dt, t) => { if (S.done) return; const o = S.off2 + (S.phase === 'roll' ? Math.sin(t * 6) * .1 : Math.sin(t * 2.4) * .04); S.H.forEach(h => { if (!h.gone) { h.a.root.position.x = h.home.x + o; h.a.rot = .13 + Math.sin(t * 6 + h.i) * .03; } }); S.str.forEach((a, i) => { a.root.position.x = a.home.x + o; a.rot = -.13 - Math.sin(t * 6 + i) * .03; }); }); S.ready2 = true;
    S.every(.4, .8, () => { if (!S.done) S.fx.burst(at(pick([...S.H.map(h => h.a), ...S.str]), 0), 'dust', 1); });
  },
  async roll(S) { S.phase = 'roll'; S.sag = .02; S.cam({ zoom: .92 }, 2); S.sw = S.every(.18, .34, () => { S.fx.burst(at(pick([...live(S).map(h => h.a), ...S.str]), 1.4), 'sweat', 1); S.fx.burst(at(pick([...live(S).map(h => h.a), ...S.str]), 0), 'dust', 2); }); S.crowd.forEach(c => c.play('cheer')); },
  async result(S, ev) {
    S.phase = 'roll'; S.sag = .02; const g = ev.groupTier, hs = live(S), up = () => { S.done = true; [...hs.map(h => h.a), ...S.str].forEach(a => { a.rot = 0; }); }; S.cam({ zoom: .86 }, 5); S.sfx('rope');
    // 先來回拉一下
    await S.tween(.55, k => { S.off2 = Math.sin(k * Math.PI * 2) * .35; }); 
    if (good(g)) {
      const D = g === BIG ? -1.55 : -.8; await S.tween(.45, k => { S.off2 = D * k; }, ease.in); S.sw?.(); S.shake(.2); S.sfx('thud'); up(); S.won = S.t;
      if (g === BIG) { S.cam({ zoom: 1, x: -.45 - hs.length * .16 }, 6); await seq(S, S.str, .16, async (a, i) => { await S.arc(a, -.15 + i * .5, .12 + (i % 2) * .16, { h: .9, d: .36, spin: .25, anim: 'fly' }); a.play('down'); a.rot = 0; a.setTint('#a8744c', .62); S.fx.burst(at(a), 'mud', 26, { size: 1.3 }); S.shake(.22); S.sfx(['thud', 'slime']); S.dizzy(a, 2); }); S.flash('#fff0c0', .25); S.sfx('cheer'); S.fx.burst({ x: 0, y: 1, z: 0 }, 'star', 16, { spread: 3 }); S.wait(.35).then(() => coinsPop(S, { x: 1.5, y: .9, z: -.3 }, 14)); }
      else { S.str.forEach((a, i) => { a.play('fall'); S.wait(.1 * i).then(() => faceDown(S, a)); }); await S.wait(.4); const e = await getItem(S, hs[0], 'eggs', { x: .3, y: 1.6, z: -1 }); void e; coinsPop(S, { x: -.6, y: .8, z: 0 }, 8); }
      hs.forEach((h, i) => cheer(S, h, { big: g === BIG, d: i * .06 }));
    } else if (g === NG) { await S.tween(.3, k => { S.off2 = .5 * k; }, ease.in); up(); S.lost = S.t; S.sw?.(); S.sfx('slide_down'); S.shake(.16); hs.forEach(h => { S.bubble(h.a, 'ex', .4); h.a.play('shock'); }); await seq(S, hs, .07, async h => { await S.arc(h.a, h.a.root.position.x - .55, h.a.root.position.z, { h: .45, d: .26, anim: 'fly' }); sit(S, h); }); S.str.forEach((a, i) => { a.play('sit'); S.fx.burst(at(a), 'dust', 5); S.wait(.5 + i * .06).then(() => { a.play('cheer'); }); }); }
    else { S.sw?.(); S.stop(.12); S.snap = S.t + .001; up(); S.fx.hit({ x: 0, y: .8, z: .2 }, 1.6, '#ffe0a0'); S.shake(.3); S.sfx('grunt_rope'); hs.forEach(h => { S.bubble(h.a, 'ex', .4); }); await seq(S, hs, .1, async (h, i) => { await S.arc(h.a, .75 - i * .48, .08 + (i % 2) * .22, { h: 1.7, d: .5, spin: -1, anim: 'fly' }); h.a.play('down'); h.a.setTint('#a8744c', .62); S.fx.burst(at(h.a), 'mud', 26, { size: 1.3 }); hurt(S, h); S.shake(.2); S.sfx(['thud', 'slime']); h.dz = S.dizzy(h.a, 2); }); S.cam({ zoom: .9, x: .5 }, 5); S.every(.5, .9, () => S.fx.burst(at(pick(hs).a, .1), 'mud', 2, { pow: .5 })); S.str.forEach((a, i) => { a.face('left').play('cheer'); S.every(.5, .9, () => S.hop(a, .16, .2, 2)); void i; }); S.fx.burst(at(S.str[0], 1.7), 'note', 3); }
  },
};
function faceDown(S, a) { a.play('down'); S.fx.burst(at(a), 'dust', 8); S.shake(.08); }

export const wallet = {
  mark: 'field',
  async setup(S) { const w = S.w = S.prop('wallet', 1, 0, .25); S.every(.35, .7, () => S.fx.burst(at(w, .25), 'star', 1, { spread: .4 })); await enterHeroes(S); live(S).forEach(h => { S.bubble(h.a, 'ex', .9); S.hop(h.a, .2, .22); }); await S.wait(.25); await Promise.all(live(S).map((h, i) => S.go(h.a, .1 - i * .78, h.home.z, { v: 5 }))); },
  async result(S) {
    const w = S.w, hs = live(S); S.cam({ zoom: .8, x: .2, y: -.1 }, 4); S.sfx('chest'); await S.tween(.3, k => { w.hop = Math.sin(k * Math.PI) * .5; w.sx = w.sy = 1 + k * .5; }); S.fx.glow(at(w, .3), 2.4, '#ffe08a', { dur: .7 }); await S.shakeA(w, .06, .22);
    hs.forEach((h, i) => { for (let k = 0; k < 2; k++) S.wait(i * .1 + k * .2).then(() => coinsTo(S, at(w, .4), h, 5)); }); S.fx.burst(at(w, .3), 'coin', 10); await S.wait(.6);
    await seq(S, hs, .16, async (h, i) => { const a = h.a; if (h.tier === BIG) { S.bubble(a, 'idea', .5); await S.wait(.15); const x = 1.75 + i * .82; await S.go(a, x, .5 - i * .28, { v: 7 }); S.fx.burst({ x: x + .3, y: .2, z: .6 }, 'leaf', 12); S.sfx('step'); await getItem(S, h, 'wallet', { x: x + .3, y: .1, z: .6 }); S.sfx('sparkle'); S.fx.burst(at(a, 1.8), 'coin', 10); } cheer(S, h, { big: h.tier === BIG }); }); S.cam({}, 2);
  },
};

export const well = {
  mark: 'well',
  async setup(S) { S.wp = S.mark.spot ? { x: S.mark.spot[0], y: S.mark.spot[1], z: S.mark.spot[2] } : { x: 2.5, y: .98, z: -.55 }; S.every(.3, .6, () => S.fx.burst(S.wp, 'up', 1, { col: '#8fdcff', size: .8 })); await enterHeroes(S); await Promise.all(live(S).map((h, i) => S.go(h.a, S.wp.x - 1.5 - i * .8, h.home.z, { v: 4 }))); },
  async result(S) {
    const p = S.wp, hs = live(S); S.cam({ zoom: .84, x: .4 }, 4); await seq(S, hs, .14, async h => { h.a.face('right').play('give', { speed: 1.6 }); await S.wait(.14); const c = S.prop('coin1', 0, -5, 0); c.noShadow = true; const a = at(h.a, 1, .3); S.sfx('coin'); await S.tween(.42, k => { c.root.position.set(a.x + (p.x - a.x) * k, a.y + (p.y - a.y) * k + Math.sin(k * Math.PI) * 1, a.z + (p.z - a.z) * k); c.rot = k * 9; }); S.drop(c); S.fx.burst(p, 'water', 8, { pow: .8 }); h.a.play('sing'); S.fx.ring({ ...p, y: p.y }, 1.1, '#a8e8ff', { dur: .4 }); });
    await S.wait(.1); S.fx.beam({ ...p, y: p.y - .3 }, 1.6, 5, '#8fdcff', { dur: .9 }); S.fx.glow({ ...p, y: p.y + .5 }, 3, '#8fdcff', { dur: .9 }); S.sfx('holy'); S.fx.burst(p, 'water', 22, { pow: 1.1 }); const big = hs.filter(h => h.tier === BIG);
    if (big.length) { const e = S.npc('elf', p.x - .3, p.z + .95, 'left'); e.noShadow = true; e.setTint('#8fdcff', .5); e.opacity = 0; e.hop = .3; S.tween(.6, k => { e.hop = .3 + k * .55; e.opacity = .86 * k; }, ease.out); S.loop((dt, t) => { if (e.opacity > .8) e.hop = .85 + Math.sin(t * 2) * .08; }); S.every(.15, .3, () => S.fx.burst(at(e, .1), 'up', 1, { col: '#a8ecff', size: .8 })); await S.wait(.5); e.play('give', { loop: false }); S.cam({ zoom: .74, x: .4, y: .15 }, 5); await Promise.all(big.map((h, i) => S.wait(i * .1).then(() => getItem(S, h, pick(['pot_sky', 'pot_violet', 'pot_gold']), at(e, .9, -.3))))); S.sfx('sparkle'); }
    hs.forEach((h, i) => { S.fx.burst(at(h.a), 'up', 12, { col: ['#6ab8ff', '#c8e8ff'], over: .4 }); if (h.tier !== BIG) { h.a.face('right').play('happy'); S.bubble(h.a, 'star', 1.2); S.hop(h.a, .16, .24, 2); } else cheer(S, h, { big: true, d: i * .05 }); }); S.cam({}, 2);
  },
};

export const granny = {
  mark: 'plaza',
  async setup(S) { const g = S.gr = S.npc('granny', 1.7, 0), c = S.ck = S.prop('cookies', 0, 0, 0); S.carry(g, c, g.story ? { up: -.66, dx: -.4 } : { up: -.72, dx: -.38 }); S.every(.4, .8, () => S.fx.burst(at(g, .95, -.35), 'smoke', 1, { size: .3, col: '#fff4e4', pow: .25, each: () => ({ a: .4, grow: 1.4 }) })); S.crowd = crowd(S, [['kid2', 2.7, .35], ['kid1', 3.2, -.4]]); S.crowd.forEach(k => k.play('happy')); murmur(S, S.crowd, .5, 1); await enterHeroes(S); g.play('happy'); S.bubble(g, 'heart', 1.4); live(S).forEach(h => { h.a.play('happy'); S.hop(h.a, .16, .2, 2); }); },
  async result(S) {
    const g = S.gr, hs = live(S); S.cam({ zoom: .8, x: -.1 }, 4); g.play('give', { loop: false }); await seq(S, hs, .13, async h => { const it = S.prop('b_star'); it.opacity = 0; S.drop(it); const ck = S.prop('cookies', 0, -5, 0); ck.noShadow = true; ck.sx = ck.sy = .6; const f = at(g, .9, -.4); await S.tween(.35, k => { const q = h.a.root.position; ck.root.position.set(f.x + (q.x + .2 - f.x) * k, f.y + Math.sin(k * Math.PI) * .8 - k * .05, f.z + (q.z + .1 - f.z) * k); }); h.a.play('cast', { loop: true, speed: 2.4 }); const e = S.every(.07, .12, () => S.fx.burst(at(h.a, 1), 'mud', 1, { col: ['#dcac74', '#8c5634', '#f8dcb0'], pow: .5, size: .5 })); S.sfx('step'); await S.wait(.5); e(); S.drop(ck); S.fx.burst(at(h.a), 'up', 12, { col: ['#8cf08a', '#d8ffc8'] }); S.sfx('good'); h.a.face('right').play('happy'); S.bubble(h.a, 'heart', 1.6); });
    const b = hs.filter(h => h.tier === BIG); for (const h of b.slice(0, 2)) { await S.go(g, h.a.root.position.x + .62, h.a.root.position.z + .06, { v: 6, anim: 'walk' }); g.play('give', { loop: false }); S.squash(h.a, .16, .3); S.fx.burst(at(h.a, 1.5), 'heart', 6); coinsTo(S, at(g, 1), h, 8); S.sfx('coin'); await S.wait(.22); } if (b.length) S.go(g, .35, .1, { v: 4, anim: 'walk' }).then(() => { g.face('left').play('happy'); }); else g.play('happy'); hs.forEach((h, i) => cheer(S, h, { big: h.tier === BIG, d: i * .06 })); S.cam({}, 2);
  },
};
void mid; void launch; void all;
