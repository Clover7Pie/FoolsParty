// 其他地點的事件：用「配角＋道具＋成功／失敗的反應」拼出一段小戲；也管魔王戰
import { ease, rand, pick, puddle } from './stage.js';
import { BIG, OK, NG, BAD, good, at, mid, enterHeroes, seq, cheer, sweat, faceplant, launch, sit, coinsTo, coinsPop, getItem, strike, jobCol, hurt } from './common.js';

const live = S => S.H.filter(h => !h.gone);
// npc：右邊的人（怪物寫 m:）；prop：前面的東西；ok／ng：反應；mark：在哪演
const CFG = {
  elfgate: { npc: ['elf'], prop: ['tablet'], ng: 'dust', item: 'pot_green', col: '#a0f0c0' },
  mushroom: { npc: ['elf'], prop: ['gift'], ok: 'chat' }, lost: { npc: [], ng: 'spin', mist: true }, spring: { npc: ['elf'], ng: 'splash', item: 'pot_sky', water: true },
  curse: { npc: [], prop: ['tablet'], ng: 'curse', col: '#a070ff' }, pickpocket: { npc: ['goblin1', 'goblin2', 'goblin3'], ng: 'rob' }, bargain: { npc: ['merchant'], prop: ['coins_m'], ng: 'kick' }, cook: { npc: ['cook'], prop: ['meat'], ng: 'smoke' }, drink: { npc: ['strong2'], prop: ['barrel'], ng: 'sleep' },
  rockfall: { npc: ['miner'], ng: 'rock' }, carry: { npc: ['miner'], prop: ['box'], ng: 'heavy' }, babydragon: { npc: ['m:babydragon'], ng: 'kick' }, forge: { npc: ['miner'], prop: ['box', 'hammer'], ng: 'smoke' },
  knight: { npc: ['officer'], prop: ['flag'], ng: 'kick' }, taxman: { npc: ['officer'], prop: ['scroll'], ng: 'rob' }, prayer: { npc: ['priest'], ng: 'sleep', item: 'pot_white', col: '#fff0a0' },
  fishing: { npc: ['pirate2'], prop: ['bucket'], ng: 'splash', water: true }, storm: { npc: [], ng: 'splash', water: true, mist: true }, repair: { npc: ['guest2'], prop: ['box', 'hammer'], ng: 'splash', water: true },
  trap: { npc: [], prop: ['tablet'], ng: 'hole', item: 'amulet2' }, lockbox: { npc: [], prop: ['chest', 'chest'], ng: 'bite', item: 'amulet' }, hoard: { npc: ['m:dragon'], prop: ['coins_l'], ng: 'kick', item: 'amulet3' },
};
export const genericSheets = id => (CFG[id]?.npc || []).map(n => n.replace('m:', ''));
export const generic = {
  mark: id => (CFG[id]?.water ? 'well' : ['bargain', 'cook', 'drink', 'taxman'].includes(id) ? 'stall' : ['curse', 'trap', 'lockbox', 'rockfall'].includes(id) ? 'barn' : 'field'),
  async setup(S, ev) {
    const F = S.F = CFG[ev.defId] || { npc: ['villager1'], ng: 'dust' }; S.np = F.npc.map((n, i) => { const id = n.replace('m:', ''), a = n.startsWith('m:') ? S.mon(id, 6, 0) : S.npc(id, 6 + i, 0), t = [2.5 + i * .75, (i % 2) * .4 - (id === 'dragon' ? .8 : 0)]; if (id === 'dragon') { a.root.position.set(3.4, 0, -.9); a.play('idle'); } else S.go(a, t[0], t[1], { v: 4.5 }).then(() => { a.face('left').play('happy'); S.bubble(a, F.ng === 'rob' ? 'star' : 'note', 1.1); }); return a; });
    S.pr = (F.prop || []).map((n, i) => S.prop(n, 1.2 + i * .85, 0, -.1 - i * .2)); if (F.water) puddle(S, 1.2, .5, 1.2, .5, ['#1c3448', '#2c5a78', '#3c7ca0', '#8cd0e8']); if (F.mist) S.every(.12, .25, () => S.fx.burst({ x: rand(-4, 4), y: rand(0, 1.4), z: rand(-.8, 1) }, 'smoke', 1, { size: 1.5, col: '#9fb0c8', pow: .3, each: () => ({ a: .5, life: rand(1, 1.8) }) }));
    await enterHeroes(S); live(S).forEach(h => S.bubble(h.a, pick(['ex', 'q']), .9)); S.every(1.2, 2.2, () => { if (S.phase) return; const a = pick([...S.np, ...live(S).map(h => h.a)]); if (a) { S.hop(a, .1, .2, 2); if (Math.random() < .4) S.bubble(a, pick(['q', 'dots', 'note']), 1); } });
  },
  async roll(S) { S.phase = 1; S.cam({ zoom: .92 }, 2); live(S).forEach(h => { h.a.face('right').play('guard'); h.au = S.fx.circle(at(h.a), 1.4, jobCol(h)[0], { loop: true }); h.sw = S.every(.6, 1.1, () => S.fx.burst(at(h.a, 1.4), 'sweat', 1)); }); },
  async result(S, ev) {
    const F = S.F, hs = live(S); S.phase = 2; hs.forEach(h => { h.au?.stop(); h.sw?.(); }); S.cam({ zoom: .86, x: -.1 }, 5); await seq(S, hs, hs.length > 2 ? .3 : .45, async (h, i) => {
      if (h.tier === 'miss') { h.a.play('sad'); S.bubble(h.a, 'dots', 1.4); return; }
      if (good(h.tier)) { await S.hop(h.a, .3, .24); S.fx.ring(at(h.a), 1.8, F.col || '#ffe08a'); if (h.tier === BIG) { S.sfx('sparkle'); if (F.item && i === 0) await getItem(S, h, F.item, { x: 1.2, y: .6, z: 0 }); coinsPop(S, { x: 1.2, y: .6, z: .1 }, 10); } else coinsTo(S, { x: 1.2, y: .6, z: 0 }, h, 4); cheer(S, h, { big: h.tier === BIG }); if (F.ok === 'chat') S.bubble(S.np[0] || h.a, 'note', 1.4); }
      else await (NGS[F.ng] || NGS.dust)(S, h, h.tier === BAD);
    });
    S.np.forEach(a => { if (good(ev.groupTier) !== (F.ng === 'rob')) a.play(a.has('cheer') ? 'cheer' : 'idle'); }); S.cam({}, 2); await S.wait(.1);
  },
};
const NGS = {
  async dust(S, h, bad) { S.fx.burst(at(h.a, 1), 'smoke', 16, { col: ['#ffe48a', '#ffd0e0'] }); h.a.play('shock'); await S.shakeA(h.a, .06, .3); bad ? await faceplant(S, h) : sit(S, h); },
  async spin(S, h) { h.a.play('panic'); await S.tween(.6, k => { h.a.sx = Math.cos(k * 18); }); h.a.sx = 1; await faceplant(S, h); },
  async splash(S, h, bad) { h.a.play('panic'); await S.arc(h.a, .7 - h.i * .35, .5, { h: .9, d: .34, spin: 1, anim: 'fly' }); h.a.play(bad ? 'shock' : 'sit'); if (bad) { h.a.face('down'); h.a.hop = -.7; h.a.noShadow = true; S.loop((dt, t) => { h.a.hop = -.72 + Math.sin(t * 4 + h.i) * .06; }); } S.fx.burst(at(h.a, .2), 'water', 24, { size: 1.2 }); hurt(S, h); S.shake(.12); S.sfx('splash'); h.a.setTint('#70b0ff', .4); S.every(.4, .8, () => S.fx.burst(at(h.a, .8), 'water', 2, { pow: .5 })); },
  async curse(S, h, bad) { S.fx.circle(at(h.a), 1.9, '#a050ff', { dur: 1 }); h.a.setTint('#9060f0', .7); h.a.play('shock'); hurt(S, h); await S.shakeA(h.a, .06, .4); if (bad) await faceplant(S, h); else { const f = S.prop('bouquet'); f.sx = f.sy = .8; S.carry(h.a, f, { up: -.12 }); h.a.play('sad'); S.sfx('pop'); } },
  async rob(S, h, bad) { S.fx.burst(at(h.a, .4), 'smoke', 10); h.a.play('hurt'); hurt(S, h); await S.tween(.3, k => { h.a.sx = Math.cos(k * 13); }); h.a.sx = 1; bad ? await faceplant(S, h, { dx: -.2 }) : (h.a.play('sad'), sweat(S, h)); },
  async kick(S, h, bad) { const a = S.np[0]; if (a) { a.play('attack'); S.hop(a, .3, .2); } await S.wait(.12); await launch(S, h, h.home.x - (bad ? 1.4 : .6), h.home.z, { hgt: bad ? 2.4 : 1, d: bad ? .7 : .45, spin: bad ? -2 : -1 }); h.dz = S.dizzy(h.a); },
  async smoke(S, h, bad) { S.fx.hit({ x: 1.1, y: .7, z: .2 }, 2, '#ff9040'); S.fx.burst({ x: .9, y: .5, z: .2 }, 'smoke', 20, { col: ['#5a5460', '#8a8490'], size: 1.3 }); S.shake(.2); S.sfx(['burst', 'smoke']); h.a.setTint('#40363c', .85); hurt(S, h); bad ? await launch(S, h, h.home.x - .8, h.home.z, { hgt: 1, d: .4, spin: -1 }) : h.a.play('sad'); S.every(.4, .8, () => S.fx.burst(at(h.a, 1), 'smoke', 1, { size: .5, col: '#8a8490' })); },
  async sleep(S, h) { h.a.play('sing'); await S.tween(.5, k => { h.a.rot = Math.sin(k * 9) * .15; }); h.a.rot = 0; h.a.play('down'); hurt(S, h); S.fx.burst(at(h.a), 'dust', 6); S.every(.7, 1, () => S.fx.burst(at(h.a, .4), 'note', 1, { col: '#a8c8ff', size: .8 })); },
  async rock(S, h, bad) { const r = S.prop('rock', h.a.root.position.x, 0, h.a.root.position.z + .02); r.sx = r.sy = bad ? 2.4 : 1.6; h.a.play('shock'); r.hop = 4.5; await S.tween(.3, k => { r.hop = 4.5 - k * 3.1; }, ease.in); S.shake(.3); S.sfx('heavy'); hurt(S, h); S.fx.burst(at(h.a), 'dust', 12); h.a.sy = .3; h.a.sx = 1.5; r.hop = .35; await S.wait(.4); if (!bad) { S.arc(r, h.a.root.position.x + .9, .4, { h: .4, d: .3, anim: null }); await S.tween(.3, k => { h.a.sy = .3 + .7 * k; h.a.sx = 1.5 - .5 * k; }, ease.back); sit(S, h); } else S.every(.6, 1, () => S.squash(r, .1, .2)); },
  async heavy(S, h, bad) { h.a.play('cheer'); S.shakeA(h.a, .06, .4); await sweat(S, h, 2); hurt(S, h); S.stop(.1); h.a.play(bad ? 'down' : 'kneel'); S.shake(.14); S.bubble(h.a, 'anger', 0); },
  async hole(S, h, bad) { h.a.play('shock'); S.bubble(h.a, 'ex', .4); await S.wait(.2); puddle(S, h.a.root.position.x, h.a.root.position.z, .55, .24, ['#08060c', '#0c0a14', '#120e1c', '#120e1c']); h.a.noShadow = true; await S.tween(.3, k => { h.a.hop = -1.1 * k; }, ease.in); hurt(S, h); if (!bad) { await S.wait(.3); await S.arc(h.a, h.a.root.position.x + .7, h.a.root.position.z + .2, { h: .9, d: .35 }); sit(S, h); } else S.loop((dt, t) => { h.a.hop = -1 + Math.sin(t * 5) * .06; }); },
  async bite(S, h, bad) { const c = S.pr[0]; h.a.play('kneel'); await S.wait(.15); if (bad && c) { hurt(S, h); S.stop(.1); S.shake(.2); h.a.play('panic'); S.loop((dt, t) => { const x = h.home.x + Math.sin(t * 2.4) * .9; h.a.face(Math.cos(t * 2.4) > 0 ? 'right' : 'left'); h.a.root.position.x = x; h.a.hop = Math.abs(Math.sin(t * 9)) * .14; c.root.position.set(x - (Math.cos(t * 2.4) > 0 ? .5 : -.5), h.a.hop + .3, h.a.root.position.z - .02); }); } else { S.bubble(h.a, 'anger', 1); sit(S, h, false); S.fx.hit(at(h.a, .6, .3), .8, '#ff8060'); } },
};

