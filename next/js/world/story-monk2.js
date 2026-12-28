// 僧侶 B（棕髮、額飾、圓環杖）：關節和會晃的地方。外形在 story-monk2-art.js（照她自己的立繪）
import { D } from './story-monk2-art.js';
import { faces, parts, lend, art, patch, mouthOf, poser, shower, cloth, rig, mixS, SW, ss, BLEND } from './story-ink.js';
const S = 1.25, F = faces({ L: [520, 228, 40, 32, .02], R: [624, 228, 18, 30, .04], M: [596, 302, 26, 24, 0], lash: '#3d2620', lid: '#c9805c' });
export const PARTS = parts(D, [
  ['hairB'], ['bootW', { use: 'bootR' }], ['bootL'], ['bootR'], ['skirtF'], ['tab'], ['neck'], ['torso'], ['sashT', { tint: 1 }], ['sash', { tint: 1 }], ['slL'], ['handL', { s: 1.2 }], ['slR'], ['capel'], ['brooch'],
  ['ear'], ['face', { box: D.face.b, draw: patch(art(D.face), '570,276 612,276 614,296 604,312 602,330 592,335 580,332 570,316 571,300 575,292', '#fcd8bb'), s: S }], ['blushL', { s: S }], ['eyeL', { s: 1.5 }], ['eyeR', { s: 1.5 }], ['mouth', mouthOf(D, '570,276 612,276 614,296 604,312 602,330 592,335 580,332 570,316 571,300 575,292')], ['FACES'], ['browL', { s: 1.4 }], ['browR', { s: 1.4 }], ...lend(D.hairF, { L: ['496,202 500,202 510,195 520,191.5 530,191 545,193 549,194 558,197 558,210 549,209 530,206 518,206 508,214 496,214', '541,183 553,183 553,193.5 545,192.5 541,188'], R: ['625,204 632.5,204 632.5,216 625,216'], wipe: ['498,200 505,186 516,158 545,158 540,180 541,184 546,193 530,191 520,191.5 510,195 500,202'] }), ['band'], ['staff'], ['handR', { s: 1.25 }],
], F);
export const K = .00116, FOOT = [500, 1510], H = 1490, W = 800, VIEW = [-600, -600, 1620, 1640];
const legL = [[380, 1000], [365, 1210], [350, 1460]], legR = [[600, 1000], [600, 1210], [600, 1460]], armL = [[400, 500], [310, 600], [210, 590]], armR = [[650, 520], [715, 640], [815, 605]];
export const { BONES, SKIN, SPRING } = rig({
  foot: FOOT, hip: [540, 700], torso: [540, 660], head: [510, 380], legL, legR, armL, armR, eyes: [[520, 228], [624, 228], [540, 156], [617, 162], [596, 300]], neckY: 395, hand: [818, 602], weapon: [857, 575], wpn: 'staff', handF: (x) => (x - 796) / 24,
  bones: { hairl: ['head', 330, 250], hairr: ['head', 660, 200], t1: ['torso', 470, 690], t2: ['t1', 420, 860], sl1: ['elL', 270, 680], sr1: ['elR', 745, 700], cap: ['torso', 540, 440] },
  skin: {
    skirtF: 'skirt', tab: 'skirt', sash: 'torso', sashT: { b: ['t1', 't2'], end: [390, 1120] }, brooch: 'cap', band: 'head', capel: 'cap', handL: 'elL',
    slL: (x, y) => { const e = ss((390 - x) / 80), d = ss((y - 680) / 200); return [['sl1', e * d], ['elL', e * (1 - d)], ['shL', 1 - e]]; }, slR: (x, y) => { const e = ss((x - 670) / 70), d = ss((y - 700) / 200); return [['sr1', e * d], ['elR', e * (1 - d)], ['shR', 1 - e]]; },
    hairF: (x, y) => { const l = ss((340 - x) / 70) * ss((y - 200) / 60), r = ss((x - 640) / 40) * ss((y - 170) / 60); return [['hairl', l], ['hairr', r], ['head', 1 - l - r]]; }, hairB: mixS('head', 'hairr', (x, y) => Math.min((x - 600) / 40, (y - 330) / 50)),
    bootL: { b: ['thL', 'knL', 'ftL'], end: [350, 1512], k: .9 }, bootR: { b: ['thR', 'knR', 'ftR'], end: [650, 1512], k: .9 }, bootW: { b: ['thW', 'knW', 'ftW'], end: [650, 1512], k: .9 },
  },
  spring: { hairl: SW(.2), hairr: SW(.2), t1: { w: 9.5, z: .28, g: .8, v: .0002, max: .5, wind: .014 }, t2: { w: 9.5, z: .24, g: .1, v: .0002, max: .4, wind: .024 }, sl1: { w: 9.5, z: .3, g: .6, v: .0002, max: .45, wind: .014 }, sr1: { w: 9.5, z: .32, g: .7, v: .00016, max: .4, wind: .012 }, cap: SW(.05, .2, .004), skirt: { w: 9.5, z: .3, g: .5, v: .00014, max: .3, wind: .01, shear: 1 } },
});
const sk = cloth(720, 1390, 500); export const WARP = { skirtF: sk, tab: sk };
const after = (p, f, anim) => { if (anim === 'sit' || anim === 'rest' || anim === 'kneel') p['t1.sy'] = .75; };
export const pose = poser({ legL, legR, armL, armR, pole: 1, poleW: .8, armLk: .12, sit: 330, squash: .42, spread: .26, stride: .75, after }), show = shower({ dress: 1, L: ['bootL'], W: ['bootW'] }); export { BLEND };
