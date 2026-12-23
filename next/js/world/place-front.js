// 鏡頭退遠以後才看得到的地方：河的南岸、村民和動物，還有擋在鏡頭前面的樹影（前景，會被景深糊掉）。
//   south(K, T, ctx)      河的兩岸：小路、板橋、小船、羊圈、田……跟村子一起併進大模型（都很矮，舞台的鏡頭低也不會擋到人）
//   boardFront(...)       走棋盤時畫面下緣的樹頂和屋頂；事件舞台的鏡頭比較低，會收起來
//   stageFrame(...)       事件舞台左右兩邊的樹幹、垂下來的樹枝、鏡頭前的草；照畫面寬窄貼著邊
//   folk(...)             不相干的村民：散步、釣魚、追貓（只有新手村、只在走棋盤時出現）
import * as THREE from 'three';
import * as B from './place-build.js';
import { Kit } from './place-kit.js';
import { makeNpc, makeMonster } from './actors.js';
import { crisp } from './world.js';
import { hash } from './tex.js';

const boat = (K, x, z, ry, y = -.42) => { K.push(x, y, z, ry); for (const s of [-1, 1]) { K.quad('wood', s > 0 ? [-1.5, .5, .56] : [1.3, .5, -.56], s > 0 ? [1.3, .5, .56] : [-1.5, .5, -.56], s > 0 ? [1, 0, .3] : [-1.2, 0, -.3], s > 0 ? [-1.2, 0, .3] : [1, 0, -.3], { tint: .8, n: [0, .2, s] }); K.beam('timber', [-1.5, .52, s * .56], [1.3, .52, s * .56], .1, .1, { up: [0, 1, 0], tint: 1.2 }); K.beam('timber', [1.3, .52, s * .56], [1.95, .64, 0], .1, .1, { up: [0, 1, 0], tint: 1.2 }); } K.quad('woodDark', [-1.5, .3, .5], [1.3, .3, .5], [1.3, .3, -.5], [-1.5, .3, -.5], { tint: .7 }); K.quad('wood', [1.3, .5, .56], [1.95, .62, 0], [1.6, .05, 0], [1, 0, .3], { tint: .95 }); K.box('timber', -1.5, .1, 0, .1, .44, 1.1); for (const a of [-.7, .4]) K.box('wood', a, .34, 0, .28, .06, 1.06, { tint: 1.15 }); K.beam('timber', [-.4, .5, .3], [1.2, .6, 1.1], .05, .05, { tint: 1.3 }); K.pop(); };
const sheep = (K, x, z, ry, y = 0) => { K.push(x, y, z, ry); for (const a of [-.2, .2]) for (const b of [-.12, .12]) K.box('plain', a, 0, b, .07, .24, .07, { tint: [.16, .12, .16] }); K.cyl('white', 0, .16, 0, .24, .33, .16, { seg: 8, tint: .92 }); K.cyl('white', 0, .32, 0, .36, .34, .18, { seg: 8, tint: 1.05 }); K.cyl('white', 0, .5, 0, .34, .16, .12, { seg: 8, tint: 1.12 }); K.box('plain', .38, .3, 0, .2, .2, .18, { tint: [.2, .15, .19] }); K.box('white', .33, .47, 0, .2, .09, .2, { tint: 1.1 }); K.pop(); };
const hive = (K, x, z, y = 0) => { K.push(x, y, z); B.foot(K, .5, .5, 0, 0); K.box('timber', 0, 0, 0, .5, .3, .4); for (let i = 0; i < 4; i++) K.cyl('straw', 0, .3 + i * .14, 0, .27 - i * .045, .25 - i * .05, .14, { seg: 8, tint: 1.05 }); K.box('plain', 0, .36, .25, .1, .07, .04, { tint: [.1, .06, .08] }); K.pop(); };

