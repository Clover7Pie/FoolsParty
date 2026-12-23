// 繪本風的穀倉幽靈（原稿像素，尾巴尖 y=1100，臉朝右）。
// 白裡透藍的一團，戴著田裡稻草人掉的破草帽，頭頂一撮捲毛從破洞鑽出來。先兇一秒鐘，裝不下去就露出本性：圓眼睛、一顆虎牙。
import { mix } from './story-paint.js';
const C = { m: '#d9e9ff', l: '#fbfdff', s: '#abcaf4', d: '#7ba4e2', x: '#5c82c8', k: '#3f5890' }, NV = '#232c5c', ST = { m: '#e8bf68', l: '#fbe2a0', d: '#c08a42', x: '#93602f', k: '#69432a' }, RB = { m: '#6a7fc0', d: '#4b5a99', l: '#95a8dc' };
// 往下漸漸變透明（顏色和線一起）
export const fade = (b, y0, y1, k = .62) => { for (const c of [b.a, b.b]) { c.save(); c.globalCompositeOperation = 'destination-out'; const g = c.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, `rgba(0,0,0,${k})`); c.fillStyle = g; c.fillRect(-400, y0, 2200, y1 - y0 + 400); c.restore(); } };
const P2 = a => a.map(p => `${(+p[0]).toFixed(1)},${(+p[1]).toFixed(1)}${p[2] ? '!' : ''}`).join(' '), el = (x, y, rx, ry, n = 12) => P2(Array.from({ length: n }, (_, i) => { const a = i / n * Math.PI * 2; return [x + Math.cos(a) * rx, y + Math.sin(a) * ry]; }));
function body(b) {
  b.shape('510,150 650,170 756,250 806,370 808,500 786,610 768,710 752,800 716,890 664,964 600,1024 520,1074 420,1098! 470,1044 466,1000 430,950 372,890 322,810 290,720 258,630 226,520 220,400 250,280 330,196 420,158', C.m, { ink: 6.5, inkC: C.k });
  b.sh('216,380 260,420 290,560 330,700 392,830 470,930 520,1010 470,1100 400,1100 440,1020 380,920 300,800 240,640 210,480', C.s, .95, .2).sh('812,430 790,560 740,720 690,850 620,960 540,1040 440,1100 560,1080 680,980 760,840 800,640 820,500', C.s, .8, .2).sh('216,440 246,520 290,680 350,820 430,930 470,1000 440,1040 380,930 300,820 240,660', C.d, .55, .15);
  // 布一樣的皺褶、往下飄的水痕
  b.sh(['430,780 456,800 500,900 520,980 490,1010 452,900', '620,770 640,790 630,880 590,970 570,960 606,870'], C.d, .5, .15).st(['540,800 556,880 548,970', '700,640 690,740 656,850'], 12, C.l, { alpha: .8 });
  b.ln(['436,770 470,850 508,960', '634,760 634,850 590,960', '330,720 370,810 430,890', '736,700 716,800 670,890'], 3.6, C.x, { alpha: .75 });
  b.soft(400, 330, 130, 150, C.l, 1).soft(560, 560, 220, 90, C.l, .7).soft(520, 240, 240, 70, C.d, .6); // 帽子下面的影子
  fade(b, 700, 1090, .7);
}
// 手：短短胖胖、像袖口的布，三個圓指頭
const arm = far => b => { const f = far ? mix(C.m, C.s, .6) : C.m, X = far ? x => 1050 - x : x => x, P = a => a.split(' ').map(t => { const [u, v] = t.split(','); return `${X(+u)},${v}`; }).join(' '); b.shape(P('330,560 300,556 262,590 226,650 190,706 166,752 164,786 184,800 200,790 208,816 232,826 250,806 264,820 288,812 296,780 316,720 346,650'), f, { ink: 6, inkC: C.k }).sh(P('262,590 226,650 190,706 166,752 164,790 184,802 200,792 210,818 230,806 220,760 250,690 290,610'), far ? C.d : C.s, .85, .2).ln([P('200,790 208,766 220,752'), P('250,806 252,780 260,764')], 3.6, C.x).soft(X(290), 660, 34, 60, C.l, .8); b.b.save(); b.b.globalCompositeOperation = 'destination-out'; const g = b.b.createRadialGradient(X(336), 600, 14, X(336), 600, 66); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(.6, 'rgba(0,0,0,.9)'); g.addColorStop(1, 'rgba(0,0,0,0)'); b.b.fillStyle = g; b.b.fillRect(X(336) - 80, 520, 160, 160); b.b.restore(); };
const curl = b => b.shape('520,140 494,96 500,52 536,28 580,34 598,66 580,92 556,82! 566,66 552,56 534,66 532,94 556,140', C.m, { ink: 5.5, inkC: C.k }).sh('520,140 498,96 504,60 524,60 520,96 540,140', C.s, .9, .1);
function hat(b) { // 破草帽：編線、破洞、缺角的帽簷、藍灰色緞帶
  b.shape('196,300 214,262 280,232 360,216 640,190 740,196 812,214 850,246! 826,258 836,280! 800,288 730,286 620,268 500,268 380,286 300,312 262,340! 250,318 226,334! 212,312', ST.m, { ink: 6, inkC: ST.k });
  b.sh('190,310 300,300 390,276 500,258 620,258 730,276 850,270 830,300 700,300 500,280 380,300 260,350', ST.d, .8, .2).st(['220,292 300,264 400,246 500,238 620,236 740,242 820,250', '240,312 320,286 420,264', '640,254 740,262 820,268'], 5, ST.l, { alpha: .85 });
  for (let i = 0; i < 17; i++) { const x = 226 + i * 37, y = 282 - Math.sin(i / 16 * Math.PI) * 48; b.ln(`${x},${y - 16} ${x + 10},${y + 26}`, 2.8, ST.x, { alpha: .75 }); }
  b.shape('344,246 356,180 394,124 460,96 500,92! 506,122 530,132 546,114 570,128 584,94! 640,108 680,150 702,214 700,240 620,232 500,232 420,238', ST.m, { ink: 6, inkC: ST.k });
  b.sh('340,250 358,176 396,122 430,110 410,170 402,240', ST.d, .8, .2).sh('640,104 684,150 706,240 660,240 660,180', ST.d, .55, .2).st(['400,150 450,120 490,112', '390,178 470,150 560,148 660,170', '600,116 650,142'], 6, ST.l, { alpha: .9 }).ln(['384,196 470,166 580,162 688,190', '408,132 440,160 450,232', '520,140 520,232', '610,112 616,160 612,232', '470,102 476,160 480,232', '660,136 664,232'], 2.8, ST.x, { alpha: .75 });
  b.sh('340,250 350,204 500,184 640,184 698,202 706,246 620,236 500,234 420,240', RB.m, 1, .25).sh('340,252 348,228 500,212 640,212 704,228 706,250 500,242', RB.d, .8, 0).st('360,212 500,196 640,196 690,208', 5, RB.l, { taper: 0 }).ln(['350,206 500,186 640,186 698,204'], 3.4, '#33406e', { taper: 0 });
  b.cur = null; b.ln(['226,334 204,356', '262,340 258,370', '836,280 866,284', '846,248 876,240', '500,92 484,72', '584,94 602,74'], 5, ST.k, { free: true, taper: 3 }).ln(['226,334 210,350', '262,340 259,362', '836,280 858,283', '846,248 868,242'], 2.6, ST.l, { free: true, taper: 3 });
  b.shape('690,196 716,176 748,180 752,204 728,216 700,214', RB.m, { ink: 4.6, inkC: '#33406e' }).shape('716,210 740,212 764,250 752,262! 742,256! 730,268! 712,236', RB.m, { ink: 4.6, inkC: '#33406e' }).sh('716,214 730,240 734,264 712,240', RB.d, .8, 0);
}
// ---------- 臉 ----------
const eye = (cx, cy, rx, ry) => b => { b.shape(el(cx, cy, rx, ry, 14), NV, { ink: 0, line: false }).grad(0, cy - ry, 0, cy + ry, [[0, '#1b2150'], [.5, '#2f4488'], [.8, '#4f7ac8'], [1, '#9ad0f4']]).dot(cx - rx * .3, cy - ry * .42, rx * .36, '#ffffff', { ry: ry * .27 }).dot(cx + rx * .34, cy + ry * .3, rx * .17, '#ffffff', { ry: ry * .13 }).dot(cx, cy + ry * .74, rx * .5, '#c4ecff', { ry: ry * .16, alpha: .8 }); };
const eN = eye(484, 446, 43, 60), eF = eye(678, 434, 35, 56);
const scaryEyes = b => { // 空洞的眼窩＋冷冷的光
  b.shape('404,374! 452,410 520,440 552,456! 546,510 512,544 460,540 418,500 400,440', '#1a1f4a', { ink: 5, inkC: '#141836' }).soft(480, 480, 60, 50, '#3a3f8a', .8).dot(494, 482, 15, '#ff5a6e').dot(494, 482, 7, '#ffe0c8');
  b.shape('768,358! 730,398 676,426 636,444! 642,500 670,532 716,524 752,484 768,428', '#1a1f4a', { ink: 5, inkC: '#141836' }).soft(706, 470, 50, 46, '#3a3f8a', .8).dot(690, 470, 13, '#ff5a6e').dot(690, 470, 6, '#ffe0c8'); };
