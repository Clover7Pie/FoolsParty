// 紅髮流氓（龐克頭、短刀）：關節和會晃的地方。外形在 story-thug1-art.js（照他自己的立繪）。
// 握刀的手和刀照原圖連在一起畫（四根手指在我們這一側、拇指在靠臉那側），整隻手跟著手腕轉
import { D } from './story-thug1-art.js';
import { faces, parts, poser, shower, rig, mixS, SW, ss, palmFist, backFist, palmBox, rollSleeve, BLEND } from './story-ink.js';
const S = 1.25, F = faces({ L: [536, 246, 46, 22, .17], R: [624, 257, 16, 17, -.05], M: [594, 322, 38, 28, .17], lash: '#2b1f24', lid: '#d08a5c' }), SK = { m: '#f6c598', l: '#ffdcb4', d: '#de9a6c', k: '#4f2a23' }, GL = { m: '#5c474b', l: '#74595c', d: '#423236', k: '#2f2023' }, HL = [374, 766, .4];
const legL = [[430, 880], [350, 1120], [315, 1440]], legR = [[600, 890], [600, 1130], [620, 1440]], armL = [[398, 514], [236, 628], [374, 766]], armR = [[624, 548], [664, 698], [748, 600]];
const BLADE = -1.44;
const CS = { ...SK, x: '#cf8357' }, CG = { ...GL, x: '#3a2a2c' }, AL = rollSleeve({ sh: armL[0], el: armL[1], dir: .785, w0: 52, w1: 46, off: 44, len: 154, half: 50, half2: 37, C: CS, C2: CG, buckle: '#8d6050' }), AR = rollSleeve({ sh: armR[0], el: armR[1], dir: -.862, w0: 42, w1: 38, off: 40, len: 88, half: 42, half2: 36, C: CS, C2: CG, buckle: '#8d6050' }); // 手臂轉開時的上臂和護腕
export const PARTS = parts(D, [
  ['hairB', { s: 1.1 }], ['coatB'], ['pantsW', { use: 'pantsR' }], ['bootW', { use: 'bootR' }], ['pantsL'], ['bootL'], ['pantsR'], ['bootR'], ['sash'], ['upR'], ['foreR'], ['tubeR', AR.tube], ['cuffR', AR.cuff], ['handR', { s: 1.15 }], ['neck', { s: 1.1 }], ['torso'], ['belt'], ['coatR'], ['pouch'], ['coatL'],
  ['upL'], ['tubeL', AL.tube], ['handL', { s: 1.15 }], ['palmL', { box: palmBox(...HL, .94), draw: palmFist(...HL, .94, SK, { G: GL }), s: 1.1 }], ['backL', { box: palmBox(...HL, .94), draw: backFist(...HL, .94, SK, { G: GL }), s: 1.1 }], ['foreL', { s: 1.1 }], ['cuffL', AL.cuff], ['frL'],
  ['face', { s: S }], ['ear', { s: 1.1 }], ['blushL', { s: S }], ['eyeL', { s: 1.5 }], ['eyeR', { s: 1.5 }], ['mouth', { s: 1.4 }], ['FACES'], ['browL', { s: 1.4 }], ['browR', { s: 1.4 }], ['hairF', { s: 1.1 }],
], F);
export const K = .00114, FOOT = [500, 1510], H = 1490, W = 760, VIEW = [-560, -560, 1640, 1640];
export const { BONES, SKIN, SPRING } = rig({
  foot: FOOT, hip: [540, 790], torso: [540, 750], head: [500, 385], legL, legR, armL, armR, eyes: [[536, 246], [624, 257], [550, 212], [622, 230], [594, 322]], neckY: 450, hand: armR[2], weapon: armR[2], wpn: 'knife',
  bones: { hairl: ['head', 390, 220], hairt: ['head', 500, 140], hairr: ['head', 620, 150], sash: ['hip', 640, 840], sash2: ['sash', 690, 980], pouch: ['hip', 400, 865] },
  skin: { coatB: 'torso', frL: 'torso', coatL: mixS('torso', 'hip', (x, y) => (y - 690) / 90), coatR: mixS('torso', 'hip', (x, y) => (y - 690) / 90), handR: 'hand', upL: 'shL', upR: 'shR', foreL: 'elL', foreR: 'elR', handL: 'elL', pouch: 'pouch', sash: (x, y) => { const a = ss((y - 850) / 90), b = ss((y - 960) / 110); return [['hip', 1 - a], ['sash', a * (1 - b)], ['sash2', a * b]].filter(q => q[1] > .01); },
    hairB: (x, y) => { const l = ss((430 - x) / 130), r = ss((x - 600) / 50), t = ss((150 - y) / 110) * (1 - l) * (1 - r); return [['hairl', l], ['hairr', r], ['hairt', t], ['head', Math.max(0, 1 - l - r - t)]].filter(a => a[1] > .01); } },
  spring: { hairl: SW(.12, .08), hairt: SW(.1, .04), hairr: SW(.14, .08), sash: { w: 9.5, z: .26, g: .4, v: .00018, max: .4, wind: .02 }, sash2: { w: 9, z: .24, g: .2, v: .0002, max: .45, wind: .03 }, pouch: { w: 12, z: .25, g: .6, v: .00012, max: .18 } },
});
// 每個動作刀尖要指哪（-1.57 朝上、0 朝前）；手腕最多轉一點點，刀跟前臂的角度才自然
const AIM = { walk: -.75, run: -.5, panic: -.9, guard: -.75, cheer: -1.75, happy: -1.6, cast: -1.5, sing: -1.5, jump: -1.4, fly: -1.4, point: -.25, shoot: -.25, give: -1.44, hurt: -1.3, shock: -1.2, pull: -.6, sit: -.5, rest: -.3, kneel: -.3, down: 1.5, prone: 1.5, fall: 1.5 };
const after = (p, f, anim) => { const arm = (p['hip.r'] || 0) + (p['torso.r'] || 0) + (p['shR.r'] || 0) + (p['elR.r'] || 0), w = f.aim ?? AIM[anim]; p['hand.r'] = w === undefined ? 0 : Math.max(-.5, Math.min(.62, w - BLADE - arm)); };
// 短刀：手肘往後拉，再往前刺，刀尖停在前面
const stab = ({ f, w, t, seg, armL, armR, foot, p }) => { const u = Math.min(1, t / 1.1); armR(seg(u, 0, 1.2, .28, 2.3, .46, .22, .7, .3, 1, 1.2), seg(u, 0, -.6, .28, -.25, .46, .02, .7, .06, 1, -.6)); f.aim = seg(u, 0, -1, .28, -.5, .46, -.06, .7, -.04, 1, -1); armL(2.1, 1.7, seg(u, 0, 0, .3, 1, .8, 1, 1, .2)); w('torso.r', seg(u, 0, 0, .28, -.1, .46, .16, .75, .14, 1, 0)); w('hip.x', seg(u, 0, 0, .28, -20, .46, 46, .75, 44, 1, 0)); w('hip.y', 26); foot.R[0] = seg(u, 0, 20, .28, 10, .46, 90, 1, 40); foot.L[0] = -34; f.brow = 3; f.browA = .08; f.mouth = u > .25 && u < .8 ? 'shout' : 'rest'; p.spread = .05; };
const P = poser({ legL, legR, armL, armR, carry: 1, shot: stab, wAt: armR[2], wristL: .1, sit: 320, after });
export const pose = (p, f, A) => { f.aim = undefined; P(p, f, A); f.outL = Math.abs(p['elL.r'] || 0) > .12; f.outR = Math.abs(p['elR.r'] || 0) > .12; };
const base = shower({ palm: ['handL', 'palmL', 'backL'] });
export const show = (f, A) => { const h = base(f, A); h.tubeL = h.cuffL = f.outL ? 0 : 1; h.upL = h.foreL = f.outL ? 1 : 0; h.tubeR = h.cuffR = f.outR ? 0 : 1; h.upR = h.foreR = f.outR ? 1 : 0; return h; }; export { BLEND };