// 魔王戰：全隊一起上
export const boss = {
  mark: 'battle',
  async setup(S) { const b = S.foe = S.mon('boss', 3.1, -.1); b.home = { x: 3.1, z: -.1 }; b.root.scale.setScalar(1.55); b.opacity = .02; S.fx.circle({ x: 3.1, y: 0, z: 0 }, 4.4, '#ff3a60', { loop: true, spin: .3 }); S.every(.1, .2, () => S.fx.burst(at(b), 'up', 2, { col: ['#ff3a60', '#8a40ff'], spread: 1.8 })); enterHeroes(S, { pose: 'guard' }); S.shake(.2); await S.tween(.7, k => { b.opacity = .02 + .98 * k; b.hop = .9 * (1 - k) + .12; }); b.opacity = 1; S.loop((dt, t) => { if (!S.phase) b.hop = .12 + Math.sin(t * 2) * .06; }); b.play('cheer', { loop: false }); S.fx.ring(at(b), 5, '#ff3a60'); },
  async roll(S) { S.phase = 1; S.cam({ zoom: .93 }, 2); S.foe.play('cast', { loop: true, speed: .7 }); S.orb = S.fx.glow(at(S.foe, 3), 2.6, '#ff3a60', { loop: true, dur: 2, a: 1 }); live(S).forEach(h => { h.a.face('right').play('guard'); h.au = S.fx.circle(at(h.a), 1.5, jobCol(h)[0], { loop: true }); h.sw = S.every(.1, .2, () => S.fx.burst(at(h.a), 'up', 1, { col: jobCol(h)[0] })); }); },
  async result(S, ev) {
    S.phase = 2; const b = S.foe, hs = live(S), g = ev.groupTier; S.orb?.stop(); hs.forEach(h => { h.au?.stop(); h.sw?.(); }); b.play('attack', { hold: true }); S.sfx('burst'); S.shake(.2); await S.wait(.2);
    if (good(g)) { S.cam({ zoom: .84, x: .4 }, 6); let push = 0; const hit = (p, c) => { b.flash(); b.play('hurt'); S.fx.hit(mid(b), p >= 1 ? 2.6 : 1, c); if (p >= 1) { S.shake(.24); S.stop(.07); push += .12; b.root.position.x = 3.1 + push; } }; await seq(S, hs, .34, (h, i) => strike(S, h, b, hit, { power: i === hs.length - 1 && g === BIG ? 2 : 1 })); if (g === BIG) { S.flash('#ffffff', .5); S.slow(.25, 350); S.fx.ring(mid(b), 6, '#ffe08a', { ground: false }); await S.arc(b, 5.2, -.3, { h: 1.2, d: .5, spin: -1, anim: 'fly' }); b.play('sit'); S.dizzy(b); S.shake(.4); } else b.play('kneel'); hs.forEach((h, i) => cheer(S, h, { big: g === BIG, d: i * .06 })); }
    else { S.fx.burst(at(b, 1.4), 'spark', 24, { col: ['#ff3a60', '#ffa0b0'], vx: -7, size: 2 }); S.flash('#ff3a60', .4); S.shake(.4); await seq(S, hs, .08, async (h, i) => { await launch(S, h, h.home.x - .9 - i * .1, h.home.z, { hgt: 2, d: .7, spin: -2 }); h.dz = S.dizzy(h.a); if (g === BAD) h.a.sy = .55; }); b.play('cheer'); S.every(.6, 1, () => { S.fx.burst(at(b, 2.6), 'note', 1); }); }
    S.cam({}, 2);
  },
};
void OK; void NG;
