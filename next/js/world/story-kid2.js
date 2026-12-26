// 小孩2（頭上有青蛙、綁兩撮馬尾、揮手）：關節和會晃的地方。外形在 story-kid2-art.js（照她自己的立繪）
// 遠的手揮手，手心朝外照原圖；近的手整隻光手臂，手肘軟軟地彎；青蛙會鼓鼓的，她一跳牠也跳
import { D } from './story-kid2-art.js';
import { faces, parts, poser, shower, cloth, rig, mixS, SW, ss, softArm, capSleeve, openArm, BLEND } from './story-ink.js';
const S = 1.25, F = faces({ L: [508, 346, 50, 44, 0], R: [636, 326, 23, 38, 0], M: [600, 430, 40, 40, 0], lash: '#2b1f1c', lid: '#e0a078' });
const legL = [[430, 930], [388, 1160], [342, 1410]], legR = [[580, 930], [578, 1160], [592, 1410]], armL = [[440, 612], [335, 770], [282, 880]], armR = [[645, 620], [735, 655], [788, 500]];
export const PARTS = parts(D, [
  ['bootW', { use: 'bootR' }], ['pantsW', { use: 'pantsR' }], ['bootR'], ['pantsR'], ['bootL'], ['pantsL'], ['pigR', { s: 1.05 }], ['tieR'], ['hairB', { s: 1.05 }], ['handR', { s: 1.15 }], ['foreR', { s: 1.05 }], ['upR'], ['neck', { s: 1.05 }], ['tunic'], ['shirt'], ['belt', { s: 1.05 }],
  ['face', { s: S }], ['eyeL', { s: 1.5 }], ['eyeR', { s: 1.5 }], ['mouth', { s: 1.4 }], ['FACES'], ['browL', { s: 1.4 }], ['browR', { s: 1.4 }], ['ear', { s: 1.1 }], ['pigL', { s: 1.05 }], ['hairF', { s: 1.1 }], ['tieL'], ['frog', { s: 1.1 }],
  ['foreL', { s: 1.05 }], ['handL', { s: 1.15 }], ['upL'], ['slvL', capSleeve({ sh: armL[0], el: armL[1], len: 104, w0: 52, w1: 62, C: { m: '#5a8a8a', d: '#426b70', k: '#25211f' }, trim: '#f7e0bd', dots: '#f4e6c8' })],
], F);
export const K = .00095, FOOT = [450, 1505], H = 1420, W = 760, VIEW = [-600, -600, 1720, 1660];
export const { BONES, SKIN, SPRING } = rig({
  foot: FOOT, hip: [530, 800], torso: [530, 770], head: [530, 530], legL, legR, armL, armR, eyes: [[508, 346], [636, 326], [495, 252], [627, 236], [600, 430]], neckY: 545, hand: armR[2], weapon: armR[2], wpn: 'none',
  bones: { pgL: ['head', 345, 225], pgR: ['head', 645, 180], frog: ['head', 495, 165], lock: ['head', 445, 470], hb: ['head', 650, 400], bow: ['hip', 512, 800] },
  skin: { shirt: mixS('torso', 'hip', (x, y) => (y - 750) / 40), tunic: 'skirt', belt: (x, y) => { const k = ss((y - 805) / 70); return k > 0 ? [['bow', k], ['hip', 1 - k]] : [['hip', 1]]; }, ear: 'head', pigL: mixS('head', 'pgL', (x, y) => (345 - x) / 50), pigR: mixS('head', 'pgR', (x, y) => (x - 635) / 40), tieL: 'head', tieR: 'head', frog: 'frog',
    hairB: mixS('head', 'hb', (x, y) => Math.min((x - 670) / 40, (y - 330) / 70)), hairF: mixS('head', 'lock', (x, y) => (y - 470) / 80), upL: 'shL', slvL: 'shL', foreL: softArm('shL', 'elL', armL), handL: 'haL', upR: 'shR', foreR: softArm('shR', 'elR', armR, 70), handR: 'hand',
    pantsL: mixS('hip', 'thL', (x, y) => (y - 900) / 110), pantsR: mixS('hip', 'thR', (x, y) => (y - 900) / 110), pantsW: mixS('hip', 'thW', (x, y) => (y - 900) / 110) },
  spring: { pgL: { w: 12, z: .2, g: .12, v: .00016, vy: .0004, max: .4, wind: .02 }, pgR: { w: 12.5, z: .2, g: .12, v: .00016, vy: -.0004, max: .4, wind: .02 }, lock: SW(.16, .1), hb: SW(.14, .1), bow: SW(.16, .3, .01), skirt: { w: 10, z: .3, g: .4, v: .00012, max: .2, wind: .005, shear: 1 } },
});
export const WARP = { tunic: cloth(790, 1020, 520) };
const arm = openArm({ walk: [.1, .2, 0], run: [-.2, 0, 0], cheer: [-.35, -.1, -.1], happy: [-.2, -.1, 0], cast: [-.3, 0, 0], shock: [-.2, -.1, .1], panic: [-.35, 0, 0], jump: [-.35, 0, 0], fly: [-.35, 0, 0], point: [-.25, 1.05, .06], give: [-.25, 1.05, .06], shoot: [-.25, 1.05, .06], attack: [-.2, .8, .06], hurt: [.1, .1, .1], guard: [.1, .2, 0], sit: [.1, .15, 0], rest: [.5, .4, .1], kneel: [.5, .4, .1], sad: [.8, .6, .4], down: [1.5, .9, .12], prone: [1.5, .9, .12], fall: [1.5, .9, .12] }, { idle: .3 });
const after = (p, f, anim) => { const c = f.clock || 0, k = arm(p, anim, c), hop = /cheer|happy|run|panic|jump|fly|shock/.test(anim), q = Math.sin(c * 4.2); if (k) { p['shL.r'] = .1 * k; p['elL.r'] = .1 * k; } else if (/cheer|happy|jump|fly|panic/.test(anim)) { const w = Math.sin(c * 9) * .1; p['shL.r'] = 1.15 + w; p['elL.r'] = .8 + w; } p['haL.r'] = 0; p['frog.sy'] = 1 + q * .035; p['frog.sx'] = 1 - q * .025; p['frog.y'] = hop ? -Math.abs(Math.sin(c * 7.8)) * 30 : 0; f.up = Math.abs(p['shL.r'] || 0) > .5; };
const P = poser({ legL, legR, armL, armR, carry: 1, armRk: 0, wristL: 0, hipCheer: 0, sit: 210, stride: .75, lie: -330, spread: .2, squash: .2, after }), base = shower();
export const pose = (p, f, A) => { f.clock = A.clock; P(p, f, A); }, show = f => { const h = base(f); h.upL = f.up ? 1 : 0; h.slvL = f.up ? 0 : 1; return h; }; export { BLEND };
