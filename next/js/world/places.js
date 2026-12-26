// 地點：buildPlace(world, { locId, path, seed, title }) 做出一整站的場景。
// 回傳 {
//   group,                      // 已經加進 world.scene
//   squares: [{x,y,z}],         // 每一格的位置（跟 path 一樣長），y 是石板上緣
//   bounds: {x0,x1,z0,z1},      // 可以拖曳鏡頭的範圍
//   boardCam: {dist,pitch,yaw,fov},
//   paintSquares(ear, evOf),    // 有八卦耳朵時把事件圖示畫到格子上（world.iconTexture?.(事件id) 有給圖就用）
//   setBoardVisible(on),        // 格子上的立體圖示要不要出現（舞台演出時收起來）
//   barnDoor(k),                // 穀倉的門：1 半開、0 關緊
//   heightAt(x, z),             // 地面高度（走路時踩在橋上、石階上）
//   marks: { id: { pos:[x,y,z], cam:{dist,pitch,yaw,fov,y,foc}, w, mood, cut } }, // 事件舞台：plaza barn well stall field battle shop
//        mood：舞台的燈光（鏡頭看過去時會自動換，也可以自己 world.setMood）；cut：很遠，請用 fadeThrough＋instant 切過去
//   goods: [[x,y,z]…],          // 商店貨架上 8 個空位（上下兩排，每排 4 個）；marks.shop.keeper 是老闆站的位置
//   titlePath,                  // 標題畫面鏡頭經過的點
//   dispose() }
import * as THREE from 'three';
import { Kit, texOf, px, dropTex } from './place-kit.js';
import { Px, RAMP, grassPx } from './tex.js';
import * as C from './tex-cards.js';
import * as B from './place-build.js';
import { town, shopSet, SPOTS, L1, SHOP_X } from './place-town.js';
import { paintGround } from './place-land.js';
import { backdrop, motes, shafts, flutter, birds } from './place-air.js';
import { THEMES } from './themes.js';
import { boardFront, stageFrame, folk } from './place-front.js';
import * as FOREST from './place-forest.js';
import * as VOLCANO from './place-volcano.js';
import * as MARKET from './place-market.js';
import * as CAPITAL from './place-capital.js';
import * as PORT from './place-port.js';
import * as RUINS from './place-ruins.js';
import * as NEST from './place-nest.js';
import * as CASTLE from './place-castle.js';

// 每個地點自己的一塊地（themes.js 的 place 指名用哪一個；沒寫的用新手村的地形）。一個地點的檔案可以給：
//   SPOTS        19 格的 [x, z, 高度]（必要）
//   land(K, world, T, { path, title }) → { G, h(x,z) 走路的高度 }（必要）
//   paint(G)     畫地面大圖（沒有就用 place-land.js 的 paintGround）
//   marks        { 舞台: { pos:[x,y,z], cam:{…只寫不一樣的}, mood, spot, roof } }，商店會自動加上去
//   bounds、boardCam、titlePath   鏡頭
//   bare         true：沒有格子（魔王城），不畫石板、圖示、起點的旗子
//   front(F, K, T)  走棋盤時靠鏡頭那側的前景；frame(F, i, T)  事件舞台左右兩邊的前景（i：0 左 1 右）；view(F)  貼在鏡頭四周的前景（只在走棋盤時）
//   butterflies  蝴蝶的位置；FOLK  走棋盤時在旁邊走來走去的人（格式看 place-front.js）
const VILLAGE = { SPOTS, land: town, L1 }, PLACES = { forest: FOREST, volcano: VOLCANO, market: MARKET, capital: CAPITAL, port: PORT, ruins: RUINS, nest: NEST, castle: CASTLE };

const TYPES = ['start', 'event', 'lucky', 'shop', 'goal'];
const slabAtlas = () => { const p = new Px(256, 64); TYPES.forEach((t, i) => p.blit(C.slabPx(t), i * 48 + 2, 10)); return p.bleed(); };
const typeOf = sq => (sq.type === 'event' && sq.lucky ? 'lucky' : TYPES.includes(sq.type) ? sq.type : 'event');

