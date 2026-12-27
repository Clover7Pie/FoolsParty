// 胖主廚（大廚師帽、翹鬍子、紅領巾、圍裙、湯杓）：外形在 story-cook-art.js（照他自己的立繪），動作的底在 story-body.js
// 站著時一手插腰一手舉湯杓。自己的動作：stir／work 湯杓往下攪大鍋（鍋子在右前方）　taste 舀一口嚐，約 1 秒時眼睛亮　chef 舉杓挺肚子得意　wipe 擦汗
import { D } from './story-cook-art.js';
import { faces, SW, rollSleeve, bareFore } from './story-ink.js';
import { body, seg, L, PI, BLEND as B0 } from './story-body.js';
const at = { L: [450, 262, 27, 16, 0], R: [508, 257, 14, 12, 0], M: [522, 348, 38, 26, -.1], lash: '#2c1a14', lid: '#e79a73', in: '#8a3230' }, F = faces(at), mix = (a, b, f) => (x, y) => { const k = Math.max(0, Math.min(1, f(x, y))); return [[b, k], [a, 1 - k]].filter(q => q[1] > .01); };
const SK = { m: '#fbb68d', l: '#ffd6b6', d: '#e0906c', k: '#4a2418' }, SC = { m: '#f5dfcc', l: '#fff0e2', d: '#cfb0a2', x: '#a38578', k: '#3c2a24' };
const M = body({
  D, F, foot: [450, 1512], hip: [470, 920], tor: [470, 890], head: [430, 430], legL: [[310, 960], [270, 1240], [265, 1430]], legR: [[590, 960], [560, 1240], [550, 1430]], legY: [960, 960],
  armL: [[250, 540], [100, 710], [230, 810]], armR: [[700, 540], [770, 600], [820, 480]], eyes: [[450, 262], [508, 257], [430, 226], [498, 220], [522, 348]], neckY: 440,
  arm: { len: [178, 178], make: (J, dir) => { const r = rollSleeve({ sh: J[0], el: J[1], dir, w0: 78, w1: 66, len: 62, half: 70, C: SC }); return [['fore', bareFore({ el: J[1], wr: J[2], w0: 56, w1: 38, C: SK }), 'el'], ['tube', r.tube, 'sh'], ['cuff', r.cuff, 'el']]; } }, shA: [262, 552], shB: [664, 548],
  orig: { A: ['upL', 'foreL', 'fistL'], B: ['upR', 'foreR', 'fistR'] }, hand: { S: SK, k: 1.04, bare: 1 }, held: { part: 'ladle', by: 'B', at: [851, 440], tip: -PI / 2 + .04 },
  wideX: 1.12,
  order: ['upR', 'foreR', 'ladle', ['fistR', { s: 1.05 }], 'ARMS', 'bootL', 'bootR', 'pantsR', 'pantsL', 'bow', 'torso', 'apron', 'face', ['eyeL', { s: 1.6 }], ['eyeR', { s: 1.6 }], ['mouth', { s: 1.4 }], 'FACES', ['stache', { s: 1.15 }], ['browL', { s: 1.4 }], ['browR', { s: 1.4 }], 'hairF', ['ear', { s: 1.1 }], 'hat', 'scarf', 'upL', 'foreL', ['fistL', { s: 1.05 }]],
  bones: { ap: ['hip', 500, 930], sc: ['torso', 530, 470], bw: ['hip', 215, 900], bw2: ['bw', 170, 970], hm: ['head', 380, 230], ht: ['hm', 330, 110], st: ['head', 590, 310] },
  skin: {
    torso: mix('torso', 'hip', (x, y) => (y - 800) / 100), apron: mix('hip', 'ap', (x, y) => (y - 960) / 200), bow: mix('bw', 'bw2', (x, y) => (y - 960) / 60), scarf: mix('torso', 'sc', (x, y) => (y - 480) / 60), hat: mix('hm', 'ht', (x, y) => (190 - y) / 120), hairF: 'head', ear: 'head', stache: mix('head', 'st', x => (x - 560) / 40),
    upL: 'shL', foreL: 'elL', fistL: 'haL', upR: 'shR', foreR: 'elR', fistR: 'hand',
  },
  spring: { ap: { w: 10, z: .3, g: 0, v: .0001, max: .1, wind: .008 }, sc: SW(.16, .15, .015), bw: SW(.1, .1), bw2: SW(.2, .15, .03), ht: { w: 13, z: .2, g: 0, v: .0001, vy: .0001, max: .09, wind: .004 }, st: SW(.08, .03) },
  K: .00114, H: 1506, W: 940, VIEW: [-600, -560, 1780, 1720], sweat: faces({ ...at, L: [450, 280, 27, 16, 0], R: [600, 238, 10, 10, 0] }).sweat,
  acts(X) {
    const { anim, t, clock, S1, w, f, G, rest, hand, hold } = X;
    switch (anim) {
      case 'stir': case 'work': { const a = clock * 5, x = Math.cos(a), y = Math.sin(a); hold(1.12 + x * .1, .12 + y * .05, PI / 2 - .12 - x * .22, { s: 1 }); w('torso.r', .05 + x * .02); w('hip.x', x * 6); w('head.r', .06); f.mouth = 'smile'; return 1; }
      case 'taste': { const k = seg(t, 0, 0, .4, 1, 1, 1, 1.35, .2), hap = t > .95; hold(L(1.1, .98, k), L(.3, -.1, k), L(1.2, -2.66, k), { s: 1 }); f.eyes = hap ? 'happy' : 'open'; f.mouth = !hap && t > .3 ? 'faint' : hap ? 'shout' : 'smile'; w('head.r', hap ? -.08 : .06); if (hap) { hand('A', -.4, -.62, 'fist', { s: -1 }); w('torso.y', -Math.abs(S1(8)) * 8); } return 1; }
      case 'chef': w('torso.r', -.05); w('head.r', -.05); w('torso.y', -Math.abs(S1(5)) * 5); rest.B = [S1(5) * .03, S1(5, .4) * .05, S1(5, .8) * .08]; return 1;
      case 'cheer': { const q = Math.abs(S1(8)); w('hip.y', -q * 24); G.L[1] -= q * 22; G.R[1] -= q * 22; w('torso.r', -.05); w('head.r', -.05); rest.B = [-.1 - q * .1, -.05, .1 * S1(8)]; hand('A', -.62, -.7 + q * .06, 'fist', { s: -1 }); f.eyes = 'happy'; f.mouth = 'shout'; f.brow = -5; return 1; }
      case 'wipe': hand('A', .22 + S1(7) * .1, -.66, 'back', { s: -1 }); f.sweat = 1; f.eyes = 'shut'; f.mouth = 'talk'; w('head.r', .06); return 1;
      case 'shock': case 'hurt': case 'panic': case 'fly': X.squint = 1; return 0;
    } return 0;
  },
  after({ f, p, squint, anim }) { if (anim === 'angry') { f.eyes = 'hurt'; f.brow = 20; f.browA = .42; } else if (anim === 'sad' || anim === 'no') { f.brow = 6; f.browA = -.34; } else if (anim === 'think') f.mouth = 'smile'; const y = p['hip.y'] || 0; if (y > 60) p['ap.sy'] = Math.max(.35, 1 - (y - 40) / 520); if (squint && f.eyes === 'open') f.eyes = 'hurt'; }, // 原圖笑瞇瞇，嚇到的時候要換眼睛
});
export const { PARTS, BONES, SKIN, SPRING, pose, show, HIDE, WARP, K, FOOT, H, W, VIEW } = M, BLEND = { ...B0 };
