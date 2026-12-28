// 小孩1（舉木劍的紅髮小孩）：關節和會晃的地方。外形在 story-kid1-art.js（照他自己的立繪）
// 近的那隻手一直握著木劍，舉高、放低都是整隻手臂一起；遠的那隻手叉腰
import { D } from './story-kid1-art.js';
import { faces, parts, poser, shower, rig, mixS, SW, ss, BLEND } from './story-ink.js';
const S = 1.25, F = faces({ L: [530, 404, 44, 38, 0], R: [650, 392, 17, 33, .1], M: [622, 490, 38, 38, 0], lash: '#2b1f1c', lid: '#e0a078' });
const legL = [[430, 880], [345, 1140], [290, 1440]], legR = [[600, 900], [615, 1140], [620, 1440]], armL = [[405, 640], [290, 575], [212, 500]], armR = [[680, 670], [770, 755], [690, 850]];
const leg = s => (x, y) => { const a = ss((y - 890) / 150), b = ss((y - 1130) / 90) * .7; return [['hip', 1 - a], ['th' + s, a * (1 - b)], ['kn' + s, a * b]].filter(q => q[1] > .01); };
// 往前劈的時候用的短袖：跟著上臂，肩膀圓圓的、袖口有一圈米色滾邊
const SLV = (() => { const o = [434, 664], a = Math.atan2(armL[1][1] - armL[0][1], armL[1][0] - armL[0][0]), c = Math.cos(a), n = Math.sin(a), q = L => L.map(([u, v]) => `${(o[0] + c * u - n * v).toFixed(1)},${(o[1] + n * u + c * v).toFixed(1)}`).join(' '); return { box: [300, 520, 530, 770], s: 1.1, draw: b => {
  b.shape(q([[-62, 0], [-54, 34], [-26, 56], [20, 62], [78, 64], [84, 30], [84, -30], [78, -62], [20, -60], [-26, -54], [-54, -34]]), '#c4564c', { ink: 5, inkC: '#46231f' }).sh(q([[-60, -2], [-54, -34], [-26, -54], [20, -60], [66, -62], [64, -36], [10, -32], [-30, -24]]), '#94403e', .85, .1).sh(q([[-20, 38], [30, 44], [60, 42], [30, 30]]), '#d96a5c', .7, .1).sh(q([[64, 63], [78, 64], [84, 30], [84, -30], [78, -62], [64, -61], [69, -30], [69, 30]]), '#f0d6ba', 1, 0).ln([q([[64, 63], [69, 30], [69, -30], [64, -61]])], 4, '#46231f', { taper: 0 }).ln([q([[-10, -8], [20, -14], [46, -10]]), q([[0, 20], [24, 22]])], 3.4, '#7a3030', { taper: 3 }); } }; })();
