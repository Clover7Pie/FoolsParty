// 繪本風的大史萊姆（照牠自己的圖 手繪繪本/史萊姆）：一大坨綠果凍，頭頂一撮往前捲的浪，肚子裡泡著生鏽的劍、破靴子、骨頭和金幣。
// 座標是原圖像素（1024×1536），底部 y=1460，臉朝右。全身用同一個「果凍」變形（J）一起晃，裡面的東西各自慢慢漂。外形在 story-slime-art.js
// 動作：idle guard；attack（張大嘴撲過去，最後閉嘴鼓著腮幫子嚼）；cast（鼓起來吼）；run walk jump（一伸一縮地跳，縮小的時候變成可憐的表情）；hurt；down（攤平）
//   另外可以直接叫：chew（嚼）full（肚子裡有人在掙扎）spit（吐出來，張嘴往前噴）flat（攤成一灘）happy sad
import { D } from './story-slime-art.js';
import { art } from './story-ink.js';
const C = { m: '#b2da2b', l: '#d6ee54', p: '#eef79a', d: '#8dc02a', in: '#6aa832', id: '#4f8f30', ix: '#3c7a24', ink: '#46400f' };
const TAU = Math.PI * 2, cl = (v, a, b) => (v < a ? a : v > b ? b : v), sm = t => { t = cl(t, 0, 1); return t * t * (3 - 2 * t); }, seg = (u, ...k) => { for (let i = 0; i < k.length - 2; i += 2) if (u <= k[i + 2]) return k[i + 1] + (k[i + 3] - k[i + 1]) * sm((u - k[i]) / (k[i + 2] - k[i] || 1)); return k[k.length - 1]; };
const el = (x, y, rx, ry, r = 0, n = 12) => Array.from({ length: n }, (_, i) => { const a = i / n * TAU, u = Math.cos(a) * rx, v = Math.sin(a) * ry; return `${(x + u * Math.cos(r) - v * Math.sin(r)).toFixed(1)},${(y + u * Math.sin(r) + v * Math.cos(r)).toFixed(1)}`; }).join(' ');
// 吐出去的時候才看得到的表情、泡泡、被吞下去的人（原圖沒有的部分，照原圖的顏色畫）
const EN = [800, 416], EF = [1036, 480];
const eyeHurt = b => b.ln('726,360 820,412 884,436! 810,452 734,486', 16, '#2e2a0c', { free: true, taper: 0 }).ln('1096,430 1036,464 986,478! 1040,494 1090,520', 14, '#2e2a0c', { free: true, taper: 0 });
const eyeDizzy = b => { const sp = (x, y, r) => Array.from({ length: 16 }, (_, i) => { const a = i * .78, k = r * (1 - i / 17); return `${(x + Math.cos(a) * k).toFixed(0)},${(y + Math.sin(a) * k * .86).toFixed(0)}`; }).join(' '); b.ln(sp(...EN, 54), 11, '#2e2a0c', { free: true, taper: 0 }).ln(sp(...EF, 42), 10, '#2e2a0c', { free: true, taper: 0 }); };
const eyeHappy = b => b.ln('720,440 756,394 810,384 860,404 888,446', 17, '#2e2a0c', { free: true, taper: 0 }).ln('986,500 1010,462 1046,454 1078,474 1090,504', 15, '#2e2a0c', { free: true, taper: 0 });
const eyeSad = b => { for (const [x, y, rx, ry] of [[...EN, 74, 78], [...EF, 52, 64]]) b.shape(el(x, y, rx, ry, 0, 14), '#22341a', { ink: 6, inkC: '#2e2a0c' }).sh(el(x, y + ry * .34, rx * .74, ry * .5), '#5f9a34', .9, 0).sh(el(x, y + ry * .62, rx * .5, ry * .22), '#c8f078', .9, 0).sh(el(x - rx * .3, y - ry * .36, rx * .34, ry * .3), '#ffffff', 1, 0).sh(el(x + rx * .36, y + ry * .2, rx * .16, ry * .14), '#ffffff', 1, 0); b.cur = null; b.ln(['720,322 780,310 850,296', '1000,396 1050,404 1090,424'], 13, C.ink, { free: true }); };
const mOpen = b => { // 大嘴：上下兩排果凍尖牙、牽絲、舌頭
  b.shape('664,560 700,500 780,484! 838,500 900,510 960,530 1010,540 1040,600 1040,700 1000,790 920,840 820,840 730,790 676,690', '#3b5a1a', { ink: 9, inkC: '#2b2a0c' }).soft(860, 640, 150, 90, '#22380c', .8).sh('720,760 770,700 850,690 930,710 980,760 940,860 820,870 740,820', '#e4738a', 1, .3).sh('760,740 830,710 900,726 860,740 800,760', '#ff9fae', .8, 0).ln('850,716 860,790', 6, '#a83f5c');
  b.sh(['690,506! 716,590! 752,484!', '764,480! 794,574! 832,494!', '846,498! 876,582! 910,508!', '922,514! 950,592! 980,530!', '986,532! 1006,600! 1030,576!'], C.l, 1, .2).sh(['700,752! 736,690! 772,816!', '806,846! 836,776! 868,848!', '910,846! 944,770! 974,816!', '990,800! 1010,730! 1034,720!'], C.m, 1, .2); b.st(['724,560 730,640 740,710', '948,570 946,660 944,780'], 8, C.p, { alpha: .8 }); };