export function south(K, T, { G, L1 }) {
  const home = T.key === 'village', green = !T.noFringe, lava = T.water === 'lava';
  // 南岸的小路、過河的板橋
  if (!lava) { for (let i = 0; i < 9; i++) K.box('wood', 13.4, .02 + Math.sin((i + .5) / 9 * Math.PI) * .16, 6.75 + i * .36, 1.35 + hash(i, 1) * .1, .09, .33, { tint: .85 + hash(i, 2) * .25 }); for (const s of [-1, 1]) for (const z of [6.7, 8.2, 9.7]) K.box('timber', 13.4 + s * .66, -.7, z, .13, 1.45, .13, { along: true }); for (const s of [-1, 1]) K.beam('timber', [13.4 + s * .66, .68, 6.7], [13.4 + s * .66, .68, 9.7], .08, .08, { up: [0, 1, 0], tint: 1.15 }); }
  if (home || T.key === 'port' || T.key === 'market' || T.key === 'capital') { boat(K, 5.6, 7.55, .12); boat(K, 17.4, 8.9, -.2); }
  if (!green) { for (const [x, z, s] of [[-30, 6, 1.4], [-24, 9.4, 1], [-8.6, 7, 1.1], [1, 10.4, 1.2], [9, 11, 1.5], [17, 11.6, 1.2], [11, 5.4, .8], [-15, 10.5, 1.3], [30, 6.5, 1], [35, 8, 1.4]]) B.rock(K, x, z, s, { y: x > 26 ? L1 : 0 }); return; }
  for (const [x, z, s, b] of [[-36, 5, 1, 'daisy'], [-31.5, 10, 1.1, null], [-22.5, 9.6, 1, 'poppy'], [-9.1, 9.3, 1, 'yellow'], [-4.6, 9.7, .9, null], [2.4, 9.8, .9, 'blue'], [9.4, 10, 1, 'daisy'], [17, 10.9, 1, null], [8.6, 5.7, .8, null], [21.4, 6.2, .9, 'daisy'], [27.6, 6.4, 1, 'poppy'], [36.4, 6, 1.1, null], [24.8, 3.4, .9, 'blue']]) B.bush(K, x, z, { y: x > 26.4 ? L1 : 0, s, row: T.trees?.bush ?? (hash(x * 9 | 0, 4) > .6 ? 1 : 0), bloom: b });
  B.fence(K, [[-8.2, 11.9], [-3, 12.3], [2.2, 12.6]], { h: .55 }); B.fence(K, [[5, 12.7], [11.6, 13]], { h: .55 });
  for (const [x, z, s] of [[-1.4, 9.4, .6], [10.8, 6.1, .5], [20.2, 10.6, .8], [19.6, 13.8, .9]]) B.rock(K, x, z, s);
  if (!home) return;
  // 西邊的麥田
  G.fields.push({ x0: -34, x1: -23.6, z0: 5.6, z1: 9 }); for (let j = 0; j < 5; j++) for (let x = -33.7; x < -23.9; x += j % 2 ? .52 : .8) { if (hash(x * 10 | 0, j, 9) < .08) continue; K.plant(j % 2 ? 'wheat' : 'cabbage', x, 0, 6 + j * .62, j % 2 ? 1 : .8); } B.fence(K, [[-34.3, 9.1], [-34.3, 5.3], [-29.6, 5.2]], { h: .55 }); B.fence(K, [[-28, 5.2], [-23.3, 5.2], [-23.2, 9]], { h: .55 });
  B.hay(K, -8.9, 7.6, .8); B.hayBale(K, -9.9, 9.9, .3); B.cart(K, -21.9, 10.9, { ry: -.2 }); K.plant('pumpkin', -21.9, .6, 10.9, .8); K.plant('pumpkin', -21.5, .6, 11.1, .7);
  // 羊圈、晾衣繩、蜂箱、柴堆
  B.fence(K, [[14.9, 7.2], [14.8, 5.1], [20.6, 5], [20.9, 7.4]], { h: .55 }); for (const [x, z, r] of [[16.1, 6.1, .3], [17.7, 5.7, 2.7], [18.9, 6.6, -.4], [17, 6.9, 3.4]]) sheep(K, x, z, r); B.hayBale(K, 19.9, 5.7, .4); B.bucket?.(K, 15.4, 5.6);
  B.laundry(K, [15.9, 11.6], [18.4, 12]); hive(K, -3.2, 9.5); hive(K, -2.3, 9.8); hive(K, -1.5, 9.4); B.logs(K, 7.7, 10.6); B.bench(K, 4.2, 10.3, { w: 1.4 }); B.lantern(K, 11.9, 10.4, { h: 1.8 }); B.barrel(K, 15, 10.4, .8);
}

// 前景用的樹：顏色壓暗，靠鏡頭那面本來就在影子裡
const dim = (K, k) => { K.leaves.forEach(l => { l[9] *= k; }); K.plants.forEach(p => { p[5] = (p[5] || 1) * k; }); for (const g of K.g.values()) for (let i = 0; i < g.c.length; i++) g.c[i] *= k; };
const kit = (world, K) => { const F = new Kit(world); Object.assign(F.defs, K.defs); F.uT = K.uT; F.uLamp = K.uLamp; F.tk = K.tk; F.tg = K.tg; F.litShare = .7; return F; };
const still = g => { g.traverse(o => { if (o.isMesh) o.castShadow = false; }); return g; };

