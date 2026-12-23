// 繪本風的暴走野豬：形狀、顏色、線條、骨架、動作（座標是 1400×1040 的原稿像素，腳底 y=980，臉朝右）。
import { mix, hash, parse } from './story-paint.js';
const C = { fur: '#9d6845', furL: '#cd9c6c', furD: '#6e4435', furX: '#4a2b26', belly: '#dcb080', mane: '#5e372d', maneL: '#95603f', maneD: '#38211f', nose: '#e6a08c', noseL: '#f7c3ae', noseD: '#b5695e', tusk: '#fdeecb', tuskD: '#d2ab7c', hoof: '#54403a', hoofL: '#80655a', mud: '#6a4a34', mudL: '#8c6848', leaf: '#8a9a45', leafL: '#b9c16a', red: '#a23c34' };
const EDG = '#4f2d23', IN = '#5a3527';
// 毛：順著方向畫很多短的收尖筆觸
function fur(b, x0, y0, x1, y1, n, ang, cols, len = 30, w = 5, seed = 1, alpha = .55) { const P = []; for (let i = 0; i < n; i++) { const x = x0 + (x1 - x0) * hash(i, seed), y = y0 + (y1 - y0) * hash(i, seed + 1), a = (typeof ang === 'function' ? ang(x, y) : ang) + (hash(i, seed + 2) - .5) * .5, l = len * (.6 + hash(i, seed + 3) * .8), c = cols[Math.floor(hash(i, seed + 4) * cols.length)], ex = x + Math.cos(a) * l, ey = y + Math.sin(a) * l, bx = (x + ex) / 2 - Math.sin(a) * l * .14, by = (y + ey) / 2 + Math.cos(a) * l * .14; P.push([`${x},${y} ${bx},${by} ${ex},${ey}`, w * (.6 + hash(i, seed + 5) * .7), c]); } for (const [p, k, c] of P) b.st(p, k, c, { alpha }); return b; }
const spl = (b, x, y, r, s) => { const p = []; for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283, k = r * (.7 + hash(i, s) * .6); p.push(`${(x + Math.cos(a) * k * 1.25).toFixed(0)},${(y + Math.sin(a) * k * .8).toFixed(0)}`); } b.sh(p.join(' '), C.mud, .85, .3); b.sh(p.map(q => { const [X, Y] = q.split(',').map(Number); return `${(x - r * .15 + (X - x) * .45).toFixed(0)},${(y - r * .15 + (Y - y) * .4).toFixed(0)}`; }).join(' '), C.mudL, .6, 0); };

// 沿著一條線長出毛尖（回傳路徑文字）：amp 毛長、lean 往前或往後倒；正的 amp 長在線的左手邊
function tufts(path, step, amp, lean, seed) { const p = parse(path), out = []; let d = 0, next = 0, i = 0; for (let k = 1; k < p.length; k++) { const a = p[k - 1], q = p[k], l = Math.hypot(q.x - a.x, q.y - a.y); while (d + l >= next) { const t = (next - d) / (l || 1), x = a.x + (q.x - a.x) * t, y = a.y + (q.y - a.y) * t, ux = (q.x - a.x) / l, uy = (q.y - a.y) / l, z = amp * (.55 + hash(i, seed) * .8), g = step * lean * (.6 + hash(i, seed + 3) * .7); out.push(`${x.toFixed(1)},${y.toFixed(1)}`, `${(x + ux * (step * .5 + g) + uy * z).toFixed(1)},${(y + uy * (step * .5 + g) - ux * z).toFixed(1)}!`); next += step * (.75 + hash(i, seed + 7) * .5); i++; } d += l; } const q = p[p.length - 1]; out.push(`${q.x},${q.y}`); return out.join(' '); }
const tuftShade = (b, top, bottom, c, al, step = 34, amp = 20, lean = -.3, seed = 5) => b.sh(tufts(top, step, amp, lean, seed) + ' ' + bottom, c, al, .2);

