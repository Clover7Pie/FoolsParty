// 海盜1，船長（三角帽、紅羽毛、紅大衣、金肩章、黃腰帶、彎刀、黑鬍子兩條辮）：外形在 story-pirate1-art.js（照他自己的立繪），動作的底在 story-body.js
// 站著時一手插腰、一手舉刀大吼
import { D } from './story-pirate1-art.js';
import { faces, SW, rollSleeve, placed, art } from './story-ink.js';
import { body, seg, L, PI, BLEND as B0 } from './story-body.js';
const at = { L: [480, 230, 22, 13, .05], R: [540, 220, 12, 10, .1], M: [538, 316, 38, 34, -.05], lash: '#201514', lid: '#dc8f6c' }, F = faces(at), cl = v => Math.max(0, Math.min(1, v)), mix = (a, b, f) => (x, y) => { const k = cl(f(x, y)); return [[b, k], [a, 1 - k]].filter(q => q[1] > .01); };
const tail = n => (x, y) => { const a = cl((y - 780) / 120), b = cl((y - 980) / 200); return [['torso', 1 - a], ['hip', a * (1 - b)], [n, a * b]].filter(q => q[1] > .01); };
const C1 = { m: '#ba443f', l: '#d4605a', d: '#8a2c33', x: '#6d2329', k: '#2c1614' }, C2 = { m: '#93333a', l: '#b04a4c', d: '#6d2329', x: '#5a1d24', k: '#2c1614' };
const M = body({
  D, F, foot: [510, 1514], hip: [540, 900], tor: [540, 860], head: [470, 430], legL: [[400, 980], [330, 1200], [300, 1440]], legR: [[660, 980], [610, 1200], [600, 1440]], legY: [1000, 1000],
  armL: [[210, 580], [120, 730], [230, 820]], armR: [[720, 580], [800, 650], [890, 530]], eyes: [[480, 230], [540, 220], [476, 212], [536, 206], [538, 316]], neckY: 440,
  arm: { len: [190, 190], make: (J, dir) => { const r = rollSleeve({ sh: J[0], el: J[1], dir, w0: 82, w1: 70, len: 82, half: 66, half2: 80, C: C1, C2, off: 74, band: 0 }), q = placed(...J[1], dir, 1), gold = (b, p) => b.ln(q(p), 19, C2.k, { free: true, taper: 0 }).ln(q(p), 12, '#e9a640', { free: true, taper: 0 }).ln(q(p), 3, '#f8cf7a', { free: true, taper: 0 }); return [['tube', r.tube, 'sh'], ['cuff', { ...r.cuff, draw: b => { r.cuff.draw(b); b.cur = null; gold(b, '-62,-82 0,-88 62,-82'); gold(b, '-74,-148 0,-155 74,-148'); b.cur = null; b.dot(...q('20,-118').split(',').map(Number), 10, C2.k).dot(...q('20,-118').split(',').map(Number), 7.5, '#f0b850'); } }, 'el']]; } }, shA: [236, 590], shB: [724, 580], top: [['epaL', { s: 1.05 }]],
  orig: { A: ['upL', 'cufL', 'fistL'], B: ['upR', 'handR'] }, hand: { S: { m: '#f3a883', l: '#ffcfae', d: '#d98763', k: '#3c1f18' }, k: 1.06 }, held: { part: 'sword', by: 'B', at: [920, 446], tip: -PI / 2 + .1 },
  wideX: 1.05,
  order: ['sword', 'upR', ['handR', { s: 1.05 }], 'epaR', 'ARMS', 'lining', 'feath', 'bootL', 'bootR', 'pantsL', 'pantsR', 'coatR', 'collR', 'shirt', 'belt', 'sash', 'hairB', 'coatL', ['knot', { s: 1.05 }], ['face', { box: D.face.b, s: 1.2, draw: b => { art(D.face)(b); b.cur = null; b.sh('484,292 520,276 576,274 590,304 586,346 560,362 526,356 500,338', '#f3a883', 1, 0).sh('488,290 530,276 580,276 588,296 540,300 500,306', '#d98763', .7, 0); b.cur = null; } }], ['eyeL', { s: 1.7 }], ['eyeR', { s: 1.7 }], ['mouth', { s: 1.4 }], 'FACES', 'beard', ['ear', { s: 1.1 }], ['braL', { s: 1.05 }], ['braR', { s: 1.05 }], ['stache', { s: 1.15 }], ['browL', { s: 1.4 }], ['browR', { s: 1.4 }], 'hat', 'upL', ['cufL', { s: 1.05 }], ['fistL', { s: 1.05 }]],
  bones: { c1: ['hip', 240, 960], c2: ['hip', 820, 940], c3: ['hip', 560, 960], kt: ['hip', 410, 920], bd: ['head', 560, 370], b1: ['bd', 540, 430], b2: ['bd', 630, 440], hb: ['head', 370, 310], hm: ['head', 460, 180], fe: ['hm', 340, 170], fe2: ['fe', 180, 150] },
  skin: {
    lining: mix('hip', 'c3', (x, y) => (y - 960) / 180), coatL: tail('c1'), coatR: tail('c2'), collR: 'torso', shirt: mix('torso', 'hip', (x, y) => (y - 800) / 80), belt: 'torso', sash: 'hip', knot: mix('hip', 'kt', (x, y) => (y - 930) / 60), epaL: 'torso', epaR: 'torso',
    hairB: mix('head', 'hb', x => (380 - x) / 120), beard: mix('head', 'bd', (x, y) => (y - 360) / 80), braL: 'b1', braR: 'b2', stache: 'head', ear: 'head', hat: 'hm', feath: mix('fe', 'fe2', x => (260 - x) / 120),
    upL: 'shL', cufL: 'elL', fistL: 'haL', upR: mix('shR', 'elR', x => (x - 760) / 60), handR: 'hand',
  },
  spring: { c1: { w: 9, z: .28, g: 0, v: .00014, max: .16, wind: .014 }, c2: { w: 9, z: .28, g: 0, v: .00014, max: .16, wind: .016 }, c3: { w: 9, z: .28, g: 0, v: .0001, max: .1, wind: .01 }, kt: SW(.2, .15, .02), bd: { w: 12, z: .28, g: .15, v: .00008, vy: .0001, max: .1, wind: .008 }, b1: SW(.22, .22, .03), b2: SW(.22, .22, .03), hb: SW(.12, .08), hm: { w: 20, z: .28, g: 0, v: .00004, vy: .00008, max: .05 }, fe: SW(.12, .05, .02), fe2: SW(.24, .05, .04) },
  K: .00116, H: 1512, W: 980, VIEW: [-600, -600, 1820, 1780], sweat: faces({ ...at, L: [480, 250, 22, 13, 0], R: [640, 230, 10, 10, 0] }).sweat,
  acts(X) {
    const { anim, u, t, S1, w, f, G, rest, hand, hold } = X, g = X.legR;
    switch (anim) {
      case 'run': { X.brave = 1; return 0; }
      case 'attack': { const k = seg(u, 0, 0, .3, -1, .46, 1, .72, .86, 1, 0), q = (k + 1) / 2; hold(L(.98, 1.1, q), L(-.7, .16, q), L(-PI / 2 - .75, .5, q)); w('torso.r', k * .12); w('hip.x', k * 34); w('hip.y', 14); G.R[0] = g[2][0] + 70 * q; G.L[0] -= 20; f.mouth = u > .25 && u < .6 ? 'rest' : 'grit'; f.browA = .12; return 1; }
      case 'cheer': { const q = Math.abs(S1(8)); w('hip.y', -q * 24); G.L[1] -= q * 22; G.R[1] -= q * 22; w('torso.r', -.05); w('head.r', -.05); rest.B = [-.1 - q * .1, -.05, .1 * S1(8)]; hand('A', -.62, -.7 + q * .06, 'fist', { s: -1 }); f.eyes = 'happy'; f.brow = -5; return 1; }
      case 'sad': f.lowered = 1; hold(.62, .8, 2.3); return 0;
    } void t; void rest; return 0;
  },
  after({ p, f }) { const y = p['hip.y'] || 0; if (y > 60) for (const n of ['c1', 'c2', 'c3']) p[n + '.sy'] = Math.max(.25, 1 - (y - 40) / 330); void f; },
});
export const { PARTS, BONES, SKIN, SPRING, pose, show, HIDE, WARP, K, FOOT, H, W, VIEW } = M, BLEND = { ...B0 };
