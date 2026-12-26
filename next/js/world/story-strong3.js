// 大力士3（飛機頭、扶桑花、翹鬍子、條紋背心、比讚）：關節和會晃的地方。外形在 story-strong3-art.js（照他自己的立繪）
// 近的手臂是一整條：平常插腰，拔河時整條轉到肚子前面抓繩子
import { D } from './story-strong3-art.js';
import { faces, parts, poser, shower, rig, mixS, SW, ss, softArm, openArm, nearArm, chat, BLEND } from './story-ink.js';
const S = 1.25, F = faces({ L: [451, 170, 30, 11, .03], R: [503, 160, 8, 7, 0], M: [507, 231, 28, 11, -.12], lash: '#231a1c', lid: '#dc8f66' });
const legL = [[350, 730], [262, 1120], [226, 1432]], legR = [[510, 730], [492, 1120], [510, 1425]], armL = [[210, 390], [56, 612], [250, 716]], armR = [[590, 390], [710, 500], [860, 410]];
const leg = s => (x, y) => { const a = ss((y - 745) / 160), b = ss((y - 1050) / 130); return [['hip', 1 - a], ['th' + s, a * (1 - b)], ['kn' + s, a * b]].filter(q => q[1] > .01); };
const chest = (x, y) => { const h = ss((300 - y) / 55), w = ss((y - 620) / 70); return [['head', h], ['torso', (1 - h) * (1 - w)], ['hip', (1 - h) * w]].filter(q => q[1] > .01); };
export const PARTS = parts(D, [['bootW', { use: 'bootR' }], ['pantsW', { use: 'pantsR' }], ['bootR'], ['pantsR'], ['bootL'], ['pantsL'], ['armR'], ['handR', { s: 1.1 }], ['torso', { s: 1.05 }], ['sash'], ['knot'], ['armL', { s: 1.05 }], ['face', { s: S }], ['eyeL', { s: 1.5 }], ['eyeR', { s: 1.5 }], ['mouth', { s: 1.4 }], ['FACES'], ['stache', { s: 1.3 }], ['browL', { s: 1.4 }], ['browR', { s: 1.4 }], ['ear', { s: 1.1 }], ['hairF', { s: 1.1 }], ['flow', { s: 1.2 }]], F);
export const K = .00122, FOOT = [390, 1525], H = 1505, W = 900, VIEW = [-560, -560, 1640, 1640];
export const { BONES, SKIN, SPRING } = rig({
  foot: FOOT, hip: [420, 700], torso: [420, 660], head: [430, 290], legL, legR, armL, armR, eyes: [[451, 170], [503, 160], [444, 142], [498, 141], [507, 231]], neckY: 300, hand: armR[2], weapon: armR[2], wpn: 'none',
  bones: { kn: ['hip', 640, 740], qf: ['head', 420, 60] },
  skin: { torso: chest, sash: mixS('torso', 'hip', (x, y) => (y - 620) / 70), stache: 'head', flow: 'head', hairF: mixS('head', 'qf', (x, y) => Math.min((x - 400) / 60, (90 - y) / 50)), knot: mixS('hip', 'kn', (x, y) => (y - 740) / 90), armL: mixS('torso', 'shL', (x, y) => Math.max((335 - x) / 100, (y - 470) / 45)), pantsL: leg('L'), pantsR: leg('R'), pantsW: leg('W'), armR: softArm('shR', 'elR', armR, 100), handR: 'hand', ear: 'head', hairF: 'head',
    bootL: { b: ['knL', 'ftL'], end: [290, 1522], k: .9 }, bootR: { b: ['knR', 'ftR'], end: [715, 1510], k: .9 }, bootW: { b: ['knW', 'ftW'], end: [715, 1510], k: .9 } },
  spring: { kn: { w: 9, z: .24, g: .5, v: .00014, max: .22, wind: .01 }, qf: SW(.1, .05, .008) },
});
export const WARP = {};
const arm = openArm({ walk: [.25, .1, 0], run: [.1, 0, 0], cheer: [-.5, -.2, -.1], happy: [-.2, -.1, 0], cast: [-.5, -.2, 0], sing: [-.2, 0, 0], shock: [-.3, -.2, 0], panic: [-.5, -.2, 0], jump: [-.4, -.2, 0], fly: [-.4, -.2, 0], point: [-.1, .1, 0], give: [-.1, .1, 0], shoot: [-.1, .1, 0], attack: [-.2, .15, .1], hurt: [.15, 0, 0], guard: [.1, -.1, 0], pull: [.5, .35, .5], sit: [.15, 0, 0], rest: [.4, .2, 0], kneel: [.4, .2, 0], sad: [.4, .2, 0], down: [.9, .4, 0], prone: [.9, .4, 0], fall: [.9, .4, 0] });
const near = nearArm({ pull: [-.32, 0], attack: [-.3, 0], shock: [.18, 0], panic: [.2, 0], jump: [.15, 0], fly: [.2, 0], cheer: [.1, 0], hurt: [.12, 0] }, { sway: .01, swing: .05, lie: [-.05, 0] });
const after = (p, f, anim) => { const c = f.clock || 0, k = arm(p, anim, c); near(p, anim, c, k); chat(p, f, anim, c); };
const P = poser({ legL, legR, armL, armR, carry: 1, armLk: 0, armRk: 0, wristL: 0, hipCheer: 1, sit: 300, squash: 0, spread: 0, stride: .8, lie: -330, after }), base = shower();
export const pose = (p, f, A) => { f.clock = A.clock; P(p, f, A); }, show = f => base(f); export { BLEND };
