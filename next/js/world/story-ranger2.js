// 遊俠 B（金髮、藍綠斗篷、弩）：關節和會晃的地方。外形在 story-ranger2-art.js（照她自己的立繪）；站著時手按在弩柄上，動起來改成兩手端著
import { D } from './story-ranger2-art.js';
import { faces, parts, poser, shower, cloth, rig, mixS, SW, ss, palmFist, backFist, palmBox, gripBack, gripFront, gripBox, gripC, cupFront, BLEND } from './story-ink.js';
const S = 1.25, F = faces({ L: [514, 228, 40, 26, .02], R: [610, 236, 18, 25, .02], M: [570, 302, 26, 22, .04], lash: '#33262a', lid: '#cf8a68' }), GL = { m: '#f3e6e2', l: '#fff8f4', d: '#cbb4b4', k: '#5a3f38', glove: 1 }, HL = [318, 694, .3], GR = [738, 768, .9], GK = .94;
const pinky = b => b.shape('832,772 844,776 851,790 850,806 843,818 834,816', GL.m, { ink: 4.2, inkC: GL.k }).sh('842,778 854,792 848,816 838,812', GL.d, .6, 0); // 原圖按著弩的手少一根
export const PARTS = parts(D, [
  ['capeB'], ['hairB'], ['skirtB'], ['legWs', { use: 'legRs' }], ['bootW', { use: 'bootR' }], ['legLs'], ['bootL'], ['legRs'], ['bootR'], ['skirtF'], ['neck'], ['torso'], ['sashT', { tint: 1 }], ['belt'], ['sash', { tint: 1 }], ['quiv'],
  ['foreR'], ['gloR'], ['gripB', { box: gripBox(...GR, GK), draw: gripBack(...GR, GK, GL), s: 1.1 }], ['xbow'], ['pinky', { box: [824, 764, 860, 824], draw: pinky, s: 1.2 }], ['handR', { s: 1.2 }], ['gripR', { box: gripBox(...GR, GK), draw: gripFront(...GR, GK, GL), s: 1.1 }], ['cupR', { box: gripBox(...GR, GK), draw: cupFront(...GR, GK, GL), s: 1.1 }],
  ['foreL'], ['gloL', { s: 1.15 }], ['handL', { s: 1.15 }], ['palmL', { box: palmBox(...HL, .92), draw: palmFist(...HL, .92, GL), s: 1.1 }], ['backL', { box: palmBox(...HL, .92), draw: backFist(...HL, .92, GL), s: 1.1 }], ['slL'], ['capel'], ['brooch'],
  ['ear'], ['face', { s: S }], ['blushL', { s: S }], ['eyeL', { s: 1.5 }], ['eyeR', { s: 1.5 }], ['mouth', { s: 1.4 }], ['FACES'], ['browL', { s: 1.4 }], ['browR', { s: 1.4 }], ['hairF', { s: 1.1 }],
], F);
export const K = .00115, FOOT = [470, 1512], H = 1495, W = 760, VIEW = [-560, -560, 1600, 1640];
const legL = [[390, 900], [365, 1130], [320, 1450]], legR = [[545, 900], [540, 1130], [545, 1450]], armL = [[310, 500], [240, 600], [318, 694]], armR = [[620, 530], [655, 660], [738, 768]], WAT = [790, 825];
export const { BONES, SKIN, SPRING } = rig({
  foot: FOOT, hip: [530, 740], torso: [530, 690], head: [500, 370], legL, legR, armL, armR, eyes: [[514, 228], [610, 236], [530, 180], [610, 184], [570, 300]], neckY: 385, hand: [738, 768], weapon: WAT, wpn: 'xbow', handF: x => (x - 722) / 22,
  bones: { hairl: ['head', 290, 220], hairr: ['head', 630, 200], cape: ['torso', 300, 520], cap: ['torso', 540, 430], t1: ['torso', 620, 700], t2: ['t1', 630, 900], quiv: ['hip', 400, 740] },
  skin: { gloL: 'elL', capeB: mixS('torso', 'cape', (x, y) => (y - 500) / 200), skirtF: 'skirt', skirtB: 'skirt', sash: 'torso', sashT: { b: ['t1', 't2'], end: [650, 1170] }, quiv: 'quiv', legLs: { b: ['thL', 'knL'], end: legL[2] }, legRs: { b: ['thR', 'knR'], end: legR[2] }, legWs: { b: ['thW', 'knW'], end: legR[2] }, gloR: mixS('elR', 'hand', x => (x - 722) / 22), pinky: 'hand', gripR: 'hand', gripB: 'hand', cupR: 'hand', capel: 'cap', brooch: 'cap',
    hairF: (x, y) => { const l = ss((330 - x) / 70) * ss((y - 150) / 60), r = ss((x - 620) / 35) * ss((y - 130) / 60); return [['hairl', l], ['hairr', r], ['head', 1 - l - r]]; } },
  spring: { hairl: SW(.18), hairr: SW(.2), cape: { w: 9, z: .28, g: .4, v: .0002, max: .42, wind: .02 }, cap: SW(.05, .2, .004), t1: { w: 9.5, z: .28, g: .7, v: .0002, max: .45, wind: .014 }, t2: { w: 9.5, z: .24, g: .1, v: .0002, max: .4, wind: .024 }, quiv: { w: 12, z: .25, g: .5, v: .00012, max: .2 }, skirt: { w: 9.5, z: .3, g: .4, v: .00014, max: .3, wind: .008, shear: 1 } },
});
const sk = cloth(760, 1100, 480); export const WARP = { capeB: cloth(560, 950, 420), skirtF: sk, skirtB: sk };
// 右手跟上弩身（扣扳機的位置）：兩手端著的時候才用
const hold = (armL, k = 1) => armL(.75, .25, k), shot = ({ p, f, w, t, L, seg, armL, armR, foot, V, aim }) => { const k = seg(t, 0, 0, .12, 1), r = seg(t, 0, 0, .33, 0, .36, 1, .5, 0); armR(L(V.u, 1.15, k), L(V.f, -.32, k)); aim(-1.57 - .1 * r); hold(armL, k); w('torso.r', .05 * k - .05 * r); w('hip.x', 14 * k - 16 * r); w('hip.y', 26 * k); foot.R[0] = 56 * k; foot.L[0] = -30 * k; w('head.r', -.02 * k); f.brow = 3; f.browA = .08; };
const after = (p, f) => { f.grip = f.up; };
export const pose = poser({ legL, legR, armL, armR, pole: 1, shot, aimW: { run: -1.3, panic: -1.3, guard: -1.5, cheer: -2.85, happy: -2.85, cast: -2.75, sing: -2.75, jump: -2.6, fly: -2.6, point: -1.5, pull: -1.4, attack: -1.5, give: -1.5 }, gripTo: { dir: GR[2], shaft: { fist: -1.15, cup: .5 }, kind: { all: 'cup', cheer: 'fist', happy: 'fist', cast: 'fist', sing: 'fist', jump: 'fist', fly: 'fist' } }, regrip: [gripC(...GR, GK), [806, 1120]], wAt: WAT, wrist: .5, wristL: .55, sit: 320, after }), base = shower({ palm: ['handL', 'palmL', 'backL'], L: ['legLs', 'bootL'], W: ['legWs', 'bootW'] });
export const show = (f, A) => { const h = base(f, A); h.handR = h.pinky = f.grip ? 1 : 0; const c = f.gripKind === 'cup'; h.gripR = h.gripB = f.grip && !c ? 0 : 1; h.cupR = f.grip && c ? 0 : 1; return h; }; export { BLEND };
