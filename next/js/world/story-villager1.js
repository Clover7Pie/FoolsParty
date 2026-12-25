// 村民1（叼著麥子的年輕人）：關節和會晃的地方。外形在 story-villager1-art.js（照他自己的立繪）。
// 遠的那隻手：攤開的手心照原圖（往前、舉高、垂下來都看得到手心，拇指在靠臉／靠前那側）；跑步、用力的時候換成握拳
import { D } from './story-villager1-art.js';
import { faces, parts, poser, shower, rig, mixS, SW, ss, palmFist, backFist, palmBox, gripBack, gripFront, gripBox, BLEND } from './story-ink.js';
const S = 1.25, F = faces({ L: [500, 224, 46, 28, .02], R: [589, 222, 15, 24, .06], M: [562, 293, 36, 22, .12], lash: '#2b1f1c', lid: '#cd8a5e' }), SK = { m: '#fbc79e', l: '#ffdfba', d: '#e2a074', k: '#4a2a22' }, HL = [354, 758, .42], GR = [772, 566, -.42], GK = .82, SH = -1.42;
// 袖口後面的布：手肘轉開以後，補上原圖被前臂擋住的那塊
const cap = (P, edge, D2, L2) => b => { b.sh(P, '#f8dcc1', 1, 0).sh(D2, '#e2b896', .8, 0).ln(edge, 5, '#3f2a20', { free: true, taper: 0 }).ln(L2, 3, '#a87a5c', { free: true, taper: 2 }); };
export const PARTS = parts(D, [
  ['pantsW', { use: 'pantsR' }], ['bootW', { use: 'bootR' }], ['pantsL'], ['bootL'], ['pantsR'], ['bootR'], ['hairB'],
  ['gripB', { box: gripBox(...GR, GK), draw: gripBack(...GR, GK, SK, { shaft: SH }), s: 1.1 }], ['gripR', { box: gripBox(...GR, GK), draw: gripFront(...GR, GK, SK, { shaft: SH }), s: 1.1 }], ['handR', { s: 1.15 }], ['foreR', { s: 1.1 }], ['upR'], ['capR', { box: [660, 566, 766, 712], draw: cap('674,602 694,578 724,580 746,606 752,642 738,678 712,700 688,690 672,652', '716,579 740,598 752,632 744,668 724,692 704,701', '732,590 754,622 746,672 712,702 700,692 730,662 738,624', ['690,600 716,622 720,656 704,684', '708,588 736,616']) }],
  ['neck', { s: 1.1 }], ['shirt'], ['tails'], ['flapL'], ['flapR'], ['belt'], ['vestR'], ['vestL'], ['pouch'], ['collar'], ['tailB'], ['scarf'],
  ['handL', { s: 1.15 }], ['palmL', { box: palmBox(...HL, .9), draw: palmFist(...HL, .9, SK), s: 1.1 }], ['backL', { box: palmBox(...HL, .9), draw: backFist(...HL, .9, SK), s: 1.1 }], ['foreL', { s: 1.1 }], ['upL'], ['capL', { box: [214, 604, 332, 716], draw: cap('224,664 238,634 264,614 300,614 320,640 317,670 300,692 268,704 238,700', '319,636 318,668 302,692 270,704 236,700', '320,640 322,676 296,700 240,704 240,692 288,684 306,662', ['244,650 270,672 304,664', '236,678 262,690']) }], ['trimL'],
  ['face', { s: S }], ['blushL', { s: S }], ['eyeL', { s: 1.5 }], ['eyeR', { s: 1.5 }], ['mouth', { s: 1.4 }], ['FACES'], ['straw', { s: 1.2 }], ['browL', { s: 1.4 }], ['browR', { s: 1.4 }], ['ear', { s: 1.1 }], ['hairF', { s: 1.1 }],
], F);
export const K = .00112, FOOT = [490, 1510], H = 1480, W = 760, VIEW = [-560, -560, 1640, 1640];
const legL = [[430, 900], [370, 1130], [320, 1440]], legR = [[600, 900], [600, 1130], [610, 1440]], armL = [[400, 505], [268, 648], [354, 758]], armR = [[606, 520], [688, 634], [784, 560]];
export const { BONES, SKIN, SPRING } = rig({
  foot: FOOT, hip: [540, 780], torso: [540, 740], head: [480, 365], legL, legR, armL, armR, eyes: [[500, 224], [589, 222], [514, 162], [588, 171], [562, 293]], neckY: 430, hand: armR[2], weapon: armR[2], wpn: 'none',
  bones: { hairl: ['head', 350, 210], hairt: ['head', 500, 70], hairr: ['head', 600, 150], tl: ['torso', 405, 400], straw: ['head', 590, 299], pouch: ['hip', 380, 815], fl: ['hip', 480, 800], fr: ['hip', 625, 800] },
  skin: { shirt: 'torso', vestL: 'torso', vestR: 'torso', trimL: 'torso', collar: 'torso', scarf: 'torso', hairB: 'head', tailB: mixS('torso', 'tl', (x, y) => (395 - x) / 90), straw: 'straw', pouch: 'pouch', tails: mixS('hip', 'fl', (x, y) => (y - 810) / 160), flapL: mixS('hip', 'fl', (x, y) => (y - 800) / 110), flapR: mixS('hip', 'fr', (x, y) => (y - 800) / 110), upL: 'shL', upR: 'shR', capL: 'shL', capR: 'shR', foreL: 'elL', foreR: 'elR', handL: 'elL', handR: 'hand', gripR: 'hand', gripB: 'hand',
    hairF: (x, y) => { const l = ss((370 - x) / 110), r = ss((x - 610) / 45), t = ss((70 - y) / 50) * (1 - l) * (1 - r); return [['hairl', l], ['hairr', r], ['hairt', t], ['head', Math.max(0, 1 - l - r - t)]].filter(a => a[1] > .01); } },
  spring: { hairl: SW(.12, .08), hairt: SW(.16, .06), hairr: SW(.14, .08), tl: { w: 10, z: .24, g: .3, v: .00022, max: .5, wind: .04 }, straw: SW(.16, .1, .012), pouch: { w: 12, z: .25, g: .6, v: .00012, max: .18 }, fl: SW(.1, .3, .006), fr: SW(.1, .3, .006) },
});
const FIST = { walk: 1, run: 1, attack: 1, guard: 1, pull: 1, hurt: 1, sit: 1, rest: 1, kneel: 1, shoot: 1 };
const HAND = { cheer: -.7, happy: -.6, cast: -.5, sing: -.5, panic: -.5, jump: -.5, fly: -.5, shock: -.4, point: -.5, give: -.35 }; // 攤開的手跟前臂差多少
const after = (p, f, anim) => { f.fist = FIST[anim] ? 1 : 0; p['hand.r'] = f.fist ? .05 : HAND[anim] || 0; f.capL = Math.abs(p['elL.r'] || 0) > .9; f.capR = Math.abs(p['elR.r'] || 0) > .45; };
// 徒手：往後收拳，再往前打
const punch = ({ f, w, t, seg, armL, armR, foot, p }) => { const u = Math.min(1, t / 1.1); armR(seg(u, 0, 1.2, .28, 2.4, .46, .1, .7, .16, 1, 1.2), seg(u, 0, -.6, .28, -.3, .46, .0, .7, .04, 1, -.6)); armL(2.1, 1.0, seg(u, 0, 0, .3, 1, .8, 1, 1, .2)); w('torso.r', seg(u, 0, 0, .28, -.1, .46, .16, .75, .14, 1, 0)); w('hip.x', seg(u, 0, 0, .28, -20, .46, 44, .75, 42, 1, 0)); w('hip.y', 24); foot.R[0] = seg(u, 0, 20, .28, 10, .46, 84, 1, 40); foot.L[0] = -30; f.brow = 3; f.browA = .1; f.mouth = u > .25 && u < .8 ? 'shout' : 'rest'; p.spread = .05; };
const P = poser({ legL, legR, armL, armR, carry: 1, shot: punch, wAt: armR[2], wristL: .1, sit: 320, after }), base = shower({ palm: ['handL', 'palmL', 'backL'] });
export const pose = (p, f, A) => P(p, f, A.anim === 'give' ? { ...A, anim: 'point', t: A.u < .5 ? A.u * .4 : Math.max(0, 1 - A.u) * .4 } : A); // 遞東西：用攤開手心的那隻手
export const show = (f, A) => { const h = base(f, A); h.handR = f.fist ? 1 : 0; h.capL = f.capL ? 0 : 1; h.capR = f.capR ? 0 : 1; h.gripR = h.gripB = f.fist ? 0 : 1; h.straw = f.mouth === 'shout' || f.mouth === 'faint' ? 1 : 0; return h; }; export { BLEND };
