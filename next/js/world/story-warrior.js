// 女戰士 A（紅髮、羽毛、皮甲、長劍）：關節和會晃的地方。外形在 story-warrior-art.js（照她自己的立繪）
import { D } from './story-warrior-art.js';
import { faces, parts, poser, shower, cloth, ss, placed, BLEND } from './story-ink.js';
const S = 1.3, F = faces({ L: [469, 308, 44, 36, .1], R: [584, 332, 29, 31, .1], M: [519, 384, 38, 26, .16] });
// 原圖的手少一根手指：補上小指；另一隻手插腰時看不到拇指，離開腰以後要看得到
const SK = { m: '#ffd0a6', l: '#ffdcb8', d: '#f4a881', k: '#5c3024' };
const pinky = b => b.shape('784,691 797,688 811,689 821,693 824,700 819,708 806,711 792,711 783,707 781,698', SK.m, { ink: 4.6, inkC: SK.k }).sh('782,690 797,688 800,712 784,712', SK.d, 1, 0).sh('806,690 822,693 822,704 808,706', SK.l, .8, 0);
// 右手舉高時的拳頭：手心朝前，四根手指收進手心，拇指橫在食指和中指上
const G = { m: '#75462f', l: '#93614a', d: '#573120', k: '#452318' }, q = placed(292, 733, .967), qs = L => L.map(q);
const palmL = b => {
  b.shape(q('-38,8 -40,-20 -35,-54 35,-56 41,-22 39,6 0,16'), G.m, { ink: 5, inkC: G.k }).sh(q('-44,-54 -24,-56 -26,14 -44,12'), G.d, .55, 0).sh(q('8,-50 26,-52 28,-6 10,-2'), G.l, .5, 0).ln(qs(['-40,-18 -4,-10 40,-20', '-37,-37 -2,-29 38,-39']), 4, G.k);
  b.shape(q('-34,-48 -45,-66 -48,-92 -45,-120 -30,-134 0,-140 30,-136 45,-122 49,-96 47,-68 36,-48 0,-42'), G.m, { ink: 5, inkC: G.k }).sh(q('-50,-80 -30,-76 -26,-46 -50,-44'), G.d, .6, 0).sh(q('-14,-78 14,-74 18,-52 -12,-50'), G.l, .45, 0).ln(q('-22,-70 -6,-62 8,-50'), 3.4, G.k);
  for (const [a, c, t, e] of [[-46, -24, -128, -86], [-25, -1, -138, -80], [-2, 22, -141, -78], [20, 45, -135, -80]]) { const m = (a + c) / 2; b.shape(q(`${a + 1},${t + 16} ${a + 4},${t + 4} ${m},${t} ${c - 4},${t + 4} ${c},${t + 16} ${c - 1},${e - 10} ${m + 4},${e} ${m - 5},${e} ${a + 1},${e - 9}`), SK.m, { ink: 4.6, inkC: SK.k }).sh(q(`${a - 2},${e - 16} ${m},${e - 12} ${c + 2},${e - 16} ${c + 2},${e + 6} ${a - 2},${e + 6}`), SK.d, .85, 0).sh(q(`${m - 3},${t + 6} ${c - 4},${t + 8} ${c - 5},${e - 22} ${m - 1},${e - 20}`), SK.l, .8, 0); }
  b.shape(q('50,-54 56,-74 50,-92 34,-101 30,-84 26,-72 32,-58 40,-48'), G.m, { ink: 5, inkC: G.k }).sh(q('44,-90 52,-80 48,-62 40,-60'), G.l, .5, 0);
  b.shape(q('38,-101 22,-106 4,-104 -9,-98 -12,-89 -4,-81 12,-80 28,-78 35,-86'), SK.m, { ink: 4.6, inkC: SK.k }).sh(q('-12,-88 6,-86 36,-88 34,-74 -8,-76'), SK.d, .95, 0).sh(q('0,-102 20,-104 34,-100 20,-97 2,-96'), SK.l, .9, 0).ln(q('-6,-97 1,-99 3,-91 -3,-88'), 2, '#c98262');
};
export const PARTS = parts(D, [
  ['hairB'], ['skirtB'], ['pantsW', { use: 'pantsR' }], ['bootW', { use: 'bootR' }], ['pantsL'], ['bootL'], ['pantsR'], ['bootR'], ['skirtF'], ['belt'], ['neck'], ['torso'], ['sash', { tint: 1 }], ['tailB', { tint: 1 }], ['tailA', { tint: 1 }], ['knot', { tint: 1 }],
  ['foreR'], ['slR'], ['strapR'], ['foreL'], ['gloveL', { s: 1.15 }], ['palmL', { box: [250, 690, 440, 890], draw: palmL, s: 1.15 }], ['slL'], ['paul'], ['braid'], ['tuft'], ['hairL'], ['ear'], ['face', { s: S }], ['blushL', { s: S }], ['blushR', { s: S }], ['eyeL', { s: 1.6 }], ['eyeR', { s: 1.6 }], ['mouth', { s: 1.5 }], ['FACES'], ['browL', { s: 1.5 }], ['browR', { s: 1.5 }], ['band'], ['hairF', { s: 1.1 }], ['feather'], ['gem'], ['sword'], ['handR', { s: 1.25 }], ['pinky', { box: [772, 680, 834, 720], draw: pinky, s: 1.25 }],
], F);
export const K = .00113, FOOT = [500, 1508], H = 1450, W = 700, VIEW = [-620, -660, 1620, 1680];
const legL = [[395, 900], [372, 1185], [330, 1440]], legR = [[610, 900], [628, 1185], [655, 1440]], armL = [[340, 535], [238, 655], [300, 745]], armR = [[600, 520], [648, 690], [735, 690]];
const J = (n, [h, k, a]) => ({ ['th' + n]: ['root', ...h], ['kn' + n]: ['th' + n, ...k], ['ft' + n]: ['kn' + n, ...a] });
export const BONES = {
  root: [null, 500, 1508], hip: ['root', 505, 850], torso: ['hip', 505, 760], head: ['torso', 468, 470], ...J('L', legL), ...J('R', legR), ...J('W', legR),
  hairl: ['head', 320, 270], hairr: ['head', 620, 240], hairt: ['head', 470, 130], hairb: ['head', 400, 380], fe: ['head', 333, 236], br1: ['head', 590, 440], br2: ['br1', 612, 480],
  eyeL: ['head', 469, 312], eyeR: ['head', 584, 334], browL: ['head', 480, 266], browR: ['head', 584, 292], mouth: ['head', 519, 386],
  shL: ['torso', ...armL[0]], elL: ['shL', ...armL[1]], haL: ['elL', 318, 762], paul: ['shL', 348, 520], shR: ['torso', ...armR[0]], elR: ['shR', ...armR[1]], hand: ['elR', 742, 690], weapon: ['hand', 800, 655],
  ta1: ['torso', 456, 745], ta2: ['ta1', 425, 880], tb: ['torso', 474, 750], skirt: ['hip', 505, 780],
};
const tipR = (x, y) => { const r = ss((x - 610) / 70) * ss((y - 90) / 80), t = ss((140 - y) / 60) * (1 - r); return [['hairr', r], ['hairt', t], ['head', 1 - r - t]]; };
export const SKIN = {
  hairB: (x, y) => { const k = ss((y - 360) / 80); return [['hairb', k], ['head', 1 - k]]; }, hairL: (x) => { const k = ss((330 - x) / 60); return [['hairl', k], ['head', 1 - k]]; }, hairF: tipR, ear: 'head', face: 'head', blushL: 'head', blushR: 'head', band: 'head', gem: 'head', feather: 'fe', braid: 'br1', tuft: { b: ['br1', 'br2'], end: [650, 580] },
  eyeL: 'eyeL', eyeR: 'eyeR', browL: 'browL', browR: 'browR', mouth: 'mouth', eyeShut: 'head', eyeHappy: 'head', eyeHurt: 'head', eyeDizzy: 'head', mSmile: 'mouth', mGrit: 'mouth', mShout: 'mouth', mTalk: 'mouth', mHurt: 'mouth', mFaint: 'mouth', sweat: 'head',
  neck: (x, y) => { const k = ss((490 - y) / 50); return [['head', k], ['torso', 1 - k]]; }, torso: 'torso', sash: 'torso', knot: 'torso', tailA: { b: ['ta1', 'ta2'], end: [440, 1020] }, tailB: 'tb', belt: 'hip', skirtF: 'skirt', skirtB: 'skirt',
  pantsL: { b: ['thL', 'knL'], end: legL[2] }, pantsR: { b: ['thR', 'knR'], end: legR[2] }, pantsW: { b: ['thW', 'knW'], end: legR[2] }, bootL: { b: ['knL', 'ftL'], end: [320, 1510], k: .9 }, bootR: { b: ['knR', 'ftR'], end: [665, 1510], k: .9 }, bootW: { b: ['knW', 'ftW'], end: [665, 1510], k: .9 },
  slL: 'shL', paul: 'paul', foreL: 'elL', gloveL: (x, y) => { const k = ss(((x - 318) * .88 + (y - 762) * .48 + 20) / 40); return [['haL', k], ['elL', 1 - k]]; }, slR: 'shR', strapR: 'shR', foreR: 'elR', handR: (x) => { const k = ss((x - 700) / 60); return [['hand', k], ['elR', 1 - k]]; }, sword: 'weapon', pinky: 'hand', palmL: 'elL',
};
const sk = cloth(790, 1060, 500); export const WARP = { skirtF: sk, skirtB: sk };
export const SPRING = {
  hairl: { w: 13, z: .28, g: .12, v: .00012, max: .22, wind: .015 }, hairr: { w: 13, z: .28, g: .12, v: .00012, vy: .0001, max: .22, wind: .015 }, hairt: { w: 14, z: .26, g: .08, v: .0001, max: .16, wind: .012 }, hairb: { w: 13, z: .3, g: .2, v: .0001, max: .16, wind: .01 },
  fe: { w: 13, z: .2, g: .05, v: .00014, vy: .0001, max: .34, wind: .025 }, br1: { w: 11, z: .26, g: .8, v: .00026, max: .7, wind: .02 }, br2: { w: 12, z: .22, g: .2, v: .0002, max: .5, wind: .035 },
  ta1: { w: 10, z: .28, g: .7, v: .00024, max: .55, wind: .012 }, ta2: { w: 10, z: .22, g: .15, v: .00024, max: .45, wind: .025 }, tb: { w: 11, z: .26, g: .7, v: .00022, max: .5, wind: .015 }, skirt: { w: 9.5, z: .3, g: .5, v: .00014, max: .36, wind: .008, shear: 1 },
};
export const pose = poser({ legL, legR, armL, armR }), show = shower({ palm: ['gloveL', 'palmL'] }); export { BLEND };
