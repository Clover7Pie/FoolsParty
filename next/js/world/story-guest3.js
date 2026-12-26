// 客人3（花冠、低雙馬尾、圍裙、揮手）：關節和會晃的地方。外形在 story-guest3-art.js（照她自己的立繪）
// 遠的手揮手，手心朝外照原圖；近的手整隻光手臂，從蓬蓬袖裡伸出來，手肘軟軟地彎
import { D } from './story-guest3-art.js';
import { faces, parts, poser, shower, cloth, rig, mixS, SW, ss, softArm, openArm, BLEND } from './story-ink.js';
const S = 1.25, F = faces({ L: [516, 214, 36, 30, .05], R: [598, 196, 15, 28, .05], M: [579, 271, 25, 18, -.08], lash: '#2b1f1c', lid: '#c9805a' });
const legL = [[430, 900], [410, 1180], [410, 1420]], legR = [[540, 900], [525, 1180], [525, 1420]], armL = [[410, 420], [335, 640], [275, 795]], armR = [[652, 440], [682, 585], [724, 412]];
export const PARTS = parts(D, [
  ['hairB', { s: 1.05 }], ['bands'], ['bootW', { use: 'bootR' }], ['bootL'], ['bootR'], ['rib'], ['skirt'], ['apron'], ['handR', { s: 1.15 }], ['foreR', { s: 1.05 }], ['upR'], ['neck', { s: 1.05 }], ['torso', { s: 1.05 }], ['bow'], ['foreL', { s: 1.05 }], ['handL', { s: 1.15 }], ['upL', { s: 1.05 }],
  ['face', { s: S }], ['eyeL', { s: 1.5 }], ['eyeR', { s: 1.5 }], ['mouth', { s: 1.4 }], ['FACES'], ['browL', { s: 1.4 }], ['browR', { s: 1.4 }], ['ear', { s: 1.1 }], ['hairF', { s: 1.1 }], ['crown', { s: 1.1 }],
], F);
export const K = .00106, FOOT = [470, 1512], H = 1490, W = 800, VIEW = [-560, -560, 1640, 1640];
export const { BONES, SKIN, SPRING } = rig({
  foot: FOOT, hip: [530, 620], torso: [530, 590], head: [520, 335], legL, legR, armL, armR, eyes: [[516, 214], [598, 196], [504, 142], [588, 134], [579, 271]], neckY: 345, hand: armR[2], weapon: armR[2], wpn: 'none',
  bones: { pl: ['head', 412, 335], pr: ['head', 595, 350], lk: ['head', 478, 320], hs: ['head', 640, 200], bow: ['hip', 583, 625], rib: ['hip', 450, 640] },
  skin: { hairB: (x, y) => { if (x > 540) { const k = ss((y - 345) / 50), d = ss((y - 190) / 60) * (1 - k); return [['pr', k], ['hs', d], ['head', Math.max(0, 1 - k - d)]].filter(q => q[1] > .01); } const k = ss((y - 330) / 50); return k > .01 ? [['pl', k], ['head', 1 - k]] : [['head', 1]]; }, hairF: mixS('head', 'lk', (x, y) => (y - 300) / 90 * (x > 440 ? 1 : 0)), bands: 'head', crown: 'head', ear: 'head', torso: mixS('torso', 'hip', (x, y) => (y - 570) / 40), bow: mixS('hip', 'bow', (x, y) => (y - 640) / 70), rib: mixS('hip', 'rib', (x, y) => (460 - x) / 50), skirt: 'skirt', apron: mixS('hip', 'skirt', (x, y) => (y - 620) / 90),
    upL: 'shL', foreL: softArm('shL', 'elL', armL, 100), handL: 'haL', upR: 'shR', foreR: mixS('shR', 'elR', (x, y) => Math.max(((x - 654) * .96 + (y - 563) * .28) / 26 + .4, (552 - y) / 22)), handR: 'hand', bootL: { b: ['thL', 'knL', 'ftL'], end: [430, 1512], k: .9 }, bootR: { b: ['thR', 'knR', 'ftR'], end: [560, 1512], k: .9 }, bootW: { b: ['thW', 'knW', 'ftW'], end: [560, 1512], k: .9 } },
  spring: { pl: { w: 10, z: .24, g: .35, v: .00018, max: .3, wind: .014 }, pr: { w: 10.6, z: .24, g: .35, v: .00016, max: .24, wind: .012 }, lk: SW(.12, .1), hs: SW(.14, .08), bow: SW(.14, .3, .01), rib: SW(.16, .3, .012), skirt: { w: 9.2, z: .3, g: .5, v: .00013, max: .24, wind: .006, shear: 1 } },
});
const sk = cloth(630, 1290, 510); export const WARP = { skirt: sk, apron: sk };
const arm = openArm({ walk: [.12, .1, 0], run: [-.1, 0, 0], cheer: [-.4, .1, -.1], happy: [-.25, .05, 0], cast: [-.35, .1, 0], sing: [-.2, 0, 0], shock: [-.25, .1, .1], panic: [-.4, .1, 0], jump: [-.4, .1, 0], fly: [-.4, .1, 0], point: [-.35, 1.1, .06], give: [-.35, 1.1, .06], shoot: [-.35, 1.1, .06], attack: [-.2, .8, .06], hurt: [.1, 0, .1], guard: [.05, .1, 0], sit: [.05, .1, 0], rest: [.2, .35, .1], kneel: [.2, .35, .1], sad: [.2, .4, .3], down: [1.0, 1.0, .12], prone: [1.0, 1.0, .12], fall: [1.0, 1.0, .12] }, { idle: .22 });
const after = (p, f, anim) => { const k = arm(p, anim, f.clock || 0); if (k) { p['shL.r'] = .1 * k; p['elL.r'] = .08 * k; } p['haL.r'] = 0; };
const P = poser({ legL, legR, armL, armR, carry: 1, armLk: .85, armRk: 0, wristL: 0, sit: 320, squash: .17, spread: .24, stride: .65, lie: -330, after }), base = shower({ dress: 1, L: ['bootL'], W: ['bootW'] });
export const pose = (p, f, A) => { f.clock = A.clock; P(p, f, A); }, show = f => base(f); export { BLEND };
