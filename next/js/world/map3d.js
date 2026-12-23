// 旅行地圖：一塊縮小的大陸，投票選下一站、換站走過去、最後被拖去魔王城，都在這上面。
//   await show({ at, players, place })   切到地圖（隊伍站在 at），place 是原本的地點，先藏起來
//   vote(g, me, first)                   投票：能去的地方發光、插旗子；onPick(地點) 是玩家點了地圖上的東西
//   select(id)                           看一眼那個地方（鏡頭靠過去一點）
//   walk(from, to) / boss(from)          走過去／天黑被拖去魔王城；演完 Promise 才結束
//   hide()、dispose()
// 地圖放在離其他場景很遠的地方（MX），鏡頭看過去時才顯示。地形在 map-land.js。
import * as THREE from 'three';
import { Kit } from './place-kit.js';
import { Land, paintMap, pace, sea, trees, TREE, peak, snowPx, SPOT, RIVER, ROADS, FIELDS, route, coast } from './map-land.js';
import { Land as Strip } from './place-land.js';
import { Px, RAMP, ramp, rng, hash, noise, pickR, mixc } from './tex.js';
import { puffTex, texOf } from './place-kit.js';
import { cloudPx, arrowPx } from './tex-cards.js';
import * as B from './place-build.js';
import { FX } from './vfx.js';
import { makeHero, makeNpc, makeProp, preloadSprites, heroSheet } from './actors.js';
import { LOCATIONS, EVENTS, FACTIONS } from '../data.js';
import { icon } from '../ui/icons.js';
import { esc, faces } from '../ui/kit.js';
import { P } from '../engine.js';
void EVENTS; void FACTIONS; void ROADS;

const MX = -420, NAME = id => (id === 'final' ? '魔王城' : LOCATIONS[id].name), IDS = Object.keys(SPOT);
const MOOD = {
  map: { alone: true, sun: '#ffd6a0', sunI: 4.2, sunDir: [-.62, .62, .5], sky: '#9cb2f0', ground: '#6a5870', skyI: 1.35, hazeC: '#a8b6d8', hazeSun: '#ffd9a6', haze: .004, hazeNear: 30, hazeMax: .5, exp: 1.04, sat: 1.16, vig: .78, bloom: .5, lift: [.010, .010, .034], gain: [1.04, 1, .95], lamp: 1 },
  mapdark: { alone: true, sun: '#9a86ff', sunI: 1.7, sunDir: [-.5, .66, .55], sky: '#5a50b8', ground: '#34264c', skyI: 1.0, hazeC: '#3a2c68', hazeSun: '#7a4a9c', haze: .012, hazeNear: 26, hazeMax: .7, exp: 1.04, sat: 1.06, vig: 1, bloom: .85, lift: [.014, .005, .045], gain: [.98, .93, 1.09], lamp: 2.4 },
};
// 地標中心離隊伍站的點多遠（往後面蓋）
const OFF = { village: [0, -1.5], forest: [-.2, -1.9], ruins: [-.2, -1.5], market: [0, -1.5], capital: [0, -1.5], port: [.9, .2], volcano: [.5, -1.8], nest: [.3, -2.1], final: [.4, -1.7] };
const TOP = { village: 2.5, forest: 3.1, ruins: 2, market: 1.9, capital: 3.9, port: 2.4, volcano: 3.2, nest: 4.4, final: 4.7 }; // 地標多高（旗子插在上面）

const WIDE = { capital: 2.8, final: 2.9, volcano: 2.3, nest: 2.5 }; // 地標半寬（別的名字不會壓上去）
const GAP = 1.06; // 隊伍站成一排時每個人隔多遠（再近就會疊在一起）
const lerp = (a, b, k) => a + (b - a) * k, smooth = k => (k < .5 ? 2 * k * k : 1 - (2 - 2 * k) ** 2 / 2);

// ---------- 小建築（直接照 32 像素畫，不是把大房子縮小） ----------
function house(K, x, y, z, { w = 1, d = .8, h = .62, rise = .55, roof = 'roofRed', wall = 'plaster', ry = 0, chim = true, lit = 2 } = {}) {
  K.push(x, y, z, ry); K.box('stoneG', 0, -.2, 0, w + .06, .3, d + .06, { ao: .3 }); K.box(wall, 0, .1, 0, w, h - .1, d, { ao: .2 }); for (const e of [-1, 0, 1]) K.box('timber', e * (w / 2 - .03), .1, d / 2, .07, h - .1, .04, { along: true, tint: 1.1 }); K.box('timber', 0, h - .06, d / 2, w, .08, .05);
  const a = w / 2 + .1, b = d / 2 + .14, t = h + rise, e = h - .06; K.quad(roof, [-a, e, b], [a, e, b], [a, t, 0], [-a, t, 0], { cols: [.86, .86, 1.12, 1.12] }); K.quad(roof, [a, e, -b], [-a, e, -b], [-a, t, 0], [a, t, 0], { cols: [.8, .8, 1, 1] }); for (const s of [-1, 1]) { const A = [s * w / 2, h - .04, d / 2], C = [s * w / 2, h - .04, -d / 2], D = [s * w / 2, t - .06, 0]; K.tri(wall, ...(s > 0 ? [A, C, D] : [C, A, D]), { tint: .95 }); } K.box('timber', 0, t - .04, 0, w + .22, .07, .08);
  for (let i = 0; i < lit; i++) K.box('lamp', (i - (lit - 1) / 2) * w * .5 + (lit === 1 ? w * .22 : 0), .27, d / 2 + .005, .13, .17, .03); K.box('timber', lit === 1 ? -w * .2 : 0, .02, d / 2 + .01, .2, .4, .05, { tint: .6 }); if (chim) { K.box('brick', w * .28, h + rise * .3, -.1, .16, rise * .95, .16); K.smoke(w * .28, h + rise * 1.35, -.1, .42, .8); } K.pop();
}
function tower(K, x, y, z, r, h, { wall = 'stoneG', roof = 'roofBlue', rh = r * 3, seg = 8, lit = 1, tip = 'gold', flag = null } = {}) {
  K.push(x, y, z); K.cyl(wall, 0, -.2, 0, r * 1.06, r, h + .2, { seg, ao: .3, ry: Math.PI / seg }); K.cyl('slate', 0, h, 0, r * 1.06, r * 1.24, .1, { seg, ry: Math.PI / seg }); if (rh) { K.cyl(roof, 0, h + .1, 0, r * 1.26, r * .5, rh * .55, { seg, ry: Math.PI / seg }); K.cyl(roof, 0, h + .1 + rh * .55, 0, r * .5, .01, rh * .5, { seg, ry: Math.PI / seg }); K.cyl(tip, 0, h + rh + .06, 0, .03, .01, .22, { seg: 4 }); } else for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28; K.box(wall, Math.sin(a) * r * 1.08, h + .1, Math.cos(a) * r * 1.08, r * .5, .14, r * .5, { ry: a }); }
  for (let i = 0; i < lit; i++) K.box('lamp', 0, h * (.72 - i * .34), r * .98, .09, .19, .04); if (flag) K.quad(flag, [0, h + rh + .1, 0], [.5, h + rh + .1, 0], [.5, h + rh + .4, 0], [0, h + rh + .4, 0], { uv: [0, 0, .5, 0, .5, .3, 0, .3], cols: [1, .8, .8, 1] }); K.pop();
}
const tentAt = (K, x, y, z, r, h, cloth) => { K.push(x, y, z); K.cyl(cloth, 0, 0, 0, r, r * .86, h * .3, { seg: 8, ao: .3 }); K.cyl('white', 0, h * .3, 0, r * 1.1, r * 1.04, .09, { seg: 8 }); K.cyl(cloth, 0, h * .36, 0, r * 1.06, .03, h * .7, { seg: 8 }); K.box('gold', 0, h * 1.04, 0, .07, .1, .07); K.box('plain', 0, 0, r * .84, r * .5, h * .27, .06, { tint: [.06, .04, .09] }); K.glow(0, .22, r + .1, .7, '#ffb052', .6); K.pop(); };

