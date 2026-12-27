// 海盜2，水手（紅頭巾、條紋背心、紅腰帶、粗手臂、提著寶箱、一臉「蛤？」）：外形在 story-pirate2-art.js（照他自己的立繪），動作的底在 story-body.js
// 寶箱掛在右手下面，手怎麼動箱子都直直垂著、慢半拍晃
import { D } from './story-pirate2-art.js';
import { faces, SW } from './story-ink.js';
import { body, seg, L, BLEND as B0 } from './story-body.js';
const at = { L: [383, 148, 31, 23, -.05], R: [458, 116, 18, 24, 0], M: [472, 221, 21, 24, 0], lash: '#2c1a14', lid: '#e79a73' }, F = faces(at), cl = v => Math.max(0, Math.min(1, v)), mix = (a, b, f) => (x, y) => { const k = cl(f(x, y)); return [[b, k], [a, 1 - k]].filter(q => q[1] > .01); };
const M = body({
  D, F, foot: [420, 1510], hip: [430, 760], tor: [430, 730], head: [370, 300], legL: [[330, 860], [270, 1120], [240, 1420]], legR: [[560, 860], [545, 1110], [520, 1420]], legY: [880, 880],
  armL: [[190, 460], [118, 690], [104, 880]], armR: [[580, 400], [690, 420], [800, 350]], eyes: [[383, 148], [458, 116], [374, 118], [448, 72], [472, 221]], neckY: 330,
  arm: { from: 'L', J: [[190, 460], [118, 690], [104, 880]], up: ['armL', 'bandL'], hard: ['bandL'], own: 'handL', W: 110 }, shA: [196, 458], shB: [566, 420],
  orig: { A: ['armL', 'bandL', 'handL'], B: ['armR', 'bandR', 'fistR'] }, hand: { S: { m: '#fbb68d', l: '#ffd2b0', d: '#e0906c', k: '#43221a' }, k: 1.0 }, held: { part: 'chest', by: 'B', at: [866, 396], tip: 0, hang: 1 },
  wideX: 0.96,
  order: ['armR', 'chest', 'bandR', ['fistR', { s: 1.05 }], 'ARMS', 'bootL', 'bootR', 'pantsR', 'pantsL', 'neck', 'torso', 'sash', ['knot', { s: 1.05 }], ['face', { s: 1.2 }], ['eyeL', { s: 1.6 }], ['eyeR', { s: 1.6 }], ['mouth', { s: 1.5 }], 'FACES', ['browL', { s: 1.4 }], ['browR', { s: 1.4 }], 'scarf', 'hairF', ['ear', { s: 1.1 }], 'armL', 'bandL', ['handL', { s: 1.1 }]],
  bones: { kt: ['hip', 310, 770], kt2: ['kt', 290, 900], s1: ['head', 205, 165], s2: ['s1', 150, 160], s3: ['s1', 190, 220] },
  skin: {
    neck: mix('torso', 'head', (x, y) => (330 - y) / 50), torso: mix('torso', 'hip', (x, y) => (y - 640) / 70), sash: 'hip', knot: (x, y) => { const a = cl((y - 780) / 50), b = cl((y - 900) / 120); return [['hip', 1 - a], ['kt', a * (1 - b)], ['kt2', a * b]].filter(q => q[1] > .01); }, ear: 'head', hairF: 'head',
    scarf: (x, y) => { const a = cl((215 - x) / 40), b = y < 190 ? 's2' : 's3'; return [['head', 1 - a], [b, a]].filter(q => q[1] > .01); },
    armL: mix('shL', 'elL', (x, y) => (y - 620) / 120), bandL: 'elL', handL: 'haL', armR: mix('shR', 'elR', x => (x - 640) / 90), bandR: 'elR', fistR: 'elR',
  },
  spring: { kt: SW(.14, .15, .015), kt2: SW(.2, .1, .03), s1: SW(.1, .05, .01), s2: SW(.24, .15, .04), s3: SW(.24, .15, .04) },
  K: .00114, H: 1500, W: 960, VIEW: [-600, -600, 1820, 1780], sweat: faces({ ...at, L: [383, 170, 31, 23, 0], R: [530, 108, 10, 10, 0] }).sweat,
  acts(X) {
    const { anim, u, clock, S1, w, p, f, G, H, hand } = X, run = /walk|run/.test(anim);
    p.swing = run ? Math.sin(clock * (anim === 'run' ? 12 : 8) - .6) * .16 : anim === 'cheer' ? S1(8, -.6) * .2 : S1(1.3, -.5) * .02;
    if (anim === 'attack') { // 掄起寶箱往前砸
      const k = seg(u, 0, 0, .32, -1, .48, 1, .72, .86, 1, 0), q = (k + 1) / 2; hand('B', L(.82, 1.06, q), L(-.8, .02, q), 'grip', { s: 1 }); hand('A', L(.4, -.4, q), .5, 'fist'); p.swing = L(-.5, -.5, q) + L(.9, 0, q); w('torso.r', k * .12); w('hip.x', k * 26); w('hip.y', 16); G.R[0] += 60 * q; f.mouth = u > .25 && u < .6 ? 'shout' : 'grit'; f.browA = .1; return 1; }
    if (anim === 'cheer') { const q = Math.abs(S1(8)); w('hip.y', -q * 22); G.L[1] -= q * 20; G.R[1] -= q * 20; hand('A', -.62, -.72 + q * .06, 'fist', { s: -1 }); f.eyes = 'happy'; f.mouth = 'shout'; f.brow = -5; w('head.r', -.05); return 1; }
    void H; return 0;
  },
});
export const { PARTS, BONES, SKIN, SPRING, pose, show, HIDE, WARP, K, FOOT, H, W, VIEW } = M, BLEND = { ...B0 };
