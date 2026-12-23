// 繪本風的魔王軍斥候：形狀、顏色、線條、骨架、動作（原稿像素，腳底 y=1300，臉朝右；上場時照其他怪物一樣翻成朝左）。
// 照立繪：紅角、銀紫亂髮、尖耳金環、黑衣青邊高領、紫腰布、單筒望遠鏡、夾著地圖。
import { mix, parse } from './story-paint.js';
const C = { skin: '#d6bfce', skinL: '#ecd8dc', skinS: '#ad92b0', skinD: '#876e90', hair: '#ddd0df', hairL: '#fbf3ef', hairD: '#b09cc0', hairX: '#7f6b98', blk: '#63546d', blkL: '#8d7b95', blkD: '#443850', trim: '#c4b6c8', trimL: '#efe3e6', trimD: '#7a6a86', teal: '#4db5aa', tealL: '#8fdccb', pur: '#a8437f', purL: '#c0689a', purD: '#692852', lea: '#87513e', leaL: '#b3765a', leaD: '#59332b', gold: '#eaad5c', goldL: '#fbd994', goldD: '#b87a3e', horn: '#bf3e41', hornL: '#ea7762', hornD: '#7e2432', pap: '#f0d8a6', papL: '#fbeccb', papD: '#c79f6a', tro: '#7a6470', troL: '#9c8492', troD: '#564452', boot: '#57475a', bootL: '#806d80' };
const EDG = '#43282c', HI = '#5e4668', SKL = '#69496a';
const f1 = v => v.toFixed(1), pt = (x, y) => `${f1(x)},${f1(y)}`;
// 一束頭髮：沿著中線長，中間胖、收成尖；w 最寬、cv 亮面在哪一側
function outline(path, prof) { const p = parse(path), n = p.length, S = [0]; for (let i = 1; i < n; i++) S.push(S[i - 1] + Math.hypot(p[i].x - p[i - 1].x, p[i].y - p[i - 1].y)); const L = [], R = [], len = S[n - 1]; const at = (i, o) => { const a = p[Math.max(0, i - 1)], b = p[Math.min(n - 1, i + 1)], d = Math.hypot(b.x - a.x, b.y - a.y) || 1; return { x: p[i].x - (b.y - a.y) / d * o, y: p[i].y + (b.x - a.x) / d * o }; }; for (let i = 0; i < n; i++) { const h = prof(S[i] / len) / 2; L.push(at(i, h)); R.push(at(i, -h)); } return { pts: [...L, ...R.reverse()], n, at, S, len, prof }; }
const prof = w => t => w * (.72 + 1.1 * t) * Math.pow(Math.max(0, 1 - t), .72);
function band(o, a, b, k0 = 0, k1 = 1) { const A = [], B = []; for (let i = 0; i < o.n; i++) { const t = o.S[i] / o.len; if (t < k0 || t > k1) continue; const h = o.prof(t) / 2, z = Math.sin(Math.PI * (t - k0) / (k1 - k0)); A.push(o.at(i, h * a)); B.push(o.at(i, h * (a + (b - a) * (k0 || k1 < 1 ? z : 1)))); } return [...A, ...B.reverse()].map(q => pt(q.x, q.y)).join(' '); }
function lock(b, path, w, { c = C.hair, d = C.hairD, l = C.hairL, s = 1, ink = 4.2, hl = 1, r = .2 } = {}) { const o = outline(path, prof(w)), e = k => { const q = []; for (let i = 0; i < o.n; i++) if (o.S[i] / o.len >= r || i >= o.n - 2) q.push(o.at(i, o.prof(o.S[i] / o.len) / 2 * k)); return q; }; b.shape(o.pts, c, { ink: 0 }); b.sh(band(o, s * 1.05, s * .12), d, .8, .1); if (hl) b.sh(band(o, -s * .78, -s * .1, .12, .62), l, .85, 0); b.cur = null; b.ln([[...e(1), ...e(-1).reverse()]], ink, HI, { free: true }); b.ln([band(o, s * .16, s * .16, .12, .8).split(' ').slice(0, Math.max(3, o.n * .62 | 0)).join(' ')], 2.2, HI, { alpha: .45, free: true }); return b; }