export function buildPlace(world, { locId = 'village', path = [], seed = 1, title = false }) {
  void seed; const T = THEMES[locId] || THEMES.village, group = new THREE.Group(); group.name = `place:${locId}`;
  const PL = (!title && PLACES[T.place]) || VILLAGE, K = new Kit(world);
  Object.assign(K.defs, { ground: [null, 1, 1, { noCast: 1 }], grassT: [() => px(`g:${T.key}`, () => grassPx(T.grass)), 8, 8, { noCast: 1 }, `grassT:${T.key}`], water: [null, 1, 1, { water: T.water || 'water', wide: 3.1 }], falls: [null, 1, 1, { water: T.water || 'water', fall: true, wide: 2.6 }], slab: [slabAtlas, 1, 1, { clip: 1 }] });
  if (T.grass !== RAMP.grass) { K.tk = T.key; K.tg = T.grass; K.defs.fringe = [() => C.fringePx(T.grass), 4, .5, { clip: 1, dbl: 1 }, `fringe:${T.key}`]; }
  for (const c of ['cloth1', 'cloth2', 'cloth3', 'white', 'navy', 'red']) K.defs[c + 'W'] = waveDef(c);
  // ---------- 格子：石板、立體圖示 ----------
  const sq = path.map((_, i) => { const s = PL.SPOTS[Math.min(PL.SPOTS.length - 1, i)]; return { x: s[0], y: s[2] + .1, z: s[1] }; });
  if (!PL.bare) path.forEach((q, i) => { const s = sq[i], u = TYPES.indexOf(typeOf(q)), r = .6875; K.cyl('slate', s.x, s.y - .16, s.z, .78, .745, .155, { seg: 8, ry: Math.PI / 8, tint: 1.05 }); K.quad('slab', [s.x - r, s.y, s.z + r], [s.x + r, s.y, s.z + r], [s.x + r, s.y, s.z - r], [s.x - r, s.y, s.z - r], { uv: [(u * 48 + 2) / 256, 10 / 64, (u * 48 + 46) / 256, 10 / 64, (u * 48 + 46) / 256, 54 / 64, (u * 48 + 2) / 256, 54 / 64] }); });
  const land = PL.land(K, world, T, { path, title });
  const gkey = `ground:${T.key}:${path.length ? 1 : 0}`; K.defs.ground[3].tex = texOf(gkey, () => (PL.paint || paintGround)(land.G), { repeat: false, aniso: 8 }); 
  if (path.length && !PL.bare) startFlag(K, sq[0]);
  K.build(group); const sky = backdrop(K, group, T);
  for (const m of T.motes || []) group.add(motes(K, world, m)); const sh = shafts(K, K.shafts.length ? K.shafts : [[0, -50, 0, 1, 1]]); group.add(sh);
  if (!T.noButterfly) group.add(flutter(K, PL.butterflies || [[-13, .9, 4.4], [-3.4, 1, 4.6], [2.4, 1, 5.2], [11, 2.2, 3], [18, 2.2, 2.6], [28, 2.2, 2.5], [-19, 1, 3.4]])); if (!T.noBirds) group.add(birds(K));
  // 商店另外一組，鏡頭過去才顯示
  const shopG = new THREE.Group(), KS = new Kit(world); Object.assign(KS.defs, K.defs); KS.uT = K.uT; KS.uLamp = K.uLamp; const shop = shopSet(KS, T); KS.build(shopG); const shS = shafts(KS, KS.shafts); shS.userData.a.value = .3; shopG.add(shS); shopG.visible = false;
  // 圖示
  const icons = new THREE.Group(), geoI = new THREE.PlaneGeometry(1.16, 1.24), matI = {}, own = [geoI]; const iconMat = (k, tex) => (matI[k] ||= (() => { const m = new THREE.MeshBasicMaterial({ map: tex || texOf(`icon:${k}`, () => C.iconPx(k), { repeat: false }), alphaTest: .5 }); m.color.setScalar(1.12); own.push(m); return m; })());
  const iconOf = path.map((q, i) => { const t = typeOf(q); if (t === 'start' || t === 'goal' || PL.bare) return null; const m = new THREE.Mesh(geoI, iconMat(t)); m.position.set(sq[i].x, sq[i].y + .86, sq[i].z - .56); m.userData = { i, y: sq[i].y + .86, ph: i * .9, t }; icons.add(m); return m; });
  // 前景：走棋盤和事件舞台各一組，只畫用得到的那組
  const bf = title ? null : boardFront(world, K, T, { L1, PL }), sf = title ? null : stageFrame(world, K, T, PL), fk = !title && (T.key === 'village' || PL.FOLK) ? folk(world, group, PL.FOLK) : null; if (bf) { group.add(bf.g, sf.g); sf.g.visible = false; }
  group.add(icons); const root = new THREE.Group(); root.add(group, shopG); world.scene.add(root);
  world.theme = T.look || null; world.setMood(null, { instant: true }); world.setLampSpots([...K.lamps, ...KS.lamps]);

  let earKey = '', boardOn = true, atMark = null;
  const cam = (o = {}) => ({ dist: 21.8, pitch: .2, yaw: 0, fov: 26, y: 1.75, foc: 3.4, fof: 4.4, fr: 11, dof: 1.2, ...o }), mark = (x, y, z, o = {}, x2 = {}) => ({ pos: [x, y, z], cam: cam(o), w: 7, ...x2 });
  const marks = { plaza: mark(-.6, 0, 1.6, {}, { mood: 'plaza' }), barn: mark(-29.4, 0, .6, { pitch: .185 }, { mood: 'barn' }), well: mark(4.3, 0, .8, {}, { mood: 'well', spot: [2.8, .85, -1.9] }), stall: mark(1.2, 0, .85), field: mark(-17.2, 0, 1.5), battle: mark(30.2, L1, .4, { pitch: .19, foc: 3.2, fof: 3.4, fr: 8.5, dof: 1.3 }, { mood: 'battle', roof: [[-2.5, 2.9, -5], [.3, 3.1, -5.6], [2.8, 2.8, -5.1], [-.9, 2.6, -4.8]] }), shop: mark(SHOP_X, 0, .4, { dist: 21, pitch: .13, y: 1.95, foc: 3.6, fof: 8, fr: 14, dof: .9 }, { mood: 'shop', cut: true, keeper: shop.keeper }) };
  if (PL.marks) { for (const k in PL.marks) { const m = PL.marks[k]; marks[k] = { w: 7, ...m, cam: cam(m.cam) }; } }
  Object.assign(marks, T.marks || {}); // stageOf：這一站有些事件要換到別的舞台演
  const place = {
    stageOf: PL.stageOf || {},
    occupied: new Set(), // 有人站著的格子：立體圖示先收起來，不會從小人背後露出一半（棋盤每格更新）
    group: root, shopGroup: shopG, squares: sq, bounds: PL.bounds || { x0: -17.5, x1: 21, z0: -2.5, z1: 3.2 }, boardCam: PL.boardCam || { dist: 31, pitch: .47, yaw: 0, fov: 26, foc: 4.6, fof: 7, fr: 13, dof: 1.15 }, marks, goods: shop.goods, heightAt: land.h, theme: T, kit: K,
    paintSquares(ear, evOf) {
      const key = `${ear}|${!!world.iconTexture}`; if (key === earKey) return; earKey = key;
      path.forEach((q, i) => { const m = iconOf[i]; if (!m || q.type !== 'event') return; let mat = iconMat(m.userData.t); if (ear) { const ev = evOf?.(q), t = world.iconTexture?.(ev?.id || q.ev, ev); if (t) mat = iconMat(`ev:${q.ev}:${m.userData.t}`, badge(t, m.userData.t)); else mat = q.lucky ? mat : iconMat('mark'); } m.material = mat; m.scale.setScalar(ear ? 1.12 : 1); });
    },
    barnDoor(k) { K.barnDoor?.(k); }, // 舊穀倉的門：1 半開（平常）、0 關緊
    setBoardVisible(on) { boardOn = on; icons.visible = on; if (bf) bf.g.visible = on; if (fk) fk.g.visible = on; },
    titleSpot: { pos: [-15.5, 0, 1.7], cam: { x: -15.5, y: 1.15, z: 1.7, dist: 9.6, pitch: .1, yaw: 0, fov: 27, foc: 3, dof: 1 } },
    // 田野和風車 → 瀑布 → 旅店廣場 → 教堂 → 大門外的遠山城堡 → 拉遠看整個村子
    titlePath: PL.titlePath || [{ x: -15.2, y: 4.1, z: -3, dist: 23, pitch: .075, yaw: .1, fov: 29, foc: 7, dof: 1 }, { x: -7.4, y: 3.3, z: -3.6, dist: 18, pitch: .1, yaw: .03, fov: 28, foc: 6, dof: 1 }, { x: 1.4, y: 3.5, z: -2.6, dist: 19, pitch: .11, yaw: -.1, fov: 28, foc: 6, dof: 1 }, { x: 10.6, y: 4.1, z: -2.6, dist: 21, pitch: .1, yaw: -.12, fov: 28, foc: 7, dof: 1 }, { x: 19, y: 4.4, z: -3, dist: 20, pitch: .07, yaw: .02, fov: 28, foc: 7, dof: 1 }, { x: 4, y: 4.8, z: -5, dist: 31, pitch: .13, yaw: .08, fov: 28, foc: 11, dof: 1 }],
    dispose() { off(); world.stageSpot = null; root.removeFromParent(); K.dispose(); KS.dispose(); fk?.dispose(); bf?.off?.(); if (bf) [bf.F, ...sf.F].forEach(f => f.dispose()); if (T.key !== 'village' || title) dropTex(gkey); own.forEach(o => o.dispose()); if (world.place === place) world.place = null; },
  };
  const tufts = K.tufts, tone = new THREE.Color();
  const off = world.addTicker((dt, t) => {
    K.tick(dt, t); K.uLamp.value = world.look.lamp; const inShop = world.cam.x > SHOP_X / 2; group.visible = !inShop; shopG.visible = inShop;
    if (tufts) tufts.geometry.instanceCount = Math.round(tufts.userData.full * (world.Q?.grass ?? .8));
    for (const m of icons.children) { m.visible = !place.occupied.has(m.userData.i); m.position.y = m.userData.y + Math.round(Math.sin(t * 2 + m.userData.ph) * 2) / 32; m.rotation.y = world.cam.yaw; }
    const L = world.look, b = Math.min(1, .16 + L.sunI * .24); tone.setRGB(b * (.8 + L.sun[0] * .2), b * (.8 + L.sun[1] * .2), b * (.8 + L.sun[2] * .2)); sky.tone.copy(tone); { const hs = L.hazeSun, hc = L.hazeC; sky.hz.setRGB(hc[0] * .5 + hs[0] * .5, hc[1] * .5 + hs[1] * .5, hc[2] * .5 + hs[2] * .5); } if (K.smokeMat) K.smokeMat.color.copy(tone);
    sh.userData.a.value = (T.shaft ?? .17) * Math.min(1.4, L.sunI / 3) * (world.Q?.shafts === false ? 0 : 1); sh.userData.c.value.setRGB(L.sun[0], L.sun[1], L.sun[2]);
    fk?.tick(dt); if (bf?.follow) { bf.follow(world); bf.show(boardOn && !inShop); } if (sf) { const m = !boardOn && atMark && !marks[atMark].cut ? marks[atMark] : null; sf.g.visible = !!m; if (m) sf.place(m, world); world.stageSpot = m ? [m.pos[0], m.pos[2], 9.5] : null; }
    // 舞台的燈光：鏡頭要看的地方是哪個舞台，就換那個舞台的氣氛
    if (!title && !boardOn) { const g = world.camGoal; let near = null; for (const k in marks) { const p = marks[k].pos; if (Math.hypot(p[0] - g.x, p[2] - g.z) < 2.2) near = k; } if (near && near !== atMark) { atMark = near; const far = marks[near].cut; world.setMood(marks[near].mood || null, { instant: !!far }); } } else if (atMark) { const far = marks[atMark].cut; atMark = null; world.setMood(null, { instant: !!far }); }
  });
  world.place = place; return place;
}
// 八卦耳朵看到的事件：圖示放在深色的八角牌上（紅＝事件、綠＝幸運），站在麥田或光柱前面也看得清楚
function badge(t, kind) {
  const im = t.isTexture ? t.image : t, c = document.createElement('canvas'), W = c.width = 112, H = c.height = 120, x = c.getContext('2d'), oct = (r, f) => { const a = r * .42, X = W / 2, Y = H / 2; x.beginPath(); [[-a, -r], [a, -r], [r, -a], [r, a], [a, r], [-a, r], [-r, a], [-r, -a]].forEach(([p, q], i) => x[i ? 'lineTo' : 'moveTo'](X + p, Y + q * 1.05)); x.closePath(); x.fillStyle = f; x.fill(); };
  oct(55, '#1c1026'); oct(51, '#ffd778'); oct(46, '#3a1c1a'); oct(43, kind === 'lucky' ? '#1d5a3a' : '#8a2230'); oct(36, kind === 'lucky' ? '#123c2a' : '#5a1424'); x.shadowColor = '#12081a'; x.shadowBlur = 5; if (im?.width) { x.imageSmoothingEnabled = im.width > 40; x.drawImage(im, W / 2 - 34, H / 2 - 34, 68, 68); }
  const o = new THREE.CanvasTexture(c); o.colorSpace = THREE.SRGBColorSpace; return o;
}
const waveDef = c => [null, 2, 2, { wave: 1 }, c];
function startFlag(K, s) { K.push(s.x - 1.15, s.y - .1, s.z - .75); B.foot(K, .3, .3, 0, 0); K.box('slate', 0, 0, 0, .34, .18, .34, { ao: .3 }); K.box('timber', 0, .18, 0, .1, 2.2, .1, { along: true, tint: 1.2 }); K.box('gold', 0, 2.38, 0, .15, .15, .15); for (let i = 0; i < 6; i++) K.quad('flag', [.05 + i * .25, 1.42, 0], [.3 + i * .25, 1.42, 0], [.3 + i * .25, 2.3, 0], [.05 + i * .25, 2.3, 0], { uv: [i / 6, 0, (i + 1) / 6, 0, (i + 1) / 6, 1, i / 6, 1], cols: [1 - i * .05, .95 - i * .05, .95 - i * .05, 1 - i * .05], n: [-.15, .2, 1] }); K.pop(); }
