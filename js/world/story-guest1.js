// 客人1（紅色高馬尾、插腰大笑、搧花扇）：關節和會晃的地方。外形在 story-guest1-art.js（照她自己的立繪）
// 近的手一直插腰，跟著身體；遠的手一直拿著扇子，沒事就輕輕搧
import { D } from './story-guest1-art.js';
import { faces, parts, poser, shower, cloth, rig, mixS, SW, softArm, openArm, chat, BLEND } from './story-ink.js';
const S = 1.25, F = faces({ L: [514, 246, 38, 23, -.04], R: [599, 238, 18, 21, 0], M: [578, 306, 33, 29, -.05], lash: '#2b1a18', lid: '#d98a6a' });
const legL = [[420, 900], [350, 1170], [312, 1420]], legR = [[560, 900], [580, 1180], [588, 1425]], armL = [[400, 448], [272, 568], [408, 696]], armR = [[656, 448], [712, 628], [776, 496]];
export const PARTS = parts(D, [
  ['hairT', { s: 1.05 }], ['hairB', { s: 1.05 }], ['bootW', { use: 'bootR' }], ['bootL'], ['bootR'], ['skirt'], ['fan', { s: 1.05 }], ['handR', { s: 1.15 }], ['foreR', { s: 1.05 }], ['upR'], ['neck', { s: 1.05 }], ['torso', { s: 1.05 }], ['sash'], ['foreL', { s: 1.05 }], ['handL', { s: 1.15 }], ['upL', { s: 1.05 }],
  ['face', { s: S }], ['eyeL', { s: 1.5 }], ['eyeR', { s: 1.5 }], ['mouth', { s: 1.4 }], ['FACES'], ['browL', { s: 1.4 }], ['browR', { s: 1.4 }], ['ear', { s: 1.1 }], ['drop', { s: 1.2 }], ['hairF', { s: 1.1 }], ['bowH', { s: 1.05 }],
], F);
export const K = .00112, FOOT = [450, 1515], H = 1420, W = 820, VIEW = [-560, -560, 1640, 1640];
export const { BONES, SKIN, SPRING } = rig({
  foot: FOOT, hip: [530, 680], torso: [530, 640], head: [528, 352], legL, legR, armL, armR, eyes: [[514, 246], [599, 238], [530, 208], [587, 202], [578, 306]], neckY: 372, hand: armR[2], weapon: armR[2], wpn: 'none',
  bones: { pt: ['head', 440, 150], lk: ['head', 640, 200], drop: ['head', 474, 332], bow: ['hip', 635, 690] },
  skin: { hairT: mixS('head', 'pt', (x, y) => (Math.hypot(x - 440, y - 150) - 40) / 150), hairB: 'head', bowH: 'head', ear: 'head', drop: 'drop', hairF: mixS('head', 'lk', (x, y) => Math.min((x - 640) / 40, (y - 120) / 40)), torso: mixS('torso', 'hip', (x, y) => (y - 580) / 50), sash: mixS('hip', 'bow', (x, y) => (y - 720) / 110), skirt: 'skirt', upL: 'torso', foreL: 'torso', handL: 'torso', upR: 'shR', foreR: softArm('shR', 'elR', armR, 70), handR: 'hand', fan: 'hand',
    bootL: { b: ['thL', 'knL', 'ftL'], end: [330, 1512], k: .9 }, bootR: { b: ['thR', 'knR', 'ftR'], end: [610, 1512], k: .9 }, bootW: { b: ['thW', 'knW', 'ftW'], end: [610, 1512], k: .9 } },
  spring: { pt: { w: 10.5, z: .22, g: .12, v: .00016, vy: .0004, max: .3, wind: .02 }, lk: SW(.12, .08), drop: { w: 11, z: .16, g: .8, v: .0002, max: .5, wind: .01 }, bow: { w: 9.5, z: .24, g: .5, v: .00014, max: .2, wind: .012 }, skirt: { w: 9, z: .3, g: .5, v: .00013, max: .22, wind: .006, shear: 1 } },
});
export const WARP = { skirt: cloth(690, 1425, 510) };
const arm = openArm({ walk: [.05, .05, 0], run: [-.1, 0, 0], cheer: [-.12, .3, .1], happy: [-.15, 0, 0], cast: [-.12, .3, .1], sing: [-.2, 0, 0], shock: [-.2, .1, .1], panic: [-.35, .1, 0], jump: [-.35, .1, 0], fly: [-.35, .1, 0], point: [-.25, .7, .1], give: [-.25, .7, .1], shoot: [-.25, .7, .1], attack: [-.2, .6, .1], hurt: [.1, 0, .1], guard: [.05, 0, 0], sit: [.05, 0, 0], rest: [.2, .3, .1], kneel: [.2, .3, .1], sad: [.2, .3, .1], down: [1.0, .7, .1], prone: [1.0, .7, .1], fall: [1.0, .7, .1] });
const after = (p, f, anim) => { const c = f.clock || 0, k = arm(p, anim, c); if (!k && !/run|panic|hurt|shock|point|give|attack|shoot/.test(anim)) p['hand.r'] += Math.sin(c * 5.2) * .09; p['shL.r'] = p['elL.r'] = p['haL.r'] = 0; chat(p, f, anim, c); };
const P = poser({ legL, legR, armL, armR, carry: 1, armLk: 0, armRk: 0, wristL: 0, hipCheer: 1, sit: 300, squash: .29, spread: .2, stride: .6, lie: -330, after }), base = shower({ dress: 1, L: ['bootL'], W: ['bootW'] });
export const pose = (p, f, A) => { f.clock = A.clock; P(p, f, A); }, show = f => base(f); export { BLEND };