// 有自己地形的地點（PL.front／PL.view）：自己擺前景；view 的東西貼在鏡頭四周，座標是「畫面邊緣」：x、y 在 ±1 之間，z 是離鏡頭多遠
export function boardFront(world, K, T, { L1, PL }) {
  if (PL?.front || PL?.view) {
    const F = kit(world, K), g = new THREE.Group(), g1 = new THREE.Group(), L = []; PL.front?.(F, K, T); dim(F, .62); F.build(g1); still(g1); g.add(g1); let V = null, vg = null;
    if (PL.view) { vg = new THREE.Group(); for (const s of [-1, 1]) { const f = kit(world, K), o = new THREE.Group(); PL.view(f, s, T); dim(f, .42); f.build(o); still(o); vg.add(o); L.push(f); } V = vg.children; }
    const n = [F, ...L]; return { g, F: { dispose() { n.forEach(f => f.dispose()); } }, off() { vg?.removeFromParent(); if (vg) world.camera.removeFromParent(); }, show(on) { if (vg) vg.visible = on; }, follow(w) { if (!V) return; // 掛在鏡頭底下，跟鏡頭完全同步
      if (!vg.parent) { w.scene.add(w.camera); w.camera.add(vg); } const c = w.camera, z = PL.viewZ || 13, h = z * Math.tan(c.fov * Math.PI / 360), hw = h * c.aspect, q = Math.max(-.6, Math.min(.6, w.cam.x * .03)); V[0].position.set(-hw - q - .5, h, -z); V[1].position.set(hw - q + .5, h, -z); } };
  }
  const F = kit(world, K), g = new THREE.Group(), TK = T.trees, kinds = TK?.kinds || ['oak', 'oak', 'poplar', 'oak'], rows = TK?.rows || [0, 1, 2, 0], homes = ['village', 'market', 'capital', 'port'].includes(T.key);
  // [x, z, 大小]：一叢一叢，中間留空看得到河和田
  const C = [[-39, 12.6, 1.15], [-36.6, 13.8, 1.2], [-31, 14.4, 1], [-22.6, 13, .95], [-20.4, 13.9, 1.1], [-13.4, 14.2, .95], [-7.4, 13.4, 1], [-5.4, 14.2, 1.15], [4.6, 14.6, 1], [11.6, 13.9, 1], [13.6, 14.6, 1.1], [22, 14.6, 1.05], [28.4, 12.8, .9], [30.6, 13.6, 1], [37.4, 12.6, 1], [40, 13.4, 1.1]];
  C.forEach(([x, z, s], i) => { if (T.sparse && hash(i, 3) < T.sparse * .6) return; let k = kinds[(hash(i, 7) * kinds.length) | 0]; if (k === 'pine') s *= .8; if (k === 'big') s *= .8; B.tree(F, x, z, { y: (x > 26 ? L1 - .9 : 0) - .5, kind: k, s, row: rows[(hash(i, 9) * rows.length) | 0], foot: false }); });
  for (let i = 0; i < 46; i++) { const x = -40 + i * 1.8 + hash(i, 1); if (T.noFringe) break; B.bush(F, x, 12.6 + hash(i, 2) * 1.6, { y: x > 26 ? L1 : 0, s: 1 + hash(i, 5) * .5, row: TK?.bush ?? (hash(i, 6) > .5 ? 1 : 0) }); }
  if (homes) for (const [x, z, w, r, m] of [[-27, 16.6, 4, 'roofBrown', 'plaster'], [-.6, 17, 4.4, 'roofRed', 'plasterP'], [17.6, 17.2, 4.2, 'roofTeal', 'plaster']]) B.house(F, x, 0, z, { w, d: 3.2, h1: 1.7, rise: 1.9, ridge: 'x', roofM: r, wall: m, chim: [w * .28, -.4], smoke: 0, flowers: null, foot: false });
  dim(F, .62); F.build(g); still(g); return { g, F };
}
export function stageFrame(world, K, T, PL) {
  const F = [kit(world, K), kit(world, K)], sides = [new THREE.Group(), new THREE.Group()], root = new THREE.Group(), row = T.trees?.rows?.[0] ?? 1, bare = !!T.noFringe;
  F.forEach((f, i) => { const s = i ? 1 : -1; // 局部座標：x=0 是畫面邊緣、往外是 s 方向；y=0 是舞台的地面
    if (PL?.frame) { PL.frame(f, i, T); dim(f, .46); f.build(sides[i]); still(sides[i]); root.add(sides[i]); return; }
    if (!bare) { for (let k = 0; k < 26; k++) { const x = -s * (hash(k, 1, i) ** 1.5 * 3.1 - .5), z = hash(k, 2, i) * 2.6; f.plant(['tall', 'tall2', 'fern', 'tall', 'tuft2'][k % 5], x, -.35 + hash(k, 5) * .1, z, 1.5 + hash(k, 3, i) * .9, .9); }
      f.blob(s * .5, .55, .3, 1.15, .8, .7, { n: 12, row, size: 1.2 }); f.blob(-s * .5, .1, .7, .8, .55, .6, { n: 9, row, size: 1 });
      // 上角垂下來的樹枝
      f.blob(s * .2, 6.5, .1, 1.5, .75, .7, { n: 14, row, size: 1.3, cy: 6 }); if (i) f.blob(-s * 1.3, 6.9, 0, 1, .5, .6, { n: 9, row, size: 1.15, cy: 6.6 }); }
    f.beam('timber', [s * .75, -1, 0], [s * .55, 3.6, 0], .62, .5, { tint: .8 }); f.beam('timber', [s * .55, 3.5, 0], [s * .85, 8, 0], .5, .42, { tint: .8 }); f.beam('timber', [s * .6, 4.6, 0], [-s * .5, 6.4, .1], .2, .2, { tint: .8 });
    if (bare) f.blob(s * .4, 0, .3, .1, .1, .1, { n: 1, row: 5, size: .1 });
    dim(f, .46); f.build(sides[i]); still(sides[i]); root.add(sides[i]); });
  return { g: root, F, place(mark, w) { // 跟著鏡頭，貼著畫面的左右邊；鏡頭太近的時候（開場的特寫）不擋
    const c = w.cam, z = 9.6, d = c.dist * Math.cos(c.pitch) - z, hw = d * Math.tan(c.fov * Math.PI / 360) * (w.w / w.h); root.visible = d > 6; root.position.set(c.x, mark.pos[1], c.z + z); sides[0].position.x = -hw; sides[1].position.x = hw; } };
}

