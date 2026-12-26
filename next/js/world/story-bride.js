// 新娘（皇冠、長頭紗、泡泡袖、攤手）：關節和會晃的地方。外形在 story-bride-art.js（照她自己的立繪）
// 頭紗分三段晃，倒下時跟著身體攤在地上；遠的手攤開請人，近的手整隻光手臂從泡泡袖裡伸出來
import { D } from './story-bride-art.js';
import { faces, parts, poser, shower, cloth, rig, mixS, SW, ss, softArm, openArm, nearArm, chat, BLEND } from './story-ink.js';
const S = 1.25, F = faces({ L: [520, 187, 34, 25, -.08], R: [594, 171, 18, 25, 0], M: [578, 240, 30, 25, -.14], lash: '#2e1c18', lid: '#dc9474' });
const legL = [[440, 900], [442, 1200], [445, 1470]], legR = [[560, 900], [560, 1200], [565, 1465]], armL = [[424, 400], [346, 616], [276, 790]], armR = [[664, 392], [712, 578], [818, 440]];
export const PARTS = parts(D, [
  ['veil'], ['bootW', { use: 'bootR' }], ['bootL'], ['bootR'], ['skirt'], ['handR', { s: 1.15 }], ['foreR', { s: 1.05 }], ['upR', { s: 1.05 }], ['neck', { s: 1.05 }], ['torso', { s: 1.1 }], ['sash'], ['foreL', { s: 1.05 }], ['handL', { s: 1.15 }], ['upL', { s: 1.05 }],
  ['curl', { s: 1.1 }], ['face', { s: S }], ['eyeL', { s: 1.5 }], ['eyeR', { s: 1.5 }], ['mouth', { s: 1.4 }], ['FACES'], ['browL', { s: 1.4 }], ['browR', { s: 1.4 }], ['ear', { s: 1.1 }], ['drop', { s: 1.2 }], ['hairF', { s: 1.1 }], ['tiara', { s: 1.25 }], ['flow', { s: 1.2 }],
], F);
export const K = .0011, FOOT = [470, 1515], H = 1490, W = 900, VIEW = [-560, -560, 1640, 1640];
export const { BONES, SKIN, SPRING } = rig({
  foot: FOOT, hip: [530, 590], torso: [530, 560], head: [536, 304], legL, legR, armL, armR, eyes: [[520, 187], [594, 171], [518, 138], [584, 133], [578, 240]], neckY: 318, hand: armR[2], weapon: armR[2], wpn: 'none',
  bones: { v1: ['torso', 310, 330], v2: ['v1', 220, 700], curl: ['head', 632, 232], drop: ['head', 483, 270], bow: ['hip', 622, 590] },
  skin: { veil: (x, y) => { const a = ss((y - 190) / 160), b = ss((y - 520) / 260); return [['head', 1 - a], ['v1', a * (1 - b)], ['v2', a * b]].filter(q => q[1] > .01); }, curl: 'curl', drop: 'drop', ear: 'head', hairF: 'head', tiara: 'head', flow: 'head', torso: mixS('torso', 'hip', (x, y) => (y - 520) / 50), sash: mixS('hip', 'bow', (x, y) => (y - 640) / 90), skirt: 'skirt', upL: 'shL', foreL: softArm('shL', 'elL', armL, 100), handL: 'haL', upR: 'shR', foreR: softArm('shR', 'elR', armR, 70), handR: 'hand',
    bootL: { b: ['thL', 'knL', 'ftL'], end: [460, 1514], k: .9 }, bootR: { b: ['thR', 'knR', 'ftR'], end: [590, 1510], k: .9 }, bootW: { b: ['thW', 'knW', 'ftW'], end: [590, 1510], k: .9 } },
  spring: { v1: { w: 7.5, z: .26, g: .3, v: .00012, max: .13, wind: .014 }, v2: { w: 6.5, z: .22, g: .3, v: .00018, max: .26, wind: .024 }, curl: SW(.2, .12, .012), drop: { w: 11, z: .16, g: .8, v: .0002, max: .5, wind: .01 }, bow: { w: 9.5, z: .24, g: .5, v: .00014, max: .16, wind: .01 }, skirt: { w: 8.6, z: .32, g: .5, v: .00012, max: .18, wind: .005, shear: 1 } },
});
export const WARP = { skirt: cloth(600, 1470, 520) };
const arm = openArm({ walk: [.15, 0, 0], run: [0, 0, 0], cheer: [-.35, -.3, -.1], happy: [-.12, -.1, 0], cast: [-.4, -.2, -.1], sing: [-.2, 0, 0], shock: [-.2, -.3, -.1], panic: [-.35, -.3, 0], jump: [-.35, -.2, 0], fly: [-.35, -.2, 0], point: [-.1, .1, 0], give: [-.1, .1, 0], shoot: [-.1, .1, 0], attack: [-.15, .1, 0], hurt: [.1, .1, .05], guard: [.05, 0, 0], sit: [.05, 0, 0], rest: [.3, .2, .08], kneel: [.3, .2, .08], sad: [.35, .3, .1], down: [1.0, .3, .1], prone: [1.0, .3, .1], fall: [1.0, .3, .1] });
const near = nearArm({ cheer: [1.2, .75], happy: [.35, .2], cast: [.9, .5], shock: [.8, .5], panic: [1.2, .7], jump: [1, .6], fly: [1, .6], run: [.2, .1], hurt: [.3, .1] }, { lie: [-.32, .08] });
const after = (p, f, anim) => { const c = f.clock || 0, k = arm(p, anim, c); near(p, anim, c, k); if (k) { p['v1.r'] = -.42; p['v2.r'] = -.2; } chat(p, f, anim, c); };
const P = poser({ legL, legR, armL, armR, carry: 1, armLk: 0, armRk: 0, wristL: 0, hipCheer: 1, sit: 260, squash: .26, spread: .12, stride: .5, lie: -400, after }), base = shower({ dress: 1, L: ['bootL'], W: ['bootW'] });
export const pose = (p, f, A) => { f.clock = A.clock; P(p, f, A); }, show = f => base(f); export { BLEND };
