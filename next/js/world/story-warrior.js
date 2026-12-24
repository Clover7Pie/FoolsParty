// 女戰士 A（紅髮、羽毛、皮甲、長劍）：關節和會晃的地方。外形在 story-warrior-art.js（照她自己的立繪）
import { D } from './story-warrior-art.js';
import { faces, parts, poser, shower, cloth, ss, BLEND } from './story-ink.js';
const S = 1.3, F = faces({ L: [469, 308, 44, 36, .1], R: [584, 332, 29, 31, .1], M: [519, 384, 38, 26, .16] });
// 原圖的手少一根手指：補上小指；另一隻手插腰時看不到拇指，離開腰以後要看得到
const SK = { m: '#ffd0a6', l: '#ffdcb8', d: '#f4a881', k: '#5c3024' };
const pinky = b => b.shape('784,691 797,688 811,689 821,693 824,700 819,708 806,711 792,711 783,707 781,698', SK.m, { ink: 4.6, inkC: SK.k }).sh('782,690 797,688 800,712 784,712', SK.d, 1, 0).sh('806,690 822,693 822,704 808,706', SK.l, .8, 0);
const thumbL = b => { b.shape('346,752 344,738 352,726 364,721 374,724 372,740 364,750', '#74452f', { ink: 5, inkC: '#452318' }).sh('348,750 350,734 362,728 366,746', '#8d5a40', .7, 0); b.shape('366,724 380,721 393,726 400,736 396,745 384,747 371,743 364,734', SK.m, { ink: 4.6, inkC: SK.k }).sh('368,738 384,743 396,740 396,748 372,747', SK.d, 1, 0).sh('372,726 384,725 392,731 378,732', SK.l, .8, 0); };
export const PARTS = parts(D, [
  ['hairB'], ['skirtB'], ['pantsW', { use: 'pantsR' }], ['bootW', { use: 'bootR' }], ['pantsL'], ['bootL'], ['pantsR'], ['bootR'], ['skirtF'], ['belt'], ['neck'], ['torso'], ['sash', { tint: 1 }], ['tailB', { tint: 1 }], ['tailA', { tint: 1 }], ['knot', { tint: 1 }],
  ['foreR'], ['slR'], ['strapR'], ['foreL'], ['gloveL', { s: 1.15 }], ['thumbL', { box: [336, 712, 408, 758], draw: thumbL, s: 1.15 }], ['slL'], ['paul'], ['braid'], ['tuft'], ['hairL'], ['ear'], ['face', { s: S }], ['blushL', { s: S }], ['blushR', { s: S }], ['eyeL', { s: 1.6 }], ['eyeR', { s: 1.6 }], ['mouth', { s: 1.5 }], ['FACES'], ['browL', { s: 1.5 }], ['browR', { s: 1.5 }], ['band'], ['hairF', { s: 1.1 }], ['feather'], ['gem'], ['sword'], ['handR', { s: 1.25 }], ['pinky', { box: [772, 680, 834, 720], draw: pinky, s: 1.25 }],
], F);
export const K = .00113, FOOT = [500, 1508], H = 1450, W = 700, VIEW = [-620, -660, 1620, 1680];
const legL = [[395, 900], [372, 1185], [330, 1440]], legR = [[610, 900], [628, 1185], [655, 1440]], armL = [[340, 535], [238, 655], [300, 745]], armR = [[600, 520], [648, 690], [735, 690]];
const J = (n, [h, k, a]) => ({ ['th' + n]: ['root', ...h], ['kn' + n]: ['th' + n, ...k], ['ft' + n]: ['kn' + n, ...a] });
export const BONES = {
  root: [null, 500, 1508], hip: ['root', 505, 850], torso: ['hip', 505, 760], head: ['torso', 468, 470], ...J('L', legL), ...J('R', legR), ...J('W', legR),
  hairl: ['head', 320, 270], hairr: ['head', 620, 240], hairt: ['head', 470, 130], hairb: ['head', 400, 380], fe: ['head', 333, 236], br1: ['head', 590, 440], br2: ['br1', 612, 480],
  eyeL: ['head', 469, 312], eyeR: ['head', 584, 334], browL: ['head', 480, 266], browR: ['head', 584, 292], mouth: ['head', 519, 386],
  shL: ['torso', ...armL[0]], elL: ['shL', ...armL[1]], paul: ['shL', 348, 520], shR: ['torso', ...armR[0]], elR: ['shR', ...armR[1]], hand: ['elR', 742, 690], weapon: ['hand', 800, 655],
  ta1: ['torso', 456, 745], ta2: ['ta1', 425, 880], tb: ['torso', 474, 750], skirt: ['hip', 505, 780],
};
const tipR = (x, y) => { const r = ss((x - 610) / 70) * ss((y - 90) / 80), t = ss((140 - y) / 60) * (1 - r); return [['hairr', r], ['hairt', t], ['head', 1 - r - t]]; };
export const SKIN = {
  hairB: (x, y) => { const k = ss((y - 360) / 80); return [['hairb', k], ['head', 1 - k]]; }, hairL: (x) => { const k = ss((330 - x) / 60); return [['hairl', k], ['head', 1 - k]]; }, hairF: tipR, ear: 'head', face: 'head', blushL: 'head', blushR: 'head', band: 'head', gem: 'head', feather: 'fe', braid: 'br1', tuft: { b: ['br1', 'br2'], end: [650, 580] },
  eyeL: 'eyeL', eyeR: 'eyeR', browL: 'browL', browR: 'browR', mouth: 'mouth', eyeShut: 'head', eyeHappy: 'head', eyeHurt: 'head', eyeDizzy: 'head', mSmile: 'mouth', mGrit: 'mouth', mShout: 'mouth', mTalk: 'mouth', mHurt: 'mouth', mFaint: 'mouth', sweat: 'head',
  neck: (x, y) => { const k = ss((490 - y) / 50); return [['head', k], ['torso', 1 - k]]; }, torso: 'torso', sash: 'torso', knot: 'torso', tailA: { b: ['ta1', 'ta2'], end: [440, 1020] }, tailB: 'tb', belt: 'hip', skirtF: 'skirt', skirtB: 'skirt',
  pantsL: { b: ['thL', 'knL'], end: legL[2] }, pantsR: { b: ['thR', 'knR'], end: legR[2] }, pantsW: { b: ['thW', 'knW'], end: legR[2] }, bootL: { b: ['knL', 'ftL'], end: [320, 1510], k: .9 }, bootR: { b: ['knR', 'ftR'], end: [665, 1510], k: .9 }, bootW: { b: ['knW', 'ftW'], end: [665, 1510], k: .9 },
  slL: 'shL', paul: 'paul', foreL: 'elL', gloveL: 'elL', slR: 'shR', strapR: 'shR', foreR: 'elR', handR: (x) => { const k = ss((x - 700) / 60); return [['hand', k], ['elR', 1 - k]]; }, sword: 'weapon', pinky: 'hand', thumbL: 'elL',
};
const sk = cloth(790, 1060, 500); export const WARP = { skirtF: sk, skirtB: sk };
export const SPRING = {
  hairl: { w: 13, z: .28, g: .12, v: .00012, max: .22, wind: .015 }, hairr: { w: 13, z: .28, g: .12, v: .00012, vy: .0001, max: .22, wind: .015 }, hairt: { w: 14, z: .26, g: .08, v: .0001, max: .16, wind: .012 }, hairb: { w: 13, z: .3, g: .2, v: .0001, max: .16, wind: .01 },
  fe: { w: 13, z: .2, g: .05, v: .00014, vy: .0001, max: .34, wind: .025 }, br1: { w: 11, z: .26, g: .8, v: .00026, max: .7, wind: .02 }, br2: { w: 12, z: .22, g: .2, v: .0002, max: .5, wind: .035 },
  ta1: { w: 10, z: .28, g: .7, v: .00024, max: .55, wind: .012 }, ta2: { w: 10, z: .22, g: .15, v: .00024, max: .45, wind: .025 }, tb: { w: 11, z: .26, g: .7, v: .00022, max: .5, wind: .015 }, skirt: { w: 9.5, z: .3, g: .5, v: .00014, max: .36, wind: .008, shear: 1 },
};
export const pose = poser({ legL, legR, armL, armR }), show = shower(); export { BLEND };
