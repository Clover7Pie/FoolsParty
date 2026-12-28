// 大力士2（紅髮、大鬍子辮、吊帶、大肚子、揮手）：關節和會晃的地方。外形在 story-strong2-art.js（照他自己的立繪）
// 個性膽小：兩條鬍子辮會晃，拔河時兩隻手都往前抓繩子
import { D } from './story-strong2-art.js';
import { faces, parts, poser, shower, rig, mixS, SW, ss, softArm, openArm, nearArm, chat, BLEND } from './story-ink.js';
const S = 1.25, F = faces({ L: [469, 170, 26, 19, -.1], R: [534, 152, 15, 18, 0], M: [540, 246, 40, 12, -.12], lash: '#4a2416', lid: '#eda27e' });
const legL = [[330, 820], [300, 1170], [310, 1430]], legR = [[600, 820], [590, 1170], [590, 1430]], armL = [[236, 376], [100, 600], [100, 848]], armR = [[690, 400], [800, 548], [884, 370]];
const leg = s => (x, y) => { const a = ss((y - 860) / 160), b = ss((y - 1130) / 130); return [['hip', 1 - a], ['th' + s, a * (1 - b)], ['kn' + s, a * b]].filter(q => q[1] > .01); };
const chest = (x, y) => { const h = ss((300 - y) / 55), w = ss((y - 730) / 70); return [['head', h], ['torso', (1 - h) * (1 - w)], ['hip', (1 - h) * w]].filter(q => q[1] > .01); };
export const PARTS = parts(D, [['bootW', { use: 'bootR' }], ['pantsW', { use: 'pantsR' }], ['bootR'], ['pantsR'], ['bootL'], ['pantsL'], ['armR'], ['handR', { s: 1.1 }], ['sash'], ['torso', { s: 1.05 }], ['knot'], ['armL', { s: 1.05 }], ['handL', { s: 1.1 }], ['beard', { s: 1.1 }], ['face', { s: S }], ['eyeL', { s: 1.5 }], ['eyeR', { s: 1.5 }], ['mouth', { s: 1.4 }], ['FACES'], ['stache', { s: 1.2 }], ['browL', { s: 1.4 }], ['browR', { s: 1.4 }], ['ear', { s: 1.1 }], ['hairF', { s: 1.05 }]], F);
export const K = .00122, FOOT = [430, 1525], H = 1505, W = 900, VIEW = [-560, -560, 1640, 1640];
export const { BONES, SKIN, SPRING } = rig({
  foot: FOOT, hip: [480, 780], torso: [480, 740], head: [440, 290], legL, legR, armL, armR, eyes: [[469, 170], [534, 152], [454, 136], [530, 114], [540, 246]], neckY: 300, hand: armR[2], weapon: armR[2], wpn: 'none',
  bones: { b1: ['head', 480, 330], b2: ['head', 620, 340], kn: ['hip', 290, 820] },
  skin: { torso: chest, sash: mixS('torso', 'hip', (x, y) => (y - 730) / 70), stache: 'head', handL: 'haL', beard: (x, y) => { const a = ss((y - 325) / 60), L = x + (y - 400) * -.25 < 585; return [['head', 1 - a], [L ? 'b1' : 'b2', a]].filter(q => q[1] > .01); }, knot: mixS('hip', 'kn', (x, y) => (y - 830) / 90), armL: (x, y) => { const s = ss(Math.max((335 - x) / 110, (y - 490) / 50)), e = ss((y - 540) / 110); return [['torso', 1 - s], ['shL', s * (1 - e)], ['elL', s * e]].filter(q => q[1] > .01); }, pantsL: leg('L'), pantsR: leg('R'), pantsW: leg('W'), armR: softArm('shR', 'elR', armR, 100), handR: 'hand', ear: 'head', hairF: 'head',
    bootL: { b: ['knL', 'ftL'], end: [330, 1528], k: .9 }, bootR: { b: ['knR', 'ftR'], end: [740, 1510], k: .9 }, bootW: { b: ['knW', 'ftW'], end: [740, 1510], k: .9 } },
  spring: { b1: SW(.16, .22, .01), b2: SW(.15, .2, .01), kn: { w: 9, z: .24, g: .5, v: .00014, max: .22, wind: .01 } },
});
export const WARP = {};
const arm = openArm({ walk: [.25, .1, 0], run: [.1, 0, 0], cheer: [-.3, .1, 0], happy: [-.2, -.1, 0], cast: [-.5, -.2, 0], sing: [-.2, 0, 0], shock: [-.3, -.2, 0], panic: [-.5, -.2, 0], jump: [-.4, -.2, 0], fly: [-.4, -.2, 0], point: [-.1, .5, .1], give: [-.1, .5, .1], shoot: [-.1, .1, 0], attack: [-.1, .5, .1], hurt: [.15, 0, 0], guard: [.1, -.1, 0], pull: [.4, .6, .2], sit: [.15, 0, 0], rest: [.4, .2, 0], kneel: [.4, .2, 0], sad: [.4, .2, 0], down: [.9, .4, 0], prone: [.9, .4, 0], fall: [.9, .4, 0] });
const near = nearArm({ pull: [-.72, -.5], attack: [-.3, -.3], shock: [.7, .4], panic: [1.1, .6], jump: [.6, .3], fly: [.7, .4], cheer: [.9, .6], happy: [.25, .1], cast: [.7, .4], hurt: [.25, .1], guard: [-.2, -.5], run: [0, -.35] }, { sway: .01, swing: .2, lie: [-.2, 0] });
const after = (p, f, anim) => { const c = f.clock || 0, k = arm(p, anim, c); near(p, anim, c, k); chat(p, f, anim, c); };
const P = poser({ legL, legR, armL, armR, carry: 1, armLk: 0, armRk: 0, wristL: 0, hipCheer: 1, sit: 280, squash: 0, spread: 0, stride: .8, lie: -330, after }), base = shower();
export const pose = (p, f, A) => { f.clock = A.clock; P(p, f, A); }, show = f => base(f); export { BLEND };
