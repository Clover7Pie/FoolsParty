// 村民3（白鬍子、吊帶褲、拿鋤頭的老農夫）：關節和會晃的地方。外形在 story-villager3-art.js（照他自己的立繪）
// 鋤頭握在遠的那隻手，平常直直立在地上；手高低變了，鋤頭就在手裡滑，尾端留在地上
import { D } from './story-villager3-art.js';
import { faces, parts, poser, shower, rig, mixS, SW, ss, palmFist, backFist, palmBox, aimHand, chop, rollSleeve, handAt, bareFore, BLEND } from './story-ink.js';
const S = 1.25, F = faces({ L: [484, 200, 30, 17, -.05], R: [567, 180, 12, 13, .1], M: [560, 284, 26, 17, -.1], lash: '#2b1f1c', lid: '#d08f66' }), SK = { m: '#f7c09a', l: '#ffd9b8', d: '#dd9672', k: '#4a2c24' }, HL = [288, 726, .88];
const legL = [[420, 780], [330, 1040], [260, 1430]], legR = [[580, 780], [590, 1050], [590, 1430]], armL = [[322, 440], [168, 580], [285, 722]], armR = [[634, 450], [700, 590], [748, 440]], dir = (a, b) => Math.atan2(b[1] - a[1], b[0] - a[0]);
const SC = { m: '#f0dac1', l: '#fdeeda', d: '#cfae95', x: '#9c7663', k: '#4a3029' }, SL = rollSleeve({ sh: armL[0], el: armL[1], dir: dir(armL[1], armL[2]), w0: 74, w1: 68, len: 66, half: 68, C: SC }), SR = rollSleeve({ sh: [610, 436], el: armR[1], dir: dir(armR[1], armR[2]), w0: 56, w1: 56, len: 58, half: 60, C: SC });
const leg = s => (x, y) => { const a = ss((y - 750) / 170), b = ss((y - 990) / 110); return [['hip', 1 - a], ['th' + s, a * (1 - b)], ['kn' + s, a * b]].filter(q => q[1] > .01); };
export const PARTS = parts(D, [
  ['foreR', { s: 1.05 }], ['upR'], ['tubeR', SR.tube], ['cuffR', SR.cuff], ['hoe', { s: 1.05 }], ['handR', { s: 1.15 }],
  ['pantsW', { use: 'pantsR' }], ['bootW', { use: 'bootR' }], ['bootR'], ['pantsR'], ['bootL'], ['pantsL'], ['hairB'], ['neck', { s: 1.05 }], ['shirt'], ['belt'], ['bib', { s: 1.1 }],
  ['handL', { s: 1.1 }], ['palmL', { box: palmBox(...HL, 1.05), draw: palmFist(...HL, 1.05, SK), s: 1.1 }], ['backL', { box: palmBox(...HL, 1.05), draw: backFist(...HL, 1.05, SK), s: 1.1 }], ['foreL', { s: 1.05 }], ['armL', bareFore({ el: armL[1], wr: [288, 726], w0: 56, w1: 33, C: SK })], ['upL'], ['tubeL', SL.tube], ['cuffL', SL.cuff],
  ['ear', { s: 1.1 }], ['face', { s: S }], ['eyeL', { s: 1.5 }], ['eyeR', { s: 1.5 }], ['mouth', { s: 1.4 }], ['FACES'], ['stache', { s: 1.2 }], ['browL', { s: 1.4 }], ['browR', { s: 1.4 }], ['hairF', { s: 1.1 }],
], F);
export const K = .00108, FOOT = [450, 1510], H = 1490, W = 760, VIEW = [-600, -640, 1720, 1700];
const HIP = [510, 760], TOR = [510, 710];
export const { BONES, SKIN, SPRING } = rig({
  foot: FOOT, hip: HIP, torso: TOR, head: [460, 350], legL, legR, armL, armR, eyes: [[484, 194], [567, 174], [462, 145], [560, 130], [560, 285]], neckY: 385, hand: armR[2], weapon: armR[2], wpn: 'none',
  bones: { hairl: ['head', 330, 170], hairt: ['head', 480, 85], hairr: ['head', 565, 105], hb: ['head', 370, 285], st: ['head', 575, 225] },
  skin: { hoe: 'weapon', shirt: 'torso', bib: mixS('torso', 'hip', (x, y) => (y - 640) / 60), belt: 'hip', ear: 'head', stache: mixS('head', 'st', (x, y) => Math.abs(x - 575) / 90), hairB: mixS('head', 'hb', (x, y) => (370 - x) / 90), upL: 'shL', upR: 'shR', foreL: 'elL', foreR: 'elR', handL: 'elL', handR: 'hand', armL: 'elL', pantsL: leg('L'), pantsR: leg('R'), pantsW: leg('W'),
    hairF: (x, y) => { const r = ss((x - 545) / 40), l = ss((360 - x) / 110) * (1 - r), t = ss((85 - y) / 50) * (1 - l) * (1 - r); return [['hairl', l], ['hairr', r], ['hairt', t], ['head', Math.max(0, 1 - l - r - t)]].filter(a => a[1] > .01); } },
  spring: { hairl: SW(.12, .08), hairt: SW(.14, .06), hairr: SW(.14, .08), hb: SW(.14, .1), st: SW(.07, .08) },
});
const at = handAt(HIP, TOR, armR), aim = aimHand(-Math.PI / 2, {}, -1.6, 1.6), R = { legL, legR, armL, armR, carry: 1, armRk: .45, downK: 1, shot: chop(), wAt: armR[2], wristL: .1, sit: 300, stride: .9, lie: -290, after: (p, f, anim) => { if (anim === 'attack') aim(p, f, anim); else if (!/down|prone|fall/.test(anim)) { const d = at(p)[1]; p['weapon.y'] = Math.max(-900, Math.min(24, -d)); } else { const k = Math.max(0, Math.min(1, (p['root.r'] || 0) / -1.44)); p['shL.r'] = (1.62 - 2.403) * k; p['elL.r'] = (1.5 - .88) * k - p['shL.r']; } /* 昏倒：手順著身體 */ f.outL = Math.abs(p['elL.r'] || 0) + Math.abs(p['shL.r'] || 0) > .2; f.outR = Math.abs(p['elR.r'] || 0) > .25; } }, P = poser(R), base = shower({ palm: ['handL', 'palmL', 'backL'] });
export const pose = (p, f, A) => { R.armRk = /cheer|cast|sing/.test(A.anim) ? .8 : A.anim === 'attack' ? 1 : .45; P(p, f, A); };
export const show = (f, A) => { const h = base(f, A); h.tubeL = h.cuffL = f.outL ? 0 : 1; h.upL = f.outL ? 1 : 0; { const b = h.handL; h.foreL = b; h.armL = b ? 0 : 1; } h.tubeR = h.cuffR = f.outR ? 0 : 1; h.upR = f.outR ? 1 : 0; return h; }; export { BLEND };