// 一撮毛：底部寬、往一邊彎、收成尖；一撮疊一撮才像真的鬃毛
function clump(b, x, y, ang, len, w, bend, c, hl, dk, ink = 5.5) {
  const dx = Math.cos(ang), dy = Math.sin(ang), nx = -dy, ny = dx, P = (t, o) => `${(x + dx * len * t + nx * (o * w + bend * t * t)).toFixed(1)},${(y + dy * len * t + ny * (o * w + bend * t * t)).toFixed(1)}`;
  b.shape(`${P(-.12, -.5)} ${P(.22, -.56)} ${P(.62, -.33)} ${P(1, 0)}! ${P(.58, .3)} ${P(.2, .54)} ${P(-.12, .5)}`, c, { ink, inkC: EDG });
  b.sh(`${P(-.12, .06)} ${P(.3, .16)} ${P(.98, 0)}! ${P(.56, .4)} ${P(.2, .7)} ${P(-.12, .6)}`, dk, .6, .1).st(`${P(.06, -.3)} ${P(.4, -.26)} ${P(.8, -.06)}`, w * .17, hl, { alpha: .75 }).ln([`${P(.1, .1)} ${P(.45, .1)} ${P(.78, .03)}`], 2.6, EDG, { alpha: .6 });
}
const SPINE = '222,420 262,356 330,292 420,238 520,200 620,182 720,184 810,204 890,240 960,300';
// 沿著背脊種一排：n 撮、off 往身體裡縮多少、dir 朝外的角度偏移（往尾巴倒）
function row(b, n, off, dir, len, w, bend, cols, sd, from = 0, to = 1) { const p = parse(SPINE), out = []; for (let i = 0; i < n; i++) { const u = from + (to - from) * (i + (hash(i, sd) - .5) * .5) / (n - 1), k = Math.max(1, Math.min(p.length - 2, Math.round(u * (p.length - 1)))), a = p[k - 1], q = p[k + 1], t = Math.atan2(q.y - a.y, q.x - a.x), nx = Math.sin(t), ny = -Math.cos(t), z = .55 + .5 * Math.sin(Math.PI * Math.min(1, Math.max(0, u * .86 + .1))); out.push([p[k].x - nx * off, p[k].y - ny * off, t - Math.PI / 2 + dir + (hash(i, sd + 1) - .5) * .26, len * z * (.8 + hash(i, sd + 2) * .45), w * (.8 + hash(i, sd + 3) * .5), bend * (.6 + hash(i, sd + 4) * .8), cols[i % cols.length]]); } return out; }
const CM = [C.mane, mix(C.mane, C.maneL, .35), mix(C.mane, C.maneD, .3)];
function mane(b) { for (const [x, y, a, l, w, k, c] of row(b, 13, 18, -.42, 172, 74, -34, [CM[2], CM[0]], 31, .02, .98)) clump(b, x, y, a, l, w, k, c, C.maneL, C.maneD); for (const [x, y, a, l, w, k, c] of row(b, 15, 34, -.62, 122, 68, -30, [CM[1], CM[0], CM[1]], 57, .03, .97)) clump(b, x, y, a, l, w, k, c, mix(C.maneL, C.furL, .3), C.maneD); }
function maneF(b) { // 蓋在背上的一層：往下披，把身體上緣蓋掉
  b.shape('212,430 262,356 330,292 420,238 520,200 620,182 720,184 810,204 890,240 960,300 900,330 780,268 640,240 500,254 380,306 290,376 236,440', C.mane, { line: false });
  for (const [x, y, a, l, w, k, c] of row(b, 17, 26, Math.PI + .62, 98, 62, 26, [CM[0], CM[1], CM[2]], 83, .02, .98).reverse()) clump(b, x, y, a, l, w, k, c, C.maneL, C.maneD, 5);
  for (const [x, y, a, l, w, k, c] of row(b, 14, 8, Math.PI + .9, 74, 56, 22, [CM[1], CM[0]], 97, .05, .97).reverse()) clump(b, x, y, a, l, w, k, c, mix(C.maneL, C.furL, .35), C.maneD, 4);
}
function body(b) {
  const rump = tufts('226,372 172,448 150,540 158,630 196,716 256,784', 76, -30, .28, 21), belly = tufts('330,836 440,876 560,896 700,892 820,860', 70, -20, -.2, 25);
  b.shape('960,330 900,236 800,186 690,166 570,172 450,206 330,270 ' + rump + ' ' + belly + ' 920,800 990,700 1010,560 1000,440', C.fur, { ink: 7.5, inkC: EDG });
  b.soft(540, 330, 330, 130, C.furL, .75, -.12).soft(270, 460, 120, 130, C.furL, .55, -.5).soft(640, 880, 360, 90, C.belly, .7);
  // 大塊的暗面：邊緣是一撮一撮的毛
  tuftShade(b, '150,600 230,660 330,700 450,730 580,742 700,730 790,690 850,610 880,500 890,400', '1020,360 1030,700 940,820 800,900 500,910 300,850 180,740', C.furD, .5, 44, 26, -.2, 41);
  tuftShade(b, '830,360 840,460 830,560 800,650 770,740 760,850', '900,880 1030,800 1030,340', C.furX, .42, 40, 30, .2, 47);
  tuftShade(b, '330,790 440,826 560,846 700,842 800,816', '830,860 700,930 560,930 430,900 320,846', C.belly, .75, 46, 16, 0, 44);
  tuftShade(b, '250,420 330,384 440,350 560,336 680,340 780,366', '780,330 680,290 560,280 430,300 320,350 240,410', C.furL, .5, 42, -24, .2, 53);
  // 後腿的輪廓
  b.ln(['414,520 452,560 466,640 452,720', '452,560 480,556'], 6, IN, { alpha: .75 }).sh('466,600 486,680 470,770 440,800 456,720', C.furD, .6, .1);
  fur(b, 180, 370, 860, 820, 90, (x, y) => 2.6 - (x - 500) / 1100 - (y - 500) / 900, [C.furL, C.furD, C.furL, C.furX, C.furD], 46, 9, 11, .5);
  for (const [x, y, k] of [[300, 520, 0], [360, 600, 1], [560, 560, 0], [640, 650, 1], [700, 470, 0], [520, 690, 1], [240, 640, 0], [600, 440, 1], [390, 470, 1]]) b.sh(tufts(`${x + 44},${y} ${x},${y + 6} ${x - 44},${y - 4}`, 26, -24, .1, x) + ` ${x},${y - 12}`, k ? C.furD : C.furL, .6, .1);
  spl(b, 330, 730, 46, 3); spl(b, 262, 676, 20, 5); spl(b, 610, 824, 38, 7); spl(b, 684, 794, 15, 9);
  b.ln('600,428 640,462 690,476', 8, '#ecbf9c', { alpha: .95 }).ln(['620,430 614,462', '646,446 642,480', '672,456 672,488'], 5, '#ecbf9c', { alpha: .95 });
}
function tail(b) { b.shape('176,470 130,440 96,452 84,486 104,512 134,500 126,482 114,486! 118,470 140,470 170,500', C.fur, { ink: 6, inkC: EDG }).st('150,462 116,452 98,476', 7, C.furL, { alpha: .7 }); b.shape('112,480 88,458 52,440! 58,470 26,474! 48,494 28,524! 66,516 72,544! 94,520 116,506', C.mane, { ink: 5.5, inkC: EDG }).st(['96,482 60,470', '94,494 54,500', '96,504 74,526'], 7, C.maneL, { alpha: .8 }); }
const leg = (x, far, s) => b => { // 短胖的腿：x 是中心；上端淡出，跟身體連在一起
  const m = far ? C.furD : C.fur, d = far ? C.furX : C.furD, P = a => a.map(([u, v]) => `${x + u},${v}`).join(' ');
  b.shape(P([[-84, 660], [84, 660], [92, 760], [72, 846], [60, 900], [66, 980], [-66, 980], [-62, 900], [-78, 836], [-98, 750]]), m, { line: false });
  b.sh(P([[16, 660], [94, 660], [94, 780], [70, 860], [64, 980], [16, 980], [30, 880], [38, 780]]), d, .6, .2);
  if (!far) b.soft(x - 40, 790, 42, 90, C.furL, .7); fur(b, x - 90, 700, x + 70, 880, 18, 1.7, far ? [C.furX, C.fur] : [C.furL, C.furD, C.furL], 40, 8, s, .55);
  // 膝蓋下面一圈往下垂的毛
  b.sh(tufts(P([[-84, 846], [0, 862], [84, 846]]), 30, 26, 0, s) + ' ' + P([[90, 980], [-90, 980]]), C.mud, .9, .3).sh(P([[-58, 900], [-30, 892], [-20, 916], [-52, 922]]), C.mudL, .6, 0);
  b.ln([P([[-97, 742], [-92, 790], [-76, 842], [-62, 900], [-64, 930]]), P([[92, 752], [86, 800], [70, 850], [60, 900], [64, 930]])], 7.5, EDG, { taper: 2 });
  for (const c of [b.a, b.b]) { c.save(); c.globalCompositeOperation = 'destination-out'; const g = c.createLinearGradient(0, 662, 0, 760); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(.3, 'rgba(0,0,0,.85)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(x - 130, 640, 260, 122); c.restore(); }
  b.shape(P([[-66, 922], [0, 914], [66, 922], [80, 958], [76, 982], [-76, 982], [-80, 958]]), far ? mix(C.hoof, '#2c1f22', .3) : C.hoof, { ink: 7, inkC: '#38221f' }).sh(P([[-62, 928], [-20, 922], [-26, 950], [-66, 960]]), C.hoofL, .8, .1).ln(P([[4, 918], [0, 948], [6, 980]]), 6, '#38221f', { taper: 0 }).st(P([[20, 928], [44, 932]]), 6, C.hoofL, { alpha: .6 });
};
function earF(b) { b.shape('1086,330 1096,262 1140,206 1186,190! 1196,250 1180,310 1146,350', C.furD, { ink: 6.5, inkC: EDG }).sh('1108,324 1122,268 1172,212 1176,262 1160,312 1140,336', C.noseD, .9, .3).sh('1120,320 1136,280 1168,232 1164,280 1144,324', C.nose, .7, 0); }
function earN(b) { b.shape('816,364 784,304 744,262 690,232! 700,276! 664,268! 672,330 712,392 772,434 828,424', C.fur, { ink: 7, inkC: EDG }).sh('706,262 744,292 782,342 804,384 776,404 730,378 698,334 690,300 706,300', C.noseD, .92, .3).sh('716,284 746,314 776,360 780,384 744,366 714,330', C.nose, .75, 0).st(['714,254 748,284 776,320'], 6, C.furL, { alpha: .7 }); fur(b, 780, 370, 820, 430, 10, 2, [C.furL, C.furD], 26, 5, 41, .7); }
function head(b) { // 頭：大圓臉＋往前突的嘴
  b.shape('822,350 880,296 960,266 1050,272 1124,314 1168,376 1196,440 1250,470 1312,506 1338,560 1326,626 1284,676 1220,706 1150,724 1100,742 1060,790! 1040,756 984,806! 966,762 890,796! 890,742 806,752! 830,694 742,676! 790,622 720,584! 772,540 720,484! 790,458', mix(C.fur, C.furL, .22), { ink: 8, inkC: EDG });
  b.soft(980, 350, 160, 80, C.furL, .85, .1).soft(1130, 640, 200, 100, C.belly, .85, .1).soft(860, 640, 90, 120, C.furD, .75, .2).soft(1000, 540, 120, 60, C.furL, .35).soft(1230, 540, 90, 70, C.belly, .6);
  b.sh(tufts('780,500 820,590 870,650 940,690 1010,706 1080,704', 40, 24, .1, 71) + ' 1160,690 1240,672 1320,620 1300,680 1220,716 1150,740 1060,800 960,816 800,770 720,680 700,560', C.furD, .55, .25);
  b.sh('840,350 890,310 962,284 1040,288 1100,320 1060,320 980,312 910,336 860,380', C.furL, .8, .1);
  // 眼睛周圍深一塊（看起來更兇）
  b.sh('880,470 910,420 970,402 1040,430 1052,480 1030,530 970,546 910,530', C.furD, .5, .2).sh('1080,462 1096,418 1140,406 1180,440 1190,484 1160,510 1110,506', C.furD, .5, .2);
  fur(b, 800, 290, 1120, 460, 42, (x, y) => -2.4 + (x - 800) / 420, [C.furL, C.furD, C.furX, C.furL], 34, 5.5, 51, .55); fur(b, 780, 480, 930, 740, 26, 2.3, [C.furL, C.furD, C.furL], 54, 10, 57, .6); fur(b, 960, 660, 1180, 750, 22, 2.2, [C.belly, C.furD], 28, 5, 61, .6);
  // 鼻樑上的皺紋、雀斑
  b.ln(['1104,512 1130,524 1160,520', '1112,536 1138,546 1166,540'], 5.5, IN, { alpha: .85 }); for (const [x, y] of [[1090, 610], [1112, 632], [1076, 640], [1100, 660]]) b.dot(x, y, 5.5, C.furD, { alpha: .75 });
  b.ln('1050,700 1110,694 1180,676 1240,664', 5, IN, { alpha: .75 });
}
function snout(b) {
  b.shape('1232,480 1276,466 1322,480 1354,524 1362,580 1344,632 1304,656 1262,646 1234,606 1222,540', C.nose, { ink: 7.5, inkC: EDG }).sh('1240,500 1276,480 1312,490 1332,520 1300,506 1264,510 1246,540', C.noseL, .95, .1).sh('1234,590 1262,626 1304,636 1340,610 1330,644 1300,656 1258,646', C.noseD, .75, .2);
  b.dot(1276, 560, 13, '#6b332f', { ry: 24, rot: .12 }).dot(1326, 562, 10, '#6b332f', { ry: 21, rot: .12 }).dot(1273, 552, 7, '#4a2222', { ry: 13, rot: .12 }).ln(['1262,536 1274,530 1288,540', '1316,540 1326,534 1336,544'], 4, '#8d4a44').ln('1300,500 1304,530', 4, C.noseD, { alpha: .7 }).soft(1286, 500, 20, 9, '#fff0e4', .8);
}
function jaw(b) { b.shape('1020,690 1100,694 1180,680 1250,662 1266,690 1240,732 1180,762 1100,776 1030,764 990,720', C.belly, { ink: 7, inkC: EDG }).sh('1000,730 1080,752 1170,744 1250,706 1236,740 1170,770 1090,782 1020,766', C.furD, .6, .2).sh('1050,694 1130,696 1210,680 1246,672 1240,694 1160,712 1080,716', C.red, .95, .2).sh('1100,706 1160,700 1200,694 1180,712 1120,718', '#e07a6a', .9, 0); fur(b, 1030, 730, 1200, 770, 14, 2.4, [C.furL, C.furD], 24, 5, 71, .6); }
function tuskN(b) { b.shape('1096,716 1092,668 1104,612 1132,566 1168,540! 1166,590 1168,640 1160,690 1146,722 1118,732', C.tusk, { ink: 7, inkC: EDG }).sh('1150,570 1158,600 1156,650 1146,700 1134,724 1118,728 1132,690 1142,640', C.tuskD, .75, .2).st('1110,690 1112,640 1132,592', 8, '#fffaf0', { alpha: .9 }).ln(['1100,700 1124,708 1150,700'], 4, '#a5764e', { alpha: .8 }); }
function tuskF(b) { b.shape('1190,684 1188,642 1200,602 1224,574! 1230,620 1228,658 1218,682', C.tusk, { ink: 6.5, inkC: EDG }).sh('1216,604 1220,650 1210,680 1200,680 1210,640', C.tuskD, .75, .2); }
const PUP = '#3a1c18';
const eyeN = b => { b.shape('912,478 940,450 984,440 1022,456 1036,488 1022,518 984,532 940,522', '#fff6e0', { ink: 6.5, inkC: '#35201c' }).sh('912,474 950,446 1000,440 1036,470 1000,462 950,468', '#d9bfa6', .9, 0).dot(988, 490, 24, '#c9502c', { ry: 26 }).dot(988, 490, 24, '#e8913c', { ry: 26, alpha: .35 }).dot(992, 492, 10.5, PUP, { ry: 13 }).dot(980, 480, 7, '#ffffff'); };
const eyeF = b => { b.shape('1098,470 1118,444 1150,440 1174,460 1180,488 1164,508 1130,512 1106,496', '#fff6e0', { ink: 6, inkC: '#35201c' }).sh('1098,466 1124,440 1160,440 1182,466 1150,458 1118,464', '#d9bfa6', .9, 0).dot(1148, 480, 18, '#c9502c', { ry: 22 }).dot(1148, 480, 18, '#e8913c', { ry: 22, alpha: .35 }).dot(1151, 482, 8, PUP, { ry: 11 }).dot(1142, 471, 5.5, '#ffffff'); };
const browN = b => { b.shape('876,412! 900,388 944,392 996,420 1048,462! 1040,480 990,458 936,440 896,440', C.maneD, { ink: 5, inkC: '#2a1716' }); b.st(['900,404 950,412 1000,440', '890,424 930,424'], 6, C.maneL, { alpha: .8 }); };
const browF = b => { b.shape('1092,466! 1114,432 1150,406 1192,402! 1196,426 1160,434 1124,456 1100,482', C.maneD, { ink: 5, inkC: '#2a1716' }).st('1120,440 1154,418 1184,414', 5.5, C.maneL, { alpha: .8 }); };
const eyeHurt = b => { b.ln('920,450 970,482 1024,492! 974,506 926,530', 13, PUP, { free: true, taper: 0 }).ln('1180,444 1146,470 1104,484! 1142,494 1176,514', 11, PUP, { free: true, taper: 0 }); };
const eyeDizzy = b => { b.ln('976,488 984,480 992,490 982,502 964,496 962,476 984,464 1008,474 1012,498 992,520 960,520 940,498 944,466 968,446', 9, PUP, { free: true, taper: 0 }).ln('1138,480 1145,474 1151,482 1142,492 1128,486 1128,468 1146,460 1164,470 1166,490 1150,506 1126,502 1112,482 1118,456', 8, PUP, { free: true, taper: 0 }); };
const eyeShut = b => { b.ln('916,486 950,506 990,510 1030,494', 11, PUP, { free: true }).ln('1102,488 1130,500 1156,498 1178,484', 10, PUP, { free: true }); };
function forelock(b) {
  for (const [x, y, a, l, w, k] of [[870, 330, -1.95, 120, 62, -16], [930, 312, -1.75, 142, 64, -18], [1060, 318, -1.05, 104, 56, 18], [996, 306, -1.45, 140, 64, -10]]) clump(b, x, y, a, l, w, k, CM[0], C.maneL, C.maneD);
  for (const [x, y, a, l, w, k] of [[866, 316, 2.3, 74, 52, -12], [1084, 316, .95, 62, 46, 10], [914, 304, 1.95, 84, 56, -12], [1040, 300, 1.15, 78, 54, 12], [972, 296, 1.62, 96, 62, -8]]) clump(b, x, y, a, l, w, k, CM[1], mix(C.maneL, C.furL, .3), C.maneD, 5);
  // 卡在鬃毛上的葉子
  b.shape('884,262 902,226 946,206 990,214! 974,250 936,276 900,280', C.leaf, { ink: 5, inkC: '#4a4a22' }).sh('900,240 940,214 984,216 940,240 904,262', C.leafL, .8, .1).ln('890,270 930,244 976,220', 4, '#55602c'); }
const puff = b => { for (const [x, y, r] of [[1420, 590, 34], [1462, 566, 42], [1510, 590, 36], [1470, 616, 32]]) b.dot(x, y, r, '#fff8ec', { free: true, alpha: .92 }); b.a.globalCompositeOperation = 'source-atop'; b.dot(1470, 626, 60, '#d8c6c4', { ry: 24, free: true, alpha: .7 }); b.a.globalCompositeOperation = 'source-over'; b.ln(['1392,602 1396,566 1426,554 1440,530 1476,520 1502,538 1540,556 1546,596 1518,624', '1410,618 1440,636 1480,648 1512,630', '1446,582 1460,566 1478,574'], 6, '#8b6a5e', { free: true }); };
const vein = b => { b.ln('842,250 858,238 862,214', 10, C.red, { free: true }).ln('882,214 884,240 904,250', 10, C.red, { free: true }).ln('838,272 860,274 866,298', 10, C.red, { free: true }).ln('886,298 886,276 908,270', 10, C.red, { free: true }); };

export const SIZE = [1600, 1040];
export const PARTS = [
  ['tail', [16, 424, 190, 556], tail], ['legBF', [464, 662, 670, 996], leg(566, true, 91)], ['legFF', [850, 662, 1056, 996], leg(952, true, 93)], ['mane', [70, 0, 990, 500], mane], ['body', [112, 156, 1026, 920], body], ['maneF', [150, 160, 1000, 500], maneF],
  ['legBN', [220, 662, 426, 996], leg(322, false, 95)], ['legFN', [680, 662, 886, 996], leg(782, false, 97)],
  ['earF', [1074, 180, 1208, 362], earF], ['jaw', [978, 652, 1280, 792], jaw], ['head', [708, 252, 1352, 820], head], ['tuskF', [1178, 562, 1242, 696], tuskF], ['snout', [1210, 454, 1374, 668], snout], ['tuskN', [1080, 528, 1182, 744], tuskN],
  ['eyeN', [902, 430, 1046, 542], eyeN, 0, 1.2], ['eyeF', [1088, 430, 1190, 522], eyeF, 0, 1.2], ['eyeHurt', [908, 434, 1192, 542], eyeHurt], ['eyeDizzy', [928, 436, 1180, 532], eyeDizzy], ['eyeShut', [904, 470, 1190, 524], eyeShut],
  ['browN', [866, 378, 1058, 488], browN], ['browF', [1084, 394, 1204, 490], browF], ['forelock', [790, 150, 1140, 410], forelock], ['earN', [648, 226, 838, 442], earN], ['puff', [1374, 508, 1560, 662], puff, 0, .7], ['vein', [826, 202, 920, 310], vein],
].map(([name, box, draw, tint = 0, s = 1]) => ({ name, box, draw, tint, s }));
export const HIDE = ['eyeHurt', 'eyeDizzy', 'eyeShut', 'puff', 'vein'];

export const K = .0019, FOOT = [700, 984], H = 860, W = 1150, VIEW = [-260, -420, 1760, 1130];
export const BONES = { root: [null, 690, 565], body: ['root', 600, 700], head: ['body', 880, 520], snout: ['head', 1230, 570], jaw: ['head', 1010, 700], earN: ['head', 816, 390], earF: ['head', 1116, 340], lock: ['head', 960, 330], eyeN: ['head', 976, 486], eyeF: ['head', 1140, 476], browN: ['head', 960, 430], browF: ['head', 1144, 440], puff: ['snout', 1370, 590], vein: ['head', 872, 256], tail1: ['body', 172, 480], tail2: ['tail1', 112, 486], legBN: ['root', 322, 690], legBF: ['root', 566, 690], legFN: ['root', 782, 690], legFF: ['root', 952, 690], mane: ['body', 560, 320] };
export const SKIN = { tail: { b: ['tail1', 'tail2'], end: [40, 490] }, legBF: 'legBF', legFF: 'legFF', legBN: 'legBN', legFN: 'legFN', maneF: 'body', mane: (x, y) => { const k = Math.max(0, Math.min(1, (330 - y) / 200)); return [['mane', k], ['body', 1 - k]]; }, body: 'body', earF: 'earF', earN: 'earN', tuskF: 'jaw', tuskN: 'jaw', jaw: 'jaw', head: 'head', snout: 'snout', eyeN: 'eyeN', eyeF: 'eyeF', eyeHurt: 'head', eyeDizzy: 'head', eyeShut: 'head', browN: 'browN', browF: 'browF', forelock: (x, y) => { const k = Math.max(0, Math.min(1, (330 - y) / 110)); return [['lock', k], ['head', 1 - k]]; }, puff: 'puff', vein: 'vein' };
export const WARP = { mane: (x, y, ch, A) => { const k = Math.max(0, (330 - y) / 260); return [x + Math.sin(x * .02 + (ch.wph || 0)) * k * k * 9 * (ch.wave || 0) , y - k * (ch.bristle || 0) * 34]; } };
export const SPRING = { mane: { w: 15, z: .3, g: .1, v: .00016, vy: .0001, max: .2, wind: .01 }, lock: { w: 14, z: .26, g: .15, v: .0002, vy: .0002, max: .35, wind: .02 }, earN: { w: 13, z: .24, g: .25, v: .0003, vy: -.0004, max: .6, wind: .02 }, earF: { w: 14, z: .24, g: .2, v: .0002, vy: .0003, max: .5, wind: .02 }, tail1: { w: 12, z: .22, g: .2, v: -.0002, vy: .0003, max: .6, wind: .1 }, tail2: { w: 11, z: .2, g: .1, v: -.0003, vy: .0003, max: .7, wind: .14 } };
export const BLEND = { hurt: .05, attack: .05, down: .08, cast: .1, run: .1, idle: .16 };
const TAU = Math.PI * 2, sm = t => { t = t < 0 ? 0 : t > 1 ? 1 : t; return t * t * (3 - 2 * t); }, L = (a, b, k) => a + (b - a) * k, seg = (u, ...k) => { for (let i = 0; i < k.length - 2; i += 2) if (u <= k[i + 2]) return L(k[i + 1], k[i + 3], sm((u - k[i]) / (k[i + 2] - k[i] || 1))); return k[k.length - 1]; };
const LEGS = ['legBN', 'legBF', 'legFN', 'legFF'];
export function pose(p, f, { anim, u, t, clock, small, blink }) {
  const w = (n, v) => { p[n] = (p[n] || 0) + v; }, br = Math.sin(clock * 3.1); f.mouth = 0; f.brow = 0; f.browA = 0;
  Object.assign(p, { 'body.sy': 1 + br * .012, 'body.sx': 1 - br * .005, 'head.y': br * 5, 'head.r': Math.sin(clock * 1.5) * .02, wave: .6, wph: clock * 3, 'snout.r': 0, 'puff.sx': .01, 'puff.sy': .01 }); if (blink) f.eyes = 'shut';
  const e = 1 + small * .2; for (const n of ['eyeN', 'eyeF']) p[n + '.sx'] = p[n + '.sy'] = e; p['head.sx'] = p['head.sy'] = 1 + small * .04; for (const n of ['browN', 'browF']) p[n + '.sx'] = p[n + '.sy'] = 1 + small * .12;
  const snort = k => { if (k > 0 && k < 1) { f.puff = true; const z = .25 + sm(k * 1.6) * .85; p['puff.sx'] = p['puff.sy'] = z * (k > .7 ? 1 - (k - .7) * 1.6 : 1); p['puff.x'] = 30 + k * 90; p['puff.y'] = k * 34; p['snout.sx'] = 1 + .08 * Math.sin(k * Math.PI); p['snout.sy'] = 1 + .1 * Math.sin(k * Math.PI); } };
  switch (anim) {
    case 'idle': { const c = clock % 4.2; if (c > 2.6) { const k = (c - 2.6) / 1.6, z = Math.sin(k * TAU * 2.0); w('legFN.r', z * .26 + .06); w('legFN.y', -Math.max(0, Math.cos(k * TAU * 2)) * 30); w('body.r', .03); w('head.r', .05); f.browA = .06; } snort((c - .7) / .8); break; }
    case 'walk': { const a = u * TAU, O = [0, Math.PI, Math.PI * .5, Math.PI * 1.5]; LEGS.forEach((n, i) => { const s = Math.sin(a + O[i]); p[n + '.r'] = -s * .3; p[n + '.y'] = -Math.max(0, Math.cos(a + O[i])) * 34; }); w('body.y', -Math.abs(Math.cos(a)) * 12); w('body.r', Math.sin(a * 2) * .014); w('head.r', Math.sin(a * 2 + .8) * .035); break; }
    case 'run': { const a = u * TAU, O = [0, .5, Math.PI, Math.PI + .5]; LEGS.forEach((n, i) => { const s = Math.sin(a + O[i]); p[n + '.r'] = -s * .62; p[n + '.y'] = -Math.max(0, Math.cos(a + O[i])) * 60 - 18; }); w('body.y', -26 - Math.sin(a) * 26); w('body.r', Math.cos(a) * .075 + .04); w('head.r', .1 - Math.cos(a - .6) * .07); w('head.y', 20); f.browA = .1; f.brow = 6; p.wave = 1.6; p.wph = clock * 16; f.vein = true; snort((clock * 2.4) % 1); break; }
    case 'attack': { const k = seg(u, 0, 0, .28, -1, .5, 1, .72, .8, 1, 0); w('head.r', k < 0 ? -k * .26 : -k * .5); w('head.y', k < 0 ? -k * 46 : -k * 40); w('head.x', k * 34); w('body.x', k * 70); w('body.r', k < 0 ? .06 : -k * .13); w('legFN.r', k > 0 ? -k * .5 : .1); w('legFF.r', k > 0 ? -k * .42 : .1); w('legFN.y', -Math.max(0, k) * 70); w('legFF.y', -Math.max(0, k) * 60); w('legBN.r', k * .16); w('legBF.r', k * .16); f.mouth = Math.max(0, k); f.brow = 8; f.browA = .12; p.bristle = 1; f.vein = true; break; }
    case 'cast': case 'cheer': case 'guard': { const z = Math.sin(clock * 34) * .012, k = seg(t, 0, 0, .14, 1); w('head.r', -.3 * k + z); w('head.y', -24 * k); w('body.r', -.05 * k); f.mouth = k; f.brow = 6 * k; f.browA = .12 * k; p.bristle = k * 1.2; f.vein = true; snort((clock * 1.8) % 1); const a = Math.sin(clock * 11); w('legFN.r', a * .2 * k); w('legFN.y', -Math.max(0, Math.cos(clock * 11)) * 24); break; }
    case 'hurt': case 'shock': { const k = seg(t, 0, 0, .05, 1, .4, .75); w('head.r', -.26 * k); w('head.x', -30 * k); w('body.x', -46 * k); w('body.r', -.09 * k); w('legFN.r', -.26 * k); w('legFF.r', -.2 * k); w('legFN.y', -30 * k); f.eyes = 'hurt'; f.mouth = .8 * k; f.brow = -10; f.browA = -.25; p.bristle = .7; break; }
    case 'down': case 'fall': case 'prone': { const k = sm(Math.min(1, t / .42)), z = t > .42 ? Math.exp(-(t - .42) * 6) * Math.sin((t - .42) * 22) * .09 : 0; w('root.r', -2.86 * k + z); w('root.y', -Math.sin(k * Math.PI) * 190 + 6 * k); w('root.x', -60 * k); w('head.r', .22 * k); LEGS.forEach((n, i) => { w(n + '.r', (i % 2 ? .2 : -.16) * k + (t > .42 ? Math.sin(clock * 7 + i * 1.7) * .07 * Math.max(.25, Math.exp(-(t - .42) * .8)) : 0)); w(n + '.y', 24 * k); }); f.eyes = 'dizzy'; f.mouth = .9; f.brow = -14; f.browA = -.3; break; }
  }
  w('jaw.r', f.mouth * .3); w('jaw.y', f.mouth * 16); w('browN.y', f.brow); w('browF.y', f.brow); w('browN.r', f.browA); w('browF.r', -f.browA); w('vein.sx', 1 + Math.sin(clock * 12) * .12); w('vein.sy', 1 + Math.sin(clock * 12) * .12);
}
export function show(f) { const h = { eyeHurt: 1, eyeDizzy: 1, eyeShut: 1, puff: f.puff ? 0 : 1, vein: f.vein ? 0 : 1 }; if (f.eyes !== 'open') { h.eyeN = h.eyeF = 1; h['eye' + f.eyes[0].toUpperCase() + f.eyes.slice(1)] = 0; if (f.eyes !== 'shut') h.browN = h.browF = f.eyes === 'dizzy' ? 0 : 1; } return h; }
