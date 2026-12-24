// 遊俠 A（綠髮、羽毛帽、弓）：關節和會晃的地方。外形在 story-ranger-art.js（照他自己的立繪）；弓弦和箭另外畫，射箭時弦會被手拉開
import { D } from './story-ranger-art.js';
import { faces, parts, poser, shower, cloth, rig, mixS, SW, ss, palmFist, backFist, palmBox, placed, skinOf, BLEND } from './story-ink.js';
const S = 1.25, F = faces({ L: [518, 268, 38, 27, .02], R: [614, 270, 17, 23, .04], M: [576, 336, 34, 24, .06], lash: '#33281f', lid: '#c07a52' }), SK = skinOf(D.foreL.f, '#5b3526'), GL = { m: '#6f4936', l: '#8b6049', d: '#523427', k: '#3f281f' }, HL = [322, 768, .757];
const STR = [[804, 212], [795, 300], [780, 440], [765, 600], [757, 700], [756, 790], [758, 1000], [763, 1256]], strX = y => { for (let i = 1; i < STR.length; i++) if (y <= STR[i][1]) { const [a, b] = STR[i - 1], [c, d] = STR[i]; return a + (c - a) * (y - b) / (d - b); } return 763; };
const string = b => { const s = STR.map(p => p.join(',')).join(' '), o = { free: true, taper: 0 }; b.ln(s, 7, '#5a3c28', o).ln(s, 3.4, '#ecd3a6', o); };
const arrow = b => { b.ln('2012,30 2400,30', 9, '#4d3020', { free: true, taper: 0 }).ln('2012,30 2400,30', 4.6, '#b98250', { free: true, taper: 0 }); for (const s of [-1, 1]) b.shape(`2020,${30 + s * 3}! 2036,${30 + s * 17} 2088,${30 + s * 17}! 2076,${30 + s * 3}!`, '#f3e2cc', { ink: 4, inkC: '#5a3c28' }); b.shape('2392,18! 2440,30! 2392,42! 2400,30', '#c9ccd2', { ink: 4.4, inkC: '#3f3436' }); };
export const PARTS = parts(D, [
  ['hatU'], ['hairB'], ['capeB'], ['quiv'], ['pantsW', { use: 'pantsR' }], ['bootW', { use: 'bootR' }], ['pantsL'], ['bootL'], ['pantsR'], ['bootR'], ['flap'], ['neck'], ['torso'], ['belt'], ['pouch'],
  ['foreR'], ['slR'], ['bow'], ['string', { box: [745, 206, 812, 1262], draw: string }], ['handR', { s: 1.2 }], ['ear'], ['face', { s: S }], ['blushL', { s: S }], ['eyeL', { s: 1.5 }], ['eyeR', { s: 1.5 }], ['mouth', { s: 1.4 }], ['FACES'], ['browL', { s: 1.4 }], ['browR', { s: 1.4 }], ['hairF', { s: 1.1 }], ['hatC'], ['feather', { tint: 1 }],
  ['foreL'], ['handL', { s: 1.15 }], ['slL'], ['capel'], ['brooch'], ['arrow', { box: [2004, 6, 2446, 54], draw: arrow }], ['palmL', { box: palmBox(...HL, 1.06), draw: palmFist(...HL, 1.06, SK, { G: GL }), s: 1.1 }], ['hookL', { box: palmBox(...HL, 1.3), draw: backFist(...HL, 1.06, SK, { G: GL, thumb: 0, hook: 1 }), s: 1.1 }], ['backL', { box: palmBox(...HL, 1.06), draw: backFist(...HL, 1.06, SK, { G: GL }), s: 1.1 }],
], F);
export const K = .00116, FOOT = [490, 1510], H = 1490, W = 780, VIEW = [-560, -560, 1640, 1640];
const legL = [[410, 940], [380, 1190], [345, 1440]], legR = [[610, 940], [610, 1190], [610, 1440]], armL = [[345, 550], [240, 680], [322, 768]], armR = [[645, 530], [700, 750], [805, 690]], WAT = [857, 680];
const R = rig({
  foot: FOOT, hip: [560, 830], torso: [560, 760], head: [510, 420], legL, legR, armL, armR, eyes: [[518, 268], [614, 270], [534, 212], [614, 216], [576, 336]], neckY: 425, hand: [812, 688], weapon: WAT, wpn: 'bow', handF: x => (x - 772) / 26,
  bones: { hat: ['head', 480, 190], fe: ['hat', 385, 135], hairl: ['head', 360, 290], hairr: ['head', 640, 210], cape: ['torso', 300, 620], quiv: ['torso', 300, 500], cap: ['torso', 480, 500], pouch: ['hip', 420, 830], flap: ['hip', 570, 820] },
  skin: { hatU: 'hat', hatC: 'hat', feather: 'fe', capeB: mixS('torso', 'cape', (x, y) => (y - 640) / 220), quiv: 'quiv', flap: 'flap', pouch: 'pouch', string: 'weapon', arrow: 'weapon', capel: 'cap', brooch: 'cap', hairF: (x, y) => { const l = ss((350 - x) / 50), r = ss((x - 630) / 30) * ss((y - 170) / 40); return [['hairl', l], ['hairr', r], ['head', 1 - l - r]]; } },
  spring: { hat: { w: 15, z: .4, g: 0, v: .00004, vy: .00004, max: .05 }, fe: SW(.3, .06, .03), hairl: SW(.16), hairr: SW(.18), cape: { w: 9, z: .28, g: .5, v: .0002, max: .42, wind: .02 }, quiv: SW(.05, .1, .002), cap: SW(.05, .2, .004), pouch: { w: 12, z: .25, g: .6, v: .00012, max: .2 }, flap: SW(.12, .3, .006) },
});
export const { BONES, SKIN, SPRING } = R;
// 弦勾在右手的手指上：每一格用手和弓現在的位置算出該拉到哪裡
const tip = placed(...HL, 1.06)('0,-138').split(',').map(Number), nock = A => { const b = A.rig.bi, h = A.M[b.elL], m = A.M[b.weapon], X = h[0] * tip[0] + h[2] * tip[1] + h[4] - m[4], Y = h[1] * tip[0] + h[3] * tip[1] + h[5] - m[5], q = m[0] * m[3] - m[1] * m[2]; return [(m[3] * X - m[2] * Y) / q, (m[0] * Y - m[1] * X) / q]; };
export const WARP = {
  capeB: cloth(680, 1270, 480),
  string: (x, y, ch, A) => { const d = ch.draw || 0; if (d < .01) return [x + Math.sin(y * .01 + (ch.wph || 0) * 60) * (ch.twang || 0) * 9 * Math.sin((y - 212) / 1044 * Math.PI), y]; const [nx, ny] = nock(A), t = y < ny ? (y - 212) / (ny - 212) : (1256 - y) / (1256 - ny), px = (y < ny ? 804 : 763) + (nx - (y < ny ? 804 : 763)) * Math.max(0, Math.min(1, t)); return [x + (px - strX(y)) * d, y]; },
  arrow: (x, y, ch, A) => { const [nx, ny] = nock(A), dx = 850 - nx, dy = 612 - ny, l = Math.hypot(dx, dy) || 1, k = (l + 60) / 430, c = dx / l, s = dy / l, u = (x - 2012) * k, v = y - 30; return [nx + u * c - v * s, ny + u * s + v * c]; },
};
const shot = ({ p, f, w, t, L, seg, armL, armR, foot, U, V, aim }) => { const k = seg(t, 0, 0, .09, 1), d = seg(t, 0, 0, .07, 0, .24, 1, .33, 1, .35, 0); f.draw = d; p.twang = seg(t, 0, 0, .34, 0, .36, 1, .8, 0); armR(L(V.u, .04, k), L(V.f, -.04, k)); aim(.03 * k);
  if (t < .08) armL(L(U.u, 1.0, k), L(U.f, -.1, k)); else armL(seg(t, .08, 1.0, .25, 2.72, .36, 2.72, .46, 2.95), seg(t, .08, -.1, .25, -.14, .36, -.14, .46, .1)); w('torso.r', -.05 * k); w('hip.x', 6 * k); w('hip.y', 18 * k); foot.R[0] = 60 * k; foot.L[0] = -30 * k; w('head.r', .03 * k); f.brow = 3; f.browA = .06; p.draw = d; f.arrow = t > .1 && t < .34; f.hook = t > .05 && t < .7; };
export const pose = poser({ legL, legR, armL, armR, pole: 1, poleW: .5, shot, wristL: .1, sit: 300, wAt: WAT }), base = shower({ palm: ['handL', 'palmL', 'backL'] }), show = (f, A) => { const h = base(f, A); h.arrow = f.arrow ? 0 : 1; h.hookL = f.hook ? 0 : 1; if (f.hook) h.handL = h.palmL = h.backL = 1; return h; }; export { BLEND };
