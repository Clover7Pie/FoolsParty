// 戰士 B（紅鬍子大叔、披風、大斧）：關節和會晃的地方。外形在 story-warrior2-art.js（照他自己的立繪）
import { D } from './story-warrior2-art.js';
import { faces, parts, poser, shower, cloth, ss, palmFist, backFist, palmBox, skinOf, BLEND } from './story-ink.js';
const S = 1.2, F = faces({ L: [472, 206, 33, 28, .05], R: [563, 206, 21, 24, .02], M: [532, 280, 46, 24, .02], lash: '#4a2a1c', lid: '#a8643c' }), SK = skinOf(D.handL.f), HL = [296, 794, .57];
export const PARTS = parts(D, [
  ['capeB', { tint: 1 }], ['tailh'], ['hairB'], ['pantsW', { use: 'pantsR' }], ['bootW', { use: 'bootR' }], ['pantsL'], ['bootL'], ['pantsR'], ['bootR'], ['neck'], ['torso'], ['belt'], ['pouch'],
  ['foreR'], ['slR'], ['foreL'], ['slL'], ['handL'], ['palmL', { box: palmBox(...HL, 1.34), draw: palmFist(...HL, 1.34, SK), s: 1.1 }], ['backL', { box: palmBox(...HL, 1.34), draw: backFist(...HL, 1.34, SK), s: 1.1 }], ['shawl', { tint: 1 }], ['brooch'], ['ear'], ['face', { s: S }], ['blushL', { s: S }], ['eyeL', { s: 1.4 }], ['eyeR', { s: 1.4 }], ['mouth', { s: 1.3 }], ['FACES'], ['browL', { s: 1.3 }], ['browR', { s: 1.3 }], ['beard'], ['hairF'], ['axe'], ['handR', { s: 1.2 }],
], F);
export const K = .00116, FOOT = [480, 1508], H = 1460, W = 860, VIEW = [-620, -620, 1640, 1640];
const legL = [[400, 960], [360, 1190], [300, 1440]], legR = [[630, 960], [620, 1190], [650, 1440]], armL = [[240, 520], [140, 690], [312, 803]], armR = [[660, 530], [712, 690], [772, 595]];
const J = (n, [h, k, a]) => ({ ['th' + n]: ['root', ...h], ['kn' + n]: ['th' + n, ...k], ['ft' + n]: ['kn' + n, ...a] });
export const BONES = {
  root: [null, 480, 1508], hip: ['root', 520, 850], torso: ['hip', 520, 740], head: ['torso', 470, 400], ...J('L', legL), ...J('R', legR), ...J('W', legR),
  hairl: ['head', 300, 190], hairt: ['head', 480, 80], th1: ['head', 285, 355], th2: ['th1', 130, 420], eyeL: ['head', 472, 206], eyeR: ['head', 563, 206], browL: ['head', 474, 168], browR: ['head', 560, 174], mouth: ['head', 532, 275],
  shL: ['torso', ...armL[0]], elL: ['shL', ...armL[1]], haL: ['elL', 312, 803], shR: ['torso', ...armR[0]], elR: ['shR', ...armR[1]], hand: ['elR', 785, 600], weapon: ['hand', 822, 540], cape: ['torso', 480, 560], pouch: ['hip', 420, 820], shawl: ['torso', 470, 460],
};
const cape2 = (x, y) => { const k = ss((y - 640) / 300); return [['cape', k], ['torso', 1 - k]]; };
export const SKIN = {
  capeB: cape2, tailh: { b: ['th1', 'th2'], end: [50, 600] }, hairB: 'head', hairF: (x, y) => { const l = ss((330 - x) / 110), t = ss((90 - y) / 60) * (1 - l); return [['hairl', l], ['hairt', t], ['head', 1 - l - t]]; }, ear: 'head', face: 'head', beard: 'head', blushL: 'head', brooch: 'shawl', shawl: 'shawl',
  eyeL: 'eyeL', eyeR: 'eyeR', browL: 'browL', browR: 'browR', mouth: 'mouth', eyeShut: 'head', eyeHappy: 'head', eyeHurt: 'head', eyeDizzy: 'head', mSmile: 'mouth', mGrit: 'mouth', mShout: 'mouth', mTalk: 'mouth', mHurt: 'mouth', mFaint: 'mouth', sweat: 'head',
  neck: (x, y) => { const k = ss((420 - y) / 50); return [['head', k], ['torso', 1 - k]]; }, torso: (x, y) => { const k = ss((y - 690) / 50); return [['hip', k], ['torso', 1 - k]]; }, belt: 'hip', pouch: 'pouch',
  pantsL: { b: ['thL', 'knL'], end: legL[2] }, pantsR: { b: ['thR', 'knR'], end: legR[2] }, pantsW: { b: ['thW', 'knW'], end: legR[2] }, bootL: { b: ['knL', 'ftL'], end: [280, 1510], k: .9 }, bootR: { b: ['knR', 'ftR'], end: [670, 1510], k: .9 }, bootW: { b: ['knW', 'ftW'], end: [670, 1510], k: .9 },
  slL: 'shL', foreL: 'elL', handL: (x) => { const k = ss((x - 285) / 45); return [['haL', k], ['elL', 1 - k]]; }, palmL: 'elL', backL: 'elL', slR: 'shR', foreR: 'elR', handR: (x, y) => { const k = ss(((x - 770) * .5 + (600 - y) * .9 + 8) / 36); return [['hand', k], ['elR', 1 - k]]; }, axe: 'weapon',
};
export const WARP = { capeB: cloth(620, 1240, 480) };
export const SPRING = {
  hairl: { w: 13, z: .28, g: .1, v: .0001, max: .18, wind: .012 }, hairt: { w: 14, z: .26, g: .06, v: .0001, max: .14, wind: .012 }, th1: { w: 10, z: .26, g: .3, v: .0002, vy: .0001, max: .4, wind: .02 }, th2: { w: 10, z: .22, g: .2, v: .0002, max: .4, wind: .03 },
  cape: { w: 9, z: .3, g: .5, v: .0002, max: .4, wind: .02 }, pouch: { w: 12, z: .25, g: .5, v: .00012, max: .2 }, skirt: { w: 9, z: .3, g: 0, v: 0, max: .1 },
};
export const pose = poser({ legL, legR, armL, armR, pole: 1, wristL: .12, sit: 300 }), show = shower({ palm: ['handL', 'palmL', 'backL'] }); export { BLEND };
