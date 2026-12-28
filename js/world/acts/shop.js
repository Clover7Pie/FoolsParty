// 商店：大家進店裡逛，老闆招呼；買到東西就舉起來。貨架上的商品可以直接點。
import * as THREE from 'three';
import { rand, pick } from './stage.js';
import { at, seq } from './common.js';

export const shop = {
  mark: 'shop', share: .152,
  async setup(S) {
    const K = S.mark.keeper, k = S.keeper = S.npc('shopkeeper', K ? K[0] - S.mark.pos[0] : 2.2, K ? K[2] - S.mark.pos[2] : -.4, 'left'); k.root.position.y = K ? K[1] - S.mark.pos[1] + .32 : 0; k.noShadow = true; // 櫃台後面墊高一點，才看得到人
   
    k.face('down').play('cheer'); S.bubble(k, 'note', 1.3); S.hop(k, .1, .2, 3); const n = S.H.length; S.H.forEach((h, i) => { h.home = { x: -6.55 + i * 1.05 + (4 - n) * .5, z: -.05 + (i % 2) * .3 }; }); await seq(S, S.H, .12, async h => { h.a.root.position.set(-8.6 - h.i * .5, 0, h.home.z); await S.go(h.a, h.home.x, h.home.z, { v: 4.4, anim: 'walk' }); }); k.face('down').play('happy'); S.wait(1).then(() => k.play('idle'));
    // 逛：看架上的東西、點點頭、換個位置
    S.every(1, 2, async () => { const h = pick(S.H); if (h.busy || h.gone) return; h.busy = true; const r = Math.random(); if (r < .45) { await S.go(h.a, h.home.x + rand(-.35, .35), h.home.z + rand(-.15, .15), { v: 1.6, anim: 'walk' }); h.a.face('up').play('idle'); } else if (r < .75) { h.a.face('up'); S.bubble(h.a, pick(['dots', 'heart', 'q']), 1.1); await S.wait(.6); } else { h.a.face(pick(['down', 'right', 'up'])); await S.hop(h.a, .06, .18, 2); } h.busy = false; });
    S.every(3, 5, () => { k.play('happy', { loop: false }); S.hop(k, .07, .2, 2); });
  },
  // 有人買了東西
  async bought(S, h, item) {
    const a = h.a; h.busy = true; S.sfx('coins'); a.face('down').play('cheer'); const it = S.icon(item); if (it) { it.position.y = .4; const p = a.root.position; let t = 0; const off = S.loop(dt => { t += dt; it.position.set(p.x, p.y + a.height + .12 + a.hop + Math.sin(t * 5) * .03, p.z + .05); it.rotation.y = 0; }); S.fx.glow(at(a, a.height + .3), 1.5, '#fff0a0', { dur: .6 }); S.fx.burst(at(a, a.height + .3), 'star', 9, { spread: .5 }); S.keeper?.play('happy'); await S.hop(a, .14, .2, 3); await S.wait(.5); off(); it.removeFromParent(); } a.face('up').play('idle'); h.busy = false;
  },
  async result(S) { S.keeper?.face('down').play('cheer'); S.bubble(S.keeper, 'heart', 1.2); S.H.forEach((h, i) => { h.a.face('down').play('happy'); S.wait(i * .08).then(() => S.hop(h.a, .12, .2, 2)); }); await S.wait(.4); },
};
void THREE;