const scaryMouth = b => { b.shape('420,588! 470,612 540,620 620,612 700,588 742,564! 744,640 716,704 660,744 584,756 508,742 452,696 424,640', '#1a1f4a', { ink: 6, inkC: '#141836' }).soft(590, 700, 110, 50, '#5a4a9a', .9);
  b.sh(['446,600! 470,656! 498,616!', '508,617! 534,668! 562,620!', '574,620! 602,666! 628,611!', '638,610! 662,654! 690,592!', '700,588! 716,626! 732,570!', '470,712! 492,676! 516,744!', '536,752! 560,706! 590,756!', '606,754! 632,704! 662,744!', '676,734! 696,684! 716,702!'], '#f4faff', 1, .1); };
const eyeShut = b => b.ln('440,452 462,470 494,474 526,458', 11, NV, { free: true, taper: 0 }).ln('648,442 668,458 694,458 712,444', 10, NV, { free: true, taper: 0 });
const eyeHappy = b => b.ln('440,466 460,430 490,420 520,436 532,464', 12, NV, { free: true, taper: 0 }).ln('646,454 662,420 686,412 706,428 714,452', 11, NV, { free: true, taper: 0 });
const eyeHurt = b => { b.ln('440,404 496,440 536,452! 494,468 444,502', 12, NV, { free: true, taper: 0 }).ln('720,396 680,428 646,440! 684,458 722,490', 11, NV, { free: true, taper: 0 }); b.shape('430,500 446,526 446,560 430,572 414,560 414,528', '#8fc8f4', { ink: 4, inkC: C.k }).shape('728,486 744,512 744,544 728,556 712,544 712,514', '#8fc8f4', { ink: 4, inkC: C.k }); };
const mSmile = b => { b.shape('540,556! 580,572 630,566 660,548! 654,592 626,620 590,622 554,598', '#7a3a6a', { ink: 5, inkC: NV }).sh('566,610 596,590 634,594 636,626 580,630', '#f28aa4', 1, 0).sh('556,558! 584,566! 572,592!', '#ffffff', 1, 0).ln('556,560 572,592! 584,568', 3, NV); };
const mTongue = b => { b.ln('536,560 574,582 624,578 664,552', 9, NV, { free: true, taper: 0 }); b.shape('600,580 640,570 652,602 640,636 616,640 600,614', '#f28aa4', { ink: 5, inkC: '#8a3a5e' }).ln('622,582 628,614', 3.4, '#c4607e'); };
const mWob = b => b.ln('536,590 556,568 578,592 600,568 622,590 644,566 664,584', 9, NV, { free: true, taper: 0 });
const mO = b => b.shape(el(604, 584, 26, 32), '#7a3a6a', { ink: 5, inkC: NV }).sh(el(606, 602, 18, 12), '#f28aa4', 1, 0);
const blush = b => { b.cur = null; b.soft(426, 530, 50, 30, '#ff9db4', 1).soft(738, 512, 40, 27, '#ff9db4', 1); b.a.save(); b.a.restore(); };