// ---------- 村民 ----------
const FOLK = [
  { id: 'villager2', y: 1.25, v: .8, p: [[-1.2, -7.95], [3.4, -8.1], [6.9, -7.75]] }, // 二樓台地上散步
  { id: 'guest3', y: .03, sit: 1, p: [[3.7, 7.6]], face: 'down' },                     // 碼頭上釣魚
  { id: 'kid1', y: 0, v: 2, run: 1, p: [[9.4, 4.4], [12.4, 5.5], [11, 6.2], [8.4, 5.1]], mate: 'cat' }, // 追貓
  { id: 'villager3', y: 0, v: .7, p: [[-19.4, 9.6], [-11.4, 9.4]] },                     // 南瓜田邊
  { id: 'granny', y: 0, v: .55, p: [[1.6, 10.9], [9, 11.2]] },                             // 南岸小路
];
export function folk(world, group, list = FOLK) {
  const L = [], g = new THREE.Group(); group.add(g); const add = (f, mon, lag = 0) => { const a = crisp(mon ? makeMonster(world, mon) : makeNpc(world, f.id)); a.root.position.set(f.p[0][0], f.y, f.p[0][1]); g.add(a.root); if (f.sit) a.play('sit').catch?.(() => {}); if (f.face) a.face(f.face); L.push({ a, f, i: 0, wait: lag ? .01 : 1 + L.length, v: (f.v || 1) * (mon ? 1.02 : 1), mon }); if (mon) { const n = f.p[1]; a.root.position.set((f.p[0][0] + n[0]) / 2, f.y, (f.p[0][1] + n[1]) / 2); L[L.length - 1].i = 0; } }; for (const f of list) { add(f); if (f.mate) add(f, f.mate, 1); }
  return { g, tick(dt) { if (!g.visible) return; for (const q of L) { const { a, f } = q; if (f.sit || f.p.length < 2) continue; if (q.wait > 0) { q.wait -= dt; if (q.wait <= 0) { q.i = (q.i + 1) % f.p.length; a.play(f.run ? 'run' : 'walk', { loop: true, speed: f.run ? .7 : .8 }); } continue; }
      const p = a.root.position, t = f.p[q.i], dx = t[0] - p.x, dz = t[1] - p.z, d = Math.hypot(dx, dz), s = q.v * dt; if (d <= s) { p.x = t[0]; p.z = t[1]; if (f.run) { q.wait = .001; } else { a.play('idle'); a.face('down'); q.wait = 2 + hash(q.i, L.indexOf(q), 3) * 4; } } else { p.x += dx / d * s; p.z += dz / d * s; } } },
    dispose() { L.forEach(q => q.a.dispose()); g.removeFromParent(); } };
}
