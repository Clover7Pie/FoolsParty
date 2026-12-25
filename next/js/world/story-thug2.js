// 蒙面流氓（灰兜帽、紅面巾、大木棍）：關節和會晃的地方。外形在 story-thug2-art.js（照他自己的立繪）。嘴巴被面巾蓋住，只有眼睛和眉毛會動
import { D } from './story-thug2-art.js';
import { faces, parts, poser, shower, rig, mixS, SW, ss, palmFist, palmBox, aimHand, chop, rollSleeve, FACE_ALT, BLEND } from './story-ink.js';
const S = 1.25, F = faces({ L: [564, 203, 38, 17, .2], R: [627, 211, 12, 12, 0], M: [600, 300, 20, 14, 0], lash: '#2a2024', lid: '#c9815a' }), SK = { m: '#fbc098', l: '#ffd8b4', d: '#dd8f68', k: '#4a2720' }, GL = { m: '#5e4843', l: '#77605a', d: '#43332f', k: '#2c1f1e' }, HL = [204, 792, 1.6];
const legL = [[420, 900], [370, 1140], [310, 1440]], legR = [[620, 900], [650, 1150], [690, 1440]], armL = [[322, 478], [215, 640], [204, 788]], armR = [[694, 520], [722, 704], [814, 690]], BASE = -1.384;
const AR = rollSleeve({ sh: armR[0], el: armR[1], dir: -.115, w0: 44, w1: 40, off: 14, len: 88, half: 50, half2: 42, band: 3, C: { ...SK, x: '#c4714c' }, C2: { ...GL, x: '#3a2a28' } }); // 手臂伸直時的上臂和護腕
const AL = rollSleeve({ sh: armL[0], el: armL[1], dir: 1.65, w0: 78, w1: 66, len: 90, half: 60, C: { ...SK, x: '#c4714c' } }); // 舉手時的上臂
export const PARTS = parts(D, [
  ['tailB'], ['pantsW', { use: 'pantsR' }], ['bootW', { use: 'bootR' }], ['pantsL'], ['bootL'], ['pantsR'], ['bootR'], ['shirtS'], ['tailR'], ['tailL'], ['upR'], ['foreR'], ['tubeR', AR.tube], ['cuffR', AR.cuff], ['handR', { s: 1.1 }], ['hoodB'], ['torso'], ['belt'], ['coatR'], ['knot'],
  ['face', { s: S }], ['eyeL', { s: 1.5 }], ['eyeR', { s: 1.5 }], ['FACES'], ['browL', { s: 1.4 }], ['browR', { s: 1.4 }], ['mask', { s: 1.1 }], ['hoodF', { s: 1.05 }], ['scarf'], ['coatL'], ['pouch'],
  ['upL'], ['tubeL', AL.tube], ['handL', { s: 1.1 }], ['palmL', { box: palmBox(...HL, 1.12), draw: palmFist(...HL, 1.12, SK, { G: GL }), s: 1.1 }], ['foreL', { s: 1.05 }], ['frL'],
], F, { noMouth: 1 });
export const K = .00122, FOOT = [500, 1510], H = 1500, W = 860, VIEW = [-600, -600, 1720, 1660];
export const { BONES, SKIN, SPRING } = rig({
  foot: FOOT, hip: [560, 800], torso: [560, 760], head: [530, 340], legL, legR, armL, armR, eyes: [[564, 203], [627, 211], [584, 180], [630, 188], [600, 300]], neckY: 420, hand: armR[2], weapon: armR[2], wpn: 'none',
  bones: { hoodb: ['head', 420, 240], hoodt: ['head', 500, 90], knot: ['torso', 380, 320], tl: ['hip', 430, 840], tl2: ['tl', 330, 1000], tr: ['hip', 680, 840], tr2: ['tr', 740, 1010], pouch: ['hip', 410, 745] },
  skin: { hoodB: 'head', mask: 'head', scarf: 'torso', knot: mixS('torso', 'knot', (x, y) => (370 - x) / 60), torso: 'torso', shirtS: 'hip', coatL: mixS('torso', 'hip', (x, y) => (y - 660) / 90), coatR: mixS('torso', 'hip', (x, y) => (y - 640) / 100), frL: 'torso', upL: 'shL', upR: 'shR', foreL: 'elL', palmL: 'elL', handL: 'elL', foreR: 'elR', handR: 'hand', pouch: 'pouch', tailB: 'hip',
    tailL: (x, y) => { const a = ss((y - 850) / 110), b = ss((y - 990) / 110); return [['hip', 1 - a], ['tl', a * (1 - b)], ['tl2', a * b]].filter(q => q[1] > .01); }, tailR: (x, y) => { const a = ss((y - 850) / 110), b = ss((y - 1000) / 110); return [['hip', 1 - a], ['tr', a * (1 - b)], ['tr2', a * b]].filter(q => q[1] > .01); },
    hoodF: (x, y) => { const l = ss((400 - x) / 90), t = ss((110 - y) / 90) * (1 - l); return [['hoodb', l], ['hoodt', t], ['head', Math.max(0, 1 - l - t)]].filter(a => a[1] > .01); } },
  spring: { hoodb: SW(.05, .1), hoodt: SW(.05, .06), knot: SW(.3, .3, .03), tl: { w: 9, z: .28, g: .4, v: .00016, max: .35, wind: .014 }, tl2: { w: 8.5, z: .25, g: .2, v: .0002, max: .4, wind: .03 }, tr: { w: 9, z: .28, g: .4, v: .00016, max: .35, wind: .014 }, tr2: { w: 8.5, z: .25, g: .2, v: .0002, max: .4, wind: .03 }, pouch: { w: 12, z: .25, g: .6, v: .0001, max: .12 } },
});
const AIM = { walk: -1.25, run: -1.05, panic: -1.2, guard: -1.25, cheer: -1.8, happy: -1.6, cast: -1.7, sing: -1.7, jump: -1.6, fly: -1.6, point: -.6, shoot: -.6, give: -1.38, hurt: -1.35, shock: -1.4, pull: -1, sit: -1.1, rest: -1, kneel: -1, down: 1.5, prone: 1.5, fall: 1.5 };
const aim = aimHand(BASE, AIM), P = poser({ legL, legR, armL, armR, carry: 1, shot: chop(), wAt: armR[2], wristL: .1, sit: 300, lie: -300, after: (p, f, anim) => { aim(p, f, anim); f.outR = Math.abs(p['elR.r'] || 0) > .02; f.outL = Math.abs(p['elL.r'] || 0) + Math.abs(p['shL.r'] || 0) > .06; } });
export const pose = (p, f, A) => { f.aim = f.aimHi = undefined; P(p, f, A); };
const base = shower({ palm: ['handL', 'palmL'] });
export const show = (f, A) => { const h = base(f, A); for (const k of FACE_ALT) if (k[0] === 'm') delete h[k]; h.tubeL = f.outL ? 0 : 1; h.upL = f.outL ? 1 : 0; h.tubeR = h.cuffR = f.outR ? 0 : 1; h.upR = h.foreR = f.outR ? 1 : 0; return h; }; export { BLEND };
