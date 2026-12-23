// 繪本風的暴走野豬（照立繪 mon_boar）：火焰一樣的橘色鬃毛、紅棕色的毛、兩對大獠牙，近的那根大獠牙上綁著一顆偷來的蕪菁。
// 形狀、顏色、線條、骨架、動作（座標是 1400×1040 的原稿像素，腳底 y=980，臉朝右）。
import { mix, hash, parse } from './story-paint.js';
const C = { fur: '#a55a40', furL: '#d08a5e', furD: '#7b3c31', furX: '#54282a', belly: '#ecca9f', bellyD: '#c99a72', mane: '#f0812c', maneL: '#ffbd62', maneD: '#c44f1d', maneX: '#93341a', nose: '#eb9088', noseL: '#fbc0b2', noseD: '#bd5a5c', tusk: '#fdf0d2', tuskD: '#d8b083', hoof: '#3b3136', hoofL: '#776a72', red: '#9c3233', rope: '#d9a24c', ropeL: '#f4cf85', ropeD: '#96612c', tur: '#fbf1dc', turD: '#dcbf9a', leaf: '#62a83a', leafL: '#a6d65c', leafD: '#3b7a34' };
const EDG = '#4a241f', IN = '#592c26', FIRE = '#7a2c17';
// 毛：順著方向畫很多短的收尖筆觸
function fur(b, x0, y0, x1, y1, n, ang, cols, len = 30, w = 5, seed = 1, alpha = .55) { const P = []; for (let i = 0; i < n; i++) { const x = x0 + (x1 - x0) * hash(i, seed), y = y0 + (y1 - y0) * hash(i, seed + 1), a = (typeof ang === 'function' ? ang(x, y) : ang) + (hash(i, seed + 2) - .5) * .5, l = len * (.6 + hash(i, seed + 3) * .8), c = cols[Math.floor(hash(i, seed + 4) * cols.length)], ex = x + Math.cos(a) * l, ey = y + Math.sin(a) * l, bx = (x + ex) / 2 - Math.sin(a) * l * .14, by = (y + ey) / 2 + Math.cos(a) * l * .14; P.push([`${x},${y} ${bx},${by} ${ex},${ey}`, w * (.6 + hash(i, seed + 5) * .7), c]); } for (const [p, k, c] of P) b.st(p, k, c, { alpha }); return b; }
// 沿著一條線長出毛尖（回傳路徑文字）：amp 毛長、lean 往前或往後倒；正的 amp 長在線的左手邊
function tufts(path, step, amp, lean, seed) { const p = parse(path), out = []; let d = 0, next = 0, i = 0; for (let k = 1; k < p.length; k++) { const a = p[k - 1], q = p[k], l = Math.hypot(q.x - a.x, q.y - a.y); while (d + l >= next) { const t = (next - d) / (l || 1), x = a.x + (q.x - a.x) * t, y = a.y + (q.y - a.y) * t, ux = (q.x - a.x) / l, uy = (q.y - a.y) / l, z = amp * (.55 + hash(i, seed) * .8), g = step * lean * (.6 + hash(i, seed + 3) * .7); out.push(`${x.toFixed(1)},${y.toFixed(1)}`, `${(x + ux * (step * .5 + g) + uy * z).toFixed(1)},${(y + uy * (step * .5 + g) - ux * z).toFixed(1)}!`); next += step * (.75 + hash(i, seed + 7) * .5); i++; } d += l; } const q = p[p.length - 1]; out.push(`${q.x},${q.y}`); return out.join(' '); }
const tuftShade = (b, top, bottom, c, al, step = 34, amp = 20, lean = -.3, seed = 5) => b.sh(tufts(top, step, amp, lean, seed) + ' ' + bottom, c, al, .2);
// 一撮大毛：上緣平、下緣三四根尖（ang 是毛倒的方向）
const lock = (b, x, y, ang, l, w, c, al) => { const dx = Math.cos(ang), dy = Math.sin(ang), P = (t, o) => `${(x + dx * l * t - dy * w * o).toFixed(0)},${(y + dy * l * t + dx * w * o).toFixed(0)}`; b.sh(`${P(.1, -.46)} ${P(-.16, -.1)} ${P(-.06, .34)} ${P(.3, .56)} ${P(.86, .66)}! ${P(.52, .3)} ${P(1.12, .16)}! ${P(.56, -.1)} ${P(.9, -.34)}! ${P(.42, -.36)}`, c, al, .1); };