const mWob = b => b.ln('700,560 740,530 780,566 824,536 868,574 912,548 956,588 1000,570', 13, '#37330d', { free: true, taper: 0 });
const mSmile = b => b.shape('700,520! 780,556 880,572 960,570 1010,556! 1000,620 930,660 830,650 750,600', '#3b5a1a', { ink: 8, inkC: '#2b2a0c' }).sh('790,626 850,600 930,610 960,630 900,670 820,660', '#e4738a', 1, .1);
const puffM = b => { b.ln('760,556 800,540 850,552 900,560 950,584', 13, '#37330d', { free: true, taper: 0 }).ln(['742,540 752,556 746,574', '964,566 960,586 970,600'], 9, '#37330d', { free: true }); };
const prey = b => { b.shape('560,1010 540,930 500,890 470,900 462,872 500,856 552,880 590,930 600,880 580,820 600,760 660,730 730,744 768,800 750,870 720,900 740,950 790,910 830,870 868,880 858,910 820,930 780,980 760,1040 780,1110 760,1180 700,1190 690,1130 650,1120 640,1190 580,1190 566,1110', '#28602a', { ink: 7, inkC: '#b6e84a' }).soft(660, 820, 80, 60, '#3f8a34', .8).ln(['612,790 640,806 612,822', '712,790 684,806 712,822'], 9, '#e6ffb0', { taper: 0 }).dot(664, 858, 17, '#e6ffb0', { ry: 21, ink: true }); };
const bub = b => { b.shape(el(30, 30, 24, 24), '#7dbb35', { ink: 3.6, inkC: '#d9f07c' }).sh(el(34, 36, 17, 16), '#66a534', .8, 0).dot(23, 20, 7, '#fdffe8', { ry: 6 }).dot(40, 42, 3.6, '#eaf79a'); };
const INK = '#2b2508';
const eyeN = b => b.shape('514,316 660,314 662,344 656,370 636,392 606,405 570,403 540,390 520,366 514,342', '#fdf0d8', { ink: 6, inkC: INK }).sh('510,316 664,314 660,350 600,352 520,356', '#dccba0', .9, 0);
const eyeF = b => b.shape('694,306 778,290 782,330 776,358 758,378 734,382 712,370 698,348', '#fdf0d8', { ink: 6, inkC: INK }).sh('692,306 782,288 780,322 740,340 696,346', '#dccba0', .9, 0);
const pup = b => b.dot(20, 26, 15, INK, { ry: 22, free: true });
// 舊的表情是照另一張臉畫的：搬到這張臉上（兩隻眼睛各自對準，嘴巴一起搬）
const at = (b, [x0, y0, x1, y1], sx, r, X, Y, f, sy = sx) => { const cs = [...new Set([b.a, b.b])]; for (const c of cs) { c.save(); c.translate(X, Y); c.rotate(r); c.scale(sx, sy); c.translate(-(x0 + x1) / 2, -(y0 + y1) / 2); c.beginPath(); c.rect(x0, y0, x1 - x0, y1 - y0); c.clip(); } f(b); b.cur = null; for (const c of cs) c.restore(); };
const eyes = f => b => { at(b, [EN[0] - 130, EN[1] - 130, EN[0] + 130, EN[1] + 90], .86, -.2, 588, 340, f); at(b, [EF[0] - 78, EF[1] - 110, EF[0] + 78, EF[1] + 80], .62, -.3, 732, 338, f); };
const mth = (f, cx, cy, w, h, s, r, X, Y) => b => at(b, [cx - w, cy - h, cx + w, cy + h], s, r, X, Y, f);
const E = [480, 220, 830, 440], M = [460, 370, 860, 640];