// ---------- 頭 ----------
function horn(b, path, w) { const o = outline(path, t => w * Math.pow(1 - t, .62) * (1 - .06 * Math.sin(t * 34))); b.shape(o.pts, C.horn, { ink: 6, inkC: '#4a1a24' }); b.sh(band(o, -1.05, -.2), C.hornD, .7, .2).sh(band(o, .82, .3, .04, .9), C.hornL, .85, 0); for (const t of [.14, .3, .45, .59, .71]) { const i = o.S.findIndex(v => v / o.len >= t), h = o.prof(t) / 2, p = [-1, -.4, .3, 1].map(k => { const q = o.at(Math.min(o.n - 1, i + Math.round((1 - k * k) * 5)), h * k); return pt(q.x, q.y); }).join(' '); b.ln(p, 4.2, '#5b1c28', { taper: 0 }).st(p.split(' ').map(s => { const [x, y] = s.split(','); return pt(+x + 2, +y - 5); }).join(' '), 3, '#ff9d80', { alpha: .5 }); } }
const hornN = b => horn(b, '452,268 392,216 366,146 398,76 484,26', 92);
const hornF = b => horn(b, '632,262 690,222 706,160 728,110 790,96', 74);
function hairB(b) {
  b.shape('400,250 372,320 362,410 372,490 410,560 470,590 560,590 600,560 560,400 520,280', C.hairX, { ink: 4.5, inkC: HI }).soft(430, 470, 70, 90, C.hairD, .6);
  for (const [p, w, s] of [['430,250 372,220 326,226 276,268', 58, -1], ['420,290 340,280 292,316 262,372', 66, -1], ['640,240 700,250 730,290 736,350', 52, 1], ['400,470 350,520 312,540 262,536', 56, -1], ['420,500 390,566 352,602 306,612', 58, -1], ['460,520 446,586 424,622 388,648', 54, -1]]) lock(b, p, w, { s });
}
function ear(b) {
  b.shape('452,392 410,384 356,360 286,318! 306,376 340,430 384,470 426,486 456,476', C.skin, { ink: 5, inkC: EDG }).sh('440,404 404,398 360,380 312,346 340,396 376,434 412,456 440,460', C.skinS, .85, .25).sh('430,420 400,414 372,402 390,430 416,446', C.skinD, .6, .1).ln(['436,404 402,402 366,384 328,358', '424,426 408,440 418,456'], 2.8, SKL).st('440,390 400,380 350,358 304,330', 5, C.skinL, { alpha: .8 });
  b.ln('406,480 392,496 394,518 412,526 428,514 426,494 414,482', 12, '#6b3d22', { free: true, taper: 0 }).ln('406,482 394,498 396,516 412,523 425,512 424,496 414,485', 7, C.gold, { free: true, taper: 0 }).ln('396,500 398,514', 3, C.goldL, { free: true });
}
function face(b) {
  b.shape('428,300 424,380 432,440 452,496 492,534 540,558 572,556 612,530 646,488 664,440 660,396 670,340 650,240 540,190 440,230', C.skin, { ink: 5, inkC: EDG });
  b.soft(570, 480, 90, 60, C.skinL, .75).soft(446, 460, 40, 70, C.skinS, .7).soft(500, 536, 60, 24, C.skinS, .6, .4);
  b.sh('420,300 660,300 668,372 640,352 620,366 604,346 586,384 560,430 548,440 552,404 540,366 512,388 490,370 470,400 462,440 446,440 440,500 424,440', C.skinS, .5, .12);
  b.soft(500, 462, 36, 16, '#d0809a', .55).soft(630, 456, 24, 14, '#d0809a', .5);
  b.ln('594,440 604,456 594,462', 3, SKL).sh('594,444 604,458 592,466 586,460', C.skinS, .7, 0).st('590,430 592,446', 4, C.skinL, { alpha: .8 }).ln('566,540 584,538', 2.4, SKL, { alpha: .7 });
}
const LASH = '#2c1a2c', WH = '#fff6ea', RED = '#d8383c';
const iris = (b, x, y, rx, ry) => { b.dot(x, y, rx, '#8d1c2c', { ry }).dot(x, y + ry * .25, rx * .8, RED, { ry: ry * .72 }).dot(x, y + ry * .55, rx * .5, '#ff9a6a', { ry: ry * .3, alpha: .9 }).dot(x, y, rx * .36, '#2a0c18', { ry: ry * .44 }).dot(x - rx * .4, y - ry * .42, rx * .32, '#ffffff', { ry: ry * .3 }); };
const eyeN = b => { b.shape('464,402 484,386 516,388 546,418 534,436 504,444 478,434', WH, { line: false }).sh('460,398 484,382 520,386 552,420 520,404 490,400', '#c5aebf', .8, 0); iris(b, 512, 414, 17, 22); b.cur = null; b.shape('446,392! 462,390 486,376 520,380 556,424! 532,404 510,394 486,392 470,402 466,416!', LASH, { ink: 0 }); b.ln('480,438 504,446 530,438', 2.6, LASH, { free: true, alpha: .8 }); };
const eyeF = b => { b.shape('594,424 602,398 624,386 648,392 654,408 646,430 622,438 602,434', WH, { line: false }).sh('594,418 606,394 628,382 656,394 632,396 608,410', '#c5aebf', .8, 0); iris(b, 628, 412, 13.5, 21); b.cur = null; b.shape('588,430! 598,400 620,380 646,380 664,388! 652,392 632,390 612,400 600,414', LASH, { ink: 0 }); b.ln('606,436 624,441 642,434', 2.4, LASH, { free: true, alpha: .8 }); };
const eyeNs = b => { b.shape('462,404 486,388 518,390 546,420 530,440 500,446 474,434', WH, { ink: 0 }); b.dot(514, 416, 19, '#c22c36', { ry: 24 }).dot(514, 414, 8, '#2a0c18', { ry: 13 }).dot(505, 404, 6.5, '#ffffff'); b.cur = null; b.shape('440,392! 462,386 488,370 524,376 562,428! 530,406 506,396 484,396 468,410', LASH, { ink: 0 }); };
const eyeFs = b => { b.shape('594,424 604,398 626,386 650,392 656,410 644,434 616,440 600,434', WH, { ink: 0 }); b.dot(629, 413, 16, '#c22c36', { ry: 23 }).dot(629, 412, 7, '#2a0c18', { ry: 13 }).dot(622, 402, 5.5, '#ffffff'); b.cur = null; b.shape('584,434! 598,398 622,374 650,374 672,384! 650,394 630,392 612,404 602,418', LASH, { ink: 0 }); };
// 嚇到：眼睛瞪圓、眼珠縮小（立繪的表情）
const eyeShock = b => { for (const [x, y, rx, ry, r] of [[504, 412, 38, 35, 10], [626, 408, 28, 34, 8.5]]) { b.dot(x, y, rx + 5, LASH, { ry: ry + 5, free: true, ink: true }).dot(x, y, rx, WH, { ry, free: true, ink: true }).dot(x + 5, y + 1, r + 3, '#a4242f', { ry: r + 6, free: true, ink: true }).dot(x + 5, y + 1, r * .5, '#2a0c18', { ry: r * .7, free: true, ink: true }).dot(x, y - 6, 4, '#ffffff', { free: true, ink: true }); } };
const eyeShut = b => { b.ln('460,414 482,428 512,432 540,422', 8, LASH, { free: true }).ln('596,426 620,434 652,420', 7, LASH, { free: true }).ln('452,404 462,416', 5, LASH, { free: true }); };
const eyeHappy = b => { b.ln('460,430 480,404 508,398 540,426', 9, LASH, { free: true }).ln('596,430 612,402 632,398 654,424', 8, LASH, { free: true }); };
const eyeHurt = b => { b.ln('464,392 504,412 536,424! 502,430 466,446', 10, LASH, { free: true, taper: 0 }).ln('656,388 626,408 600,420! 628,428 656,440', 9, LASH, { free: true, taper: 0 }); };
const eyeDizzy = b => { b.ln('502,416 508,410 514,418 505,427 492,421 492,406 508,397 526,406 528,424 512,440 488,438 474,420 480,400', 7, LASH, { free: true, taper: 0 }).ln('626,414 631,409 636,416 628,424 616,418 617,403 630,396 645,405 646,422 632,436 612,432 604,414', 6, LASH, { free: true, taper: 0 }); };
const browN = b => b.shape('456,362! 482,352 518,362 556,392! 552,400 516,382 482,370', '#7f6b98', { ink: 2.6, inkC: '#3b2846' });
const browF = b => b.shape('592,396! 610,370 638,352 666,350! 664,360 640,366 616,384 598,404', '#7f6b98', { ink: 2.6, inkC: '#3b2846' });
const FANG = '#fffaf0', MI = '#4a1c2a';
const mSmirk = b => { b.ln('528,498 552,506 584,502 612,484 620,474', 6, MI, { free: true, taper: 0 }); b.shape('590,498! 602,491! 600,514!', FANG, { ink: 2.6, inkC: MI }); };
const mGrin = b => { b.shape('524,486! 556,496 590,490 622,468! 618,500 596,522 562,526 536,512', '#8c2435', { ink: 4.6, inkC: MI }).sh('524,484 556,494 590,488 624,466 618,486 590,502 556,506 532,500', FANG, 1, 0).ln('532,500 556,506 590,502 616,488', 2.4, MI, { taper: 0 }).ln(['556,494 556,506', '574,494 575,506', '592,490 594,502'], 1.8, '#a08a98'); b.cur = null; b.shape('538,500! 550,503! 545,516!', FANG, { ink: 1.6, inkC: MI }).shape('600,498! 611,490! 609,508!', FANG, { ink: 1.6, inkC: MI }); };
const mShout = b => { b.shape('530,486 562,468 598,466 618,480 616,512 596,536 564,540 540,520', '#7c1f30', { ink: 5, inkC: MI }).sh('544,520 566,506 594,508 604,522 588,536 562,538', '#e8706c', 1, 0); b.cur = null; b.shape('540,484! 556,474! 554,496!', FANG, { ink: 1.6, inkC: MI }).shape('598,470! 612,476! 605,492!', FANG, { ink: 1.6, inkC: MI }); };
const mHurt = b => b.ln('532,504 546,494 558,504 572,494 586,502 600,490 614,496', 6, MI, { free: true, taper: 0 });
const mFaint = b => b.shape('548,496 572,488 594,494 596,514 574,524 550,514', '#7c1f30', { ink: 4.4, inkC: MI });
const sweat = b => { b.shape('690,372 708,404 706,422 690,430 674,422 674,402', '#a8d3ee', { ink: 4, inkC: '#3e4f78' }).sh('682,398 690,386 690,416 682,418', '#ffffff', .9, 0); };
function hairF(b) {
  b.shape('428,400 392,340 380,270 404,196 460,152 540,136 612,146 668,190 696,256 698,330 680,350 650,300 610,260 566,232 520,262 474,310 446,360', C.hair, { ink: 5, inkC: HI });
  b.sh('440,390 410,330 400,270 424,212 440,270 460,310 520,250 566,226 610,250 650,290 690,340 660,340 610,290 566,250 500,310', C.hairD, .7, .2).sh('420,240 456,182 530,154 606,164 640,196 580,184 520,190 470,220 436,270', C.hairL, .9, .1);
  b.ln(['556,150 520,196 470,240 440,300', '566,150 566,190 566,226', '580,152 630,196 664,256'], 2.6, HI, { alpha: .55 });
  // 翹起來的呆毛
  lock(b, '520,190 470,132 426,112 372,130', 46, { s: -1 }); lock(b, '550,190 540,120 566,84 618,66', 44, { s: 1 }); lock(b, '590,190 640,140 690,142 730,176', 44, { s: 1 });
  // 右邊：往外翹
  lock(b, '620,190 690,250 712,330 756,376', 62, { s: 1 }); lock(b, '600,190 672,276 684,380 712,448', 60, { s: 1 }); lock(b, '590,180 650,262 672,350 652,428', 54, { s: 1 });
  // 左邊：蓋住耳根，尾巴往外翹
  lock(b, '500,180 412,260 392,360 330,424', 66, { s: -1 }); lock(b, '510,186 430,270 420,390 372,470', 62, { s: -1 }); lock(b, '520,186 446,280 450,400 418,506', 58, { s: -1 });
  // 瀏海：從分線往兩邊掃，一束垂在兩眼中間
  lock(b, '556,176 620,226 652,300 630,372', 60, { s: 1 }); lock(b, '550,172 602,240 616,310 588,366', 50, { s: 1 });
  lock(b, '566,172 470,240 452,330 474,392', 62, { s: -1 }); lock(b, '566,172 506,246 492,320 506,374', 58, { s: -1 }); lock(b, '552,170 556,262 572,340 546,432', 66, { s: 1 });
  b.st(['470,206 500,186 540,176', '590,178 616,188'], 7, '#fffdf8', { alpha: .8 });
}
// ---------- 身體 ----------
// 有邊的布：底色、陰影、沿邊一條色帶
const edge = (b, p, c, w) => b.st(p, w + 6, '#33212f', { taper: 0 }).st(p, w, c, { taper: 0 }).st(p, w * .3, mix(c, '#ffffff', .45), { alpha: .7 });
const crest = (b, x, y, s, c) => { const q = a => a.split(' ').map(t => { const e = t.endsWith('!') ? '!' : '', [u, v] = t.replace('!', '').split(',').map(Number); return pt(x + u * s, y + v * s) + e; }).join(' '); b.sh(q('0,-46! 9,-18 8,10 5,40 0,56! -5,40 -8,10 -9,-18'), c, 1, .1).sh([q('-46,-20! -30,-2 -34,8! -22,22 -4,30 -4,14 -18,6 -22,-8!'), q('46,-20! 30,-2 34,8! 22,22 4,30 4,14 18,6 22,-8!')], c, 1, .1); };
function neck(b) { b.shape('484,500 580,500 578,590 612,640 560,740 526,760 494,730 440,640 482,596', C.skin, { ink: 4, inkC: EDG }).sh('470,500 590,500 584,560 540,590 500,584 480,600', C.skinD, .75, .1).ln(['520,640 528,700', '486,630 512,646', '572,632 548,648'], 3, SKL, { alpha: .8 }).sh('526,650 560,640 548,720 528,744', C.skinS, .5, .1); }
function torso(b) {
  b.shape('416,640 470,616 498,700 526,752 558,700 590,614 640,630 672,680 660,760 640,830 636,890 432,890 426,830 406,760 398,690', C.blk, { ink: 6, inkC: EDG });
  b.soft(520, 800, 60, 60, C.blkL, .7).soft(610, 700, 40, 60, C.blkL, .55).sh('398,690 440,700 452,780 456,890 420,890 400,760', C.blkD, .75, .2).sh('660,700 640,790 612,890 650,890 676,740', C.blkD, .55, .2).ln(['526,756 530,820 526,888', '612,770 596,830 594,880', '452,770 470,830 470,880'], 3, '#241a2c', { alpha: .7 });
  edge(b, '420,768 452,790 470,840 476,892', C.trim, 9); edge(b, '652,764 622,792 606,840 602,892', C.trim, 9);
  edge(b, '476,624 500,700 527,754 560,700 588,620', C.teal, 13);
}
const strap = b => { b.shape('424,628 462,612 560,760 632,872 604,900 520,770', C.lea, { ink: 5, inkC: EDG }).sh('424,630 440,622 540,776 616,892 604,902 516,772', C.leaD, .6, .1).ln('458,630 556,776 616,872', 2.4, C.leaL, { alpha: .8 }); b.shape('466,680 500,660! 526,700! 492,722!', C.trimL, { ink: 4, inkC: EDG }).sh('478,686 498,674! 512,698! 492,710!', C.lea, 1, .3).ln('484,698 506,686', 5, C.trimL, { taper: 0 }); };
function waist(b) {
  b.shape('428,850 530,866 640,846 650,900 530,920 424,904', C.pur, { ink: 5, inkC: EDG }).sh('428,880 530,900 648,876 650,906 530,924 424,908', C.purD, .75, .2).ln(['440,862 500,880 560,882', '600,862 570,890 520,902', '470,870 450,892'], 3, '#4a1a3c').st(['450,862 500,872', '580,868 624,860'], 5, C.purL, { alpha: .8 });
  b.shape('418,896 530,914 652,890 656,934 530,958 414,940', C.lea, { ink: 5.5, inkC: EDG }).sh('416,922 530,940 656,914 656,938 530,960 414,944', C.leaD, .65, .1).st('426,906 530,922 644,900', 4, C.leaL, { alpha: .8 }).dot(462, 924, 4.5, C.leaD).dot(490, 928, 4.5, C.leaD).dot(628, 918, 4.5, C.leaD);
  b.shape('526,892! 596,884! 602,952! 532,962!', C.gold, { ink: 5, inkC: '#5b3420' }).sh('540,908! 582,902! 586,938! 544,944!', C.leaD, 1, .3).st(['532,898 592,890', '534,902 538,954'], 5, C.goldL).sh('594,886 602,952 534,962 536,952 590,944', C.goldD, .7, 0).ln('544,926 572,922', 9, C.gold, { taper: 0 });
}
function tabard(b) { b.shape('504,944 600,934 612,1040 620,1110 562,1180! 504,1116 498,1040', C.pur, { ink: 5.5, inkC: EDG }).sh('504,944 600,934 604,960 590,980 574,950 560,1010 546,960 528,1000 520,956 508,990', C.purD, .8, .15).sh('598,1000 618,1110 562,1180 556,1160 596,1100', C.purD, .55, .1).soft(536, 1050, 22, 60, C.purL, .8); edge(b, '508,1040 514,1110 562,1162! 608,1104 602,1036', '#ecc9c0', 9); crest(b, 559, 1086, .86, '#f2d6c8'); }
const flapN = b => { b.shape('418,926 512,944 506,1010 488,1086 396,1064 366,1040 392,990', C.blk, { ink: 6, inkC: EDG }).sh('470,936 512,944 506,1010 488,1090 460,1080 476,1010', C.blkD, .7, .2).sh('420,940 444,944 420,1000 396,1046 378,1036 402,990', C.blkL, .7, .1); edge(b, '372,1036 398,1056 484,1078 500,1010 506,950', C.teal, 14); };
const flapF = b => { b.shape('590,942 652,922 680,980 704,1030 690,1066 612,1086 600,1010', C.blk, { ink: 6, inkC: EDG }).sh('590,942 620,934 630,1010 622,1086 606,1086 598,1010', C.blkD, .7, .2); edge(b, '598,956 606,1012 618,1076 684,1058 696,1032', C.teal, 14); };
const sash = b => { // 往後飄的長腰布
  b.shape('440,900 430,950 380,1000 330,1040 290,1110 268,1180 220,1230! 200,1186 160,1196! 190,1120 226,1040 290,970 360,920 420,890', C.pur, { ink: 6, inkC: EDG }).sh('440,904 400,960 330,1010 280,1080 256,1160 222,1230 204,1190 236,1110 290,1020 360,960', C.purD, .75, .2).ln(['420,916 350,960 280,1030 232,1120 210,1180'], 3.4, '#4a1a3c', { alpha: .8 }).st('400,908 330,950 262,1010 220,1090', 8, C.purL, { alpha: .8 }); };
