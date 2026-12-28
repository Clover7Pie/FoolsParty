// 新郎（高帽、燕尾服、胸花、攤手邀請）：關節和會晃的地方。外形在 story-groom-art.js（照他自己的立繪）
// 燕尾服的上半和兩片尾巴用同一套權重，接縫不會裂開；兩隻袖子在手肘軟軟地彎
import { D } from './story-groom-art.js';
import { faces, parts, poser, shower, cloth, rig, mixS, SW, ss, softArm, openArm, nearArm, chat, BLEND } from './story-ink.js';
const S = 1.25, F = faces({ L: [458, 201, 27, 16, .02], R: [520, 197, 15, 17, 0], M: [506, 251, 28, 17, -.14], lash: '#2b1f1c', lid: '#cf8a68' });
const legL = [[452, 730], [384, 1080], [360, 1410]], legR = [[544, 730], [500, 1080], [482, 1392]], armL = [[348, 402], [284, 606], [212, 815]], armR = [[616, 402], [684, 545], [810, 448]];
const leg = s => (x, y) => { const a = ss((y - 740) / 150), b = ss((y - 1020) / 120); return [['hip', 1 - a], ['th' + s, a * (1 - b)], ['kn' + s, a * b]].filter(q => q[1] > .01); }, tail = (x, y) => { const a = ss((y - 540) / 90), b = ss((y - 690) / 280); return [['torso', 1 - a], ['hip', a * (1 - b)], ['skirt', a * b]].filter(q => q[1] > .01); };
export const PARTS = parts(D, [
  ['coatR'], ['coatL'], ['bootW', { use: 'bootR' }], ['pantsW', { use: 'pantsR' }], ['bootR'], ['pantsR'], ['bootL'], ['pantsL'], ['handR', { s: 1.15 }], ['upR'], ['neck', { s: 1.05 }], ['vest', { s: 1.05 }], ['coat'], ['cor', { s: 1.2 }], ['handL', { s: 1.15 }], ['upL'],
  ['face', { s: S }], ['eyeL', { s: 1.5 }], ['eyeR', { s: 1.5 }], ['mouth', { s: 1.4 }], ['FACES'], ['browL', { s: 1.4 }], ['browR', { s: 1.4 }], ['ear', { s: 1.1 }], ['hairF', { s: 1.1 }], ['hat', { s: 1.1 }],
], F);
export const K = .0011, FOOT = [430, 1512], H = 1505, W = 780, VIEW = [-560, -560, 1640, 1640];
export const { BONES, SKIN, SPRING } = rig({
  foot: FOOT, hip: [490, 660], torso: [490, 620], head: [460, 300], legL, legR, armL, armR, eyes: [[458, 201], [520, 197], [465, 176], [521, 170], [506, 251]], neckY: 318, hand: armR[2], weapon: armR[2], wpn: 'none',
  bones: { hb: ['head', 380, 200] },
  skin: { coat: tail, coatL: tail, coatR: tail, vest: tail, cor: 'torso', hat: 'head', ear: 'head', hairF: mixS('head', 'hb', (x, y) => Math.min((395 - x) / 50, (y - 190) / 60)), pantsL: leg('L'), pantsR: leg('R'), pantsW: leg('W'), upL: softArm('shL', 'elL', armL, 130), handL: 'haL', upR: softArm('shR', 'elR', armR, 110), handR: 'hand' },
  spring: { hb: SW(.12, .08), skirt: { w: 9.5, z: .26, g: .5, v: .00015, max: .24, wind: .007, shear: 1 } },
});
const sk = cloth(700, 1170, 450); export const WARP = { coat: sk, coatL: sk, coatR: sk, vest: sk };
const arm = openArm({ walk: [.3, 0, 0], run: [.15, -.2, 0], cheer: [-.4, -.35, -.1], happy: [-.15, -.15, 0], cast: [-.45, -.3, -.1], sing: [-.2, 0, 0], shock: [-.2, -.4, -.1], panic: [-.4, -.4, 0], jump: [-.4, -.3, 0], fly: [-.4, -.3, 0], point: [-.12, .08, 0], give: [-.12, .08, 0], shoot: [-.12, .08, 0], attack: [-.2, .1, 0], hurt: [.15, 0, .05], guard: [.1, -.1, 0], sit: [.15, 0, 0], rest: [.5, .3, .08], kneel: [.5, .3, .08], sad: [.6, .4, .1], down: [1.1, .5, .08], prone: [1.1, .5, .08], fall: [1.1, .5, .08] });
const near = nearArm({ cheer: [.95, .7], happy: [.3, .2], cast: [.75, .45], shock: [.7, .5], panic: [1, .7], jump: [.8, .5], fly: [.8, .5], run: [.1, -.5], hurt: [.25, .1], guard: [-.1, -.5] }, { swing: .22, lie: [-.3, 0] });
const after = (p, f, anim) => { const c = f.clock || 0, k = arm(p, anim, c); near(p, anim, c, k); chat(p, f, anim, c); };
const P = poser({ legL, legR, armL, armR, carry: 1, armLk: 0, armRk: 0, wristL: 0, sit: 330, squash: .0, spread: .06, stride: .8, lie: -170, after }), base = shower();
export const pose = (p, f, A) => { f.clock = A.clock; P(p, f, A); }, show = f => base(f); export { BLEND };
