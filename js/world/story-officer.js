// 收稅官（單片眼鏡、八字鬍、腋下帳本、長到地上的稅單）：關節和會晃的地方。外形在 story-officer-art.js（照他自己的立繪）
// 遠的手一直捏著稅單，稅單永遠直直垂下來，蹲低時底下那截捲起來不會穿過地面；近的手一直夾著帳本，蓋章、記帳都用它
import { D } from './story-officer-art.js';
import { faces, parts, poser, shower, cloth, rig, mixS, SW, ss, softArm, openArm, nearArm, chat, handAt, BLEND } from './story-ink.js';
const S = 1.25, F = faces({ L: [456, 159, 31, 11, .06], R: [530, 158, 10, 10, 0], M: [517, 226, 20, 10, -.08], lash: '#2a2022', lid: '#cf9070' });
const legL = [[410, 800], [382, 1120], [350, 1425]], legR = [[530, 800], [532, 1120], [545, 1418]], armL = [[344, 416], [246, 592], [212, 820]], armR = [[624, 402], [690, 555], [760, 330]], GRIP = [835, 240];
const leg = s => (x, y) => { const a = ss((y - 780) / 170), b = ss((y - 1060) / 120); return [['hip', 1 - a], ['th' + s, a * (1 - b)], ['kn' + s, a * b]].filter(q => q[1] > .01); }, coat = (x, y) => { const a = ss((y - 560) / 90), b = ss((y - 680) / 260); return [['torso', 1 - a], ['hip', a * (1 - b)], ['skirt', a * b]].filter(q => q[1] > .01); };
export const PARTS = parts(D, [
  ['coatB'], ['bootW', { use: 'bootR' }], ['pantsW', { use: 'pantsR' }], ['bootL'], ['pantsL'], ['bootR'], ['pantsR'], ['coatL'], ['coatR'], ['upR'], ['bill'], ['handR', { s: 1.15 }], ['tab'], ['neck', { s: 1.05 }], ['torso', { s: 1.05 }], ['crav', { s: 1.1 }], ['upL'], ['book', { s: 1.05 }], ['handL', { s: 1.15 }], ['cuffL', { s: 1.05 }],
  ['face', { s: S }], ['eyeL', { s: 1.5 }], ['eyeR', { s: 1.5 }], ['mouth', { s: 1.4 }], ['FACES'], ['stache', { s: 1.3 }], ['browL', { s: 1.4 }], ['browR', { s: 1.4 }], ['ear', { s: 1.1 }], ['hairF', { s: 1.1 }], ['mono', { s: 1.3 }], ['hat', { s: 1.1 }],
], F);
export const K = .00112, FOOT = [440, 1520], H = 1505, W = 820, VIEW = [-560, -560, 1640, 1640];
const HIP = [470, 680], TOR = [470, 640];
export const { BONES, SKIN, SPRING } = rig({
  foot: FOOT, hip: HIP, torso: TOR, head: [448, 280], legL, legR, armL, armR, eyes: [[456, 159], [530, 158], [452, 131], [517, 134], [517, 226]], neckY: 295, hand: armR[2], weapon: GRIP, wpn: 'none',
  bones: { bl: ['weapon', 835, 700], ch: ['head', 563, 170], cv: ['torso', 500, 320] },
  skin: { torso: coat, tab: coat, coatL: coat, coatR: coat, coatB: coat, crav: mixS('torso', 'cv', (x, y) => (y - 320) / 60), bill: mixS('weapon', 'bl', (x, y) => (y - 420) / 500), stache: 'head', mono: mixS('head', 'ch', (x, y) => Math.min((x - 545) / 14, (y - 175) / 60)), hat: 'head', ear: 'head', hairF: 'head', pantsL: leg('L'), pantsR: leg('R'), pantsW: leg('W'), upL: softArm('shL', 'elL', armL, 130), cuffL: 'elL', handL: 'elL', book: 'elL', upR: softArm('shR', 'elR', armR, 110), handR: 'hand' },
  spring: { bl: { w: 6.5, z: .2, g: 0, v: .00012, max: .07, wind: .012 }, ch: { w: 12, z: .16, g: .5, v: .00018, max: .3 }, cv: SW(.1, .2), skirt: { w: 9.5, z: .28, g: .5, v: .00013, max: .2, wind: .005, shear: 1 } },
});
const sk = cloth(690, 1210, 470); export const WARP = { torso: sk, tab: sk, coatL: sk, coatR: sk, coatB: sk };
const arm = openArm({ walk: [.05, 0, 0], run: [-.05, 0, 0], cheer: [-.12, 0, 0], happy: [-.06, 0, 0], cast: [-.12, 0, 0], shock: [-.12, 0, 0], panic: [-.12, 0, 0], jump: [-.12, 0, 0], fly: [-.1, 0, 0], point: [-.14, .12, 0], read: [-.1, .08, 0], hurt: [.08, 0, 0], sad: [.1, .08, 0], laugh: [-.06, 0, 0], down: [.6, .5, .1], prone: [.6, .5, .1], fall: [.6, .5, .1] }, { swing: /$^/ });
const near = nearArm({ cheer: [.35, .1], happy: [.12, 0], shock: [.3, .1], panic: [.35, .1], jump: [.3, .1], fly: [.35, .1], hurt: [.15, 0], run: [.1, -.1] }, { swing: .07, lie: [-.26, 0] }), at = handAt(HIP, TOR, armR);
const after = (p, f, anim) => {
  const c = f.clock || 0, k = arm(p, anim, c); near(p, anim, c, k); const w = (n, v) => { p[n] = (p[n] || 0) + v; };
  if (!chat(p, f, anim, c)) switch (anim) {
    case 'write': { const q = Math.sin(c * 9) * .03; p['shL.r'] = -.22 + q; p['elL.r'] = -.3; w('head.r', .1 + Math.sin(c * 2) * .02); break; } // 翻開帳本低頭記
    case 'stamp': { const u = (c % .45) / .45, q = u < .5 ? Math.sin(u * Math.PI) : u < .62 ? 1 - (u - .5) / .12 : 0; p['shL.r'] = .5 * q; p['elL.r'] = -.2 * q; w('torso.r', .05 * (1 - q)); w('head.r', .05 * (1 - q)); f.mouth = q > .4 ? 'grit' : 'rest'; break; } // 帳本舉起來、重重蓋下去
    case 'read': w('head.r', .04 + Math.sin(c * 1.6) * .05); f.mouth = Math.sin(c * 9) > -.2 ? 'talk' : 'rest'; break;
    case 'inspect': w('torso.r', .07); w('head.r', .06 + Math.sin(c * 1.1) * .03); w('browR.y', -7); w('browL.y', 3); break;
    case 'salute': w('torso.r', .1); w('head.r', .1); f.eyes = 'shut'; break;
  }
  // 稅單直直垂下來；手的位置變低，紙就短一點
  const dn = /down|prone|fall/.test(anim), sum = (p['hip.r'] || 0) + (p['torso.r'] || 0) + p['shR.r'] + p['elR.r'] + p['hand.r']; p['weapon.r'] = dn ? .0 : -sum - (p['root.r'] || 0); p['weapon.sy'] = dn ? .42 : Math.max(.3, Math.min(1.1, (1505 - GRIP[1] - at(p)[1]) / (1392 - GRIP[1])));
};
const P = poser({ legL, legR, armL, armR, carry: 1, armLk: 0, armRk: 0, wristL: 0, hipCheer: 1, sit: 180, squash: .0, spread: .42, stride: .7, lie: -220, after }), base = shower();
export const pose = (p, f, A) => { f.clock = A.clock; P(p, f, A); }, show = f => base(f); export { BLEND };
