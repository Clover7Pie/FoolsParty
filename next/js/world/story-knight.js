// 騎士 A（銀髮少年、藍披風、大盾、長劍）：關節和會晃的地方。外形在 story-knight-art.js（照他自己的立繪）
import { D } from './story-knight-art.js';
import { faces, parts, lend, poser, shower, cloth, ss, BLEND } from './story-ink.js';
const S = 1.25, F = faces({ L: [510, 238, 40, 33, .02], R: [604, 236, 20, 30, .02], M: [570, 306, 32, 24, -.02], lash: '#33292e', lid: '#b9705a' });
export const PARTS = parts(D, [
  ['capeB', { tint: 1 }], ['hairB'], ['pantsW', { use: 'pantsR' }], ['bootW', { use: 'bootR' }], ['pantsL'], ['bootL'], ['pantsR'], ['bootR'], ['tasR'], ['neck'], ['torso'], ['tasL'], ['tab'], ['belt'],
  ['foreR'], ['paulR'], ['slL'], ['foreL'], ['paulL'], ['scarf', { tint: 1 }], ['brooch'], ['ear'], ['face', { s: S }], ['blushL', { s: S }], ['blushR', { s: S }], ['eyeL', { s: 1.5 }], ['eyeR', { s: 1.5 }], ['mouth', { s: 1.4 }], ['FACES'], ['browL', { s: 1.4 }], ['browR', { s: 1.4 }], ...lend(D.hairF, { L: ['464,241 466,233 478,220 490,211 499,208.5 512,208.5 522,211.5 530,213 534,215.5 538,218 538,224 510,223 492,222 480,232 474,242 464,242'], R: ['606,214 616,215 618,220 618,236 606,236'] }), ['shield'], ['sword'], ['handR', { s: 1.2 }],
], F);
export const K = .00114, FOOT = [500, 1508], H = 1490, W = 760, VIEW = [-580, -640, 1620, 1640];
const legL = [[440, 850], [390, 1090], [320, 1420]], legR = [[605, 850], [615, 1095], [625, 1420]], armL = [[340, 440], [325, 580], [230, 730]], armR = [[660, 460], [690, 625], [800, 668]];
const J = (n, [h, k, a]) => ({ ['th' + n]: ['root', ...h], ['kn' + n]: ['th' + n, ...k], ['ft' + n]: ['kn' + n, ...a] });
export const BONES = {
  root: [null, 500, 1508], hip: ['root', 540, 780], torso: ['hip', 540, 680], head: ['torso', 500, 375], ...J('L', legL), ...J('R', legR), ...J('W', legR),
  hairl: ['head', 350, 200], hairr: ['head', 620, 150], hairt: ['head', 535, 70], eyeL: ['head', 510, 238], eyeR: ['head', 604, 236], browL: ['head', 512, 188], browR: ['head', 604, 192], mouth: ['head', 570, 306],
  shL: ['torso', ...armL[0]], elL: ['shL', ...armL[1]], shield: ['elL', 220, 700], shR: ['torso', ...armR[0]], elR: ['shR', ...armR[1]], hand: ['elR', 805, 665], weapon: ['hand', 850, 662], cape: ['torso', 500, 480], tab: ['hip', 580, 760], skirt: ['hip', 540, 780],
};
export const SKIN = {
  capeB: (x, y) => { const k = ss((y - 520) / 260); return [['cape', k], ['torso', 1 - k]]; }, hairB: 'head', hairF: (x, y) => { const l = ss((370 - x) / 80), r = ss((x - 620) / 50), t = ss((60 - y) / 40) * (1 - l); return [['hairl', l], ['hairr', r * (1 - l)], ['hairt', t * (1 - r)], ['head', (1 - l) * (1 - r) * (1 - t)]].filter(a => a[1] > .01); }, ear: 'head', face: 'head', blushL: 'head', blushR: 'head', brooch: 'torso', scarf: 'torso',
  eyeL: 'eyeL', eyeR: 'eyeR', eyeL2: 'eyeL', eyeR2: 'eyeR', browL: 'browL', browR: 'browR', mouth: 'mouth', eyeShut: 'head', eyeHappy: 'head', eyeHurt: 'head', eyeDizzy: 'head', mSmile: 'mouth', mGrit: 'mouth', mShout: 'mouth', mTalk: 'mouth', mHurt: 'mouth', mFaint: 'mouth', sweat: 'head',
  neck: (x, y) => { const k = ss((385 - y) / 40); return [['head', k], ['torso', 1 - k]]; }, torso: (x, y) => { const k = ss((y - 640) / 40); return [['hip', k], ['torso', 1 - k]]; }, belt: 'hip', tab: 'tab', tasL: (x, y) => { const k = ss((y - 740) / 160) * .5; return [['thL', k], ['hip', 1 - k]]; }, tasR: (x, y) => { const k = ss((y - 740) / 160) * .5; return [['thR', k], ['hip', 1 - k]]; },
  pantsL: { b: ['thL', 'knL'], end: legL[2] }, pantsR: { b: ['thR', 'knR'], end: legR[2] }, pantsW: { b: ['thW', 'knW'], end: legR[2] }, bootL: { b: ['knL', 'ftL'], end: [310, 1510], k: .9 }, bootR: { b: ['knR', 'ftR'], end: [650, 1510], k: .9 }, bootW: { b: ['knW', 'ftW'], end: [650, 1510], k: .9 },
  slL: 'shL', paulL: (x, y) => [['shL', .5], ['torso', .5]], foreL: 'elL', shield: 'shield', paulR: 'shR', foreR: 'elR', handR: (x) => { const k = ss((x - 775) / 40); return [['hand', k], ['elR', 1 - k]]; }, sword: 'weapon',
};
export const WARP = { capeB: cloth(520, 1300, 500) };
export const SPRING = {
  hairl: { w: 13, z: .28, g: .1, v: .0001, max: .18, wind: .012 }, hairr: { w: 13, z: .28, g: .1, v: .0001, max: .18, wind: .012 }, hairt: { w: 14, z: .22, g: .06, v: .00014, vy: .0001, max: .3, wind: .02 },
  cape: { w: 9, z: .3, g: .4, v: .0002, max: .4, wind: .02 }, tab: { w: 10, z: .28, g: .7, v: .0002, max: .35, wind: .012 }, skirt: { w: 9, z: .3, g: 0, v: 0, max: .1 },
};
// 盾牌那隻手不亂揮：防守時往前擋、歡呼時跟著舉一點
const after = (p, f, anim) => { if (anim === 'guard') { p['shield.x'] = 95; p['shield.y'] = -40; p['shield.r'] = -.06; } if (anim === 'cheer' || anim === 'jump') p['shield.y'] = -30; if (anim === 'sit') { p['shield.y'] = -70; p['shield.r'] = .05; } };
export const pose = poser({ legL, legR, armL, armR, armLk: .16, sit: 300, after }), show = shower(); export { BLEND };
