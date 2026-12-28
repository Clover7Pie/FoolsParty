// 客人2（落腮鬍大叔，橘格子襯衫、吊帶、綠領結、口袋裡一朵向日葵）：外形在 story-guest2-art.js（照他自己的立繪），動作的底在 story-body.js
// 站著時右手攤開。沒有自己獨有的動作：做事（work）是彎腰拿鎚子那種一上一下
import { D } from './story-guest2-art.js';
import { faces, SW } from './story-ink.js';
import { body, seg, L, BLEND as B0 } from './story-body.js';
const at = { L: [432, 171, 28, 22, -.05], R: [494, 162, 14, 15, 0], M: [486, 258, 40, 15, .02], lash: '#2c1812', lid: '#e79a73' }, F = faces(at), mix = (a, b, f) => (x, y) => { const k = Math.max(0, Math.min(1, f(x, y))); return [[b, k], [a, 1 - k]].filter(q => q[1] > .01); };
const M = body({
  D, F, foot: [440, 1518], hip: [440, 820], tor: [440, 790], head: [390, 330], legL: [[330, 850], [270, 1100], [260, 1430]], legR: [[590, 850], [570, 1100], [540, 1430]], legY: [870, 870],
  armL: [[200, 440], [130, 690], [98, 880]], armR: [[620, 440], [700, 510], [830, 442]], eyes: [[432, 171], [494, 162], [415, 118], [486, 124], [486, 258]], neckY: 330,
  arm: { from: 'L', J: [[200, 440], [130, 690], [98, 880]], up: ['upL', 'foreL'], hard: ['foreL'], own: 'handL', W: 70, open: { part: 'handR', of: 'B', wr: [828, 440], tip: [965, 395] } }, shA: [206, 436], shB: [610, 440],
  orig: { A: ['upL', 'foreL', 'handL'], B: ['upR', 'foreR', 'handR'] }, hand: { S: { m: '#f8b088', l: '#ffcfae', d: '#dd8f6c', k: '#4a2418' }, k: 1.02, bare: 1 },
  order: ['upR', 'foreR', ['handR', { s: 1.1 }], 'ARMS', 'bootL', 'bootR', 'pantsR', 'pantsL', 'torso', 'belt', 'tie', ['flower', { s: 1.1 }], ['face', { s: 1.2 }], ['eyeL', { s: 1.6 }], ['eyeR', { s: 1.6 }], ['mouth', { s: 1.4 }], 'FACES', 'beard', ['stache', { s: 1.15 }], ['browL', { s: 1.4 }], ['browR', { s: 1.4 }], 'hairF', ['ear', { s: 1.1 }], 'upL', 'foreL', ['handL', { s: 1.1 }]],
  bones: { bd: ['head', 480, 290], hb: ['head', 290, 200], ht: ['head', 440, 95], fl: ['torso', 600, 505], ti: ['torso', 480, 390], st: ['head', 545, 230] },
  skin: {
    torso: mix('torso', 'hip', (x, y) => (y - 720) / 90), belt: 'hip', tie: 'ti', flower: 'fl', beard: mix('head', 'bd', (x, y) => (y - 270) / 80), stache: mix('head', 'st', (x) => (x - 500) / 60), ear: 'head',
    hairF: (x, y) => { const t = Math.max(0, Math.min(1, (100 - y) / 60)), b = Math.max(0, Math.min(1, (320 - x) / 80)) * (1 - t); return [['ht', t], ['hb', b], ['head', 1 - t - b]].filter(q => q[1] > .01); },
    upL: mix('shL', 'elL', (x, y) => (y - 620) / 70), foreL: 'elL', handL: 'haL', upR: mix('shR', 'elR', (x) => (x - 660) / 60), foreR: 'elR', handR: 'hand',
  },
  spring: { bd: { w: 12, z: .28, g: .1, v: .00006, vy: .0001, max: .07, wind: .006 }, hb: SW(.08, .06), ht: SW(.12, .02), fl: SW(.16, .02, .02), ti: SW(.08, .05), st: SW(.06, .03) },
  K: .00114, H: 1508, W: 980, VIEW: [-640, -560, 1760, 1720], sweat: faces({ ...at, L: [432, 190, 28, 22, 0], R: [556, 150, 10, 10, 0] }).sweat,
  acts({ anim, t, S1, w, f, hand, G }) {
    if (anim === 'talk') { hand('B', .95, .02 + S1(4) * .06, 'open', { s: 1, hr: S1(4) * .15 }); f.mouth = S1(9) > -.1 ? 'rest' : 'talk'; w('head.r', S1(3.1) * .04); w('head.y', -Math.abs(S1(9)) * 3); w('torso.r', S1(1.6) * .02); f.brow = S1(1.7) * 3; return 1; }
    if (anim === 'give' || anim === 'point') { const k = seg(t, 0, 0, .3, 1); hand('B', L(.8, 1.15, k), L(.3, .06, k), 'open', { s: 1 }); w('torso.r', .05 * k); f.mouth = 'talk'; return 1; }
    if (anim === 'work') { const q = (t / .7) % 1, z = seg(q, 0, 0, .4, 1, .55, 0, 1, 0); w('torso.r', .1); w('hip.y', 40); G.R[0] += 40; G.L[0] -= 20; hand('B', L(.85, .6, z), L(.55, -.35, z), 'back', { s: 1 }); hand('A', .5, .62, 'back', { s: 1 }); f.frontB = 1; w('head.r', .05); f.mouth = 'grit'; if (q > .5 && q < .6) w('torso.y', 8); return 1; }
    if (/sad|nod|no|think|rest/.test(anim)) hand('B', .58, .92, 'own', { s: 1 }); // 攤開的手放下來
    return 0;
  },
});
export const { PARTS, BONES, SKIN, SPRING, pose, show, HIDE, WARP, K, FOOT, H, W, VIEW } = M, BLEND = { ...B0 };