const MARKS = {
  village(K, y) {
    house(K, -1.1, y, -.35, { roof: 'roofRed', ry: .16 }); house(K, .45, y, -.75, { w: 1.15, roof: 'roofBrown', lit: 1 }); house(K, 1.55, y, .1, { w: .9, roof: 'roofRed', ry: -.2 });
    K.push(-.35, y, -1.7); K.cyl('stone', 0, 0, 0, .46, .42, .35, { seg: 8, ao: .3 }); K.cyl('plaster', 0, .35, 0, .4, .27, 1.05, { seg: 8 }); K.cyl('roofRed', 0, 1.4, 0, .36, .03, .5, { seg: 8 }); K.box('lamp', 0, .75, .36, .11, .16, .04);
    K.push(0, 1.32, .42); K.part(k => { for (let i = 0; i < 4; i++) { k.pushM(new THREE.Matrix4().makeRotationZ(i * Math.PI / 2)); k.box('timber', 0, 0, 0, .06, .92, .04, { along: true }); k.box('white', .13, .2, -.01, .2, .7, .02); k.pop(); } }, (g, dt) => { g.rotation.z -= dt * .5; }); K.pop(); K.pop();
    for (const [x, z] of [[-1.9, .5], [2.2, -.5], [1.05, .75]]) B.crate(K, x, z, .26, x, y);
  },
  forest(K, y) { K.push(.1, y, -.5); K.cyl('timber', 0, -.1, 0, .42, .2, 1.4, { seg: 7, ao: .3 }); for (const [a, l] of [[.6, .9], [2.6, .8], [4.4, .9]]) K.beam('timber', [0, 0, 0], [Math.sin(a) * l, -.02, Math.cos(a) * l * .7], .2, .16); K.blob(0, 2.05, 0, 1.25, .8, 1, { n: 30, row: 1, size: 1.05, cy: 1.7 }); K.blob(-.75, 1.6, .25, .7, .45, .6, { n: 12, row: 0, size: .85 }); K.blob(.85, 1.65, .2, .7, .45, .6, { n: 12, row: 1, size: .85 }); K.pop();
    for (const [x, z] of [[-.85, .75], [1.25, .6], [-1.7, .2], [.5, 1.05]]) { K.plant('shroom', x, y, z, .75, 1.3); K.glow(x, y + .3, z + .1, 1.1, '#5affd0', .75); } B.crystal(K, 1.8, -.1, { y, s: .55, tint: [.4, 1.3, 1.2] }); },
  market(K, y) { tentAt(K, -1.15, y, -.35, .55, 1.25, 'cloth1'); tentAt(K, .35, y, -.7, .72, 1.6, 'cloth3'); tentAt(K, 1.65, y, -.15, .5, 1.1, 'cloth2');
    for (const [x, z, c] of [[-.4, .55, 'red'], [.95, .5, 'navy']]) { K.push(x, y, z); K.box('wood', 0, 0, 0, .62, .28, .26, { ao: .2 }); for (const s of [-1, 1]) K.box('timber', s * .29, 0, -.12, .05, .62, .05, { along: true }); K.quad(c, [-.37, .5, .28], [.37, .5, .28], [.37, .66, -.16], [-.37, .66, -.16], {}); for (let i = 0; i < 3; i++) K.box('gold', -.18 + i * .18, .28, .02, .08, .08, .08, { tint: [1, .7 + i * .2, .5 + i * .4] }); K.pop(); }
    for (const [x, z, s] of [[-1.85, .35, .3], [-1.6, .55, .22], [2.05, .55, .28], [.3, .7, .22]]) B.crate(K, x, z, s, z * 3, y); B.barrel(K, 1.55, .72, .38, y); },
  capital(K, y) {
    const W = 'stoneG'; K.box(W, 0, y - .2, .35, 3, .72, .22, { ao: .2 }); K.box(W, -1.45, y - .2, -.45, .22, .72, 1.6, { ao: .2 }); K.box(W, 1.45, y - .2, -.45, .22, .72, 1.6, { ao: .2 }); for (let i = 0; i < 9; i++) if (Math.abs(i - 4) > 1) K.box(W, -1.36 + i * .34, y + .52, .42, .17, .12, .1);
    tower(K, -1.5, y, .35, .27, .85, { rh: .7 }); tower(K, 1.5, y, .35, .27, .85, { rh: .7 }); tower(K, -.42, y, .42, .2, .8, { rh: 0, lit: 0 }); tower(K, .42, y, .42, .2, .8, { rh: 0, lit: 0 }); K.box('plain', 0, y, .47, .5, .5, .06, { tint: [.07, .05, .1] }); K.box('timber', 0, y + .48, .5, .6, .08, .06); K.card('bannerRed', 0, y + .52, .56, .26, .02);
    K.box('plaster', 0, y - .1, -.75, 1.5, 1.35, 1, { ao: .3 }); K.box('slate', 0, y + 1.22, -.75, 1.62, .1, 1.12); for (let i = 0; i < 3; i++) K.box('lamp', -.42 + i * .42, y + .72, -.24, .13, .26, .03); for (const s of [-1, 1]) K.card('bannerBlue', s * .62, y + .5, -.22, .24, .5);
    K.quad('roofBlue', [-.86, y + 1.28, -.12], [.86, y + 1.28, -.12], [.5, y + 1.85, -.75], [-.5, y + 1.85, -.75], { cols: [.9, .9, 1.15, 1.15] }); K.quad('roofBlue', [.86, y + 1.28, -.12], [.86, y + 1.28, -1.36], [.5, y + 1.85, -.75], [.5, y + 1.85, -.75], { tint: .8 }); K.quad('roofBlue', [-.86, y + 1.28, -1.36], [-.86, y + 1.28, -.12], [-.5, y + 1.85, -.75], [-.5, y + 1.85, -.75], { tint: 1.1 });
    tower(K, -.85, y, -1.15, .27, 1.85, { rh: .95, flag: 'flag' }); tower(K, .95, y, -1.05, .29, 2.05, { rh: 1, lit: 2 }); tower(K, .1, y, -1.2, .34, 2.45, { rh: 1.2, lit: 2, flag: 'flag' });
    house(K, -2.15, y, .55, { w: .75, d: .6, h: .5, rise: .42, roof: 'roofBlue', lit: 1 }); house(K, 2.2, y, .5, { w: .78, d: .6, h: .5, rise: .42, roof: 'roofTeal', lit: 1, ry: -.15 }); house(K, -2.35, y, -.5, { w: .75, d: .6, h: .5, rise: .42, roof: 'roofPurple', lit: 1 }); house(K, 2.4, y, -.55, { w: .8, d: .6, h: .52, rise: .44, roof: 'roofBlue', lit: 1 });
  },
  port(K, y) {
    house(K, -1.9, y, -.95, { w: .95, roof: 'roofTeal', wall: 'plasterB' }); house(K, -.7, y, -1.25, { w: 1, roof: 'roofBlue', lit: 1 });
    // 碼頭、船、燈塔（往南邊的海伸出去）
    K.push(.35, 0, 1.6); for (let i = 0; i < 7; i++) K.box('wood', 0, .36, -1.3 + i * .44, .85, .07, .4, { tint: .95 + (i % 2) * .12 }); for (let i = 0; i < 4; i++) for (const s of [-1, 1]) K.box('timber', s * .42, -.9, -1.1 + i * .82, .09, 1.45, .09, { along: true }); K.pop(); B.barrel(K, .1, 1.2, .36, .42); B.crate(K, .55, 2.2, .26, .4, .42);
    K.push(2.75, .08, 2.85, -.28); K.part(k => { const H = (z, w, y0, h) => k.box('wood', 0, y0, z, w, h, .36, { tint: .9, along: true }); H(-.8, .5, .05, .46); H(-.45, .72, -.1, .5); H(-.1, .78, -.14, .5); H(.25, .74, -.12, .5); H(.6, .5, -.02, .5); k.box('timber', 0, .34, .85, .16, .3, .3); k.box('wood', 0, .5, -.8, .56, .1, .5, { tint: 1.2 }); k.box('timber', 0, .3, -.05, .08, 1.75, .08, { along: true }); k.box('timber', 0, 1.72, -.05, 1.1, .06, .06, { along: true }); k.quad('whiteW', [-.52, .72, .1], [.52, .72, .1], [.5, 1.7, -.02], [-.5, 1.7, -.02], { cols: [.8, .8, 1, 1] }); k.quad('red', [0, 1.98, -.05], [.4, 1.92, -.05], [.4, 1.94, -.05], [0, 2.14, -.05], {}); }, (g, dt, t) => { g.rotation.z = Math.sin(t * 1.1) * .045; g.position.y = Math.sin(t * 1.5) * .035; }); K.pop();
    K.push(-2.75, y - .15, 1.15); K.cyl('rock', 0, -.4, 0, .62, .5, .6, { seg: 8 }); for (let i = 0; i < 4; i++) K.cyl(i % 2 ? 'red' : 'white', 0, .2 + i * .36, 0, .32 - i * .035, .285 - i * .035, .36, { seg: 8 }); K.cyl('slate', 0, 1.64, 0, .27, .27, .07, { seg: 8 }); K.cyl('lamp', 0, 1.7, 0, .13, .13, .22, { seg: 6 }); K.cyl('roofRed', 0, 1.92, 0, .24, .02, .28, { seg: 8 }); K.glow(0, 1.82, .1, 2.4, '#ffd890', 1); K.pop();
  },
  volcano(K, y) {
    const P = peak(K, 0, y - .25, -.35, 2.15, 2.75, { seed: 31, snow: null, mat: 'cliffD', top: .24, n: 11 })[5]; void P; K.cyl('lavaP', 0, y + 2.18, -.35, .46, .46, .02, { seg: 10 }); K.glow(0, y + 2.7, -.2, 3.8, '#ff6a20', 1); K.smoke(0, y + 2.6, -.4, 1.5, .5); K.smoke(.2, y + 2.6, -.5, 1.2, .42);
    for (const [pts, w] of [[[[.05, 2.42, .08], [.12, 1.95, .42], [.02, 1.45, .78], [.22, .95, 1.12], [.12, .5, 1.42], [.3, .1, 1.78]], .24], [[[-.3, 2.35, -.1], [-.62, 1.8, .2], [-.78, 1.25, .55], [-1.08, .75, .78]], .17]]) for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i]; K.quad('lavaF', [b[0] - w / 2, y + b[1], b[2]], [b[0] + w / 2, y + b[1], b[2]], [a[0] + w / 2, y + a[1], a[2]], [a[0] - w / 2, y + a[1], a[2]], { uv: [.5, i * .5, .5 + w, i * .5, .5 + w, i * .5 - .5, .5, i * .5 - .5], n: [0, .5, 1] }); }
    K.push(-1.15, y, 1.35); K.box('cliffD', 0, 0, -.35, .95, .75, .6, { ao: .2 }); K.box('plain', 0, 0, 0, .5, .5, .05, { tint: [.05, .03, .06] }); for (const s of [-1, 1]) K.box('timber', s * .28, 0, .05, .09, .58, .09, { along: true, tint: 1.3 }); K.box('timber', 0, .54, .05, .76, .1, .11, { tint: 1.3 }); K.box('lamp', .28, .3, .13, .08, .12, .08); K.glow(.28, .36, .2, .9); K.box('wood', -.02, .06, .42, .34, .2, .26, { tint: .9 }); K.box('gold', -.02, .24, .42, .26, .07, .18); K.pop(); B.crystal(K, 1.7, 1.1, { y, s: .5, tint: [1.6, .6, .2] });
  },
  ruins(K, y) { K.box('stoneG', 0, y - .15, -.2, 2.9, .28, 1.9, { ao: .3 }); K.box('stoneG', 0, y + .13, -.4, 2.3, .14, 1.3, { ao: .2 }); for (const [x, z, h] of [[-1.05, .15, 1.15], [-.4, .2, .5], [.42, .2, 1.2], [1.08, .15, .8], [-.95, -.85, 1.3], [0, -.9, 1.35], [.95, -.85, 1.3]]) { K.box('slate', x, y + .26, z, .34, .09, .34); K.cyl('slate', x, y + .35, z, .125, .11, h, { seg: 7, ao: .2, tint: 1.15 }); if (h > 1) K.box('stoneG', x, y + .35 + h, z, .34, .11, .34); } K.box('stoneG', .48, y + 1.72, -.88, 1.35, .17, .38); K.box('stoneG', -.75, y + .1, .75, .5, .2, .24, { ry: .4, rz: .2 }); K.box('slate', 1.3, y, .85, .62, .22, .22, { ry: -.5 }); B.crystal(K, 0, -.3, { y: y + .25, s: .72, tint: [.9, .5, 1.9] }); K.glow(0, y + .75, -.1, 2, '#a878ff', .8); for (const [x, z] of [[-1.6, .4], [1.55, -.3], [.4, .9]]) K.plant('fern', x, y, z, .7); },
  nest(K, y) { peak(K, -.1, y - .25, -.75, 2, 3.9, { seed: 52, snow: .5 }); peak(K, -1.75, y - .2, -.2, 1.15, 1.9, { seed: 9, snow: .62 }); peak(K, 1.6, y - .2, -.55, 1.25, 2.2, { seed: 14, snow: .6 }); K.push(.35, y + .98, .82); K.cyl('rock', 0, -1.15, -.12, .78, .62, 1.15, { seg: 9, ao: .3 }); K.cyl('straw', 0, 0, 0, .56, .66, .2, { seg: 10, ao: .25 }); K.cyl('gold', 0, .1, 0, .42, .12, .22, { seg: 9 }); K.glow(0, .35, .2, 1.8, '#ffc850', .8); K.pop(); },
  final(K, y) {
    for (const [x, z, r, h, s] of [[-1.9, -.5, .9, 1.9, 3], [1.95, -.7, 1, 2.4, 4], [-1.2, -1.7, 1, 2.5, 5], [1.1, -1.9, 1.1, 2.9, 6], [-2.5, .5, .6, 1.1, 7], [2.5, .4, .6, 1.2, 8]]) peak(K, x, y - .2, z, r, h, { seed: s, snow: null, mat: 'cliffD', n: 7 });
    K.box('stoneD', 0, y - .2, -.25, 2.5, .95, 1.5, { ao: .35 }); K.box('stoneD', 0, y + .7, -.45, 1.5, .95, 1, { ao: .2 }); for (const s of [-1, 1]) { tower(K, s * 1.2, y, .42, .27, 1.25, { wall: 'stoneD', roof: 'roofD', rh: 1.15, lit: 0, tip: 'metal' }); tower(K, s * .72, y + .7, -.35, .25, 1.55, { wall: 'stoneD', roof: 'roofD', rh: 1.35, lit: 0, tip: 'metal' }); } tower(K, 0, y + .7, -.7, .38, 2.05, { wall: 'stoneD', roof: 'roofD', rh: 1.7, lit: 0, tip: 'metal' });
    K.box('plain', 0, y, .52, .62, .66, .05, { tint: [.02, .01, .04] }); for (const s of [-1, 1]) K.box('stoneD', s * .4, y, .56, .2, .85, .2); K.box('stoneD', 0, y + .72, .56, 1, .18, .22); for (const [x, yy, z, w, h] of [[-.5, .98, .07, .13, .28], [.5, .98, .07, .13, .28], [0, 1.02, .07, .17, .34], [0, 2.2, -.31, .14, .3], [-1.2, .8, .7, .1, .22], [1.2, .8, .7, .1, .22], [-.72, 1.75, -.1, .1, .22], [.72, 1.75, -.1, .1, .22]]) { K.quad('redwin', [x - w / 2, y + yy, z], [x + w / 2, y + yy, z], [x + w / 2, y + yy + h, z], [x - w / 2, y + yy + h, z], {}); K.glow(x, y + yy + h / 2, z + .06, .75, '#ff4a50', .8); }
    B.crystal(K, -1.75, 1, { y, s: .5, tint: [1.2, .4, 1.8] }); B.crystal(K, 1.85, 1.05, { y, s: .6, tint: [1.2, .4, 1.8] }); K.glow(0, y + .4, .8, 2.2, '#b040ff', .7);
  },
};
// 亂數種樹：避開路、河、地標、海
function plantTrees(L, y) {
  const r = rng(23), out = [], sp = Object.entries(SPOT), ok = (x, z, d) => L.at(L.sd, x, z) > .65 && L.at(L.rd, x, z) > d && L.at(L.rv, x, z) > .6 && !FIELDS.some(([a, b, w, h]) => x > a - .2 && x < a + w + .2 && z > b - .1 && z < b + h + .3); const kind = n => TREE.indexOf(n);
  const put = (x, z, k, s, t = 1) => out.push([x, y(x, z) - .04, z, kind(k), s, t]);
  for (let i = 0, n = 0; i < 1500 && n < 62; i++) { const a = r() * 6.283, d = Math.sqrt(r()) * 3.7, x = -11.4 + Math.cos(a) * d * 1.05, z = -3.4 + Math.sin(a) * d * .8; if (!ok(x, z, .42) || (Math.hypot(x + 11.3, (z + 3.3)) < 1.35) || (Math.abs(x + 11.3) < 1.7 && z > -3.6 && z < -.3) || (Math.abs(x - SPOT.forest[0]) < 2.5 && z > SPOT.forest[1] - .5 && z < SPOT.forest[1] + 1.9) || out.some(o => Math.hypot(o[0] - x, (o[2] - z) * 1.3) < .5)) continue; put(x, z, r() < .5 ? 'pine' : r() < .5 ? 'round2' : 'round', .62 + r() * .3, .82 + r() * .2); n++; }
  for (let i = 0, n = 0; i < 6000 && n < 190; i++) {
    const x = -16 + r() * 34, z = -10 + r() * 17.5; if (!ok(x, z, .5) || sp.some(([k, [a, b]]) => Math.hypot((x - a - OFF[k][0]) / 1.35, z - b - OFF[k][1]) < (k === 'final' || k === 'volcano' || k === 'nest' ? 2.3 : 2) || Math.hypot(x - a, z - b) < 1.3 || (Math.abs(x - a) < (k === 'final' ? 3 : 2.4) && z > b - .6 && z < b + (k === 'final' ? 2.7 : 1.7)))) continue;
    const g = noise(x + 40, z + 40, 2.6, 0, 12); if (g < .5 || out.some(o => Math.hypot(o[0] - x, (o[2] - z) * 1.3) < .52)) continue; const de = Math.hypot(x - 14.4, z + 6.4), va = Math.hypot(x - 9.8, z + .8), s = .55 + r() * .3;
    put(x, z, de < 6 ? (r() < .55 ? 'dark' : 'dead') : va < 4 ? (r() < .6 ? 'dead' : 'red') : z < -5.2 && x > 1 ? 'pine2' : z < -4 ? 'pine' : x > 3 ? (r() < .5 ? 'gold' : r() < .5 ? 'red' : 'round') : g > .66 ? 'round2' : r() < .12 ? 'gold' : 'round', s, .9 + r() * .2); n++;
  }
  return out;
}
const ringPx = () => { const p = new Px(64, 64); return p.each((x, y) => { const d = Math.hypot(x - 31.5, y - 31.5), a = Math.atan2(y - 31.5, x - 31.5); if (d > 31 || d < 21) return null; if (d > 28.5) return Math.floor((a / 6.2832 + 1) * 24) % 2 ? 0xffd860 : null; if (d > 25.5) return 0xfff0b0; return d > 23 ? 0xffc23c : 0xb5641c; }).bleed(); };

