// 大力士1（紅頭巾、金牙、鯉魚刺青、插腰）：關節和會晃的地方。外形在 story-strong1-art.js（照他自己的立繪）
// 近的手臂是一整條：平常插腰，拔河時整條轉到肚子前面抓繩子
import { D } from './story-strong1-art.js';
import { faces, parts, poser, shower, rig, mixS, SW, ss, softArm, openArm, nearArm, chat, BLEND } from './story-ink.js';
const S = 1.25, F = faces({ L: [474, 124, 30, 13, .12], R: [531, 124, 9, 10, 0], M: [498, 183, 50, 24, .04], lash: '#2a1712', lid: '#e0946c' });
const legL = [[336, 720], [248, 1110], [240, 1424]], legR = [[496, 720], [480, 1110], [490, 1416]], armL = [[190, 360], [48, 592], [264, 700]], armR = [[560, 384], [704, 560], [816, 424]];
const leg = s => (x, y) => { const a = ss((y - 730) / 160), b = ss((y - 1040) / 130); return [['hip', 1 - a], ['th' + s, a * (1 - b)], ['kn' + s, a * b]].filter(q => q[1] > .01); };
const chest = (x, y) => { const h = ss((290 - y) / 55), w = ss((y - 600) / 70); return [['head', h], ['torso', (1 - h) * (1 - w)], ['hip', (1 - h) * w]].filter(q => q[1] > .01); };
export const PARTS = parts(D, [['tails', { s: 1.1 }], ['bootW', { use: 'bootR' }], ['pantsW', { use: 'pantsR' }], ['bootR'], ['pantsR'], ['bootL'], ['pantsL'], ['armR'], ['handR', { s: 1.1 }], ['torso', { s: 1.05 }], ['sash'], ['knot'], ['armL', { s: 1.05 }], ['face', { s: S }], ['eyeL', { s: 1.5 }], ['eyeR', { s: 1.5 }], ['mouth', { s: 1.4 }], ['FACES'], ['browL', { s: 1.4 }], ['browR', { s: 1.4 }], ['ear', { s: 1.1 }], ['hairF', { s: 1.1 }], ['cap', { s: 1.05 }]], F);
export const K = .00122, FOOT = [380, 1520], H = 1505, W = 900, VIEW = [-560, -560, 1640, 1640];
export const { BONES, SKIN, SPRING } = rig({
  foot: FOOT, hip: [400, 680], torso: [400, 640], head: [430, 270], legL, legR, armL, armR, eyes: [[474, 124], [531, 124], [462, 104], [536, 100], [498, 183]], neckY: 290, hand: armR[2], weapon: armR[2], wpn: 'none',
  bones: { tl: ['head', 296, 150], kn: ['hip', 610, 720] },
  skin: { torso: chest, sash: mixS('torso', 'hip', (x, y) => (y - 600) / 70), cap: 'head', tails: 'tl', knot: mixS('hip', 'kn', (x, y) => (y - 720) / 90), armL: mixS('torso', 'shL', (x, y) => Math.max((298 - x) / 100, (y - 455) / 45)), pantsL: leg('L'), pantsR: leg('R'), pantsW: leg('W'), armR: softArm('shR', 'elR', armR, 100), handR: 'hand', ear: 'head', hairF: 'head',
    bootL: { b: ['knL', 'ftL'], end: [300, 1518], k: .9 }, bootR: { b: ['knR', 'ftR'], end: [680, 1498], k: .9 }, bootW: { b: ['knW', 'ftW'], end: [680, 1498], k: .9 } },
  spring: { tl: SW(.22, .18, .02), kn: { w: 9, z: .24, g: .5, v: .00014, max: .22, wind: .01 } },
});
export const WARP = {};
const arm = openArm({ walk: [.25, .1, 0], run: [.1, 0, 0], cheer: [-.5, -.2, -.1], happy: [-.2, -.1, 0], cast: [-.5, -.2, 0], sing: [-.2, 0, 0], shock: [-.3, -.2, 0], panic: [-.5, -.2, 0], jump: [-.4, -.2, 0], fly: [-.4, -.2, 0], point: [-.1, .1, 0], give: [-.1, .1, 0], shoot: [-.1, .1, 0], attack: [-.2, .15, .1], hurt: [.15, 0, 0], guard: [.1, -.1, 0], pull: [.5, .4, .1], sit: [.15, 0, 0], rest: [.4, .2, 0], kneel: [.4, .2, 0], sad: [.4, .2, 0], down: [.9, .4, 0], prone: [.9, .4, 0], fall: [.9, .4, 0] });
const near = nearArm({ pull: [-.32, 0], attack: [-.3, 0], shock: [.18, 0], panic: [.2, 0], jump: [.15, 0], fly: [.2, 0], cheer: [.1, 0], hurt: [.12, 0] }, { sway: .01, swing: .05, lie: [-.05, 0] });
const after = (p, f, anim) => { const c = f.clock || 0, k = arm(p, anim, c); near(p, anim, c, k); chat(p, f, anim, c); };
const P = poser({ legL, legR, armL, armR, carry: 1, armLk: 0, armRk: 0, wristL: 0, hipCheer: 1, sit: 300, squash: 0, spread: 0, stride: .8, lie: -330, after }), base = shower();
export const pose = (p, f, A) => { f.clock = A.clock; P(p, f, A); }, show = f => base(f); export { BLEND };