const pouch = b => { b.shape('634,926 720,916 734,960 736,1030 716,1052 650,1056 632,1036 626,970', C.lea, { ink: 6, inkC: EDG }).sh('716,920 736,960 738,1034 716,1054 650,1058 634,1040 700,1030 716,990', C.leaD, .7, .2); b.shape('624,920 724,908 740,940 736,980 690,998 640,988 624,960', mix(C.lea, C.leaL, .3), { ink: 5, inkC: EDG }).st('634,928 720,918', 6, C.leaL).ln('634,972 690,986 730,970', 2.4, C.leaL, { alpha: .9 }); b.shape('672,972! 704,968! 708,1006! 676,1010!', C.gold, { ink: 4, inkC: '#5b3420' }).sh('682,982! 697,980! 699,997! 684,999!', C.leaD, 1, 0).st('676,976 702,972', 4, C.goldL); };
// 高領
const collarB = b => b.shape('430,600 462,540 530,520 610,536 650,590 620,660 460,660', C.blkD, { ink: 5, inkC: EDG });
const collarF = b => {
  b.shape('470,616 498,700 512,734 470,722 430,680 392,626 350,560! 420,572 478,590', C.blk, { ink: 6, inkC: EDG }).sh('478,592 500,700 512,734 480,722 462,650', C.blkD, .7, .2).soft(420, 610, 30, 24, C.blkL, .9); edge(b, '364,566 424,580 474,598 492,660 512,726', C.teal, 14);
  b.shape('596,612 560,700 546,736 590,726 634,680 676,618 712,556! 650,564 596,588', C.blk, { ink: 6, inkC: EDG }).sh('594,592 560,700 546,736 576,726 600,650', C.blkD, .7, .2).soft(648, 604, 24, 22, C.blkL, .9); edge(b, '700,562 650,572 600,596 574,660 548,726', C.teal, 14);
};
// 肩甲：兩層
const pauldN = b => {
  b.shape('316,700 350,672 420,676 446,712 436,748 400,744 372,776! 344,752 296,770! 292,734', C.blk, { ink: 6, inkC: EDG }).sh('420,690 446,712 436,748 400,744 372,776 366,740', C.blkD, .7, .1); edge(b, '302,758 344,742 372,764 398,734 432,738', C.trim, 11);
  b.shape('296,712 290,664 318,622 366,602 414,612 452,650 456,700 424,694 392,706 368,732! 340,706 316,704', C.blk, { ink: 6.5, inkC: EDG }).soft(350, 640, 50, 28, C.blkL, .95).sh('452,650 456,700 424,694 392,706 368,732 376,690 416,664', C.blkD, .7, .15); edge(b, '304,700 344,696 368,720 392,694 424,684 448,690', C.trim, 12); edge(b, '300,660 324,630 366,612 412,622 444,652', C.trim, 9); crest(b, 366, 656, .54, C.trimL);
};
const pauldF = b => { b.shape('622,650 652,622 696,626 730,660 744,712! 712,706 690,732! 664,704 630,702', C.blk, { ink: 6, inkC: EDG }).soft(676, 648, 34, 20, C.blkL, .9).sh('716,650 744,712 712,706 690,732 684,700 712,690', C.blkD, .7, .1); edge(b, '636,692 664,692 690,720 712,694 734,700', C.trim, 11); edge(b, '634,646 660,632 696,636 722,664', C.trim, 8); };
const armN = b => b.shape('344,700 400,690 424,730 416,790 392,836 356,848 326,824 318,770', C.skin, { ink: 5.5, inkC: EDG }).sh('330,700 420,700 424,730 380,754 340,748', C.skinD, .6, .1).sh('410,740 412,800 384,844 352,850 372,800 384,760', C.skinS, .7, .2).soft(346, 780, 20, 40, C.skinL, .8).ln('392,764 386,796 370,818', 3, SKL, { alpha: .7 });
// 前手：手套＋皮帶護腕＋露出來的手指，抓著地圖
const foreN = b => {
  b.shape('452,846 478,830 512,832 536,846 540,874 528,902 494,914 462,906', C.blk, { ink: 5, inkC: EDG }).sh('466,890 500,898 534,884 528,904 494,916 462,908', C.blkD, .8, .1);
  b.shape('396,806 436,818 474,838 476,908 440,918 396,906', C.blkD, { ink: 5, inkC: EDG }).st('410,816 440,826 464,842', 5, C.blkL, { alpha: .8 });
  b.shape('430,812 452,818 454,920 430,918', C.lea, { ink: 4.4, inkC: EDG }).shape('428,846! 458,850! 456,884! 426,882!', C.gold, { ink: 4, inkC: '#5b3420' }).sh('436,857! 449,859! 448,874! 435,873!', C.leaD, 1, 0);
  b.shape('306,776! 344,770 392,778 416,800 408,860 398,920 350,906 316,868 298,820', C.blk, { ink: 6, inkC: EDG }).sh('312,850 360,880 404,880 398,922 350,908 312,870', C.blkD, .7, .1).soft(350, 806, 34, 22, C.blkL, .9); edge(b, '318,784 348,780 388,788 404,806 396,860 390,906 352,894 324,862 308,820', C.trim, 9);
  // 手指
  for (const [x, y] of [[520, 838], [534, 856], [532, 876], [518, 892]]) b.shape(`${x - 14},${y - 9} ${x + 10},${y - 11} ${x + 24},${y - 2} ${x + 20},${y + 9} ${x - 6},${y + 11} ${x - 16},${y + 4}`, C.skin, { ink: 4, inkC: EDG }).sh(`${x - 14},${y + 2} ${x + 20},${y + 4} ${x + 16},${y + 12} ${x - 14},${y + 12}`, C.skinS, .7, 0);
};
const map = b => { // 一捲地圖＋露出來的一大張
  b.shape('470,770 520,756 566,762 582,800 574,860 546,898 500,904! 480,850', C.pap, { ink: 5, inkC: '#7a5230' }).sh('540,760 570,762 582,800 574,860 540,902 526,902 556,850', C.papD, .6, .2).sh('516,776 540,772 554,788 538,804 518,800', '#c9a26c', .8, .4).sh('540,816 562,812 564,832 546,838', '#c9a26c', .7, .4).ln(['524,840 540,860', '541,838 524,862'], 7, '#b8372f', { taper: 0 });
  b.shape('432,726 470,706 500,720 508,770 516,850 510,940 480,956 462,940 450,850', C.papL, { ink: 5.5, inkC: '#7a5230' }).sh('488,720 506,770 516,850 510,942 484,956 490,860', C.papD, .75, .2).st('452,740 466,830 474,920', 7, '#fffaf0', { alpha: .8 }); b.shape('432,726 446,708 474,702 498,712 494,730 466,742 440,740', C.pap, { ink: 4.6, inkC: '#7a5230' }).ln('450,726 462,716 482,716 484,726 468,732 458,726', 3, '#8a5c36');
  b.ln(['444,800 480,806 514,798', '446,812 480,818 514,810'], 8, '#6d4527', { taper: 0 }).ln(['444,800 480,806 514,798', '446,812 480,818 514,810'], 4.5, '#cf9d60', { taper: 0 });
};
const armF = b => b.shape('640,664 696,660 730,708 760,764 764,808 730,828 694,806 662,752', C.skin, { ink: 5.5, inkC: EDG }).sh('640,664 700,662 726,704 690,724 654,730', C.skinD, .65, .1).sh('676,770 710,786 762,790 760,816 730,830 694,808', C.skinS, .75, .2).soft(726, 740, 20, 34, C.skinL, .6);
const foreF = b => {
  b.shape('744,700 762,668 792,640 836,656 830,700 812,740 768,744', C.blkD, { ink: 5, inkC: EDG }).st('766,684 790,658', 6, C.blkL, { alpha: .8 }).ln(['770,700 800,712 822,708'], 3, '#1f1628');
  b.shape('690,768! 716,728 746,700 790,704 822,728 818,780 792,830 752,862! 712,842 694,806', C.blk, { ink: 6, inkC: EDG }).sh('790,712 822,728 818,780 792,830 752,862 740,850 780,800', C.blkD, .75, .1).soft(740, 756, 26, 30, C.blkL, .9); edge(b, '702,768 724,736 750,712 788,716 810,734 806,778 784,820 750,848 720,832 704,804', C.trim, 9);
  b.shape('738,704 764,690 828,722 824,746 790,734 744,720', C.lea, { ink: 4.4, inkC: EDG }); b.shape('774,700! 800,710! 792,740! 766,730!', C.gold, { ink: 3.8, inkC: '#5b3420' }).sh('780,711! 792,716! 788,729! 776,724!', C.leaD, 1, 0);
};
// 望遠鏡：沿著軸線畫，u 往鏡頭方向、v 往下；(812,622) 是手
const A = -.2, ca = Math.cos(A), sa = Math.sin(A), S = a => a.split(' ').map(t => { const e = t.endsWith('!') ? '!' : '', [u, v] = t.replace('!', '').split(',').map(Number); return pt(812 + u * ca - v * sa, 622 + u * sa + v * ca) + e; }).join(' ');
const scope = b => {
  const tube = (p, c, l, d) => b.shape(S(p), c, { ink: 5.5, inkC: EDG }).sh(S(p.split(' ').map(t => { const [u, v] = t.replace('!', '').split(',').map(Number); return `${u},${v < 0 ? v * -.15 : v}`; }).join(' ')), d, .7, .1);
  tube('-112,-19! -62,-22! -62,22! -112,19!', C.lea, C.leaL, C.leaD); b.st(S('-106,-9 -66,-11'), 6, C.leaL);
  tube('-128,-25! -108,-27! -108,27! -128,25!', C.gold, C.goldL, C.goldD); b.st(S('-124,-14 -112,-15'), 7, C.goldL); tube('-70,-28! -52,-30! -52,30! -70,28!', C.gold, C.goldL, C.goldD); b.st(S('-67,-16 -55,-17'), 7, C.goldL);
  tube('-52,-30! 72,-40! 72,40! -52,30!', '#7d4338', C.leaL, C.leaD); b.st(S('-46,-15 68,-21'), 10, C.leaL, { alpha: .85 }).ln(S('-40,8 60,10'), 2.4, '#4a2820', { alpha: .6 });
  tube('34,-39! 50,-41! 50,41! 34,39!', C.gold, C.goldL, C.goldD); tube('70,-48! 118,-54! 118,54! 70,48!', C.gold, C.goldL, C.goldD); b.st(S('74,-28 114,-32'), 11, C.goldL);
  b.shape(S('118,-54 134,-44 140,0 134,44 118,54 104,44 98,0 104,-44'), C.gold, { ink: 5.5, inkC: '#5b3420' }).sh(S('119,-44 130,-34 133,0 130,34 119,44 109,34 105,0 109,-34'), '#5a7fa8', 1, .5).sh(S('119,-40 128,-32 130,-6 116,6 108,-10 111,-32'), '#a9d6e6', .95, 0).sh(S('114,16 128,12 124,32 116,36'), '#8a78b8', .7, 0).dot(...S('114,-24').split(',').map(Number), 6, '#ffffff', { ry: 9 });
  // 手：四根手指從上面繞過來、拇指在下
  b.shape(S('-34,36 -20,44 22,46 34,34 30,54 6,68 -24,62'), C.blk, { ink: 5, inkC: EDG });
  for (const u of [-26, -8, 10, 28]) { b.shape(S(`${u - 10},-42 ${u + 4},-46 ${u + 11},-34 ${u + 11},-4 ${u + 2},8 ${u - 8},2 ${u - 11},-20`), C.skin, { ink: 4.2, inkC: EDG }).sh(S(`${u + 3},-40 ${u + 12},-34 ${u + 12},-2 ${u + 2},8 ${u + 2},-10`), C.skinS, .7, 0).sh(S(`${u - 10},-44 ${u + 4},-48 ${u + 12},-36 ${u + 10},-28 ${u - 11},-26`), C.blk, 1, .2); }
};
// 腿：褲子、護膝、靴子；腳尖朝右
const leg = (x, far) => b => {
  const P = a => a.split(' ').map(t => { const e = t.endsWith('!') ? '!' : '', [u, v] = t.replace('!', '').split(','); return `${+u + x},${v}${e}`; }).join(' '), k = far ? .28 : 0, m = c => mix(c, '#2c2036', k);
  b.shape(P('-60,930 58,930 62,1010 52,1090 46,1190 -46,1190 -54,1100 -66,1020'), m(C.tro), { ink: 6, inkC: EDG }).sh(P('14,930 62,930 62,1010 50,1100 46,1190 12,1190 24,1080'), m(C.troD), .7, .2).soft(x - 30, 1030, 22, 50, m(C.troL), .8).ln([P('-20,1010 10,1024 40,1016'), P('-40,1056 -10,1062')], 3, '#2e222e', { alpha: .7 });
  b.shape(P('-52,1160 48,1160 50,1218 60,1244 96,1262 108,1284 102,1300 -52,1300 -58,1270 -50,1220'), m(C.boot), { ink: 6.5, inkC: EDG }).sh(P('20,1160 48,1160 50,1218 60,1244 100,1264 106,1300 -40,1300 -52,1280 40,1276 24,1230'), m('#2f2432'), .65, .1).st(P('-34,1180 -36,1230 -38,1262'), 9, m(C.bootL), { alpha: .8 }).st(P('56,1258 88,1272'), 6, m(C.bootL), { alpha: .8 }).st(P('-54,1284 20,1288 106,1284'), 5, '#241a26', { taper: 0 });
  b.shape(P('-56,1212 50,1214 54,1238 -4,1246 -58,1236'), m(C.lea), { ink: 4.6, inkC: EDG }).shape(P('-14,1212! 14,1212! 14,1242! -14,1242!'), m(C.gold), { ink: 3.8, inkC: '#5b3420' }).sh(P('-5,1221! 6,1221! 6,1233! -5,1233!'), C.leaD, 1, 0);
  b.shape(P('-58,1080 -10,1066 44,1076 62,1092 52,1140 14,1184! -32,1160 -58,1130'), m(C.blk), { ink: 6, inkC: EDG }).soft(x - 20, 1104, 26, 18, m(C.blkL), .9).sh(P('30,1080 62,1092 52,1140 14,1184 10,1150'), m(C.blkD), .7, .1); edge(b, P('-50,1090 -10,1077 42,1087 52,1096 44,1136 13,1170 -28,1150 -50,1126 -50,1090'), m(C.trim), 9);
};

