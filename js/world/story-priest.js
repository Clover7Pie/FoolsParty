// 祭司（垂尖帽掛鈴鐺、淡紫頭髮、紫色披帶、彎鉤長杖，愛睏）：外形在 story-priest-art.js（照他自己的立繪），動作的底在 story-body.js
// 站著時長杖立在地上。長袍蓋住腿，蹲下時長袍跟著縮短。自己的動作：bell 搖帽子上的鈴　doze／sleep 站著打瞌睡　wake 驚醒　bless 舉杖祝福　pray 低頭合掌
import { D } from './story-priest-art.js';
import { faces, SW } from './story-ink.js';
import { body, seg, L, PI, BLEND as B0 } from './story-body.js';
const at = { L: [461, 222, 25, 14, -.12], R: [527, 211, 13, 11, -.1], M: [522, 288, 21, 18, -.1], lash: '#3a2734', lid: '#eeaa8a' }, F = faces(at), mix = (a, b, f) => (x, y) => { const k = Math.max(0, Math.min(1, f(x, y))); return [[b, k], [a, 1 - k]].filter(q => q[1] > .01); };
const low = n => (x, y) => { const a = Math.max(0, Math.min(1, (y - 690) / 60)), b = Math.max(0, Math.min(1, (y - 980) / 260)); return [['torso', 1 - a], ['sk', a * (1 - b)], [n, a * b]].filter(q => q[1] > .01); };
const M = body({
  D, F, foot: [440, 1512], hip: [465, 720], tor: [465, 700], head: [430, 350], legL: [[400, 780], [330, 1120], [285, 1440]], legR: [[540, 780], [550, 1120], [545, 1440]], legY: [780, 780],
  armL: [[330, 470], [262, 690], [208, 850]], armR: [[600, 540], [680, 610], [775, 560]], eyes: [[461, 222], [527, 211], [450, 182], [520, 176], [522, 288]], neckY: 370,
  arm: { from: 'L', J: [[330, 470], [262, 690], [208, 850]], up: ['foreL', 'upL'], hard: ['foreL'], own: 'handL', W: 80 }, shA: [334, 474], shB: [574, 478],
  orig: { A: ['upL', 'foreL', 'handL'], B: ['upR', 'foreR', 'fistR'] }, hand: { S: { m: '#fcc5a4', l: '#ffe2cc', d: '#e39c80', k: '#4a2820' }, k: .84, bare: 1 }, held: { part: 'staff', by: 'B', at: [808, 700], tip: -PI / 2 + .05 }, plant: 'B', walkTip: .06,
  order: [['foreR', {}], 'upR', 'ARMS', 'lining', 'bootL', 'bootR', 'neck', 'robe', 'belt', 'sash', 'stoR', 'stoL', ['face', { s: 1.2 }], ['eyeL', { s: 1.7 }], ['eyeR', { s: 1.7 }], ['mouth', { s: 1.5 }], 'FACES', ['browL', { s: 1.4 }], 'hairF', ['ear', { s: 1.1 }], ['bell', { s: 1.1 }], 'hat', 'foreL', 'upL', ['handL', { s: 1.1 }], 'staff', ['fistR', { s: 1.1 }]],
  bones: { sk: ['hip', 465, 730], sb: ['sk', 470, 960], ss: ['sk', 560, 760], sl: ['sk', 430, 960], sr: ['sk', 630, 960], hm: ['head', 400, 160], h2: ['hm', 240, 130], h3: ['h2', 200, 220], bl: ['h3', 172, 280], hb: ['head', 330, 290], hf: ['head', 540, 150] },
  skin: {
    robe: low('sb'), lining: 'sb', belt: 'hip', sash: (x, y) => (y < 770 ? [['hip', 1]] : [['ss', 1]]), stoL: low('sl'), stoR: low('sr'), neck: mix('torso', 'head', (x, y) => (390 - y) / 60), hat: (x, y) => { const a = Math.max(0, Math.min(1, (300 - x) / 80)) * (y > 40 ? 1 : .6), b = x < 250 ? Math.max(0, Math.min(1, (y - 150) / 90)) : 0; return [['hm', 1 - a], ['h2', a * (1 - b)], ['h3', a * b]].filter(q => q[1] > .01); }, bell: 'bl',
    hairF: (x, y) => { const a = Math.max(0, Math.min(1, (360 - x) / 70)) * (y > 240 ? 1 : 0), b = Math.max(0, Math.min(1, (x - 500) / 60)); return [['hb', a], ['hf', b * (1 - a)], ['head', (1 - a) * (1 - b)]].filter(q => q[1] > .01); }, ear: 'head',
    upL: mix('shL', 'elL', (x, y) => (y - 640) / 90), foreL: 'elL', handL: 'haL', upR: 'shR', foreR: 'elR', fistR: 'hand',
  },
  spring: { sb: { w: 8, z: .3, g: 0, v: .0001, max: .12, wind: .012 }, ss: SW(.14, .15, .02), sl: { w: 9, z: .28, g: 0, v: .00012, max: .14, wind: .014 }, sr: { w: 9, z: .28, g: 0, v: .00012, max: .14, wind: .014 }, h2: SW(.12, .1, .01), h3: SW(.26, .25, .02), bl: { w: 12, z: .12, g: .5, v: .0002, vy: .0001, max: .5, wind: .02 }, hb: SW(.1, .08), hf: SW(.09, .04) },
  K: .00114, H: 1500, W: 900, VIEW: [-600, -560, 1780, 1740], sweat: faces({ ...at, L: [461, 240, 25, 14, 0], R: [598, 180, 10, 10, 0] }).sweat,
  acts(X) {
    const { anim, t, clock, S1, w, p, f, hand, hold, free } = X; void L; void PI;
    switch (anim) {
      case 'doze': case 'sleep': { const k = (Math.sin(clock * 1.5) + 1) / 2, n = clock % 4.2 < .25 ? 1 : 0; w('head.r', .1 + k * .16 - n * .12); w('head.y', 8 + k * 12); w('torso.r', .03 + k * .03); f.eyes = 'shut'; f.mouth = k > .5 ? 'talk' : 'faint'; f.browA = -.08; return 1; }
      case 'wake': { const k = seg(t, 0, 0, .08, 1.2, .2, 1, .7, .6, 1, 0); w('head.y', -14 * k); w('torso.y', -8 * k); w('torso.x', S1(38) * 3 * k); f.eyes = 'open'; f.mouth = 'shout'; f.brow = -9 * k; for (const n of ['eyeL', 'eyeR']) { p[n + '.sx'] *= 1 + .15 * k; p[n + '.sy'] *= 1 + .5 * k; } f.sweat = 1; free(-.7, -.4, 'fist'); return 1; }
      case 'bell': { const s = S1(9); w('head.r', s * .12); w('head.x', s * 8); p['h3.r'] = -s * .5; p['bl.r'] = s * .8; f.eyes = 'happy'; f.mouth = 'talk'; return 1; }
      case 'bless': case 'cast': { const s = S1(2.4); hold(.95, -.22 + s * .02, -PI / 2 + .1); f.frontB = 1; w('head.r', -.05); w('torso.y', -6); f.eyes = 'shut'; f.mouth = 'talk'; return 1; }
      case 'pray': hand('A', .46, .1, 'own', { s: 1, a: -3.16 }); hand('B', .48, .14, 'none', { s: 1 }); // 兩手合掌：只看得到近的那隻手背，指尖朝上
        f.frontB = 1; f.lay = null; f.no = 1; w('head.r', .16); w('head.y', 12); w('torso.r', .04); f.eyes = 'shut'; f.mouth = 'talk'; return 1;
    } return 0;
  },
  after({ p, G, w, anim }) { // 長袍：人蹲低多少就縮多少；腳只在裙襬底下小步走
    const y = p['hip.y'] || 0; if (y > 20) { const k = Math.max(.3, 1 - (y - 14) / 690); p['sk.sy'] = k; p['sk.sx'] = 1 + (1 - k) * .3; }
    if (/walk|run|panic/.test(anim)) { for (const s of ['L', 'R']) { const c = s === 'L' ? 300 : 530; G[s][0] = c + (G[s][0] - c) * .55; G[s][1] = 1440 + (G[s][1] - 1440) * .5; } } void w;
  },
});
export const { PARTS, BONES, SKIN, SPRING, pose, show, HIDE, WARP, K, FOOT, H, W, VIEW } = M, BLEND = { ...B0 };
