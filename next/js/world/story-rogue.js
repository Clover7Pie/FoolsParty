// 盜賊 A（紫圍巾、匕首）：關節和會晃的地方。外形在 story-rogue-art.js（照他自己的立繪）；站著手按在匕首頭上，動起來改成正握
import { D } from './story-rogue-art.js';
import { faces, parts, poser, shower, cloth, rig, mixS, SW, ss, palmFist, backFist, palmBox, gripBack, gripFront, gripBox, gripC, skinOf, BLEND } from './story-ink.js';
const S = 1.25, F = faces({ L: [548, 228, 46, 25, .16], R: [636, 230, 16, 20, -.1], M: [604, 291, 38, 26, .16], lash: '#2b1f24', lid: '#c07748' }), SK = { m: '#eaa775', l: '#f4c398', d: '#cf8359', k: '#5b3024' }, GL = { m: '#574047', l: '#705660', d: '#3f2d34', k: '#2f2126' }, HL = [372, 748, .05], GR = [800, 800, .85], GK = .94, SH = -.95;
const pinky = b => b.shape('892,818 903,822 911,836 911,856 903,870 892,874', SK.m, { ink: 4.4, inkC: SK.k }).sh('902,820 914,836 912,862 900,874 904,850', SK.d, .7, 0); // 原圖按著匕首的手少一根
export const PARTS = parts(D, [
  ['capeT', { tint: 1 }], ['pantsW', { use: 'pantsR' }], ['bootW', { use: 'bootR' }], ['pantsL'], ['bootL'], ['pantsR'], ['bootR'], ['neck'], ['torso'], ['cloth'], ['flapR'], ['flapL'], ['belt'], ['pouch'],
  ['upR'], ['foreR'], ['gripB', { box: gripBox(...GR, GK), draw: gripBack(...GR, GK, SK, { G: GL, shaft: SH }), s: 1.1 }], ['dagger'], ['pinky', { box: [884, 810, 918, 882], draw: pinky, s: 1.2 }], ['handR', { s: 1.2 }], ['gripR', { box: gripBox(...GR, GK), draw: gripFront(...GR, GK, SK, { shaft: SH }), s: 1.1 }],
  ['upL'], ['handL', { s: 1.15 }], ['palmL', { box: palmBox(...HL, 1), draw: palmFist(...HL, 1, SK, { G: GL }), s: 1.1 }], ['backL', { box: palmBox(...HL, 1), draw: backFist(...HL, 1, SK, { G: GL }), s: 1.1 }], ['foreL', { s: 1.1 }], ['scarf', { tint: 1 }],
  ['ear'], ['face', { s: S }], ['blushL', { s: S }], ['eyeL', { s: 1.5 }], ['eyeR', { s: 1.5 }], ['mouth', { s: 1.4 }], ['FACES'], ['browL', { s: 1.4 }], ['browR', { s: 1.4 }], ['hairF', { s: 1.1 }],
], F);
export const K = .00114, FOOT = [500, 1510], H = 1490, W = 760, VIEW = [-560, -560, 1640, 1640];
const legL = [[420, 900], [330, 1130], [320, 1440]], legR = [[610, 900], [620, 1130], [620, 1440]], armL = [[370, 510], [255, 620], [372, 748]], armR = [[680, 530], [715, 680], [800, 800]], WAT = [836, 870];
export const { BONES, SKIN, SPRING } = rig({
  foot: FOOT, hip: [550, 780], torso: [550, 740], head: [490, 360], legL, legR, armL, armR, eyes: [[548, 228], [636, 230], [565, 190], [636, 194], [604, 291]], neckY: 390, hand: [798, 798], weapon: WAT, wpn: 'dagger', handF: x => (x - 782) / 24,
  bones: { hairl: ['head', 350, 220], hairr: ['head', 640, 140], hairt: ['head', 520, 80], cape: ['torso', 280, 500], cape2: ['cape', 170, 860], scf: ['torso', 540, 460], pouch: ['hip', 370, 880], flap: ['hip', 660, 800], cl: ['hip', 470, 860] },
  skin: { capeT: (x, y) => { const k = ss((y - 480) / 140), j = ss((y - 780) / 180); return [['torso', 1 - k], ['cape', k * (1 - j)], ['cape2', k * j]].filter(a => a[1] > .01); }, scarf: 'scf', pouch: 'pouch', flapR: 'flap', flapL: 'hip', cloth: mixS('hip', 'cl', (x, y) => (y - 880) / 160), upL: 'shL', upR: 'shR', foreL: 'elL', foreR: 'elR', handL: 'elL', palmL: 'elL', backL: 'elL', pinky: 'hand', gripR: 'hand', gripB: 'hand', dagger: 'weapon',
    hairF: (x, y) => { const l = ss((360 - x) / 80), r = ss((x - 630) / 40) * ss((y - 90) / 50), t = ss((70 - y) / 50) * (1 - l) * (1 - r); return [['hairl', l], ['hairr', r], ['hairt', t], ['head', Math.max(0, 1 - l - r - t)]].filter(a => a[1] > .01); } },
  spring: { hairl: SW(.16), hairr: SW(.16), hairt: SW(.2, .06), cape: { w: 9, z: .28, g: .4, v: .0002, max: .5, wind: .025 }, cape2: { w: 9, z: .24, g: .1, v: .00022, max: .5, wind: .035 }, scf: SW(.03, .2, .003), pouch: { w: 12, z: .25, g: .6, v: .00012, max: .2 }, flap: SW(.12, .3, .006), cl: { w: 9.5, z: .28, g: .4, v: .00016, max: .3, wind: .012 } },
});
export const WARP = { capeT: cloth(560, 1200, 180) };
// 匕首：往後拉高，再往前揮下去，刀尖停在前面
const stab = ({ p, f, w, t, L, seg, armL, armR, foot, aim }) => { const u = Math.min(1, t / 1.1), a = seg(u, 0, .9, .28, -.9, .46, .35, .7, .45, 1, .95), b = seg(u, 0, -.3, .28, -1.9, .46, .1, .7, .2, 1, -.3); armR(a, b); aim(b + SH + seg(u, 0, 0, .28, .15, .46, .55, .75, .6, 1, .1) - 1.57); armL(2.1, 1.7, seg(u, 0, 0, .3, 1, .8, 1, 1, .2)); w('torso.r', seg(u, 0, 0, .28, -.1, .46, .14, .75, .12, 1, 0)); w('hip.x', seg(u, 0, 0, .28, -16, .46, 36, .75, 34, 1, 0)); w('hip.y', 24); foot.R[0] = seg(u, 0, 20, .28, 10, .46, 80, 1, 40); foot.L[0] = -30; f.brow = 3; f.browA = .1; f.mouth = u > .25 && u < .8 ? 'shout' : 'rest'; p.spread = .05; void L; };
const after = (p, f) => { f.grip = f.up; };
export const pose = poser({ legL, legR, armL, armR, pole: 1, shot: stab, aimW: { run: -2.15, panic: -2.15, guard: -2.45, cheer: -3.2, happy: -3.1, cast: -3.0, sing: -3.0, jump: -2.9, fly: -2.9, point: -2.1, pull: -2.2, give: -2.2 }, gripTo: { dir: GR[2], shaft: { fist: SH } }, regrip: [gripC(...GR, GK), [836, 912]], wAt: WAT, wristL: .1, sit: 320, after }), base = shower({ palm: ['handL', 'palmL', 'backL'] });
export const show = (f, A) => { const h = base(f, A); h.handR = h.pinky = f.grip ? 1 : 0; h.gripR = h.gripB = f.grip ? 0 : 1; return h; }; export { BLEND };