export const PARTS = [
  ['body', D.body.b, art(D.body), 1], ['prey', [340, 660, 770, 1120], b => at(b, [440, 700, 890, 1210], .8, 0, 556, 890, prey), .7], ['sword', D.sword.b, art(D.sword)], ['bone', D.bone.b, art(D.bone)], ['coin1', D.coin1.b, art(D.coin1)], ['coin2', D.coin2.b, art(D.coin2)], ['coin3', D.coin3.b, art(D.coin3)], ['boot', D.boot.b, art(D.boot)],
  ['bu1', [0, 0, 60, 60], bub, 1.1, { dx: 332, dy: 610 }], ['bu2', 'bu1', 0, { dx: 600, dy: 665 }], ['bu3', 'bu1', 0, { dx: 492, dy: 842 }], ['bu4', 'bu1', 0, { dx: 320, dy: 982 }], ['bu5', 'bu1', 0, { dx: 518, dy: 712 }], ['bu6', 'bu1', 0, { dx: 492, dy: 1208 }],
  ['hood', D.hood.b, art(D.hood), 1],
  ['eyeN', [504, 306, 672, 414], eyeN, 1.3], ['eyeF', [684, 282, 792, 392], eyeF, 1.3], ['pN', [0, 0, 40, 52], pup, 1.3, { dx: 623, dy: 322 }], ['pF', 'pN', 0, { dx: 742, dy: 302 }], ['lidN', D.lidN.b, art(D.lidN), 1.2], ['lidF', D.lidF.b, art(D.lidF), 1.2],
  ['eyeHurt', E, eyes(eyeHurt)], ['eyeDizzy', E, eyes(eyeDizzy)], ['eyeHappy', E, eyes(eyeHappy)], ['eyeSad', E, eyes(eyeSad)],
  ['mZig', D.mZig.b, art(D.mZig), 1.2], ['mOpen', M, mth(mOpen, 852, 660, 215, 200, .74, -.24, 664, 500)], ['mWob', M, mth(mWob, 850, 560, 180, 60, .8, -.3, 664, 470)], ['mSmile', M, mth(mSmile, 855, 590, 190, 100, .78, -.24, 664, 474)], ['mPuff', M, mth(puffM, 857, 565, 140, 60, .86, -.24, 664, 470)],
].map(([name, box, draw, s = 1, o = {}]) => (typeof box === 'string' ? { name, use: box, ...(typeof s === 'object' ? s : o) } : { name, box, draw, s, ...o }));
export const HIDE = ['prey', 'eyeHurt', 'eyeDizzy', 'eyeHappy', 'eyeSad', 'mOpen', 'mWob', 'mSmile', 'mPuff'];
export const SCALE = .8, AW = 2048, K = .00156, FOOT = [512, 1455], H = 1405, W = 960, VIEW = [-560, -360, 1590, 1560];

