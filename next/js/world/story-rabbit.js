// 神祕兔子（垂眼壞笑、缺一角的耳朵、靛藍包袱、伸出手掌）：關節和會晃的地方。外形在 story-rabbit-art.js（照牠自己的立繪）
// 耳朵分兩段晃；受傷時耳朵垂下來、眼睛擠成一團、手腳亂踢；偷到東西時嘴裡叼著一顆小麵包
import { D } from './story-rabbit-art.js';
import { faces, parts, poser, shower, rig, mixS, SW, ss, softArm, openArm, nearArm, chat, BLEND as B0 } from './story-ink.js';
const S = 1.25, F = faces({ L: [506, 521, 70, 30, .02], R: [635, 495, 17, 20, 0], M: [606, 600, 58, 38, -.08], lash: '#33203c', lid: '#efe0e2' });
const legL = [[300, 1200], [306, 1330], [276, 1440]], legR = [[560, 1220], [552, 1344], [592, 1440]], armL = [[400, 784], [352, 928], [352, 1048]], armR = [[680, 800], [768, 760], [840, 680]];
// 小麵包（叼在嘴邊）
const O = s => s.split(' ').map(t => { const m = t.endsWith('!') ? '!' : '', [u, v] = t.replace('!', '').split(','); return `${+u - 92},${+v + 22}${m}`; }).join(' ');
const bun = b => { b.shape(O('726,600 736,548 784,516 846,518 890,556 900,610 878,658 826,684 768,676 734,646'), '#fbdfa6', { ink: 6.5, inkC: '#6b3a28' }).sh(O('726,620 780,646 850,640 900,600 880,660 826,686 768,678 734,648'), '#eeb872', .95, .2).sh(O('760,664 820,664 880,636 860,674 826,686 776,682'), '#b9743c', .7, .1).soft(708, 572, 44, 20, '#fff8e4', .95).st([O('784,548 800,540 812,554'), O('840,552 856,560 850,576'), O('806,584 822,578 834,590'), O('768,586 780,596')], 9, '#e36a84', { taper: 0 }); };
export const PARTS = [...parts(D, [
  ['tail'], ['bundle', { s: 1.05 }], ['earF', { s: 1.05 }], ['legW', { use: 'legR' }], ['legR'], ['armR', { s: 1.1 }], ['legL'], ['body', { s: 1.05 }], ['armL', { s: 1.1 }], ['earN', { s: 1.05 }],
  ['face', { s: 1.15 }], ['eyeL', { s: 1.4 }], ['eyeR', { s: 1.4 }], ['mouth', { s: 1.3 }], ['FACES'], ['browL', { s: 1.3 }], ['browR', { s: 1.3 }],
], F), { name: 'bun', box: [622, 526, 820, 718], draw: bun, s: 1 }];
export const K = .00085, FOOT = [420, 1518], H = 1500, W = 860, VIEW = [-560, -560, 1640, 1640];
const R = rig({
  foot: FOOT, hip: [464, 1150], torso: [464, 1130], head: [480, 700], legL, legR, armL, armR, eyes: [[506, 521], [635, 495], [520, 450], [608, 448], [606, 600]], neckY: 700, hand: armR[2], weapon: armR[2], wpn: 'none',
  bones: { eN1: ['head', 400, 424], eN2: ['eN1', 296, 216], eF1: ['head', 512, 372], eF2: ['eF1', 570, 200], tl: ['hip', 248, 1130], bd: ['torso', 344, 752], bun: ['head', 634, 620] },
  skin: { face: 'head', body: (x, y) => { const h = ss((745 - y) / 60), w = ss((y - 1040) / 140); return [['head', h], ['torso', (1 - h) * (1 - w)], ['hip', (1 - h) * w]].filter(q => q[1] > .01); }, earN: (x, y) => { const a = ss((420 - y) / 60), b = ss((260 - y) / 120); return [['head', 1 - a], ['eN1', a * (1 - b)], ['eN2', a * b]].filter(q => q[1] > .01); }, earF: (x, y) => { const a = ss((375 - y) / 60), b = ss((240 - y) / 110); return [['head', 1 - a], ['eF1', a * (1 - b)], ['eF2', a * b]].filter(q => q[1] > .01); }, tail: 'tl', bundle: 'bd', bun: 'bun', armL: (x, y) => { const s = ss((y - 765) / 60), e = ss((y - 880) / 90); return [['torso', 1 - s], ['shL', s * (1 - e)], ['elL', s * e]].filter(q => q[1] > .01); }, armR: softArm('shR', 'elR', armR, 90),
    legL: { b: ['knL', 'ftL'], end: [270, 1518], k: .9 }, legR: { b: ['knR', 'ftR'], end: [740, 1495], k: .9 }, legW: { b: ['knW', 'ftW'], end: [740, 1495], k: .9 } },
  spring: { eN1: { w: 15, z: .26, g: .04, v: -.0001, vy: .0002, max: .4, wind: .012 }, eN2: { w: 12, z: .2, g: .03, v: -.0001, vy: .0004, max: .6, wind: .03 }, eF1: { w: 16, z: .26, g: .04, v: -.0001, vy: -.0002, max: .4, wind: .012 }, eF2: { w: 13, z: .2, g: .03, v: -.0001, vy: -.0004, max: .6, wind: .03 }, tl: { w: 20, z: .2, g: 0, v: .0001, vy: .0004, max: .4 }, bd: { w: 13, z: .2, g: .1, v: -.00006, vy: .0002, max: .2 }, bun: { w: 18, z: .2, g: .04, v: .0001, vy: -.0002, max: .2 } },
});
export const BONES = R.BONES, SKIN = R.SKIN, SPRING = R.SPRING, WARP = {};
export const BLEND = { ...B0, hurt: .06, run: .07, alert: .06, tongue: .09, carry: .1 };
const arm = openArm({ walk: [.2, .1, 0], run: [-.1, 0, 0], cheer: [-.75, -.3, 0], happy: [-.4, -.1, 0], tongue: [-.55, -.2, 0], carry: [.15, .1, 0], alert: [.5, .3, 0], cast: [-.6, -.2, 0], sing: [-.3, 0, 0], shock: [-.5, -.2, 0], panic: [-.6, -.2, 0], jump: [-.5, -.2, 0], fly: [-.5, -.2, 0], pull: [.3, .2, 0], sad: [.6, .3, 0], rest: [.6, .3, 0], kneel: [.6, .3, 0], down: [.9, .4, 0], prone: [.9, .4, 0], fall: [.9, .4, 0] });
const near = nearArm({ cheer: [1.0, .6], happy: [.3, .15], tongue: [-.35, -1.5], carry: [-.3, -.8], alert: [.1, .05], shock: [.9, .5], panic: [1.2, .6], jump: [.8, .5], fly: [.9, .5], pull: [-.8, -.6], attack: [-.6, -.6], run: [-.2, -.5], cast: [.8, .4] }, { swing: .3, lie: [-.2, 0] });
const MAP = { carry: 'idle', alert: 'shock', tongue: 'happy' };
const P = poser({ legL, legR, armL, armR, carry: 1, armLk: 0, armRk: 0, wristL: 0, hipCheer: 1, sit: 70, squash: 0, spread: 0, stride: .55, lie: -300 }), base = shower({ L: ['legL'], W: ['legW'] });
export const pose = (p, f, A) => {
  const an = A.anim, c = A.clock, w = (n, v) => { p[n] = (p[n] || 0) + v; }; P(p, f, MAP[an] ? { ...A, anim: MAP[an] } : A); const k = arm(p, an, c); near(p, an, c, k); chat(p, f, an, c); f.bun = an === 'carry';
  if (/idle|sit|guard/.test(an)) { const q = c % 5.2; if (q < .3) w('eN2.r', Math.sin(q / .3 * Math.PI) * -.45); if (q > 1.2 && q < 1.45) w('eF2.r', Math.sin((q - 1.2) / .25 * Math.PI) * .4); } // 耳朵抖一下
  switch (an) {
    case 'carry': { const b = Math.sin(c * 8); w('head.r', -.04 + b * .025); w('head.y', b * 6); w('eN1.r', -b * .05); w('eF1.r', b * .05); break; }
    case 'walk': case 'run': case 'panic': { const q = an === 'walk' ? .5 : 1, h = Math.abs(Math.sin(A.u * Math.PI * 2)); w('root.y', -h * 90 * q); w('eN1.r', -.35 * q); w('eN2.r', -.2 * q); w('eF1.r', -.45 * q); w('eF2.r', -.2 * q); w('tl.r', .2 * h); break; } // 一蹦一蹦，耳朵往後飄
    case 'alert': w('eN1.r', .16); w('eN2.r', .14); w('eF1.r', -.08); p['eN1.sy'] = p['eF1.sy'] = 1.05; break;
    case 'cheer': case 'happy': case 'tongue': case 'sing': { const b = Math.sin(c * 8); w('eN1.r', b * .1); w('eF1.r', b * .1); w('tl.r', Math.sin(c * 20) * .16); if (an === 'tongue') { w('head.r', b * .05); f.mouth = 'shout'; } break; }
    case 'hurt': { const z = Math.sin(c * 17); w('eN1.r', -.5 + z * .05); w('eN2.r', -.5); w('eF1.r', .42 + z * .05); w('eF2.r', .5); w('head.r', z * .05); p['shR.r'] = -.5 - z * .2; p['elR.r'] = -.2; p['shL.r'] = .9 + z * .2; p['elL.r'] = .4; w('ftL.r', z * .15); w('ftR.r', -z * .15); f.eyes = 'hurt'; f.mouth = 'hurt'; f.sweat = true; break; } // 被打到：耳朵垂下來、手腳亂踢
    case 'sad': case 'rest': case 'kneel': w('eN1.r', -.45); w('eN2.r', -.35); w('eF1.r', .4); w('eF2.r', .3); break;
    case 'down': case 'prone': case 'fall': w('eN1.r', -.25); w('eF1.r', .2); break;
  }
};
export const show = f => ({ ...base(f), bun: f.bun ? 0 : 1 });
