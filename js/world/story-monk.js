// 僧侶 A（黑長髮、珠串、鈴）：關節和會晃的地方。外形在 story-monk-art.js（照他自己的立繪）
import { D } from './story-monk-art.js';
import { faces, parts, lend, art, patch, poser, shower, cloth, rig, mixS, SW, ss, skinOf, BLEND } from './story-ink.js';
const S = 1.25, F = faces({ L: [508, 238, 40, 26, .02], R: [616, 242, 19, 24, .02], M: [590, 318, 26, 20, 0], lash: '#2c2228', lid: '#c07a5a' }), SK = skinOf(D.handR.f, '#5e3428');
const pinky = b => b.shape('890,534 902,538 911,552 914,572 909,590 899,600 888,596', SK.m, { ink: 4.4, inkC: SK.k }).sh('900,540 916,560 912,596 896,604 904,580', SK.d, .6, 0); // 原圖拿鈴的手少一根
export const PARTS = parts(D, [
  ['tailh'], ['hairB'], ['bootW', { use: 'bootR' }], ['bootL'], ['bootR'], ['skirtF'], ['coatS'], ['tab'], ['neck'], ['torso'], ['sashT', { tint: 1 }], ['sash', { tint: 1 }], ['lockL'], ['beads'],
  ['slL'], ['handL', { s: 1.2 }], ['slR'], ['bell'], ['pinky', { box: [880, 526, 924, 608], draw: pinky, s: 1.25 }], ['handR', { s: 1.25 }], ['ear'], ['face', { box: D.face.b, draw: patch(patch(patch(art(D.face), '483,240 488,234 500,232 507,240 507,254 500,266 488,266 481,258', '#f3c6a9'), '594,223 628,223 628,230 594,230', '#fbdac0'), '600,256 614,256 615,277 604,277 600,268', '#f6c9ae'), s: S }], ['blushL', { s: S }], ['eyeL', { s: 1.5 }], ['eyeR', { s: 1.5 }], ['mouth', { s: 1.5 }], ['FACES'], ['browL', { s: 1.4 }], ['browR', { s: 1.4 }], ...lend(D.hairF, { L: ['470,224 480,223 480,247 468,247 463,238 466,231', '534,220 552,220 552,234 534,234'], R: ['626,225 630.5,225 632,233 626,233'], wipe: ['530,200 553.5,200 554.5,215 556.5,228 556,245 552.5,259 549,264 541,277 533,287 530,287'] }),
], F);
export const K = .00116, FOOT = [490, 1512], H = 1495, W = 760, VIEW = [-560, -560, 1540, 1640];
const legL = [[400, 1050], [365, 1250], [345, 1470]], legR = [[600, 1050], [610, 1250], [620, 1470]], armL = [[430, 500], [345, 640], [322, 540]], armR = [[655, 560], [700, 645], [800, 600]];
export const { BONES, SKIN, SPRING } = rig({
  foot: FOOT, hip: [540, 830], torso: [540, 780], head: [500, 380], legL, legR, armL, armR, eyes: [[508, 238], [616, 242], [518, 174], [612, 181], [590, 318]], neckY: 400, hand: [800, 595], weapon: [868, 588], wpn: 'bell', handF: (x) => (x - 780) / 24,
  bones: { th1: ['head', 300, 430], th2: ['th1', 190, 620], hairl: ['head', 330, 230], hairr: ['head', 640, 180], hb: ['head', 640, 380], lock: ['torso', 455, 420], t1: ['torso', 460, 820], t2: ['t1', 430, 1000], sl1: ['shL', 290, 660], sr1: ['elR', 760, 680], beads: ['torso', 520, 430] },
  skin: {
    tailh: { b: ['th1', 'th2'], end: [110, 790] }, hairB: mixS('head', 'hb', (x, y) => Math.min((x - 590) / 40, (y - 390) / 50)), skirtF: 'skirt', coatS: 'skirt', tab: 'skirt', sash: 'torso', sashT: { b: ['t1', 't2'], end: [410, 1240] }, lockL: 'lock', beads: 'beads', slL: mixS('shL', 'sl1', (x, y) => (y - 660) / 240), handL: 'elL', slR: (x, y) => { const e = ss((x - 670) / 70), d = ss((y - 700) / 200); return [['sr1', e * d], ['elR', e * (1 - d)], ['shR', 1 - e]]; }, pinky: 'hand',
    hairF: (x, y) => { const l = ss((330 - x) / 60), r = ss((x - 640) / 40) * ss((y - 160) / 60); return [['hairl', l], ['hairr', r], ['head', 1 - l - r]]; },
    bootL: { b: ['thL', 'knL', 'ftL'], end: [340, 1512], k: .9 }, bootR: { b: ['thR', 'knR', 'ftR'], end: [670, 1512], k: .9 }, bootW: { b: ['thW', 'knW', 'ftW'], end: [670, 1512], k: .9 },
  },
  spring: { th1: { w: 9.5, z: .26, g: .5, v: .0002, vy: .0001, max: .4, wind: .02 }, th2: { w: 9.5, z: .22, g: .2, v: .0002, max: .45, wind: .03 }, hairl: SW(.16), hairr: SW(.2), hb: SW(.2), lock: SW(.08, .2), beads: SW(.07, .3, .004), t1: { w: 9.5, z: .28, g: .8, v: .0002, max: .5, wind: .014 }, t2: { w: 9.5, z: .24, g: .1, v: .0002, max: .4, wind: .024 }, sl1: { w: 9.5, z: .28, g: .7, v: .0003, max: .6, wind: .014 }, sr1: { w: 9.5, z: .32, g: .7, v: .00016, max: .4, wind: .014 }, skirt: { w: 9.5, z: .3, g: .5, v: .00014, max: .3, wind: .01, shear: 1 } },
});
const sk = cloth(840, 1440, 490); export const WARP = { skirtF: sk, coatS: sk, tab: sk };
// 鈴：平常垂著微微晃，施法、攻擊、歡呼時搖起來；結印的那隻手一直保持手心朝前
const ring = { attack: .5, cast: .34, sing: .34, cheer: .42, happy: .3, give: .2 }, after = (p, f, anim) => { const t = p.wph || 0; p['weapon.r'] = Math.sin(performance.now() / 1000 * (ring[anim] ? 15 : 2.2)) * (ring[anim] || (anim === 'run' ? .2 : .035)); void t; if (anim === 'sit' || anim === 'rest' || anim === 'kneel') p['t1.sy'] = .7; };
export const pose = poser({ legL, legR, armL, armR, carry: 1, armRk: .45, armLk: .05, sit: 340, squash: .5, spread: .3, stride: .72, after }), show = shower({ dress: 1, L: ['bootL'], W: ['bootW'] }); export { BLEND };
