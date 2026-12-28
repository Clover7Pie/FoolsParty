// 老奶奶（圍披肩、提野餐籃、揮手）：關節和會晃的地方。外形在 story-granny-art.js（照她自己的立繪）
// 近的那隻手一直提著籃子，籃子掛在手上會晃；遠的那隻手揮手、舉手，手心朝外照原圖
import { D } from './story-granny-art.js';
import { faces, parts, poser, shower, cloth, rig, mixS, SW, ss, BLEND } from './story-ink.js';
const S = 1.25, F = faces({ L: [545, 306, 27, 15, -.15], R: [628, 272, 20, 10, 0], M: [612, 364, 27, 19, 0], lash: '#2b1f1c', lid: '#d99a72' });
const legL = [[440, 900], [410, 1170], [380, 1440]], legR = [[570, 900], [570, 1170], [570, 1440]], armL = [[330, 520], [318, 690], [306, 850]], armR = [[622, 540], [710, 725], [735, 575]];
export const PARTS = parts(D, [
  ['bow'], ['bootW', { use: 'bootR' }], ['bootL'], ['bootR'], ['skirt'], ['handR', { s: 1.15 }], ['foreR', { s: 1.05 }], ['upR'], ['neck', { s: 1.05 }], ['torso'], ['apron'], ['basket'], ['foreL', { s: 1.05 }], ['handL', { s: 1.15 }], ['upL'], ['hairB', { s: 1.05 }], ['shawl', { s: 1.05 }],
  ['face', { s: S }], ['eyeL', { s: 1.5 }], ['eyeR', { s: 1.5 }], ['mouth', { s: 1.4 }], ['FACES'], ['browL', { s: 1.4 }], ['browR', { s: 1.4 }], ['ear', { s: 1.1 }], ['hairF', { s: 1.1 }],
], F);
export const K = .00109, FOOT = [450, 1510], H = 1435, W = 800, VIEW = [-560, -560, 1640, 1640];
export const { BONES, SKIN, SPRING } = rig({
  foot: FOOT, hip: [520, 740], torso: [520, 710], head: [530, 420], legL, legR, armL, armR, eyes: [[545, 306], [628, 272], [533, 239], [605, 219], [612, 364]], neckY: 440, hand: [735, 575], weapon: [735, 575], wpn: 'none',
  bones: { bun: ['head', 350, 210], lock: ['head', 652, 262], fr: ['torso', 380, 620], kt: ['torso', 585, 580], bow: ['hip', 285, 830], bask: ['haL', 302, 915] },
  skin: { skirt: 'skirt', apron: mixS('hip', 'skirt', (x, y) => (y - 740) / 90), bow: mixS('hip', 'bow', (x, y) => (290 - x) / 70), torso: 'torso', shawl: (x, y) => { const k = ss((y - 575) / 70) * ss((x - 505) / 25), f = ss((y - 610) / 60) * (1 - ss((x - 505) / 25)); return [['kt', k], ['fr', f], ['torso', Math.max(0, 1 - k - f)]].filter(q => q[1] > .01); },
    ear: 'head', hairB: mixS('head', 'bun', (x, y) => (370 - x) / 80), hairF: mixS('head', 'lock', (x, y) => Math.min((x - 640) / 30, (y - 230) / 50)), upL: 'shL', foreL: 'elL', handL: 'haL', basket: 'bask', upR: 'shR', foreR: 'elR', handR: 'hand',
    bootL: { b: ['thL', 'knL', 'ftL'], end: [380, 1512], k: .9 }, bootR: { b: ['thR', 'knR', 'ftR'], end: [570, 1512], k: .9 }, bootW: { b: ['thW', 'knW', 'ftW'], end: [570, 1512], k: .9 } },
  spring: { bun: SW(.05, .06), lock: SW(.18, .2, .012), fr: SW(.1, .25, .006), kt: SW(.08, .2, .006), bow: SW(.14, .25, .01), bask: { w: 9, z: .22, g: .5, v: .00012, max: .14 }, skirt: { w: 9.5, z: .3, g: .5, v: .00012, max: .24, wind: .006, shear: 1 } },
});
const sk = cloth(740, 1390, 470); export const WARP = { skirt: sk, apron: sk };
// 遠的手：整隻手臂從肩膀抬高多少、手掌再轉多少；近的手只跟著身體，籃子保持平的
const UP = { cheer: [-.3, -.1], happy: [-.2, -.1], cast: [-.26, 0], sing: [-.2, 0], shock: [-.2, .1], panic: [-.24, .1], jump: [-.3, 0], fly: [-.3, 0], point: [.12, .5], give: [.12, .5], shoot: [.12, .5], attack: [.1, .4], hurt: [.1, .1], guard: [.05, 0], sit: [.06, 0], rest: [.12, .1], kneel: [.12, .1], down: [2.4, .3], prone: [2.4, .3], fall: [2.4, .3] }, SWING = /cheer|happy|sing/;
const after = (p, f, anim) => { const [a, h] = UP[anim] || [0, 0], dn = /down|fall|prone/.test(anim), k = dn ? Math.max(0, Math.min(1, (p['root.r'] || 0) / -1.44)) : 1, b = (p['hip.r'] || 0) + (p['torso.r'] || 0), c = p.wph || 0; p['shR.r'] = a * k; p['elR.r'] = 0; p['hand.r'] = h * k + (SWING.test(anim) ? Math.sin(c * 1.6) * .16 : 0);
  p['shL.r'] = dn ? .1 * k : -b * .6; p['elL.r'] = 0; p['haL.r'] = dn ? 0 : -b * .4; };
const P = poser({ legL, legR, armL, armR, carry: 1, armLk: .1, armRk: 0, wristL: 0, hipCheer: 1, sit: 300, squash: .34, spread: .24, stride: .6, lie: -335, after }), base = shower({ dress: 1, L: ['bootL'], W: ['bootW'] });
export const pose = (p, f, A) => P(p, f, A), show = f => base(f); export { BLEND };
