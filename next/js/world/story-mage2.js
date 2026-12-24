// 法師 B（金髮、橘色星星帽、魔法書）：關節和會晃的地方。外形在 story-mage2-art.js（照她自己的立繪）
import { D } from './story-mage2-art.js';
import { faces, parts, poser, shower, cloth, rig, mixS, SW, ss, palmFist, backFist, palmBox, skinOf, BLEND } from './story-ink.js';
const S = 1.25, F = faces({ L: [494, 324, 38, 26, 0], R: [600, 318, 19, 24, 0], M: [572, 376, 30, 22, 0], lash: '#4a2c22', lid: '#c9805c' }), SK = skinOf(D.handR.f, '#6b3a28'), HL = [388, 792, .72];
const pinky = b => b.shape('872,592 886,580 893,571 901,570 904,578 899,590 888,604 872,610', SK.m, { ink: 4.2, inkC: SK.k }).sh('878,598 892,594 906,576 904,594 886,612', SK.d, .6, 0); // 原圖托書的手少一根
export const PARTS = parts(D, [
  ['hatU'], ['tailh'], ['capeI'], ['hairB'], ['skirtB'], ['bootW', { use: 'bootR' }], ['bootL'], ['bootR'], ['tails', { tint: 1 }], ['skirtF'], ['neck'], ['torso'], ['pepl'], ['belt'], ['pouch'],
  ['foreR'], ['slR'], ['foreL'], ['handL', { s: 1.2 }], ['palmL', { box: palmBox(...HL, .92), draw: palmFist(...HL, .92, SK), s: 1.15 }], ['backL', { box: palmBox(...HL, .92), draw: backFist(...HL, .92, SK), s: 1.15 }], ['slL'], ['capel'], ['brooch'], ['ear'], ['face', { s: S }], ['blushL', { s: S }], ['eyeL', { s: 1.5 }], ['eyeR', { s: 1.5 }], ['mouth', { s: 1.4 }], ['FACES'], ['browL', { s: 1.4 }], ['browR', { s: 1.4 }], ['hairF', { s: 1.1 }], ['hatC'], ['book'], ['pinky', { box: [862, 560, 914, 618], draw: pinky, s: 1.3 }], ['handR', { s: 1.25 }],
], F);
// 書由下面的裙撐蓋住的那一圈要先畫：荷葉邊在靴子前面
{ const i = PARTS.findIndex(p => p.name === 'skirtB'), [q] = PARTS.splice(i, 1); PARTS.splice(PARTS.findIndex(p => p.name === 'tails'), 0, q); }
export const K = .00118, FOOT = [500, 1510], H = 1500, W = 780, VIEW = [-560, -560, 1560, 1640];
const legL = [[355, 1000], [352, 1200], [345, 1440]], legR = [[622, 1000], [620, 1200], [610, 1440]], armL = [[330, 590], [298, 715], [384, 792]], armR = [[640, 590], [702, 728], [790, 622]];
export const { BONES, SKIN, SPRING } = rig({
  foot: FOOT, hip: [540, 820], torso: [540, 760], head: [500, 470], legL, legR, armL, armR, eyes: [[496, 324], [600, 318], [490, 262], [582, 262], [572, 376]], neckY: 490, hand: [792, 620], weapon: [850, 560], wpn: 'book', handF: (x) => (x - 768) / 24,
  bones: { hat: ['head', 500, 250], tip1: ['hat', 240, 200], tip2: ['tip1', 135, 210], th1: ['head', 300, 505], th2: ['th1', 190, 640], hairr: ['head', 640, 330], lock: ['head', 450, 430], t1: ['hip', 370, 830], cap: ['torso', 480, 520], pouch: ['hip', 430, 820] },
  skin: {
    hatU: 'hat', hatC: (x, y) => { const g = ss((352 - y) / 30), a = ss((245 - x) / 60) * g, b = ss((140 - x) / 50) * g; return [['tip2', b], ['tip1', a * (1 - b)], ['hat', 1 - a - b * (1 - a)]]; }, tailh: { b: ['th1', 'th2'], end: [170, 890] }, capeI: 'torso', capel: 'cap', brooch: 'cap', book: 'weapon', pinky: 'hand', pouch: 'pouch', pepl: 'skirt', skirtF: 'skirt', skirtB: 'skirt', tails: 't1',
    hairF: (x, y) => { const r = ss((x - 620) / 40) * ss((y - 280) / 60), l = ss((y - 430) / 80) * ss((520 - x) / 20); return [['hairr', r], ['lock', l * (1 - r)], ['head', (1 - r) * (1 - l)]]; }, hairB: mixS('head', 'hairr', (x, y) => Math.min((x - 590) / 40, (y - 420) / 50)), bootL: { b: ['thL', 'knL', 'ftL'], end: [340, 1512], k: .9 }, bootR: { b: ['thR', 'knR', 'ftR'], end: [650, 1512], k: .9 }, bootW: { b: ['thW', 'knW', 'ftW'], end: [650, 1512], k: .9 },
  },
  spring: { tip1: SW(.25, .15, .02), tip2: SW(.55, .3, .04), th1: { w: 10, z: .26, g: .7, v: .0002, vy: .0001, max: .45, wind: .02 }, th2: { w: 10, z: .22, g: .2, v: .0002, max: .45, wind: .03 }, hairr: SW(.22), lock: SW(.24, .3), t1: { w: 9, z: .26, g: .6, v: .0002, max: .4, wind: .03 }, cap: SW(.06, .2), pouch: { w: 12, z: .25, g: .7, v: .00014, max: .22 }, skirt: { w: 9.5, z: .3, g: .5, v: .00014, max: .34, wind: .01, shear: 1 } },
});
const sk = cloth(830, 1330, 500); export const WARP = { skirtF: sk, skirtB: sk };
export const pose = poser({ legL, legR, armL, armR, carry: 1, armRk: .5, wristL: .85, hipCheer: 1, sit: 340, squash: .26, spread: .34, stride: .8 }), show = shower({ palm: ['handL', 'palmL', 'backL'], dress: 1, L: ['bootL'], W: ['bootW'] }); export { BLEND };