// 一撮火焰：底部圓、上緣鼓、下緣凹，尖端再翹一下；bend 往哪邊彎
function flame(b, x, y, ang, len, w, bend, c = C.mane, open = 0) { const hl = C.maneL, dk = C.maneD, ink = 6;
  const dx = Math.cos(ang), dy = Math.sin(ang), s = bend < 0 ? 1 : -1, P = (t, o) => { const k = bend * (1.5 * t * t - .5 * t * t * t * t), q = o * w * s + k; return `${(x + dx * len * t - dy * q).toFixed(1)},${(y + dy * len * t + dx * q).toFixed(1)}`; };
  b.shape(`${P(-.1, -.34)} ${P(-.12, .3)} ${P(.18, .58)} ${P(.45, .52)} ${P(.75, .28)} ${P(1, 0)}! ${P(.72, -.04)} ${P(.45, -.24)} ${P(.18, -.46)}`, c, { ink, inkC: FIRE, line: !open }); if (open) b.ln([`${P(.02, .5)} ${P(.18, .58)} ${P(.45, .52)} ${P(.75, .28)} ${P(1, 0)}`, `${P(.12, -.44)} ${P(.45, -.24)} ${P(.72, -.04)} ${P(1, 0)}`], ink, FIRE, { free: true, taper: 2 });
  b.sh(`${P(-.2, -.7)} ${P(-.16, -.02)} ${P(.2, -.02)} ${P(.5, .06)} ${P(.92, .02)}! ${P(.6, -.4)} ${P(.2, -.8)}`, dk, .72, .12).sh(`${P(.02, .3)} ${P(.22, .46)} ${P(.5, .42)} ${P(.8, .17)}! ${P(.5, .27)} ${P(.24, .26)}`, hl, .85, 0);
}
const SPINE = '222,420 262,356 330,292 420,238 520,200 620,182 720,184 810,204 890,240 960,300', UP = [C.mane, mix(C.mane, C.maneL, .28), mix(C.mane, C.maneD, .25)];
// 沿著背脊種一排（從尾巴往頭，前面的蓋住後面的）：off 往身體裡縮多少、dir 往尾巴倒多少
function row(b, n, off, dir, len, w, bend, sd, from = 0, to = 1, open = 0) { const p = parse(SPINE); for (let i = 0; i < n; i++) { const u = from + (to - from) * (i + (hash(i, sd) - .5) * .4) / (n - 1), k = Math.max(1, Math.min(p.length - 2, Math.round(u * (p.length - 1)))), a = p[k - 1], q = p[k + 1], t = Math.atan2(q.y - a.y, q.x - a.x), nx = Math.sin(t), ny = -Math.cos(t), z = .6 + .48 * Math.sin(Math.PI * Math.min(1, Math.max(0, u * .74 + .14))); flame(b, p[k].x - nx * off, p[k].y - ny * off, t - Math.PI / 2 + dir + (hash(i, sd + 1) - .5) * .24, len * z * (.84 + hash(i, sd + 2) * .36), w * (.85 + hash(i, sd + 3) * .35), bend * (.7 + hash(i, sd + 4) * .7), UP[i % 3], open); } }
const mane = b => row(b, 9, 16, -.36, 192, 112, -58, 31, .13, .98);
function maneF(b) { // 蓋在背上的一層：順著背往後躺，把身體上緣蓋掉
  row(b, 10, 46, -1.92, 118, 84, -30, 87, .15, 1.0, 1); row(b, 9, 42, -1.0, 168, 98, -44, 58, .15, 1.0, 1);
}
function body(b) {
  const rump = tufts('236,366 178,446 152,540 160,630 198,716 262,790', 72, -52, .3, 21), belly = tufts('330,836 440,882 560,902 700,896 820,860', 62, -34, -.25, 25);
  b.shape('960,330 900,236 800,186 690,166 570,172 450,206 330,270 ' + rump + ' ' + belly + ' 920,800 990,700 1010,560 1000,440', C.fur, { ink: 7.5, inkC: EDG });
  b.soft(540, 350, 330, 130, C.furL, .6, -.12).soft(280, 460, 120, 130, C.furL, .5, -.5).soft(640, 900, 360, 90, C.belly, .5);
  // 大塊的暗面：邊緣是一撮一撮的毛
  tuftShade(b, '150,600 230,664 330,704 450,734 580,746 700,734 790,694 850,610 880,500 890,400', '1020,360 1030,700 940,820 800,920 500,940 300,870 160,760', C.furD, .52, 52, 40, -.3, 41);
  tuftShade(b, '820,360 836,460 826,560 796,650 766,740 756,850', '900,900 1030,800 1030,340', C.furX, .42, 46, 40, .2, 47);
  tuftShade(b, '300,776 420,800 560,814 700,810 830,780', '850,880 700,960 560,960 430,930 280,850', C.belly, 1, 54, 34, -.2, 44); // 奶油色的肚子
  b.sh(tufts('330,836 440,860 560,876 700,870 830,836', 58, 20, -.2, 49) + ' 840,900 700,960 560,960 400,930', C.bellyD, .55, .1);
  tuftShade(b, '230,430 320,392 440,356 560,342 680,346 790,372', '790,300 680,250 560,240 430,260 320,320 236,400', C.maneD, .4, 60, -40, -.2, 53); // 鬃毛映在背上的橘色
  // 後腿的輪廓
  b.ln(['414,530 452,566 466,640 452,720', '452,566 482,560'], 6, IN, { alpha: .75 }).sh('466,600 488,680 470,770 440,800 456,720', C.furX, .45, .1);
  // 一撮一撮往後下方倒的毛
  for (const [x, y, l, w, k] of [[330, 470, 92, 96, 1], [250, 560, 84, 80, 0], [470, 470, 86, 90, 0], [610, 450, 90, 100, 1], [740, 480, 84, 84, 0], [390, 590, 96, 100, 1], [560, 590, 96, 104, 0], [690, 590, 88, 90, 1], [300, 690, 70, 84, 0], [520, 700, 72, 90, 1], [640, 700, 70, 80, 0]]) { lock(b, x, y, 2.55 - (x - 500) / 1500, l, w, k ? C.furD : C.furL, k ? .46 : .36); }
  fur(b, 190, 390, 860, 760, 46, (x, y) => 2.6 - (x - 500) / 1100 - (y - 500) / 900, [C.furL, C.furD, C.furX], 44, 7, 11, .5);
}
function tail(b) { // 細尾巴往上翹，尾巴尖一團火
  b.shape('200,470 150,486 108,470 88,430 84,370 58,372 58,440 76,494 122,526 200,524', C.fur, { ink: 6, inkC: EDG }).sh('200,500 130,500 88,470 66,400 50,400 60,480 110,530 200,530', C.furD, .7, .1);
  b.shape('62,396 24,366 10,310 26,252 72,212 130,200 186,226! 146,232 124,250 118,272! 150,262 176,272 186,292! 150,300 142,330 116,378 90,398', C.mane, { ink: 6.5, inkC: FIRE }).sh('62,400 40,350 48,290 90,250 124,246 118,276 180,280 186,296 146,302 130,350 92,402', C.maneD, .6, .12).sh('26,330 24,280 56,232 110,212 70,250 44,300', C.maneL, .9, 0).ln(['70,386 62,320 84,280', '96,380 100,330 122,306'], 3.4, FIRE, { alpha: .6 });
}
const leg = (x, far, s) => b => { // 短胖的腿：x 是中心；上端淡出，跟身體連在一起
  const m = far ? mix(C.fur, C.furD, .75) : C.fur, d = far ? C.furX : C.furD, P = a => a.map(([u, v]) => `${x + u},${v}`).join(' ');
  b.shape(P([[-84, 660], [84, 660], [92, 760], [72, 846], [60, 900], [56, 946], [-56, 946], [-62, 900], [-78, 836], [-98, 750]]), m, { line: false });
  b.sh(P([[16, 660], [94, 660], [94, 780], [70, 860], [64, 980], [16, 980], [30, 880], [38, 780]]), d, .62, .2);
  if (!far) b.soft(x - 40, 790, 42, 90, C.furL, .7);
  for (const [u, v, k] of [[-34, 742, 1], [26, 778, 0], [-30, 826, 0], [20, 860, 1]]) lock(b, x + u, v, 1.75, 62, 52, k ? (far ? C.furX : C.furD) : (far ? C.furD : C.furL), .62);
  b.ln([P([[-97, 742], [-92, 790], [-76, 842], [-62, 900], [-62, 930]]), P([[92, 752], [86, 800], [70, 850], [60, 900], [62, 930]])], 7.5, EDG, { taper: 2 });
  for (const c of [b.a, b.b]) { c.save(); c.globalCompositeOperation = 'destination-out'; const g = c.createLinearGradient(0, 662, 0, 760); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(.3, 'rgba(0,0,0,.85)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(x - 130, 640, 260, 122); c.restore(); }
  // 黑蹄子：分成兩瓣
  const h = far ? mix(C.hoof, '#1c1418', .4) : C.hoof; b.shape(P([[-64, 914], [0, 906], [64, 914], [80, 956], [78, 982], [10, 984], [2, 962, 1], [-6, 984], [-76, 982], [-80, 956]]), h, { ink: 7, inkC: '#241a1c' }).sh(P([[-60, 926], [-20, 918], [-24, 948], [-64, 962]]), C.hoofL, far ? .5 : .9, .1).sh(P([[18, 920], [46, 926], [52, 948], [20, 944]]), C.hoofL, far ? .3 : .6, .1).ln(P([[2, 906], [-2, 936], [2, 976]]), 8, '#1d1517', { taper: 0 });
  // 蓋在蹄子上的毛
  b.shape(tufts(P([[70, 896], [0, 908], [-70, 896]]), 30, -30, 0, s) + ' ' + P([[-72, 868], [0, 858], [72, 868]]), m, { ink: 4.5, inkC: EDG }).sh(P([[0, 850], [80, 850], [80, 950], [10, 950]]), d, .55, .1); b.cur = null;
  b.dot(x, 868, 60, m, { ry: 20, free: true }); b.b.save(); b.b.globalCompositeOperation = 'destination-out'; b.b.fillRect(x - 56, 850, 112, 30); b.b.restore();
};
const inEar = (b, a, c) => b.sh(a, C.noseD, .95, .3).sh(c, C.nose, .85, 0);
function earF(b) { b.shape('1080,336 1090,262 1130,200 1186,170! 1204,240 1190,310 1150,356', C.furD, { ink: 6.5, inkC: EDG }); inEar(b, '1108,328 1120,268 1174,196 1186,250 1172,310 1144,344', '1122,320 1138,276 1172,218 1172,274 1148,328'); b.sh('1100,350 1112,300! 1122,322 1136,296! 1140,326 1158,310! 1150,356', C.fur, .95, .2); }
function earN(b) { b.shape('822,372 800,300 764,240 706,186! 690,244 686,310 700,372 752,430 820,424', C.fur, { ink: 7, inkC: EDG }); inEar(b, '712,212 752,256 784,316 798,376 772,402 728,372 706,316 704,250', '720,240 750,280 772,330 778,376 746,364 720,316'); b.sh('700,396 716,336! 734,368 752,334! 760,374 786,350! 800,430 740,440', C.furD, .95, .2).st(['716,204 762,250 794,312'], 7, C.furL, { alpha: .8 }); }
function head(b) { // 頭：大圓臉＋往前突的嘴
  b.shape('822,350 880,296 960,266 1050,272 1124,314 1168,376 1196,440 1250,470 1312,506 1338,560 1326,626 1284,676 1220,706 1150,724 1100,742 1060,796! 1030,756 984,822! 956,766 884,814! 880,750 796,772! 818,700 724,696! 776,628 696,594! 762,540 700,478! 790,450', mix(C.fur, C.furL, .12), { ink: 8, inkC: EDG });
  b.soft(980, 350, 160, 80, C.furL, .7, .1).soft(1130, 650, 190, 90, C.furL, .7, .1).soft(860, 640, 90, 120, C.furD, .75, .2).soft(1230, 540, 90, 70, C.furL, .5);
  tuftShade(b, '770,480 816,580 870,650 940,690 1010,706 1090,704', '1160,690 1240,672 1320,620 1300,680 1220,716 1150,740 1060,810 960,830 800,790 700,700 690,560', C.furD, .62, 50, 34, .1, 71);
  b.sh('840,350 890,310 962,284 1040,288 1100,320 1060,320 980,312 910,336 860,380', C.furL, .7, .1);
  // 眼睛周圍深一塊（看起來更兇）
  b.sh('872,470 906,416 970,398 1044,430 1056,480 1032,534 970,550 906,534', C.furX, .5, .2).sh('1078,462 1096,414 1142,402 1184,440 1194,484 1162,514 1108,508', C.furX, .5, .2);
  for (const [x, y, a, l, w, k] of [[838, 470, 2.6, 80, 70, 1], [812, 560, 2.5, 74, 70, 0], [876, 600, 2.3, 80, 80, 1], [930, 620, 2.1, 66, 66, 0], [870, 390, 2.7, 70, 66, 0], [1010, 640, 1.9, 60, 70, 0]]) lock(b, x, y, a, l, w, k ? C.furD : C.furL, .7);
  fur(b, 860, 320, 1120, 440, 18, (x, y) => -2.4 + (x - 800) / 420, [C.furL, C.furD, C.furX], 34, 5.5, 51, .5);
  // 鼻樑上的皺紋
  b.ln(['1062,470 1078,500 1070,530', '1100,520 1132,532 1164,526', '1108,546 1140,556 1170,548'], 6.5, IN, { alpha: .9 }).ln('1050,704 1110,698 1180,680 1240,668', 6, IN, { alpha: .8 });
}
function snout(b) {
  b.shape('1226,482 1276,462 1326,478 1360,522 1368,582 1350,636 1306,662 1258,652 1228,608 1216,540', C.nose, { ink: 7.5, inkC: EDG }).sh('1236,502 1276,478 1314,490 1336,520 1300,506 1262,510 1242,540', C.noseL, .95, .1).sh('1230,592 1262,630 1306,640 1344,612 1336,650 1302,662 1254,652', C.noseD, .75, .2);
  b.dot(1274, 564, 15, '#6b2a30', { ry: 27, rot: .12 }).dot(1328, 566, 11, '#6b2a30', { ry: 24, rot: .12 }).dot(1270, 556, 8, '#431a20', { ry: 15, rot: .12 }).ln(['1258,536 1272,530 1290,540', '1316,542 1328,534 1340,546'], 4.4, '#8d4044').ln('1300,496 1304,528', 4, C.noseD, { alpha: .7 }).soft(1286, 500, 22, 10, '#fff0e4', .8);
}
function jaw(b) { // 下巴：裡面整片都是嘴，張開時不會露餡
  b.shape('1010,690 1040,636 1130,620 1230,624 1262,664 1268,700 1240,740 1180,770 1100,784 1030,772 990,730', C.fur, { ink: 7, inkC: EDG }).sh('1000,740 1080,762 1170,752 1256,714 1236,748 1170,778 1090,792 1016,776', C.furD, .7, .2);
  b.sh('1030,700 1050,640 1140,616 1236,626 1252,684 1210,708 1130,722 1060,722', C.red, 1, .3).sh('1040,690 1060,630 1240,620 1250,660 1150,664', '#5e1c26', .8, 0).sh('1092,704 1130,676 1190,672 1224,690 1190,708 1130,718', '#ec8278', 1, .1).ln('1110,700 1150,690 1200,688', 3.6, '#a8454a');
  b.cur = null; for (const [x, y, z] of [[1084, 722, 1], [1226, 696, 1.05]]) b.shape(`${x - 16 * z},${y + 6} ${x - 4 * z},${y - 44 * z}! ${x + 16 * z},${y + 2} ${x},${y + 10}`, C.tusk, { ink: 4.5, inkC: EDG });
  b.st('1060,732 1130,734 1210,718 1250,694', 9, C.furL, { alpha: .8, free: true });
}
// 獠牙：大的一對往外、往上彎，小的一對貼在鼻子旁邊
const ivory = (b, path, sh, hl, ln, ink = 7) => b.shape(path, C.tusk, { ink, inkC: EDG }).sh(sh, C.tuskD, .85, .15).st(hl, 11, '#fffdf4', { alpha: .95 }).ln(ln, 4, '#a5764e', { alpha: .75 });
const tuskN = b => { ivory(b, '1100,684 1118,730 1084,776 1018,792 950,768 908,714 892,640 902,580 930,526! 946,592 970,644 1008,676 1050,682 1076,668', '902,560 926,606 938,664 976,712 1030,732 1080,722 1120,694 1120,750 1070,792 1010,802 940,772 896,706', '918,600 920,650 944,698 980,726', ['1070,672 1092,704 1086,756', '1044,684 1058,718 1050,770'], 7.5); b.shape('1070,650 1100,640 1140,664 1136,730 1108,776! 1104,744 1078,768! 1082,728 1052,740! 1070,700', C.fur, { ink: 6, inkC: EDG }).sh('1100,680 1150,660 1150,740 1108,780 1106,740 1080,766 1090,720', C.furD, .7, .1); b.b.save(); b.b.globalCompositeOperation = 'destination-out'; b.b.beginPath(); b.b.ellipse(1112, 654, 40, 24, .3, 0, 7); b.b.fill(); b.b.restore(); };
const tuskS = b => ivory(b, '1206,696 1208,650 1200,606 1180,574 1152,550! 1138,602 1140,652 1156,690 1180,706', '1160,570 1184,610 1190,660 1186,706 1210,700 1214,640 1196,590', '1154,590 1154,640 1166,676', ['1150,672 1176,680 1204,672'], 6.5);
const tuskF = b => ivory(b, '1268,690 1290,738 1340,756 1396,736 1432,682 1440,616 1424,556! 1408,612 1386,654 1344,672 1300,664', '1428,580 1430,640 1410,700 1360,736 1300,722 1266,700 1290,750 1350,768 1410,740 1446,670', '1414,610 1396,660 1364,682', ['1306,668 1300,700 1312,742'], 6.5);
const tuskT = b => ivory(b, '1326,680 1324,630 1340,584 1374,546! 1390,590 1386,640 1366,680 1344,692', '1376,560 1376,610 1362,660 1340,690 1376,690 1396,630', '1346,600 1340,650', ['1326,660 1348,668 1372,660'], 6);
// 蕪菁：繩子綁在獠牙上，掛著晃（支點 968,690）
const leafy = (b, x, y, ang, l, w, dk) => { // 蕪菁葉：圓圓的裂片
  const dx = Math.cos(ang), dy = Math.sin(ang), P = (t, o) => `${(x + dx * l * t - dy * w * o).toFixed(0)},${(y + dy * l * t + dx * w * o).toFixed(0)}`;
  b.shape([[0, -.1], [.3, -.12], [.34, -.4], [.5, -.42], [.55, -.3], [.6, -.52], [.78, -.52], [.82, -.34], [.94, -.34], [1.02, 0], [.94, .32], [.82, .34], [.78, .52], [.6, .52], [.55, .3], [.5, .42], [.34, .4], [.3, .12], [0, .1]].map(q => P(...q)).join(' '), dk ? mix(C.leaf, C.leafD, .5) : C.leaf, { ink: 5, inkC: '#2b4522' });
  b.sh([[.28, .02], [.5, .02], [1.06, .02], [.96, .4], [.8, .6], [.6, .6], [.3, .5]].map(q => P(...q)).join(' '), dk ? C.leafD : mix(C.leaf, C.leafD, .4), .7, .1).sh([P(.4, -.32) + ' ' + P(.5, -.36) + ' ' + P(.52, -.16) + ' ' + P(.42, -.12), P(.62, -.44) + ' ' + P(.76, -.44) + ' ' + P(.86, -.2) + ' ' + P(.66, -.14)], C.leafL, .8, 0).ln([`${P(-.05, 0)} ${P(.5, .02)} ${P(.94, 0)}`], 5, '#e3f0b0', { taper: 2 }).ln([`${P(.42, 0)} ${P(.5, .28)}`, `${P(.66, 0)} ${P(.74, .34)}`, `${P(.42, 0)} ${P(.48, -.28)}`, `${P(.66, 0)} ${P(.74, -.34)}`], 3, '#cfe39a', { alpha: .8 });
};
function turnip(b) { // 支點 926,706
  for (const [x, y, a, l, w, k] of [[902, 748, -1.72, 176, 112, 1], [896, 754, -3.0, 150, 104, 1], [900, 748, -2.06, 214, 128, 0], [896, 754, -2.52, 196, 124, 0]]) leafy(b, x, y, a, l, w, k);
  b.shape('906,752 958,758 990,798 988,850 958,892 922,912 906,952! 890,912 856,894 828,854 826,802 852,762', C.tur, { ink: 6.5, inkC: EDG }).sh('974,772 1000,824 974,886 922,918 906,956 884,912 840,886 892,892 942,866 966,824', C.turD, .8, .2).sh('832,792 860,760 950,760 984,788 944,778 902,782 862,784', '#dba2b4', .75, .1).sh('848,816 864,792 882,794 868,820 864,846 848,842', '#ffffff', .9, 0);
  b.sh(['890,898 922,890 948,898 920,916', '836,858 856,864 860,886'], '#a87848', .7, .1).ln(['852,834 874,840', '942,830 968,824', '912,874 936,870', '908,912 906,936'], 3.6, '#9a7250', { alpha: .8 });
}
function rope(b) { // 繞在獠牙上、綁住葉柄的繩圈
  for (const [p, w] of [['872,740 890,752 916,756 942,744', 19], ['886,722 912,730 944,722 972,700 984,676', 21], ['888,744 896,730 902,716', 15]]) { b.cur = null; b.ln(p, w + 9, EDG, { free: true, taper: 0 }).ln(p, w, C.rope, { free: true, taper: 0 }); const q = parse(p); for (let i = 2; i < q.length - 2; i += 6) { const a = q[i], c = q[i + 1], d = Math.hypot(c.x - a.x, c.y - a.y) || 1, ux = (c.x - a.x) / d, uy = (c.y - a.y) / d, h = w * .4; b.ln(`${a.x - uy * h - ux * 5},${a.y + ux * h - uy * 5} ${a.x + uy * h + ux * 5},${a.y - ux * h + uy * 5}`, 4, C.ropeD, { free: true, taper: 0 }); } b.ln(p.split(' ').map(t => t.split(',').map((v, i) => +v - i * w * .22).join(',')).join(' '), 3.5, C.ropeL, { free: true, alpha: .9 }); }
}
const PUP = '#2c1416';
const eyeN = b => { b.shape('900,462 944,474 1004,494 1044,506 1032,532 994,546 944,538 912,508', '#fffaf0', { ink: 7, inkC: '#2c1416' }).sh('896,460 944,470 1048,504 1046,520 1000,508 940,490 906,482', '#cdb3ac', .9, 0).dot(1000, 512, 23, '#5d2a20', { ry: 25 }).dot(1000, 520, 17, '#b0562f', { ry: 14, alpha: .8 }).dot(1003, 512, 11, PUP, { ry: 13 }).dot(990, 503, 7.5, '#ffffff'); };
const eyeF = b => { b.shape('1186,456 1150,470 1110,496 1098,508 1110,530 1140,536 1170,522 1186,494', '#fffaf0', { ink: 6.5, inkC: '#2c1416' }).sh('1190,452 1140,470 1094,504 1100,520 1144,488 1186,474', '#cdb3ac', .9, 0).dot(1130, 506, 18, '#5d2a20', { ry: 21 }).dot(1130, 513, 13, '#b0562f', { ry: 11, alpha: .8 }).dot(1129, 507, 8.5, PUP, { ry: 11 }).dot(1121, 498, 6, '#ffffff'); };
const browN = b => { b.shape('862,412! 906,404 962,418 1016,450 1062,494! 1050,512 996,492 938,472 890,458', C.furD, { ink: 6, inkC: '#2c1416' }).sh('876,414 910,410 964,426 1020,460 990,456 930,434', C.fur, .95, .1).ln('884,456 940,474 1000,496 1052,514', 9, '#2c1416', { taper: 0, free: true }); };
const browF = b => { b.shape('1078,494! 1106,452 1146,420 1190,404 1208,402! 1206,444 1164,462 1124,486 1090,512', C.furD, { ink: 5.5, inkC: '#2c1416' }).sh('1100,466 1144,430 1200,410 1160,436 1118,468', C.fur, .95, .1).ln('1204,446 1160,464 1122,488 1090,512', 8, '#2c1416', { taper: 0, free: true }); };
const eyeHurt = b => { b.ln('914,456 970,486 1030,498! 974,512 922,540', 14, PUP, { free: true, taper: 0 }).ln('1186,452 1146,478 1104,494! 1142,504 1180,526', 12, PUP, { free: true, taper: 0 }); };
const eyeDizzy = b => { b.ln('976,492 984,484 992,494 982,506 964,500 962,480 984,468 1008,478 1012,502 992,524 960,524 940,502 944,470 968,450', 10, PUP, { free: true, taper: 0 }).ln('1140,484 1147,478 1153,486 1144,496 1130,490 1130,472 1148,464 1166,474 1168,494 1152,510 1128,506 1114,486 1120,460', 9, PUP, { free: true, taper: 0 }); };
const eyeShut = b => { b.ln('912,480 950,506 994,518 1036,512', 12, PUP, { free: true }).ln('1100,512 1130,516 1160,502 1184,480', 11, PUP, { free: true }); };
function forelock(b) { // 頭頂的火：中間一撮往下垂到兩眼之間，其他往上往後
  b.shape('884,340 920,300 990,280 1070,284 1118,316 1136,350 1080,360 960,356 900,366', C.mane, { line: false });
  for (const [x, y, a, l, w, k, c] of [[930, 330, 1.95, 74, 66, 14, 1], [1120, 326, 1.25, 76, 56, -12, 2], [992, 326, 1.75, 104, 70, 14, 0], [1066, 318, 1.42, 156, 92, -10, 1]]) flame(b, x, y, a, l, w, k, UP[c], 1);
  for (const [x, y, a, l, w, k, c] of [[894, 344, -2.5, 178, 96, -44, 2], [1104, 334, -1.42, 128, 78, -34, 2], [954, 326, -2.12, 226, 108, -60, 0], [1040, 326, -1.78, 206, 108, -56, 1]]) flame(b, x, y, a, l, w, k, UP[c], 1);
  b.cur = null; b.ln(['1034,384 1026,346 1034,316', '1098,372 1096,342 1086,318', '962,366 966,342 980,322'], 3.6, FIRE, { alpha: .6, free: true });
}
const puff = b => { for (const [x, y, r] of [[1420, 590, 34], [1462, 566, 42], [1510, 590, 36], [1470, 616, 32]]) b.dot(x, y, r, '#fff8ec', { free: true, alpha: .92 }); b.a.globalCompositeOperation = 'source-atop'; b.dot(1470, 626, 60, '#d8c6c4', { ry: 24, free: true, alpha: .7 }); b.a.globalCompositeOperation = 'source-over'; b.ln(['1392,602 1396,566 1426,554 1440,530 1476,520 1502,538 1540,556 1546,596 1518,624', '1410,618 1440,636 1480,648 1512,630', '1446,582 1460,566 1478,574'], 6, '#8b6a5e', { free: true }); };
const vein = b => { b.ln('842,250 858,238 862,214', 11, '#d23a2c', { free: true }).ln('882,214 884,240 904,250', 11, '#d23a2c', { free: true }).ln('838,272 860,274 866,298', 11, '#d23a2c', { free: true }).ln('886,298 886,276 908,270', 11, '#d23a2c', { free: true }); };

export const SIZE = [1600, 1040];
export const PARTS = [
  ['tail', [-4, 186, 206, 540], tail], ['legBF', [464, 662, 670, 996], leg(566, true, 91)], ['legFF', [850, 662, 1056, 996], leg(952, true, 93)], ['mane', [40, -30, 1000, 440], mane], ['body', [66, 156, 1026, 950], body], ['maneF', [90, 110, 1010, 470], maneF],
  ['legBN', [220, 662, 426, 996], leg(322, false, 95)], ['legFN', [680, 662, 886, 996], leg(782, false, 97)],
  ['earF', [1066, 160, 1214, 366], earF], ['tuskF', [1256, 544, 1452, 768], tuskF], ['tuskT', [1312, 534, 1400, 702], tuskT], ['jaw', [978, 606, 1282, 800], jaw], ['head', [684, 252, 1352, 836], head], ['snout', [1204, 450, 1380, 674], snout], ['tuskS', [1128, 538, 1218, 716], tuskS],
  ['eyeN', [890, 448, 1056, 556], eyeN, 0, 1.2], ['eyeF', [1086, 444, 1196, 546], eyeF, 0, 1.2], ['eyeHurt', [902, 440, 1200, 552], eyeHurt], ['eyeDizzy', [928, 438, 1182, 536], eyeDizzy], ['eyeShut', [900, 466, 1198, 530], eyeShut],
  ['browN', [850, 392, 1076, 526], browN], ['browF', [1066, 390, 1220, 526], browF], ['forelock', [690, 80, 1160, 480], forelock], ['earN', [674, 172, 836, 446], earN], ['turnip', [724, 528, 1002, 966], turnip], ['tuskN', [884, 532, 1178, 816], tuskN], ['rope', [856, 662, 1002, 776], rope], ['puff', [1374, 508, 1560, 662], puff, 0, .7], ['vein', [826, 202, 920, 310], vein],
].map(([name, box, draw, tint = 0, s = 1]) => ({ name, box, draw, tint, s }));
export const HIDE = ['eyeHurt', 'eyeDizzy', 'eyeShut', 'puff', 'vein'];

export const K = .0019, FOOT = [700, 984], H = 860, W = 1150, VIEW = [-260, -420, 1760, 1130], SCALE = .8;
export const BONES = { root: [null, 690, 565], body: ['root', 600, 700], head: ['body', 880, 520], snout: ['head', 1230, 570], jaw: ['head', 1010, 700], tusk: ['jaw', 1140, 720], leaf: ['tusk', 906, 742], tur: ['tusk', 908, 736], earN: ['head', 790, 400], earF: ['head', 1116, 340], lock: ['head', 960, 330], eyeN: ['head', 976, 500], eyeF: ['head', 1140, 490], browN: ['head', 960, 450], browF: ['head', 1144, 460], puff: ['snout', 1370, 590], vein: ['head', 872, 256], tail1: ['body', 180, 498], tail2: ['tail1', 74, 420], legBN: ['root', 322, 690], legBF: ['root', 566, 690], legFN: ['root', 782, 690], legFF: ['root', 952, 690], mane: ['body', 560, 320] };
export const SKIN = { tail: { b: ['tail1', 'tail2'], end: [90, 210] }, legBF: 'legBF', legFF: 'legFF', legBN: 'legBN', legFN: 'legFN', maneF: 'body', mane: (x, y) => { const k = Math.max(0, Math.min(1, (330 - y) / 200)); return [['mane', k], ['body', 1 - k]]; }, body: 'body', earF: 'earF', earN: 'earN', tuskF: 'jaw', tuskT: 'jaw', tuskS: 'jaw', tuskN: 'tusk', turnip: (x, y) => { const k = Math.max(0, Math.min(1, (y - 738) / 26)); return x < 826 ? [['leaf', 1]] : [['tur', k], ['leaf', 1 - k]]; }, rope: 'tusk', jaw: 'jaw', head: 'head', snout: 'snout', eyeN: 'eyeN', eyeF: 'eyeF', eyeHurt: 'head', eyeDizzy: 'head', eyeShut: 'head', browN: 'browN', browF: 'browF', forelock: (x, y) => { const k = Math.max(0, Math.min(1, (310 - y) / 150)); return [['lock', k], ['head', 1 - k]]; }, puff: 'puff', vein: 'vein' };
const lick = (y0, h, a) => (x, y, ch) => { const k = Math.max(0, (y0 - y) / h); return [x + Math.sin(x * .02 + y * .012 + (ch.wph || 0)) * k * k * a * (ch.wave || 0), y - k * (ch.bristle || 0) * 34]; }; // 火焰一樣飄
export const WARP = { mane: lick(330, 260, 13), forelock: lick(300, 200, 12), maneF: (x, y, ch) => { const k = Math.max(0, (330 - y) / 260); return [x + Math.sin(x * .02 + y * .012 + (ch.wph || 0) - .6) * k * 6 * (ch.wave || 0), y - k * (ch.bristle || 0) * 18]; } };
export const SPRING = { mane: { w: 15, z: .3, g: .1, v: .00016, vy: .0001, max: .2, wind: .01 }, lock: { w: 14, z: .26, g: .15, v: .0002, vy: .0002, max: .35, wind: .02 }, tur: { w: 8.5, z: .1, g: 1, v: .0007, vy: .0004, max: 1.25, wind: .035 }, leaf: { w: 14, z: .22, g: .1, v: .0002, vy: .0002, max: .14, wind: .03 }, earN: { w: 13, z: .24, g: .25, v: .0003, vy: -.0004, max: .6, wind: .02 }, earF: { w: 14, z: .24, g: .2, v: .0002, vy: .0003, max: .5, wind: .02 }, tail1: { w: 12, z: .22, g: .2, v: -.0002, vy: .0003, max: .6, wind: .07 }, tail2: { w: 11, z: .2, g: .1, v: -.0003, vy: .0003, max: .7, wind: .12 } };
export const BLEND = { hurt: .05, attack: .05, down: .08, cast: .1, run: .1, idle: .16 };
const TAU = Math.PI * 2, sm = t => { t = t < 0 ? 0 : t > 1 ? 1 : t; return t * t * (3 - 2 * t); }, L = (a, b, k) => a + (b - a) * k, seg = (u, ...k) => { for (let i = 0; i < k.length - 2; i += 2) if (u <= k[i + 2]) return L(k[i + 1], k[i + 3], sm((u - k[i]) / (k[i + 2] - k[i] || 1))); return k[k.length - 1]; };
const LEGS = ['legBN', 'legBF', 'legFN', 'legFF'];
export function pose(p, f, { anim, u, t, clock, small, blink }) {
  const w = (n, v) => { p[n] = (p[n] || 0) + v; }, br = Math.sin(clock * 3.1); f.mouth = .22 + br * .06; f.brow = 0; f.browA = 0; // 平常也喘氣，嘴巴開一點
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
    case 'down': case 'fall': case 'prone': { const k = sm(Math.min(1, t / .42)), z = t > .42 ? Math.exp(-(t - .42) * 6) * Math.sin((t - .42) * 22) * .09 : 0; w('root.r', -2.86 * k + z); w('root.y', -Math.sin(k * Math.PI) * 190 - 70 * k); w('root.x', -60 * k); w('head.r', .22 * k); LEGS.forEach((n, i) => { w(n + '.r', (i % 2 ? .2 : -.16) * k + (t > .42 ? Math.sin(clock * 7 + i * 1.7) * .07 * Math.max(.25, Math.exp(-(t - .42) * .8)) : 0)); w(n + '.y', 24 * k); }); f.eyes = 'dizzy'; f.mouth = .9; f.brow = -14; f.browA = -.3; break; }
  }
  w('jaw.r', f.mouth * .3); w('jaw.y', f.mouth * 16); w('browN.y', f.brow); w('browF.y', f.brow); w('browN.r', f.browA); w('browF.r', -f.browA); w('vein.sx', 1 + Math.sin(clock * 12) * .12); w('vein.sy', 1 + Math.sin(clock * 12) * .12);
}
export function show(f) { const h = { eyeHurt: 1, eyeDizzy: 1, eyeShut: 1, puff: f.puff ? 0 : 1, vein: f.vein ? 0 : 1 }; if (f.eyes !== 'open') { h.eyeN = h.eyeF = 1; h['eye' + f.eyes[0].toUpperCase() + f.eyes.slice(1)] = 0; if (f.eyes !== 'shut') h.browN = h.browF = f.eyes === 'dizzy' ? 0 : 1; } return h; }