export const SIZE = [1050, 1140];
export const PARTS = [
  ['armF', [694, 540, 896, 836], arm(true), .85], ['curl', [482, 18, 610, 150], curl], ['body', [206, 138, 822, 1112], body, .9], ['blush', [370, 494, 784, 566], blush],
  ['eyeN', [434, 380, 534, 512], eN, 1.2], ['eyeF', [636, 372, 720, 496], eF, 1.2], ['scaryE', [394, 350, 778, 552], scaryEyes, 1.05], ['scaryM', [410, 556, 754, 766], scaryMouth, 1.05],
  ['eyeShut', [430, 432, 722, 486], eyeShut], ['eyeHappy', [430, 402, 724, 476], eyeHappy], ['eyeHurt', [406, 386, 750, 580], eyeHurt], ['mSmile', [532, 538, 668, 632], mSmile, 1.2], ['mTongue', [526, 540, 672, 648], mTongue, 1.1], ['mWob', [526, 556, 674, 602], mWob], ['mO', [572, 546, 636, 622], mO],
  ['hat', [184, 60, 886, 378], hat], ['armN', [154, 540, 356, 836], arm(false)],
].map(([name, box, draw, s = 1]) => ({ name, box, draw, s }));
export const HIDE = ['scaryE', 'scaryM', 'eyeShut', 'eyeHappy', 'eyeHurt', 'mTongue', 'mWob', 'mO'];
export const SCALE = .74, AW = 1024, H = 1082, W = 760, K = 1.86 / H, FOOT = [520, 1100], VIEW = [-60, -160, 1110, 1200];
export const BONES = {
  root: [null, 520, 1100], body: ['root', 520, 640], face: ['body', 580, 480], eyeN: ['face', 484, 446], eyeF: ['face', 678, 434], mouth: ['face', 602, 580], scary: ['face', 580, 540], hat: ['body', 520, 250], curl: ['body', 530, 150], armN: ['body', 326, 600], armN2: ['armN', 250, 690], armF: ['body', 724, 600], armF2: ['armF', 800, 690], tail: ['body', 520, 760],
};
export const SKIN = { armF: { b: ['armF', 'armF2'], end: [848, 810], k: .8 }, armN: { b: ['armN', 'armN2'], end: [202, 810], k: .8 }, curl: 'curl', body: 'body', blush: 'face', eyeN: 'eyeN', eyeF: 'eyeF', scaryE: 'scary', scaryM: 'scary', eyeShut: 'face', eyeHappy: 'face', eyeHurt: 'face', mSmile: 'mouth', mTongue: 'mouth', mWob: 'mouth', mO: 'mouth', hat: 'hat' };
// 下半身像布一樣飄：越下面擺得越大，移動時整條往後拖
export const WARP = { body: (x, y, ch, A) => { const t = Math.max(0, (y - 620) / 480); if (!t) return [x, y]; const q = Math.pow(t, 1.5), ph = (ch.wph || 0) - y * .0085; return [x + Math.sin(ph) * q * 62 * (ch.wave ?? 1) + (A.spr.tail?.x || 0) * 420 * q + (x - 530) * q * (ch.flare || 0), y - Math.abs(A.spr.tail?.x || 0) * 130 * q + Math.cos(ph * 1.2 + x * .01) * q * 14]; } };
export const SPRING = { tail: { w: 8, z: .3, g: .35, v: .0002, vy: .0001, max: .8, wind: .04, shear: 1 }, hat: { w: 13, z: .2, g: 0, v: -.00004, vy: .0001, max: .14 }, curl: { w: 13, z: .14, g: 0, v: -.0002, vy: .0004, max: .5, wind: .08 }, armN2: { w: 12, z: .22, g: 0, v: .00014, vy: .0002, max: .4 }, armF2: { w: 12, z: .22, g: 0, v: .00014, vy: -.0002, max: .4 } };
export const BLEND = { attack: .05, hurt: .06, idle: .16 };
const cl = (v, a, b) => (v < a ? a : v > b ? b : v), sm = t => { t = cl(t, 0, 1); return t * t * (3 - 2 * t); }, seg = (u, ...k) => { for (let i = 0; i < k.length - 2; i += 2) if (u <= k[i + 2]) return k[i + 1] + (k[i + 3] - k[i + 1]) * sm((u - k[i]) / (k[i + 2] - k[i] || 1)); return k[k.length - 1]; };
export function pose(p, f, { anim, t, clock, small, blink, actor }) {
  if (!actor.ghostMat) { actor.ghostMat = 1; actor.mat.alphaTest = .02; actor.u.uInk.value.set(.27, .36, .62); actor.u.uOut.value = 2; } // 淡入淡出要平順，外框用藍的
  const w = (n, v) => { p[n] = (p[n] || 0) + v; }, br = Math.sin(clock * 2.6); f.face = 'cute'; f.eyes = 'open'; f.mouth = 'smile';
  Object.assign(p, { 'body.sy': 1 + br * .022, 'body.sx': 1 - br * .018, 'body.r': Math.sin(clock * 1.3) * .035, 'face.y': -br * 5, 'hat.y': -br * 5 - 2, wph: clock * 3.4, wave: 1, flare: 0, 'armN.r': .12 + br * .1, 'armF.r': -.12 - br * .1 }); const e = 1 + small * .2; for (const n of ['eyeN', 'eyeF', 'mouth']) p[n + '.sx'] = p[n + '.sy'] = e;
  const scare = k => { f.face = 'scary'; w('armN.r', 1.75 * k); w('armF.r', -1.75 * k); w('armN2.r', .5 * k); w('armF2.r', -.5 * k); w('body.r', .12 * k); p['body.sx'] += .1 * k; p['body.sy'] += .08 * k; w('hat.y', -46 * k); w('hat.r', -.1 * k); w('curl.y', -20 * k); p.flare = .5 * k; p.wave = 1.6; p['scary.sx'] = p['scary.sy'] = 1 + .16 * k + Math.sin(clock * 34) * .012; w('face.x', Math.sin(clock * 41) * 3); };
  switch (anim) {
    case 'attack': case 'cast': case 'shoot': case 'shock': scare(seg(t, 0, 0, .13, 1.2, .24, 1)); break;
    case 'hurt': case 'run': case 'walk': case 'panic': case 'fly': case 'down': case 'fall': { // 被吼回來：眼淚汪汪、手亂揮
      const z = Math.sin(clock * 19); f.eyes = anim === 'walk' ? 'open' : 'hurt'; f.mouth = 'wob'; w('armN.r', 1.7 + z * .4); w('armF.r', -1.7 + z * .4); w('body.r', .2 + z * .03); w('hat.y', -30 + z * 6); w('hat.r', z * .06); p.wave = 1.9; p.wph = clock * 9; w('body.sy', .05); break; }
    case 'cheer': case 'happy': { const z = Math.abs(Math.sin(clock * 6)); f.eyes = 'happy'; w('armN.r', 1.5 + z * .3); w('armF.r', -1.5 - z * .3); w('body.y', -z * 30); break; }
    default: { // 先兇一下（剛冒出來、剛嚇完人），然後就裝不下去了
      const op = actor.opacity ?? 1; if (op < .88 || t < .22) { scare(1); break; }
      const c = (t - .2) % 6; if (t < 1.1) { f.eyes = 'happy'; f.mouth = 'tongue'; w('armN.r', .5); w('armN2.r', .7); w('face.r', .05); w('hat.y', seg(t, .2, -46, .34, 8, .5, 0)); w('hat.r', seg(t, .2, -.1, .36, .1, .6, 0)); }
      else if (c > 2.2 && c < 3.6) { f.eyes = 'happy'; w('armF.r', -1.75); w('armF2.r', -.3 + Math.sin(clock * 11) * .4); w('body.r', -.05); } // 揮揮手
      else { const g = Math.sin(clock * .9); p['eyeN.x'] = g * 7; p['eyeF.x'] = g * 6; if (c > 4.6 && c < 5.2) f.mouth = 'o'; } }
  }
  if (blink && f.eyes === 'open') f.eyes = 'shut';
}
export function show(f) { const h = {}, S = f.face === 'scary'; for (const n of ['eyeN', 'eyeF', 'eyeShut', 'eyeHappy', 'eyeHurt', 'mSmile', 'mTongue', 'mWob', 'mO', 'scaryE', 'scaryM']) h[n] = 1; h.blush = S ? 1 : 0; if (S) { h.scaryE = h.scaryM = 0; return h; } if (f.eyes === 'open') h.eyeN = h.eyeF = 0; else h['eye' + f.eyes[0].toUpperCase() + f.eyes.slice(1)] = 0; h['m' + f.mouth[0].toUpperCase() + f.mouth.slice(1)] = 0; return h; }
