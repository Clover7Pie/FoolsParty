// 村民2（紅頭巾、麻花辮、提著裙子）：關節和會晃的地方。外形在 story-villager2-art.js（照她自己的立繪）。
// 靠我們這側的手一直提著裙角不放，其他動作都用遠的那隻手（攤開的手心，照原圖）
import { D } from './story-villager2-art.js';
import { faces, parts, poser, shower, cloth, rig, mixS, SW, ss, BLEND } from './story-ink.js';
const S = 1.25, F = faces({ L: [516, 206, 40, 28, .04], R: [602, 196, 16, 24, .06], M: [576, 276, 30, 24, .08], lash: '#33241f', lid: '#d8916b' });
const legL = [[380, 1040], [340, 1240], [310, 1440]], legR = [[560, 1040], [555, 1240], [550, 1440]], armL = [[400, 440], [318, 610], [262, 790]], armR = [[640, 445], [738, 580], [822, 452]], dir = (a, b) => Math.atan2(b[1] - a[1], b[0] - a[0]);
// 手臂轉開時的蓬蓬袖：上面一團跟著上臂、束口後面一團跟著前臂，手怎麼舉都接得起來
const SC = { m: '#fae2c8', l: '#fff3e2', d: '#dcb797', x: '#a98063', k: '#4a2e24' }, puff = (o, a, P, D, Lt, G) => { const c = Math.cos(a), n = Math.sin(a), q = L => L.map(([u, v]) => `${(o[0] + c * u - n * v).toFixed(1)},${(o[1] + n * u + c * v).toFixed(1)}`).join(' '), X = q(P).split(' ').map(t => t.split(',').map(Number)), x = X.map(t => t[0]), y = X.map(t => t[1]); return { box: [Math.floor(Math.min(...x)) - 14, Math.floor(Math.min(...y)) - 14, Math.ceil(Math.max(...x)) + 14, Math.ceil(Math.max(...y)) + 14], s: 1.1, draw: b => { b.shape(q(P), SC.m, { ink: 4.8, inkC: SC.k }); for (const d of D) b.sh(q(d), SC.d, .75, .1); for (const l of Lt) b.sh(q(l), SC.l, .8, .1); b.ln(G.map(q), 3.4, SC.x, { free: true, taper: 3 }); } }; };
const PA = puff(armR[0], dir(armR[0], armR[1]), [[-26, -40], [0, -62], [44, -74], [92, -70], [128, -50], [146, -30], [150, 0], [146, 32], [126, 56], [88, 76], [40, 78], [-6, 62], [-28, 36], [-34, 0]], [[[20, 52], [70, 44], [130, 26], [140, 50], [90, 82], [30, 84]], [[92, -20], [128, -8], [96, 6]], [[84, 22], [124, 14], [92, 38]]], [[[14, -46], [56, -58], [84, -48], [50, -30]]], [[[146, -22], [112, -28], [84, -44]], [[148, 2], [112, 0], [80, -8]], [[144, 26], [112, 26], [82, 38]]]);
const PB = puff(armR[1], dir(armR[1], armR[2]), [[-46, -30], [-34, -56], [-8, -74], [22, -72], [44, -78], [68, -60], [74, -34], [70, 0], [76, 32], [68, 56], [44, 74], [18, 70], [-10, 76], [-38, 56], [-50, 24], [-54, -4]], [[[-40, 40], [0, 46], [70, 30], [76, 60], [20, 84], [-30, 74]], [[-10, -30], [26, -20], [-6, -10]], [[62, -44], [78, -30], [72, 10], [60, 0]]], [[[-14, -58], [24, -58], [44, -44], [4, -38]]], [[[70, -30], [44, -34], [24, -48]], [[70, 2], [42, 0], [16, 8]], [[70, 32], [46, 32], [26, 46]], [[-40, -20], [-20, -26], [-4, -42]]]);
export const PARTS = parts(D, [
  ['bootW', { use: 'bootR' }], ['bootL'], ['bootR'], ['bow'], ['skirt'], ['handR', { s: 1.15 }], ['foreR'], ['upR'], ['tubeR', PA], ['cuffR', PB], ['neck'], ['torso', { s: 1.05 }], ['apron'], ['foreL'], ['handL', { s: 1.15 }], ['upL'], ['kerB'],
  ['face', { s: S }], ['blushL', { s: S }], ['eyeL', { s: 1.5 }], ['eyeR', { s: 1.5 }], ['mouth', { s: 1.4 }], ['FACES'], ['browL', { s: 1.4 }], ['browR', { s: 1.4 }], ['ear', { s: 1.1 }], ['hairF', { s: 1.1 }], ['ker'], ['braid'],
], F);
export const K = .00108, FOOT = [450, 1510], H = 1500, W = 860, VIEW = [-560, -560, 1640, 1640];
export const { BONES, SKIN, SPRING } = rig({
  foot: FOOT, hip: [550, 680], torso: [550, 640], head: [500, 360], legL, legR, armL, armR, eyes: [[516, 206], [602, 196], [530, 142], [598, 142], [576, 276]], neckY: 390, hand: armR[2], weapon: armR[2], wpn: 'none',
  bones: { hairr: ['head', 620, 160], kb: ['head', 348, 252], b1: ['head', 430, 330], b2: ['b1', 455, 460], bow: ['hip', 470, 660] },
  skin: { ker: 'head', kerB: mixS('head', 'kb', (x, y) => (345 - x) / 60), hairF: mixS('head', 'hairr', (x, y) => Math.min((x - 610) / 45, (y - 110) / 60)), braid: (x, y) => { const a = ss((y - 330) / 90), b = ss((y - 450) / 110); return [['head', 1 - a], ['b1', a * (1 - b)], ['b2', a * b]].filter(q => q[1] > .01); },
    skirt: 'skirt', apron: mixS('hip', 'skirt', (x, y) => (y - 680) / 80), bow: mixS('hip', 'bow', (x, y) => (460 - x) / 70), torso: 'torso', upL: 'shL', upR: 'shR', foreL: 'elL', foreR: 'elR', handL: 'elL', handR: 'hand', bootL: { b: ['thL', 'knL', 'ftL'], end: [310, 1512], k: .9 }, bootR: { b: ['thR', 'knR', 'ftR'], end: [600, 1512], k: .9 }, bootW: { b: ['thW', 'knW', 'ftW'], end: [600, 1512], k: .9 } },
  spring: { hairr: SW(.14, .08), kb: SW(.22, .2, .02), b1: { w: 10, z: .28, g: .5, v: .00014, max: .16 }, b2: { w: 9.5, z: .26, g: .4, v: .00018, max: .26, wind: .006 }, bow: SW(.14, .3, .01), skirt: { w: 9.5, z: .3, g: .5, v: .00012, max: .2, wind: .005, shear: 1 } },
});
const sk = cloth(690, 1340, 560); export const WARP = { skirt: sk, apron: sk };
const HAND = { cheer: -.45, happy: -.35, cast: -.35, sing: -.35, panic: -.2, jump: -.3, fly: -.3, shock: -.2, point: .1, give: .1 };
const after = (p, f, anim) => { p['hand.r'] = /down|fall|prone/.test(anim) ? .2 : HAND[anim] || 0; p['elL.r'] = 0; p['shL.r'] = -.43 * (p['torso.r'] || 0); /* 身體往前傾的時候，手還是留在裙角上 */ f.outR = Math.abs(p['elR.r'] || 0) + Math.abs(p['shR.r'] || 0) > .14; };
const P = poser({ legL, legR, armL, armR, carry: 1, level: 0, armLk: .03, armRk: .85, wristL: 0, hipCheer: 1, sit: 320, squash: .24, spread: .26, stride: .7, after });
export const pose = (p, f, A) => P(p, f, A.anim === 'give' ? { ...A, anim: 'point', t: A.u < .5 ? A.u * .4 : Math.max(0, 1 - A.u) * .4 } : A);
const base = shower({ dress: 1, L: ['bootL'], W: ['bootW'] });
export const show = (f, A) => { const h = base(f, A); h.tubeR = h.cuffR = f.outR ? 0 : 1; h.upR = f.outR ? 1 : 0; return h; }; export { BLEND };