export const SIZE = [1024, 1340];
export const PARTS = [
  ['sash', [146, 876, 456, 1244], sash], ['hairB', [250, 200, 752, 664], hairB], ['collarB', [418, 508, 662, 670], collarB], ['armF', [628, 648, 776, 838], armF],
  ['legF', [534, 920, 706, 1310], leg(596, true)], ['legN', [396, 920, 572, 1310], leg(462, false)], ['flapF', [576, 912, 716, 1098], flapF], ['flapN', [354, 914, 524, 1098], flapN], ['tabard', [488, 924, 630, 1192], tabard],
  ['neck', [430, 490, 622, 770], neck], ['torso', [386, 602, 684, 902], torso], ['strap', [412, 602, 644, 912], strap], ['waist', [404, 836, 668, 972], waist], ['pouch', [614, 898, 750, 1068], pouch], ['collarF', [336, 544, 726, 750], collarF], ['pauldF', [610, 610, 756, 744], pauldF],
  ['armN', [306, 680, 434, 860], armN], ['map', [420, 694, 620, 966], map], ['foreN', [286, 760, 570, 930], foreN], ['pauldN', [280, 590, 468, 788], pauldN],
  ['hornF', [596, 78, 800, 288], hornF], ['hornN', [336, 14, 504, 304], hornN], ['ear', [276, 308, 468, 538], ear], ['face', [414, 182, 682, 568], face, 1.15],
  ['eyeN', [438, 366, 566, 454], eyeN, 1.4], ['eyeF', [580, 370, 676, 448], eyeF, 1.4], ['eyeNs', [432, 362, 570, 454], eyeNs, .7], ['eyeFs', [576, 366, 680, 448], eyeFs, .7], ['eyeShock', [456, 366, 664, 456], eyeShock], ['eyeShut', [444, 396, 660, 442], eyeShut, .9], ['eyeHappy', [450, 388, 664, 438], eyeHappy, .9], ['eyeHurt', [454, 380, 666, 454], eyeHurt, .9], ['eyeDizzy', [464, 388, 656, 448], eyeDizzy, .9],
  ['browN', [446, 344, 566, 408], browN, 1.1], ['browF', [584, 342, 676, 412], browF, 1.1],
  ['mSmirk', [518, 464, 630, 520], mSmirk, 1.3], ['mGrin', [514, 458, 632, 534], mGrin, 1.3], ['mShout', [520, 456, 628, 550], mShout, 1.2], ['mHurt', [522, 480, 624, 514], mHurt], ['mFaint', [538, 480, 606, 532], mFaint],
  ['hairF', [340, 60, 752, 508], hairF], ['sweat', [664, 362, 718, 440], sweat, .9], ['foreF', [676, 628, 848, 874], foreF], ['scope', [674, 540, 962, 706], scope, 1.1],
].map(([name, box, draw, s = 1]) => ({ name, box, draw, s }));
export const HIDE = ['eyeNs', 'eyeFs', 'eyeShock', 'eyeShut', 'eyeHappy', 'eyeHurt', 'eyeDizzy', 'mGrin', 'mShout', 'mHurt', 'mFaint', 'sweat'];
export const SCALE = .75, AW = 1024;
export const K = .00121, FOOT = [520, 1309], H = 1276, W = 700, VIEW = [-420, -420, 1460, 1430];
export const BONES = {
  root: [null, 520, 1302], hip: ['root', 528, 930], torso: ['hip', 528, 880], head: ['torso', 530, 560],
  hornN: ['head', 440, 260], hornF: ['head', 636, 255], ear: ['head', 446, 440], hb: ['head', 430, 440], hf: ['head', 566, 200], hfL: ['head', 440, 300], hfR: ['head', 660, 300],
  eyeN: ['head', 506, 414], eyeF: ['head', 626, 410], browN: ['head', 506, 376], browF: ['head', 630, 374], mouth: ['head', 574, 498], sweat: ['head', 690, 400],
  shN: ['torso', 380, 700], elN: ['shN', 366, 816], map: ['elN', 490, 860], shF: ['torso', 676, 690], elF: ['shF', 736, 786], hand: ['elF', 806, 650],
  s1: ['hip', 430, 910], s2: ['s1', 330, 1000], s3: ['s2', 262, 1090], tab1: ['hip', 552, 950], tab2: ['tab1', 558, 1060], fN: ['hip', 460, 940], fF: ['hip', 630, 940], bag: ['hip', 676, 920],
  legN: ['root', 462, 950], knN: ['legN', 462, 1120], legF: ['root', 596, 950], knF: ['legF', 596, 1120],
};
const TAU = Math.PI * 2, cl = (v, a, b) => (v < a ? a : v > b ? b : v), sm = t => { t = cl(t, 0, 1); return t * t * (3 - 2 * t); }, L = (a, b, k) => a + (b - a) * k, seg = (u, ...k) => { for (let i = 0; i < k.length - 2; i += 2) if (u <= k[i + 2]) return L(k[i + 1], k[i + 3], sm((u - k[i]) / (k[i + 2] - k[i] || 1))); return k[k.length - 1]; };
export const SKIN = {
  sash: { b: ['s1', 's2', 's3'], end: [210, 1220] }, hairB: (x, y) => { const k = sm((430 - x) / 90); return [['hb', k], ['head', 1 - k]]; }, collarB: 'torso', armF: 'shF', legF: { b: ['legF', 'knF'], end: [596, 1300], k: .35 }, legN: { b: ['legN', 'knN'], end: [462, 1300], k: .35 }, flapF: 'fF', flapN: 'fN', tabard: { b: ['tab1', 'tab2'], end: [562, 1180] },
  neck: (x, y) => { const k = sm((590 - y) / 60); return [['head', k], ['torso', 1 - k]]; }, torso: 'torso', strap: 'torso', waist: 'hip', pouch: 'bag', collarF: 'torso', pauldF: (x, y) => [['torso', .5], ['shF', .5]], armN: 'shN', map: 'map', foreN: 'elN', pauldN: (x, y) => [['torso', .55], ['shN', .45]],
  hornF: 'head', hornN: 'head', ear: 'ear', face: 'head', eyeN: 'eyeN', eyeF: 'eyeF', eyeNs: 'eyeN', eyeFs: 'eyeF', eyeShock: 'head', eyeShut: 'head', eyeHappy: 'head', eyeHurt: 'head', eyeDizzy: 'head', browN: 'browN', browF: 'browF', mSmirk: 'mouth', mGrin: 'mouth', mShout: 'mouth', mHurt: 'mouth', mFaint: 'mouth',
  hairF: (x, y) => { const l = sm((470 - x) / 60) * sm((y - 280) / 90), r = sm((x - 640) / 40) * sm((y - 280) / 90), t = sm((190 - y) / 70); return [['hfL', l], ['hfR', r], ['hf', t], ['head', Math.max(0, 1 - l - r - t)]]; }, sweat: 'sweat', foreF: 'elF', scope: 'hand',
};
export const WARP = {};
export const SPRING = {
  hb: { w: 13, z: .28, g: .25, v: .0002, vy: .0003, max: .3, wind: .025 }, hfL: { w: 14, z: .28, g: .25, v: .0002, vy: .0002, max: .25, wind: .02 }, hfR: { w: 14, z: .28, g: .2, v: .0002, vy: -.0002, max: .2, wind: .02 }, hf: { w: 12, z: .22, g: .1, v: -.0002, max: .3, wind: .03 }, ear: { w: 15, z: .24, g: .05, v: .0001, vy: .0004, max: .35, wind: .01 },
  s1: { w: 9, z: .26, g: .3, v: .0003, vy: .0004, max: .5, wind: .05 }, s2: { w: 9, z: .22, g: .2, v: .0003, vy: .0004, max: .5, wind: .08 }, s3: { w: 9, z: .2, g: .1, v: .0003, vy: .0004, max: .6, wind: .12 }, tab1: { w: 11, z: .3, g: .7, v: .0002, max: .5, wind: .012 }, tab2: { w: 10, z: .22, g: .2, v: .0003, max: .5, wind: .03 }, fN: { w: 11, z: .3, g: .5, v: .0002, vy: .0002, max: .35, wind: .015 }, fF: { w: 11, z: .3, g: .5, v: .00012, vy: -.0002, max: .3, wind: .015 }, bag: { w: 12, z: .25, g: .7, v: .0002, max: .35 },
};
export const BLEND = { hurt: .05, attack: .06, down: .08, fall: .08, shock: .05, run: .1, cast: .1, idle: .18 };
// 手要去哪裡（原稿座標）→ 肩膀、手肘的角度
const ang = (a, b) => Math.atan2(b[1] - a[1], b[0] - a[0]);
function reach(p, sh, el, s, e, h, tx, ty, side) { const a = Math.hypot(e[0] - s[0], e[1] - s[1]), b = Math.hypot(h[0] - e[0], h[1] - e[1]), d = cl(Math.hypot(tx - s[0], ty - s[1]), Math.abs(a - b) + 4, a + b - 2), t = Math.atan2(ty - s[1], tx - s[0]), q = Math.acos(cl((a * a + d * d - b * b) / (2 * a * d), -1, 1)), u = t + side * q, E = [s[0] + Math.cos(u) * a, s[1] + Math.sin(u) * a], T = [s[0] + Math.cos(t) * d, s[1] + Math.sin(t) * d], w = v => Math.atan2(Math.sin(v), Math.cos(v)), r1 = w(u - ang(s, e)); p[sh + '.r'] = r1; p[el + '.r'] = w(ang(E, T) - ang(e, h) - r1); }
const handF = (p, x, y, r = 0) => { reach(p, 'shF', 'elF', [676, 690], [736, 786], [806, 650], x, y, 1); p['hand.r'] = r - p['shF.r'] - p['elF.r']; };
const handN = (p, x, y, r = 0) => { reach(p, 'shN', 'elN', [380, 700], [366, 816], [490, 860], x, y, 1); p['map.r'] = r - p['shN.r'] - p['elN.r']; };
export function pose(p, f, { anim, u, t, clock, small, blink }) {
  const br = Math.sin(clock * 2.4), w = (n, v) => { p[n] = (p[n] || 0) + v; }; f.eyes = 'open'; f.mouth = 'smirk';
  Object.assign(p, { 'torso.sy': 1 + br * .008, 'head.y': -br * 2.4, 'head.r': Math.sin(clock * 1.2) * .014, 'sweat.y': (clock * 26) % 22 });
  f.far = small > .5; const e = 1 + small * .24; for (const n of ['eyeN', 'eyeF', 'mouth']) p[n + '.sx'] = p[n + '.sy'] = e; for (const n of ['browN', 'browF']) p[n + '.sx'] = p[n + '.sy'] = 1 + small * .3; p['browN.y'] = p['browF.y'] = -small * 5; p['head.sx'] = p['head.sy'] = 1 + small * .06;
  if (blink) f.eyes = 'shut'; let hx = 806, hy = 650, hr = br * .02, nx = 490, ny = 860, nr = 0;
  const step = (n, k, ph, len, lift, bend) => { const s = Math.sin(ph), c = Math.cos(ph); w(n + '.r', -s * len); w(n + '.y', -Math.max(0, c) * lift); w(k + '.r', Math.max(0, c) * bend + Math.max(0, -s) * bend * .25); };
  switch (anim) {
    case 'idle': { // 偶爾舉起望遠鏡看一看、左右瞄
      const c = clock % 7, k = seg(c, 3.4, 0, 3.75, 1, 5.7, 1, 6.1, 0); w('hip.y', 4 + br * 2); w('legN.r', .05); w('legF.r', -.05); hx = L(806, 776, k); hy = L(650, 396, k) - br * 2; hr = L(hr, .12 + Math.sin(clock * 2.2) * .07, k); w('torso.r', .05 * k); w('head.r', .03 * k); if (k > .5) { f.eyes = 'shut'; f.lookN = true; f.mouth = 'grin'; } else { const g = Math.sin(clock * .9) > .3 ? -7 : 2; p['eyeN.x'] = p['eyeF.x'] = g * .4; } break; }
    case 'walk': case 'run': case 'panic': case 'carry': { const R = anim !== 'walk', a = u * TAU, len = R ? .78 : .46, s = Math.sin(a); step('legN', 'knN', a, len, R ? 34 : 22, R ? 1.25 : .7); step('legF', 'knF', a + Math.PI, len, R ? 34 : 22, R ? 1.25 : .7); w('hip.y', -Math.abs(Math.cos(a)) * (R ? 34 : 20) + 10); w('torso.r', (R ? .2 : .06) + s * .03); w('head.r', -(R ? .12 : .03) + Math.cos(a * 2) * .025); hx = (R ? 830 : 812) - s * (R ? 60 : 24); hy = (R ? 760 : 680) + s * 30; hr = (R ? .35 : .1) - s * .1; ny = 850 + s * 14; nx = 486 + s * 14; f.mouth = R ? 'grin' : 'smirk'; w('hfL.r', R ? .1 : 0); if (anim === 'panic') { f.eyes = 'shock'; f.mouth = 'shout'; f.sweat = true; hx = 808 + Math.sin(clock * 24) * 22; hy = 480 + Math.cos(clock * 24) * 14; hr = -1.1 + Math.sin(clock * 24) * .2; nr = -.2; } break; }
    case 'attack': case 'shoot': { // 往後拉 → 拿望遠鏡當棒子敲下去
      const k = seg(u, 0, 0, .3, -1, .5, 1, .72, 1.05, 1, 0); hx = seg(u, 0, 806, .3, 772, .48, 880, .74, 872, 1, 806); hy = seg(u, 0, 650, .3, 462, .42, 440, .5, 720, .74, 740, 1, 650); hr = seg(u, 0, 0, .3, -2.3, .42, -.7, .5, .62, .74, .7, 1, 0); w('hip.x', k * 58); w('hip.y', Math.abs(k) * 16); w('torso.r', k * .24); w('head.r', -k * .14); w('legF.r', -Math.max(0, k) * .52); w('knF.r', Math.max(0, k) * .3); w('legN.r', Math.max(0, k) * .42 - Math.min(0, k) * .1); nx = 490 - k * 30; f.browA = .14; f.mouth = u > .2 && u < .8 ? 'shout' : 'grin'; break; }
    case 'cast': case 'sing': case 'guard': { // 蓄力：壓低身體、望遠鏡指著人
      const k = sm(Math.min(1, t / .16)), z = Math.sin(clock * 34) * .01; w('hip.y', 34 * k + br * 2); w('hip.x', -14 * k); w('legN.r', .34 * k); w('knN.r', .16 * k); w('legF.r', -.4 * k); w('knF.r', .42 * k); w('torso.r', .1 * k + z); w('head.r', -.06 * k); hx = L(806, 868, k); hy = L(650, 640, k) + Math.sin(clock * 5) * 6; hr = L(0, .16, k) + z * 3; nx = 478; ny = 846; f.browA = .1 * k; f.mouth = 'grin'; break; }
    case 'point': case 'give': { const k = anim === 'point' ? seg(t, 0, 0, .14, 1) : seg(u, 0, 0, .4, 1, .75, 1, 1, .2); hx = L(806, 880, k); hy = L(650, 620, k); hr = .16 * k; w('torso.r', .08 * k); w('hip.x', 14 * k); f.mouth = 'grin'; break; }
    case 'cheer': case 'happy': case 'alert': { // 得意洋洋：左右搖、甩望遠鏡
      const b = Math.abs(Math.sin(clock * 6.4)), k = anim === 'cheer' ? 1 : .6; w('hip.y', -b * 36 * k + 6); w('legN.y', -b * 32 * k); w('legF.y', -b * 32 * k); w('knN.r', b * .5 * k); w('legN.r', -b * .2 * k); hx = 800; hy = L(650, 420, k) - b * 24; hr = -.5 * k + Math.sin(clock * 12.8) * .24; w('torso.r', Math.sin(clock * 6.4) * .05); w('head.r', -Math.sin(clock * 6.4) * .07); f.eyes = 'happy'; f.mouth = 'grin'; w('browN.y', -8); w('browF.y', -8); break; }
    case 'hurt': case 'shock': { const H = anim === 'hurt', k = seg(t, 0, 0, .05, 1.1, .3, .85); w('torso.r', -.2 * k); w('head.r', -.12 * k); w('hip.x', -34 * k); w('hip.y', H ? 14 * k : -10 * k); hx = L(806, 850, k); hy = L(650, 470, k); hr = -.7 * k; nx = L(490, 470, k); ny = L(860, 800, k); nr = -.3 * k; w('legF.r', -.4 * k); w('knF.r', .2 * k); w('legN.r', -.06 * k); w('head.y', -10 * k); w('ear.r', .3 * k); f.eyes = H ? 'hurt' : 'shock'; f.mouth = 'shout'; f.sweat = true; f.brow = -12; f.browA = -.3; if (!H) w('torso.x', Math.sin(clock * 38) * 3); break; }
    case 'jump': case 'fly': { const F = anim === 'fly', h = F ? 1 : Math.max(0, seg(u, 0, -.4, .3, 1, .75, 1, 1, -.2)), z = F ? Math.sin(clock * 14) : 0; w('hip.y', -h * 26); w('legN.r', .5 * h + z * .1); w('knN.r', .7 * h); w('legF.r', -.72 * h - z * .1); w('knF.r', .95 * h); hx = 846; hy = L(650, 480, h) + z * 12; hr = -.6 * h; nx = 470; ny = L(860, 760, h); nr = -.3 * h; f.mouth = F ? 'shout' : 'grin'; if (F) { f.eyes = 'shock'; f.sweat = true; f.brow = -8; f.browA = -.2; } w('tab1.r', -.4 * h); break; }
    case 'sit': case 'rest': case 'kneel': case 'sad': { const K0 = anim === 'kneel', S0 = anim === 'sad'; if (!S0) { w('hip.y', K0 ? 128 : 236); if (K0) { w('legN.y', 110); w('legF.y', 120); w('legN.r', .5); w('knN.r', 1.1); w('legF.r', -1.2); w('knF.r', 1.25); } else { w('legN.y', 250); w('legF.y', 236); w('legN.r', -1.3); w('knN.r', -.12); w('legF.r', -1.18); w('knF.r', .1); } p['tab1.sy'] = K0 ? .8 : .36; p['fN.sy'] = p['fF.sy'] = K0 ? .8 : .5; w('s1.r', .5); } w('torso.r', anim === 'sit' ? -.02 : .1); w('head.r', anim === 'sit' ? 0 : .1); hx = 800; hy = 760; hr = .5; if (anim !== 'sit') { f.eyes = 'shut'; f.mouth = 'hurt'; f.sweat = !S0; f.browA = -.3; } break; }
    case 'pull': { const k = Math.sin(u * TAU); w('torso.r', -.22 - k * .05); w('hip.x', -24 - k * 8); w('hip.y', 24); w('legN.r', .3); w('legF.r', -.42); w('knN.r', .2); hx = 860; hy = 700; hr = .3; f.eyes = 'hurt'; f.mouth = 'hurt'; break; }
    case 'down': case 'prone': case 'fall': { // 往後倒，眼睛打轉
      const k = sm(Math.min(1, t / .34)), z = t > .34 ? Math.exp(-(t - .34) * 9) * Math.sin((t - .34) * 26) * .05 : 0; w('root.r', -1.46 * k + z); w('root.x', 560 * k); w('root.y', -200 * k - Math.sin(k * Math.PI) * 70); w('head.r', .12 * k); hx = L(806, 780, k); hy = L(650, 420, k); hr = -1.3 * k; ny = L(860, 810, k); nr = -.2 * k; w('legN.r', .12 * k); w('legF.r', -.62 * k); w('knF.r', .8 * k); w('s1.r', -.5 * k); f.eyes = 'dizzy'; f.mouth = 'faint'; f.brow = -8; f.browA = -.25; break; }
  }
  handF(p, hx, hy, hr); handN(p, nx, ny, nr); w('browN.y', f.brow || 0); w('browF.y', f.brow || 0); w('browN.r', f.browA || 0); w('browF.r', -(f.browA || 0));
}
const EYES = ['Shock', 'Shut', 'Happy', 'Hurt', 'Dizzy'], MO = ['Smirk', 'Grin', 'Shout', 'Hurt', 'Faint'];
export function show(f) { const h = { eyeN: 1, eyeF: 1, eyeNs: 1, eyeFs: 1, sweat: f.sweat ? 0 : 1 }; for (const q of EYES) h['eye' + q] = 1; for (const q of MO) h['m' + q] = 1; if (f.eyes === 'open') { if (f.far) h.eyeNs = h.eyeFs = 0; else h.eyeN = h.eyeF = 0; } else h['eye' + f.eyes[0].toUpperCase() + f.eyes.slice(1)] = 0; h['m' + f.mouth[0].toUpperCase() + f.mouth.slice(1)] = 0; return h; }