const ctr = p => { const q = p.use ? PARTS.find(o => o.name === p.use) : p; return [(q.box[0] + q.box[2]) / 2 + (p.dx || 0), (q.box[1] + q.box[3]) / 2 + (p.dy || 0)]; };
export const BONES = { root: [null, 512, 1455], body: ['root', 512, 1455], sway: ['body', 512, 700], crest: ['body', 640, 300], bob: ['body', 512, 900], face: ['body', 660, 400], mouth: ['face', 664, 450], lidN: ['face', 640, 335], lidF: ['face', 690, 330], eyeN: ['face', 588, 350], eyeF: ['face', 738, 340] };
export const SKIN = { body: 'body', hood: 'body', eyeN: 'eyeN', eyeF: 'eyeF', pN: 'pN', pF: 'pF', lidN: 'lidN', lidF: 'lidF', eyeHurt: 'face', eyeDizzy: 'face', eyeHappy: 'face', eyeSad: 'face', mZig: 'mouth', mOpen: 'mouth', mWob: 'mouth', mSmile: 'mouth', mPuff: 'mouth' };
const FLOAT = ['sword', 'boot', 'coin1', 'coin2', 'coin3', 'bone', 'bu1', 'bu2', 'bu3', 'bu4', 'bu5', 'bu6', 'prey']; for (const n of [...FLOAT, 'pN', 'pF']) { const p = PARTS.find(q => q.name === n); BONES[n] = [n[0] === 'p' && n !== 'prey' ? 'face' : 'body', ...ctr(p)]; SKIN[n] = n; }
// 果凍：底部黏在地上，越上面晃越大；bul 變胖、st 拉長、flat 攤平、gu 肚子鼓一團（被吞的人）、浪頭繞著捲進去的地方再慢半拍
const J = (x, y, ch, A) => {
  const h = cl((1455 - y) / 1405, 0, 1.05), S = A.spr, sw = (S.sway?.x || 0) + (ch.lean || 0), bo = cl((S.bob?.x || 0) + (ch.st || 0), -.45, .6), ph = ch.wph || 0, am = ch.wob ?? 1, fl = ch.flat || 0;
  if (y < 330 && x > 420) { let q = Math.atan2(y - 215, x - 770) + Math.PI; if (q > 4.5) q -= TAU; const cr = q <= 0 ? 0 : sm(q / 3.4) * (1 - sm((q - 3.8) / .5)), a = -((S.crest?.x || 0) + (ch.crest || 0)) * .55 * cr; if (a) { const dx = x - 690, dy = y - 235; x = 690 + dx * Math.cos(a) - dy * Math.sin(a); y = 235 + dx * Math.sin(a) + dy * Math.cos(a); } }
  let X = x - 512, Y = 1455 - y; const rip = Math.sin(y * .0088 + ph) * 10 * am * h + Math.sin(y * .02 - ph * 1.6) * 4 * am * h;
  const wide = 1 - bo * .55 * Math.sin(Math.min(1, h) * Math.PI * .8 + .4) + (ch.bul || 0) * Math.sin(Math.min(1, h * 1.05) * Math.PI) + (ch.gu || 0) * Math.exp(-(((y - (ch.gy || 950)) / 210) ** 2)) + Math.sin(ph * 1.1 + h * 5) * .012 * am;
  X = X * wide + rip + sw * 390 * h ** 1.5; Y *= 1 + bo + Math.sin(ph + x * .0075) * .008 * am;
  if (fl) { const q = Y / 1405; Y = Y * (1 - fl) + fl * (Y * .2 + Math.sin(Math.min(1, q) * 3) * 30); X *= 1 + fl * (.62 - q * .3); }
  return [512 + X, 1455 - Y];
};
export const WARP = Object.fromEntries(PARTS.map(p => [p.name, J]));
const BS = { bu1: 1.04, bu2: 1, bu3: 1.28, bu4: 1.28, bu5: .5, bu6: .66 };
export const SPRING = { sway: { w: 11, z: .13, g: 0, v: -.0004, vy: 0, max: .55, wind: .012, shear: 1 }, bob: { w: 15, z: .12, g: 0, v: 0, vy: .00016, max: .34, shear: 1 }, crest: { w: 9, z: .14, g: 0, v: -.0004, vy: -.0004, max: .6, wind: .03, shear: 1 } };
export const BLEND = { attack: .06, hurt: .05, run: .08, idle: .2, down: .12, flat: .2 };
export function pose(p, f, { anim, u, t, clock, small, blink, actor }) {
  if (!actor.jelly) { actor.jelly = 1; actor.u.uInk.value.set(.27, .24, .07); actor.mat.emissiveIntensity = .42; actor.u.uRim.value = .3; }
  const w = (n, v) => { p[n] = (p[n] || 0) + v; }; f.eyes = 'open'; f.mouth = 'zig'; f.prey = 0; f.flat = 0; let lid = 0, look = [Math.sin(clock * .7) * 8, 0], open = 0;
  Object.assign(p, { wph: clock * 2.3, wob: 1, st: Math.sin(clock * 2.3) * .016, flat: 0, bul: 0, gu: 0, lean: 0, crest: Math.sin(clock * 1.9) * .05 }); const e = 1 + small * .14; p['face.sx'] = p['face.sy'] = e; p['mouth.sx'] = p['mouth.sy'] = 1;
  FLOAT.forEach((n, i) => { if (n[0] === 'b' && n[1] === 'u') { const c = (clock * (.16 + i * .013) + i * .37) % 1; p[n + '.y'] = 34 - c * 110; p[n + '.x'] = Math.sin(clock * 1.6 + i) * 8; p[n + '.sx'] = p[n + '.sy'] = (BS[n] * Math.min(1, Math.sin(c * Math.PI) * 1.6)) + .01; } else { const k = n === 'sword' || n === 'boot' ? .5 : 1; p[n + '.y'] = Math.sin(clock * 1.1 + i * 1.7) * 11 * k; p[n + '.x'] = Math.cos(clock * .8 + i * 2.1) * 8 * k; p[n + '.r'] = Math.sin(clock * .9 + i * 1.3) * .09 * (n[0] === 'c' ? 2.4 : 1); } });
  const scale = actor.sx * (actor.root?.scale?.x ?? 1), tiny = scale < .7; // 被打到剩一小坨
  switch (anim) {
    case 'walk': case 'run': case 'jump': case 'fly': case 'panic': { const a = u * TAU, z = Math.sin(a); p.st = z * .2 + .04; p.lean = .1 + z * .06; p.wph = clock * 7; p.crest = -.2 * z; f.mouth = tiny || anim === 'fly' ? 'wob' : 'open'; open = .55; if (tiny) f.eyes = 'sad'; break; }
    case 'attack': case 'shoot': { const k = seg(u, 0, .1, .16, 1, .62, 1, .74, 0); f.mouth = k > .12 ? 'open' : 'puff'; open = k * 1.28; p.st = seg(u, 0, -.16, .2, .2, .6, .1, .74, -.16, .86, .06, 1, 0); p.lean = seg(u, 0, -.1, .25, .24, .6, .2, .8, 0); p.crest = -.3 * k; lid = -8 * k; p.wob = 1.6; p.wph = clock * 6; look = [10, 4]; if (k <= .12) { p.gu = .1 + Math.sin(clock * 12) * .04; p['face.sy'] *= 1 + Math.sin(clock * 12) * .04; } break; }
    case 'cast': case 'cheer': case 'guard': { const k = anim === 'guard' ? .5 : seg(t, 0, 0, .3, 1), z = Math.sin(clock * 9); p.bul = .1 * k + z * .02; p.st = .05 * k + z * .025; p.wob = 1 + k; p.wph = clock * 5.5; if (anim !== 'guard') { f.mouth = 'open'; open = .72 * k + z * .06; } lid = 6; p.crest = -.16 * k + z * .06; break; }
    case 'chew': case 'full': { const z = Math.sin(clock * (anim === 'chew' ? 13 : 8)); f.mouth = 'puff'; f.prey = 1; p.gu = .17 + z * .05; p.gy = 900; p.st = z * .05; p.lean = Math.sin(clock * 5) * .05; p.wph = clock * 8; p.wob = 2; f.eyes = anim === 'chew' ? 'happy' : 'open'; p['prey.r'] = Math.sin(clock * 7) * .16; p['prey.x'] = Math.sin(clock * 9) * 26; p['prey.y'] = Math.cos(clock * 11) * 20; p['mouth.sx'] = 1 + z * .1; look = [0, 14]; break; }
    case 'spit': { const k = seg(u, 0, 0, .3, -1, .42, 1, .8, .7, 1, 0); f.mouth = k > .05 ? 'open' : 'puff'; open = Math.max(0, k) * 1.15; p.st = k < 0 ? k * .2 : k * .1; p.lean = k * .26; p.gu = k < 0 ? .16 : 0; p.bul = k > 0 ? -.07 * k : .05; p.crest = k * .5; f.eyes = k > .05 ? 'hurt' : 'open'; p.wob = 2; p.wph = clock * 9; break; }
    case 'hurt': case 'shock': { const k = Math.exp(-t * 2.6), z = Math.sin(t * 24); p.st = -.22 * k * Math.cos(t * 22); p.lean = -.26 * k + z * .05 * k; p.bul = .08 * k; p.wob = 1 + 3.4 * k; p.wph = clock * 13; p.crest = .6 * k + z * .2 * k; f.eyes = t < .8 ? 'hurt' : 'open'; f.mouth = 'wob'; break; }
    case 'down': case 'fall': case 'prone': case 'flat': case 'sit': case 'rest': { const D = anim !== 'sit' && anim !== 'rest', k = sm(t / .3) * (D ? 1 : .35), z = Math.exp(-t * 3) * Math.sin(t * 18); p.flat = (D ? .8 : .3) * k + z * .1; f.eyes = D ? 'dizzy' : 'open'; f.mouth = 'wob'; p.wob = 1.2; p.crest = .5 * k; if (D) { const q = p.flat / .8; p['face.sy'] = e * (1 + .75 * q); p['face.sx'] = e * (1 - .12 * q); p['face.y'] = -455 * q; p['face.x'] = -90 * q; f.flat = q > .2; } break; }
    case 'happy': case 'sing': { const z = Math.sin(clock * 7); f.eyes = 'happy'; f.mouth = 'smile'; p.st = z * .06; p.lean = Math.sin(clock * 3.5) * .07; p.wob = 1.5; break; }
    case 'sad': f.eyes = 'sad'; f.mouth = 'wob'; p.st = -.08; p.crest = .4; break;
    default: { const c = clock % 5.4; if (c > 3 && c < 3.9) { const k = Math.sin((c - 3) / .9 * Math.PI); p.gu = .05 * k; p.gy = 1300 - (c - 3) * 900; lid = -5 * k; look = [8, -4]; } if (tiny) { f.eyes = 'sad'; f.mouth = 'wob'; } }
  }
  if (tiny && f.eyes === 'sad') { p['face.sx'] = p['face.sy'] = 1.42; }
  if (blink && f.eyes === 'open') lid = 62;
  p['lidN.y'] = lid; p['lidF.y'] = lid * .8; p['lidN.r'] = lid * -.0006; p['lidF.r'] = lid * .0012; p['pN.x'] = Math.min(6, look[0]); p['pF.x'] = Math.min(5, look[0] * .7); p['pN.y'] = p['pF.y'] = look[1]; f.blink = blink;
  if (f.mouth === 'open') { p['mouth.sy'] = .3 + open * .85; p['mouth.sx'] = .8 + open * .24; }
  p['prey.sx'] = p['prey.sy'] = 1;
}
export function show(f) { const h = {}, E = f.eyes, o = E === 'open' ? 0 : 1; for (const n of ['eyeN', 'eyeF', 'pN', 'pF', 'lidN', 'lidF']) h[n] = o; if (f.blink) h.pN = h.pF = h.eyeN = h.eyeF = 1; if (f.flat) for (const n of ['bu1', 'bu2', 'bu3', 'bu4', 'bu5', 'bu6']) h[n] = 1; for (const n of ['Hurt', 'Dizzy', 'Happy', 'Sad']) h['eye' + n] = E === n.toLowerCase() ? 0 : 1; for (const n of ['Zig', 'Open', 'Wob', 'Smile', 'Puff']) h['m' + n] = f.mouth === n.toLowerCase() ? 0 : 1; h.prey = f.prey ? 0 : 1; if (f.prey) h.sword = h.coin1 = h.boot = h.bu3 = h.bu4 = 1; return h; }
