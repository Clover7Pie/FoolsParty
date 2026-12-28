// 商店老闆（馬尾、藥水、算盤）：關節和會晃的地方。外形在 story-shopkeeper-art.js（照她自己的立繪）。
// 兩隻手一直拿著東西（藥水瓶、算盤），手型不換；手臂少動一點，手腕自己轉，瓶子和算盤盡量保持直的
import { D } from './story-shopkeeper-art.js';
import { faces, parts, poser, shower, cloth, rig, mixS, SW, ss, rollSleeve, BLEND } from './story-ink.js';
const S = 1.25, F = faces({ L: [530, 214, 42, 30, .04], R: [618, 230, 17, 24, .1], M: [582, 288, 34, 28, .12], lash: '#2c2433', lid: '#d88f6c' });
const legL = [[390, 1000], [360, 1190], [320, 1440]], legR = [[590, 1000], [595, 1200], [600, 1440]], armL = [[440, 440], [305, 570], [262, 490]], armR = [[652, 520], [712, 632], [852, 574]];
const SC = { m: '#f6dcc2', l: '#fff0dd', d: '#dcb697', x: '#a97f62', k: '#4a2c26' }, dir = (a, b) => Math.atan2(b[1] - a[1], b[0] - a[0]);
const SR = rollSleeve({ sh: armR[0], el: armR[1], dir: dir(armR[1], armR[2]), w0: 50, w1: 48, len: 56, half: 50, C: SC }); // 舉高的時候用的袖子
export const PARTS = parts(D, [
  ['tailH'], ['bootW', { use: 'bootR' }], ['bootL'], ['bootR'], ['skirt'], ['bowB'], ['shirtB'], ['pouch'], ['apron', { s: 1.05 }], ['upR'], ['foreR'], ['tubeR', SR.tube], ['cuffR', SR.cuff], ['handR', { s: 1.15 }], ['neck'], ['torso', { s: 1.05 }], ['upL'], ['foreL'], ['handL', { s: 1.15 }],
  ['face', { s: S }], ['blushL', { s: S }], ['eyeL', { s: 1.5 }], ['eyeR', { s: 1.5 }], ['mouth', { s: 1.4 }], ['FACES'], ['browL', { s: 1.4 }], ['browR', { s: 1.4 }], ['ear', { s: 1.1 }], ['hairF', { s: 1.1 }], ['lock'], ['bow'],
], F);
export const K = .00108, FOOT = [480, 1510], H = 1500, W = 860, VIEW = [-560, -560, 1640, 1640];
export const { BONES, SKIN, SPRING } = rig({
  foot: FOOT, hip: [560, 700], torso: [560, 620], head: [510, 370], legL, legR, armL, armR, eyes: [[530, 214], [618, 230], [546, 164], [620, 184], [582, 288]], neckY: 400, hand: armR[2], weapon: armR[2], wpn: 'none',
  bones: { th1: ['head', 350, 110], th2: ['th1', 220, 330], th3: ['th2', 150, 520], hairr: ['head', 620, 170], lock: ['head', 480, 310], bow: ['head', 372, 108], bb: ['hip', 470, 640], pouch: ['hip', 410, 790] },
  skin: { tailH: (x, y) => { const a = ss((370 - x) / 90), b = ss((y - 260) / 160) * a, c = ss((y - 450) / 160) * b; return [['head', 1 - a], ['th1', a - b], ['th2', b - c], ['th3', c]].filter(q => q[1] > .01); }, bow: mixS('head', 'bow', (x, y) => Math.max((350 - x) / 90, (y - 150) / 80)), lock: mixS('head', 'lock', (x, y) => (y - 310) / 70), hairF: mixS('head', 'hairr', (x, y) => Math.min((x - 610) / 50, (y - 130) / 60)),
    skirt: 'skirt', apron: mixS('hip', 'skirt', (x, y) => (y - 700) / 80), shirtB: 'hip', bowB: mixS('hip', 'bb', (x, y) => (470 - x) / 80), pouch: 'pouch', torso: 'torso', upL: 'shL', upR: 'shR', foreL: 'elL', foreR: 'elR', handL: 'haL', handR: 'hand', bootL: { b: ['thL', 'knL', 'ftL'], end: [320, 1512], k: .9 }, bootR: { b: ['thR', 'knR', 'ftR'], end: [640, 1512], k: .9 }, bootW: { b: ['thW', 'knW', 'ftW'], end: [640, 1512], k: .9 } },
  spring: { th1: { w: 9, z: .26, g: .3, v: .00018, max: .3, wind: .012 }, th2: { w: 9, z: .24, g: .2, v: .0002, max: .36, wind: .022 }, th3: { w: 8.5, z: .22, g: .1, v: .0002, max: .4, wind: .03 }, hairr: SW(.16, .08), lock: SW(.18, .2), bow: SW(.16, .15, .014), bb: SW(.18, .3, .012), pouch: { w: 12, z: .25, g: .6, v: .00012, max: .16 }, skirt: { w: 9.5, z: .3, g: .5, v: .00012, max: .28, wind: .008, shear: 1 } },
});
const sk = cloth(720, 1240, 540); export const WARP = { skirt: sk, apron: sk };
const cl = (v, a) => Math.max(-a, Math.min(a, v)), after = (p, f, anim) => { const b = (p['hip.r'] || 0) + (p['torso.r'] || 0), dn = /down|fall|prone/.test(anim); if (dn) { f.outR = 1; p['shL.r'] = p['elL.r'] = p['haL.r'] = 0; return; } p['haL.r'] = cl(-(b + (p['shL.r'] || 0) + (p['elL.r'] || 0)), .6); p['hand.r'] = cl(-(b + (p['shR.r'] || 0) + (p['elR.r'] || 0)) * .8, .5); f.outR = Math.abs(p['shR.r'] || 0) + Math.abs(p['elR.r'] || 0) > .3; };
const R = { legL, legR, armL, armR, carry: 1, level: 0, armLk: .07, armRk: .4, downK: 1, wristL: 0, sit: 320, squash: .26, spread: .3, stride: .8, after }, P = poser(R), base = shower({ dress: 1, L: ['bootL'], W: ['bootW'] });
export const pose = (p, f, A) => { R.armRk = /cheer|cast|sing/.test(A.anim) ? 1.25 : A.anim === 'happy' ? 1 : .4; P(p, f, A); }; // 歡呼、舉手：算盤高高舉起來
export const show = (f, A) => { const h = base(f, A); h.tubeR = h.cuffR = f.outR ? 0 : 1; h.upR = f.outR ? 1 : 0; return h; }; export { BLEND };
