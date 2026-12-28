// 可疑商人（兜帽、壞笑、比人還大的背包）：關節和會晃的地方。外形在 story-merchant-art.js（照他自己的立繪）
// 背包整個揹在背上，提燈和水晶球掛在旁邊晃；遠的手攤開招攬客人，近的手垂著；另一隻眼睛被帽子的影子蓋住
import { D } from './story-merchant-art.js';
import { faces, parts, poser, shower, cloth, rig, mixS, SW, openArm, BLEND } from './story-ink.js';
const S = 1.25, F = faces({ L: [610, 174, 27, 15, .34], R: [676, 196, .3, .3, 0], M: [627, 232, 36, 20, .42], lash: '#2a1714', lid: '#7a4a3a' });
const legL = [[430, 950], [385, 1180], [368, 1400]], legR = [[600, 950], [596, 1180], [590, 1400]], armL = [[400, 370], [352, 600], [365, 770]], armR = [[690, 445], [760, 520], [845, 480]];
export const PARTS = parts(D, [
  ['pack'], ['orb', { s: 1.05 }], ['lamp', { s: 1.05 }], ['robeB'], ['bootW', { use: 'bootR' }], ['pantsW', { use: 'pantsR' }], ['bootL'], ['bootR'], ['pantsL'], ['pantsR'], ['robeL'], ['robeR'], ['tab'], ['handR', { s: 1.15 }], ['upR'], ['hoodB'], ['neck', { s: 1.05 }], ['torso', { s: 1.05 }], ['coat'], ['strapR'], ['tas', { s: 1.05 }], ['belt'], ['pouch'], ['handL', { s: 1.15 }], ['upL'], ['capeL'], ['strapL'],
  ['ear', { s: 1.1 }], ['face', { s: S }], ['eyeL', { s: 1.5 }], ['mouth', { s: 1.4 }], ['FACES'], ['hairF', { s: 1.1 }], ['beard', { s: 1.2 }], ['hood', { s: 1.05 }],
], F);
export const K = .00112, FOOT = [480, 1512], H = 1490, W = 1000, VIEW = [-560, -560, 1640, 1640];
export const { BONES, SKIN, SPRING } = rig({
  foot: FOOT, hip: [540, 660], torso: [540, 630], head: [576, 320], legL, legR, armL, armR, eyes: [[610, 174], [676, 196], [606, 150], [660, 160], [627, 232]], neckY: 335, hand: armR[2], weapon: armR[2], wpn: 'none',
  bones: { pk: ['torso', 340, 560], lamp: ['pk', 106, 432], orb: ['pk', 258, 372], tl: ['torso', 560, 440], tr: ['torso', 663, 446], pouch: ['hip', 485, 670], bd: ['head', 632, 272] },
  skin: { pack: 'pk', lamp: 'lamp', orb: 'orb', tas: (x, y) => [[x < 612 ? 'tl' : 'tr', 1]], torso: 'torso', coat: 'torso', strapL: 'torso', strapR: 'torso', capeL: 'torso', belt: 'hip', pouch: 'pouch', beard: 'bd', hood: mixS('torso', 'head', (x, y) => (322 - y) / 50), hoodB: mixS('torso', 'head', (x, y) => (322 - y) / 50), hairF: 'head', robeB: 'skirt', robeL: 'skirt', robeR: 'skirt', tab: 'skirt', upL: 'shL', handL: 'shL', upR: 'shR', handR: 'hand' },
  spring: { pk: { w: 9, z: .3, g: 0, v: .00005, max: .045 }, lamp: { w: 7.5, z: .14, g: .8, v: .0002, max: .3, wind: .02 }, orb: { w: 8.5, z: .16, g: .8, v: .00018, max: .24, wind: .014 }, tl: { w: 10, z: .2, g: .7, v: .00016, max: .24, wind: .01 }, tr: { w: 10.6, z: .2, g: .7, v: .00016, max: .24, wind: .01 }, pouch: { w: 12, z: .25, g: .6, v: .00012, max: .12 }, bd: SW(.08, .06), skirt: { w: 9, z: .3, g: .5, v: .0001, max: .16, wind: .004, shear: 1 } },
});
const sk = cloth(660, 1340, 520); export const WARP = { robeB: sk, robeL: sk, robeR: sk, tab: sk };
const arm = openArm({ walk: [.2, 0, .1], run: [.05, 0, .1], cheer: [-.42, 0, -.2], happy: [-.25, 0, -.1], cast: [-.45, 0, -.25], sing: [-.25, 0, -.1], shock: [-.3, 0, -.25], panic: [-.42, 0, -.2], jump: [-.4, 0, -.2], fly: [-.4, 0, -.2], point: [-.1, 0, 0], give: [-.1, 0, 0], shoot: [-.1, 0, 0], attack: [-.15, 0, 0], hurt: [.15, 0, .05], guard: [.05, 0, 0], sit: [.12, 0, 0], rest: [.35, 0, .08], kneel: [.35, 0, .08], sad: [.4, 0, .3], down: [1.2, 0, .08], prone: [1.2, 0, .08], fall: [1.2, 0, .08] });
const L = { cheer: .4, happy: .22, cast: .35, shock: .38, panic: .45, jump: .4, fly: .4, run: .15, hurt: .2 }, after = (p, f, anim) => { const k = arm(p, anim, f.clock || 0); p['elL.r'] = p['haL.r'] = 0; p['shL.r'] = k ? .1 * k : (L[anim] || 0) + (/walk|run/.test(anim) ? Math.sin(p.wph || 0) * .08 : Math.sin((f.clock || 0) * 1.2) * .012); };
const P = poser({ legL, legR, armL, armR, carry: 1, armLk: 0, armRk: 0, wristL: 0, hipCheer: 1, sit: 300, squash: .18, spread: .2, stride: .6, lie: -420, after }), base = shower({ dress: 1 });
export const pose = (p, f, A) => { f.clock = A.clock; P(p, f, A); }, show = f => { const h = base(f); if (f.sit) h.pantsR = 1; return h; }; export { BLEND };
