// 長老（駝背、長鬍子、拿彎頭拐杖）：關節和會晃的地方。外形在 story-elder-art.js（照他自己的立繪）
// 拐杖握在遠的那隻手，平常直直撐在地上；手高低變了，拐杖就在手裡滑，尾端留在地上。舉手的時候才整支舉起來
import { D } from './story-elder-art.js';
import { faces, parts, poser, shower, cloth, rig, mixS, SW, ss, handAt, BLEND } from './story-ink.js';
const S = 1.25, F = faces({ L: [583, 212, 27, 15, -.1], R: [654, 190, 12, 11, .1], M: [626, 280, 22, 13, -.2], lash: '#2b1f1c', lid: '#d99a72' });
const legL = [[330, 880], [310, 1160], [290, 1440]], legR = [[560, 880], [570, 1160], [580, 1440]], armL = [[310, 430], [215, 650], [300, 800]], armR = [[612, 530], [660, 650], [815, 470]], HIP = [470, 720], TOR = [470, 660];
export const PARTS = parts(D, [
  ['bootW', { use: 'bootR' }], ['bootL'], ['bootR'], ['gown'], ['robe'], ['inR'], ['foreR', { s: 1.05 }], ['upR'], ['staff'], ['handR', { s: 1.15 }], ['neck', { s: 1.05 }], ['torso'], ['belt'], ['hood'], ['inL'], ['handL', { s: 1.15 }], ['upL'], ['hairB'],
  ['ear', { s: 1.1 }], ['face', { s: S }], ['eyeL', { s: 1.5 }], ['eyeR', { s: 1.5 }], ['mouth', { s: 1.4 }], ['FACES'], ['beard', { s: 1.15 }], ['browL', { s: 1.4 }], ['browR', { s: 1.4 }],
], F);
export const K = .00104, FOOT = [450, 1510], H = 1455, W = 800, VIEW = [-560, -640, 1720, 1700];
export const { BONES, SKIN, SPRING } = rig({
  foot: FOOT, hip: HIP, torso: TOR, head: [500, 320], legL, legR, armL, armR, eyes: [[583, 212], [654, 190], [550, 160], [665, 145], [626, 280]], neckY: 360, hand: [815, 470], weapon: [815, 470], wpn: 'none',
  bones: { hb: ['head', 440, 190], bd1: ['head', 620, 330], bd2: ['bd1', 620, 440], t1: ['hip', 545, 670], t2: ['t1', 555, 860] },
  skin: { gown: 'skirt', robe: mixS('hip', 'skirt', (x, y) => (y - 640) / 90), torso: 'torso', hood: 'torso', ear: 'head', hairB: mixS('head', 'hb', (x, y) => (440 - x) / 100), belt: (x, y) => { const a = ss((y - 680) / 90), b = ss((y - 830) / 110); return [['hip', 1 - a], ['t1', a * (1 - b)], ['t2', a * b]].filter(q => q[1] > .01); },
    beard: (x, y) => { const a = ss((y - 330) / 90), b = ss((y - 440) / 90); return [['head', 1 - a], ['bd1', a * (1 - b)], ['bd2', a * b]].filter(q => q[1] > .01); },
    upL: mixS('shL', 'elL', (x, y) => (y - 610) / 130), inL: 'elL', handL: 'elL', upR: mixS('shR', 'elR', (x, y) => (x - 590) / 60), inR: 'elR', foreR: 'elR', handR: 'hand', staff: 'weapon', bootL: { b: ['thL', 'knL', 'ftL'], end: [290, 1512], k: .9 }, bootR: { b: ['thR', 'knR', 'ftR'], end: [580, 1512], k: .9 }, bootW: { b: ['thW', 'knW', 'ftW'], end: [580, 1512], k: .9 } },
  spring: { hb: SW(.14, .1, .012), bd1: SW(.1, .2, .008), bd2: { w: 9.5, z: .26, g: .4, v: .00018, max: .26, wind: .012 }, t1: SW(.12, .3, .008), t2: { w: 9, z: .26, g: .3, v: .0002, max: .3, wind: .018 }, skirt: { w: 9.5, z: .3, g: .5, v: .00012, max: .22, wind: .006, shear: 1 } },
});
const sk = cloth(700, 1400, 420); export const WARP = { robe: sk, gown: sk };
const at = handAt(HIP, TOR, armR), UP = /cast|sing|cheer|happy/, after = (p, f, anim) => { if (!/down|prone|fall/.test(anim)) { const d = at(p)[1]; p['weapon.y'] = Math.max(-900, Math.min(UP.test(anim) ? 0 : 60, -d)); } else { const k = Math.max(0, Math.min(1, (p['root.r'] || 0) / -1.44)); p['shR.r'] = 1.2 * k; p['elR.r'] = .45 * k; p['hand.r'] = -1.62 * k; } /* 昏倒：手和拐杖順著身體 */ };
const R = { legL, legR, armL, armR, carry: 1, armLk: .3, armRk: .3, downK: .5, wristL: 0, sit: 300, squash: .36, spread: .24, stride: .55, lie: -350, after }, P = poser(R), base = shower({ dress: 1, L: ['bootL'], W: ['bootW'] });
export const pose = (p, f, A) => { R.armRk = UP.test(A.anim) ? .62 : .3; P(p, f, A.anim === 'attack' ? { ...A, anim: 'point', t: A.u < .5 ? A.u * .4 : Math.max(0, 1 - A.u) * .4 } : A); };
export const show = f => base(f); export { BLEND };
