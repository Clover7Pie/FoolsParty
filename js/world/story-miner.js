// 礦工（黃安全帽、頭燈、紅鬍子兩條辮、十字鎬）：外形在 story-miner-art.js（照他自己的立繪），動作的底在 story-body.js
// 站著時左手握著立在地上的十字鎬。自己的動作：hammer／work 兩手舉鎬敲　carry 雙手抱重物小碎步　heavy 抱不動、發抖　lamp 扶著頭燈看遠方
import { D } from './story-miner-art.js';
import { faces, SW } from './story-ink.js';
import { body, seg, L, PI, BLEND as B0 } from './story-body.js';
const at = { L: [561, 311, 29, 17, .05], R: [635, 307, 14, 12, 0], M: [612, 394, 46, 24, .08], lash: '#2c1512', lid: '#c97a55' }, F = faces(at);
const M = body({
  D, F, foot: [560, 1484], hip: [570, 930], tor: [570, 900], head: [560, 480], legL: [[450, 945], [390, 1150], [370, 1400]], legR: [[720, 945], [715, 1160], [700, 1400]], legY: [960, 960],
  armL: [[395, 560], [330, 770], [230, 700]], armR: [[795, 610], [890, 770], [918, 948]], eyes: [[561, 311], [635, 307], [556, 276], [640, 278], [612, 394]], neckY: 520,
  arm: { from: 'R', J: [[792, 612], [890, 770], [918, 948]], up: ['upR', 'foreR', 'gcufR'], hard: ['gcufR'], own: 'fistR', W: 70 }, shA: [408, 588], shB: [786, 606], walkTip: -.5,
  orig: { A: ['upL', 'foreL', 'gcufL', 'fistL'], B: ['upR', 'foreR', 'gcufR', 'fistR'] }, hand: { S: { m: '#8a5442', l: '#a96b52', d: '#5c352f', k: '#2a1614', glove: true }, k: .98 },
  held: { part: 'pick', by: 'A', at: [226, 860], tip: -PI / 2 + .03 }, plant: 'A',
  order: ['upR', 'foreR', ['gcufR', { s: 1.05 }], ['fistR', { s: 1.1 }], 'ARMS', 'bootL', 'pantsL', 'bootR', 'pantsR', 'shirt', 'belt', 'vestR', 'vestL', 'hairB', ['face', { s: 1.2 }], ['eyeL', { s: 1.6 }], ['eyeR', { s: 1.6 }], ['mouth', { s: 1.4 }], 'FACES', 'beard', ['ear', { s: 1.1 }], ['braidL', { s: 1.05 }], ['braidR', { s: 1.05 }], ['stache', { s: 1.15 }], ['browL', { s: 1.4 }], ['browR', { s: 1.4 }], 'helm', ['lamp', { s: 1.1 }], 'upL', 'foreL', 'gcufL', 'pick', ['fistL', { s: 1.05 }]],
  bones: { bd: ['head', 620, 440], bA: ['head', 555, 530], bB: ['head', 735, 530], bA2: ['bA', 580, 610], bB2: ['bB', 748, 605], hb: ['head', 380, 380], hm: ['head', 500, 300] },
  skin: {
    shirt: 'torso', belt: 'hip', vestL: (x, y) => { const k = Math.max(0, Math.min(1, (y - 820) / 90)); return k ? [['hip', k], ['torso', 1 - k]].filter(q => q[1] > .01) : [['torso', 1]]; }, vestR: (x, y) => { const k = Math.max(0, Math.min(1, (y - 820) / 90)); return [['hip', k], ['torso', 1 - k]].filter(q => q[1] > .01); },
    beard: (x, y) => { const k = Math.max(0, Math.min(1, (y - 430) / 90)); return [['bd', k], ['head', 1 - k]].filter(q => q[1] > .01); }, braidL: (x, y) => { const k = Math.max(0, Math.min(1, (y - 580) / 60)); return [['bA2', k], ['bA', 1 - k]].filter(q => q[1] > .01); }, braidR: (x, y) => { const k = Math.max(0, Math.min(1, (y - 575) / 60)); return [['bB2', k], ['bB', 1 - k]].filter(q => q[1] > .01); }, hairB: 'hb', stache: 'head', helm: 'hm', lamp: 'hm',
    upL: 'shL', foreL: 'elL', gcufL: 'haL', fistL: 'haL', upR: (x, y) => { const k = Math.max(0, Math.min(1, (y - 720) / 90)); return [['elR', k], ['shR', 1 - k]].filter(q => q[1] > .01); }, foreR: 'elR', gcufR: 'elR', fistR: 'hand',
  },
  spring: { bd: { w: 12, z: .28, g: .2, v: .0001, vy: .0001, max: .14, wind: .01 }, bA: SW(.16, .25, .02), bB: SW(.16, .25, .02), bA2: SW(.3, .2, .04), bB2: SW(.3, .2, .04), hb: SW(.1, .06), hm: { w: 20, z: .28, g: 0, v: .00004, vy: .00008, max: .06 } },
  K: .00116, H: 1390, W: 940, VIEW: [-560, -470, 1760, 1700], sweat: faces({ ...at, L: [561, 330, 29, 17, 0], R: [712, 318, 10, 10, 0] }).sweat,
  acts({ anim, t, clock, S1, w, p, f, G, H, hand, hold, up }) {
    switch (anim) {
      case 'hammer': case 'work': { // 每 .75 秒一下，落在第 .36 秒
        const q = (t / .75) % 1, k = seg(q, 0, 0, .34, 1, .48, -1, .62, -.8, 1, 0), z = (k + 1) / 2; hold(L(.72, -.02, z), L(.46, -.42, z), seg(q, 0, -1.5, .34, -2.5, .48, .62, .62, .54, 1, -1.5), { s: 1 }); H.B = { join: L(.3, .3, z), h: 'grip', s: 1 }; f.frontB = 1; w('torso.r', L(.16, -.12, z)); w('hip.x', -k * 14); w('hip.y', L(34, 6, z)); G.L[0] -= 40; G.R[0] += 60; w('head.r', L(.04, -.06, z)); f.mouth = q > .3 && q < .6 ? 'shout' : 'rest'; if (q > .46 && q < .54) w('torso.y', 8); return 1; }
      case 'carry': case 'heavy': { const hv = anim === 'heavy', a = clock * 8, z = S1(40) * (hv ? .008 : 0); w('torso.r', -.1 + (hv ? .04 : Math.sin(a) * .02)); f.no = 1; hand('A', .5 + z, .62, 'back', { s: 1 }); hand('B', .98 + z, .58, 'back', { s: 1 }); f.frontB = 1; if (!hv) { G.L[1] -= Math.max(0, Math.sin(a)) * 34; G.R[1] -= Math.max(0, -Math.sin(a)) * 34; w('hip.y', 20 - Math.abs(Math.cos(a)) * 8); } else { w('hip.y', 60); G.L[0] -= 40; G.R[0] += 40; } f.sweat = 1; f.mouth = 'grit'; f.eyes = hv ? 'hurt' : 'open'; f.browA = -.14; return 1; }
      case 'lamp': hand('B', .5, -.98, 'fist', { s: 1 }); f.frontB = 1; w('head.r', -.05 + S1(1.2) * .05); w('torso.r', .05); return 1;
    } return 0;
  },
});
export const { PARTS, BONES, SKIN, SPRING, pose, show, HIDE, WARP, K, FOOT, H, W, VIEW } = M, BLEND = { ...B0 };
