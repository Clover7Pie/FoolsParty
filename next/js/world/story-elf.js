// 精靈（長到小腿的頭髮、葉子披肩、樹枝頭冠）：關節和會晃的地方。外形在 story-elf-art.js（照自己的立繪）
// 遠的手一直是攤開請人的樣子；近的手垂著，袖子和手一起輕輕擺。頭髮分三段晃
import { D } from './story-elf-art.js';
import { faces, parts, poser, shower, cloth, rig, mixS, SW, ss, openArm, BLEND } from './story-ink.js';
const S = 1.25, F = faces({ L: [509, 199, 32, 19, .05], R: [584, 204, 16, 18, 0], M: [552, 256, 24, 16, .12], lash: '#2b1f1c', lid: '#dba385' });
const legL = [[440, 900], [390, 1150], [355, 1400]], legR = [[560, 900], [560, 1150], [556, 1400]], armL = [[425, 480], [375, 640], [318, 775]], armR = [[640, 480], [710, 610], [785, 520]];
export const PARTS = parts(D, [
  ['hairB'], ['coatB'], ['bootW', { use: 'bootR' }], ['pantsW', { use: 'pantsR' }], ['bootL'], ['pantsL'], ['bootR'], ['pantsR'], ['coatL'], ['coatR'], ['handR', { s: 1.15 }], ['upR'], ['neck', { s: 1.05 }], ['torso', { s: 1.05 }], ['tab'], ['cord', { s: 1.05 }], ['belt', { s: 1.05 }], ['handL', { s: 1.15 }], ['upL'], ['cape', { s: 1.05 }],
  ['face', { s: S }], ['eyeL', { s: 1.5 }], ['eyeR', { s: 1.5 }], ['mouth', { s: 1.4 }], ['FACES'], ['browL', { s: 1.4 }], ['browR', { s: 1.4 }], ['hairF', { s: 1.1 }], ['ear', { s: 1.1 }], ['crown', { s: 1.05 }],
], F);
export const K = .00114, FOOT = [450, 1510], H = 1480, W = 800, VIEW = [-560, -560, 1640, 1640];
export const { BONES, SKIN, SPRING } = rig({
  foot: FOOT, hip: [540, 600], torso: [540, 570], head: [520, 300], legL, legR, armL, armR, eyes: [[509, 199], [584, 204], [512, 148], [586, 162], [552, 256]], neckY: 320, hand: armR[2], weapon: armR[2], wpn: 'none',
  bones: { h1: ['torso', 330, 400], h2: ['h1', 260, 780], hr: ['torso', 660, 600], hd: ['head', 595, 280], cd: ['hip', 535, 625] },
  skin: { hairB: (x, y) => { if (x > 540) { const k = ss((y - 560) / 160), d = ss((y - 260) / 60) * (1 - ss((y - 420) / 60)); return [['hr', k], ['hd', (1 - k) * d], ['head', (1 - k) * (1 - d)]].filter(q => q[1] > .01); } const a = ss((y - 270) / 150), b = ss((y - 640) / 240); return [['head', 1 - a], ['h1', a * (1 - b)], ['h2', a * b]].filter(q => q[1] > .01); }, hairF: mixS('head', 'torso', (x, y) => (y - 300) / 90 * (x < 480 ? 1 : 0)), crown: 'head', ear: 'head', cape: 'torso', torso: 'torso', belt: 'hip', cord: mixS('hip', 'cd', (x, y) => (y - 640) / 60), coatL: 'skirt', coatR: 'skirt', coatB: 'skirt', tab: 'skirt', upL: 'shL', handL: 'shL', upR: 'shR', handR: 'hand' },
  spring: { h1: { w: 8, z: .26, g: .25, v: .00012, max: .14, wind: .012 }, h2: { w: 7, z: .22, g: .25, v: .00018, max: .26, wind: .022 }, hr: { w: 8, z: .24, g: .25, v: .00014, max: .16, wind: .016 }, hd: SW(.16, .1), cd: { w: 10, z: .24, g: .6, v: .00014, max: .2, wind: .01 }, skirt: { w: 9, z: .3, g: .5, v: .00012, max: .2, wind: .005, shear: 1 } },
});
const sk = cloth(610, 1220, 545); export const WARP = { coatL: sk, coatR: sk, coatB: sk, tab: sk };
const arm = openArm({ walk: [.25, 0, .1], run: [.1, 0, .1], cheer: [-.5, 0, -.2], happy: [-.35, 0, -.1], cast: [-.55, 0, -.3], sing: [-.35, 0, -.1], shock: [-.3, 0, -.3], panic: [-.5, 0, -.3], jump: [-.45, 0, -.2], fly: [-.45, 0, -.2], point: [-.12, 0, 0], give: [-.12, 0, 0], shoot: [-.12, 0, 0], attack: [-.2, 0, 0], hurt: [.2, 0, .2], guard: [.05, 0, 0], sit: [.15, 0, 0], rest: [.45, 0, .3], kneel: [.45, 0, .3], sad: [.5, 0, .3], down: [1.3, 0, .3], prone: [1.3, 0, .3], fall: [1.3, 0, .3] });
const L = { cheer: .55, happy: .3, cast: .5, shock: .5, panic: .6, jump: .5, fly: .5, run: .2, hurt: .25 }, after = (p, f, anim) => { const k = arm(p, anim, f.clock || 0); p['elL.r'] = p['haL.r'] = 0; p['shL.r'] = k ? .15 * k : (L[anim] || 0) + (/walk|run/.test(anim) ? Math.sin(p.wph || 0) * .1 : Math.sin((f.clock || 0) * 1.3) * .015); };
const P = poser({ legL, legR, armL, armR, carry: 1, armLk: 0, armRk: 0, wristL: 0, hipCheer: 1, sit: 300, squash: .02, spread: .3, stride: .65, lie: -300, after }), base = shower({ dress: 1 });
export const pose = (p, f, A) => { f.clock = A.clock; P(p, f, A); }, show = f => { const h = base(f); if (f.sit) h.pantsR = 1; return h; }; export { BLEND };
