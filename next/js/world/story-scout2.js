// 魔王軍斥候（紅角、望遠鏡、捲軸）：關節和會晃的地方。外形在 story-scout-art.js（照他自己的立繪）。
// 兩隻手一直握著東西：望遠鏡的鏡頭在小指那頭、捲軸也是，所以整隻手跟著手腕轉，不換手型。站著偶爾把望遠鏡舉到眼前看
import { D } from './story-scout-art.js';
import { faces, parts, poser, shower, rig, mixS, SW, ss, aimHand, rollSleeve, BLEND } from './story-ink.js';
const S = 1.25, F = faces({ L: [518, 234, 42, 24, .06], R: [592, 247, 13, 18, .1], M: [562, 304, 32, 20, .1], lash: '#2c1a2c', lid: '#a98a9c', in: '#7c3442', tongue: '#d98a94' }), SK = { m: '#dcc5cd', l: '#efdfe3', d: '#b79cab', x: '#93788a', k: '#3a2830' }, VB = { m: '#5d4a50', l: '#75636a', d: '#46363c', x: '#372a30', k: '#2a1d22' };
const legL = [[420, 880], [350, 1130], [305, 1430]], legR = [[580, 890], [580, 1130], [595, 1430]], armL = [[340, 480], [326, 646], [250, 716]], armR = [[632, 478], [706, 630], [766, 426]], EXT = 42, dir = (a, b) => Math.atan2(b[1] - a[1], b[0] - a[0]), fL = dir(armL[1], armL[2]), fR = dir(armR[1], armR[2]), uR = dir(armR[0], armR[1]), BASE = .74;
const lerp = (a, k) => [a[0][0] + (a[1][0] - a[0][0]) * k, a[0][1] + (a[1][1] - a[0][1]) * k], SV = { m: '#5e494f', l: '#74606a', d: '#46353b', x: '#33262b', k: '#2a1d22' };
const AL = rollSleeve({ sh: lerp(armL, .55), el: armL[1], dir: fL, w0: 44, w1: 40, off: 26, len: 118, half: 41, half2: 31, trim: '#92807f', C: SK, C2: VB }), AR = rollSleeve({ sh: lerp(armR, .55), el: armR[1], dir: fR, w0: 42, w1: 39, off: 38, len: 172, half: 42, half2: 30, trim: '#92807f', C: SK, C2: VB }); // 手臂轉開時的手肘和護腕（畫在袖子下面）
// 袖子：蓋在手肘的皮膚上面，中間一圈青邊
const sleeve = (a, w, k) => { const el = lerp(a, k), t = rollSleeve({ sh: a[0], el, dir: dir(...a), w0: w, w1: w * .94, len: 10, half: 10, C: SV }).tube, c = Math.cos(dir(...a)), n = Math.sin(dir(...a)), q = L => L.map(([u, v]) => `${(a[0][0] + c * u - n * v).toFixed(1)},${(a[0][1] + n * u + c * v).toFixed(1)}`).join(' '), N = Math.hypot(el[0] - a[0][0], el[1] - a[0][1]) * .5; return { ...t, draw: b => { t.draw(b); b.shape(q([[N, -w * 1.02], [N + 7, 0], [N, w * 1.02], [N + 18, w * 1.0], [N + 25, 0], [N + 18, -w * 1.0]]), '#7fa9a6', { ink: 4, inkC: SV.k }); } }; };
const BL = sleeve(armL, 52, .74), BR = sleeve(armR, 50, .74);
export const PARTS = parts(D, [
  ['hairB'], ['hornR'], ['pantsW', { use: 'pantsR' }], ['bootW', { use: 'bootR' }], ['pantsL'], ['bootL'], ['pantsR'], ['bootR'], ['flapM'], ['flapL'], ['sash'], ['foreR'], ['tubeR', AR.tube], ['cuffR', AR.cuff], ['slvR', BR], ['upR'], ['handR', { s: 1.1 }],
  ['neck'], ['torso', { s: 1.05 }], ['belt'], ['pouch'], ['foreL'], ['tubeL', AL.tube], ['cuffL', AL.cuff], ['slvL', BL], ['upL'], ['handL', { s: 1.1 }], ['paulL'],
  ['face', { s: S }], ['eyeL', { s: 1.5 }], ['eyeR', { s: 1.5 }], ['mouth', { s: 1.4 }], ['FACES'], ['browL', { s: 1.4 }], ['browR', { s: 1.4 }], ['ear', { s: 1.1 }], ['hairF', { s: 1.1 }], ['hornL'],
], F);
export const K = .00114, FOOT = [470, 1510], H = 1490, W = 760, VIEW = [-560, -560, 1640, 1640];
export const { BONES, SKIN, SPRING } = rig({
  foot: FOOT, hip: [530, 740], torso: [530, 700], head: [480, 370], legL, legR, armL, armR, eyes: [[518, 234], [592, 247], [528, 200], [595, 224], [562, 304]], neckY: 420, hand: armR[2], weapon: armR[2], wpn: 'none',
  bones: { hairl: ['head', 380, 200], hairt: ['head', 510, 90], hairr: ['head', 620, 170], paul: ['torso', 400, 462], sash: ['hip', 610, 740], sash2: ['sash', 670, 930], pouch: ['hip', 390, 745], fl: ['hip', 390, 860] },
  skin: { hairB: mixS('head', 'hairl', (x, y) => (y - 290) / 90), hornR: 'head', hornL: 'head', torso: 'torso', belt: 'hip', flapM: 'hip', flapL: mixS('hip', 'fl', (x, y) => (y - 850) / 90), pouch: 'pouch', paulL: 'paul', upL: 'shL', upR: 'shR', slvL: 'shL', slvR: 'shR', foreL: 'elL', foreR: 'elR', handL: 'haL', handR: 'hand',
    sash: (x, y) => { const a = ss((y - 740) / 120), b = ss((y - 900) / 130); return [['hip', 1 - a], ['sash', a * (1 - b)], ['sash2', a * b]].filter(q => q[1] > .01); },
    hairF: (x, y) => { const l = ss((390 - x) / 130), r = ss((x - 610) / 45), t = ss((85 - y) / 50) * (1 - l) * (1 - r); return [['hairl', l], ['hairr', r], ['hairt', t], ['head', Math.max(0, 1 - l - r - t)]].filter(a => a[1] > .01); } },
  spring: { hairl: SW(.12, .08), hairt: SW(.12, .05), hairr: SW(.14, .08), sash: { w: 9.5, z: .26, g: .4, v: .00018, max: .35, wind: .018 }, sash2: { w: 9, z: .24, g: .2, v: .0002, max: .42, wind: .03 }, pouch: { w: 12, z: .25, g: .6, v: .00012, max: .16 }, fl: SW(.08, .3, .006) },
});
const AIM = { walk: 1.1, run: .9, panic: .9, guard: .6, cheer: .3, happy: .4, cast: .2, sing: .2, jump: .3, fly: .3, point: .5, shoot: .5, give: .74, hurt: .8, shock: .6, pull: .9, sit: .9, rest: 1.1, kneel: 1, down: 1.5, prone: 1.5, fall: 1.5 }, aim = aimHand(BASE, AIM, -.75, .75);
const after = (p, f, anim) => {
  if (f.arm) { p['shR.r'] = f.arm[0] - uR; p['elR.r'] = f.arm[1] - fR - p['shR.r']; } aim(p, f, anim);
  f.outL = Math.abs(p['elL.r'] || 0) + Math.abs(p['shL.r'] || 0) > .12; f.outR = Math.abs(p['elR.r'] || 0) + Math.abs(p['shR.r'] || 0) > .12; if (f.outL) { const k = ss((Math.abs(p['elL.r'] || 0) + Math.abs(p['shL.r'] || 0)) / .7); p['haL.x'] = Math.cos(fL) * EXT * k; p['haL.y'] = Math.sin(fL) * EXT * k; }
};
// 攻擊：望遠鏡舉高，由上往下敲
const bonk = ({ f, w, t, seg, armL: aL, foot, p }) => { const u = Math.min(1, t / 1.1); f.arm = [seg(u, 0, uR, .28, -.7, .46, .1, .7, .2, 1, uR), seg(u, 0, fR, .28, -2.2, .46, -.5, .7, -.35, 1, fR)]; f.aim = seg(u, 0, .74, .28, -.2, .46, 1.3, .7, 1.4, 1, .74); aL(2.1, 1.7, seg(u, 0, 0, .3, 1, .8, 1, 1, .2)); w('torso.r', seg(u, 0, 0, .28, -.12, .46, .18, .75, .16, 1, 0)); w('hip.x', seg(u, 0, 0, .28, -20, .46, 46, .75, 44, 1, 0)); w('hip.y', 26); foot.R[0] = seg(u, 0, 20, .28, 10, .46, 88, 1, 40); foot.L[0] = -32; f.brow = 3; f.browA = .08; f.mouth = u > .25 && u < .8 ? 'shout' : 'rest'; p.spread = .05; };
const P = poser({ legL, legR, armL, armR, carry: 1, armRk: .5, shot: bonk, wAt: armR[2], wristL: 0, paul: -.12, sit: 320, after });
const LOOK = [.0, -1.95]; // 望遠鏡湊到眼前
export const pose = (p, f, A) => { f.aim = f.aimHi = f.arm = undefined; const c = (A.clock * .13) % 1, k = A.anim === 'idle' ? ss((c - .55) / .05) * (1 - ss((c - .86) / .05)) : 0; if (k > 0) { f.arm = [uR + (LOOK[0] - uR) * k, fR + (LOOK[1] - fR) * k]; f.aim = BASE * (1 - k) + .02 * k; } P(p, f, A); if (k > 0) p['head.r'] = (p['head.r'] || 0) + .03 * k; };
const base = shower({});
export const show = (f, A) => { const h = base(f, A); h.tubeL = h.cuffL = h.slvL = f.outL ? 0 : 1; h.foreL = h.upL = f.outL ? 1 : 0; h.tubeR = h.cuffR = h.slvR = f.outR ? 0 : 1; h.foreR = h.upR = f.outR ? 1 : 0; return h; }; export { BLEND };