export class Map3D {
  constructor(world, host) {
    this.w = world; this.g = new THREE.Group(); this.g.position.x = MX; this.g.visible = false; world.scene.add(this.g); this.own = []; this.on = false; this.heroes = []; this.sel = null; this.opts = []; this.tw = []; this.safe = { top: 92, bottom: 176 }; Object.assign(world.moods, MOOD);
    this.el = document.createElement('div'); this.el.className = 'mlay'; this.el.hidden = true; host.append(this.el);
    this.el.innerHTML = IDS.map(id => `<div class="mlb" data-id="${id}">${NAME(id)}</div>`).join(''); this.lbs = Object.fromEntries([...this.el.children].map(e => [e.dataset.id, e])); this.pins = {};
    this.el.addEventListener('click', e => { const b = e.target.closest('[data-pin]'); if (b) { e.stopPropagation(); this.onPick?.(b.dataset.pin); } });
    this.offs = [world.addTicker((dt, t) => this.tick(dt, t)), world.addPicker({ hit: ray => this.hit(ray), onTap: x => this.onPick?.(x), onHover: x => { this.hov = x; } })];
  }
  // 蓋地圖：第一次大約一兩秒，畫地面時分段做
  build(ms = 60) { pace.ms = ms; return this.building ||= this.make(); }
  async make() {
    const L = this.L = new Land(), tex = await paintMap(L); if (this.dead) return; const g = this.g, y = (x, z) => L.hAt(x, z);
    const gm = new THREE.MeshLambertMaterial({ map: tex }), me = L.mesh(gm); g.add(me); this.own.push(gm, me.geometry); this.sea = sea(L); g.add(this.sea);
    const K = this.K = new Kit(this.w); Object.assign(K.defs, { water: [null, 1, 1, { water: 'water', wide: .62 }], lavaP: [null, 1, 1, { water: 'lava', wide: 9 }], lavaF: [null, 1, 1, { water: 'lava', wide: 9 }], snow: [snowPx, 4, 4], redwin: [() => new Px(4, 4, true).each(() => 0xff5038), 1, 1, { glow: 3 }, 'map:redwin'], roofD: [() => new Px(64, 64, true).each((x, y2) => pickR(ramp('#120e20', '#1e1730', '#2e2344', '#43335c', '#5c4876'), (y2 % 8 === 0 ? 3.4 : y2 % 8 === 7 ? 0 : 1.6) + (hash(x >> 2, y2 >> 3, 3) - .5) * 1.4)), 2, 2, null, 'map:roofD'], whiteW: [null, 2, 2, { wave: 1 }, 'white'] });
    for (const id of IDS) { const [x, z] = SPOT[id], o = OFF[id]; K.push(x + o[0], 0, z + o[1]); MARKS[id](K, y(x, z)); K.pop(); }
    // 山脈
    let s = 60; for (const [x, z, r, h, sn] of [[-1.9, -5.6, 1.3, 2.3, .55], [-.3, -6.6, 1.6, 2.9, .5], [1.1, -5.3, 1.1, 1.7, .66], [-3, -6.9, 1, 1.5, .7], [7.8, -7.2, 1.2, 2, .55], [8.2, -5.4, 1, 1.3, .8], [2.6, -7.8, 1.1, 1.9, .5], [-8.7, -7, 1.1, 1.7, .6], [-15, -1.4, .9, 1.1, null], [-7.7, -2.1, .8, .9, null], [7, -.2, .75, .9, null], [12.2, -1.6, .9, 1.2, null], [11.3, 2.3, .8, .9, null]]) { if (coast(x, z) < .3) continue; peak(K, x, y(x, z) - .2, z, r, h, { seed: s++, snow: sn, mat: x > 8.5 ? 'cliffD' : 'cliff' }); }
    // 河和橋；海上的礁石
    new Strip(K, {}).stream(RIVER.filter(([x, z]) => coast(x, z) > -.6), RIVER.filter(([x, z]) => coast(x, z) > -.6).map(([x, z]) => Math.max(.03, y(x, z) + .035)), .62); for (const [x, z, a] of [[2.35, .82, .2], [1.72, 3.25, -.1], [2.55, -2.3, -.35]]) { K.push(x, y(x, z) + .1, z, a); K.box('wood', 0, 0, 0, 1.15, .07, .5); for (const e of [-1, 1]) { K.box('timber', 0, .16, e * .24, 1.2, .05, .05, { along: true }); for (const q of [-.5, 0, .5]) K.box('timber', q, 0, e * .24, .06, .24, .06); } K.pop(); }
    for (const [x, z, r] of [[-17.6, 1.5, .5], [-17, 2.3, .34], [9.8, 6.2, .5], [10.6, 5.6, .32], [-6.4, 8.2, .4], [18.4, -1.8, .5]]) B.rock(K, x, z, r * 1.6, { y: -.12 });
    const T = trees(plantTrees(L, y), K.uT, this.own); g.add(T); K.build(g);
    // 立在地標旁邊的小傢伙
    // 雲影、白雲、魔王城的黑雲
    const ct = texOf('cloud0', () => cloudPx(1), { repeat: false }); this.clouds = [[-14, 3.4, -13, 9], [3, 3.8, -14.5, 11], [-19, 3.2, -9, 8], [20, 3, 5, 8]].map(([x, h, z, w], i) => { const t = i % 2 ? texOf('cloud1', () => cloudPx(2), { repeat: false }) : ct, m = new THREE.MeshBasicMaterial({ map: t, transparent: true, alphaTest: .3, opacity: .92, depthWrite: false, fog: false }), o = new THREE.Mesh(new THREE.PlaneGeometry(w, w * .3), m); o.position.set(x, h, z); o.rotation.x = -.5; o.renderOrder = 12; o.userData.v = .16 + i * .04; g.add(o); this.own.push(m, o.geometry); return o; });
    this.shad = [[-9, -3], [2, 2.5], [9, -6], [-1, -8]].map(([x, z], i) => { const m = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }), d = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: ct, alphaTest: .4, side: THREE.DoubleSide }), o = new THREE.Mesh(new THREE.PlaneGeometry(8 - i, 3.4), m); o.rotation.x = -Math.PI / 2; o.position.set(x, 7.5, z); o.castShadow = true; o.customDepthMaterial = d; o.userData.v = .3; g.add(o); this.own.push(m, d, o.geometry); return o; });
    this.gloom(g); this.fx = new FX(this.w, g); this.targets(g); this.built = true;
  }
  // 魔王城上空的黑雲：很多團煙繞圈
  gloom(g) {
    const n = 34, P0 = [], r = rng(9); for (let i = 0; i < n; i++) P0.push(r() * 6.283, .5 + Math.sqrt(r()) * 3.1, r(), 1.1 + r() * 1.5); const base = new THREE.PlaneGeometry(1, 1), q = new THREE.InstancedBufferGeometry(); q.index = base.index; q.setAttribute('position', base.attributes.position); q.setAttribute('uv', base.attributes.uv); q.setAttribute('iP', new THREE.InstancedBufferAttribute(new Float32Array(P0), 4)); q.instanceCount = n;
    const u = this.gu = { uT: { value: 0 }, uMap: { value: puffTex() }, uF: { value: 0 }, uG: { value: 1 } }, m = new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, fog: false, toneMapped: false, vertexShader: 'attribute vec4 iP; uniform float uT,uG; varying vec2 vUv; varying float vR; void main(){ vUv=uv; float a=iP.x+uT*(.34-iP.y*.05); vR=iP.y; vec3 c=vec3(cos(a)*iP.y*1.15*uG,iP.z*.7+sin(uT*.6+iP.x*3.)*.1,sin(a)*iP.y*.62*uG); gl_Position=projectionMatrix*(modelViewMatrix*vec4(c,1.)+vec4(position.xy*vec2(1.5,1.)*iP.w*uG,0.,0.)); }', fragmentShader: 'uniform sampler2D uMap; uniform float uF; varying vec2 vUv; varying float vR; void main(){ vec4 t=texture2D(uMap,vUv); if(t.a<.4) discard; float l=dot(t.rgb,vec3(.33)); vec3 c=mix(vec3(.035,.02,.07),vec3(.24,.13,.36),smoothstep(.45,.95,l)); c+=vec3(.5,.3,.9)*uF*(1.2-vR*.25)*l; gl_FragColor=vec4(c,.9); }' });
    const me = this.dark = new THREE.Mesh(q, m); me.position.set(SPOT.final[0] + .3, 4.75, SPOT.final[1] - 2.1); me.frustumCulled = false; me.renderOrder = 11; g.add(me); this.own.push(q, m);
  }
  targets(g) {
    const rt = texOf('map:ring', ringPx, { repeat: false }), at = texOf('tgt:arrow', arrowPx, { repeat: false }), rm = new THREE.MeshBasicMaterial({ map: rt, color: new THREE.Color(1.8, 1.6, 1.2), transparent: true, alphaTest: .4, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 }), am = new THREE.MeshBasicMaterial({ map: at, alphaTest: .5, transparent: true, depthTest: false, color: new THREE.Color(1.3, 1.2, 1.05), fog: false }), rg = new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), ag = new THREE.PlaneGeometry(.75, .75); this.own.push(rm, am, rg, ag);
    this.tg = [0, 1, 2, 3].map(() => { const o = new THREE.Group(), ring = new THREE.Mesh(rg, rm), arrow = new THREE.Mesh(ag, am); ring.renderOrder = 3; arrow.renderOrder = 13; o.add(ring, arrow); o.userData = { ring, arrow }; o.visible = false; g.add(o); return o; });
  }
  // ---------- 顯示、收起 ----------
  async show({ at, players, place }) {
    await Promise.race([Promise.all([this.build(), preloadSprites([...players.map(p => heroSheet(p.job, p.alt)), 'rabbit', 'goblin1', 'babydragon', 'prop'])]), new Promise(r => setTimeout(r, 14000))]); if (this.dead || !this.built) return;
    this.place = place; if (place) place.group.visible = false; const w = this.w; this.on = true; this.g.visible = true; this.el.hidden = false; this.at = at; this.t0 = w.t; w.setMood('map', { instant: true }); this.lampWas = w.lampSpots; w.setLampSpots(this.K.lamps.map(l => ({ ...l, x: l.x + MX })));
    const c = w.sun.shadow.camera; this.sunWas = [c.left, c.right, c.top, c.bottom]; Object.assign(c, { left: -21, right: 21, top: 18, bottom: -18 }); c.updateProjectionMatrix();
    this.heroes.forEach(h => h.a.dispose()); this.heroes = players.map((p, i) => { const h = { ...p, i, a: makeHero(w, p) }; this.g.add(h.a.root); return h; }); this.stand(at);
    if (!this.npc) { this.npc = [['goblin1', SPOT.market[0] + 1.35, SPOT.market[1] - .35, 'left'], ['babydragon', SPOT.nest[0] + .65, SPOT.nest[1] - 1.18, 'left', 1.28]].map(([id, x, z, f, up]) => { const a = makeNpc(w, id); a.root.position.set(x, this.L.hAt(x, z) + (up || 0), z); a.face(f); this.g.add(a.root); return a; }); }
    const [x, z] = this.pos(at); w.setCam({ x: x + MX, y: .6, z, dist: 21, pitch: .74, yaw: 0, fov: 26, foc: 11, dof: .7 }, { instant: true });
    if (at !== 'final') w.setCam({ dist: 23 }, { k: 1 });
  }
  hide() {
    if (!this.on) return; this.on = false; this.g.visible = false; this.el.hidden = true; if (this.place) this.place.group.visible = true; this.place = null; const w = this.w, c = w.sun.shadow.camera; if (this.sunWas) { [c.left, c.right, c.top, c.bottom] = this.sunWas; c.updateProjectionMatrix(); } if (w.place) w.setLampSpots(this.lampWas); this.heroes.forEach(h => h.a.dispose()); this.heroes = []; this.tw.forEach(q => q.r()); this.tw = []; this.opts = []; this.pinsOff(); this.fx?.clear(); this.rab?.dispose(); this.rab = null; this.marks?.forEach(m => m.dispose()); this.marks = null;
  }
  pos(id) { return SPOT[id] || SPOT.capital; }
  stand(id) { const [x, z] = this.pos(id), n = this.heroes.length; this.heroes.forEach((h, i) => { const X = x + (i - (n - 1) / 2) * GAP, Z = z + (i % 2 ? .02 : .4); h.a.root.position.set(X, this.L.hAt(X, Z), Z); h.a.face('down').play('idle'); }); }
  // ---------- 投票 ----------
  vote(g, me, first) {
    if (!this.on || !g.vote) return; const vt = g.vote; this.safe.top = vt.lore?.[me] ? 112 : 84; this.opts = vt.options.map(o => o.locId); const mine = vt.votes[me];
    for (const id of IDS) { const o = vt.options.find(q => q.locId === id), lb = this.lbs[id]; lb.hidden = !!o; if (!o) continue; const who = Object.entries(vt.votes).filter(([, x]) => x === id).map(([pid]) => P(g, pid)).filter(Boolean); let e = this.pins[id]; if (!e) { e = this.pins[id] = document.createElement('button'); e.type = 'button'; e.className = 'mpin'; e.dataset.pin = id; this.el.append(e); }
      const html = `<span class="mpb fr">${icon(id, 'gold')}<b>${esc(o.name)}</b>${who.length ? `<span class="mf">${faces(g, who)}</span>` : ''}</span>`; if (e._h !== html) { e._h = html; e.innerHTML = html; } e.classList.toggle('mine', mine === id); }
    this.tg.forEach((o, i) => { const id = this.opts[i]; o.visible = !!id; if (id) { const [x, z] = this.pos(id); o.position.set(x, Math.max(...[[0, 0], [1, 0], [-1, 0], [0, .8], [0, -.8]].map(([a, b]) => this.L.hAt(x + a, z + b))) + .04, z); o.userData.id = id; } });
    if (first) { this.sel = null; this.frame(1.5); } this.mark();
  }
  pinsOff() { for (const id in this.pins) this.pins[id].remove(); this.pins = {}; for (const id of IDS) this.lbs[id].hidden = false; this.tg?.forEach(o => { o.visible = false; }); }
  mark() { for (const id in this.pins) this.pins[id].classList.toggle('sel', this.sel === id); }
  // 鏡頭：把隊伍和每個能去的地方都放進畫面；有選起來的就靠過去一點
  frame(k = 1.6) {
    const w = this.w, s = this.safe, W = w.w / w.scale, H = w.h / w.scale, pit = .74, sn = Math.sin(pit), cs = Math.cos(pit), X = [], V = [], add = (x, y, z) => { X.push(x); V.push(z * sn - y * cs); }; // V：畫面上的高低（往下是正的）
    for (const id of this.opts) { const [a, b] = this.pos(id), o = OFF[id]; add(a + o[0], TOP[id] + 1.1, b + o[1]); add(a, 0, b + .9); } { const [a, b] = this.pos(this.at); add(a, 1.6, b); add(a, 0, b + .9); }
    const x0 = Math.min(...X), x1 = Math.max(...X), v0 = Math.min(...V), v1 = Math.max(...V), tan = 2 * Math.tan(13 * Math.PI / 180), asp = W / H; let x = (x0 + x1) / 2, z = ((v0 + v1) / 2 + .8 * cs) / sn, d = Math.max(19, (x1 - x0 + 4.6) / (tan * asp), (v1 - v0 + .4) / (tan * (1 - (s.top + s.bottom) / H)));
    if (this.sel) { const [a, b] = this.pos(this.sel); x = lerp(x, a, .16); z = lerp(z, b, .12); d *= .94; } w.setCam({ x: MX + x, y: .8, z, dist: Math.min(45, d), pitch: pit, foc: 11, dof: .7 }, { k });
  }
  select(id) { if (this.sel === id) return; this.sel = id; this.mark(); this.frame(2); }
  hit(ray) { if (!this.on || !this.opts.length || this.trip) return null; const v = new THREE.Vector3(); let best = null, bd = 1.7; for (const id of this.opts) { const [x, z] = this.pos(id), o = OFF[id]; for (const [dx, h, dz] of [[0, .3, 0], [o[0], .9, o[1]], [o[0], 1.8, o[1]]]) { const d = ray.ray.distanceToPoint(v.set(MX + x + dx, h, z + dz)); if (d < bd) { bd = d; best = id; } } } return best; }
  // ---------- 旅行 ----------
  tween(d, f) { return new Promise(r => this.tw.push({ t: 0, d, f, r })); }
  sign(a, n, life = 1) { const b = makeProp(this.w, `b_${n}`); b.noShadow = true; b.u.uRim.value = 0; b.mat.emissiveIntensity = 1.1; this.g.add(b.root); (this.marks ||= []).push(b); this.tween(life, k => { if (b.dead || a.dead) return; const p = a.root.position; b.root.position.set(p.x, p.y + a.height + a.hop + .1, p.z + .08); b.sx = b.sy = Math.min(1, k * 8) * Math.min(1, (1 - k) * 8 + .01); }).then(() => b.dispose()); }
  async walk(from, to) {
    if (!this.on) return; this.trip = true; this.pinsOff(); this.lbs[to].classList.add('go'); this.lbs[to]._w = 0; const w = this.w, pts = route(from, to), seg = [0]; for (let i = 1; i < pts.length; i++) seg.push(seg[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); const L = seg.at(-1), gap = .98, at = s => { s = Math.max(0, Math.min(L, s)); let i = 1; while (i < seg.length - 1 && seg[i] < s) i++; const k = (s - seg[i - 1]) / (seg[i] - seg[i - 1] || 1); return [lerp(pts[i - 1][0], pts[i][0], k), lerp(pts[i - 1][1], pts[i][1], k)]; };
    const [ex, ez] = this.pos(to), mid = at(L / 2); w.setCam({ x: MX + lerp(pts[0][0], mid[0], .5), z: lerp(pts[0][1], mid[1], .5), y: .7, dist: 21, pitch: .7 }, { k: 2 }); this.heroes.forEach((h, i) => { this.tween(.2 + i * .06, k => { h.a.hop = Math.sin(k * Math.PI) * .25; }); }); await this.tween(.4, () => {}); if (!this.on) return;
    const H = this.heroes, n = H.length, st = H.map(h => h.a.root.position.clone()), tail = (n - 1) * gap, D = Math.max(2.5, Math.min(3.7, (L + tail) / 4.6)); H.forEach(h => h.a.play('run', { loop: true, speed: 1.25 })); const rb = this.rab = makeNpc(w, 'rabbit'); rb.auto = false; this.g.add(rb.root); rb.play('run', { loop: true }); rb.root.visible = false; let dust = 0;
    await this.tween(D, (k, dt) => { const s = smooth(k) * (L + tail); H.forEach((h, i) => { let X, Z; const q = Math.max(0, s - i * gap), [x, z0] = at(Math.min(q, L)), b = Math.min(1, s * 1.2 / (1 + i * gap)), [, za] = at(Math.min(q, L) - .25), vert = Math.min(1, Math.abs(z0 - za) / .25), z = z0; X = lerp(st[i].x, x + (i % 2 ? .34 : -.34) * vert, b); Z = lerp(st[i].z, z, b); { const c = smooth(Math.max(0, Math.min(1, (q - L + 1.3) / 1.3))); X = lerp(X, ex + (i - (n - 1) / 2) * GAP, c); Z = lerp(Z, ez + (i % 2 ? .02 : .4), c); if (c > .98 && !h.there) { h.there = true; h.a.face('down').play('idle'); } } /* 先到的人直接散開站好，不會全部疊在終點 */ h.a.root.position.set(X, this.L.hAt(X, Z), Z); }); dust += dt; if (dust > .09) { dust = 0; const q = H[(Math.random() * n) | 0].a.root.position; this.fx.burst({ x: q.x, y: q.y, z: q.z }, 'dust', 1, { size: .8 }); }
      const rs = s - tail - 1.5; rb.root.visible = rs > 0; if (rs > 0) { const [x, z] = at(rs), [x2] = at(rs + .2); rb.face(x2 >= x ? 'right' : 'left'); rb.root.position.set(x, this.L.hAt(x, z), z); rb.hop = Math.abs(Math.sin(rs * 3.2)) * .4; }
      const [cx, cz] = at(Math.min(L, s + 1.4)), e = k * .45; w.setCam({ x: MX + lerp(cx, ex, e), z: lerp(cz, ez, e) - .2, y: .7, dist: lerp(21, 18.5, k) }, { k: 3 }); });
    if (!this.on) return; H.forEach((h, i) => { const X = ex + (i - (n - 1) / 2) * GAP, Z = ez + (i % 2 ? .02 : .4), p = h.a.root.position, a = p.x, b = p.z; h.a.play('walk', { loop: true }); this.tween(.28, k => { p.set(lerp(a, X, k), this.L.hAt(lerp(a, X, k), lerp(b, Z, k)), lerp(b, Z, k)); }).then(() => { if (!h.a.dead) { h.a.face('down').play('cheer', { loop: true }); this.tween(.5, k => { h.a.hop = Math.abs(Math.sin(k * 6.28)) * .22; }); } }); });
    H.forEach(h => { h.there = false; }); { const p = rb.root.position, a = p.x, b = p.z; this.tween(.45, k => { if (rb.dead) return; p.set(lerp(a, ex + .1, k), this.L.hAt(ex, ez + 1.3), lerp(b, ez + 1.5, k)); rb.hop = Math.sin(k * Math.PI) * .6; }).then(() => { if (!rb.dead) rb.face('left').play('idle', { loop: true }); }); } // 兔子跳到隊伍前面，不擋人
    this.fx.ring({ x: ex, y: this.L.hAt(ex, ez), z: ez }, 3, '#ffd860'); this.fx.burst({ x: ex, y: 1.4, z: ez }, 'star', 16); await this.tween(.95, () => {}); this.trip = false;
  }
  // 天黑，被拖去魔王城
  async boss(from) {
    if (!this.on) return; this.trip = true; this.pinsOff(); const w = this.w, H = this.heroes, st = H.map(h => h.a.root.position.clone()), [ex, ez] = SPOT.final, [sx, sz] = this.pos(from); w.setCam({ x: MX + sx, z: sz - .3, y: .7, dist: 15, pitch: .62 }, { k: 2 }); w.setMood('mapdark', { k: 2.4 }); this.storm = 1; w.shake(.3);
    await this.tween(.55, () => {}); if (!this.on) return; w.flash('#b080ff', .4); H.forEach((h, i) => this.tween(i * .07, () => {}).then(() => { if (h.a.dead) return; h.a.play('shock'); this.sign(h.a, 'ex', .9); })); this.lbs.final.classList.add('go', 'evil'); this.lbs.final._w = 0; await this.tween(.95, () => {}); if (!this.on) return;
    H.forEach(h => { h.a.auto = false; h.a.play('panic', { loop: true, speed: 1.5 }); h.a.face('left'); this.sign(h.a, 'sweat', 2.2); this.fx.circle({ x: h.a.root.position.x, y: h.a.root.position.y, z: h.a.root.position.z }, 1.4, '#c060ff', { dur: .8 }); });
    let puff = 0; await this.tween(2.5, (k, dt) => { const e = k * k * (1.6 - .6 * k); puff += dt; H.forEach((h, i) => { const q = Math.max(0, Math.min(1, e * 1.12 - i * .04)), X = lerp(st[i].x, ex + (i - (H.length - 1) / 2) * .7, q), Z = lerp(st[i].z, ez + (i % 2 ? .1 : .4), q); h.a.root.position.set(X, Math.max(0, this.L.hAt(X, Z)) + Math.sin(q * Math.PI) * 1.4, Z); h.a.rot = Math.sin(w.t * 9 + i) * .16 * Math.sin(q * Math.PI); }); if (puff > .06) { puff = 0; const p = H[(Math.random() * H.length) | 0].a.root.position; this.fx.burst({ x: p.x, y: p.y + .3, z: p.z }, 'up', 3, { col: ['#c060ff', '#7a3ae0'] }); } const p = H[0].a.root.position; w.setCam({ x: MX + lerp(p.x, ex, .25 + k * .6), z: lerp(p.z, ez, .3 + k * .6) - .6, y: lerp(.7, 1.7, k), dist: lerp(17, 14, k), pitch: lerp(.62, .42, k) }, { k: 3.4 }); });
    if (!this.on) return; w.shake(.4); H.forEach((h, i) => { h.a.rot = 0; h.a.play(i % 2 ? 'sit' : 'prone'); const p = h.a.root.position; this.fx.burst({ x: p.x, y: p.y, z: p.z }, 'dust', 6); }); this.bolt(); await this.tween(1.25, () => {}); this.trip = false;
  }
  bolt() { const [x, z] = SPOT.final, X = x + (Math.random() - .5) * 2.4; this.fx.beam({ x: X, y: 1.5, z: z - 2 }, .55, 4.4, '#d8b0ff', { dur: .3 }); this.lit = 1; if (this.storm) { this.w.flash('#c8a0ff', .28); this.w.shake(.12); } }
  // ---------- 每一格 ----------
  tick(dt, t) {
    if (!this.on || !this.built) return; const w = this.w; if (!['map', 'mapdark'].includes(w.mood)) w.setMood(this.storm ? 'mapdark' : 'map', { instant: true });
    this.K.tick(dt, t); this.K.uLamp.value = w.look.lamp; const Lk = w.look, b = Math.min(1.05, .12 + Lk.sunI * .22), u = this.sea.userData.u; u.uT.value = t; u.uTone.value.setRGB(b * (.8 + Lk.sun[0] * .2), b * (.8 + Lk.sun[1] * .2), b * (.8 + Lk.sun[2] * .2)); this.dk = lerp(this.dk || 0, this.storm ? 1 : 0, 1 - Math.exp(-dt * 2)); u.uDk.value = this.dk; if (this.K.smokeMat) this.K.smokeMat.color.setScalar(b);
    for (const o of this.clouds) { o.position.x += dt * o.userData.v; if (o.position.x > 25) o.position.x = -25; o.material.color.setScalar(.5 + b * .5 - this.dk * .3); } for (const o of this.shad) { o.position.x += dt * o.userData.v; if (o.position.x > 22) o.position.x = -22; }
    this.gu.uT.value = t; this.lit = Math.max(0, (this.lit || 0) - dt * 3.2); this.gu.uF.value = this.lit; this.gu.uG.value = 1 + this.dk * .35; this.nextB = (this.nextB ?? 3) - dt; if (this.nextB < 0) { this.nextB = this.storm ? .8 + Math.random() : 3 + Math.random() * 5; this.bolt(); }
    this.fx.tick(dt); for (let i = 0; i < this.tw.length; i++) { const q = this.tw[i]; q.t += dt; const k = q.d > 0 ? Math.min(1, q.t / q.d) : 1; try { q.f(k, dt); } catch (e) { console.error('地圖動畫出錯', e); q.t = q.d; } if (k >= 1 || q.t >= q.d) { this.tw.splice(i--, 1); q.r(); } }
    for (const o of this.tg) { if (!o.visible) continue; const id = o.userData.id, big = this.sel === id || this.hov === id ? 1.2 : 1, { ring, arrow } = o.userData, s = big * (1 + Math.round(Math.sin(t * 4.4) * 2) * .02); ring.scale.set(s * 1.25, 1, s); arrow.position.set(0, 1 + Math.round(Math.abs(Math.sin(t * 3.4)) * 9) / 32, 0); arrow.scale.setScalar(big * 1.15); arrow.visible = id !== this.at; }
    this.place2d(dt);
  }
  // 名字和旗子跟著鏡頭。旗子不能被上下的介面蓋住；名字自己找位置（下面、上面、左右），避開別的地標、隊伍、其他名字
  place2d(dt) {
    const w = this.w, W = w.w / w.scale, H = w.h / w.scale, v = new THREE.Vector3(), P = (x, y, z) => w.project(v.set(MX + x, y, z)), hit = (a, b) => Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0])) * Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1])), low = this.trip ? 118 : this.safe.bottom + 4, used = [];
    const size = e => { if (!e._w) { e._w = e.offsetWidth; e._h2 = e.offsetHeight; } return [e._w || 90, e._h2 || 28]; };
    for (const h of [...this.heroes, ...(this.rab?.root.visible ? [{ a: this.rab }] : [])]) { const p = h.a.root.position, a = P(p.x, p.y, p.z), b = P(p.x, p.y + h.a.height * 1.2, p.z), hw = (a.y - b.y) * .34; used.push([a.x - hw, b.y, a.x + hw, a.y, 4]); }
    for (const id of IDS) { const pin = this.pins[id]; if (!pin) continue; const [x, z] = this.pos(id), o = OFF[id], q = P(x + o[0], this.L.hAt(x, z) + TOP[id] * .82, z + o[1]), hw = (pin.offsetWidth || 120) / 2, X = Math.max(hw + 8, Math.min(W - hw - 8, q.x)), Y = Math.max(this.safe.top + 44, Math.min(H - this.safe.bottom - 6, q.y)); used.push([X - hw, Y - (pin.offsetHeight || 40), X + hw, Y, 5]); pin.style.transform = `translate(${X.toFixed(1)}px,${Y.toFixed(1)}px) translate(-50%,-100%)`; }
    const box = {}; for (const id of IDS) { const [x, z] = this.pos(id), o = OFF[id], y = this.L.hAt(x, z), hw = WIDE[id] || 1.7, a = P(x + o[0] - hw, y, z + o[1] + .5), b = P(x + o[0] + hw, y + TOP[id] * .92, z + o[1]); box[id] = [a.x, b.y, b.x, a.y, 1.5]; }
    const order = IDS.slice().sort((a, b) => (this.lbs[b].classList.contains('go') ? 1 : 0) - (this.lbs[a].classList.contains('go') ? 1 : 0));
    for (const id of order) {
      if (this.pins[id]) continue; const e = this.lbs[id], [lw, lh] = size(e), hw = lw / 2, [x, z] = this.pos(id), o = OFF[id], y = this.L.hAt(x, z), c = P(x + o[0] * .6, .15, z + (id === this.at || this.trip ? .95 : .45)), t = P(x + o[0], y + TOP[id], z + o[1]), m = P(x + o[0] - 1.5, y + .6, z + o[1]), n = P(x + o[0] + 1.5, y + .6, z + o[1]), r = P(x, y, z + .2);
      const C = [[c.x, c.y], [t.x, t.y - lh - 4], [t.x, t.y * .72 + n.y * .28 - lh / 2], [m.x - hw - 4, m.y], [n.x + hw + 4, n.y], [t.x, t.y * .4 + n.y * .6 - lh / 2], [c.x, c.y + lh + 6]]; let best = 0, bc = 1e9;
      C.forEach(([X, Y], i) => { const R = [X - hw - 3, Y - 2, X + hw + 3, Y + lh + 2]; let k = [0, .1, .15, .6, .6, .3, .4][i] * lw * lh; for (const q of used) k += hit(R, q) * q[4]; for (const j of IDS) if (j !== id || i === 2 || i === 5) k += hit(R, box[j]) * (j === id ? .3 : 1.5); if (X - hw < 4 || X + hw > W - 4 || Y < 6 || Y + lh > H - low) k += lw * lh * 6; if (i === e._pos) k -= lw * lh * .35; if (k < bc) { bc = k; best = i; } }); e._pos = best;
      let [X, Y] = C[best]; const own = box[id], ox = (own[0] + own[2]) / 2, oy = (own[1] + own[3]) / 2, out = ox < 0 || ox > W || oy < 0 || oy > H || X < hw || X > W - hw || Y < 4 || Y + lh > H - (this.trip ? 26 : this.safe.bottom - 10); e.style.visibility = out ? 'hidden' : ''; if (out) { X = W / 2; Y = H / 2; } else { used.push([X - hw, Y, X + hw, Y + lh, 5]); }
      e.style.transform = `translate(${X.toFixed(1)}px,${Y.toFixed(1)}px) translate(-50%,0)`;
    }
  }
  dispose() { this.dead = true; this.hide(); this.offs.forEach(f => f()); this.npc?.forEach(a => a.dispose()); this.K?.dispose(); this.sea?.userData.free(); this.fx?.dispose(); this.own.forEach(o => o.dispose()); this.g.removeFromParent(); this.el.remove(); }
}
void mixc; void RAMP;