export const PARTS = parts(D, [
  ['bootW', { use: 'bootR' }], ['pantsW', { use: 'pantsR' }], ['bootR'], ['pantsR'], ['bootL'], ['pantsL'], ['rope', { s: 1.1 }], ['hairB', { s: 1.05 }], ['neck', { s: 1.05 }], ['upR'], ['shirt'], ['foreR', { s: 1.05 }], ['handR', { s: 1.15 }], ['pouch', { s: 1.05 }],
  ['face', { s: S }], ['eyeL', { s: 1.5 }], ['eyeR', { s: 1.5 }], ['mouth', { s: 1.4 }], ['FACES'], ['browL', { s: 1.4 }], ['browR', { s: 1.4 }], ['ear', { s: 1.1 }], ['hairF', { s: 1.1 }],
  ['foreL', { s: 1.05 }], ['upL'], ['slvL', SLV], ['sword', { s: 1.05 }], ['handL', { s: 1.15 }],
], F);
export const K = .00094, FOOT = [450, 1510], H = 1400, W = 760, VIEW = [-600, -600, 1720, 1660];
export const { BONES, SKIN, SPRING } = rig({
  foot: FOOT, hip: [530, 880], torso: [530, 850], head: [560, 575], legL, legR, armL, armR, eyes: [[530, 404], [650, 392], [512, 338], [648, 322], [622, 490]], neckY: 600, hand: armR[2], weapon: armR[2], wpn: 'none',
  bones: { hairl: ['head', 360, 370], hairt: ['head', 560, 215], hairr: ['head', 690, 330], pouch: ['hip', 410, 860], rope: ['hip', 495, 900] },
  skin: { shirt: mixS('torso', 'hip', (x, y) => (y - 800) / 90), upL: 'shL', slvL: 'shL', foreL: mixS('shL', 'elL', (x, y) => (320 - x) / 60), handL: 'haL', sword: 'haL', upR: 'torso', foreR: 'torso', handR: 'torso', ear: 'head', hairB: 'head', pouch: 'pouch', rope: mixS('hip', 'rope', (x, y) => (y - 905) / 40), pantsL: leg('L'), pantsR: leg('R'), pantsW: leg('W'),
    hairF: (x, y) => { const r = ss((x - 670) / 50), l = ss((390 - x) / 110) * (1 - r), t = ss((215 - y) / 60) * (1 - l) * (1 - r); return [['hairl', l], ['hairr', r], ['hairt', t], ['head', Math.max(0, 1 - l - r - t)]].filter(a => a[1] > .01); } },
  spring: { hairl: SW(.12, .08), hairt: SW(.2, .06, .012), hairr: SW(.14, .08), pouch: { w: 12, z: .25, g: .6, v: .00012, max: .16 }, rope: SW(.14, .3, .01) },
});
// 握劍的手：[肩膀, 手肘, 手腕] 比原圖多轉多少（負的是放低、正的是往前揮）
const ARM = { walk: [-.35, -.2, .35], run: [-.45, -.25, .3], guard: [-.2, .1, .25], hurt: [-.5, -.2, .1], sit: [-.55, -.25, .5], rest: [-.8, -.4, .7], kneel: [-.8, -.4, .7], point: [.1, .08, .32], give: [-.4, -.2, .3], shoot: [.1, .08, .32], sad: [-1, -.5, .6], down: [-1.35, -.75, -1.2], prone: [-1.35, -.75, -1.2], fall: [-1.35, -.75, -1.2] }, CUT = [[-.25, -.35, -.5], [2.66, .1, -.4]]; // 揮劍：往後收，再從頭上往前劈到胸前
const after = (p, f, anim, u) => { const dn = /down|fall|prone/.test(anim), k = dn ? Math.max(0, Math.min(1, (p['root.r'] || 0) / -1.44)) : 1; let [a, b, c] = ARM[anim] || [0, 0, 0]; if (anim === 'attack') { const q = f.u < .25 ? f.u / .25 : f.u < .38 ? 1 : f.u < .48 ? 1 - (f.u - .38) / .05 : -1, t = q > 0 ? CUT[0] : CUT[1], m = Math.abs(q); [a, b, c] = t.map(v => v * m); } else if (/cheer|happy|cast|sing|jump|fly|panic/.test(anim)) { const w = Math.sin((p.wph || 0) * 1.5); a = .08 + w * .08; c = w * .14; } p['shL.r'] = a * k; p['elL.r'] = b * k; p['haL.r'] = c * k; f.chop = a > 1; p['shR.r'] = p['elR.r'] = p['hand.r'] = 0; };
const P = poser({ legL, legR, armL, armR, carry: 1, armLk: 0, armRk: 0, wristL: 0, sit: 250, stride: .8, lie: -320, after }), base = shower();
export const pose = (p, f, A) => { f.u = A.u; P(p, f, A); }, show = f => { const h = base(f); h.upL = f.chop ? 1 : 0; h.slvL = f.chop ? 0 : 1; return h; }; export { BLEND };
