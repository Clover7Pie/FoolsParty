// 繪本風的幻影狼（照立繪 mon_wisp）：精靈養的靈體狼。冰藍的毛、白的臉和胸口、會發光的葉子紋，鬃毛和尾巴是霧做的，越到尖端越淡。
// 座標是原稿像素，腳底 y=1240，臉朝右。頭的座標用另一組比較大的格子畫（HX 換算）。
// 動作：idle guard（壓低身體低吼）attack（撲上去咬）cast／cheer／sing（仰頭長嚎）run walk hurt down fly；透明度變低時整隻往上散成霧（進場、消失）。
import { mix, hash, parse } from './story-paint.js';
const C = { m: '#86aef0', l: '#b4d6fc', h: '#dcefff', w: '#eef6ff', ws: '#c2d6fa', wd: '#9bb8f0', d: '#6289dc', x: '#4468bd', cy: '#8fe3ff', cyl: '#d4f8ff', lav: '#a7a4e2', nose: '#33417f' }, IN = '#2c4488', ED = '#3560b4', FX = '#4f9de0';
const TAU = Math.PI * 2, cl = (v, a, b) => (v < a ? a : v > b ? b : v), sm = t => { t = cl(t, 0, 1); return t * t * (3 - 2 * t); };
const both = (b, f) => { for (const c of [b.a, b.b]) f(c); };
const xf = (s, tx, ty, draw) => b => { both(b, c => { c.save(); c.translate(tx, ty); c.scale(s, s); }); draw(b); both(b, c => c.restore()); };
// 漸漸變透明：圓形（霧的尖端）或上下（腿根）
const melt = (b, x, y, r, k = 1, r0 = .1) => both(b, c => { c.save(); c.globalCompositeOperation = 'destination-out'; const g = c.createRadialGradient(x, y, r * r0, x, y, r); g.addColorStop(0, `rgba(0,0,0,${k})`); g.addColorStop(.5, `rgba(0,0,0,${k * .55})`); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); c.restore(); });
const topFade = (b, x0, x1, y0, y1) => both(b, c => { c.save(); c.globalCompositeOperation = 'destination-out'; const g = c.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(.3, 'rgba(0,0,0,.85)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(x0, y0 - 60, x1 - x0, y1 - y0 + 60); c.restore(); });
// 一撮霧毛：S 形，根部寬、尖端翹；上緣亮、下緣暗、中間一條白
function curl(b, x, y, ang, len, w, bend, { m = C.m, l = C.l, d = C.d, h = C.h, ink = 5.5, inkC = ED, open = 1 } = {}) {
  const dx = Math.cos(ang), dy = Math.sin(ang), P = (t, o) => { const q = o * w + bend * (Math.sin(t * Math.PI * .95) * .55 - t * t * t * .9); return `${(x + dx * len * t - dy * q).toFixed(1)},${(y + dy * len * t + dx * q).toFixed(1)}`; };
  const E = [`${P(.1, .52)} ${P(.42, .5)} ${P(.7, .3)} ${P(.88, .13)} ${P(1.03, 0)}`, `${P(.12, -.46)} ${P(.36, -.42)} ${P(.62, -.22)} ${P(.84, -.1)} ${P(1.03, 0)}`]; for (const q of E) under(b, q, ink + 3, inkC, 0);
  b.shape(`${P(-.06, -.3)} ${P(-.08, .3)} ${P(.16, .54)} ${P(.42, .5)} ${P(.7, .3)} ${P(.88, .13)} ${P(1.04, 0)}! ${P(.84, -.1)} ${P(.62, -.22)} ${P(.36, -.42)} ${P(.12, -.46)}`, m, { line: !open, ink, inkC });
  b.sh(`${P(-.1, .1)} ${P(.2, .16)} ${P(.5, .1)} ${P(.94, .02)}! ${P(.7, .34)} ${P(.4, .6)} ${P(-.1, .7)}`, d, .75, .12).sh(`${P(0, -.4)} ${P(.3, -.5)} ${P(.62, -.3)} ${P(1.02, 0)}! ${P(.62, -.08)} ${P(.34, -.14)} ${P(.1, -.18)}`, l, .95, 0).sh(`${P(.14, -.4)} ${P(.4, -.38)} ${P(.74, -.14)}! ${P(.42, -.22)}`, h, .9, 0);
  if (open) b.ln(E, ink, inkC, { free: true, taper: 2 });
}
function tufts(path, step, amp, lean, seed) { const p = parse(path), out = []; let d = 0, next = 0, i = 0; for (let k = 1; k < p.length; k++) { const a = p[k - 1], q = p[k], l = Math.hypot(q.x - a.x, q.y - a.y); while (d + l >= next) { const t = (next - d) / (l || 1), x = a.x + (q.x - a.x) * t, y = a.y + (q.y - a.y) * t, ux = (q.x - a.x) / l, uy = (q.y - a.y) / l, z = amp * (.6 + hash(i, seed) * .7), g = step * lean * (.6 + hash(i, seed + 3) * .7); out.push(`${x.toFixed(1)},${y.toFixed(1)}`, `${(x + ux * (step * .5 + g) + uy * z).toFixed(1)},${(y + uy * (step * .5 + g) - ux * z).toFixed(1)}!`); next += step * (.75 + hash(i, seed + 7) * .5); i++; } d += l; } const q = p[p.length - 1]; out.push(`${q.x},${q.y}`); return out.join(' '); }
// 邊緣往裡面透出來的冷光；under：線的底下先鋪一層同色，淡掉時才不會變黑
const glow = (b, k = 1, col = C.cyl) => b.clip(b.a, c => { c.beginPath(); b.cur.forEach((p, i) => (i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y))); c.closePath(); c.strokeStyle = col; c.lineJoin = 'round'; for (const [w, a] of [[64, .1], [44, .14], [28, .2], [15, .3]]) { c.lineWidth = w; c.globalAlpha = a * k; c.stroke(); } });
const under = (b, path, w, col, closed = 1) => { const p = parse(path, !!closed), c = b.a; c.save(); c.beginPath(); p.forEach((q, i) => (i ? c.lineTo(q.x, q.y) : c.moveTo(q.x, q.y))); if (closed) c.closePath(); c.strokeStyle = col; c.lineWidth = w; c.lineJoin = c.lineCap = 'round'; c.stroke(); c.restore(); };
// 會發光的葉子
const leaf = (x, y, x1, y1, w) => { const dx = x1 - x, dy = y1 - y, P = (t, o) => `${(x + dx * t - dy * o * w).toFixed(1)},${(y + dy * t + dx * o * w).toFixed(1)}`; return `${P(0, 0)}! ${P(.28, .5)} ${P(.62, .5)} ${P(1.04, 0)}! ${P(.7, -.42)} ${P(.34, -.44)}`; };
const sprig = (b, stem, leaves, w = 8) => { b.cur = null; const L = leaves.map(q => leaf(...q)); for (const [k, al] of [[26, .16], [16, .28], [8, .5]]) { b.a.save(); b.a.lineJoin = 'round'; b.a.globalAlpha = al; b.a.strokeStyle = '#3fc6ff'; b.a.lineWidth = k; for (const s of [...L.map(s => [parse(s, true), 1]), [parse(stem), 0]]) { b.a.beginPath(); s[0].forEach((p, i) => (i ? b.a.lineTo(p.x, p.y) : b.a.moveTo(p.x, p.y))); if (s[1]) b.a.closePath(); b.a.stroke(); } b.a.restore(); } b.st(stem, w, '#ffffff', { free: true, taper: 0 }); for (const s of L) b.shape(s, '#ffffff', { line: false }); };

// ---------- 尾巴：一大團往上捲的霧 ----------
function tail(b) {
  const T = '500,745 470,700 420,668 372,640 350,600 358,565 392,558 446,580! 420,535 370,520 335,522 360,490 410,480 470,495 530,485 566,438! 530,450 495,440 540,400 566,350 560,280 520,210 474,178! 500,230 500,270 470,215 410,185 345,175 310,150 308,115 340,75 390,60 430,76! 390,50 330,46 270,80 248,130 270,170 320,195 350,225 320,265 270,275 200,258 130,270 80,310 66,345! 110,312 160,302 200,305 140,350 95,410 80,470 76,395! 40,450 28,520 45,590 90,620 120,650 130,662 96,658! 110,700 150,738 210,748 270,728 320,706 370,722 420,775 480,790'; under(b, T, 9, FX); b.shape(T, C.l, { ink: 5, inkC: FX });
  b.soft(300, 520, 160, 160, C.cy, .55).soft(420, 250, 110, 90, C.cy, .9).soft(290, 130, 60, 70, C.cy, .5);
  b.sh('345,176 420,186 440,240 420,290 370,320 300,284 268,276 330,262 352,225', '#6fcaf8', .85, .1).sh('268,166 330,178 400,196 380,214 340,206 300,194', C.cyl, .9, 0);
  b.sh(['66,345 90,296 150,262 230,264 310,290 390,336 470,362 530,340 562,290 560,360 530,410 490,442 440,410 370,372 300,350 220,350 160,384 110,440 82,486 84,430 120,364 190,308 130,302', '474,178 520,214 558,290 552,340 520,360 516,300 504,268 500,226'], C.w, 1, .06);
  b.sh('470,364 530,344 564,300 562,350 530,410 480,446 440,440 380,420 440,410 500,400', C.cyl, .8, .05);
  b.sh('240,440 330,426 420,456 520,486 440,492 370,496 338,524 306,566 316,620 370,656 440,696 500,745 480,790 420,730 350,680 280,610 236,530', C.m, .9, .18).sh('290,470 340,454 400,474 350,494 320,528 294,580 300,630 350,672 300,640 268,570 270,510', C.d, .6, .12);
  b.sh('340,522 380,522 424,540 444,578 400,556 362,560 346,590 340,560', C.w, .95, 0);
  b.sh('28,520 42,450 74,398 72,470 104,540 170,596 240,634 330,660 400,690 460,740 480,790 400,752 330,704 280,690 230,700 180,690 110,640 50,600', C.w, .97, .06).sh('96,658 150,684 220,704 290,690 340,704 270,730 210,750 150,740 110,702', C.cyl, .85, .05).sh('46,560 90,600 140,640 200,670 250,676 200,690 130,664 60,606', C.cy, .6, 0);
  b.st(['150,330 230,322 330,352 430,404 500,420', '130,420 150,500 220,580 320,634', '110,470 140,560 210,622', '262,110 280,80 330,58', '300,276 380,318 470,340'], 9, '#ffffff', { alpha: .85 }).ln(['236,440 226,520 262,600 330,664 420,728', '300,350 380,378 440,412 494,440', '110,440 126,520 180,590', '340,522 306,566 316,622 372,658', '160,302 230,300 300,322', '270,170 262,140 280,104'], 3.6, FX, { alpha: .75 });
  b.cur = parse(T, true); glow(b, .7, '#ffffff');
  melt(b, 430, 72, 90, .9); melt(b, 60, 350, 76, .85); melt(b, 74, 400, 66, .7); melt(b, 568, 436, 60, .85); melt(b, 474, 176, 60, .8); melt(b, 448, 582, 50, .75); melt(b, 92, 656, 54, .8);
}
// ---------- 鬃毛（頭後面往後飄，尖端化成霧） ----------
const maneB = b => {
  b.shape('720,360 820,280 960,320 960,620 860,760 700,790 640,660', C.d, { line: false });
  for (const [x, y, a, l, w, k, z] of [[780, 716, 2.78, 270, 124, 54, 1], [800, 300, -2.72, 276, 112, -54, 0], [760, 610, 3.1, 360, 160, 74, 2], [780, 400, -2.92, 340, 140, -70, 1], [750, 500, 3.02, 430, 170, -86, 0], [810, 660, 2.86, 220, 104, 40, 0], [820, 350, -2.8, 170, 84, -34, 2], [800, 560, 3.05, 210, 110, 46, 1]]) {
    const o = [{}, { m: mix(C.m, C.l, .4), d: C.m, l: C.h, h: '#ffffff' }, { m: mix(C.m, C.d, .45), d: C.x, l: C.m, h: C.l }][z]; curl(b, x, y, a, l, w, k, { ink: 4.6, ...o }); if (l > 230) melt(b, x + Math.cos(a) * l * 1.02, y + Math.sin(a) * l * 1.02, l * .34, .95); }
  b.cur = null; b.soft(560, 470, 150, 170, C.cy, 0);
};
// ---------- 身體 ----------
function body(b) {
  b.shape('860,700 740,690 640,724 540,752 450,752 380,776 330,820! 316,872 290,930! 330,930 352,960 400,990 470,992 560,1000 640,1026 720,1040 830,1040 920,1000 960,900 950,780', C.m, { ink: 5.5, inkC: ED });
  b.soft(480, 800, 200, 60, C.l, .85, -.1).soft(640, 990, 220, 60, C.h, .8).soft(700, 760, 150, 60, C.d, .85).soft(380, 900, 90, 110, C.l, .4);
  b.sh(tufts('600,1050 560,960 580,880 640,820 700,790', 50, 40, .2, 4) + ' 960,720 960,1050', C.d, .5, .2);
  b.sh('470,1010 500,950 480,900 520,860! 540,920 580,960 640,980 720,990 760,1060 600,1060', C.d, .62, .2).sh('440,1000 540,984 640,1004 740,1012 740,1060 560,1060', C.l, .9, .1);
  b.sh(['396,772 470,748 560,748 520,766 450,776', '330,830 380,786 440,772 390,806 350,850 326,890'], C.h, .85, 0);
  for (const [x, y, a, l] of [[560, 800, 2.6, 64], [500, 830, 2.7, 56], [620, 850, 2.5, 60], [560, 900, 2.6, 56], [470, 780, 2.8, 50], [660, 800, 2.5, 50], [430, 950, 2.4, 44]]) b.st(`${x},${y} ${x + Math.cos(a) * l * .5 + 6},${y + Math.sin(a) * l * .5 + 6} ${x + Math.cos(a) * l},${y + Math.sin(a) * l}`, 9, y % 20 ? C.l : C.d, { alpha: .75 });
  glow(b, .9);
  b.ln(['640,724 600,760 540,790!', '700,740 660,790 610,820!', '590,1008 570,950 600,900!'], 4.6, IN, { alpha: .75 });
}
const bodyMark = b => { sprig(b, '430,960 446,916 474,874 500,836', [[494, 844, 532, 780, .36], [484, 868, 556, 830, .32], [462, 886, 434, 820, .34], [452, 914, 522, 890, .3]], 8); };
const shMark = b => sprig(b, '744,1000 732,950 706,906 668,872', [[666, 874, 582, 856, .32], [674, 870, 642, 796, .32], [696, 890, 702, 806, .32], [714, 916, 628, 924, .3], [728, 940, 768, 874, .32]], 9);
// 胸口的白毛（頭低頭高都蓋住脖子）
function ruff(b) {
  b.shape('720,560 800,520 980,560 1050,660 1076,740 1130,786! 1090,808 1058,812 1080,860 1086,916! 1044,892 1022,884 1024,950 1000,1006! 970,960 958,940 940,990 908,1040! 890,980 882,944 850,980 806,1004! 818,950 802,906 768,924 716,926! 748,884 754,842 716,846 668,836! 710,800 726,764 700,750 652,744! 700,712 716,650', C.w, { ink: 5.5, inkC: ED });
  b.sh('700,520 1040,560 1070,720 1040,752 1000,800! 984,752 940,800 900,836! 890,776 840,812 794,826! 806,770 760,780 716,784! 746,736 700,730 640,740 690,640', C.d, .8, .15).sh('760,540 1040,600 1050,690 1000,720 960,752! 950,712 900,740 860,768! 860,716 800,730 770,730', C.x, .4, .1);
  for (const [x, y, a, l, w] of [[790, 800, 2.0, 120, 64], [860, 830, 1.8, 150, 74], [940, 830, 1.62, 170, 72], [1010, 790, 1.4, 140, 66], [1050, 740, 1.05, 100, 54], [830, 900, 1.9, 90, 46], [900, 930, 1.75, 96, 46], [990, 890, 1.45, 100, 46]]) { const dx = Math.cos(a), dy = Math.sin(a), P = (t, o) => `${(x + dx * l * t - dy * w * o).toFixed(0)},${(y + dy * l * t + dx * w * o).toFixed(0)}`; b.sh(`${P(0, .1)} ${P(.3, .5)} ${P(.7, .32)} ${P(1.05, .1)}! ${P(.66, .06)} ${P(.3, .1)}`, C.ws, .9, .12).st(`${P(.05, -.35)} ${P(.45, -.3)} ${P(.95, .02)}`, 9, '#ffffff', { alpha: .9 }); b.ln(`${P(.2, .5)} ${P(.62, .36)} ${P(1.02, .1)}`, 4, ED, { alpha: .7 }); }
  b.soft(1080, 800, 60, 70, C.cy, .55).soft(860, 1000, 160, 60, C.cy, .35);
}
// ---------- 腿 ----------
const FT = far => (far ? mix(C.m, C.d, .5) : C.m);
function legFr(cx, far) { return b => {
  const P = a => a.map(([x, y, c]) => `${cx + x},${y}${c ? '!' : ''}`).join(' '), w = far ? mix(C.w, C.wd, .5) : C.w;
  b.shape(P([[-84, 850], [78, 850], [80, 930], [54, 1020], [40, 1090], [88, 1134], [110, 1176], [108, 1220], [76, 1240], [-28, 1240], [-62, 1222], [-64, 1172], [-52, 1112], [-58, 1050], [-84, 1022], [-124, 1020, 1], [-96, 990], [-126, 962, 1], [-94, 940]]), FT(far), { ink: 5.5, inkC: ED });
  b.grad(0, 930, 0, 1130, [[0, FT(far), 0], [.45, C.l, far ? .5 : .85], [1, w, 1]]).sh(P([[-70, 960], [-30, 1000], [-20, 1080], [-22, 1150], [-40, 1240], [-80, 1240], [-70, 1100], [-130, 1010]]), far ? C.d : C.wd, .6, .15);
  b.sh(P([[40, 900], [70, 930], [50, 1010], [30, 1060, 1], [26, 990], [6, 1010, 1], [14, 940]]), far ? C.x : C.d, .45, .1).st(P([[34, 1040], [28, 1090], [44, 1140], [74, 1168]]), 12, '#ffffff', { alpha: far ? .4 : .95 });
  b.sh(P([[-56, 1200], [0, 1222], [60, 1222], [104, 1196], [108, 1230], [70, 1246], [-40, 1246]]), C.ws, .9, .1).ln([P([[74, 1238], [74, 1206], [58, 1184]]), P([[34, 1240], [32, 1204], [18, 1184]]), P([[-84, 1022], [-60, 1036], [-44, 1060]])], 5, IN, { alpha: .9 }).soft(cx - 40, 1210, 44, 40, C.cy, .7);
  glow(b, far ? .5 : .8); topFade(b, cx - 140, cx + 130, 850, 950);
}; }
function legBk(cx, far) { return b => {
  const P = a => a.map(([x, y, c]) => `${cx + x},${y}${c ? '!' : ''}`).join(' '), w = far ? mix(C.w, C.wd, .5) : C.w;
  b.shape(P([[-84, 800], [120, 800], [124, 900], [92, 980], [30, 1036], [-2, 1090], [26, 1132], [66, 1170], [68, 1218], [40, 1240], [-62, 1240], [-94, 1222], [-94, 1168], [-86, 1112], [-108, 1066], [-140, 1050, 1], [-104, 1010], [-96, 950], [-96, 880]]), FT(far), { ink: 5.5, inkC: ED });
  b.grad(0, 960, 0, 1140, [[0, FT(far), 0], [.5, C.l, far ? .5 : .85], [1, w, 1]]).sh(P([[-100, 900], [-60, 960], [-60, 1040], [-50, 1110], [-60, 1240], [-110, 1240], [-100, 1110], [-140, 1040]]), far ? C.d : C.wd, .55, .15);
  b.sh(P([[60, 840], [116, 860], [96, 970], [44, 1034], [50, 960], [16, 990, 1], [36, 920]]), far ? C.x : C.d, .5, .12).st(P([[-10, 1040], [-24, 1090], [0, 1136], [30, 1166]]), 12, '#ffffff', { alpha: far ? .4 : .95 });
  b.sh(P([[-90, 1200], [-30, 1222], [26, 1222], [64, 1196], [68, 1230], [40, 1246], [-70, 1246]]), C.ws, .9, .1).ln([P([[36, 1238], [36, 1206], [22, 1184]]), P([[-4, 1240], [-6, 1204], [-20, 1184]])], 5, IN, { alpha: .9 }).soft(cx - 70, 1200, 44, 40, C.cy, .7);
  glow(b, far ? .5 : .8); topFade(b, cx - 150, cx + 130, 800, 910);
}; }
// 腳邊的霧：一條往上捲的帶子
function mist(b) {
  const T = '60,300 14,286 -30,250 -44,196 -20,150 24,128 40,96 14,62 24,24 66,6 120,20! 82,30 66,52 86,84 90,122 62,158 26,178 22,214 48,246 96,262 130,290'; under(b, T, 8, FX); b.shape(T, C.cyl, { ink: 4.5, inkC: FX }).sh('60,300 14,286 -30,250 -44,196 -20,150 24,128 6,170 -4,210 20,250 70,280', C.cy, .8, .1).sh('40,96 14,62 24,24 66,6 48,36 44,64 66,96 58,130', C.cy, .7, 0).st('0,230 -10,190 20,156 60,130', 8, '#ffffff', { alpha: .9 });
  melt(b, 120, 20, 90, 1); melt(b, 110, 290, 60, 1);
}
const flick = b => { const T = '10,4! 54,20 74,60 62,104 26,130! 44,96 46,60'; under(b, T, 7, FX); b.shape(T, C.cyl, { ink: 4, inkC: FX }).sh('30,10 74,60 30,130 60,90', C.cy, .7, 0); melt(b, 14, 4, 40, .8); };
const halo = b => { b.cur = null; const c = b.a, g = c.createRadialGradient(200, 200, 20, 200, 200, 200); g.addColorStop(0, 'rgba(120,205,255,.44)'); g.addColorStop(.5, 'rgba(110,190,255,.37)'); g.addColorStop(.8, 'rgba(110,180,255,.29)'); g.addColorStop(1, 'rgba(110,180,255,.2)'); c.fillStyle = g; c.fillRect(0, 0, 400, 400); };

// ---------- 頭（大格子） ----------
const HS = .82, HTX = 40, HTY = 66, hx = d => xf(HS, HTX, HTY, d), HB = (x0, y0, x1, y1) => [x0 * HS + HTX, y0 * HS + HTY, x1 * HS + HTX, y1 * HS + HTY].map(Math.round), hp = (x, y) => [Math.round(x * HS + HTX), Math.round(y * HS + HTY)];
const cheekF = b => b.shape('1380,470 1440,496 1486,508! 1456,552 1490,574 1540,566! 1516,610 1500,626 1536,660 1552,712! 1500,694 1486,694 1504,740 1500,796! 1462,760 1444,752 1448,790 1438,836! 1396,792 1360,740 1340,600', C.l, { ink: 6.5, inkC: IN }).sh('1360,480 1420,540 1440,620 1450,700 1420,790 1340,760', C.d, .8, .2).sh(['1470,640 1520,664 1545,706 1490,684', '1450,560 1500,582 1530,574 1490,600'], C.h, .9, 0).ln(['1500,626 1470,616', '1486,694 1460,676', '1444,752 1430,730'], 5, IN);
function earF(b) { b.shape('1280,360 1330,300 1396,240 1444,204! 1466,280 1462,360 1450,440 1400,470 1330,420', C.l, { ink: 7, inkC: IN }).sh('1350,392 1386,310 1438,246! 1452,300 1448,370 1420,410', C.lav, 1, .3).sh('1330,400 1352,366! 1372,384 1392,326! 1402,366 1430,350! 1424,400 1456,430 1410,470 1350,440', C.w, 1, .1).sh('1280,360 1330,300 1396,240 1440,212 1380,300 1330,380', C.m, .6, .1); }
function earN(b) {
  b.shape('918,420 908,320 936,220 976,126 1022,58! 1074,130 1134,214 1184,310 1200,384 1130,400 1060,440 980,450', C.w, { ink: 7.5, inkC: IN });
  b.sh('1022,58 1074,130 1134,214 1184,310 1200,390 1140,400 1100,380 1110,330 1088,240 1050,150', C.m, .95, .15).sh('1030,80 1080,150 1130,230 1168,310 1130,290 1092,210', C.l, .95, 0);
  b.sh('962,320 970,220 998,146 1022,104! 1058,176 1084,256 1096,350 1040,390 980,380', C.lav, 1, .3).sh('975,300 982,220 1010,150 1022,124 1030,200 1010,260', '#8a88d2', .7, 0);
  b.sh('936,440 962,400 950,318! 986,344 984,258! 1022,296 1040,214! 1066,268 1084,320 1112,370! 1086,356 1096,410 1030,440', C.w, 1, .1).ln(['962,330 986,350 990,280', '1012,300 1034,300 1040,230', '1070,290 1088,340 1110,366'], 4.4, IN, { alpha: .75 }).sh('912,400 910,330 930,250 946,300 946,380 960,440', C.ws, .8, 0);
}
function head(b) {
  b.shape('920,360 1000,290 1100,262 1165,296 1204,346! 1188,262! 1254,300 1298,352 1356,396 1408,452 1430,506 1420,560 1444,600 1452,640 1440,690 1404,704! 1370,684 1300,688 1230,672 1184,644 1164,620! 1176,676 1204,722 1210,752 1110,752 1046,772 1002,818! 992,774 1006,736! 958,752 924,776 900,812! 884,752 892,700 912,662! 878,666 848,684 824,714! 826,652 856,610 898,580! 858,588 816,560 786,506! 838,520 888,512 928,502! 896,482 872,446 864,404! 890,422', C.m, { ink: 8, inkC: IN });
  // 白的臉頰和嘴
  b.sh('1010,600 1040,560 1130,574 1236,566 1300,556 1352,578 1360,620 1400,660 1460,640 1450,720 1300,700 1160,620 1210,770 1100,770 1000,840 880,830 896,740 930,700 910,690 960,660 1010,640! 960,630 930,600! 980,606', C.w, 1, .18);
  b.sh('1210,770 1130,740 1060,726 1000,740 950,744 900,790 880,840 1000,850 1100,790', C.ws, .85, .1).sh(['900,700 930,670 990,650 950,690 912,740', '1010,736 1050,710 1110,700 1070,730 1010,780'], C.ws, .7, 0);
  glow(b, .8);
  // 眼窩的白、頭頂的藍
  b.sh('1034,448 1084,434 1150,446 1206,484 1254,548 1290,560 1340,556 1376,520 1416,498 1424,540 1400,590 1330,600 1230,596 1130,576 1070,540', C.w, .98, .1);
  b.sh('1000,300 1100,272 1160,300 1190,350 1140,360 1070,350 1000,380 920,420 890,420 940,350', C.l, .9, .1).sh('1200,284 1260,316 1300,366 1370,416 1410,470 1360,440 1290,400 1230,370', C.l, .95, 0).sh('1210,350 1300,410 1360,470 1330,530 1290,556 1240,520 1180,460 1120,420', C.d, .4, .1);
  b.sh(['930,470 990,470 1040,500 1000,520 950,508', '880,540 940,540 1000,560 960,574 910,572', '870,640 910,610 970,600 930,636 880,662'], C.d, .7, .15).sh(['800,516 850,534 910,532 870,560 830,556', '840,690 860,640 900,606 960,590 910,630', '880,430 920,460 960,470 930,480 896,466'], C.h, .95, 0);
  for (const [p, c] of [['960,430 1000,410 1050,404', C.l], ['950,400 1000,370 1060,366', C.h], ['1240,480 1262,520 1290,540', C.l]]) b.st(p, 11, c, { alpha: .8 });
  b.ln(['912,662 950,640 990,634', '1006,736 1040,714 1080,704', '898,580 936,584', '928,502 970,506', '1204,346 1220,376', '1444,600 1410,606'], 5, IN, { alpha: .85 });
  b.ln(['1164,620 1184,644 1230,672 1300,688 1370,684 1406,702 1440,690 1452,650'], 8, IN, { taper: 0, free: true }).ln('1412,660 1408,690', 5.5, IN);
  // 上排的牙
  b.cur = null; b.shape('1186,652 1202,706! 1226,674', '#ffffff', { ink: 4.6, inkC: IN }).shape('1376,686 1386,738! 1408,706', '#ffffff', { ink: 4.6, inkC: IN }).shape('1262,688 1272,704! 1286,690', '#ffffff', { ink: 3.6, inkC: IN });
  // 鼻子
  b.shape('1344,606 1370,590 1414,594 1450,608 1456,634 1434,656 1398,668 1374,644', C.nose, { ink: 6, inkC: '#1c2656' }).sh('1360,606 1380,596 1420,602 1440,612 1400,612 1376,618', '#7f92d8', .95, 0).dot(1380, 636, 8, '#141c44', { ry: 6 }).dot(1426, 636, 6, '#141c44', { ry: 6 }).dot(1394, 603, 9, '#dfe8ff', { ry: 4 });
}
const headMark = b => sprig(b, '1300,548 1298,506 1286,478', [[1290, 482, 1240, 352, .34], [1282, 492, 1188, 414, .32], [1302, 498, 1348, 424, .38]], 11);
function jaw(b) { // 下巴：裡面整片都是嘴
  b.shape('1100,640 1200,620 1400,660 1408,706 1396,760 1366,810 1296,842 1232,826 1180,788 1110,760 1080,700', C.w, { ink: 7.5, inkC: IN }).sh('1090,720 1160,760 1230,800 1300,816 1380,780 1360,830 1290,850 1200,820 1110,770', C.ws, .9, .15);
  b.sh('1150,600 1170,672 1206,734 1262,774 1330,782 1382,734 1396,680 1390,640', '#4b3a63', 1, .3).sh('1180,650 1390,650 1390,700 1290,704 1200,690', '#33264c', .8, 0);
  b.cur = null; b.shape('1368,752 1376,712! 1394,730 1388,748', '#ffffff', { ink: 4.4, inkC: IN }).shape('1206,734 1222,704! 1238,756', '#ffffff', { ink: 4.4, inkC: IN });
}
const tongue = b => b.shape('1204,716 1232,698 1290,700 1332,716 1362,764 1372,812 1346,846 1304,840 1276,800 1254,762 1216,744', '#f79db0', { ink: 6, inkC: '#8c3f63' }).sh('1204,716 1240,726 1290,760 1320,820 1340,850 1300,846 1270,800 1240,762', '#dc6e8c', .7, .1).ln('1262,718 1306,744 1326,790', 4.4, '#c04f74').dot(1340, 770, 9, '#ffe0e6', { ry: 16, rot: -.4 });
const eyeN = b => { b.shape('1058,456! 1112,470 1166,490 1206,526 1238,574! 1180,572 1126,562 1096,530 1076,494', '#e6fbff', { ink: 0, line: false }).sh('1056,452 1112,468 1170,490 1210,530 1236,570 1200,540 1150,514 1090,496', '#8ec5ee', .9, 0);
  b.clip(b.a, c => { const g = c.createLinearGradient(0, 486, 0, 566); g.addColorStop(0, '#1673c4'); g.addColorStop(.5, '#1fb0f2'); g.addColorStop(1, '#8df3ff'); c.fillStyle = g; c.beginPath(); c.ellipse(1158, 528, 40, 42, 0, 0, 7); c.fill(); }); b.dot(1160, 524, 10, '#0f2f66', { ry: 27 }).dot(1142, 512, 11, '#ffffff', { ry: 10 }).dot(1178, 552, 6, '#ffffff', { alpha: .9 });
  b.cur = null; b.ln('1046,446 1108,466 1168,486 1210,524 1246,582', 17, '#131c44', { free: true, taper: 0 }).ln('1066,474 1092,530 1124,564 1180,576 1240,578', 9, '#131c44', { free: true, taper: 0 }).ln('1040,440 1066,462 1080,500', 13, '#131c44', { free: true, taper: 2 }); };
const eyeF = b => { b.shape('1420,518! 1382,532 1352,552 1332,580! 1360,592 1392,586 1408,558', '#e6fbff', { ink: 0, line: false }).sh('1420,514 1380,530 1350,552 1334,576 1366,560 1404,538', '#8ec5ee', .9, 0).dot(1372, 566, 21, '#1f9fe6', { ry: 26 }).dot(1372, 578, 14, '#8df3ff', { ry: 10 }).dot(1373, 564, 6, '#0f2f66', { ry: 18 }).dot(1364, 554, 6, '#ffffff');
  b.cur = null; b.ln('1428,508 1384,526 1350,550 1326,584', 14, '#131c44', { free: true, taper: 0 }).ln('1420,516 1410,560 1392,588 1360,594 1330,584', 8, '#131c44', { free: true, taper: 0 }); };
const eyeShut = b => b.ln('1070,500 1110,536 1168,548 1224,532', 15, '#131c44', { free: true, taper: 0 }).ln('1336,556 1364,562 1394,550 1412,528', 12, '#131c44', { free: true, taper: 0 }).ln('1062,512 1048,526', 8, '#131c44', { free: true });
const eyeHurt = b => b.ln('1090,470 1160,512 1222,532! 1160,546 1100,578', 15, '#131c44', { free: true, taper: 0 }).ln('1416,490 1376,522 1344,540! 1378,554 1406,580', 12, '#131c44', { free: true, taper: 0 });
const fore = b => { // 額頭前的一撮
  for (const [x, y, a, l, w, k] of [[930, 440, -2.95, 150, 76, 22], [960, 380, -2.7, 160, 80, -30]]) curl(b, x, y, a, l, w, k, { inkC: IN, ink: 6.5 }); };

export const SIZE = [1400, 1300];
const TS = .92, TX = -40, TY = 84, tb = [10, 30, 584, 806].map((v, i) => Math.round(v * TS + (i % 2 ? TY : TX)));
export const PARTS = [
  ['haT', [0, 0, 400, 400], halo, .22, { dx: 50, dy: 190 }], ['haB', 'haT', 0, 1, { dx: 440, dy: 700 }], ['haH', 'haT', 0, 1, { dx: 780, dy: 280 }],
  ['mistBF', [-52, 0, 136, 308], mist, .7, { dx: 450, dy: 930 }], ['mistFF', 'mistBF', 0, 1, { dx: 806, dy: 934 }],
  ['tail', tb, xf(TS, TX, TY, tail), .9], ['legBF', [406, 780, 696, 1256], legBk(556, true), .85], ['legFF', [750, 830, 1030, 1256], legFr(890, true), .85], ['maneB', [330, 150, 980, 860], maneB, .85],
  ['body', [270, 670, 980, 1056], body], ['mistBN', 'mistBF', 0, 1, { dx: 300, dy: 936 }], ['mistFN', 'mistBF', 0, 1, { dx: 630, dy: 938 }], ['legBN', [260, 780, 550, 1256], legBk(410, false)], ['legFN', [606, 830, 880, 1256], legFr(744, false)], ['bodyMark', [400, 750, 590, 990], bodyMark], ['shMark', [556, 770, 794, 1020], shMark],
  ['ruff', [660, 530, 1146, 1054], ruff], ['cheekF', HB(1330, 456, 1566, 850), hx(cheekF)], ['earF', HB(1266, 190, 1480, 484), hx(earF)], ['jaw', HB(1066, 588, 1420, 860), hx(jaw)], ['tongue', HB(1190, 684, 1384, 860), hx(tongue)], ['head', HB(772, 246, 1470, 836), hx(head)], ['headMark', HB(1156, 326, 1376, 572), hx(headMark)],
  ['eyeN', HB(1024, 426, 1262, 602), hx(eyeN), 1.2], ['eyeF', HB(1312, 494, 1440, 606), hx(eyeF), 1.2], ['eyeShut', HB(1036, 484, 1426, 564), hx(eyeShut)], ['eyeHurt', HB(1076, 456, 1430, 594), hx(eyeHurt)], ['fore', HB(740, 260, 1010, 500), hx(fore)], ['earN', HB(890, 40, 1214, 464), hx(earN)],
  ['fl1', [0, -6, 84, 140], flick, .8, { dx: 1180, dy: 100 }], ['fl2', 'fl1', 0, 1, { dx: 560, dy: 60 }], ['fl3', 'fl1', 0, 1, { dx: 100, dy: 900 }],
].map(([name, box, draw, s = 1, o = {}]) => (typeof box === 'string' ? { name, use: box, ...o } : { name, box, draw, s, ...o }));
export const HIDE = ['eyeShut', 'eyeHurt', 'haT', 'haB', 'haH'];
export const SCALE = .72, AW = 1536, K = .0015, FOOT = [640, 1244], H = 1130, W = 1200, VIEW = [-330, -260, 1560, 1420];
export const BONES = {
  root: [null, 640, 900], body: ['root', 520, 900], chest: ['body', 800, 880], neck: ['chest', 860, 720], head: ['neck', 880, 560], jaw: ['head', ...hp(1150, 640)], tongue: ['jaw', ...hp(1240, 720)],
  eyeN: ['head', ...hp(1150, 526)], eyeF: ['head', ...hp(1376, 556)], earN: ['head', ...hp(1060, 410)], earF: ['head', ...hp(1380, 420)], fore: ['head', ...hp(960, 420)], hmark: ['head', ...hp(1290, 470)],
  mane1: ['neck', 800, 500], mane2: ['mane1', 640, 500], mane3: ['mane2', 500, 480],
  tail1: ['body', 372, 800], tail2: ['tail1', 170, 660], tail3: ['tail2', 180, 460], tail4: ['tail3', 330, 320],
  legBN: ['body', 420, 880], legBN2: ['legBN', 368, 1060], legBF: ['body', 566, 880], legBF2: ['legBF', 516, 1060], legFN: ['chest', 744, 920], legFN2: ['legFN', 736, 1080], legFF: ['chest', 880, 920], legFF2: ['legFF', 882, 1080],
  miBN: ['legBN2', 352, 1214], miBF: ['legBF2', 500, 1214], miFN: ['legFN2', 704, 1214], miFF: ['legFF2', 850, 1214], mark: ['body', 520, 880], smark: ['chest', 700, 910],
  fl1: ['root', 1220, 160], fl2: ['root', 600, 124], fl3: ['root', 140, 964], haT: ['tail2', 250, 390], haB: ['body', 640, 900], haH: ['head', 980, 480],
};
const kk = (a, b, v) => sm((v - a) / (b - a));
export const SKIN = {
  tail: { b: ['tail1', 'tail2', 'tail3', 'tail4'], end: [300, 130], k: .8 }, legBN: { b: ['legBN', 'legBN2'], end: [416, 1230] }, legBF: { b: ['legBF', 'legBF2'], end: [560, 1230] }, legFN: { b: ['legFN', 'legFN2'], end: [764, 1230] }, legFF: { b: ['legFF', 'legFF2'], end: [900, 1230] },
  maneB: { b: ['neck', 'mane1', 'mane2', 'mane3'], end: [360, 460], k: .8 }, body: (x, y) => { const k = kk(560, 760, x); return [['chest', k], ['body', 1 - k]]; }, bodyMark: 'mark', shMark: 'smark', ruff: (x, y) => { const k = kk(860, 680, y); return [['neck', k * .8], ['chest', 1 - k * .8]]; },
  mistBN: 'miBN', mistBF: 'miBF', mistFN: 'miFN', mistFF: 'miFF', cheekF: 'head', earF: 'earF', earN: 'earN', jaw: 'jaw', tongue: { b: ['jaw', 'tongue'], end: hp(1340, 836), k: .5 }, head: 'head', headMark: 'hmark', eyeN: 'eyeN', eyeF: 'eyeF', eyeShut: 'head', eyeHurt: 'head', fore: 'fore', fl1: 'fl1', fl2: 'fl2', fl3: 'fl3', haT: 'haT', haB: 'haB', haH: 'haH',
};
// 霧：離根部越遠飄得越大；dis＝散掉的程度（往上拉、左右晃開）
const wob = (x, y, ch, A) => { const p = ch.wph || 0; return [Math.sin(y * .016 + p) + Math.sin(y * .031 - p * 1.3) * .5, Math.cos(x * .015 + p * .9)]; };
const diss = (x, y, ch) => { const d = ch.dis || 0; if (!d) return [x, y]; const k = cl((1240 - y) / 1200, 0, 1), p = ch.wph || 0; return [x + (Math.sin(y * .018 + p * 2) * 80 + Math.sin(y * .05 + p) * 34) * d - k * 110 * d, y - d * (k * 330 + k * k * 260 + Math.sin(x * .028 + p) * 44)]; };
const flow = (f, a, b = a * .6) => (x, y, ch) => { const k = f(x, y), [s, c] = wob(x, y, ch); return diss(x + s * k * a * (ch.wave ?? 1), y + c * k * b * (ch.wave ?? 1), ch); };
export const WARP = { tail: flow((x, y) => cl(Math.hypot(x - 390, y - 800) / 620, 0, 1) ** 1.4, 22), maneB: flow((x, y) => cl((820 - x) / 440, 0, 1) ** 1.4, 10, 24), fore: flow(() => .2, 10) };
for (const n of ['mistBN', 'mistBF', 'mistFN', 'mistFF']) WARP[n] = flow((x, y) => cl((1236 - y) / 300, 0, 1), 26, 8);
for (const n of ['body', 'ruff', 'legBN', 'legBF', 'legFN', 'legFF', 'head', 'jaw', 'cheekF', 'earN', 'earF', 'headMark', 'eyeN', 'eyeF', 'eyeHurt', 'eyeShut', 'bodyMark', 'shMark', 'tongue']) WARP[n] = (x, y, ch) => diss(x, y, ch);
const tl = (w, wind, max) => ({ w, z: .3, g: .04, v: .00022, vy: .0002, max, wind });
export const SPRING = { tail1: tl(9, .05, .5), tail2: tl(8, .07, .55), tail3: tl(7, .1, .6), tail4: tl(6.5, .16, .8), mane1: tl(12, .03, .3), mane2: tl(9, .06, .5), mane3: tl(8, .1, .6), earN: { w: 14, z: .24, g: .1, v: .0002, vy: -.0003, max: .4, wind: .02 }, earF: { w: 14, z: .24, g: .1, v: .0002, vy: .0003, max: .4, wind: .02 }, tongue: { w: 13, z: .2, g: .3, v: .0002, vy: .0004, max: .6, wind: .05 }, fore: { w: 13, z: .25, g: 0, v: .0002, vy: .0003, max: .3, wind: .03 }, miBN: tl(8, .1, .9), miBF: tl(8, .1, .9), miFN: tl(8, .1, .9), miFF: tl(8, .1, .9) };
export const BLEND = { attack: .06, hurt: .05, run: .1, idle: .18, cast: .14, down: .1 };
const seg = (u, ...k) => { for (let i = 0; i < k.length - 2; i += 2) if (u <= k[i + 2]) return k[i + 1] + (k[i + 3] - k[i + 1]) * sm((u - k[i]) / (k[i + 2] - k[i] || 1)); return k[k.length - 1]; };
const LEG = ['legBN', 'legBF', 'legFN', 'legFF'];
export function pose(p, f, { anim, u, t, clock, small, blink, actor }) {
  if (!actor.wispMat) { actor.wispMat = 1; actor.mat.alphaTest = .03; actor.mat.polygonOffset = true; actor.mat.polygonOffsetUnits = -(actor.seed % 9 | 0) * 6; actor.mat.emissiveIntensity = .75; actor.u.uInk.value.set(.5, .82, 1); actor.u.uOut.value = 3; actor.u.uRim.value = .25; }
  const w = (n, v) => { p[n] = (p[n] || 0) + v; }, br = Math.sin(clock * 2.8), fl = Math.sin(clock * 1.7); f.eyes = 'open'; let m = .62 + br * .1, leg = null;
  const op = actor.opacity ?? 1; actor.opMax = Math.max(op, actor.opMax || .6); const dis = cl(1.05 - op / actor.opMax, 0, 1); p.dis = dis * .9; // 變淡的時候散成霧
  Object.assign(p, { 'root.y': -10 + fl * 7, 'body.sy': 1 + br * .014, 'neck.r': br * .018, 'head.r': Math.sin(clock * 1.3) * .03, 'chest.y': br * 3, wph: clock * 2.6, wave: 1 });
  const e = 1 + small * .24; for (const n of ['eyeN', 'eyeF']) p[n + '.sx'] = p[n + '.sy'] = e; p['head.sx'] = p['head.sy'] = 1 + small * .05; p['hmark.sx'] = p['hmark.sy'] = 1 + small * .12; p['tongue.sy'] = 1;
  p['haT.sx'] = 2; p['haT.sy'] = 2.3; p['haB.sx'] = 2.7; p['haB.sy'] = 1.9; p['haH.sx'] = 2.1; p['haH.sy'] = 1.9;
  for (const [i, n] of ['fl1', 'fl2', 'fl3'].entries()) { const c = (clock * .42 + i * .37) % 1, z = Math.sin(c * Math.PI); p[n + '.sx'] = p[n + '.sy'] = Math.max(.01, z * 1.1); p[n + '.y'] = 60 - c * 150; p[n + '.x'] = Math.sin(c * 5 + i) * 18; p[n + '.r'] = Math.sin(c * 4 + i * 2) * .7; }
  switch (anim) {
    case 'walk': case 'run': { const R = anim === 'run', a = u * TAU, O = R ? [0, .55, Math.PI + .2, Math.PI + .75] : [0, Math.PI, Math.PI * .5, Math.PI * 1.5], A = R ? .85 : .34;
      LEG.forEach((n, i) => { const s = Math.sin(a + O[i]), c = Math.max(0, Math.cos(a + O[i])); w(n + '.r', -s * A + (R ? (i < 2 ? .1 : -.12) : 0)); w(n + '2.r', (i < 2 ? 1 : -1) * c * (R ? -.9 : -.5) * (i < 2 ? -1 : 1) * -1); w(n + '.y', -c * (R ? 34 : 18)); });
      if (R) { w('root.y', -34 - Math.sin(a) * 26); w('body.r', Math.cos(a) * .1 - .02); w('chest.r', -Math.cos(a) * .1); w('neck.r', .12 - Math.cos(a - .5) * .06); w('neck.x', 26); w('head.r', .02 + Math.cos(a) * .05); p.wave = 1.5; p.wph = clock * 9; m = .9; for (const n of ['earN', 'earF']) w(n + '.r', -.3); } else { w('body.y', -Math.abs(Math.cos(a)) * 9); w('neck.r', Math.sin(a * 2) * .03); } break; }
    case 'attack': case 'shoot': { const k = seg(u, 0, 0, .28, -1, .5, 1, .74, .85, 1, 0), g = Math.max(0, k), c = Math.max(0, -k); // 往後一縮，撲上去，喀嚓一口
      w('body.x', k * 110); w('root.y', c * 34 - g * 70); for (const n of LEG) w(n + '.y', -c * 34); w('body.r', c * .05 - g * .2); w('chest.r', c * .06 - g * .04); w('neck.x', g * 40); w('neck.r', c * .14 + g * .1); w('head.r', -g * .06 + c * .08);
      leg = [[.1 * c + .62 * g, -.1 * g], [.05 * c + .8 * g, -.2 * g], [-.2 * c - 1.0 * g, .1 * c + .3 * g], [-.1 * c - 1.3 * g, .4 * g]]; m = seg(u, 0, .3, .3, 1.3, .5, 1.75, .62, .1, 1, .5); w('earN.r', -.35); w('earF.r', -.3); p.wave = 1.5; p.wph = clock * 6; break; }
    case 'cast': case 'cheer': case 'sing': case 'happy': { const k = seg(t, 0, 0, .1, -.25, .34, 1), z = Math.sin(clock * 30) * .008 * k; // 仰頭長嚎
      w('neck.r', -.34 * k); w('neck.x', -30 * k); w('neck.y', 14 * k); w('head.r', -.62 * k + z); w('chest.r', -.07 * k); w('body.r', -.03 * k); w('chest.y', -8 * k); m = 1.0 * Math.max(0, k) + Math.sin(clock * 9) * .06; if (k > .3) f.eyes = 'shut'; w('earN.r', -.42 * k); w('earF.r', -.3 * k); w('mane1.r', .3 * k); p.wave = 1.7; p.wph = clock * 5; p['hmark.sx'] = p['hmark.sy'] = 1.12 + Math.sin(clock * 9) * .08; f.howl = 1; break; }
    case 'guard': { w('root.y', 26); for (const n of LEG) w(n + '.y', -26); w('body.r', .05); w('neck.r', .22); w('neck.x', 20); w('neck.y', 34); w('head.r', -.16 + Math.sin(clock * 26) * .008); leg = [[-.24, .3], [-.12, .2], [.2, -.32], [.06, -.2]]; m = .34 + Math.sin(clock * 21) * .04; w('earN.r', -.36); w('earF.r', -.3); f.tongue = 0; p.wave = 1.4; p.wph = clock * 5; break; }
    case 'hurt': case 'shock': { const k = seg(t, 0, 0, .05, 1, .5, .7); w('body.x', -60 * k); w('body.r', -.14 * k); w('neck.r', -.2 * k); w('head.r', -.2 * k); leg = [[.1, .2], [.2, .1], [-.5 * k, -.4 * k], [-.7 * k, -.3 * k]]; f.eyes = 'hurt'; f.tongue = 0; m = .9 * k; w('earN.r', -.6 * k); w('earF.r', -.5 * k); p.wave = 2; p.wph = clock * 11; p.dis = Math.max(p.dis, .16 * k); break; }
    case 'jump': case 'fly': w('root.y', -50); w('body.r', -.16); leg = [[.7, -.1], [.9, -.2], [-1.0, .3], [-1.3, .4]]; m = 1; p.wave = 1.5; p.wph = clock * 7; break;
    case 'down': case 'fall': case 'prone': case 'sit': case 'rest': case 'kneel': { const k = sm(t / .4), D = anim !== 'sit' && anim !== 'rest'; w('root.y', 150 * k); for (const n of LEG) w(n + '.y', -96 * k); w('body.r', D ? .06 * k : 0); w('neck.r', (D ? .55 : .1) * k); w('neck.y', (D ? 60 : 10) * k); w('head.r', -.1 * k); leg = [[-.7 * k, 1.1 * k], [-.6 * k, 1.1 * k], [-1.05 * k, .1 * k], [-1.2 * k, .2 * k]]; if (D) { f.eyes = 'hurt'; f.tongue = 1; p.dis = Math.max(p.dis, .12 * k); } w('earN.r', -.5 * k); w('earF.r', -.4 * k); m = .4; break; }
    case 'sad': w('neck.r', .3); w('neck.y', 26); w('earN.r', -.6); w('earF.r', -.5); f.eyes = 'shut'; m = 0; f.tongue = 0; break;
    default: { const c = clock % 7; if (c > 4.4 && c < 5.6) { const k = Math.sin((c - 4.4) / 1.2 * Math.PI); w('legFN.r', -.42 * k); w('legFN2.r', .5 * k); w('legFN.y', -20 * k); w('neck.r', .05 * k); } if (c > 1.2 && c < 1.5) w('earN.r', -.3); leg = [[.05, -.04], [-.1, .08], [.03, 0], [-.12, .06]]; for (const n of LEG) w(n + '.r', 0); }
  }
  if (leg) LEG.forEach((n, i) => { w(n + '.r', leg[i][0]); w(n + '2.r', leg[i][1]); });
  if (blink && f.eyes === 'open') f.eyes = 'shut';
  // 嘴：m 0 閉起來、1 咧開、1.7 大咬
  w('jaw.r', (m - .8) * .42); w('jaw.y', (m - .8) * 26); w('jaw.x', (m - .8) * -8); f.m = m;
}
export function show(f) { const E = f.eyes, H = { eyeN: E === 'open' ? 0 : 1, eyeF: E === 'open' ? 0 : 1, eyeShut: E === 'shut' ? 0 : 1, eyeHurt: E === 'hurt' ? 0 : 1, tongue: f.tongue === 0 || f.m < .6 || f.howl ? 1 : 0 }; return H; }
