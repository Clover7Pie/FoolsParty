// 騎士 B（藍髮、眼鏡、長大衣、旗槍）：關節和會晃的地方。外形在 story-knight2-art.js（照他自己的立繪）
import { D } from './story-knight2-art.js';
import { faces, parts, lend, art, patch, poser, shower, cloth, rig, mixS, SW, palmFist, backFist, palmBox, BLEND } from './story-ink.js';
const S = 1.25, F = faces({ L: [530, 232, 34, 26, .06], R: [598, 238, 12, 24, .06], M: [578, 306, 24, 22, 0], lash: '#2c2628', lid: '#b9705a' }), GL = { m: '#e6dde4', l: '#fbf5f6', d: '#b5a9ba', k: '#3b2f34', glove: 1 }, HL = [300, 742, .8];
// 眼鏡：不管什麼表情都戴著
const rim = '#4a3a38', glass = b => { b.ln('422,256 450,244 478,230 496,222', 5.4, rim, { free: true, taper: 0 }).ln('498,220 497,232 502,248 514,254 545,256 562,254 569,246 571,232 566,224', 3.2, rim, { free: true, taper: 0 }).ln('570,236 578,233 588,237', 3.6, rim, { free: true, taper: 0 }).ln('588,230 589,246 597,256 612,263 624,265 632,258 633,240 628,231 616,227', 3, rim, { free: true, taper: 0 }).ln('633,244 638,246', 5, rim, { free: true, taper: 0 }); };
const slR = b => b.shape('606,470 640,452 668,480 690,560 704,650 688,700 650,690 632,600', D.foreR.f, { ink: 5, inkC: D.foreR.i[0] }).sh('600,470 630,480 640,600 660,700 630,690 616,600', '#3b3a66', .7, .1);
export const PARTS = parts(D, [
  ['coatB'], ['hairB'], ['pantsW', { use: 'pantsR' }], ['bootW', { use: 'bootR' }], ['pantsL'], ['bootL'], ['pantsR'], ['bootR'], ['fauld'], ['neck'], ['torso'], ['flapL'], ['belt'],
  ['slR', { box: [598, 444, 712, 708], draw: slR }], ['foreR'], ['paulR'], ['handL', { s: 1.15 }], ['slL'], ['foreL'], ['palmL', { box: palmBox(...HL, 1.0), draw: palmFist(...HL, 1.0, GL), s: 1.1 }], ['backL', { box: palmBox(...HL, 1.0), draw: backFist(...HL, 1.0, GL), s: 1.1 }], ['paulL'], ['ear'], ['face', { box: D.face.b, draw: patch(art(D.face), '573,230 587,230 587,241 573,241', '#fbd9bd'), s: S }], ['blushL', { s: S }], ['eyeL', { s: 1.5 }], ['eyeR', { s: 1.5 }], ['mouth', { s: 1.4 }], ['FACES'], ['browL', { s: 1.4 }], ['browR', { s: 1.4 }], ...lend(D.hairF, { R: ['602,219 608,219 608.3,231 602,231'] }), ['glass', { box: [412, 214, 646, 272], draw: glass, s: 1.4 }], ['flag', { tint: 1 }], ['lance'], ['handR', { s: 1.2 }],
], F);
export const K = .00116, FOOT = [500, 1508], H = 1480, W = 760, VIEW = [-620, -620, 1640, 1640];
const legL = [[440, 850], [400, 1090], [330, 1420]], legR = [[595, 850], [615, 1090], [615, 1420]], armL = [[330, 480], [185, 610], [305, 745]], armR = [[640, 480], [670, 650], [775, 650]];
export const { BONES, SKIN, SPRING } = rig({
  foot: FOOT, hip: [550, 780], torso: [540, 700], head: [490, 370], legL, legR, armL, armR, eyes: [[530, 232], [598, 238], [522, 188], [600, 206], [578, 304]], neckY: 390, hand: [785, 650], weapon: [832, 612], wpn: 'lance', handF: (x, y) => (x - 765 + (655 - y) * .35) / 34,
  bones: { hairl: ['head', 350, 190], hairt: ['head', 560, 90], coat: ['hip', 480, 740], flag: ['weapon', 852, 340] },
  skin: { coatB: mixS('hip', 'coat', (x, y) => (y - 740) / 200), flapL: 'hip', fauld: 'hip', paulR: 'shR', paulL: () => [['shL', .5], ['torso', .5]], glass: 'head', flag: 'flag', hairF: (x, y) => { const l = Math.min(1, Math.max(0, (370 - x) / 80)), t = Math.min(1, Math.max(0, (80 - y) / 50)) * (1 - l); return [['hairl', l], ['hairt', t], ['head', 1 - l - t]]; } },
  spring: { hairl: SW(.18), hairt: SW(.22, .06, .02), coat: { w: 9, z: .3, g: .45, v: .0002, max: .35, wind: .014 }, flag: { w: 8, z: .2, g: .75, v: .0003, vy: .0002, max: 1.1, wind: .09 } },
});
export const WARP = { coatB: cloth(780, 1290, 490) };
export const pose = poser({ legL, legR, armL, armR, pole: 1, thrust: 1, wristL: .62, sit: 300 }), show = shower({ palm: ['handL', 'palmL', 'backL'] }); export { BLEND };
